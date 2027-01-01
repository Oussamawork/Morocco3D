// Maroc Telecom's head office in Hay Riad from far away: plain volumes. The detailed one is telecom.js, fetched when someone comes near.
// Frame: x along the tower's long side (east, a little south), y up, z = -n, n across it to the north. Zero is the landmark's point on the square.
import { kit, stage } from './hassan.js';
import { sheet } from './shapes.js';
import { toLocal } from './geo.js';
const TURN = -.33, C = Math.cos(TURN), N = Math.sin(TURN), out = ([x, n]) => [x * C - n * N, x * N + n * C];
// the block of 45 x 30 m round its middle; above the foot it is cut from corner to corner, and the halves have slid apart along the cut
export const MID = [17.7, 28.5], FOOT = 17.3, TOP = 91, DRUM = [-52.3, 17.6, 19.4], GAP = 1.1;
const c = (x, n) => [MID[0] + x, MID[1] + n], S = 8.5, V = S / 1.5, gx = GAP * .555, gn = GAP * .832;
export const BASE = [c(-22.5, -15), c(22.5, -15), c(22.5, 15), c(-22.5, 15)];
export const NORTH = [c(-22.5 - S + gx, 15 + V + gn), c(22.5 - S + gx, -15 + V + gn), c(22.5 - S + gx, 15 + V + gn)], SOUTH = [c(-22.5 + S - gx, -15 - V - gn), c(22.5 + S - gx, -15 - V - gn), c(-22.5 + S - gx, 15 - V - gn)];
export const PLOT = [[-80, 82], [-69, 51], [-91, 18.6], [-88, .5], [-41, -19.3], [-29.7, -45.5], [6, -29.3], [22, -22], [35.6, -10.2], [57, 38.8], [44, 54.5]];
const GROUND = [[-80, 82], [-91, 18], [-88, 0], [-42, -20], [-30, -46], [40, -106], [55, -114], [84, -115], [137, 14], [105, 28], [57, 39], [44, 55]];
// the ground telecom.js paves itself (metres east and north), the same outline as in build/streets.py
export const telecomSite = () => { const [x, y] = toLocal(-6.8712, 33.958); return [[-49, 103], [-49, 71], [-80, 47], [-83, 28], [-45, -5], [-43, -33], [-4, -30], [11, -29], [5, -120], [15, -126], [42, -136], [134, -31], [108, -8], [67, 18], [59, 38]].map(p => [p[0] + x, p[1] + y]); };
export const TELECOM = { turn: TURN, z: 66.8, h: 92, ball: [110, 62], reach: 900, long: 30, sink: 0, land: 16.7, face: 20, load: () => import('./telecom.js').then(m => m.ready()), pad: [{ z: 66.75, soft: 22, poly: GROUND.map(out) }], clear: [[...SOUTH.slice(0, 2), [62, 40], [30, 62], [-20, 60], [-20, 10]].map(out), [[-75, -6], [-30, -6], [-30, 42], [-75, 42]].map(out)] };
// upright faces round an outline; texture coordinates are metres
export const ring = (THREE, K, bin, P, y0, y1, col) => { let u = 0; P.forEach((a, i) => { const b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); K.put(bin, sheet(THREE, [y0, y1].map(y => [[a[0], y, -a[1], u, y], [b[0], y, -b[1], u + L, y]])), { c: col }); u += L; }); };
export const lid = (THREE, K, bin, P, y, col) => K.put(bin, new THREE.ShapeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(...p)))).rotateX(-Math.PI / 2), { y, c: col });
export function farTelecom(THREE, { site = null } = {}) {
  const K = kit(THREE), Q = stage(THREE, site); for (const [P, a, b] of [[BASE, 0, FOOT], [NORTH, FOOT, TOP], [SOUTH, FOOT, TOP]]) { ring(THREE, K, 'glass', P, a, b, 0x7f9db2); lid(THREE, K, 'plain', P, b, 0xd5d8d8); if (a) lid(THREE, K, 'plain', P, a, 0xb9c0c4); }
  K.put('plain', new THREE.CylinderGeometry(DRUM[2], DRUM[2], 13, 28), { x: DRUM[0], y: 6.5, z: -DRUM[1], c: 0xc9c6bd }); K.put('plain', K.box(.7, 45, .7), { x: MID[0], y: TOP, z: -MID[1], c: 0xe8e8e6 });
  Q.add(K.done('glass'), Q.mat({ roughness: .25, metalness: .2, side: 2 }, 'vec3(1.,.85,.6)*(.3+.9*step(78.,y))'), 'glass', 1); Q.add(K.done('plain'), Q.mat({ side: 2 }, 'vec3(1.,.85,.6)*.25'), 'plain', 1); Q.update({}); return { group: Q.g, update: Q.update };
}
