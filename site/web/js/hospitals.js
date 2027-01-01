// Rabat's hospitals in detail, outside only. Fetched when someone comes near one of them; the plain versions are in hospitals-far.js.
// The new Ibn Sina university hospital (architects AIA Life Designers and AW Mountassir): a tower of 33 floors whose white fins bend out of its front, run over the entrance hall and climb the heart centre.
// Outlines and courtyards: OpenStreetMap. Shape of the fins, the planted cleft, the band and the walls: the architects' published views and photographs of 2025 and 2026 (looked at, not copied).
// Assumed: heights apart from the tower's (151 m in OpenStreetMap), the sides of the tower that face the racecourse, everything on the roofs, the link behind the tower, planting and lamps on the forecourt.
import { kit, stage, canvas } from './hassan.js';
import { sheet, palms, mix, clamp } from './shapes.js';
import { TOWER, HEART, DECK, RIM, LAWN, flow, volumes } from './hospitals-far.js';

const WHITE = 0xf4f2ec, PI = Math.PI, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + 2.7) * 43758.5453; return s - Math.floor(s); }, row = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i));
// some windows are lit at night: w and h are the size of one window's bay
const lit = (w, h, share, k = .8) => `step(${(1 - share).toFixed(2)},fract(sin(dot(floor(vec2(vLoc.x*.707+vLoc.z*.707,vLoc.y)/vec2(${w.toFixed(2)},${h.toFixed(2)})+.01),vec2(12.99,78.23)))*43758.5))*vec3(1.,.74,.42)*${k.toFixed(1)}*step(diffuseColor.r,.14)/max(diffuseColor.rgb,vec3(.02))+vec3(1.,.92,.78)*.16`;
// a smooth line through points, n steps per piece
const smooth = (P, n) => { const out = []; for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k < n; k++) { const t = k / n, p = j => P[clamp(i + j, 0, P.length - 1)]; out.push([0, 1].map(a => .5 * (2 * p(0)[a] + (p(1)[a] - p(-1)[a]) * t + (2 * p(-1)[a] - 5 * p(0)[a] + 4 * p(1)[a] - p(2)[a]) * t * t + (3 * p(0)[a] - p(-1)[a] - 3 * p(1)[a] + p(2)[a]) * t ** 3))); } out.push(P.at(-1)); return out; };

// a flat roof or floor with holes; outlines are [x, v]
const flat = (THREE, K, bin, P, holes, y, c) => { const s = new THREE.Shape(P.map(p => new THREE.Vector2(...p))); s.holes = holes.map(h => new THREE.Path(h.map(p => new THREE.Vector2(...p)))); K.put(bin, new THREE.ShapeGeometry(s).rotateX(-PI / 2), { y, c }); };
const rect = (x0, x1, v0, v1) => [[x0, v0], [x1, v0], [x1, v1], [x0, v1]];
// a block: walls round the outline and round its courtyards, a roof with a low edge
function block(THREE, K, V, bin, P, holes, h, { y0 = 0, roof = 0xb9bab6, edge = .9, ec = WHITE } = {}) {
  const ring = (R, inside) => R.forEach((a, i) => { const b = R[(i + 1) % R.length]; V.wall(bin, a, b, y0, h); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uv = (b[1] - a[1]) / L; K.put('pale', K.box(L + .5, edge, .5), { x: (a[0] + b[0]) / 2, y: h, z: -(a[1] + b[1]) / 2, ry: Math.atan2(uv, ux), c: ec }); });
  ring(P); holes.forEach(R => { ring(R); flat(THREE, K, 'ground', R, [], y0 + .3, 0x6f8a52); }); flat(THREE, K, 'roof', P, holes, h + .05, roof);
}

