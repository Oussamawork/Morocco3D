// The Chellah: Marinid enclosure, main gate, sanctuary with its minarets, the Roman town and the gardens.
// Metres, x = east, y = height above the sea, z = south, from -6.8216, 34.0062. Walls, towers and tombs stand on their mapped outlines (OpenStreetMap, ODbL).
import { kit, stage, canvas } from './hassan.js';
import { sheet, palms, mix, clamp } from './shapes.js';
import { ground, WALL, WALK, PATHS, TOMBS, YARDS, WOODS, LAMPS, within, off } from './chellah-far.js';
export { ground, WALL };
const TAU = Math.PI * 2, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };

// towers as [east, north, width, depth, angle of the wall]
const TOWERS = [[10.5, -59.5, 5.2, 4.4, 14], [55.4, -47.9, 5.2, 3.4, 14], [97.4, -37, 5.1, 4.8, 35], [155.9, 42.9, 4.7, 4.2, 54], [184.1, 81.7, 5.2, 4.2, 54], [211, 119.8, 5.1, 4.8, 53], [180.1, 151.5, 4.5, 4.2, 135], [149.2, 182.8, 5.7, 5.6, 135], [116.9, 214.3, 4.5, 3.6, 135], [85, 245.2, 5, 4.6, 170], [42.5, 230.3, 4.8, 3.4, 27], [2.6, 209.5, 4.9, 3.6, 28], [-36.5, 188.7, 4.3, 3.6, 28], [-75.8, 168.1, 4.6, 3.8, 33], [-115.4, 143.8, 4.5, 3.6, 31], [-153, 121, 4.8, 4.4, 38], [-185.4, 92.3, 5.8, 5.3, 39], [-108.2, 32.6, 4.2, 3.4, 141], [-79, 9.4, 4.1, 4.1, 142], [-49.9, -13.2, 4.2, 4.1, 142], [-20.4, -35.8, 4.2, 3.8, 142]];
const GATE = { at: [-147, 64.6], face: 218 };   // middle of the front, and the compass direction it faces

