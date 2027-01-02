import { api, together } from './api.js';
import { count, stats } from './stats.js';
// The map is open to everyone. Cloudflare serves the files itself, free and without a daily limit (header rules: server/headers.txt).
// Only requests that match no file reach this code, and only those count towards the free 100,000 a day.
// The guide's walking network ships with the site since release 34. What follows is only for a release that leaves it out: then it comes from this project's repository at a fixed commit, which works only
// while that is public, is checked against its fingerprint and kept in the cache. After rebuilding it, change both values.
const WALK = { url: 'https://raw.githubusercontent.com/Oussamawork/Morocco3D/73c9fea411aeb797faa80a84056294893cef792f/site/web/guide/walk.bin', sha: '992bef0e8765ff52fe66dd8e462b0b68522a5570bbfdd1fdf089468cd92c38ed' };
async function walk(ctx) {
  const key = new Request('https://cache.rabat-live.internal/walk/' + WALK.sha), hit = await caches.default.match(key); if (hit) return hit;
  try {
    const f = await fetch(WALK.url, { signal: AbortSignal.timeout(15000) }); if (!f.ok) throw new Error('walk ' + f.status); const b = await f.arrayBuffer();
    const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(v => v.toString(16).padStart(2, '0')).join(''); if (sha !== WALK.sha) throw new Error('walk: wrong file');
    const r = new Response(b, { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'public, max-age=2592000' } }); ctx.waitUntil(caches.default.put(key, r.clone())); return r;
  } catch (e) { console.error(e.message); return new Response('', { status: 502, headers: { 'cache-control': 'no-store' } }); }
}
// one row with the last plane positions, in the same small database as the visitor totals. Nothing about visitors is in it.
const kept = db => ({ get: async () => { const r = await db.prepare("SELECT value FROM settings WHERE name = 'flights'").first(); return r && JSON.parse(r.value); }, put: v => db.prepare("INSERT INTO settings (name, value) VALUES ('flights', ?1) ON CONFLICT (name) DO UPDATE SET value = excluded.value").bind(JSON.stringify(v)).run() });
// Asked by our own page, as far as the browser says. Every browser that can show the map sends the first header; the other two are for a network that takes it away. A plain script sends none of them.
const own = (req, url) => { const f = req.headers.get('sec-fetch-site'); if (f) return f === 'same-origin'; try { return new URL(req.headers.get('origin') || req.headers.get('referer')).host === url.host; } catch { return false; } };
// The files get these from server/headers.txt. An answer of this code is never a page, so nothing in it may run.
const SAFE = { 'x-robots-tag': 'noindex, nofollow', 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin', 'strict-transport-security': 'max-age=31536000', 'content-security-policy': "default-src 'none'; frame-ancestors 'none'" };   // referrer-policy: Esri checks the address the photo is asked from
const PIECE = 12e6;                                                  // the longest piece of a bundle
// The pieces of the usual first picture, kind: phone1, phone2, desk1 to desk3. Cloudflare keeps the finished file, so that it is put together only once in a while: the key holds the fingerprint of the list, and a new list makes a new file.
async function first(kind, env, url, ctx) {
  try {
    const get = async n => { const f = await env.ASSETS.fetch(new URL('/packs/' + n, url)); if (!f.ok) throw new Error(n + ' ' + f.status); return f; }, list = await get('first.json'), mark = list.headers.get('etag');
    const key = mark && new Request(`https://cache.rabat-live.internal/first/${kind}/${encodeURIComponent(mark)}`), hit = key && await caches.default.match(key); if (hit) return hit;
    const r = new Response(await together(await list.json(), kind, async n => (await get(n)).arrayBuffer()), { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'public, max-age=604800' } }); if (key) ctx.waitUntil(caches.default.put(key, r.clone())); return r;
  } catch (e) { console.error(e.message); return new Response('', { status: 503, headers: { 'cache-control': 'no-store' } }); }      // the page then asks for the pieces one by one
}
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname === '/stats' && req.method === 'GET') return stats(req, env, url);      // private: has its own key
    if (url.pathname === '/api/count' && req.method === 'POST') return own(req, url) ? count(req, env) : new Response('', { status: 403 });
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('', { status: 405 });
    let r;
    if (url.pathname === '/api/photo') r = own(req, url) ? new Response(JSON.stringify({ key: env.ESRI_KEY || null }), { headers: { 'content-type': 'application/json', 'cache-control': 'private, no-store' } }) : new Response('', { status: 403 });   // the key for the Esri photo: every map page needs it, and Esri only accepts it from this address
    else if (url.pathname.startsWith('/api/')) {
      const key = p => new Request('https://cache.rabat-live.internal' + p);
      r = await api(url.pathname, { match: p => caches.default.match(key(p)), put: (p, v) => caches.default.put(key(p), v), kept: env.COUNTS && kept(env.COUNTS) }, { adsb: env.ADSB_KEY });
    } else if (/^\/packs\/[\w-]+\.bin\/\d+-\d+$/.test(url.pathname)) {      // a piece of a bundle, so that a slow phone only loads what it shows
      const [, , name, part] = url.pathname.split('/'), [from, to] = part.split('-').map(Number); if (from >= to || to - from > PIECE) return new Response('', { status: 404 });      // before the file is read
      const f = await env.ASSETS.fetch(new URL('/packs/' + name, url)); if (!f.ok) return new Response('', { status: 404 });
      r = new Response((await f.arrayBuffer()).slice(from, to), { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'public, max-age=604800' } });
    } else if (/^\/packs\/first-(phone|desk)[123]\.bin$/.test(url.pathname)) r = await first(url.pathname.slice(13, -4), env, url, ctx);
    else if (url.pathname === '/guide/walk.bin') { r = await walk(ctx); r = new Response(r.body, r); if (r.ok) r.headers.set('cache-control', 'public, max-age=86400'); }
    else return env.ASSETS.fetch(req);
    r = new Response(r.body, r); for (const k in SAFE) r.headers.set(k, SAFE[k]); return r;
  },
};
