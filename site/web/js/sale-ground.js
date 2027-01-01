// The ground around the Great Mosque of Salé and the Medersa: what the map data leaves open between the lanes there (web/guide/sale-ground.txt, made by build/sale.py; the houses for the gaps are in sale.txt and come through city.js).
// Houses, yards, walls, benches, trees and lamps are filled in by eye from the aerial photo; the square, its bed, the cemetery and the building plot are mapped (OpenStreetMap, ODbL).
import { grab } from './packs.js';
const reader = s => { const b = Uint8Array.from(atob(s), c => c.charCodeAt(0)); let i = 0, x = 0, y = 0; const get = () => { let n = 0, s = 0, v; do { v = b[i++]; n |= (v & 127) << s; s += 7; } while (v > 127); return n & 1 ? -(n + 1) / 2 : n / 2; }; return { get, xy: () => [x += get(), y += get()] }; };
let all; const parse = s => {
  const { get, xy } = reader(s), list = f => Array.from({ length: get() }, f), rows = k => Array.from({ length: k }, get);
  const ground = list(() => { const [k, a, n] = rows(3); return { k, a, p: Array.from({ length: n }, xy) }; }), walls = list(() => [...xy(), ...rows(5)]), bench = list(() => [...xy(), get()]), n = get(), leafy = get(), trees = Array.from({ length: n }, () => [...xy(), ...rows(4)]), lamps = list(() => [...xy(), get()]);
  return { ground, walls, bench, trees, leafy, lamps };
};
const data = () => all ||= grab('guide/sale-ground.txt').then(r => r.text()).then(parse).catch(e => { all = null; throw e; });
// paving, walls and benches for one square of streets.js, in its own units. Kinds from 8 on lie on other paving (.26 m above the ground), from 16 on lanes (.1 m).
export async function cell(D, i, j, T, unit, cut) {
  const A = await data(), X = i * T, Y = j * T, mine = ([x, y]) => Math.floor(x / 10 / T) === i && Math.floor(y / 10 / T) === j, to = ([x, y]) => [Math.round((x / 10 - X) / unit), Math.round((y / 10 - Y) / unit)], delta = a => a.map((v, n) => v - (n ? a[n - 1] : 0));
  for (const { k, a, p } of A.ground) if (mine(p[0])) { const q = p.map(to); D.g.push([k & 7, a, delta(q.map(v => v[0])), delta(q.map(v => v[1])), delta(cut(q).flat()), k < 8 ? 0 : (k < 16 ? .26 : .1) - ((k & 7) === 5 ? .05 : .19)]); }
  for (const w of A.walls) if (mine(w)) D.f.push([...to(w), w[2] * 10, ...w.slice(3)]);
  return A.bench.filter(mine).map(([x, y, a]) => [x / 10, y / 10, a * Math.PI / 180]);
}
// trees for trees.js and lamps for night.js
export async function trees() {
  const { trees: L, leafy } = await data(), z = L.map(t => t[2] / 10); return [L[0][0] / 10, L[0][1] / 10, Math.min(...z), Math.max(...z) + 9, new Float32Array(L.flatMap(t => [t[0] / 10, t[1] / 10, t[2] / 10, t[3] / 10])), new Float32Array(L.flatMap(t => [t[4] / 10, t[5]])), leafy, L.length];
}
export const lamps = async () => (await data()).lamps.flatMap(([x, y, z]) => [x / 10, y / 10, z / 10, 1, 0, 2, 0]);
// The open country round the aqueduct and Sidi Ben Achir (web/guide/salesights-ground.txt, made by build/salesights.py from the colours of the aerial photo and OpenStreetMap, ODbL).
// Every corner has its own value: how green the ground is, how full at the rim, how rocky on the shore. Yards, bushes and young trees are filled in by eye.
let wild; const open = () => wild ||= grab('guide/salesights-ground.txt').then(r => r.text()).then(s => {
  const { get, xy } = reader(s), list = f => Array.from({ length: get() }, f);
  return { land: list(() => { const k = get(), n = get(), p = [], a = []; let w = 0; for (let i = 0; i < n; i++) { p.push(xy()); a.push(w += get()); } return { k, p, a }; }), plants: list(() => [...xy(), get(), get(), get(), get()]) };
}).catch(e => { wild = null; throw e; });
export async function country(D, i, j, T, unit, cut) {
  const X = i * T, Y = j * T, to = ([x, y]) => [Math.round((x / 10 - X) / unit), Math.round((y / 10 - Y) / unit)], delta = a => a.map((v, n) => v - (n ? a[n - 1] : 0));
  const L = (await open()).land; for (const wide of [0, 1]) for (const { k, a, p } of L) { if (k > 7 !== !!wide) continue; const x = p.reduce((s, q) => s + q[0], 0) / p.length / 10, y = p.reduce((s, q) => s + q[1], 0) / p.length / 10; if (Math.floor(x / T) !== i || Math.floor(y / T) !== j) continue; const q = p.map(to); D.g.push([k, a, delta(q.map(v => v[0])), delta(q.map(v => v[1])), delta(cut(q).flat())]); }
}
export async function bushes() {
  const L = (await open()).plants, z = L.map(t => t[2] / 10); return [L[0][0] / 10, L[0][1] / 10, Math.min(...z), Math.max(...z) + 7, new Float32Array(L.flatMap(t => [t[0] / 10, t[1] / 10, t[2] / 10, t[3] / 10])), new Float32Array(L.flatMap(t => [t[4] / 10, t[5]])), L.length, L.length, 800];
}
