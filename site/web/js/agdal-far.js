// Rabat Agdal station from far away: one big roof over the hall and the tracks. The detailed one is agdal.js, fetched when someone comes near.
// Frame: x runs across the tracks to the forecourt (north-west), v along the tracks to the south-west, y up, z = -v. Zero is the forecourt's pavement, in the middle of the building.
import { kit, stage } from './hassan.js';
import { sheet } from './shapes.js';
const [X0, Y0] = [-2527.39, -2314.94], TURN = 2.3534, C = Math.cos(TURN), N = Math.sin(TURN), out = ([x, v]) => [x * C - v * N, x * N + v * C];
// on the ground of the station, its platforms and its forecourt: the model brings its own palms
export const inAgdal = (x, y) => { const e = x - X0, n = y - Y0, u = e * C + n * N, v = n * C - e * N; return u > -98 && u < 214 && Math.abs(v) < (u < 98 ? 40 : 34) || u > -46 && u < 52 && Math.abs(v) < 235; };
// the tall lamps of the forecourt: [x, v]. night.js lets them light the ground, with the glow of the hall in front of the doors
export const POSTS = [[118, -6], [150, -6], [182, -6], [118, 21.5], [150, 21.5], [182, 21.5]];
export const agdalLamps = () => ({ rows: [...POSTS.map(p => [p, 10.5]), ...[-16, 6, 28].map(v => [[93, v], 18.8]), ...ROWS.flatMap((x, i) => (i ? GROUPS : GROUPS.slice(0, 2)).map(v => [[x, v], TOP[i] + 3.9]))].flatMap(([p, h]) => { const [x, y] = out(p); return [x + X0, y + Y0, 20.4 + h, 0, 0, 3, 1]; }) });
// the platforms south-west of the building carry hexagonal roofs in groups of three, mapped one by one in OpenStreetMap
const ROWS = [39.8, 23.9, 8, -8.1, -24.1, -40.2], TOP = [3.2, 3, 3, 2.7, 3.5, 4.1], GROUPS = [56, 88, 119.9, 151.9];
// the concrete deck for cars and walkers to the north-east, with its two openings above the tracks: [x0, x1, v0, v1], from a satellite picture of August 2022
const SLAB = [[-47, 41, -63, -23.5], [-47, 41, -118, -102], [-47, 41, -211, -166], [-47, -39, -102, -63], [33, 41, -102, -63], [-47, -39, -166, -118], [33, 41, -166, -118]], HOLES = [[-39, 33, -102, -63], [-39, 33, -166, -118]];
export const DOMES = [40.6, .9, -38.4], SLATS = [[[82, -11], [70, -19], [56, -19.5], [55.5, 1], [77, 11], [77, -7]], [[68, 28.5], [55.5, 17.5], [-53, 17], [-55.5, -23], [-76, -24], [-75, 20.5], [-70, 29]], [[90, 28], [76.4, 22], [76.4, 35.5]], [[-70, 21], [-84, 28], [-70, 34]]];
// a flat outline [x, v] at height y; texture coordinates are metres
export const flat = (THREE, K, bin, poly, y, c, down) => { const g = new THREE.ShapeGeometry(new THREE.Shape(poly.map(p => new THREE.Vector2(...p)))); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); if (down) { const q = g.index.array; for (let i = 0; i < q.length; i += 3) [q[i], q[i + 1]] = [q[i + 1], q[i]]; g.computeVertexNormals(); } K.put(bin, g, { c }); };
// a low glass dome over a rectangle with round corners, 25.5 by 20 metres
export const dome = (THREE, K, sheet, bin, x, y, n = 28) => K.put(bin, sheet(THREE, [0, .35, .65, .85, .96, 1].map(t => Array.from({ length: n + 1 }, (_, i) => { const a = -i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r = t / (Math.abs(c) ** 7 + Math.abs(s) ** 7) ** (1 / 7), u = r * c * 12.7, w = r * s * 10; return [x + u, y + 1.9 * (1 - t ** 4), -4.4 - w, u / 2.4, w / 2.4]; })), false), { c: bin === 'pane' ? 0x6d9496 : 0xffffff });
export function grounds(THREE, K, near, slab, roof) {
  const b = (bin, x0, x1, v0, v1, y0, y1, c) => K.put(bin, K.box(x1 - x0, y1 - y0, v1 - v0), { x: (x0 + x1) / 2, y: y0, z: -(v0 + v1) / 2, c });
  for (const r of SLAB) b(slab, ...r, 8, 9, 0xc4beb2);
  for (const [x0, x1, v0, v1] of [[-47, 41, -211, -23.5], ...HOLES]) for (const r of [[x0, x1, v0 - .2, v0 + .2], [x0 - .2, x0 + .2, v0, v1], [x1 - .2, x1 + .2, v0, v1], ...v1 < -50 ? [[x0, x1, v1 - .2, v1 + .2]] : []]) b(slab, ...r, 7.6, 10.1, 0xe3ded3);
  for (const [i, x] of ROWS.entries()) for (const g of i ? GROUPS : GROUPS.slice(0, 2)) for (const v of [g - 6.7, g, g + 6.7]) { K.put(roof, new THREE.CylinderGeometry(.25, 3.85, .75, 6), { x, y: TOP[i] + 4.7, z: -v, ry: Math.PI / 6, c: 0xf3f2ee }); if (near) { K.put('steel', K.lathe([[.14, TOP[i]], [.14, TOP[i] + 4.4]], 6), { x, z: -v, c: 0xe6e6e2 }); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6; K.put('steel', strut(THREE, x, TOP[i] + 4, -v, a), { c: 0xe6e6e2 }); } } }
  if (!near) return;
  // round columns that widen towards the deck, and stairs up from the platforms at the strip between the openings
  for (const x of ROWS) for (const v of [-46, -58, -104, -116, -170, -187, -205, ...Math.abs(x) > 35 ? [-75, -89, -134, -150] : []]) K.put(slab, K.lathe([[.55, 2.5], [.55, 5.6], [.8, 6.9], [1.9, 8]], 10), { x: Math.max(-43.5, Math.min(37.5, x)), z: -v, c: 0xd2cdc2 });
  for (const [k, x] of ROWS.entries()) if (k % 5) for (let i = 0, h = (9 - TOP[k]) / 18; i < 18; i++) b(slab, x - 1.1, x + 1.1, -135.4 + i * .95, -134.45 + i * .95, TOP[k] + i * h - .5, TOP[k] + (i + 1) * h, 0xcfc9bd);
}
// a slanting strut from the post of a platform roof to its rim
const strut = (THREE, x, y, z, a) => { const g = new THREE.CylinderGeometry(.05, .05, 3.3, 4); g.rotateZ(-1.19); g.translate(1.55, y, 0); g.rotateY(a); g.translate(x, 0, z); return g; };
export const AGDAL = { turn: TURN, z: 20.4, h: 23, ball: [250, 10], reach: 800, long: 90, sink: 0, load: () => import('./agdal.js').then(m => m.buildAgdal),
  pad: [{ z: 20.3, soft: 12, poly: [[44, -42], [214, -34], [214, 34], [44, 42]].map(out) }], clear: [[[-98.5, -41], [98.5, -41], [98.5, 41], [-98.5, 41]].map(out)] };
