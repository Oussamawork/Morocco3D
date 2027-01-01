// Tiles come out of a few dozen bundle files instead of thousands of small ones.
import { unpack, sea } from './relief.js';
const cache = new Map();
let index;
export const net = { pending: 0, got: 0, failed: new Set() };       // what is on its way, for the loading sign
const within = (p, ms) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error('no answer')), ms); })]).finally(() => clearTimeout(t)); };
const WAIT = [500, 1500, 4000, 8000];
// The list of street squares is asked for anew on every visit: browsers keep it for a week, and with an old list the newest streets and squares are missing.
const EDITION = 4, TREES = 11;                                                   // raise it when the map data changes (TREES for data/trees alone), so that no old copy from a browser's cache is used
export async function grab(url, tries = WAIT.length) {                                // a short hiccup, or a line that goes quiet, should not leave a hole in the map
  net.pending++;
  try {
    for (let i = 0; ; i++) try {
      const go = async () => { return fetch(`${url}${url.includes('?') ? '&' : '?'}v=${url.startsWith('data/trees/') ? TREES : EDITION}`, url === 'streets/index.json' ? { cache: 'no-cache' } : {}); }, r = await within(go(), 30000); if (!r.ok) throw Object.assign(new Error(url + ' ' + r.status), { status: r.status });
      const rd = r.body.getReader(), parts = [];
      for (;;) { let c; try { c = await within(rd.read(), 20000); } catch (e) { rd.cancel().catch(() => {}); throw e; } if (c.done) break; parts.push(c.value); net.got += c.value.length; }
      net.failed.delete(url); return new Response(new Blob(parts));
    } catch (e) { if (i >= tries) { net.failed.add(url); throw e; } await new Promise(r => setTimeout(r, WAIT[i])); }
  } finally { net.pending--; }
}
// For a file that is asked for only once: when it does not arrive, "Try again" and a line that comes back ask for it once more (loading.js). Never fails: what needs the file goes without it until then.
const missed = new Map(); export const retry = (url, f) => { net.failed.add(url); missed.set(url, f); };
export const need = (url, use) => grab(url).then(use).catch(e => { console.warn('missing', url, e.message); retry(url, () => need(url, use)); });
export const askAgain = () => { const l = [...missed.values()]; missed.clear(); net.failed.clear(); for (const f of l) f(); };
// A bundle holds a whole district, so only the pieces in view are asked for: /packs/NAME/FROM-TO. After a few of those the whole bundle comes, to save requests.
// Pieces cost one of the server's free daily requests each, whole bundles do not: when pieces are refused, whole bundles take over.
const bytes = async (url, tries) => (await grab(url, tries)).arrayBuffer(), TIMES = 8;
let heads, refused = false;
async function open(name) {
  if (cache.has(name)) return cache.get(name);
  const p = (async () => { const h = (await (heads ||= grab('packs/heads.json').then(r => r.json()).catch(e => { heads = null; throw e; })))[name]; if (!h) throw new Error('pack ' + name); return { name, base: h[0], idx: h[1], asked: 0, runs: [] }; })();
  cache.set(name, p);
  p.catch(() => cache.delete(name));
  return p;
}
const whole = (k, list) => { if (!k.all) { k.all = bytes('packs/' + k.name); k.all.catch(() => { k.all = null; k.asked = 0; }); } for (const w of list) k.all.then(b => w.ok(b.slice(w.o, w.o + w.n)), w.no); };
// tiles wanted at the same moment travel together, also over a small gap
async function send(k) {
  if (!k.want) return;
  const list = k.want.sort((a, b) => a.o - b.o), runs = []; k.want = null;
  if (++k.asked > TIMES || refused) return whole(k, list);
  for (const w of list) { const r = runs.at(-1); if (r && w.o - r.to < 6e4) { r.to = Math.max(r.to, w.o + w.n); r.l.push(w); } else runs.push({ from: w.o, to: w.o + w.n, l: [w] }); }
  for (const r of runs) {
    const url = `packs/${k.name}/${r.from}-${r.to}`; r.b = bytes(url, 1); k.runs.push(r);
    r.b.then(b => { for (const w of r.l) w.ok(b.slice(w.o - r.from, w.o - r.from + w.n)); setTimeout(() => { k.runs = k.runs.filter(q => q !== r); }, KEEP); }, e => { k.runs = k.runs.filter(q => q !== r); net.failed.delete(url); if (e.status) refused = true; whole(k, r.l); });
  }
}
// A piece often brings tiles along that lie between the wanted ones. They are usually asked for a moment later, so the piece is kept for a while instead of being loaded again.
const KEEP = 20000, held = (k, o, n) => { const r = k.runs.find(r => r.from <= o && r.to >= o + n); return r && r.b.then(b => b.slice(o - r.from, o - r.from + n), () => new Promise((ok, no) => whole(k, [{ o, n, ok, no }]))); };
// Tiles that will surely be needed: asked for right now, without waiting for others to join them. Resolves when the requests are on their way.
export async function ahead(list) {
  const packs = new Map(); for (const [src, id] of list) if (hasTile(src, id) && !had.has(src + id)) { had.add(src + id); const f = `${src}-${index[src][id]}.bin`; packs.has(f) ? packs.get(f).push(id) : packs.set(f, [id]); }
  await Promise.all([...packs].map(async ([f, ids]) => { const k = await open(f), no = () => {}; for (const id of ids) { const [o, n] = k.idx[id]; (k.want ||= []).push({ o: k.base + o, n, ok: no, no }); } send(k); }));
}
// The pieces of the usual first picture come in one file, on computers in two (build/first.mjs). Each is handed on as soon as it is there. What the file lacks, or does not bring, is asked for in the usual way.
const early = new Map(), join = (a, b) => { const c = new Uint8Array(a.length + b.length); c.set(a); c.set(b, a.length); return c; };
export async function together(files, list) {
  const wait = new Map(); for (const t of list) { const i = t.indexOf('/'), src = t.slice(0, i), id = t.slice(i + 1); if (hasTile(src, id) && !early.has(src + id)) early.set(src + id, new Promise(ok => wait.set(t, ok))); }
  const keys = [...wait.keys()].map(t => t.replace('/', '')), get = f => { const p = within(fetch(`packs/${f}?v=${EDITION}`), 30000); p.catch(() => {}); return p; }; net.pending++; let next = get(files[0]);
  for (let i = 0; i < files.length; i++) {
    let rd; const now = next || get(files[i]); next = null;
    try {
      const r = await now; if (!r.ok) throw new Error(files[i] + ' ' + r.status); rd = r.body.getReader(); let b = new Uint8Array(0), at = 0;
      const more = async n => { while (b.length - at < n) { const c = await within(rd.read(), 20000); if (c.done) throw new Error(files[i] + ' ends early'); net.got += c.value.length; b = join(b.subarray(at), c.value); at = 0; } const p = b.slice(at, at + n); at += n; return p; };
      const n = new DataView((await more(4)).buffer).getUint32(0, true), todo = Object.entries(JSON.parse(new TextDecoder().decode(await more(n)))); let left = todo.reduce((a, [, n]) => a + n, 0);
      for (const [t, n] of todo) { if (left < 4e5 && files[i + 1]) next ||= get(files[i + 1]); const p = await more(n); left -= n; wait.get(t)?.(p.buffer); }      // the next file starts before this one ends, so that the line is never idle
    } catch (e) { rd?.cancel().catch(() => {}); console.warn('first', e.message); }
  }
  net.pending--; for (const ok of wait.values()) ok(null); setTimeout(() => { for (const k of keys) early.delete(k); }, KEEP);
}
const piece = (k, o, n) => k.all ? k.all.then(b => b.slice(o, o + n)) : held(k, o, n) || new Promise((ok, no) => { if (!k.want) { k.want = []; setTimeout(send, 40, k); } k.want.push({ o, n, ok, no }); });
export const inflate = b => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
const blank = () => { const d = new ImageData(256, 256), a = d.data; for (let i = 0; i < a.length; i += 4) { a[i] = 20; a[i + 1] = 50; a[i + 2] = 76; a[i + 3] = 255; } return createImageBitmap(d); };      // open sea
const had = new Set();      // tiles that were asked for before: MapLibre usually still has them
export const hasTile = (src, id) => !!index?.[src]?.[id];
export async function tileData(src, id) {
  const key = index[src][id]; if (!key) return null; had.add(src + id); let b = await early.get(src + id); if (!b) { const p = await open(`${src}-${key}.bin`), [o, n] = p.idx[id]; b = await piece(p, p.base + o, n); }
  return src === 'osm' || src === 'b3' ? inflate(b) : b;
}
// The heights of one tile, four bytes per point; sea level where there is none.
export const heights = async id => { const b = await tileData('dem', id); return b ? unpack(b) : sea(); };
// A photo tile, or the matching part of the sharpest one above it.
export async function tileBitmap(src, z, x, y) {
  for (let k = 0; k < 6; k++) { const id = `${z - k}/${x >> k}/${y >> k}`; if (!hasTile(src, id)) continue; const b = await createImageBitmap(new Blob([await tileData(src, id)])); if (!k) return b; const s = 256 / 2 ** k; return createImageBitmap(b, (x - (x >> k << k)) * s, (y - (y >> k << k)) * s, s, s, { resizeWidth: 256, resizeHeight: 256, resizeQuality: 'high' }); }
  return null;
}

export async function initPacks(maplibregl) {
  index = await (await grab('packs/index.json')).json(); for (const s in index) { const { k, t } = index[s]; for (const n in t) t[n] = k[t[n]]; index[s] = t; }
  maplibregl.addProtocol('pack', async ({ url }) => {
    const [, src, id] = url.match(/^pack:\/\/(\w+)\/(.+)$/); if (src === 'dem') return { data: await heights(id) };      // closeups.js levels them and hands them to the map
    const b = await tileData(src, id); if (b) return { data: b };
    if (src === 'sat') return { data: await tileBitmap(src, ...id.split('/').map(Number)) || await blank() };      // as a picture: read back from a canvas it can be spoiled, see relief.js
    return { data: new ArrayBuffer(0) };
  });
}
