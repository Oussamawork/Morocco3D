// Tiles come out of a few dozen bundle files instead of thousands of small ones.
const cache = new Map();
let index;
export async function grab(url) {                                // a short hiccup should not leave a hole in the map
  for (let i = 0; ; i++) try { const r = await fetch(url); if (r.ok) return r; throw new Error(url + ' ' + r.status); } catch (e) { if (i > 2) throw e; await new Promise(r => setTimeout(r, 500 * 3 ** i)); }
}
async function open(name) {
  if (cache.has(name)) return cache.get(name);
  const p = (async () => {
    const buf = await (await grab('packs/' + name)).arrayBuffer(), n = new DataView(buf).getUint32(0, true);
    return { buf, base: 4 + n, idx: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) };
  })();
  cache.set(name, p);
  p.catch(() => cache.delete(name));
  return p;
}
const inflate = b => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
let flat, blank;
const canvasTile = async (size, fill) => {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.fillStyle = fill; g.fillRect(0, 0, size, size);
  return (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer();
};
export const hasTile = (src, id) => !!index?.[src]?.[id];
export async function tileData(src, id) {
  const key = index[src][id]; if (!key) return null; const p = await open(`${src}-${key}.bin`), [o, n] = p.idx[id], b = p.buf.slice(p.base + o, p.base + o + n);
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
  flat = await canvasTile(256, 'rgb(128,0,0)');        // sea level
  blank = await canvasTile(256, 'rgb(20,50,76)');      // open sea
  maplibregl.addProtocol('pack', async ({ url }) => {
    const [, src, id] = url.match(/^pack:\/\/(\w+)\/(.+)$/), b = await tileData(src, id); if (b) return { data: b };
    if (src === 'sat') { const up = await tileBitmap(src, ...id.split('/').map(Number)); return { data: up ? await encode(up) : blank.slice(0) }; }
    return { data: src === 'dem' ? flat.slice(0) : new ArrayBuffer(0) };
  });
}
