// The Royal Palace of Rabat as people see it from the Méchouar, from far away: plain volumes. The detailed front is palais.js, fetched when someone comes near.
// Frame: x along the front (to the right for someone facing the gate, a little west of north), y up, z towards the square. Zero is the middle of the great gate, on the ground.
// Outlines: OpenStreetMap. Heights and the roofs behind: read from published photographs taken on the square, good to a metre or two in front and a few metres further back. It is a working official residence: only what anyone sees from the public square is drawn.
import { kit, stage } from './hassan.js';
import { toLocal } from './geo.js';
// 1 while the detailed squares are drawn (x) or the way to them (y, mechouar-far.js): only then the map's own streets there give way (streets.js)
export const DRAWN = { x: 0, y: 0 };
export const AT = [-6.8341294, 34.0049796], TURN = 1.85, Z = 51.5; const C = Math.cos(TURN), N = Math.sin(TURN);
export const out = ([x, z]) => [x * C + z * N, x * N - z * C], back = (e, n) => [e * C + n * N, e * N - n * C];   // model <-> metres east and north of the gate
// the ground palais.js paves itself: both squares, the road between them, the asphalt before the gate
export const GROUND = [[-111, 13], [-111, 23.1], [-104, 123.7], [-55, 137.5], [-42, 134.5], [101, 134.5], [101, 32.9], [186, 32.9], [186, 3], [33, -1], [33, -4.5], [-76, -4.5]];
// on foot: the squares and the road up to the gate
export const onMechouar = (x, y) => { const [X, Y] = toLocal(...AT), [u, z] = back(x - X, y - Y); return z > 1 && z < 134 && u > -108 && u < 186 && !(u > 12 && u < 32 && z < 8.5) && !(u > 32 && z < 12) && !(u > 101 && z > 32.9) && Math.hypot(u - 53.6, z - 78.6) > 9.4 && Math.hypot(u + 71.9, z - 74.4) > 9; };
export const palaisSite = () => { const [x, y] = toLocal(...AT); return GROUND.map(out).map(p => [p[0] + x, p[1] + y]); };
// fall: the square slopes along the front, and the long shadow of the front follows it: the direction of x, then how the ground rises to the left (slope and bend) and falls to the right (slope up to 50 m and beyond)
export const PALAIS = { land: 17.9, face: 254, turn: TURN, z: Z, h: 24, ball: [235, 8], reach: 560, long: 20, sink: .3, fall: [C, N, .013, .000085, .0164, .022], load: () => import('./palais.js').then(m => m.ready()), pad: [{ z: Z, soft: 16, poly: [[-76, 10], [44, 10], [44, -50], [-76, -50]].map(out) }], clear: [[[-40, 4], [222, 22], [224, -92], [-40, -113]].map(out), [[-78, 0], [-40, 0], [-40, -40], [-78, -40]].map(out)] };

export const CREAM = 0xf5e5b8, TILE = 0x2f6b4f, DARK = 0x33413e, STONE = 0xc29a66;
// [x0, x1, z0, z1, top, edge]: edge 1 green coping, 2 coping and merlons, 3 merlons, 0 flat
export const BACK = [[-26, -7, -26.6, -25, 13.6, 2], [-45, -20, -38, -20, 18.2, 3], [-50, -45, -34, -22, 16.4, 3], [-20, 7, -38, -26.5, 17, 3], [-76, -51, -36, -18, 12.8, 1], [7, 20, -26, -12, 9.4, 1], [20, 35, -36, -24, 14.2, 2], [26, 29.6, -36, -31, 17.2, 3], [39, 46, -38, -27, 15.6, 3],
  [185, 214, -26, 16, 9, 1], [47, 185, -11, 3.5, 6.9, 1], [12, 46, -84, -48, 9.5, 1], [46, 186, -79, -56, 9, 1], [186, 217, -82, -47, 10, 1]];
