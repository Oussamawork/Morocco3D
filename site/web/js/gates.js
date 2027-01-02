// The city walls of Rabat and Salé and their gates, close up. Loaded when someone comes near; until then the simple ones from monuments.js stand there.
// Wall lines and gate outlines come from OpenStreetMap (walls.json). Known sizes of the Almohad wall: about 2.4 m thick, rammed earth, 74 oblong towers.
import { among, freshTiles } from './folds.js';
import { slim, lend } from './prepare.js';
import * as THREE from 'three';
import { flags } from './flag.js';
import { kit, stage, canvas } from './hassan.js';
import { U } from './city.js';
import { state } from './scene.js';

const hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const THICK = 2.4, STEP = 1.75, CHUNK = 220;
// kinds of wall: height of the parapet and of the walk behind it, battlements or not, colour of the render
const ALMOHAD = { sill: 8.6, walk: 7.6, teeth: 1, tint: [1, 1, 1] }, ANDALUSIAN = { sill: 5.6, walk: 5, teeth: 0, tint: [1.02, .87, .82] }, PALACE = { sill: 6, walk: 5.7, teeth: 0, tint: [1.02, .83, .76] };
const beside = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
const kindOf = (x, y) => beside(x, y, [-935, -44], [262, 471]) < 26 || beside(x, y, [262, 471], [358, 508]) < 14 ? ANDALUSIAN : beside(x, y, [-676, -1022], [-474, -968]) < 6 || (x > -474 && x < 290 && y > -1770 && y < -940 && beside(x, y, [287.8, -1768.5], [742.6, -1293.9]) > 8) ? PALACE : ALMOHAD;
// openings in the wall: place, width, height of the crown. The four wide ones next to Bab Rouah are measured from photographs.
const OPEN = [[-703.4, -1002.6, 6.2, 7.5, 0], [-705.4, -994.6, 6.2, 7.5, 0], [-707.4, -986.6, 6.2, 7.5, 0], [-709.3, -978.6, 6.2, 7.5, 0], [-918.7, -156.3, 3, 5], [-917.7, -159.9, 3, 5], [-916.6, -163.9, 3, 5], [-915.7, -167.8, 3, 5], [-861.4, -379.1, 5, 6.2], [-865.2, -363.5, 5, 6.2], [-945.1, -46.5, 4, 4.4], [-1010, 195.8, 5, 6.2], [-1029.3, 266.4, 5, 6.2], [-1099.4, 538.6, 5, 6.2], [-75.1, 329.4, 2.6, 3.7], [247.2, 463.8, 2.6, 3.7], [304.7, -1749.2, 2.4, 4.6], [307.4, -1746.5, 2.4, 4.6], [311.6, -1742.4, 4.4, 6.2], [315.4, -1738.7, 4.4, 6.2], [319.2, -1735, 4.4, 6.2], [323, -1731.2, 4.4, 6.2]];
// rammed earth: lifts of about 85 cm with rows of beam holes, patched and washed by rain
export const tabia = (base = [196, 146, 102]) => canvas(THREE, 1024, 1024, (g, W, H) => {
  const rgb = (c, k) => `rgb(${c.map(v => Math.min(255, v * k) | 0)})`, m = W / 10.2; g.fillStyle = rgb(base, 1); g.fillRect(0, 0, W, H);
  for (let j = 0; j < 12; j++) { const y = j * H / 12, s = hash(j, 3) * W; for (let i = 0; i < 4; i++) { g.fillStyle = rgb([base[0], base[1] * (.985 + hash(i, j) * .03), base[2] * (.96 + hash(j, i) * .08)], .93 + hash(i + 7, j) * .14); g.globalAlpha = .7; for (const o of [0, -W]) g.fillRect((s + i * W / 4) % W + o, y, W / 4 + 1, H / 12 + 1); } g.globalAlpha = 1; }
  for (let i = 0; i < 9000; i++) { g.fillStyle = i % 3 ? `rgba(84,48,24,${.05 + hash(i, 5) * .09})` : 'rgba(255,232,196,.12)'; g.fillRect(hash(i, 1) * W, hash(i, 2) * H, 2 + hash(i, 3) * 15, 1 + hash(i, 4) * 4); }
  for (let j = 0; j < 12; j++) { const y = j * H / 12; g.fillStyle = 'rgba(74,42,20,.3)'; for (let x = 0; x < W; x += 16) g.fillRect(x, y + hash(x, j) * 3, 16, 2); g.fillStyle = 'rgba(255,230,190,.16)'; g.fillRect(0, y + 4, W, 2); for (let i = 0; i < 9; i++) { const x = (i + (j % 2) * .5) * W / 9 + hash(i, j) * 8; g.fillStyle = 'rgba(38,20,9,.82)'; g.fillRect(x, y + 5, .1 * m, .1 * m); g.fillStyle = 'rgba(60,34,16,.13)'; g.fillRect(x, y + 5 + .1 * m, .1 * m, 30 + hash(j, i) * 40); } }
}, [10.2, 10.2]);

// Corners only: the wall data has a point every 14 m for the ground height.
function corners(l) { const o = [0]; for (let i = 1; i + 1 < l.length; i++) { const a = l[o[o.length - 1]], b = l[i], c = l[i + 1], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]], L = Math.hypot(...u), M = Math.hypot(...v); if (L > .3 && Math.abs(u[0] * v[1] - u[1] * v[0]) / L / Math.max(M, .01) > .17) o.push(i); } return [...o, l.length - 1]; }
// Small rectangles that step out of the line are towers: take them out as boxes and let the wall run straight on behind them. out: +1 when the field side is left of the line.
export function readWall(l) {
  const c = corners(l), P = i => l[c[i]], turn = i => { const a = P(i - 1), b = P(i), d = P(i + 1); return Math.atan2((b[0] - a[0]) * (d[1] - b[1]) - (b[1] - a[1]) * (d[0] - b[0]), (b[0] - a[0]) * (d[0] - b[0]) + (b[1] - a[1]) * (d[1] - b[1])); }, len = i => Math.hypot(P(i + 1)[0] - P(i)[0], P(i + 1)[1] - P(i)[1]);
  const towers = [], skip = []; let side = 0;
  for (let i = 1; i + 4 < c.length; i++) { const t = [0, 1, 2, 3].map(k => turn(i + k)), s = Math.sign(t[0]); if (t.every(v => Math.abs(v) > 1.15 && Math.abs(v) < 1.95) && t[1] * s < 0 && t[2] * s < 0 && t[3] * s > 0 && len(i) < 9 && len(i + 2) < 9 && len(i + 1) < 14 && len(i + 1) > 2.5) { towers.push({ p: [0, 1, 2, 3].map(k => P(i + k)), s }); skip.push([c[i], c[i + 3]]); side += s; i += 2; } }
  if (!towers.length) { let A = 0; for (let i = 0; i + 1 < l.length; i++) A += l[i][0] * l[i + 1][1] - l[i + 1][0] * l[i][1]; side = -A; }
  return { line: l.filter((_, i) => !skip.some(([a, b]) => i > a && i < b)), towers, out: Math.sign(side) || 1 };
}

