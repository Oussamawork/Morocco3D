// Bank Al-Maghrib on Avenue Mohammed V from far away: plain volumes. The detailed street front is bankmaroc.js, fetched when someone comes near.
// Frame: x runs along the front (to the right for someone facing it, roughly south), y up, z towards the avenue. Zero is the middle of the front, on the ground.
// Outline: open map data, with the corners rounded as seen from above. Heights: measured in photographs of 2022, 2024 and 2026, good to about a metre.
// Only what a passer-by sees from the street. Nothing about the inside, the courtyard or how the place is guarded belongs in it.
import { kit, stage } from './hassan.js';
const TURN = -1.1878, X0 = -589.35, Y0 = -292.7, C = Math.cos(TURN), N = Math.sin(TURN), out = ([x, z]) => [x * C + z * N, x * N - z * C];
export const BANK = { land: 17.9, face: 68, turn: TURN, z: 19.15, h: 19, ball: [60, 10], reach: 420, long: 20, sink: .2, load: () => import('./bankmaroc.js').then(m => m.buildBank), pad: [{ z: 18.95, soft: 8, poly: [[-17, -12], [-15, 4], [15, 4], [19, -12]].map(out) }], clear: [[[-18, -50], [26, -50], [30, -37], [17, 4], [-17, 4]].map(out)] };
export const inBank = (x, y) => { const e = x - X0, n = y - Y0, u = e * C + n * N, z = e * N - n * C; return z < 4 && z > -48 && u > -18 && u < 19 - .42 * (z + 11); };
// the wall line from the stone front round the corner and along the side street; s: -1 left, 1 right
export const side = (s, n = 10) => { const p = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; p.push([s * (8.8 + 7.4 * Math.sin(a)), -.7 - 8.8 * (1 - Math.cos(a))]); } p.push(s > 0 ? [27.2, -37.5] : [-14.6, -46.4]); return p; };
export const BACK = [[15, -39.8], [-5, -39.8], [-4.6, -46.4]];
export const shell = () => [...side(-1).reverse(), ...side(1), ...BACK];
export function farBank(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), W = 0xf4f2ec, ST = 0xb5966b;
  const ring = (p, y0, y1, c) => p.forEach((a, i) => { const q = p[(i + 1) % p.length], L = Math.hypot(q[0] - a[0], q[1] - a[1]); K.put('wall', new THREE.PlaneGeometry(L, y1 - y0).translate(L / 2, (y1 - y0) / 2, 0), { x: a[0], y: y0, z: a[1], ry: Math.atan2(a[1] - q[1], q[0] - a[0]), c }); });
  const lid = (p, y, c) => K.put('wall', new THREE.ShapeGeometry(new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2), { y, c }), P = shell();
  ring(P, -2, 4.8, 0x8f8576); ring(P, 4.8, 14.4, W); ring(P, 14.4, 17.2, ST); lid(P, 17.2, 0xcfc8ba);
  for (const [x0, x1, y0, y1, z0, z1, c] of [[-8.8, 8.8, 4.8, 17.2, -6, 0, ST], [-8.8, -6.3, -1, 4.8, -6, .1, ST], [6.3, 8.8, -1, 4.8, -6, .1, ST], [-10.4, 10.4, 17.6, 18.6, -9, 1.9, 0x6f6658], [-1.7, 1.7, 0, 7.4, 0, .06, 0x2c261f]]) K.put('wall', K.box(x1 - x0, y1 - y0, z1 - z0), { x: (x0 + x1) / 2, y: y0, z: (z0 + z1) / 2, c });
  S.add(K.done('wall'), S.mat({ side: THREE.DoubleSide }, 'vec3(1.,.82,.5)*(.2+.5*exp(-y/10.))'), 'wall', 1); S.update({});
  return { group: S.g, update: S.update };
}
