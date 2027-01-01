// Local run without any installs:  node server/local.mjs   then open http://localhost:8080
// Without the map data, which is not in the repository:  node server/local.mjs live   reads it from the live site, as every visitor's browser does
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { api } from './api.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../web'), port = process.env.PORT || 8080;
const types = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', jpg: 'image/jpeg', json: 'application/json', svg: 'image/svg+xml', xml: 'application/xml', txt: 'text/plain; charset=utf-8', woff2: 'font/woff2', bin: 'application/octet-stream' };
const LIVE = process.argv[2] === 'live' && (process.env.RABAT_SITE || 'https://rabat3d.com');
const missing = async (p, s) => {
  if (!LIVE || !/^\/(data|packs|fonts|vendor)\//.test(p)) { s.writeHead(404); return s.end(); }
  try { const r = await fetch(LIVE + encodeURI(p)), b = Buffer.from(await r.arrayBuffer()); s.writeHead(r.status, { 'content-type': r.headers.get('content-type') || types.bin, 'cache-control': r.headers.get('cache-control') || 'no-cache' }); s.end(b); } catch (e) { console.error('not reached', LIVE + p, e.message); s.writeHead(502); s.end(); }
};
http.createServer(async (q, s) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (p === '/api/count') { q.resume(); s.writeHead(204); return s.end(); }
  if (p === '/api/photo') { s.writeHead(200, { 'content-type': 'application/json' }); return s.end('{"key":null}'); }
  if (p.startsWith('/api/')) { const r = await api(p); s.writeHead(r.status, Object.fromEntries(r.headers)); return s.end(await r.text()); }
  const part = /^\/packs\/([\w-]+\.bin)\/(\d+)-(\d+)$/.exec(p); if (part) { try { const b = await readFile(path.join(root, 'packs', part[1])); s.writeHead(200, { 'content-type': types.bin }); return s.end(b.subarray(+part[2], +part[3])); } catch { return missing(p, s); } }
  const f = path.join(root, p === '/' ? 'index.html' : /^(\/(fr|ar))?(\/places(\/[a-z0-9-]+)?)?$/.test(p) ? p + '.html' : p); if (!f.startsWith(root + path.sep)) { s.writeHead(403); return s.end(); }
  try { const b = await readFile(f); s.writeHead(200, { 'content-type': types[f.split('.').pop()] || 'application/octet-stream' }); s.end(b); } catch { missing(p, s); }
}).listen(port, () => console.log('http://localhost:' + port));
