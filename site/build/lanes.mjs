// Small streets and lanes for the street lamps at night: node build/lanes.mjs   (needs web/packs, and npm packages @mapbox/vector-tile and pbf in $VT, default /tmp/vt)
// Writes web/guide/lanes.txt: streets of the OpenStreetMap tiles (ODbL) that run past buildings, in whole metres around ORIGIN.
// Each: kind (0 street, 2 lane on foot), number of points, first point, then steps; zigzag varints in base64. night.js reads it.
import fs from 'node:fs'; import zlib from 'node:zlib'; import path from 'node:path'; import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url';
const need = createRequire(path.join(process.env.VT || '/tmp/vt', 'x.js')), { VectorTile } = await import(pathToFileURL(need.resolve('@mapbox/vector-tile'))), { PbfReader } = await import(pathToFileURL(need.resolve('pbf')));
const W = 'web/packs/', index = JSON.parse(fs.readFileSync(W + 'index.json')), heads = JSON.parse(fs.readFileSync(W + 'heads.json')), files = new Map(), Z = 14, O = [-6.83, 34.022], REACH = 9500;
function* tiles(src) { const { k, t } = index[src]; for (const [id, n] of Object.entries(t)) { if (!id.startsWith(Z + '/')) continue; const f = `${src}-${k[n]}.bin`, [base, idx] = heads[f], [o, l] = idx[id]; if (!files.has(f)) files.set(f, fs.readFileSync(W + f)); yield [id.split('/').map(Number), zlib.gunzipSync(files.get(f).subarray(base + o, base + o + l))]; } }
const side = 6378137 * 2 * Math.PI * Math.cos(O[1] * Math.PI / 180) / 2 ** Z, mx = O[0] / 360 + .5, my = (1 - Math.asinh(Math.tan(O[1] * Math.PI / 180)) / Math.PI) / 2, near = new Set(), G = 14, cell = (x, y) => Math.floor(x / G) * 1e5 + Math.floor(y / G);
for (const [, b] of tiles('b3')) { const D = new DataView(b.buffer, b.byteOffset, b.length), [nB, nQ, nV] = [0, 4, 8].map(i => D.getUint32(i, true)), ox = D.getFloat32(20, true), oy = D.getFloat32(24, true); let p = 28 + nB * 10 + nQ * 2; for (let i = 0; i < nV; i++, p += 4) { const x = D.getInt16(p, true) / 10 + ox, y = D.getInt16(p + 2, true) / 10 + oy; for (const a of [-G, 0, G]) for (const c of [-G, 0, G]) near.add(cell(x + a, y + c)); } }
const lines = [];
for (const [[, x, y], b] of tiles('osm')) {
  const L = new VectorTile(new PbfReader(b)).layers.transportation; if (!L) continue;
  for (let i = 0; i < L.length; i++) {
    const f = L.feature(i), { class: c, subclass: s, brunnel: u } = f.properties; if (f.type !== 2 || u || !(c === 'minor' || c === 'path' && (s === 'pedestrian' || s === 'footway' || s === 'path' || s === 'steps'))) continue; const kind = c === 'minor' ? 0 : 2;
    for (const ring of f.loadGeometry()) {
      let run = []; const E = L.extent, end = () => { if (run.length > 1) lines.push([kind, run]); run = []; };
      const at = q => [(x + q.x / E - mx * 2 ** Z) * side, (my * 2 ** Z - y - q.y / E) * side], ok = q => q[0] >= 0 && q[0] <= E && q[1] >= 0 && q[1] <= E;
      for (let j = 1; j < ring.length; j++) {                       // in steps of at most 25 m: what lies in the tile and beside a building
        const a = ring[j - 1], d = ring[j], n = Math.max(1, Math.ceil(Math.hypot(d.x - a.x, d.y - a.y) / E * side / 25));
        for (let k = 0; k <= n; k++) { const q = { x: a.x + (d.x - a.x) * k / n, y: a.y + (d.y - a.y) * k / n }, p = at(q); if (!ok([q.x, q.y]) || Math.hypot(...p) > REACH || !near.has(cell(...p))) { end(); continue; } if (!run.length || k) run.push(p); }
      }
      end();
    }
  }
}
const slim = (p, e) => { if (p.length < 3) return p; const [a, b] = [p[0], p.at(-1)], u = b[0] - a[0], v = b[1] - a[1], l = u * u + v * v || 1; let m = 0, at = 0; for (let i = 1; i < p.length - 1; i++) { const t = Math.min(1, Math.max(0, ((p[i][0] - a[0]) * u + (p[i][1] - a[1]) * v) / l)), d = Math.hypot(a[0] + u * t - p[i][0], a[1] + v * t - p[i][1]); if (d > m) { m = d; at = i; } } return m <= e ? [a, b] : [...slim(p.slice(0, at + 1), e).slice(0, -1), ...slim(p.slice(at), e)]; };
const out = [], put = n => { n = n < 0 ? -n * 2 - 1 : n * 2; while (n > 127) { out.push(n & 127 | 128); n >>= 7; } out.push(n); }; let total = 0, count = 0;
lines.sort((a, b) => a[0] - b[0]);
for (const [kind, run] of lines) { const p = slim(run, 1.6).map(q => q.map(Math.round)); let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (l < 16) continue; total += l; count++; put(kind); put(p.length); let a = [0, 0]; for (const q of p) { put(q[0] - a[0]); put(q[1] - a[1]); a = q; } }
const buf = Buffer.from(out); fs.writeFileSync('web/guide/lanes.txt', buf.toString('base64')); console.log(count, 'streets', Math.round(total / 1000), 'km', buf.length, 'bytes', zlib.brotliCompressSync(buf.toString('base64')).length, 'brotli');