export const ROOFS = [[-27, -33, 5.2, 5.2, 20.8, 25, TILE], [-66, -28, 7, 7, 14.4, 18.8, TILE], [17, -46, 13.5, 10, 15.6, 23.5, DARK], [37, -32, 2.5, 2.5, 18.2, 20, TILE], [-14.5, -19, 6.8, 5.4, 9.2, 15.2, TILE]];   // x, z, half width, half depth, eaves, tip
const FRONT = [[-76, -9.2, -12, -1.4, 6.4, 1], [-18, -7.2, -13, -3.4, 8.4, 1], [7.2, 13.2, -12, -3.4, 7.9, 1], [8.6, 13.2, -4, -1.6, 6.4, 1], [13.2, 31.5, -19, 6.4, 9.3, 0], [31.5, 40, -12, 3.5, 4.9, 1]];
export const coping = (b, [x0, x1, z0, z1, y], o = .28, c = TILE) => { const q = o + .18; b('tile', x0 - o, x1 + o, y - .08, y + .2, z1 - .1, z1 + q, c); b('tile', x0 - o, x1 + o, y - .08, y + .2, z0 - q, z0 + .1, c); b('tile', x0 - q, x0 + .1, y - .08, y + .2, z0, z1, c); b('tile', x1 - .1, x1 + q, y - .08, y + .2, z0, z1, c); };
export const cap = (THREE, K, bin, [x, z, w, d, y0, y1, c]) => K.put(bin, new THREE.ConeGeometry(Math.SQRT2, 1, 4, 1, true).rotateY(Math.PI / 4).translate(0, .5, 0).scale(w, y1 - y0, d), { x, y: y0, z, c });
export const boxes = K => (bin, x0, x1, y0, y1, z0, z1, c) => K.put(bin, K.box(x1 - x0, y1 - y0, z1 - z0), { x: (x0 + x1) / 2, y: y0, z: (z0 + z1) / 2, c });
export function rear(THREE, K, b) { for (const m of BACK) { b('wall', m[0], m[1], -7, m[4], m[2], m[3], CREAM); if (m[5] === 1 || m[5] === 2) coping(b, m[5] > 1 ? [...m.slice(0, 4), m[4] - 1.5] : m); } for (const r of ROOFS) { b('wall', r[0] - r[2] + .5, r[0] + r[2] - .5, 5, r[4], r[1] - r[3] + .5, r[1] + r[3] - .5, CREAM); cap(THREE, K, 'tile', r); } }
export function farPalais(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), b = boxes(K); rear(THREE, K, b); for (const m of FRONT) { b('wall', m[0], m[1], -4, m[4], m[2], m[3], CREAM); if (m[5]) coping(b, m); }
  const g = (...a) => b('wall', ...a); g(-7.25, 7.25, -1, 11.9, -10, -.4, STONE); g(-5.06, 5.06, -1, 12.2, -10, 0, STONE); g(-5.4, 5.4, 11.85, 12.2, -10, .4, 0xa8845a); g(-5, 5, 10.05, 10.7, 0, .05, 0x8d6c62); g(-5, 5, 3.2, 9.9, 0, .04, 0x9a9484); g(-3.8, 3.8, 0, 8.6, 0, .08, 0xb58d5b); g(-2, 2, 0, 5.6, 0, .12, 0x3c3128); g(-1.2, 1.2, 5.5, 6.5, 0, .12, 0x3c3128); for (const s of [-1, 1]) g(s * 6.05 - .15, s * 6.05 + .15, 3, 9.2, -.4, -.34, 0x4f9c7c);
  g(-36.5, -26.5, -1, 7, -2, 2.2, 0x8c5f3f); cap(THREE, K, 'tile', [-31.5, 0, 5.6, 2.9, 7, 8.9, TILE]); b('wall', 15.6, 28.8, 0, 5.4, 6.3, 6.5, 0x4a3527); b('tile', 15.2, 29.2, 6.5, 6.8, 5.5, 8, TILE); K.put('wall', K.box(.24, 9.4, .24), { x: .9, y: 12, z: -3.4, c: 0x6b4a33 });
  K.put('flag', new THREE.PlaneGeometry(5.8, 3.87), { x: -2.1, y: 19.6, z: -3.4, c: 0xb9202b });
  const glow = 'vec3(1.,.82,.52)*(.1+.3*exp(-y/7.)+.5*exp(-length(vLoc.xz)*.11))'; S.add(K.done('wall'), S.mat({}, glow), 'wall', 1); S.add(K.done('tile'), S.mat({ flatShading: true, side: 2 }, 'vec3(.6,1.,.75)*.12'), 'tile', 1); S.add(K.done('flag'), S.mat({ side: 2 }, 'vec3(1.,.8,.6)*.5'), 'flag'); S.update({}); return { group: S.g, update: o => { DRAWN.x = 0; S.update(o); } };
}