// no joint in the middle of an arch: drop the height points next to the openings, unless the wall turns there
const join = l => l.filter((p, i) => { if (!i || i === l.length - 1 || !OPEN.some(o => Math.hypot(p[0] - o[0], p[1] - o[1]) < o[2] / 2 + 6)) return true; const a = l[i - 1], b = l[i + 1], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]]; return Math.abs(u[0] * v[1] - u[1] * v[0]) / (Math.hypot(...u) * Math.hypot(...v) || 1) > .06; });
// Everything is drawn in one frame: x east, y up, z south, in the map's own metres.
export function wallKit() {
  const P = [], N = [], T = [], C = [];
  const K = { tint: [1, 1, 1] }, tri = (a, b, c, ua, ub, uc, k) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], L = Math.hypot(...n) || 1; P.push(...a, ...b, ...c); T.push(...ua, ...ub, ...uc); for (let i = 0; i < 3; i++) { N.push(n[0] / L, n[1] / L, n[2] / L); C.push(k * K.tint[0], k * K.tint[1], k * K.tint[2]); } };
  const quad = (a, b, c, d, ua, ub, uc, ud, k = 1) => { tri(a, b, c, ua, ub, uc, k); tri(a, c, d, ua, uc, ud, k); };
  const done = () => { const g = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', P, 3], ['normal', N, 3], ['uv', T, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); return g; };
  const put = (g, f) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i += 3) { const q = [0, 1, 2].map(j => f(p.getX(i + j), p.getY(i + j), p.getZ(i + j))), v = [0, 1, 2].map(j => [u.getX(i + j), u.getY(i + j)]); tri(...q, ...v, 1); } };
  return Object.assign(K, { tri, quad, put, done });
}
// a merlon with its little pyramid; e, n: along and across, in the ground plane
function merlon(K, x, y, z, e, n, w, h, t, u, near) {
  if (e[0] * n[1] < e[1] * n[0]) e = [-e[0], -e[1]];
  const p = (i, j, k) => [x + e[0] * i * w / 2 + n[0] * j * t / 2, y + k, z + e[1] * i * w / 2 + n[1] * j * t / 2], S = [[-1, -1], [1, -1], [1, 1], [-1, 1]], k = .95 + hash(x, z) * .12;
  for (let i = 0; i < 4; i++) { const [a, b] = [S[i], S[(i + 1) % 4]], L = i % 2 ? t : w; K.quad(p(...b, -.02), p(...a, -.02), p(...a, h), p(...b, h), [u + L, 8], [u, 8], [u, 8 + h], [u + L, 8 + h], k); if (near) { const c = [1.12, 1.12]; const o = q => p(q[0] * c[0], q[1] * c[1], h), m = q => p(q[0] * c[0], q[1] * c[1], h + .1); K.quad(o(b), o(a), m(a), m(b), [u + L, .1], [u, .1], [u, .2], [u + L, .2], k * 1.08); K.tri(m(b), m(a), p(0, 0, h + .55), [u + L, .2], [u, .2], [u + L / 2, .7], k * 1.08); } }
  if (!near) K.quad(p(1, -1, h), p(-1, -1, h), p(-1, 1, h), p(1, 1, h), [0, 0], [w, 0], [w, t], [0, t], k);
}
// a straight piece of wall from a to b (x, y, z of the ground); out points to the field
function run(K, a, b, out, u, near, { sill: SILL, walk: WALK, teeth }, crown) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .3) return; const e = [(b[0] - a[0]) / L, -(b[1] - a[1]) / L], n = out > 0 ? [e[1], -e[0]] : [-e[1], e[0]];   // n: towards the field, in x and z
  const at = (t, o, h) => { const s = t / L; o += .95; return [a[0] + e[0] * t + n[0] * o, a[2] + (b[2] - a[2]) * s + h, -a[1] + e[1] * t + n[1] * o]; }, flip = out > 0;
  const Q = (t0, t1, o0, h0, o1, h1, k) => { const p = [at(t0, o0, h0), at(t1, o0, h0), at(t1, o1, h1), at(t0, o1, h1)], v0 = Math.abs(o0 - o1) > .2 ? o0 : h0, v1 = Math.abs(o0 - o1) > .2 ? o1 : h1, q = [[u + t0, v0], [u + t1, v0], [u + t1, v1], [u + t0, v1]]; flip ? K.quad(p[1], p[0], p[3], p[2], q[1], q[0], q[3], q[2], k) : K.quad(...p, ...q, k); };
  const m = near ? Math.max(1, Math.round(L / 3.4)) : 1;
  for (let i = 0; i < m; i++) { const s = L * i / m, t = L * (i + 1) / m, k = near ? .93 + hash(a[0] + i, a[1]) * .13 : 1;
    if (crown) { Q(s, t, 0, SILL, -.5, SILL, k * 1.05); Q(s, t, -.5, SILL, -.5, WALK, k * .92); Q(s, t, -.5, WALK, -THICK, WALK, k * .88); }
    else if (near) { Q(s, t, .1, -3, .1, .5, k * .8); Q(s, t, .1, .5, 0, .62, k * .86); Q(s, t, 0, .62, 0, SILL, k); Q(s, t, 0, SILL, -.5, SILL, k * 1.05); Q(s, t, -.5, SILL, -.5, WALK, k * .92); Q(s, t, -.5, WALK, -THICK, WALK, k * .88); Q(s, t, -THICK, WALK, -THICK, -3, k * .96); }
    else { Q(s, t, 0, -3, 0, SILL, k); Q(s, t, 0, SILL, -THICK, WALK, k * .95); Q(s, t, -THICK, WALK, -THICK, -3, k); } }
  if (teeth) { const c = Math.round(L / STEP); for (let i = 0; i < c; i++) { const [x, y, z] = at((i + .5) * L / c, -.25, SILL); merlon(K, x, y, z, e, n, .95, .95, .5, u + i * STEP, near); } }
}
// a piece of wall with arches for the streets that pass through it; cuts: [distance along the piece, width, crown]
const plates = kit(THREE);
function arcade(K, a, b, out, u, near, kind, cuts) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], z = (a[2] + b[2]) / 2, A = [a[0], a[1], z], B = [b[0], b[1], z];
  const holes = cuts.map(([s, w, h, turn]) => { const c = Math.min(L - w / 2 - .1, Math.max(w / 2 + .1, s)); return bow(c, w, -2.5, h - w * .52, .52, { turn, jamb: w * (1 - turn * .1) }); }), g = plates.plate(rect(0, -2.6, L, kind.sill), holes, THICK, 4), n = out > 0 ? [-e[1], e[0]] : [e[1], -e[0]];
  K.put(g, (x, y, d) => [a[0] + e[0] * x + n[0] * (d + .95), z + y, -(a[1] + e[1] * x + n[1] * (d + .95))]); run(K, A, B, out, u, near, kind, true);
}
// oblong tower: p = four corners, the first and last on the wall line
function tower(K, { p, s, post }, near, { sill: SILL, teeth }) {
  const [a, b, c, d] = p, z = Math.min(...p.map(q => q[2])), top = SILL + (post ? .02 : teeth ? 2 : .8), dir = (q, r) => { const L = Math.hypot(r[0] - q[0], r[1] - q[1]); return [(r[0] - q[0]) / L, (r[1] - q[1]) / L]; }, back = (q, r) => { const e = dir(r, q); return [q[0] + e[0] * THICK, q[1] + e[1] * THICK, q[2]]; }, R = s ? [back(a, b), b, c, back(d, c)] : p;
  for (let i = 0; i < 4; i++) { const q = R[i], r = R[(i + 1) % 4], L = Math.hypot(r[0] - q[0], r[1] - q[1]), k = .97 + hash(q[0], q[1]) * .1, X = (t, h) => [q[0] + (r[0] - q[0]) * t, z + h, -(q[1] + (r[1] - q[1]) * t)], f = (h0, h1) => s < 1 ? K.quad(X(1, h0), X(0, h0), X(0, h1), X(1, h1), [L, h0], [0, h0], [0, h1], [L, h1], k) : K.quad(X(0, h0), X(1, h0), X(1, h1), X(0, h1), [0, h0], [L, h0], [L, h1], [0, h1], k);
    f(-3, top); if (!teeth || post) continue; const e = dir(q, r), E = [e[0], -e[1]], o = s < 1 ? 1 : -1, n = [-E[1] * o, E[0] * o], m = Math.max(2, Math.round(L / 1.5)); for (let j = 0; j < m; j++) { const [x, y, zz] = X((j + .5) / m, top); merlon(K, x - n[0] * .25, y, zz - n[1] * .25, E, n, Math.min(.92, L / m * .62), .85, .5, j * 1.5, near); } }
  const y = z + top - .02, t = R.map(q => [q[0], y, -q[1]]), uv = R.map(q => [q[0] - R[0][0] + 40, q[1] - R[0][1] + 40]); s > 0 ? K.quad(t[3], t[2], t[1], t[0], uv[3], uv[2], uv[1], uv[0], .86) : K.quad(...t, ...uv, .86);
}
const boxTower = ([x, y, z, w, d, r]) => { const c = Math.cos(r), s = Math.sin(r); return { s: 0, p: [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([i, j]) => [x + i * c - j * s, y + i * s + j * c, z]) }; };

// Leave out what lies inside a gate, and split the rest where a street goes through. Returns [from, to, arches].
const inGate = (x, y) => Object.values(GATES).some(({ at, turn, cut }) => { const c = Math.cos(turn), s = Math.sin(turn), u = x - at[0], v = y - at[1], X = u * c + v * s, Z = u * s - v * c; return Math.abs(X) < cut[0] && Z > cut[1] && Z < cut[2]; });
function pieces(a, b) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), at = t => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t / L), out = [], n = Math.max(1, Math.ceil(L / .5)); if (L < .05) return [];
  const cuts = OPEN.map(([x, y, w, h, t = .34]) => [((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / L, w, h, beside(x, y, a, b), t]).filter(c => c[3] < 2.2 && c[0] > -.5 && c[0] < L + .5).sort((p, q) => p[0] - q[0]);
  let from = null; const free = (s, e) => { let p = s; for (let i = 0; i < cuts.length; i++) { let [c, w] = cuts[i], lo = c - w / 2 - .6, hi = c + w / 2 + .6; const grp = [cuts[i]]; while (cuts[i + 1] && cuts[i + 1][0] - cuts[i + 1][1] / 2 - .6 < hi + .4) { i++; grp.push(cuts[i]); hi = cuts[i][0] + cuts[i][1] / 2 + .6; } lo = Math.max(p, lo); hi = Math.min(e, hi); if (hi - lo < 1.5) continue; if (lo - p > .3) out.push([at(p), at(lo)]); else lo = p; out.push([at(lo), at(hi), grp.map(g => [g[0] - lo, Math.min(g[1], hi - lo - .4), g[2], g[4]])]); p = hi; } if (e - p > .05) out.push([at(p), at(e)]); };
  for (let i = 0; i <= n; i++) { const t = L * i / n, q = at(t), gone = inGate(q[0], q[1]); if (!gone && from === null) from = t; if (from !== null && (gone || i === n)) { free(from, t); from = null; } } return out;
}
function* cityWalls(city, d) {
  const sunL = { value: new THREE.Vector3(0, 1, 0) }, S = stage(THREE, { eye: U.eye, skyc: U.skyc, gnd: U.gnd, sunc: U.sunc, sunL }), root = new THREE.Group(); root.rotation.x = Math.PI / 2; root.updateMatrixWorld(true); city.scene.add(root); const back = root.matrixWorld.clone().invert();
  const mat = S.mat({ map: tabia(), side: THREE.DoubleSide }, 'vec3(1.,.66,.36)*(.16+.75*exp(-vMapUv.y*10.2*.24))');
  const parts = new Map(), bin = (x, y) => { const k = Math.floor(x / CHUNK) + ',' + Math.floor(y / CHUNK); if (!parts.has(k)) parts.set(k, { runs: [], towers: [] }); return parts.get(k); };
  const spans = new Map(d.w.map(m => { const x = m.map(p => p[0]), y = m.map(p => p[1]); return [m, [Math.min(...x) - 2, Math.min(...y) - 2, Math.max(...x) + 2, Math.max(...y) + 2]]; })), around = (b, p) => p[0] > b[0] && p[1] > b[1] && p[0] < b[2] && p[1] < b[3];
  const twice = (p, l) => d.w.some(m => m !== l && m.length > l.length && around(spans.get(m), p) && m.some((a, i) => m[i + 1] && beside(p[0], p[1], a, m[i + 1]) < 1.2));   // some stretches are mapped twice
  yield; for (const l of d.w) { yield; const w = readWall(join(l)); let u = 0; for (let i = 0; i + 1 < w.line.length; i++) { const a = w.line[i], b = w.line[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (!twice(m, l)) for (const [p, q, arches] of pieces(a, b)) bin(...m).runs.push([p, q, w.out, u, arches]); u += L; } for (let i = 1; i + 1 < w.line.length; i++) { const [a, b, c] = [i - 1, i, i + 1].map(k => w.line[k]), u = Math.atan2(b[1] - a[1], b[0] - a[0]), v = Math.atan2(c[1] - b[1], c[0] - b[0]), t = Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u))); const m = u + Math.atan2(Math.sin(v - u), Math.cos(v - u)) / 2, o = t > .3 ? -.25 : .71; if (t > .012 && !inGate(b[0], b[1]) && !twice(b, l)) bin(b[0], b[1]).towers.push({ ...boxTower([b[0] - Math.sin(m) * w.out * o, b[1] + Math.cos(m) * w.out * o, b[2], .3 + 2.1 * Math.min(1, t / .8), t > .3 ? 2.42 : .5, m]), post: 1 }); }   // fill the corners
    for (const t of w.towers) if (!inGate((t.p[1][0] + t.p[2][0]) / 2, (t.p[1][1] + t.p[2][1]) / 2)) bin(t.p[0][0], t.p[0][1]).towers.push(t); }
  for (const t of d.t) bin(t[0], t[1]).towers.push(boxTower(t));
  yield; const list = [...parts.values()].map(q => { const xs = [], ys = [], zs = []; for (const [a, b] of q.runs) for (const p of [a, b]) { xs.push(p[0]); ys.push(p[1]); zs.push(p[2]); } for (const t of q.towers) for (const p of t.p) { xs.push(p[0]); ys.push(p[1]); zs.push(p[2]); } const m = v => (Math.min(...v) + Math.max(...v)) / 2, c = new THREE.Vector3(m(xs), m(ys), m(zs) + 5), r = Math.hypot(Math.max(...xs) - c.x, Math.max(...ys) - c.y, 14); return { ...q, ball: new THREE.Sphere(c, r) }; });
  const make = (q, near) => { const K = wallKit(); for (const [a, b, out, u, arches] of q.runs) { const kind = kindOf((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); K.tint = kind.tint; arches ? arcade(K, a, b, out, u, near, kind, arches) : run(K, a, b, out, u, near, kind); } for (const t of q.towers) { const kind = kindOf(t.p[0][0], t.p[0][1]); K.tint = kind.tint; tower(K, t, near, kind); } const m = new THREE.Mesh(K.done(), mat); m.frustumCulled = m.matrixAutoUpdate = false; if (phone) { for (const _ of slim(m)); if (near) lend(m); } root.add(m); m.updateMatrixWorld(true); return m; }, phone = city.q.lod < 1;
  const reach = 420 * city.q.lod;
  return { root, list, update: () => {
    root.visible = city.map.getZoom() > 11.5; if (!root.visible) return; sunL.value.copy(U.sun.value).transformDirection(back); S.update({ night: state.night });
    for (const q of list) { const on = city.frustum.intersectsSphere(q.ball), e = q.ball.distanceToPoint(city.eye); if (on && !q.far) q.far = make(q, false); if (on && !q.near && e < reach) { q.near = make(q, true); q.at = performance.now(); } const close = on && q.near && e < reach * 1.15; if (q.near) { q.near.visible = !!close; const t = performance.now(); if (close) q.at = t; else if (phone && t - q.at > 15000) { root.remove(q.near); q.near.geometry.dispose(); q.near = null; } } if (q.far) q.far.visible = on && !close; }
  } };
}

