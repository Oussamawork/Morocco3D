// Old Salé from far away: the Marinid Medersa and the Great Mosque as plain volumes. The detailed ones are medersa.js and mosque-sale.js, fetched when someone comes near.
import { kit, stage } from './hassan.js';
const placed = (turn, ox = 0, oy = 0) => { const C = Math.cos(turn), N = Math.sin(turn); return ([x, z]) => [ox + x * C + z * N, oy + x * N - z * C]; };
const WARM = 'vec3(1.,.72,.42)*(.16+.4*exp(-max(y,0.)/6.))', solid = K => (x0, x1, y0, y1, z0, z1, c) => K.put('wall', K.box(x1 - x0, y1 - y0, z1 - z0), { x: (x0 + x1) / 2, y: y0, z: (z0 + z1) / 2, c });
// Medersa: x runs along the street front (to the right for someone facing it, north-west), y up, z towards the street. Zero is the middle of the door, at street level.
const MT = 2.541;
export const MEDERSA = { turn: MT, z: 23.5, h: 13, ball: [17, 6], reach: 420, sink: .3, load: () => import('./medersa.js').then(m => m.buildMedersa), clear: [[[-17, 13], [13, 13], [8, -11.5], [-16.4, -11.5]].map(placed(MT))] };
export function farMedersa(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), b = solid(K), E = 0xdcb98c;
  b(-9.8, 7.2, -2, 11.2, -10.4, 0, E); b(-15.4, -9.8, -2, 7.9, -9.6, 0, E); b(-2.25, 2.25, 0, 6.7, 0, .2, 0xc99b64); b(-.75, .75, 1.1, 4.3, .2, .25, 0x33211a); b(-2.5, 2.5, 6.7, 9.8, 0, 1.3, 0x4a3226); b(-7.9, 1, 11.2, 11.25, -7.9, -2.6, 0x55483c); b(-5.6, -2.6, -1, 3.6, 0, .9, 0xc99b64);
  K.put('wall', new THREE.ConeGeometry(3.6, 2, 4).rotateY(Math.PI / 4).translate(0, 1, 0), { x: -12.5, y: 7.9, z: -4.8, c: 0x3d6b4c }); S.add(K.done('wall'), S.mat({}, WARM), 'wall', 1); return { group: S.g, update: S.update };
}
// Great Mosque: x runs north-east, z towards the street in front of the great gate (south-east). Zero is near the foot of the minaret, at the level of its court.
const GT = .965, GC = Math.cos(GT), GN = Math.sin(GT);
export const MOSQUE = { land: 18, face: 325, turn: GT, z: 25.7, h: 40, ball: [62, 14], reach: 560, sink: 1, load: () => import('./mosque-sale.js').then(m => m.buildMosque), clear: [[[-66.5, -46], [-21.5, -46], [-4, -27], [14, -21.5], [14, 10.5], [-4, 17.5], [-8.5, 23], [-34, 23], [-34, 36], [-54, 36], [-54, 21.5], [-66.5, 21.5]].map(placed(GT))] };
// on the mosque, its courts, the Medersa or the small square between their doors
export const inMosque = (x, y) => { const e = x - 262.9, n = y - 2058.5, u = e * GC + n * GN, v = e * GN - n * GC; return u > -67 && u < 14 && v > -46 && v < (u < -34 ? 37 : 24); };
// the round steps of the great gate: streets.js draws no paving over them
export const saleSteps = () => [0, 1, 2, 3, 4, 5, 6].map(i => placed(GT, 262.9, 2058.5)([-45 + 6 * Math.cos(i * Math.PI / 6), 17.5 + 6 * Math.sin(i * Math.PI / 6)]));
export function farMosque(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), b = solid(K), W = 0xe9e4da, T = 0xc9b28c, G = 0x3d7f5c, B = 0xd2a878, tip = (x, y, z, r, h, c) => K.put('wall', new THREE.ConeGeometry(r, h, 4).rotateY(Math.PI / 4).translate(0, h / 2, 0), { x, y, z, c });
  b(-66.4, -4.8, -3, 5.9, -14.5, 16.9, W); b(-66.4, -47.3, -3, 5.9, -36.3, -14.5, W); b(-19.5, -4.8, -3, 5.9, -26.4, -14.5, W); b(-66, -5.2, 5.9, 6.5, -14, 16.3, T); b(-66, -47.7, 5.9, 6.5, -36, -14, T); b(-19.2, -5.2, 5.9, 6.5, -26, -14, T); b(-22, -19.5, -3, 4.6, -36.3, -14.5, W);
  b(-47.7, -21.6, -3, 5.4, -45.4, -36, W); b(-47.3, -22, -3, .05, -36, -14.5, 0xeeece5); b(-5, 13.5, -3, .04, -20.5, 10, 0xb9b6ad); b(13, 13.5, -3, 4.6, -20.5, 10, W); b(-5, 13, -3, 4.6, 9.5, 10, W); b(-5, 13, -3, 4.6, -20.5, -20, W);
  b(-33, -9, -3, 6.3, 16.9, 22, W); b(-66, -54.3, -3, 6.3, 16.9, 21.3, W); b(-39.5, -31.5, 5, 9.5, 8.2, 16.2, W); tip(-35.5, 9.5, 12.2, 6.1, 3.1, G); b(-47.8, -42.2, -3, 7.2, 15.6, 17.3, 0xd9a866); b(-46.1, -43.9, 0, 3.4, 17.3, 17.35, 0x4a2418); tip(-45, 7.2, 16.7, 4, 1.7, G); for (let i = 0; i < 4; i++) b(-48 - i * .9, -42 + i * .9, -3, -.1 - i * .45, 17.3, 19 + i * 1.3, 0xddd0b8);
  b(-2.1, 4.5, -3, 29.8, -3, 3.6, B); b(-.28, 2.68, 29.8, 34, -1.18, 1.78, B); tip(1.2, 34, .3, 1.5, 1.6, 0xd9bd92); b(1.1, 1.3, 35.4, 38.6, .2, .4, 0x3b3630); for (const z of [-3.05, 3.65]) for (const [y0, y1] of [[4.8, 7.8], [11.4, 22.2], [23.2, 25.4], [26.1, 27.9]]) b(-1.6, 4, y0, y1, z - .02, z, 0xa97f57); for (const x of [-2.15, 4.55]) for (const [y0, y1] of [[4.8, 7.8], [11.4, 22.2], [23.2, 25.4], [26.1, 27.9]]) b(x - .02, x + .02, y0, y1, -2.5, 3.1, 0xa97f57);
  S.add(K.done('wall'), S.mat({}, WARM), 'wall', 1); return { group: S.g, update: S.update };
}
