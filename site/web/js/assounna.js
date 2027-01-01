// Assounna Mosque (1785, rebuilt in the 19th century; the minaret was moved to this corner in 1969): walls, gates, green roofs, minaret, courtyard with its two fountain pavilions, and the forecourt.
// Frame as in assounna-far.js. Outline, courtyard, gates and steps: OpenStreetMap. Looks: photographs of 1972 to 2023 on Wikimedia Commons, looked at, not copied. Roofs: read from the aerial photo.
// Heights are scaled from those photographs: the minaret is good to about three metres, the walls to about one.
// Not visible in them and therefore assumed: the north and east gates, the buildings behind the prayer hall. Of the inside only the open courtyard is drawn.
import { kit, stage, canvas, arch, sebka, rect } from './hassan.js';
import { sheet } from './shapes.js';
import { ROOFS, SHAFT, LAMPS } from './assounna-far.js';

const PI = Math.PI, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const WHITE = 0xf6f4ee, STONE = 0xffffff, CARVED = 0xf3dfc2, DEEP = 0x8d6a45, WOOD = 0x5b3322, RED = 0x6e2a22, GREEN = 0xffffff, FLOOR = .7, TOP = 8.8;
const GLOW = { white: 'vec3(1.,.84,.62)*(.5*exp(-y/5.)+.14)*(vUp.y>.6?.35:1.)', stone: 'vec3(1.,.72,.4)*(.75*exp(-y/10.)+.22+.5*smoothstep(28.,40.,y))', tile: 'vec3(1.,.85,.6)*.2', wood: 'vec3(1.,.78,.5)*.4', floor: 'vec3(1.,.8,.55)*.3', win: 'vec3(1.,.72,.4)*.8', glass: 'vec3(3.4,2.,.9)', zellige: 'vec3(1.,.86,.65)*.45', grass: 'vec3(1.,.85,.6)*.1' };

// --- painted surfaces
const textures = THREE => {
  const T = (w, h, size, f) => canvas(THREE, w, h, f, size), px = (g, c, ...r) => { g.fillStyle = c; g.fillRect(...r); };
  return {
    tile: T(256, 256, [1.2, 1.2], (g, w, h) => { for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const k = .8 + hash(i, j) * .35, x = i * w / 6, y = j * h / 4, q = g.createLinearGradient(x, 0, x + w / 6, 0), c = m => `rgb(${[34, 104, 66].map(v => Math.round(v * m * k)).join()})`; q.addColorStop(0, c(.42)); q.addColorStop(.35, c(1.3)); q.addColorStop(.7, c(.95)); q.addColorStop(1, c(.4)); g.fillStyle = q; g.fillRect(x, y, w / 6 + 1, h / 4 + 1); px(g, 'rgba(5,25,12,.55)', x, y + h / 4 - 5, w / 6 + 1, 5); px(g, 'rgba(200,240,190,.16)', x + w * .05, y, w * .03, h / 4 - 6); } }),
    stone: T(512, 512, [4.4, 4.4], (g, w, h) => { for (let j = 0; j < 12; j++) for (let i = 0; i < 5; i++) { const o = j % 2 * w / 10, k = .88 + hash(i, j) * .2, t = hash(j, i + 9) * .08; for (const d of [0, -w]) { px(g, `rgb(${[206 * k, (178 - t * 50) * k, (141 - t * 90) * k].map(Math.round).join()})`, i * w / 5 + o + d, j * h / 12, w / 5, h / 12); px(g, 'rgba(90,68,44,.38)', i * w / 5 + o + d, j * h / 12, 2, h / 12); } px(g, 'rgba(90,68,44,.38)', 0, j * h / 12, w, 2); } for (let i = 0; i < 1600; i++) px(g, i % 2 ? 'rgba(60,35,10,.1)' : 'rgba(255,235,200,.1)', hash(i, 1) * w, hash(i, 2) * h, 3, 2); }),
    // carved stone: scrolls round eight-pointed stars
    carve: T(256, 256, [.8, .8], (g, w, h) => { px(g, '#c9a67c', 0, 0, w, h); g.lineWidth = 9; for (const [o, c] of [[4, '#8a6a47'], [0, '#e6c9a0']]) { g.strokeStyle = c; for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h], [w / 2, h / 2]]) { g.strokeRect(x - 42 + o, y - 42 + o, 84, 84); g.save(); g.translate(x + o, y + o); g.rotate(PI / 4); g.strokeRect(-42, -42, 84, 84); g.restore(); g.beginPath(); g.arc(x + o, y + o, 20, 0, 7); g.stroke(); } for (const [x, y] of [[w / 2, 0], [0, h / 2], [w, h / 2], [w / 2, h]]) { g.beginPath(); g.arc(x + o, y + o, 30, 0, 7); g.stroke(); g.beginPath(); g.arc(x + o, y + o, 12, 0, 7); g.stroke(); } for (const [x, y] of [[64, 64], [192, 64], [64, 192], [192, 192]]) { for (const q of [0, PI / 2]) { g.save(); g.translate(x + o, y + o); g.rotate(q + PI / 4); g.beginPath(); g.ellipse(0, 0, 44, 13, 0, 0, 7); g.stroke(); g.restore(); } } } }),
    // lattice window in its white frame, one picture per window
    win: T(128, 320, null, (g, w, h) => { px(g, '#f4f1ea', 0, 0, w, h); g.strokeStyle = '#cfc8b8'; g.lineWidth = 3; for (let y = 70; y < h - 8; y += 16) for (const x of [9, w - 9]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(14, 62); g.quadraticCurveTo(w / 2, 40, w / 2, 8); g.quadraticCurveTo(w / 2, 40, w - 14, 62); g.stroke(); px(g, '#c79a63', 24, 72, w - 48, h - 92); g.save(); g.beginPath(); g.moveTo(34, h - 24); g.lineTo(34, 118); g.quadraticCurveTo(36, 88, w / 2, 82); g.quadraticCurveTo(w - 36, 88, w - 34, 118); g.lineTo(w - 34, h - 24); g.closePath(); g.fillStyle = '#4a4238'; g.fill(); g.clip(); g.strokeStyle = '#efe8d8'; g.lineWidth = 4; for (let y = 80; y < h; y += 15) for (let x = 34; x < w - 30; x += 15) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.stroke(); } g.restore(); }),
    // glazing of the arcades: dark red wood, small panes, doors below
    glass: T(256, 256, null, (g, w, h) => { px(g, '#39434a', 0, 0, w, h); for (let i = 0; i < 40; i++) px(g, `rgba(190,205,215,${hash(i) * .16})`, hash(i, 1) * w, hash(i, 2) * h, 30, 24); g.fillStyle = '#6b2b22'; for (let i = 0; i <= 6; i++) g.fillRect(i * w / 6 - (i % 3 ? 2.5 : 5), 0, i % 3 ? 5 : 10, h); for (let i = 1; i < 7; i++) g.fillRect(0, i * h / 7 - 2.5, w, i === 4 ? 13 : 5); g.fillRect(0, h * .84, w, h * .16); }),
    zellige: T(128, 128, [.56, .56], (g, w, h) => { px(g, '#eee9da', 0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.save(); g.translate((i + .5) * 32, (j + .5) * 32); g.rotate(PI / 4); px(g, ['#1f5b45', '#16302f', '#2c4f7c', '#1f5b45'][(i + j * 2) % 4], -9.5, -9.5, 19, 19); g.restore(); } }),
    floor: T(256, 256, [2.4, 2.4], (g, w, h) => { const C = ['#e6ddc6', '#d9ceb2', '#b4bcab', '#e9e2d0']; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { px(g, C[(i + j) % 2 ? (hash(i, j) > .5 ? 0 : 3) : (i + j) % 4 === 0 ? 2 : 1], i * 32, j * 32, 32, 32); px(g, 'rgba(90,80,60,.28)', i * 32, j * 32, 32, 1.5); px(g, 'rgba(90,80,60,.28)', i * 32, j * 32, 1.5, 32); } }),
    pave: T(256, 256, [3, 3], (g, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const k = .9 + hash(i, j + 3) * .14; px(g, `rgb(${[214 * k, 196 * k, 166 * k].map(Math.round).join()})`, i * 64, j * 64, 64, 64); px(g, 'rgba(100,80,55,.32)', i * 64, j * 64, 64, 2); px(g, 'rgba(100,80,55,.32)', i * 64, j * 64, 2, 64); } }),
    grass: T(128, 128, [2.5, 2.5], (g, w, h) => { px(g, '#5f8a3e', 0, 0, w, h); for (let i = 0; i < 1500; i++) px(g, ['#4c7632', '#729c4a', '#57843a'][i % 3], hash(i, 1) * w, hash(i, 2) * h, 2, 4); }),
  };
};