// ---- the gates. Each stands in its own frame: x to the right for someone in front of it, y up from the threshold, z towards the field.
const TAU = Math.PI * 2, rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// Outline of an arched opening: jambs, then an arch that starts `turn` below its springing line (the horseshoe), cut into 2n lobes when n > 0. k = radius / width.
function bow(cx, w, y0, spring, k = .55, { n = 0, lobe = 1, turn = 0, jamb = w } = {}) {
  const R = w * k, c = R - w / 2, end = Math.acos(c / R), half = [], N = n || 14, P = a => [Math.min(0, c - R * Math.cos(a)), R * Math.sin(a)];
  for (let i = 0; i < N; i++) { const a = P(-turn + (end + turn) * i / N), b = P(-turn + (end + turn) * (i + 1) / N); half.push(a); if (!n) continue; const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1]; for (const t of [.45, 1.05, 1.57, 2.09, 2.69]) { const u = -Math.cos(t) / 2, v = Math.sin(t) * .52 * lobe; half.push([mx + dx * u - dy * v, my + dy * u + dx * v]); } }
  const L = half.map(p => [cx + p[0], spring + p[1]]), M = half.map(p => [cx - p[0], spring + p[1]]).reverse(), low = Math.max(y0 + .01, L[0][1] - .02);
  return [[cx - jamb / 2, y0], [cx - jamb / 2, low], ...L, [cx, spring + P(end)[1]], ...M, [cx + jamb / 2, low], [cx + jamb / 2, y0]].reverse();
}
// a strip between two such outlines
const band = (a, b) => [...a, ...b.slice().reverse()];
const poly = (g, p) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); };
// a picture of a facade, drawn in metres with y up; its middle is x = 0
const paint = (w, h, px, draw) => { const t = canvas(THREE, Math.round(w * px), Math.round(h * px), (g, W, H) => { g.setTransform(W / w, 0, 0, -H / h, W / 2, H); draw(g); }, [w, h]); t.offset.x = .5; return t; };
const tone = (c, k) => `rgb(${c.map(v => Math.min(255, Math.max(0, v * k)) | 0)})`;
function courses(g, x0, y0, x1, y1, h, len, base, seed = 1, vary = .16) {
  g.fillStyle = tone(base, .72); g.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let j = 0, y = y0; y < y1; j++, y += h) for (let i = -1, x = x0 - hash(j, seed) * len; x < x1; i++) { const l = len * (.7 + hash(i, j + seed) * .6), a = Math.max(x, x0), b = Math.min(x + l, x1); if (b > a) { const t = hash(j, i + seed * 7); g.fillStyle = tone([base[0], base[1] * (.98 + t * .05), base[2] * (.95 + t * .1)], 1 + (hash(i + seed, j) - .5) * vary * 2); g.fillRect(a, y, b - a - .02, Math.min(h, y1 - y) - .02); } x += l; }
}
const stain = (g, x0, y0, x1, y1, n, c = '40,28,22') => { for (let i = 0; i < n; i++) { const h = .4 + hash(i, 3) ** 2 * (y1 - y0) * .35; g.fillStyle = `rgba(${c},${.03 + hash(i, 4) * .07})`; g.fillRect(x0 + hash(i, 1) * (x1 - x0), y1 - h - hash(i, 2) ** 3 * (y1 - y0) * .5, .08 + hash(i, 5) * .7, h); } };
// carved lines: a dark groove with a lit edge
const groove = (g, w, path, dark = 'rgba(52,28,16,.72)', light = 'rgba(255,222,184,.5)') => { g.save(); g.translate(w * .45, -w * .45); g.lineWidth = w * .8; g.strokeStyle = light; path(); g.stroke(); g.restore(); g.lineWidth = w; g.strokeStyle = dark; path(); g.stroke(); };
function curls(g, area, x0, y0, x1, y1, step, w) { g.save(); poly(g, area); g.clip('evenodd'); for (let y = y0, j = 0; y < y1; y += step, j++) for (let x = x0 + (j % 2) * step / 2, i = 0; x < x1; x += step, i++) { const s = hash(i, j) < .5 ? 1 : -1, a = hash(j, i) * TAU, r = step * .46; groove(g, w, () => { g.beginPath(); for (let t = 0; t <= 14; t++) { const q = a + s * t * .42, e = r * (1 - t / 17); t ? g.lineTo(x + Math.cos(q) * e, y + Math.sin(q) * e) : g.moveTo(x + Math.cos(q) * e, y + Math.sin(q) * e); } }); } g.restore(); }
function shell(g, x, y, r) { g.fillStyle = 'rgba(48,26,14,.75)'; g.beginPath(); g.arc(x, y, r * 1.08, 0, TAU); g.fill(); for (let i = 0; i < 9; i++) { const a = Math.PI * (-.22 + 1.44 * i / 8); g.fillStyle = i % 2 ? '#c08e66' : '#b17f58'; g.beginPath(); g.ellipse(x + Math.cos(a) * r * .55, y - r * .12 + Math.sin(a) * r * .55, r * .48, r * .15, a, 0, TAU); g.fill(); } }
// a band of angular script, as seen from the ground: only its rhythm, no text
function script(g, x0, y0, x1, y1) { const h = y1 - y0; groove(g, .035, () => { g.beginPath(); for (let i = 0, x = x0; x < x1 - .1; i++) { const w = .1 + hash(i, 2) * .16, t = hash(i, 1); g.moveTo(x, y0 + h * .18); g.lineTo(x, y0 + h * (t > .5 ? .92 : .5)); if (t < .3) { g.lineTo(x + w * .7, y0 + h * .5); g.lineTo(x + w * .7, y0 + h * .18); } g.moveTo(x, y0 + h * .18); g.lineTo(x + w, y0 + h * .18); x += w; } }); }
// the interlaced net of the Almohads
function net(g, x0, y0, x1, y1, px, py, keep = () => true) { const n = Math.max(1, Math.round((x1 - x0) / px)); px = (x1 - x0) / n; for (let j = 0, y = y0 + py * .5; y < y1 - py * .3; y += py, j++) for (let i = 0; i <= n; i++) { const x = x0 + (i + (j % 2 ? .5 : 0)) * px; if (x - px * .3 < x0 || x + px * .3 > x1 || !keep(x, y)) continue; const L = [[0, .72], [.12, .42], [.3, .34], [.24, .1], [.4, -.06], [.2, -.2], [.24, -.42], [0, -.62]], P = [...L, ...L.slice(1, -1).reverse().map(q => [-q[0], q[1]])].map(q => [x + q[0] * px, y + q[1] * py]); g.fillStyle = 'rgba(255,220,180,.4)'; poly(g, P.map(q => [q[0] + .018, q[1] - .022])); g.fill(); g.fillStyle = 'rgba(58,30,16,.8)'; poly(g, P); g.fill(); } }
const doorMap = (w, h, base = [44, 34, 28], rows = 9, px = 90) => paint(w, h, px, g => { const n = Math.round(w / .24); for (let i = 0; i < n; i++) { g.fillStyle = tone(base, .8 + hash(i, 6) * .5); g.fillRect(-w / 2 + i * w / n, 0, w / n - .015, h); } g.fillStyle = '#0c0806'; g.fillRect(-.02, 0, .04, h); for (let j = 0; j < rows; j++) { const y = (j + .5) * h / rows; g.fillStyle = tone(base, .62); g.fillRect(-w / 2, y - .05, w, .1); for (let x = -w / 2 + .1; x < w / 2; x += .19) { g.fillStyle = '#17110d'; g.beginPath(); g.arc(x + .012, y - .015, .05, 0, TAU); g.fill(); g.fillStyle = tone(base, 1.9); g.beginPath(); g.arc(x, y, .036, 0, TAU); g.fill(); } } });

