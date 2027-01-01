// Salé's other sights close up: Sidi Ben Achir, the aqueduct, the clock tower near Bab Lakhmiss. Loaded when someone comes near; the plain ones are in salesights-far.js.
// Look: photographs on Wikimedia Commons by Ismael zniber, Taloubant and others, 2016 to 2026 (looked at, not copied). Outlines: OpenStreetMap. Sizes are read from the photographs, good to about half a metre.
// Assumed: the back, the roof and the courtyard of the shrine; the full height of the clock tower and the small building beside it; the height of the aqueduct away from the avenue, and the exact place of its three small openings.
// The shrine is shown from outside only, with its door closed.
// Surroundings: lines of roads from OpenStreetMap, looks from the photographs. Assumed: widths, the planting, the number and places of the palms, graves and lamps.
import { kit, stage, canvas, arch as bow } from './hassan.js';
import { arch, ring, over, rect, range, quad, eave, tileEnd, tex, hash, TAU } from './sale-kit.js';
import { sheet, palms } from './shapes.js';
import { level } from './closeups.js';
import { readEarth, earth } from './streets.js';
import { tabia } from './gates.js';
import { state } from './scene.js';
import { secOfDay } from './geo.js';
import { ARCHES, TOP, HALF, RUNS, wallRun, SPOT, BENACHIR, AQUEDUCT } from './salesights-far.js';
const PI = Math.PI, WHITE = 0xffffff, STONE = 0xe2b67e, DARK = 0x1d1713, GREEN = 0x3f6f4f, LETTER = '"Noto Kufi Arabic","Noto Sans Arabic","Geeza Pro","Segoe UI",Tahoma,sans-serif';
const tools = (THREE, K) => ({ b: (bin, x0, x1, y0, y1, z0, z1, c) => K.put(bin, K.box(x1 - x0, y1 - y0, z1 - z0), { x: (x0 + x1) / 2, y: y0, z: (z0 + z1) / 2, c }), pl: (bin, o, holes, d, z, c, x = 0) => K.put(bin, K.plate(o, holes, d, 4), { x, z, c }), q: (bin, c, ...p) => K.put(bin, quad(THREE, ...p), { c }) });
const words = (THREE, text, w, h, c, size = .62) => canvas(THREE, w, h, g => { g.clearRect(0, 0, w, h); g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.font = `700 ${h * size}px ${LETTER}`; g.fillText(text, w / 2, h / 2, w * .96); });

// --- what lies around: roads, paving and planting follow the ground of the map, so its heights are read first
const ready = (build, i, z, R) => async () => { const [X, Y, t] = SPOT[i], C = Math.cos(t), N = Math.sin(t), ok = await readEarth(level, X - R, Y - R, X + R, Y + R).catch(() => 0); return (T, o) => build(T, { ...o, up: (x, v) => ok ? earth(X + x * C + v * N, Y + x * N - v * C) - z : .1 }); };
// a strip along a line of [x, z, half width], laid h metres above the ground; texture coordinates are metres
function strips(THREE, K, up) {
  const fine = (line, step) => { const P = [line[0]]; for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 1; k <= n; k++) P.push(a.map((v, j) => v + (b[j] - v) * k / n)); } let s = 0; return P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (i) s += Math.hypot(p[0] - a[0], p[1] - a[1]); return { p, s, n: [-(b[1] - a[1]) / L, (b[0] - a[0]) / L] }; }); };
  const lay = (bin, line, h, c = WHITE, step = 4) => { const Q = fine(line, step), w = Math.max(...line.map(p => p[2])), m = Math.max(1, Math.round(w / 2)); K.put(bin, sheet(THREE, range(m + 1, j => Q.map(({ p, s, n }) => { const o = (j / m * 2 - 1) * p[2], x = p[0] + n[0] * o, z = p[1] + n[1] * o; return [x, up(x, z) + h, z, s, o]; })), true), { c }); };
  const row = (line, step, make) => { let d = 0; for (const { p, s, n } of fine(line, .5)) if (s >= d) { d += step; make(p[0], up(p[0], p[1]), p[1], Math.atan2(n[0], n[1]), Math.round(d / step)); } };
  return { lay, row };
}
const grit = (THREE, base, dark, light, m) => canvas(THREE, 256, 256, (g, W) => { g.fillStyle = base; g.fillRect(0, 0, W, W); for (let i = 0; i < 5200; i++) { g.fillStyle = i % 2 ? dark : light; g.fillRect(hash(i, 1) * W, hash(i, 2) * W, 1 + hash(i, 3) * 3, 1 + hash(i, 4) * 3); } }, [m, m]);
const turf = THREE => grit(THREE, '#5c7a3a', 'rgba(34,58,18,.35)', 'rgba(150,176,92,.3)', 3), tar = THREE => grit(THREE, '#55565a', 'rgba(30,30,34,.3)', 'rgba(150,150,154,.22)', 4);
// bushes: three leafy lumps, used many times
const bush = THREE => { const k = kit(THREE); for (const [x, y, z, r] of [[-.22, .3, .1, .42], [.25, .34, -.05, .46], [0, .5, -.16, .4]]) { const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = .8 + hash(Math.round(p.getX(i) * 99) + Math.round(p.getY(i) * 77), Math.round(p.getZ(i) * 55)) * .4; p.setXYZ(i, p.getX(i) * q, p.getY(i) * q, p.getZ(i) * q); } g.computeVertexNormals(); k.put('a', g, { x, y, z, c: 0xffffff }); } return k.done('a'); };
const flatly = (S, K, bin, mat, order) => { const m = S.add(K.done(bin), mat, bin); m.renderOrder = -3 + order * .1; };
const low = (S, o, order, glow) => S.mat({ ...o, side: 2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -order, polygonOffsetUnits: -order * 4 }, glow);

