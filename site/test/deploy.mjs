// Checks publish/deploy.mjs against a stand-in for Cloudflare and the site, without touching either: node test/deploy.mjs
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto'; import { spawn } from 'node:child_process';
const sha = (b, p) => crypto.createHash('sha256').update(b).update(path.basename(p)).digest('hex').slice(0, 8), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'deploy-')), here = new URL('..', import.meta.url).pathname;
const put = (f, t) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), t); };
for (const f of ['worker.js', 'api.js', 'stats.js', 'headers.txt']) put('server/' + f, fs.readFileSync(here + 'server/' + f));
put('web/index.html', '<p>new'); put('web/js/main.js', 'new'); put('web/js/same.js', 'same'); put('web/guide/walk.bin', 'walk'); put('web/vendor/three.core.min.js', 'borrowed, must never be sent');
const mapLines = fs.readFileSync(here + 'build/mapdata.txt', 'utf8').trim().split('\n'), line = (p, t) => `${p}|${t.length}|${sha(t, p)}`;
const base = [...mapLines, line('/index.html', '<p>old'), line('/js/main.js', 'old'), line('/js/same.js', 'same'), line('/js/gone.js', 'gone')];
let live, calls, broken, other, loseKey, files;
const reset = o => { live = { id: 'v1', list: base }; calls = []; broken = other = loseKey = false; files = {}; if (o.broken) broken = true; if (o.other) other = true; if (o.loseKey) loseKey = true; if (o.list) live.list = o.list; };
const s = http.createServer(async (q, r) => {
  const parts = []; for await (const c of q) parts.push(c); const body = Buffer.concat(parts), u = new URL(q.url, 'http://x'), p = decodeURIComponent(u.pathname), ok = v => r.end(JSON.stringify({ success: true, result: v }));
  if (!p.startsWith('/accounts/')) { if (p === '/api/photo') return r.end('{}'); const t = broken && p === '/js/main.js' ? 'old' : files[p === '/' ? '/index.html' : p] ?? (p === '/' ? '<p>old' : /^\/(packs|vendor)\//.test(p) ? 'map data' : null); if (t === null) { r.statusCode = 404; return r.end(); } return r.end(t); }
  calls.push(q.method + ' ' + p.split('/').slice(4).join('/')); const auth = q.headers.authorization;
  if (p.endsWith('/deployments')) { if (q.method === 'POST') { live.id = JSON.parse(body).versions[0].version_id; return ok({}); } return ok({ deployments: [{ versions: [{ version_id: live.id, percentage: 100 }] }] }); }
  if (p.endsWith('/content/v2')) return r.end('--x\r\n\r\n' + live.list.join('\n') + '\r\n--x--');
  if (p.endsWith('/settings')) return ok({ bindings: (loseKey && live.id === 'v2' ? ['ASSETS', 'COUNTS', 'BUILD'] : ['ACCESS_KEY', 'ASSETS', 'COUNTS', 'ESRI_KEY', 'BUILD']).map(name => ({ name })) });
  if (p.endsWith('/assets-upload-session')) { const m = JSON.parse(body).manifest, have = new Set(live.list.map(l => l.split('|')[2].repeat(4))); live.manifest = m; if (other) live.id = 'someone'; return ok({ jwt: 'session', buckets: [[...new Set(Object.values(m).map(v => v.hash).filter(h => !have.has(h)))]] }); }
  if (p.endsWith('/assets/upload')) { if (auth !== 'Bearer session') { r.statusCode = 401; return r.end('{}'); } const f = await new Response(body, { headers: { 'content-type': q.headers['content-type'] } }).formData(); for (const [h, b] of f) { const t = Buffer.from(await b.text(), 'base64').toString(); for (const [k, v] of Object.entries(live.manifest)) if (v.hash === h) files[k] = t; } return ok({ jwt: 'done' }); }
  const f = await new Response(body, { headers: { 'content-type': q.headers['content-type'] } }).formData(); live.meta = JSON.parse(await f.get('metadata').text()); live.parts = [...f.keys()]; live.sentList = await f.get('manifest.txt').text(); live.id = 'v2'; files['/js/same.js'] = 'same'; ok({});
}).listen(0);
await new Promise(r => s.once('listening', r)); const at = 'http://127.0.0.1:' + s.address().port;
const run = (o = {}, ...a) => { reset(o); return new Promise(done => { const c = spawn('node', [here + 'publish/deploy.mjs', dir, ...a], { env: { PATH: process.env.PATH, CLOUDFLARE_API: at, RABAT_SITE: at, TRIES: '1', GITHUB_SHA: 'abc', ...(o.noKey ? {} : { CLOUDFLARE_API_TOKEN: 'secret-token', CLOUDFLARE_ACCOUNT_ID: 'acc' }) } }); let t = ''; c.stdout.on('data', d => t += d); c.stderr.on('data', d => t += d); c.on('close', code => done({ code, t })); }); };
let bad = 0; const T = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : x); }, puts = () => calls.some(c => c.startsWith('PUT'));
let x = await run(); T('publishes', x.code === 0 && live.id === 'v2', x.t); T('sends only what differs', Object.keys(files).sort().join() === '/guide/walk.bin,/index.html,/js/main.js,/js/same.js', Object.keys(files).join());
T('keeps every map data file', mapLines.every(l => live.sentList.includes(l))); T('takes removed files away', !live.sentList.includes('gone.js')); T('keeps the keys and the database', live.meta.keep_bindings.includes('secret_text') && live.meta.bindings.map(b => b.name).sort().join() === 'ASSETS,BUILD,COUNTS' && live.meta.assets.jwt === 'done'); T('sends the server without the old address', live.parts.join() === 'metadata,api.js,stats.js,worker.js,manifest.txt', live.parts.join()); T('the key is never printed', !x.t.includes('secret-token'));
x = await run({}, '--plan'); T('a plan changes nothing', x.code === 0 && calls.every(c => c.startsWith('GET')), x.t);
x = await run({ broken: true }); T('a wrong page brings the old version back', x.code !== 0 && live.id === 'v1' && /main.js is not the new one.*live again/.test(x.t), x.t);
x = await run({ loseKey: true }); T('so does a lost key', x.code !== 0 && live.id === 'v1' && /lost ACCESS_KEY/.test(x.t), x.t);
x = await run({ other: true }); T('stops when someone else published', x.code !== 0 && !puts(), x.t);
x = await run({ list: base.slice(1) }); T('stops when map data is missing', x.code !== 0 && !puts() && /not live/.test(x.t), x.t);
x = await run({ noKey: true }); T('says when the keys are missing', x.code !== 0 && !calls.length && /is missing/.test(x.t), x.t);
put('web/new.gif', 'x'); x = await run(); T('stops at an unknown file type', x.code !== 0 && !puts() && /unknown file type/.test(x.t), x.t);
s.close(); fs.rmSync(dir, { recursive: true }); process.exit(bad ? 1 : 0);