const LIGHT = 'vec3(1.,.68,.38)*(.2+1.05*exp(-max(vLoc.y,0.)*.2))';
// what every gate model needs: places on its four sides, materials that share the lighting, and a merlon
function yard(near, site) {
  const K = kit(THREE), S = stage(THREE, site), mats = [];
  const side = (ry, dist) => (d = 0, y = 0, x = 0) => ({ x: Math.sin(ry) * (dist - d) + Math.cos(ry) * x, z: Math.cos(ry) * (dist - d) - Math.sin(ry) * x, y, ry });
  const use = (bin, map, o = {}, cast = 1, flood = LIGHT) => { if (K.bins[bin]) S.add(K.done(bin), S.mat({ map, ...(near && map ? { bumpMap: map, bumpScale: 1.6 } : {}), ...o }, flood), bin, cast); };
  const top = (bin, x0, z0, x1, z1, y, { w = .78, gap = 1.5, h = .8, c = 0xffffff, step = 0 } = {}) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / gap)), ry = Math.atan2(-(z1 - z0), x1 - x0); for (let i = 0; i < n; i++) { const t = (i + .5) / n, at = { x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, ry, c }; if (step) { for (let k = 0; k < (near ? 4 : 1); k++) K.put(bin, K.box(near ? w * (1 - k * .22) : w * .7, near ? h / 4 + .01 : h, .3), { ...at, y: y + k * h / 4 }); continue; } K.put(bin, K.box(w, h, .5), { ...at, y }); if (near) { K.put(bin, K.box(w * 1.12, .1, .58), { ...at, y: y + h }); K.put(bin, new THREE.ConeGeometry(w * .62, .5, 4, 1).rotateY(Math.PI / 4).scale(1, 1, .62 / w).translate(0, .25, 0), { ...at, y: y + h + .1 }); } } };
  return { K, S, side, use, top, end: () => { S.update({}); return { group: S.g, update: S.update }; } };
}
const STONE = [176, 140, 106], CLAY = [184, 112, 76];
let shared; const common = () => shared ??= { clay: tabia([186, 122, 86]), stone: canvas(THREE, 1024, 1024, g => { g.setTransform(1024 / 8, 0, 0, 1024 / 8, 0, 0); courses(g, 0, 0, 8, 8, .235, .52, [178, 146, 112], 3, .17); for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? 'rgba(50,34,24,.1)' : 'rgba(240,226,200,.1)'; g.fillRect(hash(i, 1) * 8, hash(i, 2) * 8, .05 + hash(i, 3) * .4, .03 + hash(i, 4) * .1); } }, [8, 8]) };
// engaged column with capital and block above, as on both sides of Almohad fronts
const colonnette = (K, near, bin, at, y0, y1) => { const h = y1 - y0; K.put(bin, K.lathe([[0, -.45], [.12, -.4], [.24, -.12], [.24, 0], [.15, .08], [.14, h - .62], [.2, h - .56], [.17, h - .5], [.3, h - .06], [.3, h], [0, h]], near ? 12 : 5).translate(0, y0, 0), at); K.put(bin, K.box(.66, .34, .66).translate(0, y1, 0), at); K.put(bin, K.box(.52, .5, .5).translate(0, y1 + .34, 0), at); };

export function buildRouah(THREE_, { near = true, site } = {}) {
  const Y = yard(near, site), { K, side } = Y, { clay, stone } = common(), H = 12, W = 14.3, N = 6.9, NZ = 9, n = near, q = near ? 72 : 30;   // N: half width of the niche between the towers, NZ: its plane
  const ring2 = m => bow(0, 9.45, 0, 4, .537, { n: m ? 15 : 0, turn: .2, jamb: 9.6 }), ring1 = m => bow(0, 6.2, 0, 4, .55, { n: m ? 13 : 0, turn: .22, jamb: 6.35 }), old = bow(0, 4.1, 0, 4.2, .59), door = bow(0, 3.45, 0, 2.75, .53);
  const front = paint(13.8, 12, q, g => {
    courses(g, -6.9, 0, 6.9, 12, .3, .75, STONE, 5, .1); const big = bow(0, 11.5, 3.2, 4, .54), panel = [...rect(-5.8, 3.2, 5.8, 10.5)];
    g.fillStyle = 'rgba(186,140,102,.75)'; g.fillRect(-6.35, 3.1, 12.7, 8); const mix = [...panel, panel[0], ...big, big[0]]; curls(g, mix, -5.8, 6.2, 5.8, 10.5, .5, .05); script(g, -5.9, 10.62, 5.9, 11.1); for (const s of [-1, 1]) { g.save(); g.translate(s * 6.1, 3.3); g.rotate(Math.PI / 2); script(g, 0, -.22, 7.2, .22); g.restore(); shell(g, s * 4.55, 9.55, .42); }
    for (const p of [rect(-5.82, 3.2, 5.82, 10.52), rect(-6.36, 3.1, 6.36, 11.2), big]) groove(g, .06, () => poly(g, p));
    const R = 9.45 * .537, m = 27; for (let i = 0; i < m; i++) { const a = -.16 + (Math.PI + .32) * (i + .5) / m, d = [Math.cos(a), Math.sin(a)], t = [-d[1], d[0]], at = (r, o) => [d[0] * r + t[0] * o, 4 + d[1] * r * 1.03 + t[1] * o]; for (const s of [-1, 1]) groove(g, .055, () => { g.beginPath(); for (let k = 0; k <= 16; k++) { const u = k / 16, [x, y] = at(R - .02 + u * .98, s * (.05 + .2 * Math.abs(Math.sin(u * Math.PI * 2)) * (1 + u * .25))); k ? g.lineTo(x, y) : g.moveTo(x, y); } }); }
    stain(g, -6.9, 0, 6.9, 12, 150); g.fillStyle = 'rgba(60,46,40,.35)'; g.fillRect(-6.9, 11.3, 13.8, .7);
  });
  const middle = paint(11, 10, q, g => { courses(g, -5.5, 0, 5.5, 10, .3, .7, STONE, 9, .1); const m = 27; for (let i = 0; i <= m; i++) { const a = -.2 + (Math.PI + .4) * i / m, d = [Math.cos(a), Math.sin(a)]; groove(g, .05, () => { g.beginPath(); for (let k = 0; k <= 10; k++) { const r = 3.2 + k * .185, o = Math.sin(k / 10 * TAU) * .09; const x = d[0] * r - d[1] * o, y = 4 + d[1] * r * 1.04 + d[0] * o; k ? g.lineTo(x, y) : g.moveTo(x, y); } }); } groove(g, .06, () => poly(g, bow(0, 7.5, 3.2, 4, .54))); });
  const F = side(0, NZ), B = side(Math.PI, W);
  K.put('front', K.plate(rect(-N, 0, N, H - .7), [ring2(n)], .4), F(0)); K.put('middle', K.plate(rect(-5.4, 0, 5.4, 10), [ring1(n)], .4), F(.4)); K.put('stone', K.plate(rect(-3.7, 0, 3.7, 8.4), [old], .35), { ...F(.8), c: 0xf4dcc6 }); K.put('stone', K.plate(rect(-2.4, 0, 2.4, 7), [door], .7), { ...F(1.05), c: 0xe6c0a2 }); K.put('door', K.plate(rect(-1.8, 0, 1.8, 4.7), [], .1), F(1.5));
  if (n) K.put('stone', K.plate(band(bow(0, 4.35, 2.6, 2.75, .53), bow(0, 3.45, 2.6, 2.75, .53)), [], .1), { ...F(1), c: 0xffe8d4 });
  // the city side: one lobed ring in a frame of net
  const lob = m => bow(0, 6, 2.6, 3.9, .535, { n: m ? 13 : 0, turn: .42, jamb: 5.7 }), way = bow(0, 4.15, 0, 3.9, .51, { turn: .62, jamb: 4.2 });
  const back = paint(11.4, 11.2, q, g => { courses(g, -5.7, 0, 5.7, 11.2, .3, .7, STONE, 2, .09); g.fillStyle = 'rgba(190,134,96,.5)'; g.fillRect(-5, 2.5, 10, 8); net(g, -4.9, 3.6, -3.75, 8.4, .57, .52); net(g, 3.75, 3.6, 4.9, 8.4, .57, .52); net(g, -4.9, 8.4, 4.9, 9.6, .58, .5); for (const p of [rect(-4.95, 2.6, 4.95, 9.7), rect(-3.7, 2.6, 3.7, 8.35), rect(-3.5, 2.6, 3.5, 8.15), bow(0, 6.75, 2.6, 3.9, .535, { turn: .4 })]) groove(g, .05, () => poly(g, p)); for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; groove(g, .04, () => { g.beginPath(); g.arc(s * 2.75 + Math.cos(a) * .42, 7.35 + Math.sin(a) * .42, .19, a - 1.7, a + 1.7); }); } stain(g, -5.7, 0, 5.7, 11.2, 90); });
  K.put('back', K.plate(rect(-5.7, 0, 5.7, 11.2), [[...lob(n), [-2.1, 2.6], [-2.1, 0], [2.1, 0], [2.1, 2.6]]], .16), B(-.2)); K.put('stone', K.plate(rect(-W, -1.5, W, 11.2), [rect(-5, 0, 5, 9)], .6), { ...B(0), c: 0xe8b498 }); K.put('stone', K.plate(rect(-5.1, 0, 5.1, 9.1), [way], .5), { ...B(-.04), c: 0xf6d2b8 }); K.put('door', K.plate(rect(-2.4, 0, 2.4, 6.2), [], .1), B(.45));
  for (const s of [-1, 1]) { colonnette(K, n, 'stone', { ...F(-.18, 0, s * (N - .3)), c: 0xe2c6ac }, 8.1, H - .85); colonnette(K, n, 'stone', { ...B(-.32, 0, s * 5.45), c: 0xeac4aa }, 7.2, 10.4); }
  // block, towers, coping
  K.put('stone', K.box(N * 2, .7, 1.3), { y: H - .7, z: NZ - .6, c: 0xb9aa98 }); K.put('roof', K.box(W * 2 - 1, H - .9, W + NZ - 2.8), { z: (NZ - W) / 2 - .7 });
  for (const s of [-1, 1]) {
    const x = s * (W + N) / 2, w = W - N, d = W - NZ + 1.5; K.put('stone', K.box(w, H + 2, d), { x, y: -1.5, z: W - d / 2 }); K.put('stone', K.box(w + .24, .3, d + .24), { x, y: H + .5, z: W - d / 2, c: 0xb4a898 }); K.put('stone', K.box(w - .3, .22, d - .3), { x, y: H + .8, z: W - d / 2, c: 0xa89c8c });
    K.put('clay', K.box(.5, H + 1.2, W * 2 - d), { x: s * (W - .25), y: -1.5, z: -d / 2 }); K.put('clay', K.box(.62, H + 1.75, W * 2 - .9), { x: s * (W - .27), y: -1.5, z: -.44 }); K.put('stone', K.box(.8, .25, W * 2 - d), { x: s * (W - .3), y: H - .2, z: -d / 2, c: 0xb4a898 });
    if (n) for (const [i, j] of [[-2.2, 11], [2, 11.1]]) K.put('hole', K.box(.16, .3, .1), { x: x + i, y: j, z: W });
  }
  K.put('stone', K.box(W * 2 + .2, .35, .9), { y: 11.2, z: -W + .35, c: 0xb4a898 });
  for (let i = 0; i < 5; i++) K.put('step', K.box(N * 2 - 1.6 + (i ? 1.4 : 0), .24, .5 + 2.2 - i * .04), { y: -.24 * (i + 1), z: NZ + 1.2 + i * .42 }); K.put('step', K.box(9, 1.2, 4), { y: -1.21, z: -W - 1.8 });
  if (n) for (const s of [-1, 1]) K.put('stone', K.box(.5, .5, 3.4), { x: s * (N - .3), y: -.9, z: NZ + 2.2, c: 0xe0c2a8 });
  Y.use('front', front); Y.use('middle', middle); Y.use('back', back); Y.use('stone', stone); Y.use('clay', clay); Y.use('roof', null, { color: 0xb79a7e }, 1, 'vec3(1.,.7,.42)*.05'); Y.use('step', null, { color: 0xc9b39a }, 0, 'vec3(1.,.75,.5)*.3'); Y.use('hole', null, { color: 0x1a120c }, 0, null);
  Y.use('door', doorMap(4.8, 6.2, [40, 31, 27], 12, n ? 90 : 20), {}, 0, 'vec3(1.,.7,.4)*.7'); return Y.end();
}

