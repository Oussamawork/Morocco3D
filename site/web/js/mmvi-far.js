// Mohammed VI Museum of modern and contemporary art from far away: plain volumes with flat arches. The detailed one is mmvi.js, fetched when someone comes near.
// Frame: x runs along Avenue Moulay Hassan (to the right for someone facing the main entrance), y up, z towards that avenue. Zero is the middle of the building, on the pavement.
// Outline: OpenStreetMap. Heights are scaled from the mapped width in published photographs, good to about a metre.
import { kit, stage } from './hassan.js';
import { toLocal } from './geo.js';
export const TURN = .5812, AT = [-6.83288, 34.01523], Z = 35.25, FLOOR = .5, PI = Math.PI;
const C = Math.cos(TURN), N = Math.sin(TURN), out = ([x, z]) => [x * C + z * N, x * N - z * C];
export const X0 = -35.8, X1 = 35.6, Z0 = -25.2, Z1 = 21.8;            // the arcades
export const MAIN = { x: -.35, w: 10.55, z: 29.5, back: 11, h: 14.8 }, SIDE = { z: -1.8, w: 5.5, d: 2.1, flank: 2.4, h: 11.7 }, TOP = 10.1;   // the tall gate, the two lower ones
// every arcade: middle of its first bay, step, number of bays, direction it faces; blind: arches against the wall
const line = (ry, at, from, to, n, blind) => Array.from({ length: n }, (_, i) => { const p = (to - from) / n, t = from + (i + .5) * p; return { ry, x: ry % PI ? at : t, z: ry % PI ? t : at, k: Math.abs(p) / 4, blind, i, n }; });
const a = SIDE.z - SIDE.w - SIDE.flank, b = SIDE.z + SIDE.w + SIDE.flank;
export const RUNS = [line(0, Z1, X0, MAIN.x - MAIN.w, 6), line(0, Z1, MAIN.x + MAIN.w, X1, 6), line(-PI / 2, X0, Z0, a, 4), line(-PI / 2, X0, b, Z1, 4), line(PI / 2, X1, Z0, a, 4), line(PI / 2, X1, b, Z1, 4), line(PI, Z0, X0, -4.5, 8, 1), line(PI, Z0, 4.9, X1, 8, 1)];
// an opening with a round arch that stands on small steps; w: width between the posts, top: crown
export const opening = (cx, w, y0, top, steps = 3, n = 9) => {
  const s = w * .1, r = w / 2 - s, y = top - r, H = [[w / 2, y0]], f = steps ? Math.min(.27, (y - y0) * .28) : 0; for (let i = 0; i < steps; i++) { const h = y - f * (steps - i); H.push([w / 2 - s * i / steps, h], [w / 2 - s * (i + 1) / steps, h]); }
  for (let i = 0; i <= n; i++) H.push([Math.cos(i / n * PI / 2) * r, y + Math.sin(i / n * PI / 2) * r]); return [...H.map(([x, v]) => [cx + x, v]), ...H.slice(0, -1).reverse().map(([x, v]) => [cx - x, v])];
};
const pale = [X0 - 12, X1 + 7, Z0 - 2.6, Z1 + 7.6], inner = (x, z, e) => x > X0 - e && x < X1 + e && z > Z0 - e && z < Z1 + e || Math.abs(x - MAIN.x) < MAIN.w + e && z > 0 && z < MAIN.z + e;
let at; const place = () => at ||= toLocal(...AT), world = (x, z) => { const [px, py] = place(), [e, n] = out([x, z]); return [e + px, n + py]; };
export const inMmvi = (x, y) => { const [px, py] = place(), e = x - px, n = y - py; const u = e * C + n * N, z = e * N - n * C; return Math.abs(e) < 60 && Math.abs(n) < 60 && (inner(u, z, 5.5) || u < -36 && u > -47 && z > 10 && z < 20.5); };   // no mapped tree through the arcades or the sculptures
const g = 1.5, W = MAIN.w + g;
export const MMVI = { land: 18.2, face: 20, turn: TURN, z: Z, h: 17, ball: [52, 8], reach: 620, sink: 0, load: () => import('./mmvi.js').then(m => m.buildMmvi),
  pad: [{ z: Z - .05, soft: 9, poly: [[pale[0], pale[2]], [pale[1], pale[2]], [pale[1], pale[3]], [pale[0], pale[3]]].map(out) }],
  clear: [[[X0 - 3, Z0 - g], [X1 + 3, Z0 - g], [X1 + 3, Z1 + g], [MAIN.x + W, Z1 + g], [MAIN.x + W, MAIN.z + g], [MAIN.x - W, MAIN.z + g], [MAIN.x - W, Z1 + g], [X0 - 3, Z1 + g]].map(out)] };
