const assert = require('node:assert/strict');
const server = require('../server');

function get(url) {
  const result = {};
  server.emit('request', { method: 'GET', url }, {
    setHeader() {},
    writeHead(status, headers) { Object.assign(result, { status, headers }); },
    end(body) { result.body = body.toString(); }
  });
  assert.equal(result.status, 200);
  return result;
}

const info = get('/version.json');
const { version } = JSON.parse(info.body);
assert.match(version, /^[a-f0-9]{12}$/);
const page = get('/');
assert.equal(page.body, get('/index.html').body);
for (const response of [page, info]) assert.equal(response.headers['Cache-Control'], 'no-store');
for (const file of ['style.css','letter.css','studio.css','studio.js','pond.js','builder.js','script.js','letter.js']) {
  const url = file + '?v=' + version;
  assert.ok(page.body.includes('"' + url + '"'), file);
  const asset = get('/' + url);
  assert.equal(asset.headers['Cache-Control'], 'no-cache');
  assert.equal(asset.body, get('/' + file).body);
}
console.log('Frontend version verified', version);