function aroundAqueduct(THREE, S, near, up) {
  const K = kit(THREE), { lay, row } = strips(THREE, K, up), { b } = tools(THREE, K), swap = (l, d) => l.map(([x, z]) => [x + d, z]);
  // the avenue: one carriageway through the wide arch, one through the middle, a side road through the third
  const A = [[-6.5, 103, 3.2], [-6.6, 25, 3.2], [-8.85, 6, 2.05], [-8.85, -6, 2.05], [-8.2, -25, 3.3], [-11.7, -108, 3.3]], B = [[.8, 103, 3.3], [1.6, 25, 3.3], [1, 6, 2.55], [1, -6, 2.55], [2.2, -25, 3.3], [.7, -108, 3.3]], C = [[5.6, 40, 2.2], [9.6, 24, 2.5], [10.7, 12, 2.5], [10.7, -8, 2.5]];
  lay('tar', A, .05); lay('tar', B, .05); lay('tar', C, .055); lay('tar', [[2.4, -10.4, 3], [19.3, -8.4, 3], [37.8, -6.4, 3], [75, -8.9, 3]], .055);
  for (const l of [A, B]) for (const [z0, z1, s] of [[101, 12, -1], [-12, -106, -1]]) for (let z = z0; z + 3 * s > z1; z += 7.5 * s) { const at = q => { const i = l.findIndex((p, k) => l[k + 1] && q <= p[1] && q >= l[k + 1][1]), a = l[i], c = l[i + 1], t = (q - a[1]) / (c[1] - a[1]); return [a[0] + (c[0] - a[0]) * t, q, .07]; }; lay('paint', [at(z), at(z + 3 * s)], .07); }
  lay('tar', [[5.9, 36, 1.4], [6.4, 8, 3.2]], .045); lay('tar', [[19.3, -9, 2.6], [19.5, -46.5, 2.6], [17.5, -106, 2.6]], .05); lay('slab', [[27, -14, 4.6], [26.3, -106, 4.6]], .15); lay('tar', [[-23.9, -7.5, 2.5], [-26.9, -29.4, 2.7], [-27.9, -64, 2.7], [-30.3, -106, 2.7]], .05); lay('slab', [[17.6, 8.6, 3.6], [78, 8, 3.6]], .15);
  // the paved walk beside the garden passes under the wide arch too
  lay('walk', [[-13.5, 103, 3.5], [-13.6, 25, 3.5], [-12.1, 5, 1.1], [-12.1, -5, 1.1], [-14.9, -25, 3], [-18.3, -108, 3]], .16); lay('slab', [[-2.9, 103, .42], [-2.6, 25, .75], [-3.9, 9, 1.6]], .17); lay('slab', [[7.2, 103, 2.6], [8, 42, 2.6]], .16); lay('slab', [[15.4, 24, 1.9], [15.6, 3, 1.9]], .16); lay('slab', [[13.9, -14, 1.5], [13.4, -108, 1.5]], .16);
  lay('red', [[10.4, -14, 1.5], [10.4, -108, 1.5]], .1);
  lay('turf', [[-3.2, -14, 1.3], [-3.1, -25, 1.7], [-5.6, -108, 2.4]], .14); lay('turf', [[7.1, -15, 1.3], [6.3, -108, 2]], .14); lay('soil', [[-18.6, 100, 1.4], [-18.6, 6, 1.4]], .1); lay('soil', [[-4.2, 8.5, 1.9], [-4.2, 1.2, 1.9]], .15);
  // kerbs, red and white near the arches as on the avenue
  const kerb = (l, c) => row(l, 1, (x, y, z, ry, i) => K.put('kerb', K.box(1, .42, .16), { x, y: y - .22, z, ry, c: c ?? (i % 2 ? 0xb5443a : 0xe9e6de) }));
  kerb([[-6.55, 9], [-6.55, -7], [-1.85, -7], [-1.85, 9], [-6.55, 9]]); kerb([[3.85, 7], [3.85, -6], [7.85, -6], [7.85, 7], [3.85, 7]]); kerb([[13.45, 3], [13.4, 12], [12.3, 24], [8.6, 38]]);
  for (const l of [[[-10, 103], [-10, 25], [-11, 8]], [[-3.35, 103], [-3.35, 25], [-5.3, 10]], [[-2.5, 103], [-1.75, 25], [-1.7, 10]], [[4.5, 103], [5, 42]], [[-11.1, -8], [-11.7, -25], [-15.1, -106]], [[-4.8, -14], [-4.9, -25], [-8.2, -106]], [[-1.2, -14], [-1.2, -25], [-2.8, -106]], [[5.7, -15], [4.2, -106]]]) row(l, 2, (x, y, z, ry) => K.put('kerb', K.box(2, .4, .16), { x, y: y - .22, z, ry, c: 0xbdb7ab }));
  // the green fence of posts, all of different height, with a clipped hedge and young shrubs behind the walk
  const greens = [], hedge = [], posts = []; row([[-17.4, 8], [-17.4, 70]], near ? .34 : .9, (x, y, z, ry, i) => posts.push([x + (hash(i, 2) - .5) * .16, y, z, 1, 1.1 + hash(i) * .95, 0, i % 5 ? [.36, .5, .3] : [.48, .6, .38]]));
  row([[-18.9, 14], [-18.9, 46]], .62, (x, y, z, ry, i) => { if (Math.floor(i / 11) % 3 < 2) for (const o of [-.35, .35]) hedge.push([x + o, y, z, 1.05, 1.25 + hash(i, 3) * .12, hash(i) * 6, [.17, .3, .1]]); });
  for (const [x0, x1, z0, z1, n, k] of [[-5.9, -2.5, 2, 8, 22, .8], [-20, -17.9, 6, 60, 40, .7], [-4.6, -2, -16, -100, 34, .6], [5.4, 7.6, -16, -100, 34, .6]]) for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * hash(i, k * 9), z = z0 + (z1 - z0) * hash(i, x0 + 3); greens.push([x, up(x, z), z, k * (.7 + hash(i, 5) * .6), k * (.7 + hash(i, 6) * .6), hash(i) * 6, [.2 + hash(i, 7) * .12, .33 + hash(i, 8) * .12, .1]]); }
  const slabs = canvas(THREE, 512, 512, (g, W) => { const u = W / 7; g.fillStyle = '#d3c9b8'; g.fillRect(0, 0, W, W); for (let i = 0; i < 3000; i++) { g.fillStyle = i % 2 ? 'rgba(120,104,84,.12)' : 'rgba(255,250,240,.16)'; g.fillRect(hash(i, 1) * W, hash(i, 2) * W, 3, 3); } const brick = (x, y, w, h) => { for (let a = 0; a < w; a += 14) for (let c = 0; c < h; c += 8) { const k = .86 + hash(a + x, c + y) * .22; g.fillStyle = `rgb(${196 * k | 0},${150 * k | 0},${130 * k | 0})`; g.fillRect(x + a, y + c, 13, 7); } }; brick(0, u * 1.05, W, u * .95); brick(0, u * 5, W, u * .95); brick(W * .47, u * 2, W * .06, u * 3); g.strokeStyle = 'rgba(110,98,80,.55)'; g.lineWidth = 2; for (const y of [1.05, 2, 5, 5.95]) { g.beginPath(); g.moveTo(0, y * u); g.lineTo(W, y * u); g.stroke(); } for (const x of [0, .25, .5, .75]) { g.beginPath(); g.moveTo(x * W, 0); g.lineTo(x * W, u); g.moveTo(x * W, 6 * u); g.lineTo(x * W, W); g.stroke(); } }, [7, 7]); slabs.offset.y = .5;
  const plain = canvas(THREE, 256, 256, (g, W) => { g.fillStyle = '#cfc6b6'; g.fillRect(0, 0, W, W); g.strokeStyle = 'rgba(104,92,76,.5)'; g.lineWidth = 3; for (const v of [0, .5, 1]) { g.beginPath(); g.moveTo(0, v * W); g.lineTo(W, v * W); g.moveTo(v * W, 0); g.lineTo(v * W, W); g.stroke(); } }, [1.6, 1.6]);
  const G = 'vec3(1.,.8,.54)*.16'; flatly(S, K, 'soil', low(S, { map: grit(THREE, '#8d5f42', 'rgba(70,42,26,.3)', 'rgba(190,142,106,.25)', 3) }, 1, G), 0); flatly(S, K, 'turf', low(S, { map: turf(THREE) }, 1, G), 0); flatly(S, K, 'tar', low(S, { map: tar(THREE) }, 2, G), 1); flatly(S, K, 'red', low(S, { map: grit(THREE, '#8a5d50', 'rgba(60,36,30,.25)', 'rgba(210,170,156,.2)', 3) }, 2, G), 1); flatly(S, K, 'slab', low(S, { map: plain }, 3, G), 2); flatly(S, K, 'walk', low(S, { map: slabs }, 3, G), 2); flatly(S, K, 'paint', low(S, { color: 0xe9e7e0 }, 5, 'vec3(.14)'), 3);
  S.add(K.done('kerb'), S.mat({}, G), 'kerb'); const leaf = S.mat({ vertexColors: true }, 'vec3(1.,.84,.6)*.1'), one = bush(THREE); S.many(one, leaf, 'bushes', greens); S.many(one, leaf, 'hedge', hedge); S.many(new THREE.CylinderGeometry(.055, .055, 1, 6).translate(0, .5, 0), S.mat({ vertexColors: false }, 'vec3(1.,.84,.6)*.14'), 'fence', posts, 1);
  const P = []; for (let z = -20, i = 0; z > -104; z -= 9, i++) { const t = (-z - 14) / 94; for (const x of [-3.2 - 2.4 * t, 6.9 - .6 * t]) P.push([x, up(x, z), z, .78]); } palms(THREE, kit(THREE), S, P);
}

