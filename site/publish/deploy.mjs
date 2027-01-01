// Puts the built site live: node publish/deploy.mjs dist [--plan] [--map-data]      dist holds web/ (built) and server/
// It runs in GitHub after every merge into main (.github/workflows/live.yml) and needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID. --plan only says what would change.
// The live Worker carries the list of all live files. Only what differs is sent. The map data is not in the repository: its lines in that list stay as they are, so those files stay live. Changed map data goes live only with --map-data, from a computer that has it (PUBLISHING.md).
// Afterwards the site is read back. If it is not what was built, the version from before goes live again.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
const dist = process.argv[2], plan = process.argv.includes('--plan'), withMap = process.argv.includes('--map-data'), { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account, GITHUB_SHA: commit = 'by hand' } = process.env;
const API = process.env.CLOUDFLARE_API || 'https://api.cloudflare.com/client/v4', SITE = process.env.RABAT_SITE || 'https://rabat3d.com', TRIES = +process.env.TRIES || 20;
const conf = JSON.parse(fs.readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8')), W = `/accounts/${account}/workers/scripts/${conf.name}`;
const MIME = { js: 'application/javascript', css: 'text/css', html: 'text/html', txt: 'text/plain', json: 'application/json', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2', pbf: 'application/x-protobuf', bin: 'application/octet-stream' };
const isMap = p => /^\/(data|fonts|packs|vendor)\//.test(p) && p !== '/packs/heads.json', print = (b, p) => crypto.createHash('sha256').update(b).update(path.posix.basename(p)).digest('hex').slice(0, 8), wait = ms => new Promise(r => setTimeout(r, ms));
if (!token || !account) throw new Error('CLOUDFLARE_API_TOKEN or CLOUDFLARE_ACCOUNT_ID is missing: see publish/PUBLISHING.md. Nothing was published.');
const api = async (method, where, { body, as = token, text } = {}) => {
  const form = body instanceof FormData, r = await fetch(API + where, { method, headers: { authorization: 'Bearer ' + as, ...(body && !form && { 'content-type': 'application/json' }) }, body: form ? body : body && JSON.stringify(body), signal: AbortSignal.timeout(120000) }), t = await r.text();
  if (!r.ok) throw new Error(`Cloudflare ${method} ${where.replace(account, '…')}: ${r.status} ${t.slice(0, 300)}`);
  return text ? t : JSON.parse(t).result;
};
const version = async () => (await api('GET', `${W}/deployments`)).deployments[0].versions.sort((a, b) => b.percentage - a.percentage)[0].version_id;

// what is live, and what was built
const before = await version(), live = new Map([...(await api('GET', `${W}/content/v2`, { text: true })).matchAll(/^(\/[^|\r\n]*)\|(\d+)\|([0-9a-f]{8})\r?$/gm)].map(m => [m[1], { size: +m[2], hash: m[3] }]));
const must = fs.readFileSync(new URL('../build/mapdata.txt', import.meta.url), 'utf8').split('\n').filter(Boolean).map(l => l.split('|')).filter(([p]) => isMap(p)), lost = must.filter(([p, , h]) => live.get(p)?.hash !== h).map(([p]) => p);
if (lost.length && !withMap) throw new Error(`${lost.length} map data files in build/mapdata.txt are not live, such as ${lost[0]}. Publish them first, see "Changed map data" in publish/PUBLISHING.md. Nothing was published.`);
const next = new Map([...live].filter(([p]) => isMap(p))), content = new Map(), sent = [], web = path.join(dist, 'web');
for (const e of fs.readdirSync(web, { recursive: true, withFileTypes: true })) {
  if (!e.isFile() || e.name.startsWith('.')) continue;
  const f = path.join(e.parentPath, e.name), p = '/' + path.relative(web, f).split(path.sep).join('/'); if (isMap(p) && !withMap) continue;
  const type = MIME[p.split('.').pop()]; if (!type) throw new Error(`unknown file type: ${p}. Add it to MIME in publish/deploy.mjs. Nothing was published.`);
  const b = fs.readFileSync(f), hash = print(b, p); next.set(p, { size: b.length, hash }); content.set(hash.repeat(4), { b, type }); if (live.get(p)?.hash !== hash) sent.push(p);
}
const off = must.filter(([p, , h]) => next.get(p)?.hash !== h); if (off.length) throw new Error(`${off[0][0]} differs from build/mapdata.txt. Nothing was published.`);
const gone = [...live.keys()].filter(p => !next.has(p));
console.log(`live: ${live.size} files, version ${before}\nnew or changed: ${sent.length}\n${sent.slice(0, 60).map(p => '  ' + p).join('\n')}\nremoved: ${gone.length}\n${gone.slice(0, 60).map(p => '  ' + p).join('\n')}`);
if (!next.has('/index.html') || gone.length > 150) throw new Error('that does not look like the whole site. Nothing was published.');
if (plan) process.exit();

// the files Cloudflare does not have yet
const ses = await api('POST', `${W}/assets-upload-session`, { body: { manifest: Object.fromEntries([...next].map(([p, { size, hash }]) => [p, { hash: hash.repeat(4), size }])) } }); let jwt = ses.jwt, up = 0;
for (const bucket of ses.buckets || []) {
  const form = new FormData(); for (const h of bucket) { const c = content.get(h); if (!c) throw new Error('Cloudflare asks for a map data file, ' + [...next].find(([, v]) => v.hash.repeat(4) === h)?.[0] + '. Nothing was published.'); form.append(h, new Blob([c.b.toString('base64')], { type: c.type }), h); up++; }
  jwt = (await api('POST', `/accounts/${account}/workers/assets/upload?base64=true`, { body: form, as: ses.jwt }))?.jwt || jwt;
}
// the Worker. keep_bindings keeps its two keys without reading them
const server = path.join(dist, 'server'), read = f => fs.readFileSync(path.join(server, f), 'utf8'), form = new FormData(), { binding, run_worker_first } = conf.assets;
form.append('metadata', new Blob([JSON.stringify({ main_module: 'worker.js', compatibility_date: conf.compatibility_date, keep_bindings: ['secret_text'], observability: conf.observability,
  assets: { jwt, config: { run_worker_first, html_handling: 'auto-trailing-slash', not_found_handling: 'none', _headers: read('headers.txt') } },
  bindings: [{ type: 'assets', name: binding }, ...Object.entries(conf.vars).map(([name, text]) => ({ type: 'plain_text', name, text })), ...conf.d1_databases.map(d => ({ type: 'd1', name: d.binding, id: d.database_id }))] })], { type: 'application/json' }));
for (const f of fs.readdirSync(server).filter(f => f.endsWith('.js') && f !== 'old-address.js')) form.append(f, new Blob([read(f)], { type: 'application/javascript+module' }), f);
form.append('manifest.txt', new Blob([`# ${commit}\n` + [...next].map(([p, { size, hash }]) => `${p}|${size}|${hash}`).join('\n')], { type: 'text/plain' }), 'manifest.txt');
const names = async () => (await api('GET', `${W}/settings`)).bindings.map(b => b.name), had = await names();
if (await version() !== before) throw new Error('someone else published in the meantime. Nothing was published: run this again.');
await api('PUT', W, { body: form }); console.log(`uploaded ${up} files and the Worker. Reading the site back`);

const wrong = async () => {
  const have = await names(), key = had.filter(n => !have.includes(n)); if (key.length) return 'the Worker lost ' + key.join(', ');
  const some = ['/index.html', '/js/main.js', '/guide/walk.bin', '/packs/index.json', '/vendor/maplibre-gl.js', ...sent.filter(p => !p.startsWith('/streets/')), ...sent.filter(p => p.startsWith('/streets/')).slice(0, 20)];
  for (const p of new Set(some)) { if (!next.has(p)) continue; const r = await fetch(SITE + (p === '/index.html' ? '/' : encodeURI(p)) + '?live=' + Date.now(), { signal: AbortSignal.timeout(30000) }); if (!r.ok) return `${p} answers ${r.status}`; if (isMap(p) && !withMap) continue; if (print(Buffer.from(await r.arrayBuffer()), p) !== next.get(p).hash) return `${p} is not the new one`; }
  const r = await fetch(SITE + '/api/photo', { signal: AbortSignal.timeout(30000) }); return r.ok ? '' : `the Worker answers ${r.status}`;   // only the status: the answer holds a key
};
let no = ''; for (let i = 0; i < TRIES; i++) { no = await wrong().catch(e => e.message); if (!no) break; await wait(9000); }
if (no) { await api('POST', `${W}/deployments`, { body: { strategy: 'percentage', versions: [{ version_id: before, percentage: 100 }] } }); throw new Error(`the new version was not right (${no}), so the one from before is live again.`); }
console.log(`live: ${next.size} files, commit ${commit}`);