export function buildIbnSina(THREE, { near = true, site = null, lite = false } = {}) {
  const K = kit(THREE), S = stage(THREE, site), V = volumes(THREE, K), { box, wall } = V, two = THREE.DoubleSide, [x0, x1, v0, v1] = TOWER, F0 = 4.05;
  const top = x => mix(150, 133, (x - x0) / (x1 - x0)) - 2.2;   // the roof falls towards the front

  // --- the tower: walls of white panels and blue windows, and a cleft with planted terraces beside the front corner
  const c0 = 8.5, c1 = 20, deep = -11.5;
  wall('tower', [x1 - .6, v0 + .6], [x1 - .6, v1 - .6], DECK, 130); wall('tower', [x0 + .6, v1 - .6], [x0 + .6, v0 + .6], 0, top(x0)); wall('tower', [x1, v1 - .6], [x0, v1 - .6], 0, top(x1), top(x0));
  wall('tower', [x0, v0 + .6], [c0, v0 + .6], 0, top(x0), top(c0)); wall('tower', [c1, v0 + .6], [x1, v0 + .6], 0, top(c1), top(x1)); wall('cleft', [c0, v0], [c0, deep], 0, top(c0)); wall('cleft', [c0, deep], [c1, deep], 0, top(c0), top(c1)); wall('cleft', [c1, deep], [c1, v0], 0, top(c1));
  K.put('skyglass', sheet(THREE, [[[x0, top(x0), -v0, 0, 0], [x0, top(x0), -v1, 59, 0]], [[x1, top(x1), -v0, 0, 41], [x1, top(x1), -v1, 59, 41]]]));
  for (let f = 0; f < 31; f++) { const y = DECK + f * F0, big = f % 3 === 0; if (y > top(c0) - 2) break; box('pale', c0, c1, big ? v0 + 1 : deep - 3, deep + .2, y - .3, y, WHITE); if (big) { box('pane', c0, c1, v0 + 1, v0 + 1.06, y, y + 1.1, 0xa9c4cc); for (let k = 0; k < (near && !lite ? 5 : 3); k++) { const r = 1 + hash(f, k) * 1.1; K.put('leaf', new THREE.IcosahedronGeometry(r, near ? 1 : 0).scale(1, .8 + hash(k, f) * .5, 1), { x: c0 + 1.4 + k * (c1 - c0 - 2.8) / (near && !lite ? 4 : 2), y: y + r * .7, z: -(v0 + 2.6 + hash(f, k + 9) * 3.5), ry: hash(k, f) * 6, c: [0x4f7a38, 0x648c44, 0x3f6a34][(f + k) % 3] }); } } }
  // straight fins on the other faces, standing above the roof
  const fin = (x, v, y0, y1, along) => box('fin', x - (along ? .22 : .8), x + (along ? .22 : .8), v - (along ? .8 : .22), v + (along ? .8 : .22), y0, y1, WHITE);
  for (let i = 0; i <= 14; i++) fin(x0, mix(v0, v1, i / 14), 0, 150, false); for (let i = 1; i <= 9; i++) fin(mix(x0, x1, i / 9), v1, 0, top(mix(x0, x1, i / 9)) + 2.2, true); for (let i = 0; i <= 6; i++) fin(mix(x0, c0, i / 6), v0, 0, top(mix(x0, c0, i / 6)) + 2.2, true); for (const x of [c1, x1]) fin(x, v0, 0, top(x) + 2.2, true);

  // --- the fins of the front: down the tower, out over the hall, up the heart centre. Between them lies the glass of the hall's roof
  const N = 15, steps = near ? 34 : 18, at = (u, t) => flow(u, t), T = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2;
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1), P = [[x1, 133 + .2, v1 - 59.2 * u], ...row(steps, t => at(u, T(t)))], A = [], B = [], D = [], E = [];
    P.forEach((p, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), side = new THREE.Vector3(d.x, 0, d.z); k < 2 ? side.set(0, 0, 1) : side.normalize().set(-side.z, 0, side.x); const n = new THREE.Vector3().crossVectors(side, d); if (n.x + n.y < 0) n.negate(); const q = (s, h) => [p[0] + side.x * s + n.x * h, p[1] + side.y * s + n.y * h, -(p[2] + side.z * s + n.z * h)]; A.push(q(-.26, -.3)); B.push(q(-.26, 1.1)); D.push(q(.26, 1.1)); E.push(q(.26, -.3)); });
    for (const [a, b] of [[A, B], [B, D], [D, E]]) K.put('fin', sheet(THREE, [a, b]), { c: WHITE });
  }
  const M = near ? 30 : 16; K.put('skyglass', sheet(THREE, row(N - 1, u => row(M, t => { const [x, y, v] = at(u, T(t)); return [x, y - .25, -v, 59.2 * u, t * 100]; }))));
  for (const u of [0, 1]) K.put('tall', sheet(THREE, [0, 1].map(j => row(M, t => { const p = at(u, T(t)), y = j ? p[1] - .2 : u ? flow(1, T(t), 0)[1] - 1 : 0; return [p[0], y, -p[2], t * 100 / 2, y]; }))));

  // --- the white band around the hall: it touches the ground in one place and opens in two long arches
  const Q = smooth(RIM, near ? 8 : 4), d = [0]; for (let i = 1; i < Q.length; i++) d.push(d[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const L = d.at(-1), arc = (w, c, hw, h) => Math.abs(w - c) >= hw ? 0 : h * Math.sqrt(1 - ((w - c) / hw) ** 2);
  const crest = i => DECK + .8 + 24 * (() => { const q = (L - d[i]) / 26; return q >= 1 ? 0 : 1 - Math.sqrt(1 - (1 - q) ** 2); })(), foot = i => Math.max(arc(d[i] / L, .2, .2, 9.5), arc(d[i] / L, .69, .27, 14.2));
  const lean = (i, y) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = (y - DECK) * .09; return [Q[i][0] + (b[1] - a[1]) / l * k, Q[i][1] - (b[0] - a[0]) / l * k]; };   // the band leans out a little
  K.put('band', sheet(THREE, [0, .25, .5, .75, 1].map(h => Q.map((q, i) => { const y = mix(foot(i) - .2, crest(i), h), [x, v] = lean(i, y); return [x, y, -v, d[i], y]; }))));
  K.put('pale', sheet(THREE, [0, 1].map(j => Q.map((q, i) => { const [x, v] = lean(i, foot(i)), k = j * 2.2, r = Math.hypot(x - 40, v - 30); return [x - (x - 40) / r * k, foot(i) + j * .5, -(v - (v - 30) / r * k)]; }))), { c: 0xe4e1d9 });   // its lower edge has depth
  const w0 = .36, inner = i => { const w = d[i] / L; if (w < w0) return [mix(x0, x1, clamp(w / w0 * 1.1, 0, 1)), DECK, v0]; return flow(1, (w - w0) / (1 - w0), 0); };
  K.put('terrace', sheet(THREE, [0, 1].map(j => Q.map((q, i) => { const [x, v] = lean(i, crest(i)), p = inner(i); return j ? [p[0], p[1] - .1, -p[2], d[i], 20] : [x, crest(i) - 1, -v, d[i], 0]; }))), { c: 0xe9e6de });
  for (const [s, y0, y1] of [[.955, -.3, 17.5]]) K.put('hall', sheet(THREE, [y0, y1].map(y => Q.map((q, i) => [40 + (q[0] - 40) * s, y, -(30 + (q[1] - 30) * s), d[i], y]))));
  for (let i = 0; i < 16; i++) { const a = 1.2 + i * .1, x = 20 + 30 * Math.cos(a * 2.1), v = v0 - 7 - 12 * hash(i); if (x > -8 && x < 44) K.put('leaf', new THREE.IcosahedronGeometry(1.5 + hash(i, 4), 1), { x, y: DECK + 1.2, z: -v, c: 0x5c8540 }); }

  // --- the heart centre: three walls of paired windows; the blocks with the operating theatres; a low link behind the tower
  { const [a, b, c, e] = HEART; wall('heart', [b, c], [b, e], 0, 44); wall('heart', [b, e], [a, e], 0, 44); wall('heart', [a, e], [a, c], 0, 44); flat(THREE, K, 'roof', rect(a, b, c, e), [], 43, 0xc9c7c0); box('pale', a, a + .6, c, e, 43, 44.2, WHITE); box('pale', b - .6, b, c, e, 43, 44.2, WHITE); box('pale', a, b, e - .6, e, 43, 44.2, WHITE); box('plant', a + 8, b - 8, c + 20, e - 10, 43, 46.5, 0xb3b6b6); }
  block(THREE, K, V, 'care', rect(-53, 39, 60, 135), [rect(9.3, 23, 82.8, 96), rect(9.3, 23, 105.2, 118.4), rect(-20.2, -6.6, 82.2, 95.3), rect(-21.8, -8.2, 104.5, 117.5)], 22, { roof: 0x7f9d5a });
  block(THREE, K, V, 'care', rect(39, 78, 62, 136), [rect(54.8, 68.7, 83.7, 96.3), rect(53.5, 68, 106.6, 123.6)], 17.9, { roof: 0xbcbdb8 }); block(THREE, K, V, 'care', rect(-8, 14, v1, 60), [], 13.8);
  for (const [x, v, w, l, h] of [[30, 76, 12, 20, 3], [-38, 100, 10, 26, 3.2], [-6, 128, 30, 6, 2.6], [46, 100, 8, 24, 2.6]]) box('plant', x - w / 2, x + w / 2, v - l / 2, v + l / 2, x > 40 ? 17.9 : 22, (x > 40 ? 17.9 : 22) + h, 0xaeb2b3);

  // --- forecourt: paving round the band, palms and lamps
  const plaza = (k, j) => Q.map((q, i) => { const r = Math.hypot(q[0] - 40, q[1] - 30); return [q[0] + (q[0] - 40) / r * k, j, -(q[1] + (q[1] - 30) / r * k), d[i], k]; }); K.put('paving', sheet(THREE, [plaza(-8, .06), plaza(13, .06)]), { c: 0xd9d2c4 }); K.put('road', sheet(THREE, [plaza(13, .05), plaza(21, .05)]), { c: 0x6a6d70 }); flat(THREE, K, 'grass', LAWN, [], .02, 0x6f8f48);
  flat(THREE, K, 'road', rect(-60, -53, -24, 142), [], .05, 0x6a6d70); flat(THREE, K, 'road', rect(-60, 172, 137, 142), [], .05, 0x6a6d70); flat(THREE, K, 'road', rect(117, 135, 74, 137), [], .05, 0x6a6d70); flat(THREE, K, 'paving', rect(-53, -14, -24, 60), [], .04, 0xcfc8ba);
  for (const w of [.3, .52, .72]) { const q = Q[Math.round(w * (Q.length - 1))], r = Math.hypot(q[0] - 40, q[1] - 30), ux = (q[0] - 40) / r, uv = (q[1] - 30) / r, p = (k, o) => [q[0] + ux * k - uv * o, q[1] + uv * k + ux * o]; flat(THREE, K, 'paving', [p(20, -2), p(44, -2), p(44, 2), p(20, 2)], [], .06, 0xd9d2c4); }
  const P = []; for (let i = 6; i < Q.length - 3; i += near ? 6 : 12) { const q = Q[i], r = Math.hypot(q[0] - 40, q[1] - 30); P.push([q[0] + (q[0] - 40) / r * 12, 0, -(q[1] + (q[1] - 30) / r * 12), 1]); } palms(THREE, K, S, P);
  if (near) for (let i = 9; i < Q.length - 3; i += 6) { const q = Q[i], r = Math.hypot(q[0] - 40, q[1] - 30), x = q[0] + (q[0] - 40) / r * 9, v = q[1] + (q[1] - 30) / r * 9; box('plant', x - .08, x + .08, v - .08, v + .08, 0, 5, 0x6f7678); S.lamp(new THREE.BoxGeometry(.5, .14, .5).translate(x, 5.05, -v), 0xfff0d6, 1); }

  // --- surfaces. One picture covers several bays and floors, so that windows do not line up like a grid
  const face = (w, h, cols, rows, size, draw) => canvas(THREE, w, h, (g, W, H) => { for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) draw(g, i * W / cols, j * H / rows, W / cols, H / rows, hash(i, j), i, j); }, size), rc = (g, c, ...a) => { g.fillStyle = c; g.fillRect(...a); };
  const tower = face(512, 512, 8, 8, [33.8, F0 * 8], (g, x, y, w, h, r) => { rc(g, '#eceeee', x, y, w, h); rc(g, r > .7 ? '#d3d8dc' : '#dfe3e5', x + w * .06, y, w * .28, h); rc(g, '#3a5f80', x + w * .5, y + h * .16, w * .32, h * .66); rc(g, '#8296a6', x + w * .5, y + h * .82, w * .32, h * .18); rc(g, '#c2c6c8', x, y + h - 2, w, 2); });
  const cleft = face(256, 256, 4, 4, [12, F0 * 4], (g, x, y, w, h) => { rc(g, '#dfe2e2', x, y, w, h); rc(g, '#36566e', x + 4, y + h * .14, w - 8, h * .72); });
  const heart = face(512, 512, 8, 8, [32, 34], (g, x, y, w, h, r, i, j) => { rc(g, '#ebe7de', x, y, w, h); if (r < .86) { const o = (j % 2) * w * .12; rc(g, '#f8f5ee', x + w * .14 + o, y + h * .12, w * .62, h * .72); rc(g, '#35485a', x + w * .2 + o, y + h * .18, w * .2, h * .6); rc(g, '#35485a', x + w * .5 + o, y + h * .18, w * .2, h * .6); } });
  const care = face(1024, 512, 20, 4, [44, 4.5 * 4], (g, x, y, w, h, r, i, j) => { const base = j === 3; rc(g, base ? '#566570' : r < .24 ? '#b4b7c0' : '#f0f0ee', x, y, w + 1, h); if (r > .5) { rc(g, base ? '#3e4b56' : '#5f6d78', x + 2, y, w - 4, h * .28); rc(g, '#31506c', x + 2, y + h * .28, w - 4, h * .58); } rc(g, '#fafaf8', x, y + h - 7, w + 1, 7); });
  const grid = (c, line, size, k = 5) => canvas(THREE, 128, 128, (g, w, h) => { rc(g, c, 0, 0, w, h); g.strokeStyle = line; g.lineWidth = k; g.strokeRect(0, 0, w, h); }, size);
  const ribs = canvas(THREE, 64, 8, (g, w, h) => { rc(g, '#ffffff', 0, 0, w, h); rc(g, '#d9d6cf', 0, 0, 7, h); }, [1.6, 1]);
  const skins = {
    tower: [S.mat({ map: tower, roughness: .55 }, lit(4.2, F0, .42)), 1], cleft: [S.mat({ map: cleft, roughness: .4 }, lit(3, F0, .5)), 1], heart: [S.mat({ map: heart }, lit(4, 4.25, .45)), 1], care: [S.mat({ map: care, roughness: .6, side: two }, lit(2.2, 4.5, .45)), 1],
    fin: [S.mat({ side: two, roughness: .5 }, 'vec3(1.,.94,.82)*(.16+.5*exp(-max(y-18.,0.)/26.))'), 1], band: [S.mat({ map: ribs, side: two, roughness: .6 }, 'vec3(1.,.92,.78)*(.2+.35*exp(-max(y,0.)/12.))'), 1], pale: [S.mat({ side: two }, 'vec3(1.,.92,.78)*.24'), 1], terrace: [S.mat({ side: two }, 'vec3(1.,.9,.7)*.12'), 1],
    hall: [S.mat({ map: grid('#5f7f90', '#dfe5e6', [2.4, 3.5]), side: two, roughness: .2, metalness: .1 }, 'vec3(2.6,1.5,.8)*1.1')], tall: [S.mat({ map: grid('#6f8a9a', '#e3e7e7', [2.4, 4]), side: two, roughness: .25 }, 'vec3(1.,.88,.66)*.7')], skyglass: [S.mat({ map: grid('#8fb0c2', '#dbe3e6', [4.23, 4]), side: two, roughness: .2, metalness: .1 }, 'vec3(1.,.9,.7)*.42')],
    grass: [S.mat({ roughness: 1, side: two, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }, 'vec3(1.,.9,.7)*.07')], road: [S.mat({ side: two, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }, 'vec3(1.,.86,.62)*.22')],
    roof: [S.mat({ side: two }, 'vec3(1.,.9,.7)*.06')], ground: [S.mat({}, 'vec3(1.,.9,.7)*.2')], plant: [S.mat({}, 'vec3(1.,.9,.7)*.1')], leaf: [S.mat({ roughness: 1 }, 'vec3(1.,.9,.6)*.25')], pane: [S.mat({ roughness: .2 }, 'vec3(.3)')], paving: [S.mat({ side: two, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12 }, 'vec3(1.,.86,.62)*.3')],
  };
  for (const k of Object.keys(K.bins)) if (skins[k]) S.add(K.done(k), skins[k][0], k, skins[k][1]);
  S.update({}); return { group: S.g, update: S.update };
}
