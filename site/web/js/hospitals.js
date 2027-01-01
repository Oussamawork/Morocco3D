// Rabat's hospitals in detail, outside only. Fetched when someone comes near one of them; the plain versions are in hospitals-far.js.
// The new Ibn Sina university hospital (architects AIA Life Designers and AW Mountassir): a tower of 33 floors whose white fins bend out of its front, run over the entrance hall and climb the heart centre.
// Outlines and courtyards: OpenStreetMap. Shape of the fins, the planted cleft, the band and the walls: the architects' published views and photographs of 2025 and 2026 (looked at, not copied).
// Assumed: heights apart from the tower's (151 m in OpenStreetMap), the sides of the tower that face the racecourse, everything on the roofs, the link behind the tower, planting and lamps on the forecourt.
// The Mohammed VI international university hospital (Youssef Lahkim Architecte Studio, AIA Life Designers, Pictogramme): blocks with striped walls and slatted sunshades along the avenue, and a tower of two slabs.
// Outlines, courtyards, tower height and the solar roofs: OpenStreetMap. Walls, terraces, plaza and its canopy: the architects' and builder's photographs (looked at, not copied). Assumed: the blocks' heights, the order of the stripes, roof equipment, planting, lamps and the court at the north-east end.
import { kit, stage, canvas } from './hassan.js';
import { sheet, palms, mix, clamp } from './shapes.js';
import { TOWER, HEART, DECK, RIM, LAWN, PLAZA, COURT, LOW, HIGH, SLABS, flow, volumes } from './hospitals-far.js';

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