// a block over any outline [x, z], with strips of cut stone at its corners
function prism(K, bin, P, y0, y1, { c = 0xffffff, quoin = 0, tone: q = 0xffffff, skip = [] } = {}) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: y1 - y0, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) if (Math.abs(n.getY(i)) < .5) u.setXY(i, p.getX(i) * -n.getZ(i) + p.getZ(i) * n.getX(i), p.getY(i) + y0); K.put(bin, g, { y: y0, c });
  if (quoin) P.forEach((a, i) => { if (skip.includes(i)) return; const b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); for (const t of [quoin / 2, L - quoin / 2]) K.put('stone', K.box(quoin + .04, y1 - y0, .1), { x: a[0] + (b[0] - a[0]) * t / L, z: a[1] + (b[1] - a[1]) * t / L, y: y0, ry, c: q }); });
}
// three-armed street lamp, green with brass caps
function lantern(K, near, x, z) {
  K.put('iron', K.lathe([[0, 0], [.36, 0], [.36, .22], [.24, .3], [.2, 1], [.09, 1.15], [.07, 3.5], [0, 3.5]], near ? 10 : 5), { x, z }); for (const [dx, y] of [[0, 3.75], [-.75, 3.35], [.75, 3.35]]) { K.put('bulb', new THREE.CylinderGeometry(.24, .13, .55, 6), { x: x + dx, y, z }); K.put('brass', new THREE.SphereGeometry(.27, 8, 4, 0, TAU, 0, Math.PI / 2), { x: x + dx, y: y + .28, z }); if (dx) K.put('iron', K.box(.75, .05, .05), { x: x + dx / 2, y: 3, z }); K.put('iron', K.box(.05, .5, .05), { x: x + dx, y: y - .7, z }); }
}
const lamps = Y => { Y.use('iron', null, { color: 0x1f3a2f, roughness: .5 }, 0, 'vec3(1.,.8,.5)*.15'); Y.use('brass', null, { color: 0xb08a3a, roughness: .35, metalness: .4 }, 0, 'vec3(1.,.8,.5)*.4'); if (Y.K.bins.bulb) Y.S.lamp(Y.K.done('bulb'), 0xffe6b0, 1.6); };

export function buildHad(THREE_, { near = true, site } = {}) {
  const Y = yard(near, site), { K, side } = Y, { clay, stone } = common(), n = near, SAND = [186, 150, 98], N = 5.05, NZ = 9, BZ = -9.1, E = 12.25, H = 10.35;
  const door = bow(0, 3.4, 0, 2.15, .5), ring = bow(0, 6.46, 0, 4.35, .515, { turn: .18, jamb: 6.4 });
  const front = paint(10.2, 10.4, n ? 90 : 32, g => {
    courses(g, -5.1, 0, 5.1, 10.4, .34, .8, SAND, 4, .11); const c = 4.35, m = 31;
    for (let i = 0; i < m; i++) { const a = .1 + (Math.PI - .2) * (i + .5) / m, d = [Math.cos(a), Math.sin(a)], wide = i % 2; groove(g, wide ? .07 : .045, () => { g.beginPath(); for (let k = 0; k <= 24; k++) { const r = 3.28 + k / 24 * .92, o = wide ? 0 : Math.abs(Math.sin(k / 24 * Math.PI * 4)) * .1 - .05, x = d[0] * r - d[1] * o, y = c + d[1] * r * 1.06 + d[0] * o; k ? g.lineTo(x, y) : g.moveTo(x, y); } }); }
    const arc = (r, a0, a1) => { for (let k = 0; k <= 30; k++) { const a = a0 + (a1 - a0) * k / 30; g.lineTo(Math.cos(a) * r, c + Math.sin(a) * r * 1.06); } };
    groove(g, .06, () => { g.beginPath(); arc(4.22, .45, Math.PI - .45); }); for (const s of [-1, 1]) { groove(g, .06, () => { g.beginPath(); g.moveTo(s * 4.05, 6.4); g.lineTo(s * 4.05, 9.22); g.lineTo(s * .38, 9.22); g.lineTo(s * .38, 9.02); }); groove(g, .05, () => { g.beginPath(); g.moveTo(s * 4.28, 6.3); g.lineTo(s * 4.28, 9.48); g.lineTo(0, 9.48); }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, x = s * 3.32 + Math.cos(a) * .5, y = 8.5 + Math.sin(a) * .5; groove(g, .055, () => { g.beginPath(); g.arc(x, y, .23, a - 1.75, a + 1.75); }); } }
    groove(g, .05, () => { g.beginPath(); g.ellipse(0, 9.25, .11, .26, 0, 0, TAU); }); stain(g, -5.1, 0, 5.1, 10.4, 60);
  });
  // behind the big arch: plain wedge stones round a white field, with the medallion of 1814 over the passage
  const inner = paint(6.6, 7.8, n ? 90 : 32, g => {
    courses(g, -3.3, 0, 3.3, 7.8, .34, .7, SAND, 8, .09); g.save(); poly(g, bow(0, 5.95, 2.6, 4.3, .53, { turn: .45 })); g.fillStyle = '#b08c59'; g.fill(); g.clip(); for (let i = 0; i <= 44; i++) { const a = -.5 + (Math.PI + 1) * i / 44; groove(g, .025, () => { g.beginPath(); g.moveTo(Math.cos(a) * 1.5, 4 + Math.sin(a) * 1.5); g.lineTo(Math.cos(a) * 4, 4 + Math.sin(a) * 4); }); } g.restore(); groove(g, .05, () => poly(g, bow(0, 6.05, 2.6, 4.3, .53, { turn: .45 })));
    poly(g, bow(0, 4.45, 2.9, 4.3, .505, { turn: .5 })); g.fillStyle = '#ddcdb4'; g.fill(); stain(g, -1.8, 4, 1.8, 6.3, 14, '120,90,60'); g.fillStyle = '#a98a5e'; g.beginPath(); g.arc(0, 5.15, .33, 0, TAU); g.fill(); groove(g, .03, () => { g.beginPath(); g.arc(0, 5.15, .25, 0, TAU); g.moveTo(.13, 5.15); g.arc(0, 5.15, .13, 0, TAU); }); g.fillStyle = '#a98a5e'; g.fillRect(-.24, 5.5, .48, .1); g.fillRect(-.13, 4.25, .26, .3);
    const w = bow(0, 4.45, 0, 2.15, .5); poly(g, w); g.fillStyle = tone(SAND, .95); g.fill(); for (let i = 0; i <= 26; i++) { const a = Math.PI * i / 26; groove(g, .02, () => { g.beginPath(); g.moveTo(Math.cos(a) * 1.7, 2.15 + Math.sin(a) * 1.7); g.lineTo(Math.cos(a) * 2.22, 2.15 + Math.sin(a) * 2.22); }); } for (let y = .1; y < 2.1; y += .27) for (const s of [-1, 1]) groove(g, .02, () => { g.beginPath(); g.moveTo(s * 1.7, y); g.lineTo(s * 2.22, y); });
  });
  const F = side(0, NZ), B = side(Math.PI, -BZ);
  K.put('front', K.plate(rect(-N, -.6, N, H), [ring], .42, 6), F(0)); K.put('inner', K.plate(rect(-3.28, -.6, 3.28, 7.79), [door], .8, 6), F(.42));
  // the passage goes right through
  for (const s of [-1, 1]) prism(K, 'clay', [[s * 1.9, NZ - 1.2], [s * E, NZ - 1.2], [s * E, BZ + .5], [s * 1.9, BZ + .5]].map((p, i, a) => s > 0 ? p : a[3 - i]), -1, H - .3); K.put('clay', K.box(3.9, H - 4.6, NZ - BZ - 1.7), { y: 4.3, z: (NZ + BZ) / 2, c: 0xb09a8c }); K.put('paving', K.box(4, .1, NZ - BZ), { y: -.08, z: (NZ + BZ) / 2 });
  K.put('roof', K.box(E * 2 - .6, .2, NZ - BZ - 1), { y: H - .2, z: (NZ + BZ) / 2 }); K.put('clay', K.plate(rect(-E, -1, E, H + 1.4), [bow(0, 3.9, 0, 2.6, .53)], .55), B(0));
  K.put('stone', K.box(N * 2, .2, .5), { y: H, z: NZ - .16, c: 0xcdb58c }); K.put('clay', K.plate(rect(-N, H + .2, N, H + 1.5), n ? [-4.3, -1.35, 1.7, 4.55].map(x => rect(x, H + .5, x + .14, H + 1)) : [], .5), F(.05));
  for (const s of [-1, 1]) {
    const P = [[N, NZ - 1], [N, 10.4], [7.2, 14], [10.1, 14], [E, 10.4], [E, NZ - 1]], O = s > 0 ? P : P.map(p => [-p[0], p[1]]).reverse(), grow = k => O.map(([x, z]) => [x + Math.sign(x - s * 8.65) * k, z + (z > 9 ? k : 0)]); prism(K, 'clay', O, -1.2, H, { quoin: n ? .72 : .8, tone: 0xe6cf9f, skip: [s > 0 ? 5 : 5] }); prism(K, 'stone', grow(.1), H, H + .22, { c: 0xcdb58c });
    // broad battlements on the corners
    const top = grow(-.02); for (let i = 0; i < 5; i++) { const a = top[i], b = top[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), gap = i === 2; for (const [t0, t1] of gap ? [[0, .38], [.62, 1]] : [[0, 1]]) { const t = (t0 + t1) / 2, nx = Math.sin(ry), nz = Math.cos(ry); K.put('clay', K.box(L * (t1 - t0) + .02, 1.75, .55), { x: a[0] + (b[0] - a[0]) * t - nx * .27, z: a[1] + (b[1] - a[1]) * t - nz * .27, y: H + .2, ry }); } if (gap) K.put('clay', K.box(L, .6, .55), { x: (a[0] + b[0]) / 2, z: a[1] - .27, y: H + .2, ry }); }
    K.put('clay', K.box(.55, 1.6, NZ - BZ - 1), { x: s * (E - .28), y: H - .3, z: (NZ + BZ) / 2 - .5 }); if (n) lantern(K, n, s * 4.75, 17.2);
  }
  Y.use('roof', null, { color: 0xb79a7e }, 0, 'vec3(1.,.7,.42)*.05'); Y.use('front', front); Y.use('inner', inner); Y.use('clay', clay); Y.use('stone', stone); Y.use('paving', null, { color: 0xa39a8c }, 0, 'vec3(1.,.75,.5)*.5'); lamps(Y); return Y.end();
}

