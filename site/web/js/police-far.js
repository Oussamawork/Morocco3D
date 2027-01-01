// Headquarters of the national police (DGSN) in Hay Riad from far away: plain volumes on their lawns. The detailed one is police.js, fetched when someone comes near.
// Frame: x runs across the site (roughly east), v along its axis (roughly north), y up, z = -v. Zero lies between the first two pavilions of the garden.
// Places and outlines: OpenStreetMap, compared with published pictures of the site from above. Heights are read from press photographs, good to a metre or two.
import { kit, stage } from './hassan.js';
import { toLocal } from './geo.js';
const TURN = .2115, C = Math.cos(TURN), N = Math.sin(TURN), hash = i => { const s = Math.sin(i * 127.1 + 1.3) * 43758.5453; return s - Math.floor(s); };
export const SHIFT = 70;   // the landmark's own point lies at v = 70, in the main building
const out = ([x, v]) => [x * C - (v - SHIFT) * N, x * N + (v - SHIFT) * C];
const SITE = [[150, -443], [150, 212], [39, 217], [-143, 176], [-146, -257], [-145, -458], [118, -463]];
const inside = (x, v) => { let r = false; for (let i = 0, j = SITE.length - 1; i < SITE.length; j = i++) { const [a, b] = SITE[i], [c, d] = SITE[j]; if ((b > v) !== (d > v) && x < (c - a) * (v - b) / (d - b) + a) r = !r; } return r; };
// the map's own trees and lamps are older than the buildings: none of them inside the site.
let at;
export const inPolice = (x, y) => { const [px, py] = at ||= toLocal(-6.85089, 33.95143), e = x - px, n = y - py; return Math.abs(e) < 620 && Math.abs(n) < 620 && inside(e * C + n * N, n * C - e * N + SHIFT); };
export const POLICE = { turn: TURN, z: 83.3, h: 39, ball: [590, 15], reach: 900, long: 170, sink: 0, load: () => import('./police.js').then(m => m.buildPolice), pad: [{ z: 83.2, soft: 16, poly: SITE.map(out) }], clear: [SITE.map(out)] };

export const BLOCKS = [1, -1].flatMap(s => [-7.5, -82, -156].map(v => [s, v]));          // six office blocks: side, middle
export const LOW = [   // the buildings south of the avenue, only as plain volumes: x0, x1, v0, v1, height
  [-88, -52, -346, -315, 11], [-96, -52, -393, -346, 8], [-87, -53, -424, -395, 9], [-23, 24, -350, -337, 9], [-20, 22, -373, -350, 7], [-23, 24, -419, -377, 12], [53, 84, -360, -314, 11], [53, 84, -378, -360, 6], [53, 84, -422, -378, 11], [42, 53, -397, -339, 6], [84, 95, -410, -335, 5], [-118, -99, -371, -355, 5], [-117, -105, -414, -390, 5]];
// flat areas in drawing order: [kind, x0, x1, v0, v1]
const both = (k, a, b, v0, v1) => [[k, a, b, v0, v1], [k, -b, -a, v0, v1]];
export const AREAS = [
  ['road', -125, -113, -444, 134], ['road', 127, 139, -436, 180], ['road', -125, 139, -456, -444], ['road', -125, 139, -299, -254], ['road', 32, 41, -444, -299], ...[-264, -276, -288].map(v => ['grass', -100, 92, v - 1.7, v + 1.7]),
  ['court', -27, 27, 86, 146], ['court', -48, 48, 36, 52], ['court', -27.5, 27.5, -171, -47], ['edge', -31, -27.5, -171, -47], ['edge', 27.5, 31, -171, -47],
  ...both('path', 34.5, 40.5, -256, 36), ...both('path', 104, 108, -252, 30), ...[0, -75, -149, -222.5].flatMap(v => both('path', 40, 109, v - 19.6 + 15.5, v + 2)),
  ...both('water', 31.6, 33.8, -246, 32), ['path', -31, 31, -1.6, 1.6], ['path', -32, 32, -40.5, -37.5], ['path', -3.4, 3.4, 8, 38], ['path', -16, 16, -46, -26],
  ['path', -47, -38, -444, -299], ['path', -98, 98, -253, -248], ['court', 57, 107, 40, 142], ['water', 57, 107, 142, 168], ['path', -58, -54, 40, 150]];
