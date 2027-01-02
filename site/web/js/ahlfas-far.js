// Ahl Fas Mosque on the Méchouar, where the way to the Royal Palace meets the squares: plain volumes for the view from afar. The detailed one is ahlfas.js, fetched when someone comes near.
// Frame: x along the front (to the right for someone facing it, about east), y up, z outwards to the esplanade. Zero is the middle of the front, on the ground.
// Outline and the place of the minaret: OpenStreetMap. Heights: scaled from photographs on Wikimedia Commons (looked at, not copied), good to about a metre, the minaret to two.
import { kit, stage } from './hassan.js';
import { toLocal } from './geo.js';
const AT = [-6.832655913, 34.007405952], TURN = -.3766, Z = 48.95, C = Math.cos(TURN), N = Math.sin(TURN), out = ([x, z]) => [x * C + z * N, x * N - z * C];
let at; export const inAhlfas = (x, y, m = 2) => { const [X, Y] = at ||= toLocal(...AT), e = x - X, n = y - Y, u = e * C + n * N, w = e * N - n * C; return u > -38 - m && u < 36 + m && w < 1.5 + m && w > (u > -7 ? -46 : -36) - m; };
// the minaret of the map's data stands a little way off: it gives way
export const notAhlfas = m => { const [X, Y] = at ||= toLocal(...AT); return Math.hypot(m[0] - X, m[1] - Y) > 60; };
export const WHITE = 0xf7f5ef, CREAM = 0xf1e6c8, STONE = 0xb48f65, TILE = 0x23694a;
// the minaret: middle, width, top of the shaft
export const SHAFT = { x: -3.35, z: -37.8, w: 5.6, h: 23.3 };
// volumes: x0, x1, z0, z1, top, green line under the top
export const BODY = [[-35.75, 35.75, -5, 0, 6.9, 1], [-35.75, 20, -34.5, -5, 6.9, 1], [-31, 18.5, -31, -4.6, 8.8, 1], [20, 35.75, -46, -5, 6.9, 1], [0, 20, -46, -34.5, 6.4, 1], [25, 35.7, -45.9, -20, 10.2, 0]];
// hipped roofs: x0, x1, z0, z1, eaves, ridge
export const HIPS = [[-27, -10, -23.5, -15.5, 8.8, 12.4], [-1.5, 11, -23, -16.5, 8.8, 12.2], [15, 21, -26, -19, 8.6, 12.4], [22.5, 27, -17, -12, 8, 11], [-29, -18, -32, -28, 8.8, 10.8]];
export const PORCHES = [[-29.6, 5.7, 7.4], [5.1, 5.7, 7.7], [33, 6, 8.3]];   // middle, width, height
export const AHLFAS = { turn: TURN, z: Z, h: 34, land: 17.8, face: 20, ball: [60, 12], reach: 480, long: 30, sink: .2, load: () => import('./ahlfas.js').then(m => m.buildAhlfas), pad: [{ z: Z - .1, soft: 9, poly: [[-38, 3], [38, 3], [38, -48], [-38, -48]].map(out) }], clear: [[[-41, 5], [39, 5], [39, -50], [-41, -50]].map(out)] };
// a hipped roof as four quads; put(points, texture points in metres)
export function hip(put, [x0, x1, z0, z1, y, top]) {
  const a = x1 - x0, d = z1 - z0, r = Math.min(a, d) / 2, A = a > d ? [x0 + r, (z0 + z1) / 2] : [(x0 + x1) / 2, z1 - r], B = a > d ? [x1 - r, A[1]] : [A[0], z0 + r], s = Math.hypot(r, top - y), c = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
  const face = (p, q, e, f) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), t = k => ((k[0] - p[0]) * (q[0] - p[0]) + (k[1] - p[1]) * (q[1] - p[1])) / L; put([[p[0], y, p[1]], [q[0], y, q[1]], [e[0], top, e[1]], [f[0], top, f[1]]], [[0, 0], [L, 0], [t(e), s], [t(f), s]]); };
  if (a > d) { face(c[0], c[1], B, A); face(c[1], c[2], B, B); face(c[2], c[3], A, B); face(c[3], c[0], A, A); } else { face(c[0], c[1], A, A); face(c[1], c[2], B, A); face(c[2], c[3], B, B); face(c[3], c[0], A, B); }
}
export const quad = (THREE, p, u) => { const g = new THREE.BufferGeometry(), i = [0, 1, 2, 0, 2, 3]; g.setAttribute('position', new THREE.Float32BufferAttribute(i.flatMap(k => p[k]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(i.flatMap(k => u?.[k] || [0, 0]), 2)); g.computeVertexNormals(); return g; };
export function farAhlfas(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), b = (x0, x1, y0, y1, z0, z1, c) => K.put('all', K.box(x1 - x0, y1 - y0, z1 - z0), { x: (x0 + x1) / 2, y: y0, z: (z0 + z1) / 2, c });
  for (const [x0, x1, z0, z1, y, g] of BODY) { b(x0, x1, -2, y, z0, z1, WHITE); if (g) b(x0 - .15, x1 + .15, y - .75, y - .5, z0 - .15, z1 + .15, TILE); } b(-26.5, 27, 0, 4.1, 0, .04, 0xa59a80); b(-2, 2, 0, .1, 0, .1, STONE); for (let i = 0; i < 18; i++) { const x = i < 10 ? -26.7 + i * 2.9 : 8 + (i - 10) * 2.79; b(x - .35, x + .35, 0, 4.1, 0, .1, WHITE); }
  for (const [x, w, h] of PORCHES) { b(x - w / 2, x + w / 2, -1, h, -5, .9, STONE); b(x - w * .28, x + w * .28, 0, h * .66, .9, .95, 0x55432f); hip((p, u) => K.put('all', quad(THREE, p, u), { c: TILE }), [x - w / 2 - .5, x + w / 2 + .5, -.7, 1.6, h, h + 1.5]); b(x - w / 2, x + w / 2, h - .2, h + 1.6, -1.1, -.6, WHITE); } for (const r of HIPS) hip((p, u) => K.put('all', quad(THREE, p, u), { c: TILE }), r);
  const { x, z, w, h } = SHAFT, t = w / 2; b(x - t, x + t, -2, h, z - t, z + t, STONE); for (const s of [-1, 1]) { b(x - t + .9, x + t - .9, 7, h - 5, z + s * t - .04, z + s * t + .04, WHITE); b(x + s * t - .04, x + s * t + .04, 7, h - 5, z - t + .9, z + t - .9, WHITE); } b(x - t - .05, x + t + .05, h - 4, h - .7, z - t - .05, z + t + .05, 0xdcc07a); b(x - 1.45, x + 1.45, h, h + 4.3, z - 1.45, z + 1.45, 0xcbaa74); K.put('all', new THREE.SphereGeometry(1.2, 8, 5), { x, y: h + 4.4, z, c: 0xc39a66 }); K.put('all', new THREE.ConeGeometry(.35, 4, 5).translate(0, 2, 0), { x, y: h + 5.6, z, c: 0x3c4a42 });
  S.add(K.done('all'), S.mat({ side: 2 }, 'vec3(1.,.84,.6)*(.42*exp(-y/7.)+.17+.16*smoothstep(12.,24.,y))'), 'mosque', 1); S.update({}); return { group: S.g, update: S.update };
}
