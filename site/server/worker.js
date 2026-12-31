import { api } from './api.js';
import { count, stats } from './stats.js';
// The map moved to its own domain. The old address forwards its pages and hands over the visit, so nobody has to find the private link again.
// Only pages are forwarded: a map that is still open there keeps loading its parts.
const OLD = 'morocco3d.pages.dev', HOME = 'https://rabat3d.com';
function moved(url, req, visit) {
  const to = new URL(url.pathname + url.search, HOME), seen = /(?:^|;\s*)rs=([\w-]+)/.exec(req.headers.get('cookie') || '')?.[1];
  if (url.pathname === '/stats') { if (seen && !to.searchParams.has('s')) to.searchParams.set('s', seen); } else if (visit && !to.searchParams.has('k')) to.searchParams.set('k', visit);
  return new Response(null, { status: 302, headers: { location: to.href, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });
}
const page = '<!doctype html><meta name="viewport" content="width=device-width"><title>Rabat Live</title><body style="font:18px system-ui;margin:15vh auto;max-width:28em;padding:0 20px;background:#0c2a57;color:#fff"><h1 style="font-weight:600">Rabat Live</h1><p>This prototype is private. Open it with the full link you were given.';
const same = (a, b) => { if (!a || a.length !== b.length) return false; let d = 0; for (let i = 0; i < b.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return !d; };
// The guide's walking network may be left out of a release: then it comes from this project's public repository, at a fixed commit,
// is checked against its fingerprint and kept in the cache. After rebuilding it, change both values.
const WALK = { url: 'https://raw.githubusercontent.com/Oussamawork/Morocco3D/73c9fea411aeb797faa80a84056294893cef792f/site/web/guide/walk.bin', sha: '992bef0e8765ff52fe66dd8e462b0b68522a5570bbfdd1fdf089468cd92c38ed' };
async function walk(ctx) {
  const key = new Request('https://cache.rabat-live.internal/walk/' + WALK.sha), hit = await caches.default.match(key); if (hit) return hit;
  try {
    const f = await fetch(WALK.url, { signal: AbortSignal.timeout(15000) }); if (!f.ok) throw new Error('walk ' + f.status); const b = await f.arrayBuffer();
    const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(v => v.toString(16).padStart(2, '0')).join(''); if (sha !== WALK.sha) throw new Error('walk: wrong file');
    const r = new Response(b, { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'public, max-age=2592000' } }); ctx.waitUntil(caches.default.put(key, r.clone())); return r;
  } catch (e) { console.error(e.message); return new Response('', { status: 502, headers: { 'cache-control': 'no-store' } }); }
}
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), given = url.searchParams.get('k'), cookie = /(?:^|;\s*)rl=([\w-]+)/.exec(req.headers.get('cookie') || '')?.[1];
    if (url.hostname === OLD && (req.method === 'GET' || req.method === 'HEAD') && ['/', '/index.html', '/stats'].includes(url.pathname)) return moved(url, req, same(cookie, env.ACCESS_KEY) ? cookie : null);
    if (url.pathname === '/stats' && req.method === 'GET') return stats(req, env, url);
    if (url.pathname === '/api/count' && req.method === 'POST') return same(cookie, env.ACCESS_KEY) ? count(req, env) : new Response('', { status: 403 });
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('', { status: 405 });
    if (given !== null && same(given, env.ACCESS_KEY)) { url.searchParams.delete('k'); return new Response(null, { status: 302, headers: { location: url.pathname + url.search, 'set-cookie': `rl=${env.ACCESS_KEY}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax`, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } }); }
    if (!same(cookie, env.ACCESS_KEY)) return new Response(page, { status: 403, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' } });
    let r;
    if (url.pathname === '/api/photo') r = new Response(JSON.stringify({ key: env.ESRI_KEY || null }), { headers: { 'content-type': 'application/json', 'cache-control': 'private, no-store' } });   // the key for the Esri photo: only signed-in visitors get it, and it only works from this address
    else if (url.pathname.startsWith('/api/')) {
      const key = p => new Request('https://cache.rabat-live.internal' + p);
      r = await api(url.pathname, { match: p => caches.default.match(key(p)), put: (p, v) => caches.default.put(key(p), v) });
    } else if (/^\/packs\/[\w-]+\.bin\/\d+-\d+$/.test(url.pathname)) {      // a piece of a bundle, so that a slow phone only loads what it shows
      const [, , name, part] = url.pathname.split('/'), [from, to] = part.split('-').map(Number), f = await env.ASSETS.fetch(new URL('/packs/' + name, url)); if (!f.ok) return new Response('', { status: 404 });
      r = new Response((await f.arrayBuffer()).slice(from, to), { headers: { 'content-type': 'application/octet-stream' } });
    } else {
      r = await env.ASSETS.fetch(req);
      if (r.status === 404 && url.pathname === '/guide/walk.bin') r = await walk(ctx);
      // every release asks for its own copy of the map data, so an old cached index never meets new code
      if (r.status === 200 && url.pathname === '/js/packs.js') { const h = new Headers(r.headers); for (const k of ['content-length', 'content-encoding', 'etag']) h.delete(k); h.set('cache-control', 'private, no-cache'); r = new Response((await r.text()).replace('await fetch(url);', `await fetch(url + '?v=${env.BUILD}');`), { headers: h }); }
    }
    r = new Response(r.body, r); r.headers.set('x-robots-tag', 'noindex, nofollow'); r.headers.set('x-content-type-options', 'nosniff'); r.headers.set('referrer-policy', 'strict-origin');   // Esri checks the address the photo is asked from
    if (r.ok && /^\/(fonts|vendor)\//.test(url.pathname)) r.headers.set('cache-control', 'private, max-age=86400');
    else if (r.ok && /^\/(packs|data)\//.test(url.pathname)) r.headers.set('cache-control', url.searchParams.has('v') ? 'private, max-age=604800' : 'private, no-cache');
    else if (r.ok && url.pathname === '/guide/walk.bin') r.headers.set('cache-control', 'private, max-age=86400');
    return r;
  },
};
