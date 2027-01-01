// Théâtre Mohammed V from far away: plain volumes. The detailed one is theatremv.js, fetched when someone comes near.
// Frame: x runs along the front (to the right for someone facing it, roughly east), y up, z towards the forecourt and Avenue Al Mansour Addahbi. Zero is the middle of the stone front, on the ground.
// Outline: open map data. Roofs: seen from above. Heights: measured in photographs of 2013, 2025 and 2026, good to about a metre; the stage house is a guess.
import { kit, stage } from './hassan.js';
const TURN = .4594, X0 = -283.95, Y0 = -218.45, C = Math.cos(TURN), N = Math.sin(TURN), out = ([x, z]) => [x * C + z * N, x * N - z * C];
// W half the width of the stone body, B its back, A half the auditorium, F half the white frame
export const M = { W: 22.6, B: -74.2, A: 15.6, F: 16.6, body: 16, hall: 19.4, stage: 24.5, deep: 5.2 };
// inside the walls and on the forecourt: no mapped tree
export const inTheatre = (x, y) => { const e = x - X0, n = y - Y0, u = Math.abs(e * C + n * N), z = e * N - n * C; return z > -76 && (z < 6 ? u < 24 : z < 24 ? u < 19 : z < 40 && u < 13); };
export const THEATREMV = { land: 17.6, face: 334, turn: TURN, z: 22.2, h: 24, ball: [90, 12], reach: 520, long: 30, sink: .35, load: () => import('./theatremv.js').then(m => m.buildTheatreMV), pad: [{ z: 21.85, soft: 12, poly: [[-25, -6], [-25, 24], [25, 24], [25, -6]].map(out) }], clear: [[[-25, -77], [25, -77], [25, 9], [-25, 9]].map(out)] };
// front wall of the auditorium, seen from above: an arc
export const bow = x => -6 + 3.4 * (1 - (x / M.A) ** 2);
export function farTheatreMV(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), b = (x0, x1, y0, y1, z0, z1, c, bin = 'wall') => K.put(bin, K.box(x1 - x0, y1 - y0, z1 - z0), { x: (x0 + x1) / 2, y: y0, z: (z0 + z1) / 2, c }), { W, B, A, F } = M;
  b(-W, W, -5, M.body, B, 0, 0xd9c9b4); b(-A, A, M.body, M.hall, -44, -4, 0xf3f1ec); b(-16, 16, M.body, M.stage, -62.5, -44, 0xf0eee8); b(-A + 1, A - 1, M.hall, M.hall + 1.4, -43, -10, 0x8f9d9b);
  b(-F, F, 3.6, 4.4, 0, M.deep, 0xf6f5f1); b(-F, F, 14.1, 15, 0, M.deep, 0xf6f5f1); for (const s of [-1, 1]) b(s < 0 ? -F : F - .7, s < 0 ? -F + .7 : F, 3.6, 15, 0, M.deep, 0xf6f5f1); b(-9, 9, 3, 3.7, 0, 9, 0xf6f5f1); b(-8.6, 8.6, 10.5, 11.3, 3.4, 4.9, 0xf6f5f1);
  b(-F + .7, F - .7, 4.4, 14.1, 0, 3.6, 0x5f7480, 'pane'); b(-9.5, 9.5, .6, 3.2, -.1, .1, 0x3a3f40, 'pane');
  S.add(K.done('wall'), S.mat({}, 'vec3(1.,.88,.66)*(.12+.3*exp(-y/9.))'), 'wall', 1); S.add(K.done('pane'), S.mat({ roughness: .25, metalness: .2 }, 'vec3(2.4,1.8,1.)*.8'), 'pane', 1);
  return { group: S.g, update: S.update };
}
