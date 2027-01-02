// Writes down which map pieces make up the usual first picture (the lists in web/js/first.js) and where they lie in the bundles: node build/first.mjs DIST_WEB   (called by build/dist.sh)
// packs/first.json holds no map data, only names and places. From it the server puts /packs/first-phone1.bin, first-phone2.bin and first-desk1.bin to first-desk3.bin together (together() in server/api.js).
// Not one file, because reading all bundles for one would come close to the 10 ms of processor time that Cloudflare's free plan allows. Two or three requests instead of about 25, and no bytes in between that nobody asked for. A piece is [name, bundle, from, bytes], in the order in which the pieces are needed.
import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2], packs = path.join(root, 'packs'), json = f => JSON.parse(fs.readFileSync(path.join(packs, f), 'utf8')), index = json('index.json'), heads = json('heads.json'), code = f => fs.readFileSync(new URL('../web/js/' + f, import.meta.url), 'utf8');
const text = code('first.js'), list = k => new RegExp(k + ": '([^']+)'").exec(text)[1].split(' ');
const [lng, lat] = /HOME = \{ center: \[([-\d.]+), ([-\d.]+)\]/.exec(code('main.js')).slice(1).map(Number), n14 = 2 ** 14, mid = [(lng + 180) / 360 * n14, (.5 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / Math.PI / 2) * n14];
const from = t => { const [, , x, y] = t.split('/').map(Number); return Math.hypot(x + .5 - mid[0], y + .5 - mid[1]); };
// 1: heights and the nearest houses, which take the longest to put together. 2: streets and the ground photo. 3: on computers the houses far away, for which the first picture does not wait
const NEAR = 9, houses = l => l.filter(t => t.startsWith('b3/')).sort((a, b) => from(a) - from(b)), PARTS = { 1: l => [...l.filter(t => t.startsWith('dem/')), ...houses(l).slice(0, NEAR)], 2: l => l.filter(t => /^(osm|sat)\//.test(t)), 3: l => houses(l).slice(NEAR) };
const out = {};
for (const k of ['phone', 'desk']) for (const n in PARTS) {
  const p = k + n; if (!PARTS[n](list(k)).length) { if (p !== 'phone3') throw new Error('first: nothing in ' + p); continue; }
  const files = []; let sum = 0;
  const pieces = PARTS[n](list(k)).map(t => {
    const i = t.indexOf('/'), src = t.slice(0, i), id = t.slice(i + 1), at0 = index[src].t[id]; if (at0 === undefined) throw new Error('first: no piece ' + t);
    const file = `${src}-${index[src].k[at0]}.bin`, [base, at] = heads[file], [o, len] = at[id]; if (!files.includes(file)) files.push(file); sum += len; return [t, files.indexOf(file), base + o, len];
  });
  if (files.length > 14) throw new Error(`first: ${p} needs ${files.length} bundles, too much for one request`);
  out[p] = { files, pieces }; console.log(`first-${p}: ${pieces.length} pieces from ${files.length} bundles, ${Math.round(sum / 1024)} KB`);
}
fs.writeFileSync(path.join(packs, 'first.json'), JSON.stringify(out));
