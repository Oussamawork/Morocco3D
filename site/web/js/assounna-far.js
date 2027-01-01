// Assounna Mosque from far away: white walls, green roofs round the courtyard and the minaret as plain volumes. The detailed one is assounna.js, fetched when someone comes near.
// Frame: x towards the qibla (about east), v along the courtyard (about north), y up, z = -v. Zero is the middle of the courtyard.
import { kit, stage } from './hassan.js';
import { toLocal } from './geo.js';
const TURN = -.4461, C = Math.cos(TURN), N = Math.sin(TURN), AT = [-6.833036, 34.013393], Z = 39, out = ([x, v]) => [x * C - v * N, x * N + v * C];
export const OUTLINE = [[-28.3, -28], [-28.3, 36], [-7, 36], [-7, 41.5], [7, 41.5], [7, 36.6], [44.4, 36.6], [44.4, 19], [60, 11], [60, -14.5], [49, -14.5], [49, -24.6], [44.4, -24.6], [44.4, -37.6], [7.2, -37.6], [7.2, -41.7], [-7.2, -41.7], [-7.2, -35.7], [-17.8, -35.7], [-17.8, -39.4], [-25.9, -39.4], [-25.9, -28]];
// roofs with green tiles: x0, x1, v0, v1, foot, ridge. Four aisles of the prayer hall on both sides of the middle one, and the west wing
const AISLE = i => [12.6 + i * 7.95, 20.1 + i * 7.95];
export const ROOFS = [...[0, 1, 2, 3].flatMap(i => [[...AISLE(i), 5.4, 36, 8.5, 11], [...AISLE(i), -37, -6.4, 8.5, 11]]), [12.6, 36.6, -5, 4.2, 8.8, 11.8], [37.2, 44, -5, 4.2, 9.4, 13], [-27.6, -18.4, 6.4, 35.3, 8.1, 10.6], [-27.6, -18.4, -23.6, -8.6, 8.1, 11]];
export const SHAFT = { x: -21.85, v: -35.35, w: 8.1, h: 43 };
let at; const own = (x, y) => { const [px, py] = at ||= toLocal(...AT), e = x - px, n = y - py; return [e * C + n * N, n * C - e * N]; }, world = ([x, v]) => { const [px, py] = at ||= toLocal(...AT), [e, n] = out([x, v]); return [px + e, py + n]; };
// no mapped tree or old minaret on the building and on the paved forecourt; the lawns keep theirs
export const inAssounna = (x, y) => { const [u, v] = own(x, y); return u > -61 && u < 45 && Math.abs(v) < 42 && (u > -44 || v > -7 && v < 29) && !(u < -47 && v > 6 && v < 17.5) || u > 44 && u < 61 && v > -25 && v < 19; };
// slim trees beside the west gate, as in the photographs: x, v, ground above Z, height, width, shape
const TREES = [[-31.4, 8.6, .1, 8.5, 3.4, 2], [-31.2, -6.2, .1, 8, 2.6, 3], [-31.3, -14.4, .1, 8.4, 3, 2], [-31.4, 21, .1, 9, 4.2, 2], [-31.2, 31, .1, 7.6, 3.6, 2], [-56.2, 11.8, -.35, 9, 4.6, 0]];
export const mosqueTrees = () => [...world([-30, 0]), Z - 1, Z + 12, new Float32Array(TREES.flatMap(([x, v, y, h]) => [...world([x, v]), Z + y, h])), new Float32Array(TREES.flatMap(t => [t[4], t[5]])), TREES.length, TREES.length];
// lanterns on the forecourt, and lamps that light the foot of the walls
export const LAMPS = [[-45.6, -4], [-45.6, 4.6], [-45.6, 19], [-45.6, 27.4], [-59.4, 27.4], [-59.4, 4.8]];
export const mosqueLamps = () => ({ rows: [...LAMPS.flatMap(p => [...world(p), Z + 4, 0, 0, 3, 0]), ...[-23, -12, 8, 17, 26].flatMap(v => [...world([-31, v]), Z + 1, 0, 0, 4, 0])] });
// for the shader of the street paving (streets.js): the building and its two terraces are drawn here, not there
export const PAVED = () => { const [x, y] = at ||= toLocal(...AT), f = v => v.toFixed(4); return `vec2 m=p-vec2(${f(x)},${f(y)}); m=vec2(m.x*${f(C)}+m.y*${f(N)},m.y*${f(C)}-m.x*${f(N)}); if(m.x>-43.&&m.x<45.&&abs(m.y)<(m.x<-28.?31.:39.)||m.x>-59.7&&m.x<0.&&m.y>-6.&&m.y<28.6||abs(m.x+56.3)<8.1&&abs(m.y-11.75)<5.7) return true; `; };
export const ASSOUNNA = { turn: TURN, z: Z, h: 56, land: 17.5, face: 140, ball: [85, 20], reach: 620, long: 40, sink: 0, load: () => import('./assounna.js').then(m => m.buildAssounna), pad: [{ z: Z - .65, soft: 8, poly: [[-62, -12], [-62, 32], [-12, 34], [-12, -36], [-26, -38]].map(out) }], clear: [[[-32, -43], [-32, 43], [46, 43], [62, 20], [62, -26], [46, -43]].map(out)] };
export function farAssounna(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), b = (x0, x1, v0, v1, y0, y1, c) => K.put('all', K.box(x1 - x0, y1 - y0, v1 - v0), { x: (x0 + x1) / 2, y: y0, z: -(v0 + v1) / 2, c }), W = 0xf4f1ea, B = 0xb08e62, { x, v, w, h } = SHAFT;
  for (const [x0, x1, v0, v1, y] of [[-28.3, -11.6, -28, 36, 7.9], [-17.8, 12, -35.7, -25.5, 7.9], [-27, 12, 25.5, 36, 7.9], [11.6, 44.4, -37.6, 36.6, 8.8], [50, 60, -14.5, 9, 5]]) b(x0, x1, v0, v1, -1, y, W); b(-12, 12, -26, 26, 0, .7, 0xcfc6ac);
  for (const s of [-1, 1]) { b(-2.8, 2.8, s * 41.5 - (s > 0 ? 6 : 0), s * 41.5 + (s > 0 ? 0 : 6), -1, 8.6, B); b(-2.9, 2.9, s * 23 - 2.5, s * 23 + 2.5, 5.4, 7, 0x5f3a28); } b(-29.4, -24, -3.3, 2.4, -1, 10, B);
  for (const [x0, x1, v0, v1, y, top] of ROOFS) { const a = x1 - x0, d = v1 - v0, g = new THREE.CylinderGeometry(.5, .7071, 1, 4, 1, true).rotateY(Math.PI / 4).translate(0, .5, 0), p = g.attributes.position, r = Math.min(a, d); for (let i = 0; i < p.count; i++) { const t = p.getY(i) > .5; p.setXYZ(i, t ? Math.sign(p.getX(i)) * (a - r) / 2 : Math.sign(p.getX(i)) * a / 2, t ? top - y : 0, t ? Math.sign(p.getZ(i)) * (d - r) / 2 : Math.sign(p.getZ(i)) * d / 2); } const f = g.toNonIndexed(); f.computeVertexNormals(); K.put('all', f, { x: (x0 + x1) / 2, y, z: -(v0 + v1) / 2, c: 0x2e6b47 }); }
  b(x - w / 2, x + w / 2, v - w / 2, v + w / 2, -1, h + 1, B); for (const [y0, y1, o, c] of [[32.5, 41.8, 3.1, 0x8a6b47], [5, 6.6, .9, 0x3d2c1e], [14.6, 16, .9, 0x3d2c1e], [24, 25.6, .9, 0x3d2c1e]]) { b(x - w / 2 - .05, x + w / 2 + .05, v - o, v + o, y0, y1, c); b(x - o, x + o, v - w / 2 - .05, v + w / 2 + .05, y0, y1, c); } b(x - 1.95, x + 1.95, v - 1.95, v + 1.95, h, h + 8, B);
  K.put('all', new THREE.SphereGeometry(1.5, 8, 6), { x, y: h + 8, z: -v, c: 0xc2a67c }); K.put('all', new THREE.ConeGeometry(.55, 4.6, 6).translate(0, 2.3, 0), { x, y: h + 9.2, z: -v, c: 0x6f8577 });
  S.add(K.done('all'), S.mat({}, 'vec3(1.,.78,.5)*(.5*exp(-y/9.)+.2+.22*smoothstep(12.,40.,y))'), 'mosque', 1); S.update({}); return { group: S.g, update: S.update };
}