const EARTH = 'vec3(1.,.66,.4)*(.14+.5*exp(-vMapUv.y*2.6))', STONE = 'vec3(1.,.7,.42)*(.2+.62*exp(-max(vLoc.y,0.)/7.))';
const rgb = (c, k) => `rgb(${c.map(v => Math.round(Math.min(255, v * k))).join()})`, rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// --- paint: rammed earth, cut stone, carved stone
const pise = THREE => canvas(THREE, 512, 512, (g, w) => {   // lifts of 80 cm, putlog holes, streaks where the rain runs down
  for (let j = 0; j < 10; j++) { g.fillStyle = rgb([210, 170, 136], .95 + hash(j, 2) * .1); g.fillRect(0, j * 51.2, w, 52); }
  for (let i = 0; i < 4200; i++) { g.fillStyle = ['rgba(120,70,46,.08)', 'rgba(250,218,184,.12)', 'rgba(170,100,70,.09)'][i % 3]; g.fillRect(hash(i, 1) * w, hash(i, 2) * w, 3 + hash(i, 3) * 22, 2 + hash(i, 4) * 6); }
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(110,70,48,${.03 + hash(i, 8) * .05})`; g.fillRect(hash(i, 5) * w, hash(i, 6) * w * .5, 4 + hash(i, 7) * 14, w * (.2 + hash(i, 9) * .4)); }
  g.fillStyle = 'rgba(110,70,48,.22)'; for (let j = 0; j < 10; j++) g.fillRect(0, j * 51.2, w, 2); g.fillStyle = 'rgba(70,40,24,.8)'; for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) g.fillRect(18 + i * 102 + j % 2 * 51, 26 + j * 102.4, 7, 7);
}, [8, 8]);
const ashlar = (THREE, base, rows, cols, worn) => canvas(THREE, 512, 512, (g, W) => {
  const h = W / rows; for (let j = 0; j < rows; j++) { const n = cols + (hash(j, 9) > .5 ? 1 : 0), w = W / n, o = hash(j, 5) * w; for (let i = -1; i < n; i++) { const t = hash((i + n) % n, j + 40); g.fillStyle = rgb([base[0], base[1] * (.98 + t * .05), base[2] * (.95 + t * .1)], 1 + (hash((i + n) % n, j) - .5) * worn); g.fillRect(i * w + o, j * h, w + 1, h + 1); g.fillStyle = 'rgba(66,40,24,.42)'; g.fillRect(i * w + o, j * h, 1.6, h); } g.fillStyle = 'rgba(66,40,24,.42)'; g.fillRect(0, j * h, W, 1.6); }
  for (let i = 0; i < 3000; i++) { g.fillStyle = i % 2 ? 'rgba(60,34,18,.10)' : 'rgba(255,230,196,.08)'; g.fillRect(hash(i, 1) * W, hash(i, 2) * W, 2 + hash(i, 3) * 9, 1 + hash(i, 4) * 4); }
}, [6, 6]);
// scrolls and knots cut in low relief: light edge, dark ground
const carved = THREE => canvas(THREE, 256, 256, (g, W) => {
  g.fillStyle = '#a77c58'; g.fillRect(0, 0, W, W); const c = 32; for (const [d, col, lw] of [[2, '#5f3f28', 6], [0, '#d6ab80', 4]]) { g.strokeStyle = col; g.lineWidth = lw; for (let j = -1; j < 9; j++) for (let i = -1; i < 9; i++) { const x = i * c + d, y = j * c + d, f = (i + j) % 2 ? 1 : -1; g.beginPath(); g.arc(x + 16, y + 16, 12, f * .4, f * .4 + 4.4); g.stroke(); g.beginPath(); g.moveTo(x + 16, y + 16); g.quadraticCurveTo(x + 16 + 14 * f, y + 4, x + 32, y + 32); g.stroke(); } }
}, [1.5, 1.5]);

// --- shapes
// pointed horseshoe opening: throat t, widest w at height s, k = pointedness, n lobes a side (0 = smooth), going down to y0
function arch(cx, w, y0, s, { k = .62, n = 0, t = w * .86, lobe = 1 } = {}) {
  const R = w * k, c = R - w / 2, end = Math.acos(c / R), low = -Math.acos(clamp((t / 2 + c) / R, -1, 1)), N = n || 8, half = [], P = a => [R * Math.cos(a) - c, R * Math.sin(a)];
  for (let i = 0; i < N; i++) { const a = P(low + (end - low) * i / N), b = P(low + (end - low) * (i + 1) / N); half.push(a); if (n) { const dx = b[0] - a[0], dy = b[1] - a[1]; for (const q of [.7, 1.57, 2.44]) { const u = -Math.cos(q) / 2, v = Math.sin(q) * .5 * lobe; half.push([(a[0] + b[0]) / 2 + dx * u + dy * v, (a[1] + b[1]) / 2 + dy * u - dx * v]); } } }
  const right = half.map(p => [cx + Math.max(p[0], .01), s + p[1]]), left = half.map(p => [cx - Math.max(p[0], .01), s + p[1]]).reverse(); return [[cx + t / 2, y0], ...right, [cx, s + P(end)[1]], ...left, [cx - t / 2, y0]];
}
// what lies between two openings, or between an opening and a frame
const ring = (a, b) => [...a, ...[...b].reverse()];
// upright block on any outline [x, z] (seen from above, clockwise)
function prism(THREE, P, y0, y1, Q = P) {
  const p = [], n = [], u = []; let run = 0; const tri = (a, b, c) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], N = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(...N) || 1; for (const q of [a, b, c]) { p.push(q[0], q[1], q[2]); n.push(N[0] / l, N[1] / l, N[2] / l); u.push(q[3], q[4]); } };
  P.forEach((a, i) => { const j = (i + 1) % P.length, b = P[j], c = Q[j], d = Q[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); const A = [a[0], y0, a[1], run, y0], B = [b[0], y0, b[1], run + L, y0], C = [c[0], y1, c[1], run + L, y1], D = [d[0], y1, d[1], run, y1]; tri(A, B, C); tri(A, C, D); run += L; });
  for (let i = 1; i + 1 < Q.length; i++) { const f = (q, y) => [q[0], y, q[1], q[0], q[1]]; tri(f(Q[0], y1), f(Q[i], y1), f(Q[i + 1], y1)); tri(f(P[0], y0), f(P[i + 1], y0), f(P[i], y0)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return g;
}
// a pointed cap on a block, as on every wall and tower here
const merlon = (THREE, K, w = .92, h = .85, t = .6, up = .5) => { const b = prism(THREE, [[-w / 2, t / 2], [w / 2, t / 2], [w / 2, -t / 2], [-w / 2, -t / 2]], 0, h), a = w / 2 + .05, z = t / 2 + .05, c = prism(THREE, [[-a, z], [a, z], [a, -z], [-a, -z]], h, h + up, [[-.01, .01], [.01, .01], [.01, -.01], [-.01, -.01]]); K.put('merlon', b); K.put('merlon', c, { c: 0xf0d8c4 }); return K.done('merlon'); };

function walls(THREE, K, S, near, earth) {
  const T = .8, step = near ? 5 : 12, M = [];
  WALL.forEach((a0, k) => {
    const b0 = WALL[(k + 1) % 8], L0 = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]), de = (b0[0] - a0[0]) / L0, dn = (b0[1] - a0[1]) / L0, oe = -dn, on = de, HIGHT = k === 7 ? 8.1 : 6.6, gap = (GATE.at[0] - a0[0]) * de + (GATE.at[1] - a0[1]) * dn;   // o = outwards
    for (const [s0, s1] of k === 7 ? [[0, gap - 7], [gap + 7, L0]] : [[0, L0]]) {
      const L = s1 - s0, a = [a0[0] + de * s0, a0[1] + dn * s0], n = Math.max(1, Math.round(L / step)), rows = [[], [], [], []], tops = [];
      for (let i = 0; i <= n; i++) { const s = i / n * L, e = a[0] + de * s, m = a[1] + dn * s, y = ground(e, m) + HIGHT; tops.push(y); [[T, -10], [T, 0], [-T, 0], [-T, -10]].forEach(([o, d], j) => rows[j].push([e + oe * o, y + d, -(m + on * o), s, HIGHT + d + (j === 2 ? 1 : 0)])); }
      for (let j = 0; j < 3; j++) K.put('earth', sheet(THREE, [rows[j], rows[j + 1]], false), { c: j === 1 ? 0xd8c8ba : 0xffffff });
      const q = Math.floor(L / 1.3); if (near) for (let i = 0; i < q; i++) { const s = (i + .5) * L / q, f = s / L * n, u = Math.min(n - 1, Math.floor(f)), v = .95 + hash(i, k) * .08; M.push([a[0] + de * s + oe * .5, mix(tops[u], tops[u + 1], f - u) - .06, -(a[1] + dn * s + on * .5), 1, 1, Math.atan2(dn, de), [v, v, v]]); }
    }
  });
  TOWERS.forEach(([e, n, w, d, a], k) => {
    const r = a * Math.PI / 180, y = ground(e, n), h = 9.4 + hash(k) * .6; K.put('earth', K.box(w, h + 3, d).translate(0, -3, 0), { x: e, y, z: -n, ry: r, c: 0xf8efe8 });
    if (near) for (const [L, D, q] of [[w, d, 0], [d, w, 1]]) { const c = Math.max(3, Math.round(L / 1.35)); for (const s of [-1, 1]) for (let i = 0; i < c; i++) { const u = (i + .5) / c * L - L / 2, v = s * (D / 2 - .33), [x, z] = q ? [v, u] : [u, v]; M.push([e + x * Math.cos(r) + z * Math.sin(r), y + h - .04, -n - x * Math.sin(r) + z * Math.cos(r), .85, .95, r + q * Math.PI / 2, [1, .98, .96]]); } }
  });
  S.add(K.done('earth'), S.mat({ map: earth }, EARTH), 'enclosure'); if (M.length) S.many(merlon(THREE, K), S.mat({ map: earth }, 'vec3(1.,.66,.4)*.16'), 'merlons', M);
}

// main gate, 1339: two half-octagon towers that turn square at the top over corner niches, a horseshoe arch in two rings of lobes. x = right, z = outwards.
function gate(THREE, K, S, near, tex) {
  const put = (bin, g, o) => K.put(bin, g, o), IN = 2.55, W = 5.4, C = 1.65, F = 4.2, B = -4, H = 9.8;
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? IN : -IN - W, x1 = x0 + W, plan = (c, o = 0) => [[x0 - o, F + o - c], [x0 - o + c, F + o], [x1 + o - c, F + o], [x1 + o, F + o - c], [x1 + o, B], [x0 - o, B]], sq = o => [[x0 - o, F + o], [x1 + o, F + o], [x1 + o, B], [x0 - o, B]];
    put('stone', prism(THREE, plan(C), -2, 8.9)); put('stone', prism(THREE, plan(C, .1), 8.9, 9.08), { c: 0xf4e2d0 }); put('stone', prism(THREE, plan(C), 9.08, 10.3)); put('stone', prism(THREE, plan(C, .1), 10.3, 10.48), { c: 0xf4e2d0 });
    const n = near ? 8 : 3; for (let i = 0; i < n; i++) { const t = i / n, c = Math.max(.02, C * (1 - t ** 2.4)), y = 10.48 + t * 2, y1 = 10.48 + (i + 1) / n * 2; put('carved', prism(THREE, plan(c, .06), y, y1), { c: new THREE.Color().setScalar(1 - .35 * t) }); if (near) for (const q of [-1, 1]) for (let j = 0; j < 7 - i; j++) { const u = (j + .5) / (7 - i), cx = q < 0 ? x0 + c * u : x1 - c * u, cz = F - c + c * (q < 0 ? u : u); put('stone', K.box(.13, y1 - y, .13), { x: cx, y, z: cz, ry: Math.PI / 4, c: j % 2 ? 0x9c7a62 : 0xe6cdb4 }); } }
    put('carved', prism(THREE, sq(.06), 12.48, 13.1)); put('stone', prism(THREE, sq(.14), 13.1, 13.65), { c: 0xf2dfcc });
    if (near) for (const [x, z, k] of [[x0 + .4, F - .4, 1], [x1 - .4, F - .4, 1], [(x0 + x1) / 2, F - .4, 1.12], [x0 + .4, .2, .95], [x1 - .4, .2, .95], [x0 + .4, B + .5, 1], [x1 - .4, B + .5, 1], [(x0 + x1) / 2, B + .5, 1]]) { const m = merlon(THREE, K, .95 * k, 1.3 * k, .95 * k, .75); put('stone', m, { x, y: 13.65, z, c: 0xf0d6c0 }); }
    if (near) { for (const z of [F - 2.8, 0]) put('dark', K.box(.05, .7, .16), { x: s * IN, y: 9.3, z }); put('dark', K.box(.16, .7, .05), { x: (x0 + x1) / 2, y: 9.3, z: F }); // panels in the square head
      put('stone', K.plate(rect(-.95, 10.75, .95, 12.6), [arch(0, 1.3, 10.95, 11.6, { n: 4 })], .1), { x: (x0 + x1) / 2, z: F + .12, c: 0xf2dcc6 }); for (const q of [-1, 1]) put('stone', new THREE.TorusGeometry(.3, .06, 5, 14).toNonIndexed(), { x: (x0 + x1) / 2 + q * 1.35, y: 12.4, z: F + .08, c: 0xf2dcc6 }); }
  }
  // curtain with the portal
  const hole = arch(0, 3.4, -.5, 3.2, { t: 2.8 }), pl = (o, h, d, z, c = 0xffffff, bin = 'stone') => put(bin, K.plate(o, h, d, 6), { z, c });
  pl(rect(-IN, -.6, IN, H), [hole], 1.4, 0); pl(rect(-IN, 8.1, IN, 8.3), [], .3, .16, 0xf4e2d0); pl(rect(-IN, H - .3, IN, H), [], .5, .2, 0xf4e2d0); pl(rect(-IN + .05, 8.3, IN - .05, H - .3), [], .1, .07, 0xffffff, 'carved');
  pl(ring([[IN - .1, 2.4], [IN - .1, 8.05], [.1 - IN, 8.05], [.1 - IN, 2.4]], arch(0, 4.5, 2.4, 3.5, { k: .7, t: 4.2 })), [], .1, .06, 0xfff4ea, 'carved');
  if (near) {
    pl(ring(arch(0, 4.95, 2.4, 3.5, { k: .7, n: 13, t: 4.7, lobe: 1.2 }), arch(0, 4.55, 2.4, 3.45, { k: .7, t: 4.3 })), [], .16, .2, 0xf6dfc8); pl(ring(arch(0, 4.5, 2.4, 3.45, { k: .7, n: 11, t: 4.2, lobe: 1.2 }), arch(0, 4.02, 2.4, 3.35, { k: .66, t: 3.7 })), [], .16, .14, 0xd9b797); pl(ring(arch(0, 4.02, 2.4, 3.35, { k: .66, t: 3.7 }), arch(0, 3.42, 2.4, 3.2, { t: 2.82 })), [], .1, .09, 0xf0d8c0);
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const a = -.35 + i * .19, R = 2.35, c = .4; put('dark', K.box(.5, .025, .02).rotateZ(s > 0 ? a : Math.PI - a), { x: s * (R * Math.cos(a) - c), y: 3.25 + R * Math.sin(a), z: .1 }); }   // joints of the arch stones
    for (const s of [-1, 1]) { put('marble', K.lathe([[0, 0], [.14, 0], [.14, .12], [.09, .18], [.085, 2], [.16, 2.25], [.16, 2.4], [0, 2.4]], 8), { x: s * 2.36, y: 5.7, z: .3, c: 0xe9e2d6 }); put('stone', K.box(.5, .5, .7), { x: s * 2.3, y: 8.3, z: .35, c: 0xe6ccb2 }); }
    put('stone', new THREE.TorusGeometry(.2, .06, 5, 12).toNonIndexed(), { y: 7.55, z: .14, c: 0xf6dfc8 });
  }
  // gatehouse behind, with a bent passage; door leaves folded back
  const back = -11; for (const s of [-1, 1]) put('stone', K.box(4.1, H + .6, -B + 5.8), { x: s * 3.9, y: -1, z: (back - 1.4) / 2 }); put('stone', K.box(4, H - 6.4, -back - 1.4), { y: 6, z: (back - 1.4) / 2 }); put('stone', K.plate(rect(-5.95, -.6, 5.95, H - .4), [hole], .9), { z: back - .9, ry: Math.PI });
  if (near) { put('wood', K.box(.12, 4.6, 1.5), { x: 1.5, z: -2.2 }); put('wood', K.box(.12, 4.6, 1.5), { x: -1.5, z: -2.2 }); for (const [w, z] of [[11.9, back + .5]]) for (let i = 0; i < 9; i++) put('stone', merlon(THREE, K), { x: (i + .5) * w / 9 - w / 2, y: H - .4, z }); put('stone', K.plate(ring(arch(0, 4.4, 2.4, 3.4, { k: .66, n: 9 }), arch(0, 3.6, 2.4, 3.2, { t: 2.9 })), [], .12), { z: back - 1, ry: Math.PI, c: 0xf0d8c0 }); }
  // the small side door in the wall to the left
  put('stone', K.plate(arch(0, 2.5, -.4, 1.9, { k: .52, t: 2.3 }), [], .3), { x: -9.8, z: .95, c: 0xe9c3a2 }); put('wood', K.plate(arch(0, 1.9, -.4, 1.8, { k: .52, t: 1.8 }), [], .3), { x: -9.8, z: .99 });
  S.add(K.done('stone'), S.mat({ map: tex.stone }, STONE), 'gate', 1); S.add(K.done('carved'), S.mat({ map: tex.carved }, STONE), 'gate-carving', 1); if (near) { S.add(K.done('dark'), S.mat({ color: 0x2a1a12 }), 'gate-holes'); S.add(K.done('marble'), S.mat({ roughness: .6 }, STONE), 'gate-shafts'); } S.add(K.done('wood'), S.mat({ color: 0x5d2c18, roughness: .7 }, 'vec3(1.,.6,.3)*.25'), 'gate-doors');
}

// --- the sanctuary, on the measured plan by R. Prazeres (Wikimedia Commons), 1 unit there = 5.35 cm. x = north-east, z = south-east, origin at the north corner.
const PX = .0535, X = v => (v - 915) * PX, Z = v => (v - 72) * PX, YARD = 1.45;   // the south-west half lies higher
const HALL = 5.1, RUINS = 3.5;
// [x0, z0, x1, z1, height, 1 = brick]
const ROOMS = [[333, 72, 915, 84, HALL, 1], [80, 72, 306, 94, 4], [36, 626, 218, 643, 4], [316, 624, 401, 640, 4], [549, 624, 640, 640, 4], [627, 612, 720, 638, HALL, 1], [813, 612, 915, 638, HALL, 1], [720, 638, 732, 665, 4, 1], [801, 638, 813, 665, 4, 1], [720, 655, 813, 665, 4, 1], [889, 84, 915, 158, HALL, 1], [889, 174, 915, 612, HALL, 1],
  [641, 245, 655, 612, HALL, 1], [683, 84, 697, 180, HALL, 1], [641, 476, 752, 494, 4.6, 1], [781, 476, 889, 494, 4.6, 1], [690, 136, 754, 151, 4.2, 1], [783, 136, 862, 151, 4.2, 1], [850, 84, 862, 136, 4, 1],
  [229, 212, 340, 226, RUINS], [374, 212, 480, 226, RUINS], [229, 226, 243, 270, 3], [197, 266, 243, 280, 2.8], [197, 280, 210, 295, 2.6], [197, 312, 210, 400, 3.2], [476, 226, 488, 265, RUINS], [476, 263, 520, 277, RUINS], [507, 277, 520, 384, 4], [210, 384, 520, 400, 4], [516, 240, 655, 254, 3], [513, 96, 520, 240, 2.6],
  [210, 405, 222, 437, 3.6], [210, 472, 222, 507, 3.4], [222, 405, 303, 413, 3.6], [303, 405, 316, 437, 3.2], [303, 475, 316, 507, 3], [222, 494, 245, 507, 3], [281, 494, 303, 507, 3], [404, 412, 480, 420, 2.6], [480, 410, 488, 428, 2.4], [412, 490, 440, 500, 1.8], [488, 460, 498, 490, 2.2], [527, 400, 543, 428, 2.8], [527, 462, 543, 494, 2.5], [543, 478, 565, 494, 2.3], [600, 478, 641, 494, 2.8], [80, 360, 110, 375, 1.4], [135, 360, 155, 375, 1.6], [360, 494, 418, 507, 2.4], [330, 405, 342, 435, 2]];
function zellij(THREE, w, h, draw) { return canvas(THREE, w, h, (g, W, H) => { g.fillStyle = '#d9c39c'; g.fillRect(0, 0, W, H); draw(g, W, H); }); }
const GREEN = '#3f8f78', NIGHT = '#27333a', OCHRE = '#c08a4a';
const diamonds = (g, x0, y0, w, h, q, cols) => { let k = 0; for (let y = y0; y < y0 + h; y += q / 2) for (let x = x0 + (k++ % 2) * q / 2; x < x0 + w; x += q) { g.fillStyle = cols[Math.floor(hash(k % 4, x / q % 3 | 0) * cols.length)]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + q * .42, y + q * .42); g.lineTo(x, y + q * .84); g.lineTo(x - q * .42, y + q * .42); g.fill(); } };
// net of the Marinids: rows of pointed lozenges as holes in a plate
const LOZ = [[0, .5], [.16, .3], [.2, .2], [.42, .13], [.48, 0], [.35, -.12], [.31, -.24], [.13, -.33], [0, -.5]];
const net = (x0, x1, y0, y1, n, dy, skip = () => false) => { const out = [], px = (x1 - x0) / n, w = px * .78, h = dy * 1.66; for (let j = 0; y1 - h / 2 - j * dy - h / 2 > y0; j++) for (let i = 0; i < n + j % 2 - 1 + (j % 2 ? -1 : 1); i++) { const x = x0 + (i + (j % 2 ? 1 : .5)) * px, y = y1 - .04 - h / 2 - j * dy; if (skip(x, y - h / 2)) continue; out.push([...LOZ.map(q => [x + q[0] * w, y + q[1] * h]), ...LOZ.slice(1, -1).reverse().map(q => [x - q[0] * w, y + q[1] * h])]); } return out; };
const SHAFT = [[0, 0], [.09, 0], [.09, .06], [.055, .1], [.055, .86], [.1, .97], [.1, 1], [0, 1]];

function sanctuary(THREE, K, S, near, tex) {
  const put = K.put, solid = (b, h, y, bin, k = 0) => { // worn walls: cut into lengths with uneven tops
    const [x0, z0, x1, z1] = [X(b[0]), Z(b[1]), X(b[2]), Z(b[3])], w = x1 - x0, d = z1 - z0, along = w > d, L = Math.max(w, d), n = near ? Math.max(1, Math.round(L / 1.5)) : 1;
    for (let i = 0; i < n; i++) { const q = L / n, t = (i + .5) * q, e = near ? (hash(i * 3 + k, k) ** 3) * -.4 + .12 * Math.sin(i * .7 + k) : 0, c = .94 + hash(i, k + 9) * .06; put(bin, K.box(along ? q + .01 : w, h + e + 2.6, along ? d : q + .01), { x: along ? x0 + t : (x0 + x1) / 2, y: y - 2.6, z: along ? (z0 + z1) / 2 : z0 + t, c: new THREE.Color(c, c, c) }); } };
  ROOMS.forEach((r, i) => solid(r, r[4], r[5] ? 0 : YARD, r[5] ? 'brick' : 'stone', i));
  for (let i = 0; i < 20; i++) { const z = 84 + i * 28.5, x = 90 - (z - 84) * .084; if (z > 405 && z < 432) continue; solid([x - 9, z, x + 9, z + 28.6], 3.7 + .3 * Math.sin(i), YARD, 'stone', i + 60); }   // the slanting south-west wall
  // floors
  put('sand', K.box(X(641) - X(60), 3, Z(630) - Z(84)), { x: (X(641) + X(60)) / 2, y: YARD - 3, z: (Z(630) + Z(84)) / 2 }); put('tiles', K.box(X(900) - X(655), 3, Z(625) - Z(80)), { x: (X(900) + X(655)) / 2, y: -3, z: (Z(625) + Z(80)) / 2 });
  // the school's court: a long pool between two round shells, checkered tiles, low walls of the students' cells
  const cx = X(767), pz = Z(316); for (const [w, d, x, z] of [[2.9, .32, cx, pz - 3.15], [2.9, .32, cx, pz + 3.15], [.32, 6.6, cx - 1.3, pz], [.32, 6.6, cx + 1.3, pz]]) put('marble', K.box(w, .13, d), { x, z }); put('pool', new THREE.PlaneGeometry(2.3, 6).rotateX(-Math.PI / 2).toNonIndexed(), { x: cx, y: .05, z: pz });
  for (const s of [-1, 1]) { const z = pz + s * 4.75; put('marble', K.lathe([[0, .06], [.55, .07], [.78, .14], [.8, 0]], near ? 20 : 8), { x: cx, z }); put('zel', K.lathe([[.8, .05], [1.18, .05], [1.2, 0]], near ? 20 : 8), { x: cx, z }); put('marble', K.box(.3, .1, .9), { x: cx, z: pz + s * 3.7 }); }
  if (near) {
    const check = K.box(4.4, .03, 2.7); put('check', check, { x: cx, z: Z(455) }); put('check', K.box(4.4, .03, 1.7), { x: cx, z: Z(168) });
    for (const s of [0, 1]) for (let i = 0; i < 8; i++) { const z = 196 + i * 37.5; put('brick', K.box(1.9, .95 + hash(i, s) * .25, .42), { x: s ? X(868) : X(673), z: Z(z), c: 0xf4e6da }); if (i < 7) put('zelwall', K.box(.28, 1 + hash(i, s + 4) * .2, 1.05), { x: s ? X(847) : X(690), z: Z(z + 9) }); }
    const base = []; for (const x of [711, 823]) for (let i = 0; i < 7; i++) base.push([X(x), 0, Z(187 + i * 42), 1.5, .16, 0]); base.push([X(746), 0, Z(436), 1.5, 2.6, 0]); S.many(K.lathe(SHAFT, 8), S.mat({ color: 0xe9e2d4, vertexColors: false, roughness: .6 }, STONE), 'column-bases', base);
    for (const x of [735, 800]) { put('brick', K.box(1, 2.2, .9), { x: X(x), y: HALL - .4, z: Z(485) }); nest(THREE, K, X(x), HALL + 1.8, Z(485), .75, x); }
  }
  // the washing basin beside the mosque, and the mosque's brick arcades
  put('marble', K.box(3.5, .2, 3.7), { x: X(581), y: YARD, z: Z(318) }); put('water', K.box(2.9, .02, 3.1), { x: X(581), y: YARD + .2, z: Z(318) });
  if (near) { for (const z of [277, 328]) for (const [a, b] of [[210, 268], [268, 325], [325, 390], [390, 448], [448, 507]]) { const w = (b - a) * PX; put('stone', K.plate([[-w / 2, 2.9 + hash(a, z) * .7], [-w / 2, 0], ...arch(0, w * .74, 0, 1.6, { k: .56, t: w * .66 }).reverse(), [w / 2, 0], [w / 2, 2.9 + hash(b, z) * .7]].reverse(), [], .55), { x: X((a + b) / 2), y: YARD, z: Z(z) + .27, c: 0xf0dccb }); }
    const cols = [[541, 129], [563, 129], [604, 129], [626, 129], [541, 300], [541, 338], [620, 300], [620, 338], [415, 90]].map(([x, z], i) => [X(x), YARD, Z(z), 1.4, 1.5 + hash(i) * .9, 0]); S.many(K.lathe(SHAFT, 8), S.mat({ color: 0xe9e2d4, vertexColors: false, roughness: .6 }, STONE), 'columns', cols);
    for (const [x, z, l] of [[268, 147, 0], [270, 161, 0], [268, 182, 0], [437, 200, 1], [435, 177, 0], [130, 452, 0], [190, 494, 0], [136, 535, 0], [93, 559, 0], [545, 504, 0], [560, 521, 0], [558, 540, 0], [567, 461, 0], [567, 583, 0], [264, 586, 1]]) { put('marble', K.box(1.75, .14, .55), { x: X(x), y: YARD, z: Z(z), c: 0xe4d8c4 }); put('marble', prism(THREE, [[-.75, .2], [.75, .2], [.75, -.2], [-.75, -.2]], .14, .36, [[-.7, .02], [.7, .02], [.7, -.02], [-.7, -.02]]), { x: X(x), y: YARD, z: Z(z), c: l ? 0xffffff : 0xe4d8c4 }); }   // grave stones
    // way in from the garden: a smooth arch in a ring of lobes
    put('stone', K.plate(rect(-1.5, 0, 1.5, 4.3), [arch(0, 1.5, .02, 2, { t: 1.26 })], 1.5), { x: X(320), y: YARD, z: Z(66), ry: Math.PI }); put('stone', K.plate(ring(arch(0, 2.3, 1.7, 2.08, { n: 8, t: 2.1, lobe: 1.1 }), arch(0, 1.78, 1.7, 2.03, { t: 1.56 })), [], .12), { x: X(320), y: YARD, z: Z(66) - .1, ry: Math.PI, c: 0xf2dfcc });
    // tiled gateway between the graves and the school
    const g = (geo, bin, d = 0, c = 0xffffff) => put(bin, geo, { x: X(466) - d, y: YARD, z: Z(172), ry: -Math.PI / 2, c }), a = arch(0, 2, .02, 2.35, { t: 1.7 }); g(K.plate(rect(-2.1, 0, 2.1, 5), [a], 1.1), 'stone'); g(K.plate(ring([[1.6, 2.3], [1.6, 4.4], [-1.6, 4.4], [-1.6, 2.3]], arch(0, 2.7, 2.3, 2.45, { k: .6, t: 2.6 })), [], .05), 'zelwall', .05); g(K.box(3.3, .14, .16).translate(0, 4.45, 0), 'stone', .05, 0xf6e4d2); g(K.plate(ring(arch(0, 2.7, 2.1, 2.4, { t: 2.5 }), arch(0, 2.02, 2.1, 2.35, { t: 1.75 })), [], .1), 'stone', .08, 0xf2dcc6);
  }
  // stump of the mosque's own minaret
  put('stone', K.box(1.7, 7.4, 2), { x: X(168), y: YARD - 2, z: Z(383), c: 0xf0dfd0 }); if (near) nest(THREE, K, X(168), YARD + 5.4, Z(383), .9, 5);
  tomb(THREE, K, near); minaret(THREE, K, S, near);
  const M = (bin, o, f = STONE, name = bin, cast) => { if (K.bins[bin]) S.add(K.done(bin), S.mat(o, f), 'sanctuary-' + name, cast); };
  M('stone', { map: tex.stone }, STONE, 'stone', 1); M('brick', { map: tex.brick }, STONE, 'brick', 1); M('sand', { color: 0xc9a987 }, 'vec3(1.,.72,.44)*.16'); M('carved', { map: tex.carved }); M('marble', { color: 0xf0ebe0, roughness: .55 }); M('dark', { color: 0x2a1a12 }, 'vec3(.9,.45,.15)*.6'); M('water', { color: 0x4e8a86, roughness: .12 }, 'vec3(.4,.8,.8)*.2');
  const tile = (d, s) => canvas(THREE, 128, 128, d, s); M('tiles', { map: tile((g, w) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.fillStyle = rgb([205, 158, 128], .9 + hash(i, j) * .18); g.fillRect(i * 16, j * 16, 15, 15); } }, [2, 2]) }, 'vec3(1.,.72,.44)*.2'); M('check', { map: tile((g, w) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = (i + j) % 2 ? '#3a3431' : '#d09c74'; g.fillRect(i * 32, j * 32, 32, 32); } }, [1.1, 1.1]) }, 'vec3(1.,.72,.44)*.2');
  M('pool', { map: tile((g, w) => { g.fillStyle = '#3b7f76'; g.fillRect(0, 0, w, w); for (let j = 0; j < 24; j++) for (let i = 0; i < 9; i++) { g.fillStyle = (i + j) % 2 ? '#1f3f44' : '#a9c9bd'; g.fillRect(14 + i * 11, 8 + j * 4.7, 11, 4.7); } }), roughness: .12 }, 'vec3(.5,.9,.85)*.35');
  M('zelwall', { map: tile((g, w) => { g.fillStyle = '#e0c796'; g.fillRect(0, 0, w, w); diamonds(g, 0, 0, w, w, 16, [GREEN, NIGHT, OCHRE, NIGHT]); }, [.9, .9]), roughness: .45 }); M('zel', { color: 0x4d8c7a, roughness: .45 });
  M('lan', { map: zellij(THREE, 128, 320, (g, w, h) => { diamonds(g, 0, 0, w, h, 11, [GREEN, NIGHT, OCHRE, '#8fae9a']); diamonds(g, 24, 226, 80, 80, 11, [OCHRE, '#b06a3c']); g.fillStyle = GREEN; for (const y of [18, 62, 74]) g.fillRect(0, y, w, 7); g.fillStyle = '#efe2c4'; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(8 + i * 16, 42, 6, 0, TAU); g.fill(); } g.fillStyle = OCHRE; g.fillRect(28, 104, 72, 96); g.fillStyle = '#e6d6b0'; g.beginPath(); g.moveTo(38, 200); g.lineTo(38, 140); g.quadraticCurveTo(38, 120, 64, 108); g.quadraticCurveTo(90, 120, 90, 140); g.lineTo(90, 200); g.fill(); diamonds(g, 42, 132, 44, 62, 11, [GREEN, NIGHT]); }), roughness: .45 }, 'vec3(1.,.8,.55)*.55', 'lantern', 1);
  M('nest', { color: 0x5b4a37 }, 'vec3(1.,.7,.4)*.12'); M('bird', {}, 'vec3(1.,.85,.65)*.3');
}
// a stork's nest, with its owner standing on it
function nest(THREE, K, x, y, z, r, k) {
  K.put('nest', K.lathe([[0, 0], [r * .7, 0], [r, .35], [r * .98, .62], [r * .6, .55], [0, .5]], 9), { x, y, z, ry: k }); for (let i = 0; i < 16; i++) { const a = hash(i, k) * TAU, g = K.box(.05, .05, .7); g.rotateX(hash(k, i) - .5); K.put('nest', g, { x: x + Math.sin(a) * r * .8, y: y + .15 + hash(i, 3) * .4, z: z + Math.cos(a) * r * .8, ry: a + 1 }); }
  const b = (g, c, X = 0, Y = 0, Z = 0) => K.put('bird', (g.index ? g.toNonIndexed() : g).translate(X, Y, Z), { x, y: y + .5, z, ry: k * 1.7, c }); b(new THREE.SphereGeometry(.19, 7, 5).scale(1, .9, 1.7), 0xf4f1ea, 0, .72, 0); b(new THREE.ConeGeometry(.15, .5, 5).rotateX(-1.75), 0x20201f, 0, .7, -.36); b(K.box(.08, .42, .08).rotateX(.35), 0xf4f1ea, 0, .8, .22); b(new THREE.SphereGeometry(.085, 6, 4), 0xf4f1ea, 0, 1.24, .4); b(new THREE.ConeGeometry(.035, .32, 4).rotateX(1.75), 0xc8452b, 0, 1.2, .6); for (const s of [-.07, .07]) b(K.box(.03, .6, .03), 0xc8452b, s, 0, 0);
}
function minaret(THREE, K, S, near) {
  const W = 2.8, H = 10.7, x = X(889), z = Z(98), f = (r, d) => ({ x: x + Math.sin(r) * (W / 2 - d), z: z + Math.cos(r) * (W / 2 - d), ry: r }); K.put('stone', K.box(W - .1, H + 2, W - .1), { x, y: -2, z, c: near ? 0x8d705a : 0xf2dfcc });
  for (let q = 0; q < 4; q++) {
    const r = q * Math.PI / 2, y0 = 5.7, y1 = 10.15, w = .98;
    if (near) {
      K.put('stone', K.plate(rect(-W / 2, -2, W / 2, H), [rect(-w, y0, w, y1), rect(-.05, 4.2, .05, 4.7)], .16), { ...f(r, -.06), c: 0xf6e4d2 }); const tops = [-.49, .49].map(c => arch(c, .72, y0 + .02, 6.85, { k: .62, n: 5, t: .7 }));
      K.put('stone', K.plate(rect(-w, y0, w, y1), [...tops, ...net(-w + .04, w - .04, 6.9, y1 - .02, 5, .4, (a, b) => b < 7.42 + (Math.abs(Math.abs(a) - .49) < .3 ? .12 : 0))], .1), { ...f(r, .02), c: 0xf0d3b6 }); K.put('carved', K.box(w * 2, 1.75, .02).translate(0, y0, 0), { ...f(r, .045), c: 0xf6d2a6 }); for (const c of [-.49, .49]) K.put('dark', K.plate(arch(c, .2, 6.15, 6.75, { t: .18 }), [], .03), f(r, .02));
      for (const c of [-.94, 0, .94]) K.put('marble', K.lathe(SHAFT.map(([a, b]) => [a * .75, b * 1.15]), 6).translate(c, y0, 0), f(r, .02));
    }
    K.put('lan', new THREE.PlaneGeometry(1.5, 3.75).translate(0, H + 1.88, 0).toNonIndexed(), { x: x + Math.sin(r) * .75, z: z + Math.cos(r) * .75, ry: r });
  }
  K.put('stone', K.box(W + .24, .16, W + .24), { x, y: H, z, c: 0xf6e4d2 }); K.put('brick', K.box(1.36, .5, 1.36), { x, y: H + 3.7, z }); if (near) { for (const y of [2.72, 3.6]) K.put('zel', K.box(1.62, .1, 1.62), { x, y: H + y, z }); nest(THREE, K, x, H + 4.15, z, .95, 1); }
}
// tomb of the sultan Abu al-Hasan: its carved back is the finest wall of the Chellah
function tomb(THREE, K, near) {
  const W = 5.5, H = 8.5, cx = X(266), y = YARD - 2.3, z = Z(644), at = d => ({ x: cx, y, z: z - d }), p = (o, h, t, d, c = 0xffffff, bin = 'stone') => K.put(bin, K.plate(o, h, t), { ...at(d), c });
  p(rect(-W / 2, -1, W / 2, H - .1), [-1.35, 0, 1.35].map(c => rect(c - .14, 6.95, c + .14, 7.35)), 1.1, 0, 0xe2c8b0); for (const s of [-1, 1]) { K.put('stone', K.box(1, H - 1.2, 5.6), { x: cx + s * (W / 2 - .5), y: YARD - .8, z: z - 3.6 }); K.put('stone', K.box(.62, 6.2, .3), { x: cx + s * (W / 2 - .3), y: y - .4, z: z + .15, c: 0xe6cdb6 }); }
  if (!near) return;
  for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) K.put('stone', K.box(.56, .31, .1), { x: cx - 2.1 + (i + (j % 2) * .5) * .47, y: y + .1 + j * .345, z: z + .02 + hash(i, j) * .05, c: 0xd8bca2 });
  p(ring([[2.2, 2.55], [2.2, 6.75], [-2.2, 6.75], [-2.2, 2.55]], [[1.52, 2.55], [1.52, 6.35], [-1.52, 6.35], [-1.52, 2.55]]), [], .1, -.1, 0xf0d6be, 'carved'); p(rect(-1.52, 2.55, 1.52, 6.35), [], .03, -.02, 0xb58d70, 'carved');
  const A = [-1, 0, 1].map(c => arch(c, .86, 2.57, 3.75, { k: .72, n: 7, t: .84, lobe: 1.1 })); p(rect(-1.52, 2.55, 1.52, 6.35), [...A, ...net(-1.48, 1.48, 4.3, 6.3, 7, .3, (a, b) => b < 4.52)], .08, -.09, 0xf2d9c2);
  for (const c of [-1.5, -.5, .5, 1.5]) { K.put('marble', K.box(.24, .12, .16), { x: cx + c * .99, y: y + 3.6, z: z + .1 }); K.put('marble', K.lathe(SHAFT.map(([a, b]) => [a * .8, b * .5]), 6), { x: cx + c * .99, y: y + 4.05, z: z + .12 }); }
  for (const h of [6.82, 7.45, 7.9]) K.put('stone', K.box(W - .5, .08, .2), { x: cx, y: y + h, z: z + .06, c: 0xf6e4d2 }); for (let i = 0; i < 11; i++) { const x = -2.3 + i * .46; p(ring(rect(x - .23, 7.9, x + .23, 8.4), []), [arch(x, .36, 7.93, 8.12, { k: .7, t: .34, n: 3 })], .3, -.3, 0xf0d6be); if (i % 2) K.put('marble', K.box(.07, .38, .06), { x: cx + x, y: y + 7.5, z: z + .04 }); }
  K.put('stone', K.box(W + .1, .18, .7), { x: cx, y: y + 8.4, z: z + .05, c: 0xd9c0a8 }); for (const s of [-1, 1]) { K.put('stone', K.box(.5, .3, .5), { x: cx + s * 2.5, y: y + 5.8, z: z + .25, c: 0xf0d9c4 }); K.put('stone', K.box(.42, 1.5, .5), { x: cx + s * 2.52, y: y + 7.1, z: z + .25, c: 0xf0d9c4 }); K.put('stone', prism(THREE, [[-.1, .1], [.1, .1], [.1, -.1], [-.1, -.1]], 6.7, 7.1, [[-.25, .25], [.25, .25], [.25, -.25], [-.25, -.25]]), { x: cx + s * 2.52, y, z: z + .25 }); }
}

// --- Sala, the Roman town. a runs along the paved main street to the north-east, b to its left; the parts are placed from photographs and the satellite picture.
const TOWN = (a, b) => [75 + a * .79 - b * .613, 85 + a * .613 + b * .79], STREET = Math.atan2(.613, .79);
const FLOORS = [], FEET = [];   // feet of the Roman walls, for the shade painted on the ground
function town(THREE, K, S, near, tex) {
  FEET.length = FLOORS.length = 0;
  const M = [], ruin = (a0, b0, a1, b1, h, t = .6, k = 0) => { h *= h < 1.2 ? 1.4 : 1.12; FEET.push([TOWN(a0, b0), TOWN(a1, b1), t]); const L = Math.hypot(a1 - a0, b1 - b0), n = Math.max(1, Math.round(L / (near ? 1.3 : 6))), r = STREET + Math.atan2(b1 - b0, a1 - a0); for (let i = 0; i < n; i++) { if (h < 2 && hash(i * 7 + a0, b0 * 3) < .06) continue; const f = (i + .5) / n, [e, m] = TOWN(mix(a0, a1, f), mix(b0, b1, f)), q = hash(i + a0 * 3, b0 + k), y = h * (.86 + .22 * Math.sin((i + a0) * .55 + b0) + .14 * q) * (q < .07 ? .5 : 1), g = hash(i, b0 + a1), c = (.84 + hash(i, a0) * .2) * (1 - g * .12); K.put('stone', K.box(L / n + .03, y + 1, t * (.92 + q * .2)), { x: e, y: ground(e, m) - 1, z: -m, ry: r, c: new THREE.Color(c, c * (.98 + g * .05), c * (.94 + g * .2)) }); } };
  const room = (a0, b0, a1, b1, h) => { FLOORS.push([[a0, b0], [a1, b0], [a1, b1], [a0, b1]].flatMap(p => TOWN(...p))); ruin(a0, b0, a1, b0, h); ruin(a0, b1, a1, b1, h); ruin(a0, b0, a0, b1, h); ruin(a1, b0, a1, b1, h); };
  const pave = (a0, a1, w) => { const n = Math.ceil((a1 - a0) / 5), rows = []; for (let i = 0; i <= n; i++) { const a = mix(a0, a1, i / n), v = w(a); rows.push(Array.from({ length: 5 }, (_, j) => { const b = mix(v[0], v[1], j / 4), [e, m] = TOWN(a, b); return [e, ground(e, m) + .14, -m, a, b]; })); } K.put('slabs', sheet(THREE, rows, true)); };
  const column = (a, b, h) => { const [e, m] = TOWN(a, b); M.push([e, ground(e, m) - .1, -m, 1, h, hash(a, b) * 6, [1, .97 - hash(a) * .06, .9]]); };
  pave(0, 84, () => [-2.4, 2.4]); pave(84, 111, a => [-6 - (a - 84) * .1, 9 + (a - 84) * .16]);                                        // street and forum
  ruin(28, 5.6, 74, 5.6, 2.6, 1.1); ruin(28, 31, 74, 31, 1.3, .9); ruin(28, 5.6, 28, 31, 1.7, .9); ruin(74, 5.6, 74, 31, 1.5, .9); ruin(28, 18, 74, 18, 1, .8); for (const a of [40, 47.5, 55, 62]) ruin(a, 20, a, 31, 1, .7);   // capitol, 46 x 26 m, on two terraces
  for (let i = 0; i <= 9; i++) ruin(28.4 + i * 5.05, 2.9, 28.4 + i * 5.05, 5.4, 1.9, .7);                                             // nine vaulted shops under it
  if (near) for (const i of [1, 2, 5]) { const [e, m] = TOWN(30.9 + i * 5.05, 4.4), g = K.plate(ring([[2.2, 0], ...Array.from({ length: 9 }, (_, j) => [2.2 * Math.cos(j * Math.PI / 8), 2.2 * Math.sin(j * Math.PI / 8)]), [-2.2, 0]], [[1.75, 0], ...Array.from({ length: 9 }, (_, j) => [1.75 * Math.cos(j * Math.PI / 8), 1.75 * Math.sin(j * Math.PI / 8)]), [-1.75, 0]]), [], 2.4); K.put('stone', g, { x: e, y: ground(e, m) + .7, z: -m + .4, ry: STREET, c: 0xe8c8ae }); }
  for (let i = 0; i < 12; i++) if (hash(i, 71) > .2) column(29 + i * 4, 9.2, i === 8 ? 3.4 : .8 + hash(i, 5) * 1.3);
  for (const [a, b] of [[79, -4], [79, 4], [82.4, -4], [82.4, 4]]) { ruin(a - 1, b, a + 1, b, 1.5, 2); }                                 // footings of the triumphal arch
  ruin(86, 11.4, 110, 14.2, 2.2, .9); for (let i = 0; i < 8; i++) { const [e, m] = TOWN(87 + i * 2.8, 9 + i * .42); if (hash(i, 3) > .15) K.put('stone', K.box(.75, 1 + hash(i, 6) * .6, .75), { x: e, y: ground(e, m), z: -m, ry: STREET, c: i % 3 ? 0xf2d0b4 : 0xf4efe6 }); }   // forum wall with statue bases
  const steps = (a, b, w, n, along, up = .2) => { for (let i = 0; i < n; i++) { const [e, m] = TOWN(a + (along ? 0 : i * .42), b + (along ? i * .42 : 0)); K.put('stone', K.box(along ? w : .44, 1 + (i + 1) * up, along ? .44 : w), { x: e, y: ground(e, m) - 1, z: -m, ry: STREET, c: i % 2 ? 0xe9dcc8 : 0xfff4e2 }); } };
  steps(76.4, 3.2, 3.6, 7, 1); steps(25.6, 3.2, 2.6, 6, 1); steps(84, 0, 4.8, 3, 0, .13); steps(36, -3.6, 3, 4, 1, .16); for (let i = 0; i < 9; i++) if (i !== 4) column(86.5 + i * 2.7, -6.6, .5 + hash(i, 44) * 1.5);   // flights up to the temple terrace; the forum's porch
  room(40, -22, 72, -4, 1.1); ruin(61, -22, 61, -4, 1); for (let i = 0; i < 6; i++) for (const b of [-9.5, -16.5]) column(43 + i * 3.2, b, .7 + hash(i, b) * 1.5);   // curia and basilica, 32 x 19 m
  room(85, -16, 109, -9, 1.3); for (let i = 1; i < 6; i++) ruin(85 + i * 4, -16, 85 + i * 4, -9, 1.1);                                // six lower shops
  room(4, -21, 24, -5, 1.4); ruin(4, -13, 24, -13, 1.2); ruin(11, -21, 11, -5, 1.2); ruin(18, -13, 18, -5, 1.2);                     // baths
  for (const [a0, b0, a1, b1] of [[-4, 6, 8, 15], [8, 6, 20, 15], [-2, 17, 9, 28], [11, 17, 24, 30], [30, 34, 44, 44], [48, 34, 66, 45], [80, 18, 94, 27]]) { room(a0, b0, a1, b1, .75); if (near) { ruin((a0 + a1) / 2, b0, (a0 + a1) / 2, b1, .6); ruin(a0, (b0 + b1) / 2, (a0 + a1) / 2, (b0 + b1) / 2, .55); } }
  { const [e, m] = TOWN(25, 8.5); K.put('stone', K.lathe([[1.9, -.6], [2.6, -.6], [2.6, .8], [1.9, .8], [1.9, -.6]], 8), { x: e, y: ground(e, m), z: -m }); }   // eight-sided fountain
  if (near) for (let i = 0; i < 90; i++) { const [e, m] = TOWN(-6 + hash(i, 1) * 116, -22 + hash(i, 2) * 56), k = .2 + hash(i, 3) ** 2 * .5; K.put('stone', K.box(k * 1.5, k, k), { x: e, y: ground(e, m) - .1, z: -m, ry: hash(i, 4) * 6 }); }   // fallen blocks
  S.add(K.done('stone'), S.mat({ map: tex.blocks }, 'vec3(1.,.72,.44)*.22'), 'town'); S.many(K.lathe([[0, 0], [.78, 0], [.78, .06], [.58, .1], [.53, 1], [0, 1]], near ? 14 : 7), S.mat({ map: tex.blocks, vertexColors: false }, 'vec3(1.,.72,.44)*.3'), 'town-columns', M);
  const slabs = canvas(THREE, 256, 256, (g, W) => { g.fillStyle = '#7f8a5c'; g.fillRect(0, 0, W, W); for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) { const k = .86 + hash(i, j) * .24, x = i * 42.7 + (j % 2) * 20, y = j * 36.6, t = hash(j, i + 5); for (const o of [0, -W]) { g.fillStyle = rgb(t > .75 ? [186, 160, 134] : [158, 154, 144], k); g.beginPath(); g.moveTo(x + o + 3 + t * 5, y + 2); g.lineTo(x + o + 39 - t * 4, y + 3 + t * 3); g.lineTo(x + o + 40, y + 31 - t * 4); g.lineTo(x + o + 20, y + 35); g.lineTo(x + o + 2, y + 32 - t * 3); g.fill(); } } }, [5, 5]);
  S.add(K.done('slabs'), S.lay({ map: slabs }, 'vec3(1.,.76,.5)*.14'), 'paving').renderOrder = -1.9;
}

// --- the ground inside the walls and round them: painted from the mapped paths and yards, soft at its edge, so that it runs into the satellite picture
const CARS = [-360, 33, -360, 26, -318, 28, -297, 30, -260, 36, -238, 42, -262, 62, -283, 77, -326, 66], FIELD = [[-10, -26], [70, -27], [114, -20], [118, 26], [96, 46], [20, 48], [-8, 32]].map(p => TOWN(...p)), LOOP = [-264, 20, -243, 24, -204, 39, -172, 53, -166, 53, -160, 49, -158, 44, -161, 35, -167, 32, -212, 29, -243, 23.4];
const ROWS = [[34.5, -352, -262], [44.5, -345, -250], [50, -340, -250], [60, -328, -264]];   // car park: [north, from, to]
function land(THREE, K, S, near) {
  const draw = (e0, n0, W, H, s) => (g, w, h) => {
    const line = (q, d, c, a = 1) => { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = d; g.beginPath(); for (let i = 0; i < q.length; i += 2) g[i ? 'lineTo' : 'moveTo'](q[i], q[i + 1]); g.stroke(); g.globalAlpha = 1; }, area = (q, c, soft = 0, a = 1) => { g.fillStyle = c; g.globalAlpha = a; g.beginPath(); for (let i = 0; i < q.length; i += 2) g[i ? 'lineTo' : 'moveTo'](q[i], q[i + 1]); g.closePath(); g.fill(); g.globalAlpha = 1; for (let i = 1; i <= soft; i++) line([...q, q[0], q[1]], i * 2.2, c, a * .35); };
    const blots = (n, from, to, cols, a, k = 0, ok) => { g.globalAlpha = a; for (let i = 0; i < n; i++) { const e = e0 + hash(i, k + 1) * W, m = n0 + hash(i, k + 2) * H; if (ok && !ok(e, m)) continue; g.fillStyle = cols[i % cols.length]; const q = mix(from, to, hash(i, k + 3)); g.beginPath(); g.ellipse(e, m, q, q * (.4 + hash(i, k + 4) * .5), hash(i, k + 5) * 3, 0, TAU); g.fill(); } g.globalAlpha = 1; };
    const ring = [...WALL.flat(), ...WALL[0]], M = W * H / 182400, field = FIELD.flat(), P = PATHS.length; g.setTransform(s, 0, 0, -s, -e0 * s, (n0 + H) * s); g.lineJoin = g.lineCap = 'round';
    g.fillStyle = '#62773f'; g.fillRect(e0, n0, W, H); blots(1500 * M, 2, 8, ['#5b7038', '#84884a', '#627a3c', '#978f58'], .22);
    for (const q of WOODS) area(q, '#49522c', 3, .75); area(field, '#a59a68', 5, .8); blots(900 * M, 1, 4.5, ['#8b8c4e', '#c0ad80', '#a08a5e', '#748044'], .35, 10, (e, m) => within(field, e, m));
    line(ring, 15, '#98865c', .28); line(ring, 9, '#b39a70', .55); area([84, 50, 124, 112, 172, 76, 130, 12, 90, 22], '#b8a078', 3, .6);
    YARDS.forEach((q, i) => area(q, i === 5 ? '#d2c3a6' : '#d9cdb5', 1)); g.save(); g.beginPath(); for (const k of [0, 5]) YARDS[k].forEach((v, i, q) => i % 2 || g[i ? 'lineTo' : 'moveTo'](v, q[i + 1])); g.clip(); for (let i = -80; i < 130; i += 2.4) { line([-270, i - 78, -130, i + 32], .14, '#9a876a', .55); line([-270 + i * 1.3, 120, -170 + i * 1.3, -7], .14, '#9a876a', .55); } g.restore();
    line(LOOP, 8.4, '#e4dccb'); line(LOOP, 7.4, '#8a867e');
    for (const q of FLOORS) area(q, '#b7a583', 0, .75);
    g.save(); g.beginPath(); g.rect(e0, n0, W, H); FIELD.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.closePath(); g.clip('evenodd');   // the paths end at the ruins
    PATHS.forEach(([d, ...q], i) => { line(q, d + 1.1, i < P - 4 ? '#8d7a55' : '#8f8257', .6); line(q, d, i < P - 4 ? '#ceb490' : '#c0a67d'); }); g.restore();
    area(CARS, '#918d85', 1); line([...CARS, CARS[0], CARS[1]], .5, '#e6dfcf'); for (const [n, a, b] of ROWS) for (let e = a; e <= b; e += 2.7) if (within(CARS, e, n - 2) && within(CARS, e, n + 2)) line([e, n - 2.4, e, n + 2.4], .16, '#f1ece0');
    for (const [a, b, t] of FEET) line([a[0] + .5, a[1] - .5, b[0] + .5, b[1] - .5], t + 1.5, '#3a2f1c', .3); for (const [e, n, d] of TOMBS) { g.globalAlpha = .6; g.fillStyle = '#cfc0a0'; g.beginPath(); g.arc(e, n, d * .5 + 3, 0, TAU); g.fill(); }
    blots(9000 * M, .15, .6, ['#3f4a22', '#c9bd8c', '#8c9a55', '#6a5b3a'], .3, 20);
    // soft edge: a tiny picture of the outline, drawn large
    const m = document.createElement('canvas'), R = 10, o = 40; m.width = (W + o * 2) / R; m.height = (H + o * 2) / R; const c = m.getContext('2d'); c.setTransform(1 / R, 0, 0, -1 / R, (o - e0) / R, (n0 + H + o) / R); c.lineJoin = c.lineCap = 'round';
    for (const [q, d, closed] of [[WALL.flat(), 56, 1], [YARDS[5], 9, 1], [CARS, 7, 1], [LOOP, 16], [[-236, 32, -262, 42], 26]]) { c.lineWidth = d; c.beginPath(); for (let i = 0; i < q.length; i += 2) c[i ? 'lineTo' : 'moveTo'](q[i], q[i + 1]); if (closed) { c.closePath(); c.fill(); } c.stroke(); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.imageSmoothingQuality = 'high'; g.drawImage(m, -o * s, -o * s, (W + o * 2) * s, (H + o * 2) * s); g.globalCompositeOperation = 'source-over';
  };
  for (const [e0, n0, W, H, s] of [[-240, -100, 480, 380, near ? 4 : 2], [-380, 0, 140, 100, near ? 5 : 2]]) {
    const t = near ? 10 : 20, rows = []; for (let n = n0; n <= n0 + H; n += t) rows.push(Array.from({ length: W / t + 1 }, (_, i) => { const e = e0 + i * t; return [e, ground(e, n) + .07, -n, (e - e0) / W, (n - n0) / H]; }));
    K.put('land' + e0, sheet(THREE, rows, false)); S.add(K.done('land' + e0), S.lay({ map: canvas(THREE, W * s, H * s, draw(e0, n0, W, H, s)), }, 'vec3(1.,.85,.6)*.05', 1), 'land').renderOrder = -2;
  }
  // parked cars, and lanterns on the walk and in front of the gate
  const cars = [], posts = []; for (const [n, a, b] of ROWS) for (let e = a + 1.35, i = 0; e < b; e += 2.7, i++) if (hash(i, n) < (near ? .5 : .3) && within(CARS, e - 1.4, n - 2.6) && within(CARS, e + 1.4, n + 2.6)) cars.push([e, ground(e, n) + .1, -n, 1, 1, Math.PI / 2 * (hash(i, n + 1) > .5 ? 1 : -1), [[.92, .92, .9], [.3, .32, .35], [.62, .64, .66], [.55, .12, .1], [.14, .25, .42]][Math.floor(hash(i, n + 2) * 5)]]);
  K.put('car', K.box(4.3, .62, 1.75), { y: .28 }); K.put('car', prism(THREE, [[-1.45, .8], [1.1, .8], [1.1, -.8], [-1.45, -.8]], .9, 1.45, [[-1.05, .66], [.5, .66], [.5, -.66], [-1.05, -.66]]), { c: 0x2b3138 }); for (const x of [-1.35, 1.35]) K.put('car', K.box(.62, .6, 1.8), { x, c: 0x1b1b1c }); S.many(K.done('car'), S.mat({ roughness: .4 }), 'cars', cars);
  for (const [e, n] of LAMPS) posts.push([e, ground(e, n), -n]);
  for (const [x, y, z] of posts) { K.put('post', K.lathe([[.14, 0], [.14, .3], [.06, .5], [.05, 3.3], [.2, 3.4], [.2, 3.9], [0, 4.1]], 6), { x, y, z }); K.put('glow', new THREE.BoxGeometry(.3, .42, .3).toNonIndexed(), { x, y: y + 3.65, z }); } S.add(K.done('post'), S.mat({ color: 0x3a3a38 }), 'lantern-posts'); S.lamp(K.done('glow'), 0xffd9a0);
}

// --- the garden
function garden(THREE, K, S, near) {
  TOMBS.forEach(([e, n, w, d, a, t]) => {
    const r = a * Math.PI / 180, y = ground(e, n) + .2, o = (dx = 0, dy = 0, dz = 0) => ({ x: e + dx * Math.cos(r) + dz * Math.sin(r), y: y + dy, z: -n - dx * Math.sin(r) + dz * Math.cos(r), ry: r }), h = t > 1 ? 3.6 : 3, R = Math.min(w, d) * (t > 1 ? .34 : .42);
    K.put('white', K.box(w, h + 2, d), o(0, -2)); K.put(t > 1 ? 'green' : 'white', K.box(w + .3, .2, d + .3), o(0, h)); const cx = t > 1 ? -w * .16 : 0;
    K.put('white', new THREE.CylinderGeometry(R * 1.04, R * 1.04, .8, near ? 24 : 8).toNonIndexed(), o(cx, h + .5)); K.put('cream', K.lathe(Array.from({ length: 9 }, (_, i) => { const q = i / 8 * Math.PI / 2; return [R * Math.cos(q) ** .85, R * 1.12 * Math.sin(q)]; }), near ? 24 : 8), o(cx, h + .9)); K.put('green', K.lathe([[.1, 0], [.12, .2], [.05, .3], [.09, .45], [0, .8]], 6), o(cx, h + .85 + R * 1.12));
    if (!near) return; for (const [L, D, q] of [[w, d, 0], [d, w, 1]]) for (const s of [-1, 1]) { const m = Math.round(L / .7); for (let i = 0; i < m; i++) { const u = (i + .5) / m * L - L / 2, v = s * D / 2; if (t < 2) K.put('white', K.box(q ? .22 : .34, .42, q ? .34 : .22), o(q ? v * .95 : u, h + .2, q ? u : v * .95)); } }
    if (t > 1) { for (const [x, z] of [[-w / 2, d / 2], [w / 2, d / 2], [0, d / 2], [-w / 2, -d / 2], [w / 2, -d / 2], [0, -d / 2]]) K.put('clay', K.box(.55, h + .4, .55), o(x, -.4, z)); for (let i = 0; i < 14; i++) { const q = i / 14 * TAU, g = o(cx + Math.sin(q) * R * 1.05, h + .35, Math.cos(q) * R * 1.05); K.put('dark', K.box(.16, .38, .04), { ...g, ry: r + q }); } }
    K.put('wood', K.plate(arch(0, 1.1, 0, 1.5, { t: .96 }), [], .1), o(0, -.1, d / 2 + .06));
  });
  { const y = ground(55.5, -3); K.put('white', K.box(9.5, 5.2, 6.2), { x: 55.5, y: y - 2, z: 3, ry: 1.25, c: 0xf3dccb }); K.put('clay', K.box(9.9, .25, 6.6), { x: 55.5, y: y + 3.2, z: 3, ry: 1.25 }); }   // the painter Gharbaoui's house
  // low visitor building behind the gate
  for (const P of [[[-140.1, -88.7], [-164.8, -108.1], [-161.7, -110.6], [-134.6, -89.4]], [[-143.9, -83.9], [-140.1, -88.7], [-134.6, -89.4], [-140.7, -81.5]]]) K.put('bath', prism(THREE, P, ground(-150, 96) - 2, ground(-150, 96) + 3.2));
  // Marinid baths by the lower wall, under four barrel vaults
  { const y = ground(181.9, 133) + .3, r = 44 * Math.PI / 180, o = (dx, dy, dz = 0) => ({ x: 181.9 + dx * Math.cos(r) + dz * Math.sin(r), y: y + dy, z: -133 - dx * Math.sin(r) + dz * Math.cos(r), ry: r }); K.put('bath', K.box(18.6, 4.4, 10.2), o(0, -2)); for (let i = 0; i < 4; i++) K.put('bath', new THREE.CylinderGeometry(2.05, 2.05, 9.8, near ? 18 : 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).toNonIndexed(), { ...o(-6.9 + i * 4.6, 2.4), c: 0xfff4e6 }); if (near) for (let i = 0; i < 2; i++) K.put('dark', K.plate(arch(0, 1.1, 0, 1.4, { t: 1 }), [], .1), o(-4 + i * 7, 0, 5.16)); }
  // pool of the sacred eels
  { const y = ground(91.5, -2.5) + .15; K.put('clay', K.box(6.4, 1, 5.4), { x: 91.5, y: y - .8, z: 2.8, ry: .35, c: 0xe8cdb4 }); K.put('water', K.box(5.4, .03, 4.4), { x: 91.5, y: y + .2, z: 2.8, ry: .35 }); }
  // garden walk from the gate down to the sanctuary: low walls, clipped hedges, flowers
  const rows = [], green = [], bloom = []; let gone = 0;
  for (let i = 0; i + 1 < WALK.length; i++) { const [a, b] = [WALK[i], WALK[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 4), de = (b[0] - a[0]) / L, dn = (b[1] - a[1]) / L; for (let j = 0; j < n + (i === WALK.length - 2 ? 1 : 0); j++) { const s = j / n * L, e = a[0] + de * s, m = a[1] + dn * s; rows.push([-1.6, 0, 1.6].map(q => [e - dn * q, ground(e - dn * q, m + de * q) + .16, -(m + de * q), q, gone + s])); for (const q of [-2.5, 2.5]) for (let c = 0; c < (near ? 3 : 1); c++) { const u = s + c * 1.4, x = a[0] + de * u - dn * (q + hash(u, q) * .5), z = a[1] + dn * u + de * (q + hash(u, q + 9) * .5), k = .6 + hash(u, i) * .55, f = hash(u + i, q) > .82; (f ? bloom : green).push([x, ground(x, z) + .1, -z, k, k * (f ? .9 : .8), u, f ? [[.86, .22, .5], [.95, .5, .18], [.78, .3, .75], [.96, .9, .85]][Math.floor(hash(u) * 4)] : [.75 + hash(u, 3) * .3, 1, .8]]); } } gone += L; }
  K.put('path', sheet(THREE, rows, true)); if (near) for (let i = 0; i < 170; i++) { const e = 30 + hash(i, 1) * 65, n = -28 + hash(i, 2) * 85; if (TOMBS.some(t => Math.hypot(t[0] - e, t[1] - n) < 7) || Math.hypot(e - 55, n + 3) < 8 || Math.hypot(e - 91, n + 2) < 5 || e > 86 && n > 20) continue; const k = .5 + hash(i, 3) * .9, f = hash(i, 4) > .88; (f ? bloom : green).push([e, ground(e, n), -n, k, k * .85, i, f ? [.88, .25 + hash(i) * .3, .5] : [.7 + hash(i, 5) * .3, .95, .75]]); }
  // scrub on the slopes outside the walls and along the edge of the woods
  const ringed = [...WALL, WALL[0]]; for (let i = 0; i < (near ? 1500 : 300); i++) { const e = -215 + hash(i, 31) * 455, n = -88 + hash(i, 32) * 360, d = off(ringed, e, n), inside = within(WALL.flat(), e, n); if (d < 4 || d > 34 && !inside || inside && !WOODS.some(w => within(w, e, n)) || within(YARDS[5], e, n) || PATHS.some(([w, ...q]) => off(q.reduce((l, v, j) => (j & 1 ? l[l.length - 1].push(v) : l.push([v]), l), []), e, n) < w / 2 + 1.2)) continue; const k = .35 + hash(i, 33) ** 2 * 1.1; green.push([e, ground(e, n), -n, k, k * .75, i, [.8 + hash(i, 34) * .5, .95 + hash(i, 35) * .15, .62]]); }
  const bush = new THREE.IcosahedronGeometry(1, near ? 1 : 0), bp = bush.attributes.position; for (let i = 0; i < bp.count; i++) { const k = 1 + .22 * Math.sin(bp.getX(i) * 9 + bp.getY(i) * 13 + bp.getZ(i) * 7); bp.setXYZ(i, bp.getX(i) * k, bp.getY(i) * k + .5, bp.getZ(i) * k); } bush.computeVertexNormals();
  S.many(bush, S.mat({ vertexColors: false, color: 0x55703a }, 'vec3(.8,.9,.5)*.12'), 'bushes', green, 0); S.many(bush, S.mat({ vertexColors: false, color: 0xffffff }, 'vec3(1.,.8,.7)*.12'), 'flowers', bloom, 0);
  palms(THREE, K, S, [[-100, 66], [-70, 86], [-38, 58], [-22, 74], [8, 55], [33, 72], [64, 74], [70, 30], [88, 24], [62, 4], [96, -14], [40, 46], [44, 90], [150, 78], [163, 96], [126, 34], [-128, 100], [30, 30]].map(([e, n], i) => [e, ground(e, n), -n, .75 + hash(i, 8) * .35]));
  const M = (b, o, f) => { if (K.bins[b]) S.add(K.done(b), S.mat(o, f), 'garden-' + b); }, lime = 'vec3(1.,.82,.58)*.26'; M('white', { color: 0xf6f3ea }, lime); M('cream', { color: 0xf3ead2 }, lime); M('green', { color: 0x2d7a55, roughness: .5 }, lime); M('clay', { color: 0xb98a66 }, lime); M('bath', { color: 0xcdb394 }, 'vec3(1.,.72,.44)*.24'); M('wood', { color: 0x6b3a22 }, lime); M('dark', { color: 0x4d6f66 }); M('water', { color: 0x46705f, roughness: .1 }, 'vec3(.4,.8,.7)*.2'); S.add(K.done('path'), S.lay({ color: 0xc8a888, side: THREE.DoubleSide }, 'vec3(1.,.76,.5)*.2'), 'garden-path').renderOrder = -1.8;
}

// Ground that lies on the map's own hills, whose shape changes with the distance: drawn first, without depth of its own, and tested as if it were a few metres nearer, so that no hill shows through.
const lay = (THREE, S, site) => (o, f, soft) => {
  const m = S.mat({ depthWrite: false, ...soft && { blending: THREE.CustomBlending }, ...o }, f); if (!site) return m; const before = m.onBeforeCompile, key = m.customProgramCacheKey?.() || '';
  m.onBeforeCompile = (p, r) => { before.call(m, p, r); p.uniforms.stand = site.eye; p.vertexShader = 'uniform vec3 stand;\n' + p.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = modelMatrix * vec4(transformed, 1.); vec3 d = stand - q.xyz; q.xyz += normalize(d) * min(9., .02 * length(d) + .6); gl_Position = projectionMatrix * viewMatrix * q; }'); }; m.customProgramCacheKey = () => key + 'lay'; return m;
};

export function* buildChellah(THREE, { near = true, site = null } = {}) {
  const all = new THREE.Group(), parts = [], part = (e, n, y, ry, draw) => { const S = stage(THREE, site); S.lay = lay(THREE, S, site); draw(kit(THREE), S); S.g.position.set(e, y, -n); S.g.rotation.y = ry; S.g.traverse(o => { if (o.userData.cast) o.userData.base = y; }); S.g.updateMatrix(); all.add(S.g); parts.push(S); };
  const tex = { earth: pise(THREE), stone: ashlar(THREE, [200, 166, 131], 36, 12, .16), brick: ashlar(THREE, [204, 150, 111], 44, 13, .2), carved: carved(THREE), blocks: ashlar(THREE, [198, 177, 150], 13, 7, .42) }, facing = a => Math.atan2(Math.sin(a * Math.PI / 180), -Math.cos(a * Math.PI / 180));
  yield; part(0, 0, 0, 0, (K, S) => walls(THREE, K, S, near, tex.earth)); yield; part(...GATE.at, 54.6, facing(GATE.face), (K, S) => gate(THREE, K, S, near, tex));
  yield; part(0, 0, 0, 0, (K, S) => town(THREE, K, S, near, tex)); yield; part(0, 0, 0, 0, (K, S) => land(THREE, K, S, near)); yield; part(0, 0, 0, 0, (K, S) => garden(THREE, K, S, near));
  yield; part(118, 79.5, 27.2, .858, (K, S) => sanctuary(THREE, K, S, near, tex));
  const update = o => { for (const p of parts) p.update(o); }; update({}); return { group: all, update };
}
