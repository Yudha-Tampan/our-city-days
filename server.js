const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 8765;
const ROOT = __dirname;
const API = 'https://api.siputzx.my.id/api/ai/glm47flash';
const BAD = /older version|update to the latest version|latest version of the app|GLM|Z\.ai|model bahasa|saya adalah/i;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

function sendJson(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  return new Promise(resolve => {
    let d = '';
    req.on('data', c => { d += c; if (d.length > 20000) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(d || '{}')); } catch (e) { resolve({}); } });
    req.on('error', () => resolve({}));
  });
}

async function chatProxy(req, res) {
  if (req.method !== 'POST') return sendJson(res, 405, { result: '' });
  const body = await readBody(req);
  const prompt = String(body.prompt || '').slice(0, 1200);
  const system = String(body.system || '').slice(0, 1500);
  if (!prompt) return sendJson(res, 400, { result: '' });
  try {
    const url = API + '?prompt=' + encodeURIComponent(prompt) + '&system=' + encodeURIComponent(system) + '&temperature=0.7';
    const r = await fetch(url, { signal: AbortSignal.timeout(45000) });
    if (!r.ok) return sendJson(res, 502, { result: '' });
    const data = await r.json();
    const raw = data && data.data && typeof data.data.response === 'string' ? data.data.response.trim() : '';
    const out = BAD.test(raw) ? '' : raw;
    sendJson(res, out ? 200 : 502, { result: out });
  } catch (err) {
    sendJson(res, 502, { result: '' });
  }
}

function serveStatic(u, res) {
  let rel;
  try { rel = decodeURIComponent(u.pathname); }
  catch (e) { res.writeHead(400); return res.end('Bad request'); }
  // Jangan sajikan file internal repo.
  if (/^\/(server\.js|tests\/|girl-anim-src\/|characters\/[^/]+\/)/.test(rel)) {
    res.writeHead(404); return res.end('Not found');
  }
  if (rel === '/' || rel === '') rel = '/index.html';
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT + path.sep) && file !== ROOT) {
    res.writeHead(403); return res.end('Forbidden');
  }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(buf);
  });
}

http.createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost');
  if (u.pathname === '/api/chat') return chatProxy(req, res);
  serveStatic(u, res);
}).listen(PORT, () => {
  console.log('Our City Days jalan di http://localhost:' + PORT);
});