export const NROAD = [[-128, 131], [-79, 143], [-36, 157], [-5, 164], [43, 176], [107, 184], [134, 187]], RING = [-5, 164, 21];
const row = (n, f) => Array.from({ length: n }, (_, i) => f(i));
export const PALMS = [...row(8, i => [(i % 2 ? 1 : -1) * 19, 96 + (i >> 1) * 13]), ...row(36, i => [-96 + (i % 12) * 17, [-264, -276, -288][i / 12 | 0]]), ...row(14, i => [108.5, -240 + i * 19]), ...row(14, i => [-109.5, -240 + i * 19]), ...row(8, i => [(i % 2 ? 1 : -1) * (12 + (i >> 1) * 5), 30 - (i >> 1) * 7]), ...row(34, i => { const k = i % 17, q = i / 17 | 0; return [-120 + k * 10, 160 + q * 15 + k * 2.1]; }), ...row(16, i => [i % 2 ? 111 : -64, 46 + (i >> 1) * 13])].filter(([x, v]) => Math.hypot(x + 5, v - 164) > 24);
export const TREES = [...row(76, i => { const s = i % 2 ? 1 : -1, k = i >> 1; return [s * 29.3, 28 - k * 7]; }).filter(([, v]) => v > -45 || v < -174), ...row(26, i => [-24 + (i * 37 % 49), 3 + (i * 17 % 30)]).filter(([x]) => Math.abs(x) > 8), ...row(20, i => [-26 + (i * 23 % 53), -5 - (i * 13 % 19)]), ...row(60, i => [(i % 2 ? 1 : -1) * (43 + hash(i) * .8), 20 - (i >> 1) * 8.9]), ...row(30, i => [(i % 2 ? 1 : -1) * (36 + hash(i) * 11), 126 + hash(i + 50) * 16]).filter(([x]) => x < 54)];

