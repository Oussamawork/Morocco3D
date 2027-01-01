// Fort Rottembourg (Fort Hervé, Borj El Kebir), the National Photography Museum, from far away: plain volumes. The detailed one is rottembourg.js, fetched when someone comes near.
// Frame: x runs along the front (to the right for someone facing it from the road, north-east), y up, z towards the road. Zero is the middle of the front, at its foot.
// Outlines: OpenStreetMap. Heights: measured in photographs of 2019 against the known width of the front, good to about half a metre.
import { kit, stage } from './hassan.js';
import { sheet } from './shapes.js';
import { MID, CUT, AT, COAST, near } from './coast-far.js';
import { toLocal } from './geo.js';
import { GONE } from './gone.js';
const C = .672, N = .7406, TURN = Math.atan2(N, C), out = ([x, z]) => [x * C + z * N, x * N - z * C];
// BASE: foot of the earth slopes, from the left end of the front round the back to its right end. IN: how far the top draws in. H: height of the top
export const BASE = [[-21.9, 0], [-22.1, -12], [-22.1, -24.4], [-21.3, -26.5], [-20.1, -28.2], [-18.4, -29.5], [-16.4, -30.3], [-14.3, -30.6], [0, -30.6], [13.2, -30.6], [15.7, -30.3], [17.9, -29.2], [19.8, -27.6], [21.1, -25.5], [21.7, -23.1], [21.9, -12], [21.9, 0]];
export const H = 8.3, IN = [.622, .64], PITS = [-6.6, 6.6], RING = [[29.5, .4], [29.4, -25.9], [28.4, -29], [26.7, -31.8], [24.6, -34.3], [22, -36.3], [19, -37.7], [15.8, -38.5], [12.6, -38.7], [-8.3, -38], [-16.7, -39], [-19.8, -38.2], [-22.8, -36.9], [-25.5, -35.1], [-27.7, -32.8], [-29.6, -30.2], [-30, -28], [-29.5, 9.5], [-27.5, 12.1], [-20.2, 12.5], [22.1, 12.1], [26.7, 11.9]];
export const OLDTOWER = t => Math.hypot(t[0] + 1926, t[1] - 320) < 95;   // the plain wall tower the map draws by the sea
export const inFort = (x, y) => { const e = x + 1927.1, n = y - 323.9, u = e * C + n * N, z = e * N - n * C; return u > -30 && u < 34 && z > -60 && z < 8; };   // no mapped tree here
// how far the eye is from the shore itself, not from its middle: else the first view of the city would fetch all of it
const [X0, Y0] = toLocal(...AT), away = e => Math.hypot(near(COAST, e.x - X0, e.y - Y0), e.z);
const none = THREE => ({ group: new THREE.Group(), update() {} });
export const ROTTEMBOURG = { turn: TURN, z: 15.3, h: 16, ball: [85, 4], reach: 560, long: 20, sink: .4, land: 17.6, face: 318, load: () => import('./rottembourg.js').then(m => m.buildRottembourg), pad: [CUT, { z: 13.7, soft: 14, poly: RING.map(out) }], clear: [RING, [[25, 20], [43, 13], [36, -1], [25, 0]], [[-8, -39], [7, -39], [6, -60], [-8, -60]]].map(p => p.map(out)).concat(GONE),
  more: { build: none, at: MID, turn: 0, z: 0, ball: [1300, 10], reach: 560, away, sink: 0, load: () => import('./coast.js').then(m => m.ready()) } };   // rocks, palms and lanterns along the shore
export const slopes = (THREE, y0 = 0) => sheet(THREE, [[y0, 1], [H, 0]].map(([y, k]) => BASE.map(([x, z], i) => !k && (!i || i === BASE.length - 1) ? [x > 0 ? 16 : -16, 5.9, 0, x / 8, 1] : [x * (k || IN[0]), y, z * (k || IN[1]), (x - z) / 8, y / 6])), true);
export function farRottembourg(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), E = 0xb99a72, T = 0xc8a878, b = (x0, x1, y0, y1, z0, z1, c, bin = 'wall') => K.put(bin, K.box(x1 - x0, y1 - y0, z1 - z0), { x: (x0 + x1) / 2, y: y0, z: (z0 + z1) / 2, c });
  K.put('wall', slopes(THREE, -1), { c: E }); K.put('wall', K.plate(BASE.map(([x, z]) => [x * IN[0], -z * IN[1]]).map(([x, v]) => [x, Math.max(v, 4.6)]), [], .3).rotateX(-Math.PI / 2), { y: H, c: E });
  K.put('wall', K.plate([[-21.9, -1], [21.9, -1], [16, 5.9], [-16, 5.9]], [], .8), { c: T }); b(-13.7, 13.7, 3, 6.8, -5.4, -4.6, T); b(-13.5, -8.6, 3, H, -5.4, -4.5, T); b(8.6, 13.5, 3, H, -5.4, -4.5, T); b(-4, 4, 3, 8.65, -5.4, -4.5, T); for (const x of [-15.2, -9.5, -2.9, 2.9, 9.5, 15.2]) b(x - 1.1, x + 1.1, 0, 7.8, -1, 1.1, T);
  K.put('wall', K.lathe([[3.25, 0], [2.1, 1.7], [0, 1.7]], 16), { y: H, z: -14.5, c: E }); for (const x of PITS) K.put('dark', new THREE.SphereGeometry(2.6, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), { x, y: 6.4, z: -9.5, c: 0x2b2a28 });
  K.put('wall', K.plate(RING.map(([x, z]) => [x, -z]), [], 6).rotateX(-Math.PI / 2), { y: -.05, c: 0xc9b193 }); b(26.4, 33, -1, 3.2, 5, 15, 0xd0ab8a); K.put('wall', K.lathe([[7, -9], [7, -.3], [0, -.3]], 18), { x: -5.2, z: -76.2, c: 0xcaa98b });
  const add = (k, o, f) => S.add(K.done(k), S.mat(o, f), k, 1); add('wall', { side: THREE.DoubleSide }, 'vec3(1.,.72,.45)*(.14+.4*exp(-y/6.))'); add('dark', {}, 'vec3(.05)'); return { group: S.g, update: S.update };
}
