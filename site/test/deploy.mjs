// Checks publish/deploy.mjs against a stand-in for Cloudflare and the site, without touching either: node test/deploy.mjs
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto'; import { spawn, spawnSync } from 'node:child_process';
const sha = (b, p) => crypto.createHash('sha256').update(b).update(path.basename(p)).digest('hex').slice(0, 8), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'deploy-')), here = new URL('..', import.meta.url).pathname;
const put = (f, t) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), t); };
for (const f of ['worker.js', 'api.js', 'stats.js', 'headers.txt']) put('server/' + f, fs.readFileSync(here + 'server/' + f));
put('web/index.html', '<p>new'); put('web/js/main.js', 'new'); put('web/js/same.js', 'same'); put('web/guide/walk.bin', 'walk'); put('web/sitemap.xml', 'x'); put('web/.well-known/security.txt', 'x'); put('web/vendor/three.core.min.js', 'borrowed, must never be sent');
const mapLines = fs.readFileSync(here + 'build/mapdata.txt', 'utf8').trim().split('\n'), line = (p, t) => `${p}|${t.length}|${sha(t, p)}`;
const base = [...mapLines, line('/index.html', '<p>old'), line('/js/main.js', 'old'), line('/js/same.js', 'same'), line('/js/gone.js', 'gone')];
const repo = path.join(dir, 'repo'), git = (...a) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...a], { cwd: repo, encoding: 'utf8' }).stdout.trim(); fs.mkdirSync(repo); git('init', '-q'); const [OLD, NEW] = [1, 2].map(() => { git('commit', '-q', '--allow-empty', '-m', 'x'); return git('rev-parse', 'HEAD'); });
const numbers = fs.readFileSync(here + 'web/js/packs.js', 'utf8').match(/EDITION = (\d+), TREES = (\d+)/), notes = `# ${OLD}\n# map data ${numbers[1]}, trees ${numbers[2]}`;
// versions: id -> { list, keys, files }. share: what each one gets. o turns on one fault
let o, versions, share, calls, seen, session, gives;
const site = id => versions[id].files, full = ['ACCESS_KEY', 'ASSETS', 'COUNTS', 'ESRI_KEY', 'BUILD'], top = () => Object.entries(share).sort((a, b) => b[1] - a[1])[0][0];
const reset = f => { o = f; calls = []; seen = []; gives = 0; session = {}; share = { v1: 100 }; versions = { v1: { list: o.list || [notes, ...base].join('\n'), keys: full, files: { '/index.html': '<p>old', '/js/main.js': 'old', '/js/same.js': 'same' } } }; };
const s = http.createServer(async (q, r) => {
  const parts = []; for await (const c of q) parts.push(c); const body = Buffer.concat(parts), u = new URL(q.url, 'http://x'), p = decodeURIComponent(u.pathname), ok = v => r.end(JSON.stringify({ success: true, result: v })), no = c => { r.statusCode = c; r.end('{"errors":[]}'); }, parse = () => new Response(body, { headers: { 'content-type': q.headers['content-type'] } }).formData();
  if (!p.startsWith('/accounts/')) {
    const want = q.headers['cloudflare-workers-version-overrides']?.match(/^rabat-live="(.+)"$/)?.[1], id = want in share ? want : top(); seen.push(id + (want ? ' asked' : '')); if (o.hang && id === 'v2') return;
    if (p === '/api/photo') return q.headers['sec-fetch-site'] === 'same-origin' ? r.end('{}') : no(403); const f = p === '/' ? '/index.html' : p, t = id === 'v2' && f === '/js/main.js' && (o.broken || o.late && !want) ? 'old' : id === 'v2' && o.ignored ? site('v1')[f] ?? 'map data' : site(id)[f] ?? (/^\/(packs|vendor)\//.test(f) ? 'map data' : null); return t === null ? no(404) : r.end(t);
  }
  calls.push(q.method + ' ' + p.split('/').slice(3).join('/')); const auth = q.headers.authorization;
  if (p.endsWith('/deployments')) {
    if (q.method === 'GET') return ok({ deployments: [{ versions: Object.entries(share).map(([version_id, percentage]) => ({ version_id, percentage })) }] });
    const n = ++gives, v = JSON.parse(body).versions; if (o.refuse?.includes(n)) return no(500); share = Object.fromEntries(v.map(v => [v.version_id, v.percentage])); if (o.unclear === n) return no(502); if (o.later && n === 1) { versions.other = versions.v1; share = { other: 100 }; } return ok({});
  }
  if (p.includes('/workers/workers/rabat-live/versions/')) { const v = versions[p.split('/').pop()]; return ok({ bindings: v.keys.map(name => ({ name })), modules: [{ name: 'manifest.txt', content_base64: Buffer.from(v.list).toString('base64') }] }); }
  if (p.endsWith('/assets-upload-session')) { if (o.weak) return no(403); const m = JSON.parse(body).manifest, have = new Set(versions.v1.list.split('\n').map(l => (l.split('|')[2] || '').repeat(4))); session = { m, files: {} }; if (o.other) { versions.other = versions.v1; share = { other: 100 }; } return ok({ jwt: 'session', buckets: [[...new Set(Object.values(m).map(v => v.hash).filter(h => !have.has(h)))]] }); }
  if (p.endsWith('/assets/upload')) { if (auth !== 'Bearer session') return no(401); for (const [h, b] of await parse()) { const t = Buffer.from(await b.text(), 'base64').toString(); for (const [k, v] of Object.entries(session.m)) if (v.hash === h) session.files[k] = t; } return ok({ jwt: 'done' }); }
  if (q.method === 'POST' && p.endsWith('/scripts/rabat-live/versions')) { const f = await parse(); session.meta = JSON.parse(await f.get('metadata').text()); session.parts = [...f.keys()]; versions.v2 = { list: await f.get('manifest.txt').text(), keys: o.loseKey ? full.filter(k => k !== 'ESRI_KEY') : full, files: { ...site('v1'), ...session.files } }; return o.lostAnswer ? no(502) : ok({ id: 'v2' }); }
  no(404);
}).listen(0);
await new Promise(r => s.once('listening', r)); const at = 'http://127.0.0.1:' + s.address().port, STATE = path.join(dir, 'state.json');
const start = (args, f, hit) => new Promise(done => { const c = spawn('node', [here + 'publish/deploy.mjs', ...args], { cwd: repo, env: { PATH: process.env.PATH, CLOUDFLARE_API: at, RABAT_SITE: at, LIMIT: f.limit || '0.6', PAUSE: '50', STATE, ...(f.maps && { MAPLIST: f.maps }), ...(f.hand ? {} : { GITHUB_SHA: f.commit || NEW }), ...(f.noKey ? {} : { CLOUDFLARE_API_TOKEN: 'secret-token', CLOUDFLARE_ACCOUNT_ID: 'acc' }) } }); let t = ''; c.stdout.on('data', d => t += d); c.stderr.on('data', d => t += d); c.on('close', code => done({ code, t })); hit?.(c); });
const run = (f = {}, ...a) => { reset(f); return start([dir, ...a], f); };
let bad = 0; const T = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : x); }, only = id => JSON.stringify(share) === `{"${id}":100}`, untouched = () => gives === 0;
let x = await run(), list = versions.v2?.list || ''; T('publishes', x.code === 0 && only('v2') && !fs.existsSync(STATE), x.t); T('sends only what differs', Object.keys(session.files).sort().join() === '/.well-known/security.txt,/guide/walk.bin,/index.html,/js/main.js,/release.txt,/sitemap.xml', Object.keys(session.files).join());
T('reads the new version before anyone gets it', seen.indexOf('v2 asked') === 0 && seen.lastIndexOf('v2 asked') < seen.indexOf('v2') && !calls.some(c => c.startsWith('PUT')), seen.join());
T('keeps every map data file', mapLines.every(l => list.includes(l))); T('takes removed files away', !list.includes('gone.js')); T('notes the commit and the map data numbers', list.startsWith(notes.replace(OLD, NEW) + '\n'), list.slice(0, 90)); T('keeps the keys and the database', session.meta.keep_bindings.includes('secret_text') && session.meta.bindings.map(b => b.name).sort().join() === 'ASSETS,BUILD,COUNTS' && session.meta.assets.jwt === 'done'); T('sends the server without the old address', session.parts.join() === 'metadata,api.js,stats.js,worker.js,manifest.txt', session.parts.join()); T('the key is never printed', !x.t.includes('secret-token'));
x = await run({}, '--plan'); T('a plan changes nothing', x.code === 0 && untouched() && !versions.v2 && /may upload/.test(x.t), x.t);
x = await run({ weak: true }, '--plan'); T('a plan shows a key that is too weak', x.code !== 0 && /may not upload/.test(x.t), x.t);
x = await run({ broken: true }); T('nobody gets a wrong page', x.code !== 0 && only('v1') && !seen.includes('v2') && /main.js is not the new one.*version from before/.test(x.t), x.t);
x = await run({ late: true }); T('goes back when it is wrong afterwards', x.code !== 0 && only('v1') && seen.includes('v2'), x.t);
put('web/index.html', '<p>old'); put('web/js/main.js', 'old'); x = await run({ ignored: true }); T('notices when the old version answers, even if only the Worker changed', x.code !== 0 && only('v1') && /release.txt/.test(x.t), x.t); put('web/index.html', '<p>new'); put('web/js/main.js', 'new');
x = await run({ hang: true }); T('a site that hangs does not hold it up', x.code !== 0 && only('v1') && !seen.includes('v2'), x.t);
x = await run({ lostAnswer: true }); T('no answer to the upload: nothing goes live', x.code !== 0 && untouched(), x.t);
x = await run({ unclear: 2 }); T('goes back when the answer to the release is an error', x.code !== 0 && only('v1'), x.t);
x = await run({ broken: true, refuse: [2, 3, 4] }); T('tries going back again', x.code !== 0 && only('v1') && gives === 5, x.t);
x = await run({ later: true }); T('leaves the release of someone else alone', x.code !== 0 && only('other') && gives === 1, x.t);
x = await run({ other: true }); T('stops when someone else published', x.code !== 0 && untouched() && only('other'), x.t);
x = await run({ loseKey: true }); T('stops when a key got lost', x.code !== 0 && untouched() && /has no ESRI_KEY/.test(x.t), x.t);
reset({ hang: true }); x = await start([dir], { limit: '60' }, c => { const i = setInterval(() => { if (seen.length) { clearInterval(i); c.kill('SIGKILL'); } }, 20); }); const half = share.v2 === 0; x = await start(['--back'], {}); T('a stopped run is put back', half && x.code === 0 && only('v1') && !fs.existsSync(STATE), x.t);
x = await start(['--back'], {}); T('nothing to put back is fine too', x.code === 0 && /nothing to put back/.test(x.t), x.t);
const from = c => [notes.replace(OLD, c), ...base].join('\n');
x = await run({ list: from(NEW), commit: OLD }); T('refuses an older release', x.code !== 0 && untouched() && /older release/.test(x.t), x.t);
x = await run({ list: from(NEW) }); T('the same release again is fine', x.code === 0 && only('v2'), x.t);
x = await run({ list: from('0'.repeat(40)) }); T('refuses when the live commit is unknown', x.code !== 0 && untouched() && /does not know/.test(x.t), x.t);
x = await run({ hand: true }); T('a release by hand keeps the last commit', x.code === 0 && versions.v2.list.startsWith(`# ${OLD} and by hand\n`), x.t);
x = await run({ list: [notes, ...base.slice(1)].join('\n') }); T('stops when map data is missing', x.code !== 0 && untouched() && /not live/.test(x.t), x.t);
// a new tree file: its number in packs.js must differ from the live one
const tree = mapLines.find(l => l.startsWith('/data/trees/')).split('|')[0]; put('web' + tree, 'new trees'); put('maps.txt', mapLines.map(l => l.startsWith(tree + '|') ? line(tree, 'new trees') : l).join('\n')); const MAPLIST = path.join(dir, 'maps.txt');
x = await run({ maps: MAPLIST }); T('new map data must be sent first', x.code !== 0 && untouched() && /not live/.test(x.t), x.t);
fs.rmSync(path.join(dir, 'web/vendor'), { recursive: true }); x = await run({ maps: MAPLIST }, '--map-data'); T('new map data needs a new number', x.code !== 0 && untouched() && /TREES in web\/js\/packs.js did not/.test(x.t), x.t);
x = await run({ maps: MAPLIST, list: [notes.replace(/trees \d+/, 'trees 1'), ...base].join('\n') }, '--map-data'); T('sends new map data', x.code === 0 && only('v2') && session.files[tree] === 'new trees', x.t);
x = await run({ noKey: true }); T('says when the keys are missing', x.code !== 0 && !calls.length && /is missing/.test(x.t), x.t);
put('web/new.gif', 'x'); x = await run(); T('stops at an unknown file type', x.code !== 0 && untouched() && /unknown file type/.test(x.t), x.t);
s.closeAllConnections(); s.close(); fs.rmSync(dir, { recursive: true }); process.exit(bad ? 1 : 0);
