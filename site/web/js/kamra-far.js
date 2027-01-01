// Al Kamra (القامرة), Rabat's bus station until the end of 2022, from far away: the folded concrete dome and its garden. The detailed one is kamra.js, fetched when someone comes near.
// Frame: x east, z south, y up from the paving; zero is the middle of the dome.
import { kit, stage } from './hassan.js';
import { toLocal } from './geo.js';
import { sheet } from './shapes.js';
const AT = [-6.867042, 33.991025], PI = Math.PI;
export const FOLDS = 20, Z = 33.1, BOWL = [-36, -27, 13];   // folds of the roof; the sunken circle in the garden: east, north, radius of its floor
// outline of the grounds, metres east and north
export const SITE = [[-103, -82], [-67, -107], [-42, -127], [-29, -136], [-12, -112], [22, -59], [37, -34], [42, -13], [41, -6], [38, 7], [31, 18], [22, 26], [9, 35], [-2, 37], [-7, 35], [-21, 24], [-30, 13], [-37, 5], [-41, -1], [-55, -7], [-88, -58]];
export const within = (P, x, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) r = !r; } return r; };
let at; const place = () => at ||= toLocal(...AT);
export const inKamra = (x, y) => { const [px, py] = place(); return Math.hypot(x - px, y - py) < 180 && within(SITE, x - px, y - py); };
export const kamraSite = () => SITE.map(([e, n]) => [e + place()[0], n + place()[1]]);
export const KAMRA = { turn: 0, z: Z, h: 17, ball: [120, 6], reach: 620, long: 60, sink: 0, load: () => import('./kamra.js').then(m => m.buildKamra),
  pad: [{ z: Z - .2, soft: 9, poly: SITE }, { z: Z - .9, soft: 10, r: 32, at: [BOWL[0], BOWL[1]] }], clear: [SITE, [[-56, -7], [-48, -6], [-41, -12], [-75, -67], [-89, -59]]] };
export const LAMPS = [[-20, -33], [-8, -38], [8, -36], [-27, -46], [-46, -46], [-57, -32], [-52, -14], [-38, -58], [-46, -74], [-30, -76], [-24, -95], [-44, -96], [-36, -118], [-66, -62], [-76, -74], [-2, -62], [30, -16], [30, 8], [-28, 6], [0, 31]];
export const kamraLamps = () => { const [px, py] = place(); return { outline: kamraSite(), rows: LAMPS.flatMap(([e, n]) => [e + px, n + py, Z + 4.3, 0, 0, 3, 0]) }; };

// the roof at an angle counted in half folds (even: ridge, odd: valley) and a distance from the middle
export const rim = k => k % 2 ? 24.3 : 26.2;
export const roof = (k, t) => { const r = 1.6 + (rim(k) - 1.6) * t, a = k * PI / FOLDS; return [Math.cos(a) * r, k % 2 ? 12.6 - 7.2 * t ** 1.35 : 13.1 - 3.5 * t ** 1.5, Math.sin(a) * r]; };
export const ring = (r, y, n = FOLDS * 2, e = 0, s = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * PI * 2; return [e + Math.cos(a) * r, y, s + Math.sin(a) * r]; });
export const folds = (THREE, drop, steps, flip) => sheet(THREE, Array.from({ length: steps + 1 }, (_, j) => Array.from({ length: FOLDS * 2 + 1 }, (_, k) => { const p = roof(k, j / steps); return [p[0], p[1] - drop, p[2], k, j / steps * 12]; })), flip).toNonIndexed();
export function lawn(K, y, c) { const g = K.plate(SITE, [Array.from({ length: 24 }, (_, i) => [BOWL[0] + Math.cos(i / 12 * PI) * 17.5, BOWL[1] + Math.sin(i / 12 * PI) * 17.5])], 2.4).rotateX(-PI / 2); K.put('lawn', g, { y, c }); }
export function farKamra(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), disc = (r, e, n, y, c) => K.put('pave', new THREE.CircleGeometry(r, 24).rotateX(-PI / 2), { x: e, y, z: -n, c });
  lawn(K, .05, 0x77904e); disc(29, 0, 0, .1, 0xcfc8ba); disc(18, BOWL[0], BOWL[1], -.35, 0xd6cfc1); disc(10, -35, -105, .1, 0xcfc8ba);
  const g = folds(THREE, 0, 2, false); g.computeVertexNormals(); K.put('roof', g, { c: 0xc9c6be }); K.put('wall', new THREE.CylinderGeometry(20.5, 20.5, 8.6, 40, 1, true), { y: 4.3, c: 0x6d8688 });
  S.add(K.done('lawn'), S.mat({}, 'vec3(1.,.9,.7)*.06'), 'lawn'); S.add(K.done('pave'), S.mat({}, 'vec3(1.,.9,.72)*.2'), 'pave'); S.add(K.done('roof'), S.mat({ side: THREE.DoubleSide }, 'vec3(1.,.88,.66)*.3'), 'roof', 1); S.add(K.done('wall'), S.mat({}, 'vec3(2.,1.7,1.2)*.6'), 'wall', 1);
  return { group: S.g, update: S.update };
}
