// The central post office on Avenue Mohammed V from far away: plain volumes. The detailed one is poste.js, fetched when someone comes near.
// Frame: x runs along the front on the corner (to the right for someone facing it, roughly north-east), y up, z towards the crossing. Zero is the middle of the front, on the ground.
// Outline: open map data, checked from above. Heights: measured in photographs of 2022 and 2026 by the size of passers-by, good to about a metre.
import { kit, stage } from './hassan.js';
const TURN = 1.117, X0 = -637.15, Y0 = -276.6, C = Math.cos(TURN), N = Math.sin(TURN), out = ([x, z]) => [x * C + z * N, x * N - z * C];
export const POSTE = { land: 17.8, face: 296, turn: TURN, z: 19, h: 15, ball: [85, 8], reach: 420, long: 20, sink: .2, load: () => import('./poste.js').then(m => m.buildPoste), pad: [{ z: 18.8, soft: 8, poly: [[-13, -3], [-11, 4], [11, 4], [13, -3]].map(out) }], clear: [[[-13, 3], [13, 3], [43, -34], [8, -66], [-23, -63], [-49, -31]].map(out)] };
export const inPoste = (x, y) => { const e = x - X0, n = y - Y0, u = e * C + n * N, z = e * N - n * C; return z < 3 && z > -62 && u < 12 - z * .87 && u > -12 + z * 1.16 && u > -48 && z < -33 - (u - 42) * 1.15; };
// the block as seen from above: two wings that meet in a short front on the corner; FRONT the two ends of that front
export const OUT = [[-11.2, -1.2], [11.2, -1.2], [40.3, -34.8], [7.3, -63.5], [-21, -61], [-46.5, -31.6]], YARD = [[-4.5, -14.5], [5, -14.5], [22.5, -35], [5.5, -49.5], [-14, -48], [-30, -30.5]], P = { eave: 12.9, top: 14.2, W: 6.6, tall: 13.5, ridge: 15.4 };
export const ring = (THREE, K, bin, p, y0, y1, c, size = 1) => p.forEach((a, i) => { const q = p[(i + 1) % p.length], L = Math.hypot(q[0] - a[0], q[1] - a[1]), g = new THREE.PlaneGeometry(L, y1 - y0).translate(L / 2, (y1 - y0) / 2, 0), u = g.attributes.uv, n = Math.max(1, Math.round(L / size)); for (let k = 0; k < u.count; k++) u.setX(k, u.getX(k) * n); K.put(bin, g, { x: a[0], y: y0, z: a[1], ry: Math.atan2(a[1] - q[1], q[0] - a[0]), c }); });
// flat roof round the yard
export const deck = (THREE, K, bin, y, c) => { const V = p => p.map(([x, z]) => new THREE.Vector2(x, -z)), s = new THREE.Shape(V(OUT)); s.holes = [new THREE.Path(V(YARD))]; K.put(bin, new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), { y, c }); };
export function farPoste(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), W = 0xf6f4ef, b = (x0, x1, y0, y1, z0, z1, c) => K.put('wall', K.box(x1 - x0, y1 - y0, z1 - z0), { x: (x0 + x1) / 2, y: y0, z: (z0 + z1) / 2, c });
  ring(THREE, K, 'wall', OUT, -2, 3.9, 0xb9b3a8); ring(THREE, K, 'wall', OUT, 3.9, P.eave, W); ring(THREE, K, 'wall', OUT, P.eave, P.eave + .9, 0x2c5a45); ring(THREE, K, 'wall', YARD, 3, P.eave, W); deck(THREE, K, 'wall', P.eave + .6, 0xbfb59d);
  b(-P.W, P.W, -1, P.tall, -12, .2, W); b(-4.8, 4.8, 0, 9.55, 0, .35, 0x95734a); b(-4.4, 4.4, 0, 4, .3, .4, 0x2b2721); b(-P.W - .9, P.W + .9, P.tall, P.ridge - .6, -12.8, 1.1, 0x2c5a45); K.put('wall', new THREE.CylinderGeometry(1.28, 1.28, .2, 20).rotateX(Math.PI / 2), { y: 7.4, z: .45, c: 0xf3efe2 });
  S.add(K.done('wall'), S.mat({ side: THREE.DoubleSide }, 'vec3(1.,.86,.6)*(.14+.4*exp(-y/8.))'), 'wall', 1); S.update({}); return { group: S.g, update: S.update };
}