export function farAgdal(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), b = (bin, x0, x1, v0, v1, y0, y1, c) => K.put(bin, K.box(x1 - x0, y1 - y0, v1 - v0), { x: (x0 + x1) / 2, y: y0, z: -(v0 + v1) / 2, c });
  b('wall', -96.5, 96.5, -39, 39, 19, 22.5, 0xd3d1cb); b('wall', 44, 96.5, 36.6, 39, -2, 19, 0xcfcdc7); b('wall', -44, 44, 36.6, 39, 8.3, 19, 0xcfcdc7); b('wall', -96.5, -44, 36.6, 39, -2, 19, 0xcfcdc7);
  b('pane', 48, 86, -23, 36.6, -2, 19, 0x4c666c); b('pane', -86, -48, -23, 36.6, -2, 19, 0x4c666c); b('pane', -48, 48, -23, 36.6, 8.3, 19, 0x4c666c); b('wall', 86, 86.5, -23, -9, -1, 19, 0xbdbab3); 
  for (const x of DOMES) dome(THREE, K, sheet, 'pane', x, 22.5, 16); for (const p of SLATS) flat(THREE, K, 'wall', p, 22.56, 0x9da19c); grounds(THREE, K, false, 'wall', 'wall');
  S.add(K.done('wall'), S.mat({}, 'vec3(1.,.9,.72)*.16'), 'wall', 1); S.add(K.done('pane'), S.mat({ roughness: .2, metalness: .2 }, 'vec3(2.6,2.2,1.5)*.8'), 'pane', 1);
  return { group: S.g, update: S.update };
}
