// Tiles come out of a few dozen bundle files instead of thousands of small ones.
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
const piece = (k, o, n) => k.all ? k.all.then(b => b.slice(o, o + n)) : held(k, o, n) || new Promise((ok, no) => { if (!k.want) { k.want = []; setTimeout(send, 40, k); } k.want.push({ o, n, ok, no }); });
export const inflate = b => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
let flat, blank;
const canvasTile = async (size, fill) => {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.fillStyle = fill; g.fillRect(0, 0, size, size);
  return (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer();
};
const had = new Set();      // tiles that were asked for before: MapLibre usually still has them
export const hasTile = (src, id) => !!index?.[src]?.[id];
export async function tileData(src, id) {
  const key = index[src][id]; if (!key) return null; had.add(src + id); const p = await open(`${src}-${key}.bin`), [o, n] = p.idx[id], b = await piece(p, p.base + o, n);
  return src === 'osm' || src === 'b3' ? inflate(b) : b;
}
// A photo tile, or the matching part of the sharpest one above it.
export async function tileBitmap(src, z, x, y) {
  for (let k = 0; k < 6; k++) { const id = `${z - k}/${x >> k}/${y >> k}`; if (!hasTile(src, id)) continue; const b = await createImageBitmap(new Blob([await tileData(src, id)])); if (!k) return b; const s = 256 / 2 ** k; return createImageBitmap(b, (x - (x >> k << k)) * s, (y - (y >> k << k)) * s, s, s, { resizeWidth: 256, resizeHeight: 256, resizeQuality: 'high' }); }
  return null;
}
const encode = async b => { const c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(b, 0, 0); return (await new Promise(r => c.toBlob(r, 'image/jpeg', .9))).arrayBuffer(); };

export async function initPacks(maplibregl) {
  index = await (await grab('packs/index.json')).json(); for (const s in index) { const { k, t } = index[s]; for (const n in t) t[n] = k[t[n]]; index[s] = t; }
  flat = canvasTile(256, 'rgb(128,0,0)');        // sea level
  blank = canvasTile(256, 'rgb(20,50,76)');      // open sea; neither is waited for: the browser makes them when it has time
  maplibregl.addProtocol('pack', async ({ url }) => {
    const [, src, id] = url.match(/^pack:\/\/(\w+)\/(.+)$/), b = await tileData(src, id); if (b) return { data: b };
    if (src === 'sat') { const up = await tileBitmap(src, ...id.split('/').map(Number)); return { data: up ? await encode(up) : (await blank).slice(0) }; }
    return { data: src === 'dem' ? (await flat).slice(0) : new ArrayBuffer(0) };
  });
}