export function farPolice(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), b = (x0, x1, v0, v1, y0, y1, c = 0xe9e0cd, bin = 'wall') => K.put(bin, K.box(x1 - x0, y1 - y0, v1 - v0), { x: (x0 + x1) / 2, y: y0, z: -(v0 + v1) / 2, c }); S.g.position.z = SHIFT;
  const GREEN = 0x4f7a35, GLASS = 0x3c5f80, roof = (x0, x1, v0, v1, y) => b(x0 + .5, x1 - .5, v0 + .5, v1 - .5, y, y + .05, GREEN), bands = (x0, x1, v0, v1, y, n) => { for (let i = 0; i < n; i++) b(x0, x1, v0, v1, y + i * 4.05 + 1.5, y + i * 4.05 + 3.5, GLASS, 'glass'); };
  for (const [s, v] of BLOCKS) { const q = (a, z, v0, v1, ...r) => b(Math.min(a * s, z * s), Math.max(a * s, z * s), v0, v1, ...r); for (const [v0, v1] of [[v + 8.5, v + 26], [v - 26, v - 8.5]]) { q(46, 102, v0, v1, 0, 25.5); bands(s > 0 ? 51 : -97, s > 0 ? 97 : -51, v0 - .1, v1 + .1, 0, 6); roof(s > 0 ? 46 : -102, s > 0 ? 102 : -46, v0, v1, 25.5); } q(65, 89, v - 8.5, v + 8.5, 0, 24); }
  b(-23, 23, -241, -199, 0, 17.6); roof(-23, 23, -241, -199, 17.6); bands(-20, 20, -241.1, -198.9, 0, 4); b(-8, 8, -199, -197.6, 0, 13.5, 0x22262e);
  // main building: wings, glass front, upper floors, roof
  b(28.5, 47.5, 50, 121, 0, 27.2, 0xd9c8a8); b(-47.5, -28.5, 50, 104, 0, 27.2, 0xd9c8a8); b(26.5, 49.5, 50, 123, 20.9, 22.6, 0xf3f1ec); b(-49.5, -26.5, 50, 106, 20.9, 22.6, 0xf3f1ec); b(-28.5, 28.5, 50, 86, 0, 20.6, 0x3f73a8, 'glass'); b(-10.2, 10.2, 86, 89.5, 0, 21.9, 0x1d222c); b(-8, 8, 89.5, 89.6, 0, 19.6, 0xc0404a, 'glass');
  b(-43, 43, 51, 78, 20.6, 33, 0x777b82); bands(-43.1, 43.1, 50.9, 78.1, 20.6, 3); b(-27, 27, 53, 73, 33, 36.9, GLASS, 'glass'); b(-34.5, 34.5, 49, 80, 36.9, 38.6, 0xf3f1ec);
  b(71.5, 95, 120, 141, 0, 12, 0xf3f1ec); b(68, 97, 45, 117, 0, 13, 0xd9c8a8); b(-98, -68, 42, 84, 0, 6.5); roof(-98, -68, 42, 84, 6.5);
  for (const [x0, x1, v0, v1, h] of LOW) { b(x0, x1, v0, v1, 0, h, 0xf1eee6); roof(x0, x1, v0, v1, h); } b(-111, -107, -368, -364, 0, 21, 0xf3f1ec);
  for (const s of [-1, 1]) { b(s * 37.5 - 2.6, s * 37.5 + 2.6, -255, 33, 4.3, 5, GREEN); for (const v of [0, -75, -149, -222.5]) b(s * 37.5 - 4.2, s * 37.5 + 4.2, v - 4.2, v + 4.2, 6, 6.8, 0xf3f1ec); }
  b(-6.6, 6.6, -36, -33.5, 0, 13.6, 0x1d222c); b(-13, 13, -36, -33.5, 0, 7.2, 0x1d222c); b(-.15, .15, -110.1, -109.9, 0, 24, 0xdddddd);
  S.add(K.done('wall'), S.mat({}, 'vec3(1.,.8,.52)*(.5*exp(-y/9.)+.1)'), 'wall', 1); S.add(K.done('glass'), S.mat({ roughness: .3 }, 'vec3(4.,2.6,1.3)*.45'), 'glass', 1);
  const list = (P, k) => P.map(([x, v], i) => [x, 0, -v, k * (.85 + hash(i) * .3), k * (.85 + hash(i + 9) * .3)]);
  K.put('tree', new THREE.IcosahedronGeometry(1.5, 0), { y: 1.9 }); S.many(K.done('tree'), S.mat({ color: 0x4e7034 }), 'trees', list(TREES, .8), 1); K.put('palm', new THREE.ConeGeometry(2.7, 1.5, 7), { y: 7 }); K.put('palm', K.box(.5, 7, .5), {}); S.many(K.done('palm'), S.mat({ color: 0x627843 }), 'palms', list(PALMS, 1), 1);
  ground(THREE, K, S); S.update({}); return { group: S.g, update: S.update };
}
// lawns, roads, paths and water. maps: textures of the detailed version
export function ground(THREE, K, S, maps = {}) {
  const TINT = { lawn: 0x66893f, grass: 0x66893f, road: 0x63666a, court: 0xe3d3b8, edge: 0xf0e8d8, path: 0xdccbae, water: 0x3d6690 }, groups = ['lawn', 'road', 'pave', 'grass', 'water'], of = { lawn: 'lawn', road: 'road', grass: 'grass', water: 'water' };
  const poly = (bin, P, y, c) => K.put(bin, new THREE.ShapeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(...p)))).rotateX(-Math.PI / 2), { y, c }), rect = (k, x0, x1, v0, v1) => poly(of[k] || 'pave', [[x0, v0], [x1, v0], [x1, v1], [x0, v1]], .03, TINT[k]), circle = (x, v, r) => row(28, i => [x + Math.cos(i / 14 * Math.PI) * r, v + Math.sin(i / 14 * Math.PI) * r]);
  poly('lawn', SITE.map(([x, v]) => [x * .985, v < 0 ? v + 4 : v - 3]), .01, TINT.lawn); for (const a of AREAS) rect(...a);
  for (let i = 1; i < NROAD.length; i++) { const [a, c] = [NROAD[i - 1], NROAD[i]], L = Math.hypot(c[0] - a[0], c[1] - a[1]), x = -(c[1] - a[1]) / L * 5, v = (c[0] - a[0]) / L * 5; poly('road', [[a[0] - x, a[1] - v], [c[0] - x, c[1] - v], [c[0] + x, c[1] + v], [a[0] + x, a[1] + v]], .03, TINT.road); }
  poly('road', circle(...RING), .03, TINT.road);
  const style = { lawn: 'vec3(1.,.9,.6)*.1', grass: 'vec3(1.,.9,.6)*.1', road: 'vec3(1.,.85,.6)*.16', pave: 'vec3(1.,.82,.55)*.3', water: 'vec3(.5,.75,1.)*.25' };
  groups.forEach((k, i) => { S.add(K.done(k), S.mat({ map: maps[k] || null, roughness: k === 'water' ? .15 : .92, polygonOffset: true, polygonOffsetFactor: -1 - i, polygonOffsetUnits: -4 - i * 4 }, style[k]), 'ground-' + k).renderOrder = -2 + i * .1; });
}