// the beds along the avenue and in the west corner: mmvi.js draws the ground there, streets.js none
export const mmviSites = () => [[X0, X1, 21, 28.9], [-46, -37, 10.9, 19.6]].map(([a, b, c, d]) => [[a, c], [b, c], [b, d], [a, d]].map(p => world(...p)));
// lanterns on the pavement, heads 4.3 m up, and the garden for trees.js
export const LAMPS = [[-52, -18], [-52, -7], [-52, 4], [-52, 15], [-43, -11], [-43, 7.5], [-14, 30.2], [14, 30.2], [26, 30.2], [-27, 30.2], [44, -12], [44, 4]];
export const mmviLamps = () => ({ outline: [[-60, -27], [46, -27], [46, 30.9], [-60, 30.9]].map(p => world(...p)), rows: LAMPS.flatMap(([x, z]) => [...world(x, z), Z + 4.3, 0, 0, 3, 0]) });
const hash = i => { const s = Math.sin(i * 91.7 + 2.3) * 43758.5453; return s - Math.floor(s); };
export const mmviGarden = () => { const A = [], B = [], put = (x, z, h, w, k) => { A.push(...world(x, z), Z, h); B.push(w, k); };
  for (let i = 0; i < 46; i++) { const s = i % 2, t = i >> 1; put(s ? 13.5 + t * .98 : -14 - t * 1, 28.1 + hash(i) * .25, .8 + hash(i + 9) * .25, 1.15, 3); }
  const n = B.length / 2; for (const [x, z] of [[-30, 26], [22, 25.6], [33, 25.2], [-43.5, 24.5]]) put(x, z, 8.6 + hash(x) * 2, 6.6, 1); return [...world(0, 26), Z, Z + 11, new Float32Array(A), new Float32Array(B), n, B.length / 2, 60]; };

export function farMmvi(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), W = 0xf3f1ec, box = (x0, x1, y0, y1, z0, z1, c = W) => K.put('wall', K.box(x1 - x0, y1 - y0, z1 - z0), { x: (x0 + x1) / 2, y: y0, z: (z0 + z1) / 2, c });
  const flat = (P, x, z, ry, k = 1, c = 0x8b8f93) => K.put('wall', new THREE.ShapeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(...p)))).scale(k, 1, 1), { x: x + Math.sin(ry) * .06, z: z + Math.cos(ry) * .06, ry, c });
  box(X0, X1, -1, TOP, Z0, Z1); box(X0 + .6, X1 - .6, TOP, TOP + .03, Z0 + .6, Z1 - .6, 0xd9d6ce); for (const [x0, x1, z0, z1] of [[X0 - .05, X1 + .05, Z1 - .5, Z1 + .05], [X0 - .05, X1 + .05, Z0 - .05, Z0 + .5], [X0 - .05, X0 + .5, Z0, Z1], [X1 - .5, X1 + .05, Z0, Z1]]) box(x0, x1, 8.75, 9.35, z0, z1, 0x6f7880);
  const low = opening(0, 3.1, FLOOR, 4.3, 0, 5), high = opening(0, 3.1, 5.05, 7.4, 0, 5); for (const r of RUNS) for (const q of r) for (const P of [low, high]) flat(P, q.x, q.z, q.ry, q.k, q.blind ? 0xc9c7c1 : 0x9c9fa1);
  const M = MAIN; box(M.x - M.w, M.x + M.w, 0, M.h, M.back, M.z); box(M.x - M.w - 2.6, M.x + M.w + 2.6, M.h, M.h + .8, M.back - 1, M.z + 2.6); for (const [x, w, t] of [[-6.75, 3.6, 7.9], [0, 5.8, 10.4], [6.75, 3.6, 7.9]]) { flat(opening(M.x + x, w, FLOOR, t, 0, 7), 0, M.z, 0, 1, 0x4f6b70); flat([[x - w / 2, t + .2], [x + w / 2, t + .2], [x + w / 2, 13.7], [x - w / 2, 13.7]], M.x, M.z, 0, 1, 0xcfccc3); }
  for (const s of [-1, 1]) { const e = s < 0 ? X0 : X1, f = e + s * SIDE.d; box(Math.min(e - s * 6, f), Math.max(e - s * 6, f), 0, SIDE.h, SIDE.z - SIDE.w, SIDE.z + SIDE.w); for (const [x, w, t] of [[-3.95, 1.65, 4], [0, 4.6, 7.4], [3.95, 1.65, 4]]) flat(opening(x, w, FLOOR, t, 0, 7), f, SIDE.z, s * PI / 2, 1, 0x4f6b70); }
  box(-9, 9, TOP, 11.4, -9, 9); K.put('wall', new THREE.ConeGeometry(8, 3.4, 8, 1, true).rotateY(PI / 8).translate(0, 1.7, 0), { y: 11.4, c: 0x9fc0c4 });
  S.add(K.done('wall'), S.mat({}, 'vec3(1.,.77,.49)*(.5*exp(-y/7.)+.14)*(1.-.9*max(vUp.y,0.))'), 'wall', 1); S.update({}); return { group: S.g, update: S.update };
}
