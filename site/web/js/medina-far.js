// Rabat's medina from far away: the central market, Moulay Slimane Mosque and the Great Mosque as plain volumes. The detailed ones, market.js and mosques.js, are fetched when someone comes near.
// Frames: x and v in metres on the ground, y up, z = -v. Outlines, both minarets' places and the long shop block: OpenStreetMap (ODbL).
import { kit, stage } from './hassan.js';
import { sheet } from './shapes.js';
import { toLocal } from './geo.js';
const turned = a => { const C = Math.cos(a), N = Math.sin(a); return ([x, v]) => [x * C - v * N, x * N + v * C]; };
export const MARKET = { at: [-6.838759, 34.022445], w: 40.75, d: 22.05, block: [-50.5, 45, 30, 40.5], door: 6 }, MT = .394;
// v points into the building for someone in front of the wall towards Mecca; each outline runs against the clock
export const SLIMANE = { at: [-6.83728, 34.0235], line: [[-17.6, -14.7], [12, -14.7], [23.2, 11.3], [-9.8, 22.4], [-17.1, 10.3]], tower: [19.9, 9.7, 4.6, 20, 2.81], wall: 7.4 }, ST = 1.0014;
export const GREAT = { at: [-6.83357, 34.02585], line: [[-29.6, -21.4], [-11.6, -21.8], [17.1, -21.7], [18.3, -1.5], [18.5, 17.3], [12.9, 18.4], [6.6, 18.8], [-18.8, 21.1]], tower: [9.7, 15.9, 5.7, 24.5, 0], wall: 6 }, GT = .7741;
const load = k => () => import('./mosques.js').then(m => m[k]), grow = (p, k) => p.map(q => q.map(v => v * k)), at = (x, v) => [[x - .4, v - .4], [x + .4, v - .4], [x + .4, v + .4], [x - .4, v + .4]];   // at: the first corner of a plain building, which decides if it goes
// what stands around two of them has no plain version: nothing is drawn until someone is near
const none = THREE => ({ group: new THREE.Group(), update() {} }), life = (k, z, r, reach) => ({ build: none, turn: 0, z, ball: [r, 5], reach, sink: 0, load: () => import('./medina-life.js').then(m => m[k]()) });
export const PLACES3 = {
  marche: { more: life('square', 17.6, 75, 380), build: farMarket, turn: MT, land: 18.1, face: 20, z: 18, h: 8, ball: [62, 4], reach: 420, sink: 0, load: () => import('./market.js').then(m => m.buildMarket), clear: [[[-40.7, -22], [40.7, -22], [40.7, 22], [-40.7, 22]], [[-50, 30], [45, 30], [45, 40.2], [-50, 40.2]], at(40.7, 22.1), at(45.1, 40.9)].map(p => p.map(turned(MT))),
    pad: [{ z: 17.95, soft: 12, poly: [[-51, 41], [-51, 29], [-41.5, 22], [-41.5, -24], [41.5, -24], [41.5, 22], [46, 29], [46, 41]].map(turned(MT)) }] },
  slimane: { build: farMosque(SLIMANE), turn: ST, land: 18.6, face: 141, z: 19.95, h: 28, ball: [30, 12], reach: 420, sink: .2, load: load('buildSlimane'), clear: [grow(SLIMANE.line, .98), at(-17.7, -14.7)].map(p => p.map(turned(ST))) },
  mosqueerabat: { more: life('yards', 19, 210, 560), build: farMosque(GREAT), turn: GT, land: 18.4, face: 136, z: 19.2, h: 34, ball: [38, 15], reach: 460, sink: .5, load: load('buildGreat'), clear: [...[grow(GREAT.line, .98), at(-18.8, 21.2)].map(p => p.map(turned(GT))), [[118, -70], [132, -70], [132, -54], [118, -54]]] },
};
// the plain minarets of both mosques give way, and a second one that the map's data put beside the Great Mosque by mistake
let spots; export const inMedina = (x, y) => (spots ||= [[SLIMANE, ST, SLIMANE.tower], [GREAT, GT, GREAT.tower], [GREAT, GT, [-38.3, 21.8]]].map(([m, a, t]) => { const p = toLocal(...m.at), q = turned(a)(t); return [p[0] + q[0], p[1] + q[1]]; })).some(p => Math.hypot(x - p[0], y - p[1]) < 5);
// The stretch of the Andalusian wall in front of the market was pulled down to build it (1922 to 1925), though the map still draws it.
export function breach(walls) {
  const [X, Y] = toLocal(...MARKET.at), C = Math.cos(MT), N = Math.sin(MT), gone = ([x, y]) => { const e = x - X, n = y - Y, u = e * C + n * N, v = n * C - e * N; return Math.abs(u) < 43 && Math.abs(v + 22) < 4; }, w = [];
  for (const l of walls.w) { if (!l.some(gone)) { w.push(l); continue; } let run = []; for (const p of l) if (gone(p)) { if (run.length > 1) w.push(run); run = []; } else run.push(p); if (run.length > 1) w.push(run); }
  return { ...walls, w, t: walls.t.filter(p => !gone(p)) };
}
// a pitched roof from p to q, and a minaret's pointed top
export const gable = (THREE, K, bin, p, q, half, y0, y1, c) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), a = -(q[1] - p[1]) / L * half, b = (q[0] - p[0]) / L * half, s = Math.hypot(half, y1 - y0); K.put(bin, sheet(THREE, [[1, y0, 0], [0, y1, s], [-1, y0, 2 * s]].map(([k, y, v]) => [[p[0] + a * k, y, -p[1] - b * k, 0, v], [q[0] + a * k, y, -q[1] - b * k, L, v]]), true), { c }); };
export const ring = (THREE, K, bin, line, y0, y1, t, c) => line.forEach((a, i) => { const b = line[(i + 1) % line.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); K.put(bin, K.box(L, y1 - y0, t).translate(L / 2, 0, -t / 2), { x: a[0], y: y0, z: -a[1], ry: Math.atan2(b[1] - a[1], b[0] - a[0]), c }); });
export const slab = (THREE, K, bin, line, y, c, holes = []) => { const V = p => p.map(q => new THREE.Vector2(...q)), s = new THREE.Shape(V(line)); s.holes = holes.map(h => new THREE.Path(V(h))); K.put(bin, new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), { y, c }); };
// roofs of the two prayer halls: [from, to, half width, green?]
export const NAVES = {
  slimane: [[[-16.6, -11.7], [12.6, -11.7], 2.75], [[-16.6, -6.2], [15, -6.2], 2.75], [[-13.7, -1.2], [-13.7, 11.3], 1.9], [[-9.9, -1.2], [-9.9, 12.1], 1.9], [[9.8, -1.2], [9.8, 12.8], 1.9], [[13.6, -1.2], [13.6, 11.5], 1.9]],
  great: [...Array.from({ length: 7 }, (_, i) => [[-14.2 + i * 4.72, -17.3], [-14.2 + i * 4.72, 4.4], 2.36]), [[-21, -19.5], [16.6, -19.5], 2], [[-22.5, 6.6], [17.8, 6.6], 2.2]],
};
export function farMosque(m) {
  return (THREE, { site = null } = {}) => {
    const K = kit(THREE), S = stage(THREE, site), g = m === GREAT, [x, v, w, h, a] = m.tower, t = (s, y0, y1, c) => K.put('wall', K.box(s, y1 - y0, s), { x, y: y0, z: -v, ry: a, c }), skin = g ? 0xb08a62 : 0xf1ede2;
    ring(THREE, K, 'wall', m.line, -2.5, m.wall, .5, g ? 0xf0ece2 : 0xdcc08f); slab(THREE, K, 'wall', m.line, g ? 4 : 4.6, 0xc9c3b4); for (const n of NAVES[g ? 'great' : 'slimane']) gable(THREE, K, 'wall', n[0], n[1], n[2], 4.7, 6.6, 0x3b6048);
    t(w, -2, h, skin); t(w * 1.05, h - 1.5, h + .5, g ? skin : 0xe2c48f); t(w * .46, h, h + 4.5, skin); K.put('wall', new THREE.ConeGeometry(w * .37, 1.8, 4).translate(0, .9, 0), { x, y: h + 4.5, z: -v, ry: a + Math.PI / 4, c: 0x2f7a52 }); K.put('wall', K.lathe([[0, 0], [.1, 0], [.3, .7], [.1, 1.3], [.18, 1.7], [0, 2.3]], 6), { x, y: h + 6.2, z: -v, c: 0x3f7d55 });
    S.add(K.done('wall'), S.mat({ side: THREE.DoubleSide }, 'vec3(1.,.74,.4)*(.1+.5*exp(-max(y-8.,0.)/12.)*step(7.9,y))'), 'wall', 1); S.update({}); return { group: S.g, update: S.update };
  };
}
export function farMarket(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), { w, d, door, block: [a, b, c, e] } = MARKET, bx = (x0, x1, v0, v1, y0, y1, c) => K.put('wall', K.box(x1 - x0, y1 - y0, v1 - v0), { x: (x0 + x1) / 2, y: y0, z: -(v0 + v1) / 2, c });
  bx(-w + 3, w - 3, -d + 3, d - 3, -1, 4, 0xa58a68); bx(-w, w, -d, d, 3.7, 4.9, 0xf2eee4); bx(a, b, c + 3, e, -1, 4, 0xa58a68); bx(a, b, c, e, 3.7, 4.9, 0xf2eee4);
  for (const v of [-5.9, 5.9]) bx(-15, 26, v - 1, v + 1, 4.9, 5.7, 0x9fb9bb); for (const x of [-14, 25]) bx(x - 1, x + 1, -5.9, 5.9, 4.9, 5.7, 0x9fb9bb); for (const s of [-1, 1]) { bx(door - 3.5, door + 3.5, s > 0 ? d - 3 : -d - .6, s > 0 ? d + .6 : -d + 3, 0, 6.6, 0xd6b98b); bx(door - 2.2, door + 2.2, s * d - .2, s * d + .2, 7.4, 8.5, 0x12946a); }
  for (let x = -w + .4; x < w; x += 4.45) for (const v of [-d + .35, d - .35, c + .35]) bx(x - .3, x + .3, v - .3, v + .3, -.5, 3.8, 0xd9bf95);
  S.add(K.done('wall'), S.mat({}, 'vec3(1.,.8,.5)*(.12+.3*exp(-max(y,0.)/4.))'), 'wall', 1); S.update({}); return { group: S.g, update: S.update };
}