export function* buildAssounna(THREE, { near = true, site = null, lite = false } = {}) {
  yield; const K = kit(THREE), S = stage(THREE, site), two = THREE.DoubleSide;
  const bx = (bin, x0, x1, v0, v1, y0, y1, c = STONE) => K.put(bin, K.box(Math.abs(x1 - x0), y1 - y0, Math.abs(v1 - v0)), { x: (x0 + x1) / 2, y: y0, z: -(v0 + v1) / 2, c });
  // upright sheet from a to b, its picture in metres; it faces right of the way from a to b... both sides are drawn
  const quad = (bin, p, uv, c = STONE) => { const g = sheet(THREE, [[[...p[0], ...uv[0]], [...p[1], ...uv[1]]], [[...p[3], ...uv[3]], [...p[2], ...uv[2]]]], false); K.put(bin, g, { c }); };
  yield; const corbels = [], windows = [], round = (pts, seg, r) => { const g = K.lathe(pts, seg), u = g.attributes.uv, p = g.attributes.position, n = Math.max(1, Math.round(2 * PI * r / .56)) * .56; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * n, p.getY(i) + Math.hypot(p.getX(i), p.getZ(i))); return g; };   // turned pieces with their picture in metres

  // --- green roofs
  // a sloping strip of tiles over a wall top from a to b (left of it is outside): reach outwards, rise inwards
  const slope = (a, b, y, out, drop, c = GREEN) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], h = Math.hypot(out, drop); quad('tile', [[a[0] + n[0] * out, y - drop, -(a[1] + n[1] * out)], [b[0] + n[0] * out, y - drop, -(b[1] + n[1] * out)], [b[0], y, -b[1]], [a[0], y, -a[1]]], [[0, 0], [L, 0], [L, h], [0, h]], c); };
  // hipped roof over a rectangle, ridge along the longer side, in a white gutter
  const hip = (x0, x1, v0, v1, y, top) => {
    const r = Math.min(x1 - x0, v1 - v0) / 2, along = v1 - v0 > x1 - x0, A = along ? [(x0 + x1) / 2, v0 + r] : [x0 + r, (v0 + v1) / 2], B = along ? [A[0], v1 - r] : [x1 - r, A[1]], s = Math.hypot(r, top - y), P = (p, h) => [p[0], h, -p[1]], c = [[x0, v0], [x1, v0], [x1, v1], [x0, v1]];
    const face = (p, q, e, f) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), t = z => ((z[0] - p[0]) * (q[0] - p[0]) + (z[1] - p[1]) * (q[1] - p[1])) / L; quad('tile', [P(p, y), P(q, y), P(e, top), P(f, top)], [[0, 0], [L, 0], [t(e), s], [t(f), s]]); };
    if (along) { face(c[0], c[1], A, A); face(c[1], c[2], B, A); face(c[2], c[3], B, B); face(c[3], c[0], A, B); } else { face(c[0], c[1], B, A); face(c[1], c[2], B, B); face(c[2], c[3], A, B); face(c[3], c[0], A, A); }
    for (const [a, b] of [[A, B]]) if (Math.hypot(a[0] - b[0], a[1] - b[1]) > .5) bx('white', Math.min(a[0], b[0]) - .12, Math.max(a[0], b[0]) + .12, Math.min(a[1], b[1]) - .12, Math.max(a[1], b[1]) + .12, top - .08, top + .16, 0x2c6446);
    for (const [a, b, q, w] of [[x0 - .3, x1 + .3, v0 - .3, v0], [x0 - .3, x1 + .3, v1, v1 + .3], [x0 - .3, x0, v0, v1], [x1, x1 + .3, v0, v1]]) bx('white', a, b, q, w, y - 1.2, y + .22, WHITE);
  };
  yield; for (const r of ROOFS) hip(...r);

  // --- outer walls: stone foot, white wall, a row of plaster brackets, tiles, white coping. Written from left to right as seen from outside
  const wall = (a, b, { top = TOP, foot = -1.2, gaps = [], frieze = 1, wins = null, thick = .6 } = {}) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [d[1], -d[0]], ry = Math.atan2(n[0], -n[1]), p = (s, o = 0) => [a[0] + d[0] * s + n[0] * o, a[1] + d[1] * s + n[1] * o], m = (bin, s0, s1, o0, o1, y0, y1, c) => { const q = p((s0 + s1) / 2, (o0 + o1) / 2); K.put(bin, K.box(s1 - s0, y1 - y0, o1 - o0), { x: q[0], y: y0, z: -q[1], ry, c }); };
    let s = 0; for (const [g0, g1, over] of [...gaps, [L, L]]) { if (over) m('white', g0, g1, -thick, 0, over, top - .9, WHITE); if (g0 > s) { m('white', s, g0, -thick, 0, 0, top - .9, WHITE); m('stone', s, g0, -thick, .07, foot, 1, STONE); } s = g1; }
    m('white', 0, L, -thick, .1, top - .95, top - .55, WHITE); slope(p(0, .1), p(L, .1), top, .5, .5); m('white', 0, L, -thick, .12, top - .55, top + .22, WHITE);
    if (frieze) for (let i = 0, k = Math.round(L / .62); i < k; i++) { const q = p((i + .5) * L / k, .02); if (!gaps.some(g => !g[2] && (i + .5) * L / k > g[0] - .2 && (i + .5) * L / k < g[1] + .2)) corbels.push([q[0], top - 2, -q[1], 1, 1, ry]); }
    for (const w of wins || []) { const q = p(w, .06); windows.push([q[0], 4.1, -q[1], 1, 1, ry]); }
  };
  const every = (a, b, step) => range(Math.floor((b - a) / step) + 1, i => a + i * step);
  // west, facing the avenue: from the north corner to the minaret. Gaps for the great gate and the small one
  yield; wall([-28.3, 36], [-28.3, -28], { gaps: [[33.3, 39.6], [51.6, 55.4, 5.2]], wins: [...every(4, 31, 4.5), 42.4, 47, 59.5] });
  yield; wall([-28.3, -28], [-25.9, -28], { frieze: 0 }); yield; wall([-17.8, -35.7], [-7.2, -35.7], { top: 7.2, wins: [5] });
  yield; for (const s of [-1, 1]) wall(...(s < 0 ? [[10.7, -37.6], [44.4, -37.6]] : [[44.4, 36.6], [10.7, 36.6]]), { wins: every(4, 31, 4.5) });
  yield; wall([7, -35.7], [10.7, -35.7], { top: 7.2, frieze: 0 }); yield; wall([10.7, 36], [7, 36], { top: 7.2, frieze: 0 }); yield; wall([-7.2, 36], [-28.3, 36], { wins: every(4, 18, 4.5) }); yield; wall([44.4, -37.6], [44.4, -24.6], { wins: [4, 9] }); yield; wall([44.4, -24.6], [44.4, 36.6], { wins: [45, 50, 55] });
  // behind the prayer hall: low rooms and a small walled yard (assumed)
  yield; wall([44.4, -24.6], [49, -24.6], { top: 5, frieze: 0, gaps: [[1.3, 3.1]] }); yield; wall([49, -24.6], [49, -14.5], { top: 5, frieze: 0 }); yield; wall([49, -14.5], [60, -14.5], { top: 5, frieze: 0 }); yield; wall([60, -14.5], [60, 11.2], { top: 5, frieze: 0, wins: every(5, 22, 5.5).map(v => v) }); yield; wall([60, 11.2], [50, 17.7], { top: 3.4, frieze: 0 }); yield; wall([50, 17.7], [44.4, 19], { top: 3.4, frieze: 0 });
  yield; bx('roof', 49, 59.6, -14, 9, 4, 4.3, 0xd6cdbb); yield; bx('roof', 44.4, 48.6, -24.2, -14, 4, 4.3, 0xd6cdbb); yield; bx('white', 45.7, 47.6, -24.5, -24.2, -1, 2.9, WOOD);

  // flat roofs of the galleries, with rows of roof lights on the south side
  const R = 6.9; yield; for (const [x0, x1, v0, v1] of [[-18, -11.9, -25.6, 36], [-28, -18, -27.8, 35.6], [-11.9, 12, 25.6, 36], [-17.6, 12, -35.5, -25.6], [-25.9, -17.6, -31.3, -25.6]]) bx('roof', x0, x1, v0, v1, R - .4, R, 0xcdc2ac); yield; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) bx('roof', -5 + i * 2.8, -3.2 + i * 2.8, -34 + j * 2.7, -32.2 + j * 2.7, R, R + .35, 0xaebbc0);
  yield; bx('roof', 12, 44, -37, 36, 6.8, 7.4, 0xe9e4d8);

  // --- gates. Local frame: x to the right, y up, z outwards; placed on a wall that faces `ry`
  const gate = (x, v, ry, { w, h, a, rise, wood = 0, deep = 3, steps = 3, base = FLOOR, carve = 'carve', back = WOOD, canopy = .7 }) => {
    const co = Math.cos(ry), si = Math.sin(ry), at = (dx, dz) => ({ x: x + dx * co + dz * si, z: -v - dx * si + dz * co, ry }), put = (bin, g, dx, y, dz, c = STONE) => K.put(bin, g, { ...at(dx, dz), y, c }), hole = (k, y0 = 0) => arch(0, a + k * 2, y0, rise, .6, 0, 1, .16);
    put('stone', K.plate(rect(-w / 2, -1.2, w / 2, h), [hole(0, base)], .8, 6), 0, 0, 0);
    const P = w / 2 - .42, lo = base + 1.5; if (w - a > 1.2) { put(carve, K.plate([[-P, lo], [P, lo], [P, h - .35], [-P, h - .35]], [arch(0, a + .9, lo + .02, rise, .6, 0, 1, .16)], .12), 0, 0, .1, CARVED); put('stone', K.plate(arch(0, a + .9, base, rise, .6, 0, 1, .16), [hole(.02, base + .02)], .12), 0, 0, .17, 0xf3dcbc); }
    for (const s of [-1, 1]) { put('stone', K.lathe([[0, base], [.2, base], [.2, base + .3], [.13, base + .4], [.13, h - 1.5], [.24, h - 1.1], [.24, h - .9], [0, h - .9]], 8), s * (w / 2 - .2), 0, .12, 0xe9cda4); put('stone', K.box(.3, h + 1.2, deep), s * (w / 2 - .15), -1.2, -deep / 2); put('zellige', K.box(.05, 1.3, .7), s * (a / 2 - .01), base, -.42); put('white', K.box((w - a) / 2, rise + 2, .2), s * (w + a) / 4, 0, -deep + .2, WHITE); }
    put('stone', K.box(w - .3, .3, deep), 0, h - .3, -deep / 2); put('white', new THREE.PlaneGeometry(a + 1.6, rise + a).translate(0, (rise + a) / 2, 0), 0, base, -1.5, back); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) put('stone', K.box(a / 2 - .25, .05, .05), s * a / 4, base + .5 + i * .8, -1.46, 0xa07a42);
    put('stone', K.box(w, 1.2 + base, deep), 0, -1.2, -deep / 2 - .05, 0xe6d3b4); for (let i = 0; i < steps; i++) put('pave', K.box(w + 1.2 + i * .7, 1.2 + base - i * (base / steps), .36), 0, -1.2, .18 + i * .36);
    let y = h; if (wood) { put('wood', K.box(w - .1, wood, .5), 0, h, -.25, WOOD); for (let i = 0, k = Math.round(w / .5); i < k; i++) for (const [hh, o, d] of [[wood, .15, .3], [wood * .66, .45, .3], [wood * .36, .75, .3]]) put('wood', K.box(.2, hh, d), (i + .5) * w / k - w / 2, h + wood - hh, o, 0x6a3c28); for (const s of [-1, 1]) put('wood', K.box(.3, wood, 1), s * (w / 2 - .15), h, .3, WOOD); y += wood; }
    // tiled cap with three slopes
    const o = canopy + (wood ? .35 : 0), W = w / 2 + .15, q = (p, uv) => { quad('tile', p.map(([dx, yy, dz]) => { const t = at(dx, dz); return [t.x, yy, t.z]; }), uv); }; put('white', K.box(w + .5, .28, deep + .6), 0, y, -deep / 2 + .25, wood ? WOOD : WHITE);
    q([[-W - .45, y + .25, o], [W + .45, y + .25, o], [W, y + 1.05, -.35], [-W, y + 1.05, -.35]], [[0, 0], [w + 1.2, 0], [w + .7, 1.3], [.45, 1.3]]); for (const s of [-1, 1]) q([[s * (W + .45), y + .25, o], [s * (W + .45), y + .25, -deep], [s * W, y + 1.05, -deep], [s * W, y + 1.05, -.35]], [[0, 0], [deep + o, 0], [deep + o, .95], [o + .3, .95]]); put('white', K.box(W * 2, 1, deep - .4), 0, y + .25, -deep / 2 - .2, WHITE);
  };
  yield; gate(-29.4, -.45, -PI / 2, { w: 6.2, h: 7.7, a: 2.7, rise: 3.7, wood: 1.9, deep: 5 });
  yield; gate(-28.5, -17.5, -PI / 2, { w: 3.7, h: 5.4, a: 1.8, rise: 2.7, deep: 1.6, base: .3, steps: 1, canopy: .45 });
  yield; for (const s of [-1, 1]) { yield; gate(0, s * 41.5, s > 0 ? PI : 0, { w: 5.3, h: 6.6, a: 2.5, rise: 3.5, deep: 6, base: .4, steps: 2, canopy: .5 }); for (const k of [-1, 1]) { const x0 = k * 2.6, x1 = k * 7.1, e = s * 39.6, f = s * 35.6; bx('white', x0, x1, e, f, 0, 6.3, WHITE); bx('stone', Math.min(x0, x1) - .05, Math.max(x0, x1) + .05, e + s * .06, f, -1.2, 1, STONE); const l = Math.min(x0, x1), r = Math.max(x0, x1); s < 0 ? slope([l, e], [r, e], 6.8, .5, .5) : slope([r, e], [l, e], 6.8, .5, .5); k * s > 0 ? slope([x1, f], [x1, e], 6.8, .5, .5) : slope([x1, e], [x1, f], 6.8, .5, .5); bx('white', l, r, e, f, 6.3, 6.95, WHITE); windows.push([k * 4.9, 3.6, -(e + s * .05), .8, .8, s > 0 ? PI : 0]); } }

  // --- minaret: sandstone, a net of carved stone high up, windows floor by floor
  const shaft = (w, h, y0, put, far) => {
    const faces = range(4, f => f * PI / 2); faces.forEach((ry, f) => {
      const at = d => ({ x: SHAFT.x + Math.sin(ry) * (w / 2 - d), z: -SHAFT.v + Math.cos(ry) * (w / 2 - d), ry }); put(f, (g, d, c = STONE, bin = 'stone') => K.put(bin, g, { ...at(d), y: y0, c }));
    });
  };
  yield; const sm = lite ? 1.5 : 1;
  yield; shaft(SHAFT.w, SHAFT.h, 0, (f, put) => {
    const W = SHAFT.w, H = SHAFT.h, n0 = 32.4, n1 = H - 1.3, e = 3.05, clear = x => Math.abs(x) < 1.75 ? 35.7 + 1.6 * Math.sqrt(1 - (x / 1.75) ** 2) : n0 + .1;
    const group = (y, k) => range(k, i => arch((i - (k - 1) / 2) * .95, .62, y, y + 1, .7, 0, 1, .1)), F = []; for (let i = 0; i < 6; i++) { const y = 4.6 + i * 4.85, k = i % 2 ? (f % 2 ? (f === 3 ? 3 : 2) : f ? 2 : 3) : 1; F.push({ y, k, holes: group(y, k), frame: rect(-k * .55 - .15, y - .15, k * .55 + .15, y + 2) }); }
    put(K.plate(rect(-W / 2, -1.5, W / 2, H), [rect(-e, n0, e, n1), ...F.map(q => q.frame)], .3), 0);
    for (const q of F) { put(K.plate(q.frame, q.holes, .25), .16, 0xf0dcc0); put(K.plate(q.frame, [], .05), .6, 0x21170f); put(K.box(q.k * 1.1 + .5, .14, .2).translate(0, q.y - .28, 0), -.02, 0xe6cfae); }
    const win = arch(0, .8, n0 + .5, n0 + 1.8, .66, 0, 1, .1); put(K.plate(rect(-e, n0, e, n1), [win, ...sebka(-e + .06, e - .06, n0, n1, .88 * sm, .62 * sm, clear)], .28), .1, 0xf2dfc4); put(K.plate(rect(-e, n0, e, n1), [], .05), .5, DEEP); put(K.plate(win, [], .04), .46, 0x21170f);
    for (const s of [-1, 1]) put(K.box(.08, H - 1, .05).translate(s * (W / 2 - .45), 0, 0), -.01, 0xa98a63);
    put(K.box(W + .5, .5, .5).translate(0, H, 0), .1, 0xe8d3b2); for (let i = 0, k = 11; i < k; i++) { const x = (i - (k - 1) / 2) * (W + .3) / k; put(K.box(.56, .45, .34).translate(x, H + .5, 0), .05); put(K.box(.3, .4, .34).translate(x, H + .95, 0), .05); }
  });
  yield; bx('stone', SHAFT.x - 3.9, SHAFT.x + 3.9, SHAFT.v - 3.9, SHAFT.v + 3.9, SHAFT.h - .3, SHAFT.h + .1, 0xd9c19a);
  yield; { const w = 3.9, h = 7.4, Y = SHAFT.h; yield; shaft(w, h, Y, (f, put) => { const p = rect(-1.4, 1.9, 1.4, h - .9); put(K.plate(rect(-w / 2, 0, w / 2, h), [p], .25), 0); put(K.plate(p, sebka(-1.38, 1.38, 1.9, h - .9, .7 * sm, .5 * sm), .2), .08, 0xf2dfc4); put(K.plate(p, [], .04), .4, DEEP); put(K.box(w + .3, .3, .35).translate(0, h, 0), .08, 0xe8d3b2); for (let i = 0; i < 6; i++) { const x = (i - 2.5) * (w + .1) / 6; put(K.box(.42, .36, .26).translate(x, h + .3, 0), .04); put(K.box(.22, .3, .26).translate(x, h + .66, 0), .04); } });
    yield; const { x, v } = SHAFT, top = Y + h, dome = new THREE.SphereGeometry(1.6, 32, 10, 0, PI * 2, 0, PI / 2), p = dome.attributes.position; yield; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 - .09 * Math.abs(Math.cos(a * 6)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } yield; dome.computeVertexNormals(); yield; K.put('stone', dome, { x, y: top + .2, z: -v, c: 0xe3c79c }); yield; K.put('stone', K.box(w - .2, .3, w - .2), { x, y: top - .1, z: -v });
    yield; for (const [y, r] of [[2.3, .68], [3.5, .52], [4.45, .38]]) K.put('metal', new THREE.SphereGeometry(r, 12, 9), { x, y: top + y, z: -v, c: 0x7d9488 }); yield; K.put('metal', K.lathe([[0, 1.4], [.1, 1.4], [.07, 5], [.16, 5.1], [0, 5.9]], 8), { x, y: top, z: -v, c: 0x7d9488 }); yield; bx('metal', x + 2.05, x + 2.13, v + 1.9, v + 1.98, Y, top + 4.2, 0x6c7073); yield; bx('metal', x + 1, x + 2.1, v + 1.9, v + 1.98, top + 1, top + 1.07, 0x6c7073);
  }

  // --- courtyard: floor, arcades with glazed doors, the two great arches in the middle of the long sides
  const X = 11.65, V = 25.5; yield; bx('floor', -X, X, -V, V, 0, FLOOR);
  // one side, seen from the court. Local x along the wall; bays: middles of the arches; ry: the way it faces
  const side = (x, v, ry, L, bays, eave, tall) => {
    const co = Math.cos(ry), si = Math.sin(ry), at = (dx, dz) => ({ x: x + dx * co + dz * si, z: -v - dx * si + dz * co, ry }), put = (bin, g, dx, y, dz, c = STONE) => K.put(bin, g, { ...at(dx, dz), y: FLOOR + y, c });
    const h = eave - FLOOR; put('white', K.plate(rect(-L / 2, 0, L / 2, h), bays.map(b => arch(b, 2.9, .02, 2.1, .58, 0, 1, .2)), .7, 5), 0, 0, 0, WHITE);
    for (const b of bays) put('glass', new THREE.PlaneGeometry(3.3, 4).translate(0, 2, 0), b, 0, -.55);
    bays.forEach((b, i) => { for (const e of [b - 1.45, b + 1.45]) { const next = Math.min(...bays.filter(q => q > b).map(q => q - 1.45), L / 2), prev = Math.max(...bays.filter(q => q < b).map(q => q + 1.45), -L / 2), o = e < b ? [Math.max(prev, e - .62), e] : [e, Math.min(next, e + .62)]; put('zellige', K.box(o[1] - o[0], .5, .06), (o[0] + o[1]) / 2, 0, .03); } });
    put('wood', K.box(L, .75, .16), 0, h - .75, .08, WOOD); for (let i = 0, k = Math.round(L / .42); i < k; i++) { const t = at((i + .5) * L / k - L / 2, .16); corbels.push([t.x, eave - .8, t.z, .68, .62, ry, [.36, .2, .14]]); }
    const line = (y, o, r) => { const p = [[-L / 2, o], [L / 2, o], [L / 2, o - r], [-L / 2, o - r]].map(([dx, dz], i) => { const t = at(dx, dz); return [t.x, y + (i > 1 ? r * .8 : 0), t.z]; }); quad('tile', p, [[0, 0], [L, 0], [L, r * 1.28], [0, r * 1.28]]); };
    line(eave, .62, .7); put('white', K.box(L, .5, .5), 0, h + .5, -.35, WHITE); if (tall) { line(eave + 1, .1, .6); put('white', K.box(L, tall - eave - 1, .5), 0, h + 1.4, -.8, WHITE); }
  };
  yield; const long = [8.05, 12.3, 16.55, 20.8].flatMap(b => [-b, b]).sort((a, b) => a - b), short = [-9.4, -5.35, 5.35, 9.4];
  yield; side(-X, 0, PI / 2, V * 2, [...long], 6); yield; side(X, 0, -PI / 2, V * 2, [...long], 6, 8.7); yield; side(0, V, 0, X * 2, [...short, 0], 6); yield; side(0, -V, PI, X * 2, [...short, 0], 6);
  yield; for (const s of [-1, 1]) { yield;   // great arch: plaster and tiles round a wide horseshoe, under its own roof
    const ry = s * -PI / 2, at = (dx, dz) => ({ x: s * X + dz * Math.sin(ry), z: -dx * Math.sin(ry) + dz * Math.cos(ry), ry }), put = (bin, g, dx, y, dz, c = STONE) => K.put(bin, g, { ...at(dx, dz), y: FLOOR + y, c }), w = 8.4, h = 7.6, hole = (k, y) => arch(0, 4 + k, y, 2.7, .6, 0, 1, .2);
    put('white', K.plate(rect(-w / 2, 0, w / 2, h), [hole(0, .02)], 1.2, 7), 0, 0, .9, WHITE); put('carve', K.plate(rect(-w / 2 + .5, 1.9, w / 2 - .5, h - .5), [hole(.7, 1.92)], .1), 0, 0, .99, 0xf3e6cf); put('carve', K.plate(rect(-2.9, 1.9, 2.9, 6.3), [arch(0, 4.5, 1.92, 2.7, .62, 9, .8)], .1), 0, 0, 1.06, 0xfff6e6); for (const k of [-1, 1]) put('zellige', K.box(1.9, 1.85, .1), k * 3.15, 0, .94); put('glass', new THREE.PlaneGeometry(5, 5.4).translate(0, 2.7, 0), 0, 0, .06);
    put('wood', K.box(w - .2, .7, .5), 0, h - .7, 1, WOOD); put('white', K.box(w + .4, .25, 2.6), 0, h, .1, WHITE); const q = (p, uv) => quad('tile', p.map(([dx, y, dz]) => { const t = at(dx, dz); return [t.x, FLOOR + y, t.z]; }), uv), W = w / 2 + .5; q([[-W, h + .2, 1.9], [W, h + .2, 1.9], [W - .4, h + 1, .8], [-W + .4, h + 1, .8]], [[0, 0], [9.4, 0], [9, 1.3], [.4, 1.3]]); for (const k of [-1, 1]) q([[k * W, h + .2, 1.9], [k * W, h + .2, -1.2], [k * (W - .4), h + 1, -1.2], [k * (W - .4), h + 1, .8]], [[0, 0], [3.1, 0], [3.1, .9], [1.1, .9]]); put('white', K.box(w, .95, 2), 0, h + .2, -.3, WHITE);
  }
  // fountain pavilions at the two ends: tiled pillars, carved wood, a pointed green roof, an eight-sided bench with a marble bowl
  yield; for (const s of [-1, 1]) { yield; 
    const c = s * (V - 2.7), w = 5.6, d = 5.2; for (const a of [-1, 1]) { for (const o of [0, 1]) for (const [dx, dv] of [[0, 0], [.5, 0], [0, .5]]) { const x = a * (w / 2 - .25 - dx), v = s * (V - (o ? .35 : d - .25) + (o ? -dv : dv)); K.put('zellige', round([[0, 0], [.2, 0], [.2, 2.5], [0, 2.5]], 10, .2), { x, y: FLOOR, z: -v }); K.put('white', K.lathe([[0, 2.5], [.19, 2.5], [.34, 3], [.34, 3.1], [0, 3.1]], 8), { x, y: FLOOR, z: -v, c: 0xe9dcc2 }); } }
    const open = arch(0, 3.9, 3.1, 3.3, .62, 6, .9); for (const [x, v, ry, l] of [[0, s * (V - d), s > 0 ? 0 : PI, w], [-w / 2, c, -PI / 2, d], [w / 2, c, PI / 2, d]]) K.put('wood', K.plate([[-l / 2, 3.1], ...open.slice().reverse().map(([a, y]) => [a * (l / w), y]), [l / 2, 3.1], [l / 2, 6], [-l / 2, 6]], [], .35), { x, y: FLOOR, z: -v, ry, c: RED });
    for (const [x0, x1, v0, v1] of [[-w / 2 - .1, w / 2 + .1, s * (V - d - .12), s * (V - d)], [-w / 2 - .12, -w / 2, s * (V - d), s * V], [w / 2, w / 2 + .12, s * (V - d), s * V]]) bx('wood', x0, x1, v0, v1, FLOOR + 5.2, FLOOR + 6, 0x7a3c2a); bx('white', -w / 2 - .35, w / 2 + .35, s * (V - d - .35), s * V, FLOOR + 6, FLOOR + 6.16, WHITE);
    const y = FLOOR + 6.16, A = [0, y + 2.3, -c], P = [[-w / 2 - .5, s * (V - d - .5)], [w / 2 + .5, s * (V - d - .5)], [w / 2 + .5, s * (V + .2)], [-w / 2 - .5, s * (V + .2)]]; P.forEach((p, i) => { const q = P[(i + 1) % 4], L = Math.hypot(p[0] - q[0], p[1] - q[1]); quad('tile', [[p[0], y, -p[1]], [q[0], y, -q[1]], A, A], [[0, 0], [L, 0], [L / 2, 3.8], [L / 2, 3.8]]); }); K.put('metal', K.lathe([[0, 0], [.16, .1], [.05, .35], [.12, .5], [0, .9]], 8), { y: y + 2.25, z: -c, c: 0xc79a4a });
    K.put('zellige', round([[1.55, 0], [1.9, 0], [1.9, .5], [1.55, .5], [1.55, 0]], 8, 1.9).rotateY(PI / 8), { y: FLOOR, z: -c }); K.put('glass2', new THREE.CircleGeometry(1.2, 8).rotateX(-PI / 2), { y: FLOOR + .26, z: -c, c: 0x6fa3ab }); K.put('white', K.lathe([[0, 0], [.22, 0], [.1, .2], [.13, .7], [.1, .9], [.62, 1.08], [.66, 1.18], [.12, 1.12], [.06, 1.5], [0, 1.55]], 14), { y: FLOOR, z: -c, c: 0xf4f0e6 });
  }

  // --- forecourt: two terraces with steps, lawns, hedges, lanterns
  yield; bx('pave', -43, -28.2, -25, 31, -1.6, .1); yield; for (const [v0, v1] of [[-27.5, -19.6], [-15.4, -4.2], [3.2, 35.8]]) { yield; bx('grass', -33.2, -28.35, v0, v1, -1, .22); bx('stone', -33.45, -33.2, v0, v1, -1, .3, 0xe8d6b6); for (const v of [v0, v1]) bx('stone', -33.4, -28.4, v - .12, v + .12, -1, .3, 0xe8d6b6); }
  yield; for (let i = 0; i < 4; i++) { yield; bx('pave', -43 - (i + 1) * .55, -43 - i * .55, -6, 29.5, -1.6, .1 - (i + 1) * .12); bx('pave', -59 - (i + 1) * .5, -59 - i * .5, 18, 28.6, -1.8, -.4 - (i + 1) * .13); bx('pave', -59 - (i + 1) * .5, -59 - i * .5, -6, 5.4, -1.8, -.4 - (i + 1) * .13); }
  yield; bx('pave', -59, -45, -6, 28.6, -1.8, -.4, 0xfff4e4); yield; bx('stone', -64.4, -48.2, 6, 17.5, -1.8, -.22, 0xe8d6b6); yield; bx('grass', -64.1, -48.5, 6.3, 17.2, -1, -.16);
  yield; const shrubs = []; yield; for (const [v0, v1] of [[-26.5, -20.5], [-14.6, -5], [4.2, 35]]) for (let v = v0; v <= v1; v += 2.9) shrubs.push([-31.6 - hash(v) * .7, .1, -v, .62 + hash(v, 2) * .25, .6 + hash(v, 3) * .25, hash(v, 4) * 6]); yield; for (let i = 0; i < 9; i++) shrubs.push([-50 - i * 1.6, -.2, -7.1, .5, .5, i]), shrubs.push([-50 - i * 1.6, -.2, -16.4, .5, .5, i]);
  yield; const bush = new THREE.SphereGeometry(1, 16, 10), bp = bush.attributes.position; yield; for (let i = 0; i < bp.count; i++) { yield; const k = 1 + .05 * Math.sin(bp.getX(i) * 9) * Math.cos(bp.getY(i) * 8 + bp.getZ(i) * 9); bp.setXYZ(i, bp.getX(i) * k, bp.getY(i) * k + .55, bp.getZ(i) * k); } yield; bush.computeVertexNormals();
  yield; S.many(bush, S.mat({ vertexColors: false, color: 0x3f6330 }, GLOW.grass), 'shrubs', shrubs, 1);
  yield; for (const [u, v] of LAMPS) { yield; K.put('metal', K.lathe([[0, 0], [.16, 0], [.16, .5], [.06, .7], [.05, 3.5], [.14, 3.6], [0, 3.6]], 8), { x: u, y: u < -58 ? -.4 : -.4, z: -v, c: 0x24302b }); K.put('metal', new THREE.ConeGeometry(.3, .35, 6), { x: u, y: 3.95, z: -v, c: 0x24302b }); }
  yield; const bulb = []; yield; for (const [u, v] of LAMPS) bulb.push(new THREE.CylinderGeometry(.2, .13, .5, 6).translate(u, 3.5, -v)); yield; for (const g of bulb) S.lamp(g, 0xffd9a0, 1.6);

  // --- materials
  yield; const T = textures(THREE), M = { white: S.mat({}, GLOW.white), stone: S.mat({ map: T.stone }, GLOW.stone), carve: S.mat({ map: T.carve }, GLOW.stone), tile: S.mat({ map: T.tile, roughness: .5, side: two }, GLOW.tile), wood: S.mat({}, GLOW.wood), glass: S.mat({ map: T.glass, roughness: .3 }, GLOW.glass), zellige: S.mat({ map: T.zellige, roughness: .4 }, GLOW.zellige), floor: S.mat({ map: T.floor, roughness: .35 }, GLOW.floor), pave: S.mat({ map: T.pave }, GLOW.floor), grass: S.mat({ map: T.grass }, GLOW.grass), roof: S.mat({}, GLOW.tile), metal: S.mat({ roughness: .5, metalness: .2 }, GLOW.tile), glass2: S.mat({ roughness: .15 }, GLOW.tile) };
  yield; for (const bin of Object.keys(K.bins)) S.add(K.done(bin), M[bin], bin, ['white', 'stone', 'tile', 'wood'].includes(bin));
  yield; { yield; const k = kit(THREE); yield; k.put('c', k.box(.3, 1.15, .14), { z: .1 }); yield; k.put('c', k.box(.3, .8, .16), { y: .35, z: .24 }); yield; k.put('c', k.box(.34, .4, .18), { y: .75, z: .38 }); yield; const g = k.done('c'); yield; S.many(g, S.mat({}, GLOW.white), 'corbels', corbels.map(c => c[6] ? c : [...c, [.95, .94, .9]])); }
  yield; S.many(new THREE.PlaneGeometry(.95, 2.3).translate(0, 1.15, 0), S.mat({ map: T.win, vertexColors: false }, GLOW.win), 'windows', windows);
  yield; S.update({}); return { group: S.g, update: S.update };
}
