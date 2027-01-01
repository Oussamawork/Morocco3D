// Puts a packed release on Cloudflare. It is the body for the `execute` tool of Cloudflare's own connector, which supplies `cloudflare` and `accountId` and is signed in already: no key is written here or anywhere in the repository.
// Fill in COMMIT (the full id of the pushed "Pack release" commit), SHAS (the list bundle.mjs printed) and BASE (how many files are live, see PUBLISHING.md). DROP takes paths such as '/js/old.js' away.
async () => {
  const COMMIT = '', BASE = 0, DROP = [], SHAS = [];
  const hex = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');
  const enc = new TextEncoder(), W = `/accounts/${accountId}/workers/scripts/rabat-live`;
  const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const to64 = b => { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return btoa(s); };
  // what is live now: path -> fingerprint and size
  const on = (await cloudflare.request({ method: 'GET', path: `${W}/deployments` })).result.deployments[0].versions.sort((a, b) => b.percentage - a.percentage)[0].version_id;
  const v = (await cloudflare.request({ method: 'GET', path: `/accounts/${accountId}/workers/workers/rabat-live/versions/${on}`, query: { include: 'modules' } })).result;
  const txt = new TextDecoder().decode(un64(v.modules.find(m => m.name === 'manifest.txt').content_base64)), notes = txt.split('\n').filter(l => l.startsWith('# '));   // the notes of publish/deploy.mjs stay
  const man = new Map([...txt.matchAll(/^(\/[^|\r\n]*)\|(\d+)\|([0-9a-f]{8})\r?$/gm)].map(m => [m[1], [m[3], +m[2]]]));
  if (man.size !== BASE) throw new Error('base is ' + man.size);
  for (const d of DROP) man.delete(d);
  const bytes = {}, type = {}, mime = { js: 'application/javascript', css: 'text/css', html: 'text/html', txt: 'text/plain', xml: 'application/xml', json: 'application/json', jpg: 'image/jpeg', bin: 'application/octet-stream' };
  let server, count = 0;
  // the release, read from the public repository at exactly this commit; every fingerprint is checked
  for (let i = 0; i < SHAS.length; i++) {
    const r = await cloudflare.request({ method: 'POST', path: `/accounts/${accountId}/browser-rendering/content`, body: { url: `https://raw.githubusercontent.com/Oussamawork/Morocco3D/${COMMIT}/site/live/release-${i + 1}.txt` } });
    const html = typeof r === 'string' ? r : r.result, m = html.match(/<pre[^>]*>([\s\S]*?)<\/pre>/);
    if (!m) throw new Error('no text in part ' + (i + 1));
    const s = m[1].trim(); if (await hex(enc.encode(s)) !== SHAS[i]) throw new Error('fingerprint of part ' + (i + 1));
    const p = JSON.parse(await new Response(new Blob([un64(s)]).stream().pipeThrough(new DecompressionStream('gzip'))).text()); if (p.server) server = p.server;
    for (const [f, [h, n, c]] of Object.entries(p.files)) {
      const ext = f.split('.').pop(), b = ext === 'jpg' || ext === 'bin' ? un64(c) : enc.encode(c), name = enc.encode(f.split('/').pop());
      const all = new Uint8Array(b.length + name.length); all.set(b); all.set(name, b.length);
      if (b.length !== n || (await hex(all)).slice(0, 8) !== h) throw new Error('fingerprint ' + f);
      man.set('/' + f, [h, n]); bytes[h.repeat(4)] = b; type[h.repeat(4)] = mime[ext]; count++; p.files[f] = null;
    }
  }
  if (!server['stats.js'].includes("closed: 'Phone") || !server['headers.txt'].includes('ground-heights.bin')) throw new Error('old server');
  // only the files Cloudflare asks for are sent
  const manifest = {}; for (const [p, [h, n]] of man) manifest[p] = { hash: h.repeat(4), size: n };
  const ses = (await cloudflare.request({ method: 'POST', path: `${W}/assets-upload-session`, body: { manifest } })).result;
  let jwt = ses.jwt, up = 0;
  for (const bucket of ses.buckets || []) {
    const form = new FormData();
    for (const h of bucket) { if (!bytes[h]) throw new Error('asked for unknown file ' + h); form.append(h, new Blob([to64(bytes[h])], { type: type[h] }), h); bytes[h] = null; up++; }
    const r = await cloudflare.request({ method: 'POST', path: `/accounts/${accountId}/workers/assets/upload`, query: { base64: true }, headers: { Authorization: 'Bearer ' + ses.jwt }, body: form });
    if (r.result?.jwt) jwt = r.result.jwt;
  }
  // the Worker itself; keep_bindings keeps the two secrets without reading them. The database id is the one in publish/worker.json
  const meta = { main_module: 'worker.js', compatibility_date: '2026-12-01', keep_bindings: ['secret_text'], observability: { enabled: false },
    assets: { jwt, config: { run_worker_first: false, html_handling: 'auto-trailing-slash', not_found_handling: 'none', _headers: server['headers.txt'] } },
    bindings: [{ type: 'assets', name: 'ASSETS' }, { type: 'plain_text', name: 'BUILD', text: '3' }, { type: 'd1', name: 'COUNTS', id: '24dd8452-ee78-4010-b0f9-542eecae9c92' }] };
  const f = new FormData(); f.append('metadata', new Blob([JSON.stringify(meta)], { type: 'application/json' }));
  for (const n of ['worker.js', 'api.js', 'stats.js']) f.append(n, new Blob([server[n]], { type: 'application/javascript+module' }), n);
  f.append('manifest.txt', new Blob([[...notes, ...[...man].map(([p, [h, n]]) => `${p}|${n}|${h}`)].join('\n')], { type: 'text/plain' }), 'manifest.txt');
  await cloudflare.request({ method: 'PUT', path: W, body: f });
  const s = (await cloudflare.request({ method: 'GET', path: `${W}/settings` })).result;
  return { files: count, uploaded: up, total: man.size, bindings: s.bindings.map(b => b.name) };
}
