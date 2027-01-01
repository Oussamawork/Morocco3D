// Puts the built site live: node publish/deploy.mjs dist [--plan] [--map-data]      dist holds web/ (built) and server/
// It runs in GitHub after every merge into main (.github/workflows/live.yml) and needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID. --plan says what would change and tries whether the key may upload.
// The live Worker carries the list of all live files. Only what differs is sent. The map data is not in the repository: its lines in that list stay as they are, so those files stay live. Changed map data is sent with --map-data, from a computer that has it.
// The new version first gets 0 % of the visitors and is read through a header that asks for it. Only when it is what was built it gets all of them. After any failure the version from before is put back,
// several times if needed. node publish/deploy.mjs --back does the same for a run that was stopped half way; the workflow calls it after every failure.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import os from 'node:os'; import { spawnSync } from 'node:child_process';
const dist = process.argv[2], plan = process.argv.includes('--plan'), withMap = process.argv.includes('--map-data'), back = process.argv.includes('--back'), { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account, GITHUB_SHA: commit = '' } = process.env;
const API = process.env.CLOUDFLARE_API || 'https://api.cloudflare.com/client/v4', SITE = process.env.RABAT_SITE || 'https://rabat3d.com', LIMIT = +process.env.LIMIT || 240, PAUSE = +process.env.PAUSE || 9000, STATE = process.env.STATE || path.join(os.tmpdir(), 'rabat-release.json');   // LIMIT: seconds for each of the two checks
const conf = JSON.parse(fs.readFileSync(new URL('worker.json', import.meta.url), 'utf8')), W = `/accounts/${account}/workers/scripts/${conf.name}`;
const MIME = { js: 'application/javascript', css: 'text/css', html: 'text/html', txt: 'text/plain', xml: 'application/xml', json: 'application/json', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2', pbf: 'application/x-protobuf', bin: 'application/octet-stream' };
const isMap = p => /^\/(data|fonts|packs|vendor)\//.test(p) && p !== '/packs/heads.json', print = (b, p) => crypto.createHash('sha256').update(b).update(path.posix.basename(p)).digest('hex').slice(0, 8), wait = ms => new Promise(r => setTimeout(r, ms));
if (!token || !account) throw new Error('CLOUDFLARE_API_TOKEN or CLOUDFLARE_ACCOUNT_ID is missing: see publish/PUBLISHING.md. Nothing was published.');
const api = async (method, where, { body, as = token, slow = 60000 } = {}) => {
  const form = body instanceof FormData, r = await fetch(API + where, { method, headers: { authorization: 'Bearer ' + as, ...(body && !form && { 'content-type': 'application/json' }) }, body: form ? body : body && JSON.stringify(body), signal: AbortSignal.timeout(slow) }), t = await r.text();
  if (!r.ok) throw new Error(`Cloudflare ${method} ${where.replace(account, '…')}: ${r.status} ${t.slice(0, 300)}`);
  return JSON.parse(t).result;
};
const shares = async () => (await api('GET', `${W}/deployments`)).deployments[0].versions.filter(v => v.percentage > 0 || v.version_id === made).map(v => v.version_id + ' ' + v.percentage).sort().join(), give = (...v) => api('POST', `${W}/deployments`, { body: { strategy: 'percentage', versions: v.map(([version_id, percentage]) => ({ version_id, percentage })) } });
const exact = id => api('GET', `/accounts/${account}/workers/workers/${conf.name}/versions/${id}?include=modules`);   // the code of one version. /content/v2 may answer with a newer one that never went live
let before, made;
// the version from before gets all visitors again, unless someone else published something in the meantime
const goBack = async () => {
  for (let i = 0, last = ''; ; i++) {
    try {
      const now = await shares(); if (!now.includes(made) && now !== before + ' 100') { fs.rmSync(STATE, { force: true }); return 'someone else published in the meantime, and that was left as it is'; }
      if (i && now === before + ' 100') { fs.rmSync(STATE, { force: true }); return 'visitors get the version from before'; }
      await give([before, 100]);
    } catch (e) { last = e.message; console.log('going back, try ' + (i + 1) + ': ' + last); await wait(Math.min(i + 1, 4) * PAUSE / 2); }
    if (i > 7) throw new Error(`COULD NOT GO BACK (${last}). Do it in Cloudflare now: Workers, ${conf.name}, Deployments, version ${before}.`);
  }
};
if (back) { if (fs.existsSync(STATE)) { ({ before, made } = JSON.parse(fs.readFileSync(STATE, 'utf8'))); console.log(await goBack()); } else console.log('nothing to put back'); process.exit(); }

// what is live, and what was built
const first = await shares(); before = first.split(' ')[0]; if (first !== before + ' 100') throw new Error('Cloudflare is sharing the visitors between two versions. Give one of them 100 % there first. Nothing was published.');
const text = Buffer.from((await exact(before)).modules.find(m => m.name === 'manifest.txt').content_base64, 'base64').toString(), live = new Map([...text.matchAll(/^(\/[^|\r\n]*)\|(\d+)\|([0-9a-f]{8})\r?$/gm)].map(m => [m[1], { size: +m[2], hash: m[3] }]));
// an old run that is started again must not replace a newer release. A release by hand keeps the commit of the one before it
const was = text.match(/^# ([0-9a-f]{40})/)?.[1];
if (commit && was && commit !== was) { const g = spawnSync('git', ['merge-base', '--is-ancestor', was, commit]); if (g.status) throw new Error(`the live site is from commit ${was}, which ${g.status === 1 ? 'is not part of ' + commit + ': this is an older release' : 'git does not know here'}. Nothing was published. To go back on purpose, see "Going back" in publish/PUBLISHING.md.`); }
const must = fs.readFileSync(process.env.MAPLIST || new URL('../build/mapdata.txt', import.meta.url), 'utf8').split('\n').filter(Boolean).map(l => l.split('|')).filter(([p]) => isMap(p)), lost = must.filter(([p, , h]) => live.get(p)?.hash !== h).map(([p]) => p);
if (lost.length && !withMap) throw new Error(`${lost.length} map data files in build/mapdata.txt are not live, such as ${lost[0]}. Publish them first, see "Changed map data" in publish/PUBLISHING.md. Nothing was published.`);
const next = new Map([...live].filter(([p]) => isMap(p))), content = new Map(), sent = [], web = path.join(dist, 'web');
// a small file that differs in every release. Without it, a release that only changes the Worker could not be told from the one before
fs.writeFileSync(path.join(web, 'release.txt'), `${commit || 'by hand'} ${new Date().toISOString()}\n`);
for (const e of fs.readdirSync(web, { recursive: true, withFileTypes: true })) {
  if (!e.isFile() || e.name.startsWith('.')) continue;
  const f = path.join(e.parentPath, e.name), p = '/' + path.relative(web, f).split(path.sep).join('/'); if (isMap(p) && !withMap) continue;
  const type = MIME[p.split('.').pop()]; if (!type) throw new Error(`unknown file type: ${p}. Add it to MIME in publish/deploy.mjs. Nothing was published.`);
  const b = fs.readFileSync(f), hash = print(b, p); next.set(p, { size: b.length, hash }); content.set(hash.repeat(4), { b, type }); if (live.get(p)?.hash !== hash) sent.push(p);
}
const off = must.filter(([p, , h]) => next.get(p)?.hash !== h); if (off.length) throw new Error(`${off[0][0]} differs from build/mapdata.txt. Nothing was published.`);
// browsers keep map data until its number in packs.js changes
const numbers = fs.readFileSync(new URL('../web/js/packs.js', import.meta.url), 'utf8').match(/EDITION = (\d+), TREES = (\d+)/), old = text.match(/^# map data (\d+), trees (\d+)/m);
if (!numbers) throw new Error('EDITION and TREES were not found in web/js/packs.js. Nothing was published.');
if (old) for (const [i, name, of] of [[1, 'EDITION', p => /^\/(data|packs)\//.test(p) && isMap(p) && !p.startsWith('/data/trees/')], [2, 'TREES', p => p.startsWith('/data/trees/')]]) {
  const p = [...next.keys()].find(p => of(p) && live.has(p) && live.get(p).hash !== next.get(p).hash); if (p && old[i] === numbers[i]) throw new Error(`${p} changed but ${name} in web/js/packs.js did not, so browsers would keep the old file. Nothing was published.`);
}
const gone = [...live.keys()].filter(p => !next.has(p));
console.log(`live: ${live.size} files, version ${before}\nnew or changed: ${sent.length}\n${sent.slice(0, 60).map(p => '  ' + p).join('\n')}\nremoved: ${gone.length}\n${gone.slice(0, 60).map(p => '  ' + p).join('\n')}`);
if (!next.has('/index.html') || gone.length > 150) throw new Error('that does not look like the whole site. Nothing was published.');

// the files Cloudflare does not have yet
const ses = await api('POST', `${W}/assets-upload-session`, { slow: 120000, body: { manifest: Object.fromEntries([...next].map(([p, { size, hash }]) => [p, { hash: hash.repeat(4), size }])) } }).catch(e => { throw new Error(e.message + (/: 40[13] /.test(e.message) ? '\nThe Cloudflare key may not upload files: see "Keys" in publish/PUBLISHING.md.' : '') + '\nNothing was published.'); });
if (plan) { console.log('the key may upload. Nothing was published: this was only the plan'); process.exit(); }
let jwt = ses.jwt, up = 0;
for (const bucket of ses.buckets || []) {
  const form = new FormData(); for (const h of bucket) { const c = content.get(h); if (!c) throw new Error('Cloudflare asks for a map data file, ' + [...next].find(([, v]) => v.hash.repeat(4) === h)?.[0] + '. Nothing was published.'); form.append(h, new Blob([c.b.toString('base64')], { type: c.type }), h); up++; }
  jwt = (await api('POST', `/accounts/${account}/workers/assets/upload?base64=true`, { body: form, as: ses.jwt, slow: 120000 }))?.jwt || jwt;
}
// the Worker, as a version that nobody gets yet. keep_bindings keeps its keys without reading them: from the last upload, which need not be the live one, so they are checked
const server = path.join(dist, 'server'), read = f => fs.readFileSync(path.join(server, f), 'utf8'), form = new FormData(), { binding, run_worker_first } = conf.assets;
form.append('metadata', new Blob([JSON.stringify({ main_module: 'worker.js', compatibility_date: conf.compatibility_date, keep_bindings: ['secret_text'], annotations: { 'workers/message': commit ? 'commit ' + commit : 'by hand' },
  assets: { jwt, config: { run_worker_first, html_handling: 'auto-trailing-slash', not_found_handling: 'none', _headers: read('headers.txt') } },
  bindings: [{ type: 'assets', name: binding }, ...Object.entries(conf.vars).map(([name, text]) => ({ type: 'plain_text', name, text })), ...conf.d1_databases.map(d => ({ type: 'd1', name: d.binding, id: d.database_id }))] })], { type: 'application/json' }));
for (const f of fs.readdirSync(server).filter(f => f.endsWith('.js') && f !== 'old-address.js')) form.append(f, new Blob([read(f)], { type: 'application/javascript+module' }), f);
form.append('manifest.txt', new Blob([`# ${commit || (was ? was + ' and by hand' : 'by hand')}\n# map data ${numbers[1]}, trees ${numbers[2]}\n` + [...next].map(([p, { size, hash }]) => `${p}|${size}|${hash}`).join('\n')], { type: 'text/plain' }), 'manifest.txt');
made = (await api('POST', `${W}/versions`, { body: form, slow: 120000 })).id;
const have = (await exact(made)).bindings.map(b => b.name), need = ['ESRI_KEY', binding, ...Object.keys(conf.vars), ...conf.d1_databases.map(d => d.binding)].filter(n => !have.includes(n));
if (need.length) throw new Error(`the new version has no ${need.join(', ')}. Nothing was published. A missing key is set again in Cloudflare: Workers, ${conf.name}, Settings.`);
if (await shares() !== first) throw new Error('someone else published in the meantime. Nothing was published: run this again.');
console.log(`uploaded ${up} files and the Worker as version ${made}. Reading it before anyone gets it`);

// reads the site until it is right twice in a row, at most LIMIT seconds
const right = async headers => {
  const end = Date.now() + LIMIT * 1000, get = (p, more) => fetch(SITE + p, { headers: { ...headers, ...more }, signal: AbortSignal.timeout(Math.max(1, Math.min(15000, end - Date.now()))) });
  const some = ['/index.html', '/js/main.js', '/guide/walk.bin', '/packs/index.json', '/vendor/maplibre-gl.js', ...sent.filter(p => !p.startsWith('/streets/')), ...sent.filter(p => p.startsWith('/streets/')).slice(0, 20)];
  const wrong = async () => {
    for (const p of new Set(some)) { if (!next.has(p)) continue; const r = await get((p === '/index.html' ? '/' : encodeURI(p)) + '?live=' + Date.now()); if (!r.ok) return `${p} answers ${r.status}`; if (isMap(p) && !sent.includes(p)) { await r.body?.cancel(); continue; } if (print(Buffer.from(await r.arrayBuffer()), p) !== next.get(p).hash) return `${p} is not the new one`; }
    const r = await get('/api/photo', { 'sec-fetch-site': 'same-origin' }); await r.body?.cancel(); return r.ok ? '' : `the Worker answers ${r.status}`;   // only the status: the answer holds a key
  };
  for (let good = 0, no = ''; ;) { const n = await wrong().catch(e => e.message); if (n) { good = 0; if (Date.now() < end || !no) no = n; } else if (++good === 2) return; if (Date.now() + PAUSE > end) throw new Error(no || 'the check took too long'); await wait(PAUSE); }
};
fs.writeFileSync(STATE, JSON.stringify({ before, made }));
try {
  await give([before, 100], [made, 0]); await right({ 'Cloudflare-Workers-Version-Overrides': `${conf.name}="${made}"` });
  if (await shares() !== [before + ' 100', made + ' 0'].sort().join()) throw new Error('someone else published in the meantime');
  console.log('it is right. Now everyone gets it'); await give([made, 100]); await right({});
} catch (e) { throw new Error(`the release failed (${e.message}): ${await goBack()}.`); }
fs.rmSync(STATE, { force: true }); console.log(`live: ${next.size} files, ${commit ? 'commit ' + commit : 'by hand'}`);