// Bab Soufara, the Ambassadors' gate of the palace: two carriage arches, three small ones, a frieze of shells
export function buildSoufara(THREE_, { near = true, site } = {}) {
  const Y = yard(near, site), { K, side, S } = Y, { stone } = common(), n = near, W = 9.25, D = 2.7, H = 11.3, BUFF = [186, 150, 112], big = 3.85;
  const way = c => bow(c, 4.3, 0, 4, .5, { turn: .55, jamb: 4 }), small = c => bow(c, 1.42, 0, 2.1, .52, { turn: .55, jamb: 1.3 });
  // the side towards the palace has the medallion; the side towards the city has the name lower down instead
  const [face, face2] = [0, 1].map(city => paint(W * 2, H, n ? 84 : 28, g => {
    courses(g, -W, 0, W, H, .27, .62, BUFF, 6, .12); const dark = 'rgba(52,30,18,.8)';
    for (const c of [-big, big]) { groove(g, .05, () => poly(g, rect(c - 2.75, 2.7, c + 2.75, 7.07))); groove(g, .04, () => poly(g, rect(c - 2.6, 2.75, c + 2.6, 6.92))); for (let i = 0; i <= 44; i++) { const a = -.5 + (Math.PI + 1) * i / 44, r = 2.52, x = c + Math.cos(a) * r, y = 4 + Math.sin(a) * r; groove(g, .05, () => { g.beginPath(); g.arc(x, y, .11, 0, 4.6); }); } for (const r of [2.36, 2.7]) groove(g, .035, () => { g.beginPath(); g.arc(c, 4, r, -.55, Math.PI + .55); }); for (const s of [-1, 1]) shell(g, c + s * 2.12, 6.45, .2); for (let i = 0; i <= 30; i++) { const a = -.4 + (Math.PI + .8) * i / 30; groove(g, .02, () => { g.beginPath(); g.moveTo(c + Math.cos(a) * 2.16, 4 + Math.sin(a) * 2.16); g.lineTo(c + Math.cos(a) * 2.35, 4 + Math.sin(a) * 2.35); }); } }
    for (const c of [-7.75, 0, 7.75]) { groove(g, .04, () => poly(g, rect(c - .9, 3.1, c + .9, 5.78))); groove(g, .07, () => { g.beginPath(); for (let i = 0; i <= 40; i++) { const a = Math.PI * i / 40, r = .72 + .07 * Math.abs(Math.sin(a * 7)); g.lineTo(c + Math.cos(a) * r, 4.65 + Math.sin(a) * r * 1.12); } }); for (const s of [-1, 1]) { g.fillStyle = 'rgba(70,44,28,.5)'; g.fillRect(c + s * .68 - .09, 3.3, .2, .95); g.fillStyle = tone(BUFF, 1.1); g.fillRect(c + s * .68 - .06, 3.3, .11, .95); } }
    g.fillStyle = dark; poly(g, bow(0, .46, 3.4, 4.1, .6, { n: 3 })); g.fill();
    g.fillStyle = 'rgba(80,50,32,.22)'; g.fillRect(-W, 9.2, W * 2, 1.35); for (let i = 0; i < 22; i++) { const x = -W + .43 + i * (W * 2 - .86) / 21; shell(g, x, 10, .2); g.fillStyle = tone(BUFF, 1.12); g.fillRect(x - .04, 9.25, .08, .5); if (i < 21) groove(g, .05, () => { g.beginPath(); const w = (W * 2 - .86) / 21; g.moveTo(x + .06, 9.8); for (let k = 0; k <= 8; k++) { const a = Math.PI * (1 - k / 8); g.lineTo(x + w / 2 + Math.cos(a) * w * .42, 10.1 + Math.sin(a) * .38); } g.lineTo(x + w - .06, 9.8); }); }
    for (const y of [9.18, 10.62]) groove(g, .06, () => { g.beginPath(); g.moveTo(-W, y); g.lineTo(W, y); }); g.save(); if (city) g.translate(0, -1.55); g.fillStyle = 'rgba(70,46,30,.5)'; g.fillRect(-.66, 8.12, 1.34, .78); g.fillStyle = '#efe8d8'; g.fillRect(-.64, 8.16, 1.28, .74); g.strokeStyle = '#b7ab92'; g.lineWidth = .02; g.strokeRect(-.59, 8.21, 1.18, .64); g.save(); g.translate(0, 8.53); g.scale(.01, -.01); g.fillStyle = '#41584c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.font = '700 42px "Noto Kufi Arabic", "Noto Sans Arabic", "Geeza Pro", "Segoe UI", Tahoma, sans-serif'; g.fillText('باب السفراء', 0, 2, 106); g.restore(); g.restore();
    if (!city) { g.save(); g.translate(0, 6.95); g.scale(1.17, 1.17); g.fillStyle = '#dfe6d2'; g.beginPath(); for (let i = 0; i <= 96; i++) { const a = i / 96 * TAU, r = .8 + .05 * Math.abs(Math.sin(a * 10)); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.strokeStyle = '#3d8f78'; g.lineWidth = .07; g.beginPath(); g.arc(0, 0, .74, 0, TAU); g.stroke(); g.fillStyle = '#c98d78'; g.beginPath(); g.arc(0, 0, .62, 0, TAU); g.fill(); for (let i = 0; i < 20; i++) { const a = i * TAU / 20; g.fillStyle = i % 2 ? '#3d8f78' : '#efe6d2'; g.beginPath(); g.arc(Math.cos(a) * .68, Math.sin(a) * .68, .05, 0, TAU); g.fill(); } for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt(i / 46) * .56; g.fillStyle = ['#efd9c6', '#8fb59c', '#a8594b'][i % 3]; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, .034, 0, TAU); g.fill(); } g.strokeStyle = '#1f6a50'; g.lineWidth = .085; g.beginPath(); for (let i = 0; i <= 5; i++) { const a = Math.PI / 2 + i * TAU * 2 / 5; g.lineTo(Math.cos(a) * .6, Math.sin(a) * .6); } g.stroke(); g.restore(); } stain(g, -W, 0, W, H, 50);
  }));
  const holes = [way(-big), way(big), small(-7.75), small(0), small(7.75)];
  for (const r of [0, 1]) { const A = side(r * Math.PI, D); K.put(r ? 'face2' : 'face', K.plate(rect(-W, -.8, W, H), holes, .6, 6), A(0)); for (const c of [-big, big]) { if (n) K.put('face', K.plate(band(bow(c, 5, 2.75, 4, .5, { n: 17, turn: .5, lobe: .7 }), bow(c, 4.55, 2.75, 4, .5, { turn: .5 })), [], .12), A(-.08)); } K.put('stone', K.box(W * 2 + .3, .2, .4), { ...A(0, H - .1), c: 0xd9b894 }); }
  // piers and vault between the two fronts; the small side arches lead through, the middle one is a niche
  for (const s of [-1, 1]) K.put('stone', K.box(1.42, 3.1, D * 2 - 1.2), { x: s * 7.75, y: 3, c: 0xa89078 }); for (const [x0, x1] of [[-W, -8.45], [-7.05, -big - 2.05], [-big + 2.05, big - 2.05], [big + 2.05, 7.05], [8.45, W]]) K.put('stone', K.box(x1 - x0, 6.6, D * 2 - 2.2), { x: (x0 + x1) / 2, y: -.6 }); for (const c of [-big, big]) K.put('stone', K.box(4.3, .5, D * 2 - 1.2), { x: c, y: 6.05, c: 0x8d7a68 }); K.put('stone', K.box(W * 2, H - 6.6, D * 2 - 1.2), { y: 6.5 }); for (const s of [-1, 1]) { const A = side(s > 0 ? 0 : Math.PI, D); if (s > 0) K.put('dark', K.box(1.5, 3, .1), A(.62)); else K.put('stone', K.box(1.6, 3, .3), { ...A(.35), c: 0xe6cdb0 }); if (n) { if (s > 0) K.put('leaf', K.plate(bow(0, .96, 0, 1.75, .6, { n: 5 }), [], .08), A(.5)); K.put('leaf', K.plate(bow(0, .46, 3.4, 4.1, .6, { n: 3 }), [], .05), A(-.01)); K.put('dark', K.box(.03, .9, .03), { ...A(-.03), y: 3.42 }); } }
  for (const s of [-1, 1]) K.put('stone', K.plate(rect(-D + .5, -.8, D - .5, H), [], .5), { x: s * W, ry: s * Math.PI / 2 });
  for (const c of [-big, big]) for (const s of [-1, 1]) K.put('dark', K.box(.12, 5.6, 1.9), { x: c + s * 1.94, z: -.2 });
  for (const sz of [-1, 1]) for (const sx of [-1, 1]) { const at = { x: sx * (W + .1), z: sz * (D + .1) }; colonnette(K, n, 'stone', { ...at, y: 0, c: 0xe2c4a2 }, 7, 9.7); [[.72, 10.5], [.95, 10.85], [1.2, 11.2]].forEach(([w, y]) => K.put('stone', K.box(w, .36, w), { ...at, y, c: 0xdcbc98 })); [[1, 11.56], [.72, 11.9], [.42, 12.2]].forEach(([w, y]) => K.put('stone', K.box(w, .32, w), { ...at, y, c: 0xdcbc98 })); }
  for (const z of [-D + .2, D - .2]) Y.top('stone', -W + .5, z, W - .5, z, H + .1, { w: .5, gap: .67, h: .56, step: 1, c: 0xd9ba98 }); for (const x of [-W + .2, W - .2]) Y.top('stone', x, -D + .5, x, D - .5, H + .1, { w: .5, gap: .67, h: .56, step: 1, c: 0xd9ba98 });
  K.put('pole', K.box(.09, 4.2, .09), { y: H }); if (n) flags(THREE, S, [[0, H + 4.2, 0, 2.1, H + 1, .064]]);
  Y.use('face', face); Y.use('face2', face2); Y.use('stone', stone); Y.use('dark', null, { color: 0x241a14 }, 0, 'vec3(1.,.7,.4)*.3'); if (n) Y.use('leaf', doorMap(2, 6, [92, 54, 34], 24, 90), {}, 0, 'vec3(1.,.7,.4)*.6'); Y.use('pole', null, { color: 0x8a5a42 }, 0); return Y.end();
}

