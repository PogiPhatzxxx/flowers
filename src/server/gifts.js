const crypto = require('node:crypto');
const { deflateRawSync, inflateRawSync } = require('node:zlib');
const { sendEmail } = require('./email');

const limits = { title:40, recipient:30, message:72, tagline:90, sender:50, letter:1600 };
const flowers = 'roses tulips sunflower lily lavender peony bluebell lotus daisy spiderlily'.split(' ');
const colors = 'violet orchid pink red gold white blue'.split(' ');
const validColor = color => typeof color === 'string' && (colors.includes(color) || /^#[0-9a-f]{6}$/i.test(color));
const digest = value => crypto.createHash('sha256').update(value).digest();

function readGift(input) {
  const gift = {};
  for (const [key, max] of Object.entries(limits)) {
    const value = input?.[key];
    if (typeof value !== 'string' || !value.trim() || value.length > max) return null;
    gift[key] = value.trim();
  }
  if (input.design !== undefined) {
    const { wrap, stems } = input.design || {};
    if (!Number.isInteger(wrap) || wrap < 0 || wrap > 4 ||
        !Array.isArray(stems) || !stems.length || stems.length > 12 ||
        !stems.every(item => flowers.includes(item?.flower) && validColor(item?.color))) return null;
    const bounds=[[-125,125],[25,170],[-65,80],[15,90]];
    for (const {placement} of stems) {
      if (placement === undefined) continue;
      if (!Array.isArray(placement) || placement.length !== bounds.length ||
          !placement.every((v,i)=>Number.isInteger(v) && v>=bounds[i][0] && v<=bounds[i][1])) return null;
    }
    return { ...gift, design: { wrap, stems: stems.map(({flower,color,placement})=>
      placement ? {flower,color,placement} : {flower,color}) } };
  }
  if (!flowers.includes(input.flower) || !validColor(input.color)) return null;
  return { ...gift, flower: input.flower, color: input.color };
}

// Keep only the dedication in the encrypted URL fragment, never the send code or email.
function seal(gift, key) {
  const nonce = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, nonce);
  const data = cipher.update(deflateRawSync(JSON.stringify(gift)));
  return Buffer.concat([nonce, data, cipher.final(), cipher.getAuthTag()]).toString('base64url');
}

function openGift(token, key) {
  if (typeof token !== 'string' || !/^[\w-]{40,12000}$/.test(token)) return null;
  const bytes = Buffer.from(token, 'base64url');
  const cipher = crypto.createDecipheriv('aes-256-gcm', key, bytes.subarray(0,12));
  cipher.setAuthTag(bytes.subarray(-16));
  const data = Buffer.concat([cipher.update(bytes.subarray(12,-16)), cipher.final()]);
  return readGift(JSON.parse(inflateRawSync(data, { maxOutputLength:16384 }).toString()));
}

const attempts = new Map();
function allowed(key, count, period) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (entry && entry.until > now) return ++entry.count <= count;
  if (attempts.size > 4096) {
    for (const [id,item] of attempts) if (item.until <= now) attempts.delete(id);
    if (attempts.size > 4096) return false;
  }
  attempts.set(key, {count:1, until:now + period});
  return true;
}

async function handleGift(request, response) {
  const reply = (status, body = {}) => {
    response.writeHead(status, {'Content-Type':'application/json', 'Cache-Control':'no-store'});
    response.end(JSON.stringify(body));
  };
  if (request.method !== 'POST') return reply(405);
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') return reply(415);
  const { GIFT_KEY, SEND_CODE, PUBLIC_URL } = process.env;
  if (!GIFT_KEY || GIFT_KEY.length < 32) return reply(503);
  const key = digest(GIFT_KEY);
  let input;
  try {
    let size = 0;
    const chunks = [];
    for await (const chunk of request) {
      size += chunk.length;
      if (size > (request.url === "/api/create" ? 4000000 : 20000)) return reply(413);
      chunks.push(chunk);
    }
    input = JSON.parse(Buffer.concat(chunks).toString());
    if (request.url !== '/api/send' && (request.url !== '/api/open' || String(input?.token).startsWith('v2.'))) {
      return require('./cards').cards(request.url,input,reply,{readGift,allowed,email,ip:request.socket.remoteAddress});
    }
    if (request.url === '/api/open') {
      const gift = openGift(input?.token, key);
      return gift ? reply(200, gift) : reply(400);
    }
  } catch { return reply(400); }

  if (!SEND_CODE || SEND_CODE.length < 16 || SEND_CODE === GIFT_KEY) return reply(503);
  let origin;
  try {
    const site = new URL(PUBLIC_URL || 'https://ph4txzh-0x0.xyz/');
    if (site.protocol !== 'https:' || site.username || site.password) return reply(503);
    origin = site.origin;
  } catch { return reply(503); }
  if (!allowed('attempt:' + request.socket.remoteAddress, 30, 60000)) return reply(429);
  if (typeof input?.code !== 'string' || !crypto.timingSafeEqual(digest(input.code), digest(SEND_CODE))) {
    return reply(403);
  }
  const gift = readGift(input.gift);
  const to = input.to;
  if (!gift || typeof to !== 'string' || to.length > 254 ||
      !/^[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(to)) return reply(400);
  if (!allowed('send', 20, 3600000) || !allowed(digest(to.toLowerCase()).toString('hex'), 3, 3600000)) return reply(429);
  const link = origin + '/#gift=' + seal(gift, key);
  try {
    await email(to, link);
    return reply(200,{sent:true});
  } catch (error) {
    console.error('gift.delivery.failed', error.name);
    return reply(502);
  }
}
module.exports = { handleGift };

async function email(to,link){
    await sendEmail({
      to,
      subject: 'A letter and flowers are waiting for you',
      text: 'Someone made a bouquet for you. Open your letter and watch the flowers bloom.\n\n' + link,
      html: '<div style="background:#241320;color:#fff1e9;padding:40px 18px;text-align:center;font-family:Georgia,serif">' +
        '<p style="color:#ffacc5;font-size:32px">♥</p><h1>Just for you</h1>' +
        '<p>A personal letter and a bouquet are waiting inside.</p>' +
        '<a style="display:inline-block;background:#ffbed2;color:#391429;border-radius:30px;text-decoration:none;padding:15px 25px;margin:16px" href="' +
        link + '">Open your letter</a><p>Anyone with this link can read your letter.</p></div>'
    });
}
module.exports.email=email;