function aroundBenAchir(THREE, S, near, up) {
  const K = kit(THREE), { row } = strips(THREE, K, up), stones = [], heads = [];
  // the low white wall of the cemetery, with a post every four metres
  const line = [[-12.4, 27], [-27, -2], [-40, -25]]; row(line, 2, (x, y, z, ry, i) => { K.put('white', K.box(2.02, 1.5, .18), { x, y: y - .4, z, ry, c: 0xefece3 }); if (i % 2) K.put('white', K.box(.34, 1.95, .34), { x, y: y - .4, z, ry, c: 0xf6f4ee }); });
  // graves: low kerbs of stone with a stone at the head; their number and places are not mapped
  const P = [[-103, -28], [-73, -18], [-61.8, -21.8], [-48.2, -37], [-41.5, -25], [-14, 29], [-10, 104], [-46, 105], [-76, 107]], inside = (x, z) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; };
  const t = -BENACHIR.turn, n = near ? 620 : 260, C = Math.cos(t), N = Math.sin(t); for (let i = 0; i < n; i++) { const u = (Math.floor(hash(i, 1) * 40) - 20) * 3.1 + hash(i, 4) * .5, v = (hash(i, 2) - .5) * 170, x = -52 + u * C - v * N, z = 38 + u * N + v * C; if (!inside(x, z) || !inside(x + 2, z) || !inside(x - 2, z)) continue; const y = up(x, z), ry = -t + (hash(i, 5) - .5) * .16, g = .74 + hash(i, 6) * .2, c = [g, g * .97, g * .91]; stones.push([x, y - .1, z, .9 + hash(i, 7) * .2, .8 + hash(i, 8) * .7, ry, c]); heads.push([x + Math.sin(ry) * .95, y - .1, z + Math.cos(ry) * .95, 1, .7 + hash(i, 9) * .6, ry, c]); }
  const grave = (() => { const k = kit(THREE), { b } = tools(THREE, k); b('a', -.38, -.28, 0, .36, -.95, .95, WHITE); b('a', .28, .38, 0, .36, -.95, .95, WHITE); b('a', -.38, .38, 0, .36, -.97, -.87, WHITE); b('a', -.28, .28, 0, .31, -.9, .9, 0x93916a); return k.done('a'); })(), head = (() => { const k = kit(THREE); k.put('a', k.plate(bow(0, .44, 0, .62, .5), [], .1), { c: WHITE }); return k.done('a'); })();
  S.many(grave, S.mat({}, 'vec3(.03)'), 'graves', stones); S.many(head, S.mat({}, 'vec3(.03)'), 'headstones', heads);
  // concrete lamp posts on the road that bends round the corner
  for (const [x, z, a] of [[-22.3, 8.5, 2.3], [-31.5, -14, 1.7], [24, 13, 3.6]]) { const y = up(x, z); K.put('post', K.lathe([[0, -.5], [.17, -.5], [.09, 7.6], [0, 7.6]], 6), { x, y, z, c: 0xc9bfab }); K.put('post', K.box(1.7, .07, .07).translate(.8, 0, 0).rotateZ(.16), { x, y: y + 7.4, z, ry: a, c: 0x9fa3a5 }); K.put('bulb', K.box(.62, .12, .22).translate(1.75, .3, 0), { x, y: y + 7.35, z, ry: a, c: 0xf3ead2 }); }
  S.add(K.done('white'), S.mat({}, 'vec3(1.,.86,.62)*.12'), 'white', 1); S.add(K.done('post'), S.mat({}, 'vec3(1.,.86,.62)*.12'), 'post', 1); S.add(K.done('bulb'), S.mat({}, 'vec3(2.6,2.1,1.3)'), 'bulb');
}

