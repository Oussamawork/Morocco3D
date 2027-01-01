// The trees of the Jardin d'Essais and of the library's plaza, handed to trees.js. Kinds and rows follow photographs of 2019 to 2026 and the garden's plan board: big fig trees along the axis, avenues of Canary palms, tall pines at the edges. Every single position is an estimate.
import { world, rise, nw, MAIN, UPPER, Z0, inEssais } from './essais-far.js';
import { libraryTree } from './library-far.js';
const hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
// far off only the first part of a list is drawn, so it is shuffled; palms come last
const pack = L => { L = L.map((t, i) => [hash(i, 77) + (t[5] === 1 ? 2 : 0), t]).sort((a, b) => a[0] - b[0]).map(e => e[1]); const X = L.map(t => t[0]), Y = L.map(t => t[1]), z = L.map(t => t[2]), mid = A => (Math.min(...A) + Math.max(...A)) / 2; return [mid(X), mid(Y), Math.min(...z), Math.max(...z) + 20, new Float32Array(L.flatMap(t => t.slice(0, 4))), new Float32Array(L.flatMap(t => [t[4], t[5]])), L.filter(t => t[5] !== 1).length, L.length, Math.hypot(Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y)) / 2]; };
// kinds: 0 round, 1 palm, 2 tall and open, 3 slim
export function essaisTrees() {
  const L = [], put = (u, z, h, w, k, y = rise(u, z)) => { const s = hash(u * 3.1, z); L.push(Object.assign([...world([u, z]), Z0 + y - .1, h * (.88 + .24 * s), w * (.9 + .2 * s), k], { main: u > -70 })); };
  // fig trees on both sides of the axis, a gap at every crossing
  for (let u = 18; u < 288; u += 11.5) if ([83.5, 160.5, 223.4].every(c => Math.abs(u - c) > 6)) for (const s of [-1, 1]) put(u + hash(u, s) * 2, -1 + s * (17.5 + hash(u, 2) * 2), 13, 14, 0);
  // palm avenues beside the cross paths, silver palms and mixed trees on the others
  for (const c of [83.5, 223.3]) for (const s of [-1, 1]) for (let z = 25; z < 70; z += 6.6) for (const e of [-1, 1]) put(c + e * 4.6, s * z, 13, 8, 1); for (const s of [-1, 1]) for (let z = 26; z < 70; z += 8) for (const e of [-1, 1]) put(160.6 + e * 5, s * z, 9, 8, 2);
  // the terrace: two tall palms and two young ones towards the axis, planes at its sides
  for (const [u, z, h, w] of [[309, -17, 15, 8], [309, 12, 15, 8], [306, -24, 6, 8], [306, 19.5, 6, 8]]) put(u, z, h, w, 1, 8.25); for (const z of [-41, 33]) for (const u of [310, 322, 336, 348]) put(u, z + (u % 4) - 1, 12, 10, 0);
  for (const [u, z] of [[355, -28], [366, -34], [356, 18], [368, 25]]) put(u, z, 15, 9, 2);
  // plots: [u0, u1, z0, z1, step, height, crown, kind, how full]
  for (const [a, b, c, d, st, h, w, k, f] of [[20, 76, -62, -30, 9, 7, 6, 0, .75], [22, 76, 30, 62, 10, 12, 10, 2, .85], [95, 150, -64, -30, 8, 5, 4.5, 0, .7], [95, 150, 30, 64, 8, 4.5, 4, 0, .65], [172, 214, -64, -32, 9.5, 8, 7, 0, .5], [234, 258, -64, -30, 9, 9, 6, 1, .8], [268, 296, -64, -30, 11, 11, 9, 2, .8], [234, 258, 30, 62, 12, 7, 6, 0, .6], [300, 352, 44, 58, 10, 15, 6, 3, .8], [300, 350, -62, -50, 10, 14, 9, 2, .8]]) for (let u = a; u <= b; u += st) for (let z = c; z <= d; z += st) if (hash(u, z) < f) put(u + (hash(z, u) - .5) * st * .5, z + (hash(u + 3, z) - .5) * st * .5, h, w, k);
  // between the ring path and the fence: a loose belt of pines, gums and palms
  const belt = (P, n, far, skip) => { const S = P.map((p, i) => [p, P[(i + 1) % P.length]]); S.forEach(([p, q], j) => { const len = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.round(len / n); for (let i = 0; i < m; i++) { const r = hash(i, j), t = (i + .5 + (r - .5) * .6) / m, o = 4 + hash(j, i + 5) * far, u = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t; for (const s of [-1, 1]) { const x = u - s * (q[1] - p[1]) / len * o, y = z + s * (q[0] - p[0]) / len * o; if (inEssais(...world([x, y])) && !skip(x, y)) { put(x, y, r < .2 ? 11 : 13 + r * 5, r < .2 ? 7 : 7 + r * 4, r < .2 ? 1 : r < .8 ? 2 : 0); } } } }); };
  belt(MAIN, 4.2, 23, (u, z) => Math.abs(z + 3) < 15 || u < 46 && z > -6); belt(UPPER, 5, 14, (u, z) => Math.hypot(u + 86, z + 31) < 13 || u > -196 && u < -100 && Math.abs(z + 2) < 20);
  for (let i = 0; i < 16; i++) put(-44 + i * 5, 14 + i * 3.1 + hash(i) * 6, 10, 9, hash(i, 4) < .5 ? 0 : 2); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) put(-46 + i * 6, -1 + s * (13 + i * .6), 9, 8, 0);
  // beyond the avenue: rows beside the view along the axis, palms behind the Andalusian garden, cypresses, a grove at the lake, orchards
  for (let i = 0; i < 9; i++) for (const z of [-25, 21]) put(-190 + i * 8, z, 8, 7, 0);
  const at = (p, q, ...t) => put(...nw(p, q), ...t);
  for (let i = 0; i < 9; i++) at(66, -6 - i * 6, 12, 8, 1); for (const q of [-24, -30, -36, -42]) at(33, q, 9, 2.6, 3); for (const [p, q] of [[14, -12], [14, -52], [30, -8], [30, -56]]) at(p, q, 9, 2.8, 3);
  for (let i = 0; i < 22; i++) { const a = -2.9 + i * .135, r = 20 + hash(i) * 7; at(48 + Math.cos(a) * r, -95 + Math.sin(a) * r * .85, 10 + hash(i, 2) * 4, 6, 1); } for (const [p, q] of [[86, -60], [88, -46], [70, -62]]) at(p, q, 15, 8, 2);
  for (let p = 84; p <= 148; p += 8) for (let q = -58; q <= -8; q += 8) if (Math.hypot(p - 117.5, q + 26.5) > 9 && Math.abs(p - 117.5) > 4 && Math.abs(q + 26.5) > 4 && hash(p, q) < .75 && !(p < 96 && q < -40)) at(p, q, 4.5, 4.2, 0); for (let p = 78; p <= 158; p += 7) for (let q = -128; q <= -72; q += 7) if (Math.abs(p - 117.5) > 4 && Math.hypot(p - 117.5, q + 87) > 8 && hash(q, p) < .8 && inEssais(...world(nw(p, q)))) at(p, q, 5, 4.8, 0);
  for (let i = 0; i < 120; i++) { const u = -262 + hash(i, 1) * 74, z = -110 + hash(i, 2) * 145; if (inEssais(...world([u, z])) && !(u > -196 && Math.abs(z + 2) < 27)) put(u, z, 12 + hash(i, 3) * 5, 9, hash(i, 6) < .25 ? 1 : 2); }
  return [L.filter(t => t.main), L.filter(t => !t.main)].map(pack);
}
export const ownTrees = () => [...essaisTrees(), pack(libraryTree())];