// Two plain towers and an arch set back between them: Bab Laalou, Bab Zaer and Bab El Bouiba differ only in size, material and arch. z = 0 is the arch's plane.
const twin = o => (THREE_, { near = true, site } = {}) => {
  const Y = yard(near, site), { K, side } = Y, { clay, stone } = common(), n = near, { N, wide, out, deep, H, T, door: D, big: G, brick, c = 0xffffff, base = STONE, tint = 0xffffff } = o, F = side(0, 0), hole = bow(0, D.w, 0, D.y, D.k, { turn: D.turn, jamb: D.jamb }), mat = brick ? 'stone' : 'clay';
  if (G) {
    const ring = bow(0, G.w, 0, G.y, G.k), rise = G.w * Math.sqrt(G.k - .25), face = paint(N * 2, H, n ? 76 : 26, g => {
      courses(g, -N, 0, N, H, .32, .78, base, 7, .1); const m = 25, r = G.w / 2; for (let i = 0; i < m; i++) { const a = Math.PI * i / (m - 1), d = [Math.cos(a), Math.sin(a) * rise / r], l = i % 2 ? .85 : 1.05; g.fillStyle = tone(base, .9 + hash(i, 3) * .22); poly(g, [[-.12, r], [.12, r], [.16, r + l], [-.16, r + l]].map(([t, q]) => [Math.cos(a) * q - Math.sin(a) * t, G.y + (Math.sin(a) * q + Math.cos(a) * t) * rise / r])); g.fill(); groove(g, .03, () => { g.beginPath(); g.moveTo(d[0] * r, G.y + d[1] * r); g.lineTo(d[0] * (r + l), G.y + d[1] * (r + l)); }); }
      const q = D.w / 2 + .75, t = D.y + D.w * Math.sqrt(D.k - .25); groove(g, .045, () => poly(g, bow(0, D.w + 1.1, D.y + .4, D.y + .5, D.k + .02))); groove(g, .045, () => { g.beginPath(); g.moveTo(-q, D.y + .5); g.lineTo(-q, t + .85); g.lineTo(q, t + .85); g.lineTo(q, D.y + .5); }); for (let i = 0; i <= 30; i++) { const a = -.3 + (Math.PI + .6) * i / 30; groove(g, .018, () => { g.beginPath(); g.moveTo(Math.cos(a) * D.w * .5, D.y + Math.sin(a) * D.w * .56); g.lineTo(Math.cos(a) * (D.w * .5 + .5), D.y + Math.sin(a) * (D.w * .56 + .6)); }); } stain(g, -N, 0, N, H, 60);
    }); K.put('face', K.plate(rect(-N, -.6, N, H), [ring], .4, 6), F(0)); K.put('face', K.plate(rect(-G.w / 2 - .1, -.6, G.w / 2 + .1, G.y + rise + .1), [hole], .5, 6), F(.4)); Y.use('face', face); K.put('door', K.plate(rect(-D.w / 2 - .1, 0, D.w / 2 + .1, D.y + D.w * .7), [], .1), F(.78)); Y.use('door', doorMap(5, 7.2, [36, 34, 36], 11, n ? 80 : 20), {}, 0, 'vec3(1.,.7,.4)*.6'); K.put(mat, K.box(N * 2, H - .1, deep - 1), { y: -.1, z: -deep / 2 - .5, c }); K.put('stone', K.box(N * 2, .28, .8), { y: H, z: -.35, c: 0xc9b8a4 });
    if (!brick) K.put('clay', K.plate(rect(-N, H + .2, N, H + 1.5), n ? [-.7, -.35, 0, .35, .7].map(t => rect(t * N - .08, H + .5, t * N + .08, H + .95)) : [], .5), F(.05));
  } else { K.put('clay', K.plate(rect(-N, -.6, N, H), [hole, ...(n ? [-.8, -.4, 0, .4, .8].map(t => rect(t * N - .05, H - .7, t * N + .05, H - .52)) : [])], deep, 6), { ...F(0), c }); }
  for (const s of [-1, 1]) {
    const w = wide[s < 0 ? 0 : 1], P = [[N, -deep], [N, out], [N + w, out], [N + w, -deep]], O = (s > 0 ? P : P.map(p => [-p[0], p[1]]).reverse()), x = s * (N + w / 2); prism(K, mat, O, -1, T, { c, quoin: brick || !n ? 0 : .5, tone: 0xe2cda6, skip: [3] });
    if (G) { K.put('stone', K.box(w + .24, .26, out + deep + .2), { x, y: T, z: (out - deep) / 2, c: 0xb9aa98 }); const wy = T - 2.4; K.put('hole', K.plate(bow(0, .62, wy, wy + .85, .5), [], .05), { x, z: out + .03 }); if (n) { K.put('stone', K.plate(band(bow(0, 1.15, wy, wy + .85, .5), bow(0, .62, wy, wy + .85, .5)), [], .06), { x, z: out + .05, c: 0xe8d2b4 }); for (const d of [-1.25, 1.25]) K.put('hole', K.box(.12, .42, .05), { x: x + d, y: wy + .6, z: out + .01 }); } }
  }
  Y.use('stone', stone); Y.use('clay', clay, { color: tint }); Y.use('hole', null, { color: 0x1d140e }, 0, null); return Y.end();
};
// Bab Chellah in the Andalusian wall: a single block with a carved frame round a scalloped arch
export function buildMedinaChellah(THREE_, { near = true, site } = {}) {
  const Y = yard(near, site), { K, side } = Y, { clay, stone } = common(), n = near, W = 3.9, D = 2.9, H = 6.6, SAND = [188, 146, 96], way = bow(0, 3.15, 0, 2.55, .61, { turn: .15 });
  const face = paint(W * 2, 8, n ? 110 : 34, g => {
    g.fillStyle = '#c9926b'; g.fillRect(-W, 0, W * 2, 8); for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? 'rgba(120,62,36,.07)' : 'rgba(255,224,190,.09)'; g.fillRect(-W + hash(i, 1) * W * 2, hash(i, 2) * 8, .2 + hash(i, 3) * 1.1, .1 + hash(i, 4) * .4); }
    courses(g, -W, 0, W, 2.15, .27, .5, SAND, 4, .15); for (const s of [-1, 1]) courses(g, s > 0 ? W - .6 : -W, 0, s > 0 ? W : -W + .6, 6.6, .27, .45, SAND, 9 + s, .15);
    g.fillStyle = tone(SAND, .82); g.beginPath(); for (const p of [rect(-2.95, 2.15, 2.95, 6.1), rect(-2.42, 2.15, 2.42, 5.6)]) p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.fill('evenodd'); net(g, -2.92, 2.2, -2.45, 5.7, .24, .3); net(g, 2.45, 2.2, 2.92, 5.7, .24, .3); net(g, -2.9, 5.62, 2.9, 6.08, .3, .24); for (const p of [rect(-3, 2.15, 3, 6.15), rect(-2.4, 2.15, 2.4, 5.57), rect(-2.25, 2.15, 2.25, 5.42)]) groove(g, .035, () => poly(g, p));
    const at = (a, r) => [Math.cos(a) * r, 2.55 + Math.sin(a) * r * 1.2], m = 21; g.fillStyle = tone(SAND, 1.02); poly(g, [...Array(41)].map((_, i) => at(-.2 + (Math.PI + .4) * i / 40, 2.36))); g.fill(); for (let i = 0; i <= 32; i++) { const a = -.15 + (Math.PI + .3) * i / 32; groove(g, .022, () => { g.beginPath(); g.moveTo(...at(a, 1.5)); g.lineTo(...at(a, 1.98)); }); } for (const r of [2, 2.38]) groove(g, .035, () => { g.beginPath(); for (let i = 0; i <= 40; i++) g.lineTo(...at(-.2 + (Math.PI + .4) * i / 40, r)); }); for (let i = 0; i < m; i++) { const [x, y] = at(-.12 + (Math.PI + .24) * i / (m - 1), 2.17); for (const r of [.17, .09]) groove(g, .035, () => { g.beginPath(); g.arc(x, y, r, 0, TAU); }); }
    for (const r of [.27, .18]) groove(g, .04, () => { g.beginPath(); g.arc(0, 5.3, r, 0, TAU); }); for (const s of [-1, 1]) for (const o of [0, Math.PI / 4]) { g.save(); g.translate(s * 1.75, 4.95); g.rotate(o); g.fillStyle = tone(SAND, .8); g.fillRect(-.19, -.19, .38, .38); groove(g, .03, () => { g.beginPath(); g.rect(-.19, -.19, .38, .38); }); g.restore(); } stain(g, -W, 0, W, 6.6, 40);
  });
  for (const r of [0, 1]) { const A = side(r * Math.PI, D); K.put('face', K.plate(rect(-W, -.6, W, H), [way], .5, 6), A(0)); if (n) K.put('face', K.plate(band(bow(0, 4.72, 2.15, 2.6, .61, { n: 12, turn: .1, lobe: .7 }), bow(0, 3.2, 2.15, 2.55, .61, { turn: .1 })), [], .09), A(-.09)); K.put('stone', K.box(W * 2 + .3, .2, .3), { ...A(-.05, H), c: 0xd8bc92 }); for (const [x0, x1] of [[-W, 1.9], [2.45, W]]) K.put('clay', K.box(x1 - x0, 1.25, .5), { ...A(.28, H + .18, (x0 + x1) / 2), c: 0xffffff }); }
  for (const s of [-1, 1]) { K.put('clay', K.box(W - 1.62, H, D * 2 - .8), { x: s * (W + 1.62) / 2, y: -.05, c: 0xffffff }); K.put('clay', K.box(.5, 1.25, D * 2 - .6), { x: s * (W - .25), y: H + .18, c: 0xffffff }); } K.put('clay', K.box(3.4, H - 4.6, D * 2 - .8), { y: 4.55, c: 0xa07c66 });
  K.put('clay', K.box(3.6, H + 1.3, D * 2 - .2), { x: W + 1.7, y: -.6 });   // the block goes on to one side
  Y.use('face', face); Y.use('clay', clay, { color: MATCH }); Y.use('stone', stone); return Y.end();
}
// the render of the Andalusian wall, so that its small gates do not stand out
const MATCH = new THREE.Color(1.12, 1.29, 1.22);
const LAALOU = { N: 4.35, wide: [6.4, 5.7], out: 3.2, deep: 7, H: 11.8, T: 12.4, brick: 1, c: 0xf6dccb, door: { w: 4.5, y: 3.95, k: .63, turn: .6, jamb: 4.4 }, big: { w: 6.2, y: 7.3, k: .5 } }, ZAER = { N: 3.9, wide: [5.9, 5.9], out: 2.4, deep: 7, H: 9.3, T: 11, base: [178, 134, 92], door: { w: 3.9, y: 3.4, k: .58, turn: .3, jamb: 3.8 }, big: { w: 5.4, y: 5.1, k: .5 } }, BOUIBA = { N: 2.65, wide: [4.1, 4.1], out: 1.3, deep: 2.2, H: 5.1, T: 5.7, tint: MATCH, door: { w: 2.45, y: 1.75, k: .52, turn: 0, jamb: 2.45 } };