function buildBenAchir(THREE, { near = true, site = null, up = () => .1 } = {}) {
  const K = kit(THREE), S = stage(THREE, site), two = THREE.DoubleSide, ends = [], { b, pl, q } = tools(THREE, K), X0 = -18.05, X1 = 19.97, Z = -33.2, H = 5.8, M0 = -3.8, M1 = 3.9;
  // --- white walls with a thin ledge, and green tiles along the top
  const coping = (a, c, y) => { const d = [c[0] - a[0], c[1] - a[1]], L = Math.hypot(...d), o = [-d[1] / L, d[0] / L], P = (p, s, h) => [p[0] + o[0] * s, h, p[1] + o[1] * s]; q('tiles', GREEN, P(a, .24, y), P(c, .24, y), P(c, -.25, y + .36), P(a, -.25, y + .36)); q('tiles', GREEN, P(c, -.74, y), P(a, -.74, y), P(a, -.25, y + .36), P(c, -.25, y + .36)); eave(ends, P(a, .12, y + .02), P(c, .12, y + .02), .26); };
  const lat = [[6.55, 2.5], [15.3, 2.5]].map(([x, y]) => [x, rect(x - .33, y - .38, x + .33, y + .38)]);
  pl('wall', rect(X0, -3, X1, H), lat.map(l => l[1]), .5, 0, WHITE); b('wall', M0, M1, H, 6.9, -.55, 0, WHITE); b('wall', M0 + 1.6, M1 - 1.6, 6.9, 7.08, -.55, 0, WHITE);
  for (const [a, c] of [[[X1, 0], [X1, Z]], [[X1, Z], [X0, Z]], [[X0, Z], [X0, 0]]]) q('wall', WHITE, [a[0], -3, a[1]], [c[0], -3, c[1]], [c[0], H, c[1]], [a[0], H, a[1]]);
  coping([X0, 0], [M0, 0], H); coping([M1, 0], [X1, 0], H); coping([X1, 0], [X1, Z], H); coping([X1, Z], [X0, Z], H); coping([X0, Z], [X0, 0], H);
  for (const [x0, x1] of [[X0, -2.1], [2.1, X1]]) b('wall', x0, x1, 3.86, 3.93, 0, .045, WHITE);
  for (const [x, r] of lat) { pl('sand', rect(r[0][0] - .07, r[0][1] - .07, r[2][0] + .07, r[2][1] + .07), [r], .08, .04, 0xe3c68c); b('dark', r[0][0], r[1][0], r[0][1], r[2][1], -.45, -.4, DARK); pl('sand', rect(x - .33, 2.12, x + .33, 2.88), range(18, i => { const j = Math.floor(i / 5) * 2 + (i % 5 > 2), u = x + (i % 5 > 2 ? i % 5 - 3.5 : i % 5 - 1) * .2, v = 2.5 + (j - 3) * .1; return [[u - .078, v], [u, v - .078], [u + .078, v], [u, v + .078]]; }), .06, -.1, 0xe3c68c); }
  // blind arches in pairs: thin stone columns, and stone between each curve and its frame
  for (const X of [9.25, 11.75, -10.85, -8.35]) { const w = 2.16, a = arch(X, w, 2.7, 2.95, { k: .54, t: w * .97 }); pl('sand', ring([[X + 1.25, 2.7], [X + 1.25, 4.32], [X - 1.25, 4.32], [X - 1.25, 2.7]], a), [], .07, .07, 0xc79c62); pl('sand', ring(arch(X, w + .3, 2.72, 2.95, { k: .54, t: w + .2 }), a), [], .05, .11, 0xd8b27a); for (const s of [-1, 1]) { K.put('sand', K.lathe([[0, 0], [.16, 0], [.16, .2], [.11, .28], [.1, 2.25], [.12, 2.3], [.19, 2.62], [.19, 2.72], [0, 2.72]], 8), { x: X + s * 1.17, z: .02, c: 0xc69a60 }); } }
  // --- the gate: ring, two rows of lobes, leaves in the corners, a band of script, a frieze, and a small green roof on carved arms
  const sp = 2.76, P = 0xe7bd86, C = 0xd9a969, way = arch(0, 1.78, 0, sp, { k: .62, t: 1.66 });
  pl('stone', rect(-2.07, -1, 2.07, 5.9), [[[.98, -.9], [.98, 2.35], ...way.slice(1, -1), [-.98, 2.35], [-.98, -.9]]], .55, .42, P); pl('stone', ring(arch(0, 2.14, 2.35, sp, { k: .61, t: 2.02 }), arch(0, 1.78, 2.35, sp, { k: .62, t: 1.66 })), [], .1, .5, P);
  pl('carved', ring([[1.36, 2.35], [1.36, 4.42], [-1.36, 4.42], [-1.36, 2.35]], arch(0, 2.6, 2.35, sp, { k: .62, t: 2.5 })), [], .05, .48, C);
  pl('stone', ring(arch(0, 2.5, 2.35, sp, { k: .62, n: near ? 9 : 0, t: 2.42, lobe: 1 }), arch(0, 2.12, 2.35, sp, { k: .61, t: 2 })), [], .07, .51, 0xe3b67c); pl('stone', ring(arch(0, 2.72, 2.35, sp, { k: .63, n: near ? 11 : 0, t: 2.66, lobe: 1.1 }), arch(0, 2.56, 2.35, sp, { k: .63, t: 2.5 })), [], .05, .53, P);
  for (const s of [-1, 1]) pl('carved', range(18, i => [s * 1 + Math.cos(i / 18 * TAU) * .2, 4.15 + Math.sin(i / 18 * TAU) * .2]), [], .06, .54, 0xefcb97);
  pl('stone', ring([[1.72, 2.3], [1.72, 4.78], [-1.72, 4.78], [-1.72, 2.3]], [[1.68, 2.3], [1.68, 4.74], [-1.68, 4.74], [-1.68, 2.3]]), [], .1, .52, P); K.put('script', K.box(3.36, .32, .06), { y: 4.43, z: .47, c: C }); for (const s of [-1, 1]) { K.put('script', K.box(2.1, .3, .06).translate(0, -.15, 0).rotateZ(s * PI / 2), { x: s * 1.53, y: 3.4, z: .47, c: C }); b('stone', s * 1.02 - .14, s * 1.02 + .14, 2.2, 2.36, .36, .58, P); }
  b('stone', -2.02, 2.02, 4.78, 4.9, .3, .6, P); pl('net', rect(-1.7, 4.9, 1.7, 5.5), [], .06, .47, C); b('carved', -1.9, 1.9, 5.5, 5.72, .3, .66, C); b('stone', -2, 2, 5.72, 5.9, .2, 1.1, P);
  if (near) pl('stone', over(-1.72, 4.94, 1.72, 5.5, range(7, i => arch((i - 3) * .48, .4, 4.94, 5.12, { k: .8, n: 3, t: .38 }))), [], .06, .55, P);
  for (const s of [-1, 1]) { K.put('stone', K.lathe([[0, 0], [.17, 0], [.17, 2], [.2, 2.05], [.2, 2.3], [.14, 2.36], [.125, 4.3], [.15, 4.36], [.23, 4.66], [.23, 4.78], [0, 4.78]], near ? 12 : 6), { x: s * 1.87, z: .5, c: 0xdcae73 }); b('carved', s * 1.87 - .18, s * 1.87 + .18, 2.02, 2.34, .36, .72, C); for (let i = 0; i < 4; i++) b('carved', s * 1.87 - .18, s * 1.87 + .18, 4.9 + i * .23, 5.13 + i * .23, .3, .72 + i * .13, C); }
  q('tiles', GREEN, [-2.22, 5.9, 1.25], [2.22, 5.9, 1.25], [2, 6.5, 0], [-2, 6.5, 0]); for (const s of [-1, 1]) q('tiles', GREEN, ...(s > 0 ? [[2.22, 5.9, 1.25], [2.22, 5.9, 0], [2, 6.5, 0], [2, 6.49, 0]] : [[-2.22, 5.9, 0], [-2.22, 5.9, 1.25], [-2, 6.49, 0], [-2, 6.5, 0]])); eave(ends, [-2.2, 5.93, 1.13], [2.2, 5.93, 1.13], .2, .85);
  b('door', -1, 1, 0, 4.05, .02, .1, WHITE);
  // --- pavement in front, with a round step at the door
  b('pave', X0, X1, -.8, .16, 0, 3, 0xd9b79c); K.put('pave', new THREE.CylinderGeometry(2.7, 2.7, .96, 28, 1, false, -PI / 2, PI), { y: -.32, z: 3, c: 0xd4b195 }); b('pave', -1.35, 1.35, .16, .3, 0, 1.3, 0xc9a98d);
  // --- the side: narrow windows
  for (const z of [-8, -10.2, -12.4]) { b('sand', X1, X1 + .05, 1.5, 3.1, z - .36, z + .36, 0xe3c68c); b('dark', X1 + .05, X1 + .06, 1.58, 3.02, z - .28, z + .28, 0x3c3a34); }
  // --- roof, courtyard, upper rooms
  const R = 5.25, cx0 = -9, cx1 = 1, cz0 = -24, cz1 = -16, flat = (x0, x1, z0, z1, y, c) => q('wall', c, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]), RC = 0xd8cdbb;
  flat(X0 + .4, cx0, Z + .4, -.4, R, RC); flat(cx1, X1 - .4, Z + .4, -.4, R, RC); flat(cx0, cx1, Z + .4, cz0, R, RC); flat(cx0, cx1, cz1, -.4, R, RC); flat(cx0, cx1, cz0, cz1, .2, 0xc9bda8);
  q('wall', WHITE, [cx0, .2, cz0], [cx1, .2, cz0], [cx1, R + .5, cz0], [cx0, R + .5, cz0]); q('wall', WHITE, [cx1, .2, cz1], [cx0, .2, cz1], [cx0, R + .5, cz1], [cx1, R + .5, cz1]); q('wall', WHITE, [cx0, .2, cz1], [cx0, .2, cz0], [cx0, R + .5, cz0], [cx0, R + .5, cz1]); q('wall', WHITE, [cx1, .2, cz0], [cx1, .2, cz1], [cx1, R + .5, cz1], [cx1, R + .5, cz0]);
  for (const r of [[X0, X1, -.5, 0], [X0, X1, Z, Z + .5], [X0, X0 + .5, Z, 0], [X1 - .5, X1, Z, 0]]) b('wall', r[0] + .01, r[1] - .01, R, H, r[2] + .01, r[3] - .01, WHITE);
  for (const [x0, x1, z0, z1, h] of [[-15, -10, -12, -6, 7.1], [10.6, 18.6, -14, -3, 6.5]]) { b('wall', x0, x1, R, h, z0, z1, WHITE); coping([x0, z1], [x1, z1], h); coping([x1, z1], [x1, z0], h); coping([x1, z0], [x0, z0], h); coping([x0, z0], [x0, z1], h); }
  // --- the dome on its eight-sided drum, with a ring of small steps
  const D = { x: 8.4, z: -10 }, dome = 0xf0e2c6; K.put('wall', new THREE.CylinderGeometry(2.95, 2.95, 2.75, 8).rotateY(PI / 8), { ...D, y: 6.6, c: dome }); K.put('wall', new THREE.CylinderGeometry(3.05, 3.05, .14, 8).rotateY(PI / 8), { ...D, y: 7.98, c: dome });
  K.put('wall', K.lathe([[2.3, 7.9], [2.28, 8.5], [2.05, 9.1], [1.6, 9.62], [.95, 10], [.3, 10.2], [0, 10.25]], near ? 28 : 12), { ...D, c: dome }); K.put('brass', K.lathe([[0, 10.1], [.1, 10.2], [.17, 10.4], [.05, 10.56], [.11, 10.7], [.03, 10.84], [0, 11.3]], 8), { ...D, c: 0xa98a4c });
  for (let f = 0; f < 8; f++) for (let i = 0; i < 4; i++) { const a = f * PI / 4, r = 2.73, s = (i - 1.5) * .56, c = Math.cos(a), n = Math.sin(a), x = D.x + n * r + c * s, z = D.z + c * r - n * s; K.put('wall', K.box(.34, .26, .2), { x, y: 8.05, z, ry: a, c: dome }); K.put('wall', K.box(.16, .18, .2), { x, y: 8.31, z, ry: a, c: dome }); }
  // --- two flags over the gate
  for (const s of [-1.5, 1.5]) { K.put('pole', K.lathe([[0, 6.8], [.04, 6.8], [.03, 9.3], [0, 9.3]], 6), { x: s, z: -.3, c: 0x4a4c4e }); K.put('flag', sheet(THREE, [0, 1].map(j => range(8, i => [s + .03 + i * .2, 9.25 - j * .95 - i * .035, -.3 + Math.sin(i * 1.05 + s) * .11 * (i / 7 + .2), i / 7, 1 - j])), true)); }
  const flag = canvas(THREE, 192, 128, (g, w, h) => { g.fillStyle = '#c1272d'; g.fillRect(0, 0, w, h); g.strokeStyle = '#006233'; g.lineWidth = 6; g.beginPath(); for (let i = 0; i < 6; i++) { const a = -PI / 2 + i * TAU * 2 / 5; g.lineTo(w / 2 + Math.cos(a) * 32, h / 2 + 3 + Math.sin(a) * 32); } g.stroke(); });
  const door = canvas(THREE, 256, 512, (g, w, h) => { g.fillStyle = '#1f3d33'; g.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(0,0,0,${.06 + hash(i) * .2})`; g.fillRect(i * w / 12, 0, w / 12 - 2, h); } g.fillStyle = '#0d1a16'; g.fillRect(w / 2 - 2, 0, 4, h); for (let j = 0; j < 9; j++) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, j * 57 + 18, w, 13); g.fillStyle = '#55756a'; for (let i = 0; i < 15; i++) { g.beginPath(); g.arc(9 + i * 17, j * 57 + 24, 3, 0, TAU); g.fill(); } } }, [2, 4.1]); door.offset.x = .5;
  const G = 'vec3(1.,.84,.6)*(.12+.42*exp(-max(y,0.)/3.5))', t = n => tex(THREE, n), add = (bin, o, cast, f = G) => S.add(K.done(bin), S.mat(o, f), bin, cast);
  add('wall', { side: two }, 1); add('stone', { map: t('stone') }, 1); add('sand', {}); add('carved', { map: t('carved') }); add('script', { map: t('script') }); add('net', { map: t('net') }); add('tiles', { map: t('tiles'), side: two, roughness: .6 }, 1, 'vec3(1.,.84,.6)*.12'); add('door', { map: door, roughness: .7 }); add('dark', {}); add('pave', {}); add('brass', { roughness: .4, metalness: .5 }); add('pole', {}, 1); add('flag', { map: flag, side: two }, 1, 'vec3(.35)');
  S.many(tileEnd(THREE), S.mat({ color: GREEN, vertexColors: false, side: two, roughness: .6 }, 'vec3(1.,.84,.6)*.12'), 'tile-ends', ends); aroundBenAchir(THREE, S, near, up);
  return { group: S.g, update: S.update };
}

export const readyBenAchir = ready(buildBenAchir, 1, BENACHIR.z, 130), readyAqueduct = ready(buildAqueduct, 2, AQUEDUCT.z, 120);

function buildAqueduct(THREE, { near = true, site = null, up = () => .1 } = {}) {
  const K = kit(THREE), S = stage(THREE, site), two = THREE.DoubleSide, { b, pl } = tools(THREE, K), EARTH = 0xffffff, holes = ARCHES.map(a => bow(a[0], a[1], -2.9, a[2], a[3]));
  // --- the stretch over the avenue: earth wall, openings, a walled-up window and a small passage
  const win = rect(14.4, 7, 16.9, 8), gate = bow(18.5, 1.4, -2.9, 2.6, .6), tops = range(43, i => [24 - i, TOP - (i % 42 ? hash(i, 3) ** 3 * .32 : 0)]);
  pl('earth', [[-18, -3], [24, -3], ...tops], [...holes, win, gate], HALF * 2, HALF, EARTH); for (const r of RUNS) wallRun(THREE, K, 'earth', r, i => [0xffffff, 0xf3ebe2, 0xfff6ea, 0xece2d8][Math.floor(hash(i, r.length) * 4)], 6);
  // --- thin courses of brown stone between the arches, and fans of the same stone around them, on both sides
  const fan = (bin, X, w, sp, k, d, n, z0, y0, x1 = X, ry = 0, put) => { const A = bow(X, w, y0, sp, k), B = bow(X, w + d * 2, y0, sp, k); let s = 0; const u = A.map((p, i) => i ? s += Math.hypot(p[0] - A[i - 1][0], p[1] - A[i - 1][1]) : 0); K.put(bin, sheet(THREE, [B, A].map((l, j) => l.map((p, i) => [p[0], p[1], z0, u[i], j ? 0 : d])), false), put || { c: n }); };
  for (const s of [1, -1]) {
    const mid = ARCHES.map(a => s > 0 ? a : [-a[0], ...a.slice(1)]).sort((p, q) => p[0] - q[0]), g = K.plate(over(s > 0 ? -13.4 : -13.5, 2.75, s > 0 ? 13.5 : 13.4, 9.05, mid.map(a => bow(a[0], a[1], 2.75, a[2], a[3]))), [], .05, 4), ry = s > 0 ? 0 : PI;
    K.put('brick', g, { z: s * (HALF + .05), ry, c: WHITE }); for (const a of mid) fan('fan', ...a.slice(0, 4), 1.5, 0, 0, 2.75, 0, 0, { z: s * (HALF + .1), ry, c: WHITE });
    // the motto on the wall, hung on rods
    [['الملك', -4.3], ['الله', .95], ['الوطن', 6]].forEach(([, x], i) => { const y = [8.75, 9.35, 8.75][i], X = s > 0 ? x : [-6, -.95, 4.3][i]; K.put('word' + i, new THREE.PlaneGeometry(2.7, 1.35), { x: s * X, y, z: s * (HALF + .28), ry }); for (const o of [-.45, .45]) b('iron', s * X + o - .03, s * X + o + .03, y + .2, TOP + .25, s > 0 ? HALF + .2 : -HALF - .25, s > 0 ? HALF + .25 : -HALF - .2, 0x55524c); });
    // old repairs: blocks against the feet of the outer arches
    const Z = s > 0 ? HALF + 1.7 : -HALF; pl('render', [[13.5, -2], [17.9, -2], [17.4, 0], [15, 4.2], [13.5, 4.3]], [], 1.7, Z, 0xc49a7c); pl('render', [[-16.8, -2], [-12.5, -2], [-12.6, 4.9], [-15.3, 5.05], [-16.6, 1]], [], 1.9, s > 0 ? HALF + 1.9 : -HALF, 0xbb8765);
  }
  b('dark', 14.3, 17, 6.9, 8.1, -.12, .12, 0x4a3324);
  for (const [x0, x1] of [[-6.8, -1.6], [3.6, 8.1]]) b('render', x0 + .02, x1 - .02, -2, 2.75, -HALF - .13, HALF + .13, 0xd0a791);
  for (const a of ARCHES) { const A = bow(a[0], a[1], -1, a[2], a[3]); let s = 0; const u = A.map((p, i) => i ? s += Math.hypot(p[0] - A[i - 1][0], p[1] - A[i - 1][1]) : 0), c = A.map(p => [p[0] + (p[0] < a[0] ? .02 : -.02), p[1] - (p[1] > a[2] ? .02 : 0)]); K.put('fan', sheet(THREE, [-1, 1].map(k => c.map((p, i) => [...p, k * (HALF + .04), u[i], k])), false), { c: 0xe6dccb }); }
  // worn edges: single stones that stand out or are missing along the openings
  for (const [x, d] of [[-6.8, -1], [-1.6, 1], [3.6, -1], [8.1, 1], [-13.1, 1], [13.3, -1]]) for (let i = 0; i < 26; i++) { const y = .1 + i * .18, o = hash(i, x) * .2; b('brick', d > 0 ? x - .1 : x - o, d > 0 ? x + o : x + .1, y, y + .13, -HALF + .03 + hash(i, 4) * .1, HALF - .03 - hash(i, 6) * .1, [0xd8cbb8, 0xffffff, 0xb9a88f][i % 3]); }
  for (const s of [-1, 1]) b('iron', 7.1 + s * .6 - .05, 7.1 + s * .6 + .05, 0, 2.5, -HALF - .5, -HALF - .4, 0x6c7480); b('board', 6.55, 7.65, 1.5, 2.45, -HALF - .48, -HALF - .42, 0xe9e6dc);
  // --- three small arched openings over the gardens
  { const [a, c] = [RUNS[2][3], RUNS[2][4]], L = Math.hypot(c[0] - a[0], c[1] - a[1]), e = [(c[0] - a[0]) / L, (c[1] - a[1]) / L]; for (const [t, w] of [[.26, 1], [.34, 1.3], [.45, 1.9]]) for (const s of [1, -1]) { const n = [e[1] * -s, e[0] * s], at = d => ({ x: a[0] + e[0] * L * t + n[0] * d, y: a[2] + (c[2] - a[2]) * t, z: a[1] + e[1] * L * t + n[1] * d, ry: Math.atan2(n[0], n[1]) }); K.put('dark', K.plate(bow(0, w, 1.5, 2.6, .56), [], .01), { ...at(HALF + .02), c: 0x2b1c12 }); fan('fan', 0, w, 2.6, .56, .75, 0, 0, 1.5, 0, 0, { ...at(HALF + .05), c: WHITE }); } }
  const earth = tabia([172, 130, 92]), courses = (up, seed) => canvas(THREE, 512, 512, (g, W) => { g.fillStyle = '#c9b18d'; g.fillRect(0, 0, W, W); const row = 16; for (let j = 0; j < W / row; j++) { let p = -hash(j, seed) * 90; for (let i = 0; p < W; i++) { const l = 44 + hash(i, j + seed) * 60, k = .82 + hash(i + 3, j) * .34; g.fillStyle = `rgb(${158 * k | 0},${126 * k | 0},${88 * k | 0})`; up ? g.fillRect(j * row + 1, p, row - 4, l - 4) : g.fillRect(p, j * row + 1, l - 4, row - 4); p += l; } } for (let i = 0; i < 2400; i++) { g.fillStyle = i % 2 ? 'rgba(52,34,18,.13)' : 'rgba(255,236,204,.12)'; g.fillRect(hash(i, 1) * W, hash(i, 2) * W, 3 + hash(i, 3) * 12, 2 + hash(i, 4) * 3); } }, up ? [4.2, 2.4] : [4.2, 4.2]);
  const rough = canvas(THREE, 256, 256, (g, W) => { g.fillStyle = '#ece4da'; g.fillRect(0, 0, W, W); for (let i = 0; i < 4200; i++) { g.fillStyle = i % 2 ? 'rgba(90,56,36,.14)' : 'rgba(255,250,240,.2)'; g.fillRect(hash(i, 1) * W, hash(i, 2) * W, 2 + hash(i, 3) * 4, 2 + hash(i, 4) * 3); } }, [2.4, 2.4]);
  const G = 'vec3(1.,.7,.42)*(.08+.34*exp(-max(y,0.)/3.))', add = (bin, o, cast, f = G) => S.add(K.done(bin), S.mat(o, f), bin, cast);
  add('earth', { map: earth, side: two }, 0, 'vec3(1.,.7,.42)*(.07+.3*exp(-max(vMapUv.y,0.)*3.4))'); add('brick', { map: courses(0, 5) }); add('fan', { map: courses(1, 9), side: two }); add('render', { map: rough }, 1); add('iron', {}); add('board', {}); add('dark', {});
  ['الملك', 'الله', 'الوطن'].forEach((w, i) => add('word' + i, { map: words(THREE, w, 512, 256, '#efefea', .6), alphaTest: .45, side: two }, 0, 'vec3(1.,.95,.85)*.35'));
  { const k = kit(THREE); k.put('a', k.plate(rect(-18, -3, 24, TOP), holes, HALF * 2), { z: HALF }); const m = S.add(k.done('a'), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), 'shade', 1); m.renderOrder = -1; } aroundAqueduct(THREE, S, near, up);
  return { group: S.g, update: S.update };
}

export function buildHorloge(THREE, { near = true, site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), two = THREE.DoubleSide, { b } = tools(THREE, K), W = 1.72, F = 11.1, BROWN = 0x9c8674, side = (bin, g, i, d, y = 0, c = WHITE) => K.put(bin, g, { x: Math.sin(i * PI / 2) * d, y, z: Math.cos(i * PI / 2) * d, ry: i * PI / 2, c });
  b('wall', -W, W, -1, F, -W, W, 0xfbf6ea); for (const x of [-1, 1]) for (const z of [-1, 1]) b('strip', x * 1.58 - .24, x * 1.58 + .24, -1, F, z * 1.58 - .24, z * 1.58 + .24, BROWN);
  b('stone', -1.9, 1.9, F, F + .62, -1.9, 1.9, 0xa58763); b('stone', -1.94, 1.94, F + .58, F + .66, -1.94, 1.94, 0x7f664b); b('stone', -1.84, 1.84, F + .66, F + 1.44, -1.84, 1.84, 0xa58763);
  K.put('stone', new THREE.CylinderGeometry(2.24 * Math.SQRT2, 1.9 * Math.SQRT2, .2, 4).rotateY(PI / 4).toNonIndexed(), { y: F + 1.54, c: 0x6c5846 }); b('stone', -2.24, 2.24, F + 1.62, F + 1.72, -2.24, 2.24, 0x54463a);
  for (let i = 0; i < 4; i++) {
    side('net', new THREE.PlaneGeometry(3.6, .7), i, 1.85, F + 1.05, 0xd9bd98); side('verse', new THREE.PlaneGeometry(2.9, .5), i, 1.905, F + .31); for (const s of [-1, 1]) side('star', new THREE.PlaneGeometry(.42, .42).translate(s * 1.64, 0, 0), i, 1.905, F + .31);
    // the dial: a marble disc, a dark ring and bars for the hours, doubled at twelve, three, six and nine
    side('dial', new THREE.CylinderGeometry(1.03, 1.05, .07, near ? 48 : 20).rotateX(PI / 2), i, W + .03, 9.7, 0xe4ddcd); side('iron', new THREE.TorusGeometry(.78, .028, 6, 48), i, W + .1, 9.7, 0x3b322a);
    for (let h = 0; h < 12; h++) for (const o of h % 3 ? [0] : [-.062, .062]) { const at = (w, d, z, c) => side('iron', K.box(w, .29, d).translate(o, .645, z).rotateZ(-h * PI / 6), i, W + .1, 9.7, c); at(.085, .05, .02, 0x3b322a); at(.045, .02, .056, 0xc39a68); }
    side('iron', new THREE.CylinderGeometry(.06, .06, .16, 10).rotateX(PI / 2), i, W + .12, 9.7, 0x3b322a);
  }
  // --- the low white building at its foot, and the arched opening above it
  b('wall', -5.6, -W, -1, 3.3, -3.2, 1, 0xf6f0e4); b('wall', -5.45, -W, 3.3, 3.34, -3.05, .85, 0xd8cebc); K.put('dark', K.plate(bow(0, .7, 3.5, 4.6, .55), [], .02), { x: -W - .03, ry: -PI / 2, c: 0x2c2721 }); b('door', -4.1, -3.1, 0, 2.15, 1, 1.03, 0x50606a); b('pave', -6.6, 3, -.6, .08, -4.2, 3, 0xc9b7a0);
  for (const [x, z, a] of [[-1, 2, -.5], [2, 1, .4]]) K.put('iron', new THREE.CylinderGeometry(.02, .02, .7, 5).rotateZ(PI / 2).translate(x * 1.5, F + 1, 0), { z: a, c: 0x2e2a26 });
  // hands: on the real tower they have been seen stopped at a different hour on every face; here they follow the clock of the map
  const hand = (len, w, z) => { const g = K.box(w, len + .16, .03); g.translate(0, -.16, z); return g; }, ink = S.mat({ color: 0x2c3430, vertexColors: false }, 'vec3(.1)'), hands = [0, 1, 2, 3].map(i => { const a = new THREE.Group(); a.position.set(Math.sin(i * PI / 2) * (W + .14), 9.7, Math.cos(i * PI / 2) * (W + .14)); a.rotation.y = i * PI / 2; S.g.add(a); return [hand(.5, .09, .03), hand(.74, .07, .07)].map(g => { const m = new THREE.Mesh(g, ink); a.add(m); return m; }); });
  const star = canvas(THREE, 128, 128, (g, w) => { g.fillStyle = '#6f5a43'; g.fillRect(0, 0, w, w); g.translate(64, 64); g.strokeStyle = '#c9ab84'; g.lineWidth = 9; for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); g.beginPath(); g.moveTo(13, -18); g.lineTo(22, 20); g.lineTo(56, 30); g.stroke(); } });
  const strip = canvas(THREE, 128, 256, (g, w, h) => { g.fillStyle = '#e9d7bd'; g.fillRect(0, 0, w, h); for (const [d, c, l] of [[2.5, '#a98d6c', 9], [0, '#c9ae8b', 5]]) { g.strokeStyle = c; g.lineWidth = l; for (const y of [0, 128, 256]) { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64 + d, y + d); g.bezierCurveTo(64 + s * 30 + d, y + 18, 64 + s * 62 + d, y + 40, 64 + s * 40 + d, y + 64 + d); g.bezierCurveTo(64 + s * 20 + d, y + 86, 64 + s * 52 + d, y + 104, 64 + d, y + 128 + d); g.stroke(); g.beginPath(); g.ellipse(64 + s * 20 + d, y + 64 + d, 9, 24, s * .5, 0, TAU); g.stroke(); } } } }, [.48, .96]);
  const G = 'vec3(1.,.86,.62)*(.13+.34*exp(-max(y,0.)/4.5))', t = n => tex(THREE, n), add = (bin, o, cast, f = G) => S.add(K.done(bin), S.mat(o, f), bin, cast);
  add('wall', {}, 1); add('strip', { map: strip }); add('stone', { map: t('plaster') }, 1); add('net', { map: t('net') }); add('star', { map: star }); add('verse', { map: words(THREE, 'وكذلك جعلناكم أمة وسطا', 1024, 176, '#33261a', .66), transparent: true, alphaTest: .3, polygonOffset: true, polygonOffsetFactor: -2 }); add('dial', { roughness: .5 }, 0, 'vec3(1.,.93,.78)*.55'); add('iron', {}, 0, 'vec3(.12)'); add('dark', {}); add('door', {}); add('pave', {});
  let last = -1; const turn = () => { const s = secOfDay(state.ms) / 60, m = Math.floor(s * 2) / 2; if (m === last) return; last = m; for (const [h, n] of hands) { h.rotation.z = -m / 720 * TAU; n.rotation.z = -m / 60 * TAU; h.updateMatrix(); n.updateMatrix(); } };
  return { group: S.g, update: o => { S.update(o); turn(); } };
}
