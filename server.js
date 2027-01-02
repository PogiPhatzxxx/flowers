const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const { handleGift } = require('./src/server/gifts');
const assets = new Map();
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
  assets.set('/' + file, { type, body: fs.readFileSync(path.join(__dirname, file)) });
}
assets.set('/', assets.get('/index.html'));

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
    'X-Content-Type-Options': 'nosniff'
  });
  response.end(asset.body);
});
if (require.main === module) require('./src/server/cards').schedule(require('./src/server/gifts').email);
if (require.main === module) server.listen(Number(process.env.PORT || 3000), '0.0.0.0');
module.exports = server;