// gates of this module: where they stand (metres), which way they look (angle of the model's x axis from east), and how far around them the wall is left out
export const GATES = {
  babrouah: { build: buildRouah, at: [-698.3, -1022.5], turn: -1.312, z: 36.9, h: 13.5, ball: [24, 6], reach: 620, sink: 1, cut: [15, -14.4, 18] },
  babelhad: { build: buildHad, at: [-956.6, -6.4], turn: -1.321, z: 16.4, h: 13, ball: [24, 6], reach: 620, sink: 0, cut: [12.6, -12, 18] },
  bablaalou: { build: twin(LAALOU), at: [-1101.9, 522.5], turn: -1.315, z: 25.8, h: 13, ball: [16, 6], reach: 520, sink: 0, cut: [10.9, -7, 6] },
  babzaer: { build: twin(ZAER), at: [298, -1765.9], turn: .794, z: 60.5, h: 12, ball: [14, 6], reach: 520, sink: 0, cut: [9.75, -9, 5] },
  babbouiba: { build: twin(BOUIBA), at: [-657.2, 83.05], turn: .406, z: 19, h: 6.5, ball: [9, 3], reach: 380, sink: 0, cut: [6.6, -4, 4] },
  babchellahmedina: { build: buildMedinaChellah, at: [-284.55, 241.25], turn: .406, z: 17.5, h: 9, ball: [8, 4], reach: 380, sink: 0, cut: [3.8, -5, 5] },
  babsoufara: { build: buildSoufara, at: [-481.8, -970.2], turn: .26, z: 37.7, h: 13, ball: [16, 6], reach: 520, sink: 0, cut: [9.2, -4, 4] },
};

// Plain boxes of the building data that stand in a gate, block a street arch, or straddle the wall (old towers mapped as houses): fold them away.
function clearer(walls) {
  const cells = new Map(), key = (x, y) => Math.floor(x / 16) + ',' + Math.floor(y / 16); for (const l of walls.w) for (let i = 0; i + 1 < l.length; i++) { const [a, b] = [l[i], l[i + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8) || 1, S = new Set(); for (let k = 0; k <= n; k++) for (const dx of [-8, 8]) for (const dy of [-8, 8]) S.add(key(a[0] + (b[0] - a[0]) * k / n + dx, a[1] + (b[1] - a[1]) * k / n + dy)); for (const k of S) (cells.get(k) || cells.set(k, []).get(k)).push([a, b]); }
  const holds = (P, x, y) => { let r = false; P.forEach((a, i) => { const b = P[(i || P.length) - 1]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) r = !r; }); return r; };
  const doors = Object.values(GATES), bad = (x, y, r, points) => {   // the corners are asked for only where a house stands near a gate, an opening or a wall
    if (!doors.some(G => Math.hypot(G.at[0] - x, G.at[1] - y) < r + 30) && !OPEN.some(o => Math.hypot(o[0] - x, o[1] - y) < r + 4) && !(r < 9 && cells.has(key(x, y)))) return null; const P = points();
    return stands(P, x, y, r) ? P : null; };
  const stands = (P, x, y, r) => {
    if (doors.some(G => Math.hypot(G.at[0] - x, G.at[1] - y) < r + 30 && (P.some(p => inGate(...p)) || holds(P, ...G.at))) || OPEN.some(o => Math.hypot(o[0] - x, o[1] - y) < r + 4 && (holds(P, o[0], o[1]) || P.some(p => Math.hypot(p[0] - o[0], p[1] - o[1]) < o[2] / 2)))) return true;
    return r < 9 && (cells.get(key(x, y)) || []).some(([a, b]) => { if (beside(x, y, a, b) > 5) return false; const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = P.map(p => ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / L); return Math.min(...d) < -.3 && Math.max(...d) > .3; }); };
  return t => {
    if (!t.pick || !t.g) return; const { B, V, Rr, offs } = t.pick, [X, Y] = t.org, li = t.wall.geometry.attributes.lift, ix = t.roof.geometry.index, sx = t.sr.geometry.index; let q = 0, hit = [];
    for (let b = 0; b < t.n; b++) { const m = Rr[q], o = offs[b] * 2; q += B[b * 5]; if (B[b * 5 + 3] < 0) continue; let x = 0, y = 0, r = 0; for (let i = 0; i < m; i++) { x += V[o + i * 2]; y += V[o + i * 2 + 1]; } x /= m; y /= m; for (let i = 0; i < m; i++) { const u = V[o + i * 2] - x, v = V[o + i * 2 + 1] - y; r = Math.max(r, u * u + v * v); }
      const P = bad(x / 10 + X, y / 10 + Y, Math.sqrt(r) / 10, () => Array.from({ length: m }, (_, i) => [V[o + i * 2] / 10 + X, V[o + i * 2 + 1] / 10 + Y])); if (!P) continue; li.array.fill(0, t.cw[b] * 2, t.cw[b + 1] * 2); for (const k of [ix, sx]) k.array.fill(0, t.cr[b], t.cr[b + 1]); B[b * 5 + 3] = -1e4; hit.push(P); }
    if (!hit.length) return; const [bw, br] = t.box.children, lb = bw.geometry.attributes.lift, p = br.geometry.attributes.spot; const inside = among(hit, holds, .6); for (let i = 0; i < p.count; i++) if (inside(p.getX(i) / 10 + X, p.getY(i) / 10 + Y)) { lb.array.fill(0, i * 2, i * 2 + 2); p.array.fill(0, i * 4, i * 4 + 4); }
    for (const a of [li, ix, sx, lb, p]) a.needsUpdate = true;
  };
}

export function* takeOver(city, walls, closeUp) {
  const w = yield* cityWalls(city, walls); yield; const C = city.city, clear = clearer(walls), seen = new WeakSet(); city.scene.remove(city.old[0]); city.closeups.push(w);
  city.closeups.push({ update: () => { freshTiles(city, seen, clear); } });
  for (const [id, G] of Object.entries(GATES)) { yield; const l = city.marks.find(m => m.id === id) || { id }; if (l.body) { city.scene.remove(l.body, l.shadow); city.marks.splice(city.marks.indexOf(l), 1); } [l.x, l.y] = G.at; l.gz = l.z = G.z; l.h = G.h; city.closeups.push(closeUp(city, l, G)); }
  return w;
}
