// Saint-Pierre Cathedral on Place Al Joulane from far away: plain volumes. The detailed one is cathedral.js, fetched when someone comes near.
// Frame: x runs along the church towards the square (north-east), v to the tram street (north-west), y up, z = -v. Zero lies on the axis, 26.85 m behind the front.
// Plan: OpenStreetMap. Heights and the parts above ground are solved from six photographs seen from six places (Wikimedia Commons, 2011 to 2024), good to about a metre.
import { kit, stage } from './hassan.js';
import { toLocal } from './geo.js';
export const TURN = .49616, AT = [-6.831336, 34.017864], CX = -11.7, W = 6.7;   // the crossing tower: middle and half width
const C = Math.cos(TURN), N = Math.sin(TURN), out = ([x, v]) => [x * C - v * N, x * N + v * C];
let at;   // no mapped tree through the walls
export const inCathedral = (x, y) => { const [px, py] = at ||= toLocal(...AT), e = x - px, n = y - py, u = e * C + n * N, v = n * C - e * N; return u > -31 && u < 30 && v > -28 && v < 14.5; };
export const CATHEDRAL = { turn: TURN, z: 34.35, h: 42, ball: [70, 18], reach: 620, sink: 0, land: 17.5, face: 262, load: () => import('./cathedral.js').then(m => m.buildCathedral), clear: [[[-34, -29], [27.5, -29], [27.5, 15.6], [-34, 15.6]].map(out)] };
// arms of the church, each with a gable end: direction, from, to, half width, eaves, ridge (from the crossing)
export const ARMS = [[0, 0, 31.2, 6.3, 13.7, 17.6], [Math.PI / 2, 0, 12.6, 6.5, 13.7, 17.6], [-Math.PI / 2, 0, 12.6, 6.5, 13.7, 17.6], [Math.PI, 0, 11.7, 6.5, 13.7, 17.6], [Math.PI, 11.7, 16.55, 3.1, 10.2, 12.7]];
export const gable = (h, e, r, y0 = 0) => [[-h, y0], [h, y0], [h, e], [0, r], [-h, e]];
// low parts: x0, x1, v0, v1, height
export const LOW = [[-5, 20, 6, 10.6, 6.2], [-5, 20, -10.6, -6, 6.2], [-28.2, -23.2, 3, 7.2, 9.2], [-28.2, -23.2, -7.2, -3, 9.2], [-28.25, -18, 7.2, 12.4, 6.6], [-28.25, -18, -11.3, -7.2, 6.6], [-1, 17.5, -22.8, -10.6, 7.5], [-31.4, -13.6, -27, -12.6, 5.8]];
export function volumes(THREE, K, bin = 'white') {
  for (const [a, s0, s1, h, e, r] of ARMS) K.put(bin, K.plate(gable(h, e, r, -2), [], s1 - s0), { x: CX + Math.cos(a) * s1, z: -Math.sin(a) * s1, ry: a + Math.PI / 2 });
  for (const [x0, x1, v0, v1, h] of LOW) K.put(bin, K.box(x1 - x0, h + 2, v1 - v0), { x: (x0 + x1) / 2, y: -2, z: -(v0 + v1) / 2 });
}
export function farCathedral(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), b = (x0, x1, v0, v1, y0, y1, c, bin = 'white') => K.put(bin, K.box(x1 - x0, y1 - y0, v1 - v0), { x: (x0 + x1) / 2, y: y0, z: -(v0 + v1) / 2, c });
  volumes(THREE, K);
  for (const [a, s0, s1, h, e, r] of ARMS) for (const s of [-1, 1]) K.put('dark', new THREE.PlaneGeometry(s1 - s0, Math.hypot(h, r - e) + .3).rotateX(-Math.PI / 2 + s * Math.atan2(r - e, h)).translate((s0 + s1) / 2, (e + r) / 2 + .12, s * h / 2), { x: CX, ry: a, c: 0x77715f });
  for (let i = 0; i < 2; i++) { K.put('white', K.plate(gable(W, 22, 26.3), [], W * 2), { x: i ? CX : CX + W, z: i ? W : 0, ry: i ? 0 : Math.PI / 2 }); }
  for (let i = 0; i < 4; i++) K.put('glow', new THREE.PlaneGeometry(6.6, 6).translate(0, 18.6, W + .06), { x: CX, ry: i * Math.PI / 2, c: 0x6f7674 });
  K.put('dark', new THREE.ConeGeometry(5.2, 3.6, 8).translate(0, 26.4, 0), { x: CX, c: 0x77715f }); K.put('white', new THREE.ConeGeometry(2.6, 5, 8).translate(0, 29.6, 0), { x: CX });
  for (const s of [-1, 1]) { const t = s * 11.85, r = (h, y0, y1, c) => b(23.4 - h, 23.4 + h, t - h, t + h, y0, y1, c); r(2.8, -2, 25.6); r(2.6, 25.6, 34.6, 0xc9c5bb); r(1.6, 34.6, 40.6, 0xc9c5bb); b(19.5, 26.85, s > 0 ? 6.3 : -9.75, s > 0 ? 9.75 : -6.3, -2, 21.3); }
  b(19.5, 26.85, -6.3, 6.3, 16, 21.3); b(19.5, 23.7, -6.3, 6.3, -2, 16); b(23.72, 23.8, -2.4, 2.4, 8.1, 12.9, 0x6b4a30, 'dark'); b(23.8, 26.8, -6.3, 6.3, 5.2, 6.8, 0x8a6a45, 'dark'); b(19.3, 27.1, -10, 10, 21.3, 21.8, 0x5d4632, 'dark');
  S.add(K.done('white'), S.mat({ side: THREE.DoubleSide, color: 0xf4f1ea }, 'vec3(1.,.86,.62)*(.1+.42*exp(-y/13.))'), 'white', 1); S.add(K.done('dark'), S.mat({ side: THREE.DoubleSide }, 'vec3(1.,.8,.5)*.12'), 'dark'); S.add(K.done('glow'), S.mat({}, 'vec3(1.5,1.05,.55)*.7'), 'glow'); S.update({});
  return { group: S.g, update: S.update };
}
