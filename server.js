const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const { handleGift } = require('./src/server/gifts');
const { createHash } = require('node:crypto');
const assets = new Map();
const digest = createHash('sha256');
for (const [file, type] of Object.entries({
  'index.html': 'text/html',
  'style.css': 'text/css',
  'letter.js': 'text/javascript',
  'letter.css': 'text/css',
  'pond.js':'text/javascript',
  'builder.js': 'text/javascript',
  'studio.js':'text/javascript', 'studio.css':'text/css',
  'script.js': 'text/javascript'
})) {
  const body = fs.readFileSync(path.join(__dirname, file));
  digest.update(file).update(body);
  assets.set('/' + file, { type, body });
}
// Keep the HTML and its scripts/styles on the same frontend release.
const version = digest.digest('hex').slice(0, 12);
const page = assets.get('/index.html');
page.body = Buffer.from(page.body.toString().replace(
  /(src|href)="([\w.-]+\.(?:css|js))"/g,
  (tag, attr, file) => assets.has('/' + file) ? `${attr}="${file}?v=${version}"` : tag
));
assets.set('/', page);
assets.set('/version.json', {
  type: 'application/json',
  body: Buffer.from(JSON.stringify({ version }))
});

const server = http.createServer((request, response) => {
  response.setHeader('Referrer-Policy', 'no-referrer');
  if (request.url==='/api/qr' && request.method==='POST') {
    let text='';
    request.on('data',chunk=>{if(text.length<350)text+=chunk});
    request.on('end',async()=>{
      if(!/^https:\/\/[a-z0-9.:-]+\/#gift=v2\.[\w-]{32}$/i.test(text))return response.writeHead(400).end();
      try { const png=await require('qrcode').toBuffer(text,{width:320});
        response.writeHead(200,{'Content-Type':'image/png','Cache-Control':'no-store'}).end(png);
      } catch {response.writeHead(503).end()}
    });
    return;
  }
  if (['/api/community','/api/manage','/api/react','/api/create'].includes(request.url) || request.url === '/api/send' || request.url === '/api/open') {
    return handleGift(request, response).catch(() => response.writeHead(500).end());
  }
  const asset = assets.get(request.url.split('?')[0]);
  if (!asset) return response.writeHead(404).end('Not found');
  if (!['GET','HEAD'].includes(request.method)) {
    return response.writeHead(405, { Allow: 'GET, HEAD' }).end();
  }
  response.writeHead(200, {
    'Content-Type': asset.type + '; charset=utf-8',
    'Content-Length': asset.body.length,
    'Cache-Control': asset === page || asset.type === 'application/json' ? 'no-store' : 'no-cache',
    'X-Content-Type-Options': 'nosniff'
  });
  response.end(asset.body);
});
if (require.main === module) require('./src/server/cards').schedule(require('./src/server/gifts').email);
if (require.main === module) server.listen(Number(process.env.PORT || 3000), '0.0.0.0');
module.exports = server;