export function buildHM6(THREE, { near = true, site = null, lite = false } = {}) {
  const K = kit(THREE), S = stage(THREE, site), V = volumes(THREE, K), { box, wall } = V, two = THREE.DoubleSide, CLAY = 0xa9593a, RUST = 0x8a4a33, DARK = 0x2f3a42, P0 = PLAZA;
  const ring = (bin, P, y0, y1, c) => P.forEach((a, i) => wall(bin, a, P[(i + 1) % P.length], y0, y1, y1, c)), tree = (x, v, y, r, i) => { box('plant', x - .12, x + .12, v - .12, v + .12, y, y + r * 1.3, 0x6d5a44); K.put('leaf', new THREE.IcosahedronGeometry(r, near ? 1 : 0).scale(1, .85, 1), { x, y: y + r * 1.9, z: -v, ry: i, c: [0x56793c, 0x64894a, 0x4a6d36][i % 3] }); };
  const slats = (a, b, c, d, y, n, out, col) => { for (let k = 0; k < n; k++) { const o = out(k); box('wood', a - o, b + o, c - o - .09, c - o + .09, y(k), y(k) + .16, col); box('wood', a - o, b + o, d + o - .09, d + o + .09, y(k), y(k) + .16, col); box('wood', a - o - .09, a - o + .09, c - o, d + o, y(k), y(k) + .16, col); box('wood', b + o - .09, b + o + .09, c - o, d + o, y(k), y(k) + .16, col); } };

  // --- the long base: a ground floor of glass, a band of fired clay, a striped wall, a terrace on top
  const walls = (P, top) => { ring('glass', P, -6, 5.4); ring('clay', P, 5.4, 6.6, CLAY); ring('skin', P, 6.6, top); ring('pale', P, top, top + 1, WHITE); };
  const yards = [[18.6, 34.3, 25.8, 39.5], [79.6, 93.5, 23.4, 39], [-171.7, -156.1, 17.1, 35.8], [-233.2, -217.5, 18.7, 37.3], [-109.7, -93.9, 16.4, 35.1], [49.5, 64.6, -33.1, -18.6], [82.8, 97, -29.3, -15]].map(r => rect(...r)), open = yards.map((Y, i) => i > 4 ? 35.5 : 36.5);
  walls(rect(-245.5, -61, 5.1, 58.4), 15.5); walls([[3.1, 3.3], [3.1, 55.1], [50.3, 55.1], [50.3, 18.5], [63.2, 18.5], [63.2, 54.8], [146.5, 54.7], [146.5, 39.8], [140, 39.8], [140, -5], [124, -5], [124, -4], [33.8, -4], [33.8, 3.3]], 15.5); walls(rect(33.8, 124, -50, -4), 23);
  flat(THREE, K, 'grass', rect(-245.5, -61, 5.1, 58.4), yards.slice(2, 5), 15.6, 0x7c9458); flat(THREE, K, 'grass', [[3.1, 3.3], [3.1, 55.1], [50.3, 55.1], [50.3, 18.5], [63.2, 18.5], [63.2, 54.8], [110.8, 54.8], [110.8, -4], [3.1, -4]], yards.slice(0, 2), 15.6, 0x7c9458); flat(THREE, K, 'roof', [[110.8, -5], [110.8, 54.7], [146.5, 54.7], [146.5, 39.8], [140, 39.8], [140, -5]], [], 15.6, 0x8d5b4b); flat(THREE, K, 'grass', rect(33.8, 124, -50, -4), yards.slice(5), 23.1, 0x7c9458);
  yards.forEach((Y, i) => { ring('glass', Y, 6, open[i]); flat(THREE, K, 'grass', Y, [], 6, 0x6f8a52); if (near) tree((Y[0][0] + Y[1][0]) / 2, (Y[0][1] + Y[2][1]) / 2, 6, 2.6, i); });
  ring('glass', rect(-10, 3.1, 3.4, 35.3), -6, 15.5); box('pale', -10, 3.1, 3.4, 35.3, 15.5, 16.2, WHITE);
  for (const s of LOW.slice(0, 1)) for (const [x0, x1] of [[-198, -184], [-136.4, -122]]) for (let i = 0; i < (near ? 10 : 4); i++) tree(mix(x0 + 2, x1 - 2, hash(i, x0)), mix(8, 56, (i + .5) / (near ? 10 : 4)), 15.6, 1 + hash(i) * .9, i);
  for (let i = 0; i < (near ? 22 : 8); i++) { const t = i / (near ? 21 : 7), q = t < .5 ? [mix(34.8, 41, hash(i)), mix(-48, -6, t * 2)] : [mix(36, 122, t * 2 - 1), -47.6]; K.put('leaf', new THREE.IcosahedronGeometry(.7 + hash(i, 3) * .7, 0), { x: q[0], y: 23.6, z: -q[1], c: [0x6f9448, 0x8fa552, 0x55793a][i % 3] }); }

  // --- the blocks above: a dark recessed floor behind slats, striped walls, sunshades of wood on the roof
  HIGH.forEach(([a, b, c, d, l, h], n) => {
    const P = rect(a, b, c, d), mine = yards.filter(Y => Y[0][0] > a && Y[1][0] < b && Y[0][1] > c && Y[2][1] < d); ring('glass', rect(a + 1.6, b - 1.6, c + 1.6, d - 1.6), l, l + 3.5); flat(THREE, K, 'wood', P, mine, l + 3.45, RUST); slats(a, b, c, d, k => l + 2.2 + k * .42, near ? 3 : 1, () => -.3, 0x6b4034);
    ring('skin', P, l + 3.5, h); ring('pale', P, h, h + .5, WHITE); flat(THREE, K, 'roof', P, mine, h + .1, 0x8e5544); ring('wood', rect(a + 1.3, b - 1.3, c + 1.3, d - 1.3), h, h + 2.2, CLAY); mine.forEach(Y => ring('wood', Y, h, h + 1.6, CLAY));
    const y = h + 2.1, o = k => 3.4 - k * .95; slats(a, b, c, d, k => y + .42 - k * .05, near ? 9 : 4, near ? o : k => o(k * 2.2), 0xa4644a); slats(a, b, c, d, () => y + .5, 1, () => 3.8, WHITE);
    const step = near && !lite ? 3.6 : 9; for (let x = a; x <= b; x += step) for (const [v0, v1] of [[c - 3.8, c + 4.6], [d - 4.6, d + 3.8]]) box('wood', x - .1, x + .1, v0, v1, y, y + .4, 0xc77a52); for (let v = c; v <= d; v += step) for (const [x0, x1] of [[a - 3.8, a + 4.6], [b - 4.6, b + 3.8]]) box('wood', x0, x1, v - .1, v + .1, y, y + .4, 0xc77a52);
    for (let i = 0; i < 4; i++) { const x = mix(a + 9, b - 13, hash(n, i)), v = i % 2 ? c + 7 : d - 11; box('plant', x, x + 4 + 3 * hash(i, n), v, v + 4, h, h + 2 + hash(n, i + 4), 0xb9bab8); }
  });

  // --- the tower: two slabs with a deep slot lined in clay between them, planted loggias beside the slot, an open crown
  for (const [a, b, c, d] of SLABS) { const P = rect(a, b, c, d); ring('glass', P, -6, PLAZA); ring('clay', P, PLAZA, PLAZA + .9, CLAY); ring('tower', P, PLAZA + .9, 108.9); ring('crown', P, 108.9, 120); ring('pale', rect(a + .3, b - .3, c + .3, d - .3), 119.4, 120, WHITE); flat(THREE, K, 'roof', P, [], 109.4, 0xb9b8b3); box('plant', a + 5, b - 5, c + 7, d - 7, 109.4, 114, 0xa9abaa); }
  for (const [x, v0, v1] of [[-37.35, 3.4, 35.4], [-41.55, 5, 40.5]]) box('wood', x - .1, x + .1, v0, v1, -6, 119, RUST); box('glassy', -41.7, -37.2, 13.4, 30, -6, 112, DARK);
  for (let f = 0; f < 25; f++) box('wood', -41.7, -37.2, 11.6, 31.6, PLAZA + 4.2 * f, PLAZA + .35 + 4.2 * f, 0x6f3f2e);
  [[-41.8, 40.5, 11, 17], [-37.1, 35.4, 1, 9]].forEach(([x, v, f0, f1], s) => { for (let f = f0; f < f1; f += 2) { const y = PLAZA + .9 + 8.4 * f / 1.6, a = s ? x : x - 3.6, b = s ? x + 3.6 : x; if (y > 104) break; box('wood', a, b, v - 2.5, v + .06, y, y + 7.2, 0x7a402c); box('pale', a, b, v + .05, v + .12, y, y + .3, WHITE); box('pane', a, b, v + .1, v + .15, y + .3, y + 1.3, 0xb4c8cc); for (let k = 0; k < 2; k++) K.put('leaf', new THREE.IcosahedronGeometry(.8, 0), { x: a + 1 + k * 1.5, y: y + 1.5, z: -(v + .1), c: 0x5b823e }); } });

  // --- the plaza: entrance under a slatted sign, a round canopy on clay-coloured posts, a planted sunken court, trees in round beds
  flat(THREE, K, 'paving', rect(-90, 33.8, -61, 5), [], P0 + .05, 0xd8d0c0); flat(THREE, K, 'grass', [[-90, -61], [-20, -61], [-34, -49], [-90, -44]], [], P0 + .08, 0x77994a); for (let i = 0; i < 4; i++) box('pale', -84, -44 + i * 3, -55.4 + i * 3, -54.8 + i * 3, P0, P0 + .5, 0xe2dccf);
  box('sign', 33.5, 33.75, -49, -5, P0 + 3.6, P0 + 7.1, 0x3c3a38); for (let i = 0; i < 9; i++) box('wood', 33.3, 33.5, -49.5, -4.5, P0 + 3.6 + i * .4, P0 + 3.68 + i * .4, 0x5d4a40); box('glassy', 29, 33.8, -31, -22, P0, P0 + 3.2, 0x54727a); box('pale', 27, 33.8, -32, -21, P0 + 3.2, P0 + 3.6, 0xe9e6de); K.put('words', sheet(THREE, [P0 + 3.7, P0 + 7].map((y, j) => [[33.25, y, 8, 0, j], [33.25, y, 46, 1, j]])));
  const O = [4, -27], hole = (cx, cv, r, n = 28) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(i / n * 2 * PI), cv + r * Math.sin(i / n * 2 * PI)]), oval = (k, n = 36) => Array.from({ length: n }, (_, i) => { const t = i / n * 2 * PI, q = (Math.abs(Math.cos(t)) ** 3 + Math.abs(Math.sin(t)) ** 3) ** (-1 / 3); return [O[0] + k * 8.2 * q * Math.cos(t), O[1] + k * 9.6 * q * Math.sin(t)]; });
  for (const y of [4.2, 4.9]) flat(THREE, K, 'wood', oval(1), [hole(...O, 2.4)], P0 + y, 0xd9c19a); ring('wood', oval(1), P0 + 4.2, P0 + 4.9, 0xd9c19a); for (const [x, v] of hole(...O, 6.3, 12)) box('wood', x - .2, x + .2, v - .2, v + .2, P0, P0 + 4.2, RUST); flat(THREE, K, 'hollow', hole(...O, 5), [], P0 + .1, 0x2c3236); ring('pane', hole(...O, 5), P0, P0 + 1.1, 0x4a5257);
  flat(THREE, K, 'hollow', hole(-20, -35, 6), [], P0 + .1, 0x39443a); ring('pane', hole(-20, -35, 6), P0, P0 + 1.2, 0x3f474b); palms(THREE, K, S, [[-22, P0 - 4, 37, .9], [-18, P0 - 4.5, 34, .8], [-20, P0 - 3.5, 31, .75]]);
  [[18, -12], [-6, -12], [-34, -14], [-50, -20], [-36, -30], [-56, -34], [-70, -24], [-4, -46], [14, -48], [-76, -12], [22, -42], [-48, -8]].forEach(([x, v], i) => { const y = P0 + .06; K.put('pale', new THREE.CylinderGeometry(1.9, 1.9, .5, 18), { x, y, z: -v, c: 0xd2c9b6 }); K.put('leaf', new THREE.CylinderGeometry(1.7, 1.7, .6, 12), { x, y: y + .05, z: -v, c: 0x6d8f45 }); tree(x, v, y, 1.3 + hash(i) * .6, i); if (near) box('pale', x + 2.6, x + 4.2, v - .4, v + .4, y, y + .45, 0xefece4); });
  // --- the court at the north-east end: gate house, porch, parked cars' solar roofs
  flat(THREE, K, 'road', rect(140, 205, -60, 54), [], COURT + .06, 0x66696c); box('pale', 135, 150.3, -59, -37.5, 2, COURT + 5, 0xe8e6e0); box('roof', 135.5, 149.8, -58.5, -38, COURT + 5, COURT + 5.2, 0xc4c2bb); box('pale', 140, 153, 18, 31, COURT + 4.6, COURT + 5.2, WHITE); for (const v of [18.6, 30.4]) for (const x of [146, 152.4]) box('pale', x - .2, x + .2, v - .2, v + .2, COURT, COURT + 4.6, WHITE);
  for (const Q of [[[188.6, -52], [188.6, -57.5], [175.6, -57.5], [175.6, -52]], [[189, -38.5], [187.5, -42.5], [178, -40], [179, -35.5]], [[193, -21], [190, -32], [178, -28], [180, -22]], [[201.6, 12.6], [198.7, 1.8], [179.1, 7.1], [180.5, 12.5]], [[205.4, 29.2], [202.9, 19.1], [178.3, 25.3], [180.9, 35.5]], [[197, -3.9], [194.6, -14.5], [178, -10.7], [180.4, -.1]]]) { flat(THREE, K, 'solar', Q, [], COURT + 3, 0x26364c); flat(THREE, K, 'solar', Q, [], COURT + 2.85, 0x8a8f92); for (const q of Q) box('plant', q[0] - .1, q[0] + .1, q[1] - .1, q[1] + .1, COURT, COURT + 3, 0x9a9d9e); }
  if (near) for (const [x, v] of [[22, -30], [-12, -20], [-12, -50], [-44, -40], [-44, -12], [-74, -34]]) { box('plant', x - .08, x + .08, v - .08, v + .08, P0, P0 + 7, 0x54585a); S.lamp(new THREE.BoxGeometry(.6, .14, .3).translate(x, P0 + 7.05, -v), 0xfff0d6, 1.2); }

  // --- surfaces: stripes of white panels, glass and grey, each row two floors high and shifted against the next
  const rc = (g, c, ...a) => { g.fillStyle = c; g.fillRect(...a); }, skin = (rows, wid, glass, back) => canvas(THREE, 1024, 1024, (g, W, H) => { const u = W / 36, r = H / rows; for (let j = 0; j < rows; j++) { let x = 0, i = 0; while (x < W - 1) { const w = Math.min(W - x, u * [.6, 1.2, 1.2, 1.8][Math.floor(hash(i, j + wid) * 4)]), k = hash(i + 50, j * 3 + wid), y = j * r; if (k < glass) { rc(g, k < glass * .5 ? '#2d4459' : '#3a5168', x, y, w, r); rc(g, '#4f6579', x, y + r * .43, w, r * .07); if (hash(i, j + 70) > .6) rc(g, '#dfe2e2', x + w * .2, y + r * .1, w * .6, r * .16); rc(g, '#23303b', x, y, 2, r); } else { rc(g, k > .93 ? '#b4b7b8' : hash(j, i) > .5 ? '#f5f4f0' : '#e9e8e3', x, y, w, r); rc(g, '#c9c8c2', x, y, 2, r); } x += w; i++; } rc(g, '#e9e8e4', 0, (j + 1) * r - r * .05, W, r * .05); } }, [36, back * rows]);
  const grid = (c, line, size, k = 5) => canvas(THREE, 128, 128, (g, w, h) => { rc(g, c, 0, 0, w, h); g.strokeStyle = line; g.lineWidth = k; g.strokeRect(0, 0, w, h); }, size);
  const crown = canvas(THREE, 512, 256, (g, W, H) => { rc(g, '#8f979c', 0, 0, W, H); for (let i = 0; i < 60; i++) for (let j = 0; j < 4; j++) if (hash(i, j + 9) < .72) rc(g, '#f3f2ee', i * W / 60, j * H / 4, W / 60 * .7, H / 4); }, [30, 11.1]);
  const words = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '600 34px Arial, sans-serif'; g.fillText('المستشفى الجامعي الدولي محمد السادس - الرباط', 512, 38); g.fillText('HÔPITAL UNIVERSITAIRE INTERNATIONAL MOHAMMED VI - RABAT', 512, 82, 1000); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const wood = 'vec3(1.,.72,.45)*.13', skins = {
    skin: [S.mat({ map: skin(4, 1, .48, 8.5), side: two, roughness: .55 }, lit(1.2, 4.2, .26, .7)), 1], tower: [S.mat({ map: skin(4, 40, .44, 8.4), side: two, roughness: .55 }, lit(1.2, 4.2, .26, .7)), 1], crown: [S.mat({ map: crown, side: two }, 'vec3(1.,.9,.7)*.4'), 1], clay: [S.mat({ side: two }, 'vec3(1.,.72,.45)*.3'), 1], pale: [S.mat({ side: two }, 'vec3(1.,.92,.78)*.2'), 1], wood: [S.mat({ side: two }, wood), 1],
    glass: [S.mat({ map: grid('#4a6472', '#cfd4d4', [2.4, 4.2]), side: two, roughness: .25 }, 'vec3(1.,.82,.55)*.75')], glassy: [S.mat({ side: two, roughness: .25 }, 'vec3(1.,.82,.55)*.9')], pane: [S.mat({ side: two, roughness: .3 }, 'vec3(.3)')], sign: [S.mat({}, 'vec3(.25)')], words: [S.mat({ map: words, side: two, alphaTest: .35 }, 'vec3(1.2)')], solar: [S.mat({ side: two, roughness: .3 }, 'vec3(.12)')], hollow: [S.mat({ side: two }, 'vec3(1.,.8,.5)*.6')],
    grass: [S.mat({ roughness: 1, side: two, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }, 'vec3(1.,.9,.7)*.08')], road: [S.mat({ side: two, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }, 'vec3(1.,.86,.62)*.22')], paving: [S.mat({ side: two, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }, 'vec3(1.,.86,.62)*.3')], roof: [S.mat({ side: two }, 'vec3(1.,.9,.7)*.06')], plant: [S.mat({}, 'vec3(1.,.9,.7)*.1')], leaf: [S.mat({ roughness: 1 }, 'vec3(1.,.9,.6)*.25'), 1],
  };
  for (const k of Object.keys(K.bins)) if (skins[k]) S.add(K.done(k), skins[k][0], k, skins[k][1]);
  S.update({}); return { group: S.g, update: S.update };
}
