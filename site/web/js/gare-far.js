// Rabat's intercity bus station (gare routière, opened at the end of 2022) from far away: the long shell on its terrace, the forecourt and the offices. The detailed one is gare.js, fetched when someone comes near.
// Frame: x runs along the building (north-north-east), z across it towards the railway (east-south-east), y up from the lanes of the coaches. The terrace lies D above them, the road of the taxis F.
import { kit, stage } from './hassan.js';
import { toLocal } from './geo.js';
import { sheet } from './shapes.js';
export const D = 5.5, F = 4.2, TURN = 1.2493, C = .316, N = .949;
const out = ([u, w]) => [u * C + w * N, u * N - w * C], AT = [-6.88211, 33.96833];
// outline of the shell: [x, west side, east side]
const LENS = [[-97, -1, 4], [-76, -6, 9.4], [-54, -9, 13], [-42, -10, 14.4], [-21, -12, 16.4], [3, -13, 18], [21, -13, 18], [38, -11.5, 17.8], [56, -9, 15.1], [76, -5, 11.3], [99, 0, 4.1]];
export const lens = x => { let i = 1; while (i < LENS.length - 1 && LENS[i][0] < x) i++; const [a, b] = [LENS[i - 1], LENS[i]], t = (x - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
export const ridge = x => [2.4 - x * .002, D + 6.2 + 8.6 * (1 - (x / 104) ** 2)];   // place and height of the ridge
// a point on the shell: side -1 west (the higher half), 1 east; t from the foot (0) to the ridge (1)
export const skin = (x, side, t, off = 0) => { const [a, b] = lens(x), [r0, h] = ridge(x), r = side < 0 ? r0 : r0 + 2.1 * (1 - (x / 104) ** 2), a0 = t * 1.38, e = side < 0 ? a : b, top = side < 0 ? h : h - 1.5, k = (Math.cos(a0) - .19) / .81; return [x, D + (top - D) * Math.sin(a0) / .982 + off * Math.sin(a0), r + (e - r) * Math.max(0, k) ** .86 + side * off * Math.cos(a0)]; };
export const DECK = [[-112, -17], [112, -17], [122, -14], [128, -7], [130, 2], [128, 11], [122, 18], [112, 21], [-104, 21], [-114, 18], [-119, 11], [-121, 2], [-119, -7], [-114, -15]];
export const YARD = [[-85, -45], [90, -45], [99, -49], [105, -57], [103, -68], [96, -76], [86, -82], [-84, -82], [-108, -77], [-116, -66], [-112, -50]];   // the raised forecourt
export const PLAZA = [[-88, -31], [88, -31], [88, -44.6], [-88, -44.6]], BRIDGES = [-42, 3, 50];
// the lanes of the coaches, with the park for long stays in the north; and all the ground the model brings
const COURT = [[126, -31], [156, -22], [206, -21], [234, -17], [248, -9], [254, 5], [254, 52], [248, 60], [140, 61], [-130, 57], [-142, 20], [-142, -12], [-128, -31]];
const SITE = [[-168, -84], [-116, -94], [88, -94], [116, -76], ...COURT.slice(0, 7), [250, 77], [-134, 77], [-150, 20], [-150, -14], [-170, -32]];
// height of the grass bank between the lanes and the railway
export const bank = (u, w) => .1 + Math.min(1, Math.max(0, (w - 57) / 19)) * (3.6 - u * .006);
const inside = (u, w) => { let r = false; for (let i = 0, j = SITE.length - 1; i < SITE.length; j = i++) { const [a, b] = SITE[i], [c, d] = SITE[j]; if ((b > w) !== (d > w) && u < (c - a) * (w - b) / (d - b) + a) r = !r; } return r; };
// the same outline for streets.js: the station brings its own lanes and paint
export const gareSite = () => SITE.map(p => { const [e, n] = out(p), [x, y] = place(); return [e + x, n + y]; });
let at; const place = () => at ||= toLocal(...AT);
const own = (x, y) => { const [px, py] = place(), e = x - px, n = y - py; return [e * C + n * N, e * N - n * C]; };
export const world = (u, w) => { const [px, py] = place(), [e, n] = out([u, w]); return [e + px, n + py]; };
export const inGare = (x, y) => { const [u, w] = own(x, y); return Math.abs(u) < 260 && inside(u, w); };
export const gareTop = (x, y) => inGare(x, y) ? 36.8 + (own(x, y)[0] < 138 && own(x, y)[1] < 56 ? D : 0) : 0;   // night.js lays its light on the terrace and the raised forecourt
export const GARE = { turn: TURN, z: 36.8, h: 22, ball: [275, 8], reach: 800, long: 100, sink: 0, load: () => import('./gare.js').then(m => m.buildGare),
  pad: [{ z: 36.3, soft: 12, poly: [[-166, -78], [-112, -86], [90, -86], [112, -62], [126, -31], [158, -28], [234, -25], [262, -4], [264, 62], [250, 80], [-164, 80], [-176, 20], [-172, -24], [-166, -56]].map(out) }, { z: 34.6, soft: 7, poly: [[-146, 48], [252, 48], [256, 86], [-146, 86]].map(out) }],
  clear: [[[-182, -18], [-182, 70], [150, 70], [150, -50], [-100, -50]].map(out)] };
// lamps for night.js: on the terrace, along the coaches and over the taxis
export const LAMPS = [...[-100, -72, -44, -16, 12, 40, 68, 96].flatMap(u => [[u, -30.5, 9], [u, 33.8, 9]]), ...[-88, -56, -24, 8, 40, 72].map(u => [u, -66, F + 10]), ...[-108, 112].map(u => [u, 2, D + 6]), ...[172, 204, 236].map(u => [u, 33, 9])];
export const gareLamps = () => { const [px, py] = place(), w = p => { const [e, n] = out(p); return [e + px, n + py]; }; return { outline: SITE.map(w), rows: LAMPS.flatMap(p => [...w(p), 36.8 + p[2], 0, 0, 3, 1]) }; };

export function tools(THREE) {
  const K = kit(THREE);
  return { K, bx: (bin, x0, x1, z0, z1, y0, y1, c) => K.put(bin, K.box(x1 - x0, y1 - y0, z1 - z0), { x: (x0 + x1) / 2, y: y0, z: (z0 + z1) / 2, c }),
    slab: (bin, poly, y, deep, c) => K.put(bin, K.plate(poly.map(([u, w]) => [u, -w]), [], deep).rotateX(-Math.PI / 2), { y, c }) };
}
// what both versions share: the yard of the coaches, the terrace, the forecourt on its bank, the offices
export function ground({ K, bx, slab }, THREE) {
  slab('yard', COURT, .06, 1, 0x62625f);
  slab('deck', DECK, D, .9, 0xd8d3c8); slab('yardtop', YARD, F, .6, 0x6a6a67); slab('deck', PLAZA, D, D + 1, 0xd2ccc0);
  const c = [0, -62], grow = ([u, w]) => { const e = Math.hypot(u - (Math.abs(u) > 80 ? Math.sign(u) * 80 : u), w - c[1]) || 1, du = u - (Math.abs(u) > 80 ? Math.sign(u) * 80 : u); return [u + du / e * 15, w + (w - c[1]) / e * 15]; }, ring = [...YARD, YARD[0]];
  K.put('grass', sheet(THREE, [ring.map(([u, w]) => [u, F - .05, w]), ring.map(p => { const [u, w] = grow(p); return [u, -3.4, Math.min(w, -32)]; })], false), { c: 0x7f8b55 });
  slab('grass', [[-84, -31.2], [-128, -31.2], [-142, -12], [-150, -14], [-172, -31], [-172, -62], [-112, -84], [-84, -60]], .02, .8, 0x7f8b55);
  K.put('grass', sheet(THREE, [57, 63, 70, 76, 86].map((w, i) => [-131, -60, 20, 100, 180, 253].map(u => [u, i < 4 ? bank(u, w) - .05 : -2, w + (i && u > 140 ? 2.5 : i ? 0 : u > 140 ? 2.5 : 0)])), true), { c: 0x7f8b55 });
  K.put('grass', sheet(THREE, [0, 1].map(j => [[126, -31], [156, -22], [206, -21], [234, -17], [248, -9], [254, 5], [254, 62]].map(([u, w], i) => [u + j * [2, 3, 3, 7, 11, 13, 13][i], .07 - j * 1.3, w - j * [13, 13, 13, 11, 8, 3, 0][i]])), false), { c: 0x7f8b55 });
  for (const u of BRIDGES) { bx('deck', u - 6, u + 6, -31, -16, D - .9, D + .01, 0xd8d3c8); bx('deck', u - 6, u + 6, 20, 46, D - .9, D + .01, 0xd8d3c8); }
  bx('office', -47, 53, 46, 53.5, D - .7, 11, 0xeeece6); bx('office', -52, -40, 45, 54.5, 0, 13.2, 0xe6e3dc); bx('office', 46, 58, 45, 54.5, 0, 13.2, 0xe6e3dc); bx('dark', -40, 46, 47.5, 53, 0, D - .7, 0x3f4a4e); bx('dark', -40, 46, 45.94, 46, 7, 9.4, 0x3f4a4e);
}
export function farGare(THREE, { site = null } = {}) {
  const T = tools(THREE), { K, bx } = T, S = stage(THREE, site), X = Array.from({ length: 15 }, (_, i) => -97 + i * 14);
  ground(T, THREE); for (const s of [-1, 1]) K.put('shell', sheet(THREE, [0, .25, .5, .75, 1].map(t => X.map(x => skin(x, s, t))), s > 0), { c: s < 0 ? 0xe3e4e2 : 0xefebe0 });
  bx('dark', -118, 118, -6.5, 10.5, 0, D - .9, 0x6c7172);
  const two = THREE.DoubleSide; for (const [k, glow, cast] of [['yard', .2, 0], ['deck', .24, 1], ['yardtop', .2, 1], ['grass', .05, 0], ['office', .25, 1], ['dark', .5, 0], ['shell', .2, 1]]) S.add(K.done(k), S.mat({ side: k === 'grass' || k === 'shell' ? two : THREE.FrontSide }, `vec3(1.,.93,.78)*${glow.toFixed(2)}`), k, cast);
  return { group: S.g, update: S.update };
}
