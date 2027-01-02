// Parliament on Avenue Mohammed V from far away: plain volumes. The detailed one is parliament.js, fetched when someone comes near.
// Frame: x runs along the front (to the right for someone facing it, roughly north), y up, z towards the avenue. Zero is the middle of the front wall, on the ground.
// Outline: open map data. Heights and the front are measured in published photographs of 2007, 2019 and 2025, good to about a metre.
import { kit, stage } from './hassan.js';
import { toLocal } from './geo.js';
export const TURN = 1.9513, AT = [-6.836568, 34.017737];
export const OUTLINE = [[51.9, 35.8], [51.2, 0], [-51.2, 0], [-51.5, 38.6], [-94.6, 38.6], [-93.9, -49.4], [-85.1, -52.4], [-47.3, -50.1], [-3.2, -49.8], [36.5, -46.8], [37, -18.6], [68.1, -18], [68.1, 35.8]], COURTS = [[[-10, -36], [17, -36], [17, -21], [-10, -21]], [[-38, -38], [-16, -38], [-16, -20], [-38, -20]]];
export const WING = 9.8, P = { w: 43, h: 15.5, z: 5 }, BASE = 1.5;   // the white building, and the stone front before it
const C = Math.cos(TURN), N = Math.sin(TURN), out = ([x, z]) => [x * C + z * N, x * N - z * C];
let at;   // the garden has its own plants: no mapped tree between the wings or through a wall
export const inParliament = (x, y) => { const [px, py] = at ||= toLocal(...AT), e = x - px, n = y - py, u = e * C + n * N, z = e * N - n * C; return z > -50 && (Math.abs(u) < 51 ? z < 39 : z < 36 && u > -96 && u < 69); };
export const world = p => { const [px, py] = at ||= toLocal(...AT), q = out(p); return [px + q[0], py + q[1]]; };   // from the model's frame to the city's metres
export const PARLIAMENT = { turn: TURN, z: 21.05, h: 22, ball: [115, 10], reach: 520, sink: .85, load: () => import('./parliament.js').then(m => m.ready()), pad: [{ z: 20.2, soft: 12, poly: [[-50, 1], [-50, 40], [50, 40], [50, 1]].map(out) }], clear: [[[12, 59.5], [16, 59.5], [16, 63.5], [12, 63.5]]] };
export function volumes(THREE, K, skin = 'wall', roof = 'wall') {
  const wall = (a, b, y0, y1) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), g = new THREE.PlaneGeometry(L, y1 - y0).translate(L / 2, (y1 - y0) / 2, 0), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.max(1, Math.round(L / 4)) * 4, u.getY(i) * (y1 - y0)); if (y0 === 0) K.put(roof, K.box(L, 1.5, .1).translate(L / 2, -1.5, 0), { x: a[0], z: a[1], ry: Math.atan2(a[1] - b[1], b[0] - a[0]), c: 0xd9d2c2 }); K.put(skin, g, { x: a[0], y: y0, z: a[1], ry: Math.atan2(a[1] - b[1], b[0] - a[0]), c: 0xffffff }); };
  for (const p of [OUTLINE, ...COURTS]) p.forEach((a, i) => { const b = p[(i + 1) % p.length]; wall(...(p === OUTLINE ? [b, a] : [a, b]), 0, WING); });
  const V = p => p.map(([x, z]) => new THREE.Vector2(x, -z)), s = new THREE.Shape(V(OUTLINE)); s.holes = COURTS.map(c => new THREE.Path(V(c))); K.put(roof, new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), { y: WING - .5, c: 0xd6d0c2 });
}
export function farParliament(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), b = (x0, x1, y0, y1, z0, z1, c, bin = 'stone') => K.put(bin, K.box(x1 - x0, y1 - y0, z1 - z0), { x: (x0 + x1) / 2, y: y0, z: (z0 + z1) / 2, c }), ST = 0xc4946a, h = P.h + BASE, w = P.w / 2;
  volumes(THREE, K, 'white', 'white'); for (const [x0, x1] of [[-80, -52], [-50, -22], [22, 50]]) b(x0, x1, 5.6, 8.2, -.1, .08, 0x5a5148, 'white');
  // two rows of windows and a few roof lights, so that the long walls and the flat roof do not look like a bare box
  OUTLINE.forEach((p, i) => { const q = OUTLINE[(i + 1) % OUTLINE.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.floor(L / 4), dx = (q[0] - p[0]) / L, dz = (q[1] - p[1]) / L; if (n > 1) for (let k = 0; k < n; k++) for (const y of [1.6, 5.9]) { const t = (k + .5) / n * L; K.put('white', new THREE.PlaneGeometry(1.5, 2.3).translate(0, 1.15, .06), { x: p[0] + dx * t, y, z: p[1] + dz * t, ry: Math.atan2(dz, -dx), c: 0x565049 }); } });
  for (const [x, z] of [[-70, -30], [-70, -8], [-70, 16], [-84, 4], [-58, -38], [24, -38], [58, -6], [58, 14], [30, -10], [-30, -8]]) b(x - 1.6, x + 1.6, WING - .5, WING + .1, z - 1, z + 1, 0x9fb0b6, 'white');
  b(-w, w, 0, h, -14, 2, 0x8e3228); for (const s of [-1, 1]) b(s < 0 ? -w : 16.5, s < 0 ? -16.5 : w, 0, h, -14, P.z, ST); b(-w, w, 11.8 + BASE, h, -14, P.z, ST); b(-w - 1.2, w + 1.2, h - .5, h, -15, P.z + 1.2, 0xa9825c); b(-16.5, 16.5, 0, BASE, 0, P.z + 3, 0xd9cfbd);
  for (const x of [-12.13, -7.28, -2.43, 2.43, 7.28, 12.13]) b(x - .5, x + .5, BASE, 11.8 + BASE, P.z - 1.2, P.z - .2, ST); for (let i = -3; i <= 3; i++) b(i * 4.85 - 1.2, i * 4.85 + 1.2, 6 + BASE, 10 + BASE, 2, 2.1, 0x3b4f60);
  K.put('white', new THREE.CylinderGeometry(4.6, 4.6, 5, 8).translate(0, 2.5, 0), { x: 1, y: h - 1, z: -19, c: 0xf3eee2 }); K.put('stone', new THREE.ConeGeometry(5.6, 4.6, 8).translate(0, 2.3, 0), { x: 1, y: h + 4, z: -19, c: 0x3f7d62 });
  b(-50, 50, -1, .12, 6, 36, 0x5f8a41); b(-4, 4, .1, .18, 6, 37, 0xdcd2c0);
  S.add(K.done('white'), S.mat({ side: THREE.DoubleSide }, 'vec3(1.,.8,.5)*(.4*exp(-y/7.)+.1)'), 'white', 1); S.add(K.done('stone'), S.mat({}, 'vec3(1.,.74,.36)*(.55*exp(-y/12.)+.12)'), 'stone', 1); S.update({});
  return { group: S.g, update: S.update };
}
