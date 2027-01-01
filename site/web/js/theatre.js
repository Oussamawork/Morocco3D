// Grand Théâtre de Rabat (Zaha Hadid Architects) with its forecourt and the lawn amphitheatre. Metres from the landmark, x = east, y up, z = south.
// The plan is traced from a scaled top view; heights are read from photographs, so they are estimates (about 32 m to the roof).
import { kit, stage, canvas } from './hassan.js';
import { sheet, palms, mix, clamp } from './shapes.js';
const TAU = Math.PI * 2, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const lerp = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), xyz = p => [p[0], p[2], -p[1]];

// Stations round the shell, from the entrance nose in the west over north, east and south. Points are [east, north, height]:
// lower edge, widest line, top of the lower shell, foot of the upper shell, edge of the roof. Where 3 and 4 differ, a terrace with glass opens.
const RING = [
  [[-78, 19.8, 8.2], [-79.6, 19, 16.5], [-76, 21, 19.2], 0, [-70.5, 23, 21]], [[-76.8, 31, 8.3], [-78.4, 31, 17], [-75.5, 31, 19.4], 0, [-70, 32, 21.2]],
  [[-72.6, 43.4, 8.5], [-74, 44, 17], [-71.5, 42.8, 19.6], 0, [-67, 40.5, 21.6]], [[-60.6, 49, 8.8], [-62, 50, 17], [-61, 47.5, 20.4], 0, [-56, 42, 23.2]],
  [[-38, 50, 9.6], [-43, 52.3, 17], [-43, 49.5, 22], 0, [-36, 42, 26.5]], [[-18, 51, 12.4], [-20, 55, 16.5], [-19, 51.5, 23.6], 0, [-14, 41.5, 29.4]],
  [[-2, 51.5, 12.6], [-4, 55.5, 16], [-2, 51.5, 24], 0, [4, 40, 31]], [[12, 50, 8], [10, 52.5, 15], [11, 48, 24], 0, [15, 36.5, 31.3]],
  [[20, 47, 0], [21, 48, 14], [21, 44.5, 23.8], 0, [25, 32, 31.1]], [[36, 36.5, 0], [38, 38.5, 15], [38.5, 36, 21.6], [37, 33, 24], [36, 26, 30.2]],
  [[50, 27, 0], [53, 29, 16.4], [54, 28.6, 20.6], [47, 22, 24.4], [43.5, 19.5, 28.6]], [[58, 20, 0], [63.4, 22.6, 17.6], [64, 22, 20.5], [50.5, 14.5, 24.4], [46, 13.5, 28.5]],
  [[53, 9, 0], [57.8, 8, 17.4], [58.5, 8, 20.4], [49, 6, 24.5], [44.5, 6, 29]], [[45.5, -4, 0], [49.2, -7, 16.6], [49.5, -7, 20.2], [41, -5, 25], [37, -3, 30]],
  [[37, -12, 0], [38, -13, 14], [38, -12.5, 18.6], [36, -9, 26], [33, -6, 30.6]], [[21, -20.5, 10], [21, -23.4, 14.6], [21.5, -22.6, 19.4], [22, -18, 25.6], [20, -8, 30.7]],
  [[8, -21, 6.4], [9, -23.8, 12.4], [9, -22, 20], [9, -17, 27.2], [10, -8, 30.4]], [[-9, -19.6, -1.5], [-7, -22, 11.4], [-7, -20, 20], [-7, -15.6, 26], [-8, -8, 29.6]],
  [[-22, -16, 8], [-22, -18.6, 13.8], [-22, -17, 20], [-22, -14.4, 22.4], [-22, -7, 27.6]], [[-36, -11.5, 11.6], [-38, -14, 15.6], [-36.5, -12, 20.4], 0, [-36, -4.5, 25]],
  [[-53, -.4, 9.4], [-55, -1, 16], [-52.5, 1, 19.5], 0, [-51, 6, 22.8]], [[-67.7, 11, 8.3], [-69, 10.5, 16.3], [-66, 12.5, 19.2], 0, [-63, 15.5, 21.6]],
].map(s => s.map(p => p || s[2])), M = RING.length;
const cat = (a, b, c, d, t) => b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3));
const ring = (u, k) => { u = (u % M + M) % M; const i = Math.floor(u), q = j => RING[(j + M) % M][k], p = cat(q(i - 1), q(i), q(i + 1), q(i + 2), u - i); p[2] = Math.max(0, p[2]); return p; };
const ridge = p => { const e = clamp(p[0] * .6, -36, 26), t = clamp((e + 36) / 34, 0, 1); return [e, 17 + e * .02, mix(29.2, 32.3, t * t * (3 - 2 * t))]; };
const roof = (u, t) => { const r = ring(u, 4), c = ridge(r), q = lerp(r, c, t); const k = (u % M + M) % M - 17.75; q[2] = mix(r[2], c[2], 1 - (1 - t) ** 2.1) - 1.5 * Math.exp(-k * k * 5) * Math.sin(Math.PI * clamp(t * 1.5 + .25, 0, 1)); return q; };
const line = (P, n, loop) => { const L = P.length, o = [], q = j => P[loop ? (j + L) % L : clamp(j, 0, L - 1)]; for (let i = 0; i < L - (loop ? 0 : 1); i++) for (let k = 0; k < n; k++) o.push(cat(q(i - 1), q(i), q(i + 1), q(i + 2), k / n)); if (!loop) o.push(P[L - 1]); return o; };

// The tail: the roof runs down beside the open stair, meets the ground, turns east and dies out along the amphitheatre.
// Across, from the west: underside, shoulder, crest outside and inside, stair left and right, low rib inside and outside, underside.
const TAIL = [
  [[20, -12, 14], [20.5, -12, 19], [23, -3, 30.4], [41, -4, 25.6], [41.4, -4, 19.4], [47.5, -4, 19.4], [48, -5, 20.8], [49.7, -6.6, 20.3], [47, -6, 13]],
  [[21.5, -20.5, 11], [20.8, -23.2, 18.8], [23.6, -14, 29.6], [36, -13, 25.8], [36.4, -13, 18.7], [42.3, -14, 18.7], [42.6, -14, 20.2], [45.6, -14, 19.7], [43, -14, 12.5]],
  [[23, -28, 11.2], [21.4, -27.5, 17], [24, -26, 25.6], [33.6, -26, 22.6], [34, -26, 15.8], [41, -26, 15.8], [41.3, -26, 17.4], [44, -26, 16.9], [42, -26, 11.4]],
  [[25, -40, 10.4], [23, -40, 15], [26, -40, 20.6], [33.6, -40, 18.2], [34, -40, 12.2], [41, -40, 12.2], [41.2, -40, 13.8], [43.8, -40, 13.3], [42, -40, 9]],
  [[27, -54, 8.2], [25.5, -54, 11.6], [28, -54, 15.8], [34, -54, 14], [34.4, -54, 8.6], [41, -54, 8.6], [41.2, -54, 10.1], [44.6, -54, 9.4], [43, -54, 5.2]],
  [[29.5, -67, 4.6], [28.4, -67, 7.6], [30.4, -66.6, 11.6], [35, -65.5, 10.3], [35.4, -65.4, 5], [42, -63, 5], [42.3, -62.8, 6.2], [49, -62.6, 5], [48.6, -62.4, .2]],
  [[34, -79.4, 1.6], [33, -80, 4.2], [35.2, -78.6, 7.6], [38, -75.4, 7.2], [38.8, -74.4, 1.9], [48, -69, 1.9], [48.6, -68.6, 2.8], [59, -69, 2.2], [59.6, -68.6, 0]],
  [[46, -86, 0], [45, -86.6, 2.4], [46.6, -84.6, 5], [48, -81.2, 4.7], [48.4, -80.4, .5], [62, -74.8, .5], [62.4, -74.5, 1.2], [75, -73.8, 1], [75.6, -73.4, 0]],
  [[76, -91.4, 0], [75.6, -91.6, 1.2], [76.2, -90.2, 2.8], [76.8, -88, 2.6], [77, -87.4, .22], [86, -78.8, .22], [86.2, -78.6, .4], [91, -78.3, .35], [91.4, -78, 0]],
  [[127, -97.4, 0], [127, -97.4, .1], [127, -97, .24], [127, -96.6, .24], [127, -96.4, .2], [99, -81, .2], [99.2, -80.9, .2], [99.6, -80.8, .2], [100, -80.6, 0]],
];

// Grounds, traced in the pixels of the top view: .375 m each, centre at (756, 386).
const G = P => P.map(([x, y]) => [(x - 756) * .375, (386 - y) * .375 - 4]);
const COURT = G([[230, 325], [170, 265], [270, 250], [395, 240], [440, 215], [500, 170], [540, 152], [640, 166], [740, 201], [850, 221], [905, 226], [940, 262], [985, 312], [992, 345], [1006, 380], [986, 440], [945, 500], [890, 526], [866, 540], [905, 562], [1015, 592], [1100, 637], [1155, 661], [900, 626], [760, 588], [690, 570], [620, 522], [545, 465], [528, 440], [505, 408], [470, 400], [440, 402], [395, 332], [330, 327]]);
const LAWN = G([[994, 336], [1060, 390], [1130, 440], [1185, 470], [1222, 520], [1242, 575], [1238, 608], [1190, 614], [1080, 602], [1015, 588], [960, 565], [905, 536], [885, 527], [945, 502], [988, 442], [1008, 382]]);
const BEDS = [[[305, 278], [385, 272], [392, 285], [310, 292]], [[180, 290], [275, 281], [285, 293], [190, 300]], [[365, 332], [380, 326], [443, 385], [425, 392]]].map(G);
const TURN = G([[365, 452], [405, 422], [468, 400], [505, 408], [529, 440], [518, 466], [468, 498], [438, 508]]), ISLE = G([[405, 452], [480, 415], [507, 445], [430, 490]]);
const PATHS = [[4.6, .1, [[985, 318], [1080, 380], [1180, 445], [1228, 505], [1250, 565], [1250, 604], [1225, 620], [1130, 611], [1060, 601]]], [2.2, .12, [[995, 345], [1050, 385], [1092, 440], [1080, 470], [1040, 505], [975, 528], [915, 530]]]].map(([w, y, p]) => [w, y, G(p)]);
const STEPS = [0, 1, 2].map(k => G([[978 - k * 5, 318 + k * 2], [1000 - k * 5, 380], [978 - k * 5, 440 - k * 2], [940 - k * 4, 490 - k * 5], [875, 516 - k * 5], [770, 513 - k * 4]]));
const WALLS = [[1.1, [[985, 312], [1080, 372], [1170, 432]]], [.95, [[1185, 435], [1240, 495], [1270, 555], [1270, 608], [1240, 631], [1130, 621], [1010, 603]]], [.65, [[1207, 440], [1266, 500], [1293, 565], [1290, 615], [1255, 646], [1120, 640]]]].map(([h, p]) => [h, G(p)]);
const RIVER = G([[250, 38], [380, 52], [500, 78], [640, 122], [760, 166], [880, 212], [1000, 254], [1120, 300], [1240, 364], [1340, 426]]);
// the same ground for theatre-park.js, which leaves it free
export const SITE = { areas: [COURT, line(LAWN, 4, true), line(TURN, 4, true)], walk: [PATHS[0][0], line(PATHS[0][2], 5)] };
export const GROUNDS = [[-160, 48], [-90, 86], [-20, 70], [60, 50], [120, 20], [200, -50], [205, -105], [40, -100], [-60, -60], [-150, 0]];

const GLOW = { shell: 'vec3(1.,.76,.42)*(.12+.6*exp(-y/8.))', tail: 'vec3(1.,.72,.34)*(.5+.3*exp(-y/7.))', glass: 'vec3(21.,8.2,2.3)*(.75+.25*sin(vLoc.x*.9)*sin(vLoc.z*.8))', floor: 'vec3(1.,.76,.42)*(.07+.34*exp(-length(vLoc.xz-vec2(-10.,-8.))/55.))' };

export function buildTheatre(THREE, { near = true, site } = {}) {
  const K = kit(THREE), S = stage(THREE, site), two = THREE.DoubleSide, sub = near ? 9 : 3, cols = M * sub, SH = (r, f = false) => sheet(THREE, r, f);
  const run = [0]; for (let i = 1; i <= cols; i++) { const a = ring((i - 1) / sub, 1), b = ring(i / sub, 1); run.push(run[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const row = (f, v) => { const r = []; for (let i = 0; i <= cols; i++) r.push([...xyz(f(i / sub)), run[i], v]); return r; };
  // thin joints follow the flow of the shell; upright joints are shorter and fainter
  const skin = canvas(THREE, 256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) { const k = hash(j, 3); g.fillStyle = `rgba(120,108,90,${.02 + k * .05})`; g.fillRect(0, j * 64, w, 64); g.fillStyle = 'rgba(92,84,74,.5)'; g.fillRect(0, j * 64, w, 4); g.fillStyle = 'rgba(92,84,74,.2)'; g.fillRect(j * 97 % 256, j * 64, 3, 64); } }, [12, 4]);
  const white = (o, f) => S.mat({ vertexColors: false, color: 0xf3efe6, map: skin, roughness: .55, side: two, ...o }, f || GLOW.shell);
  // lower shell: from its free lower edge over the widest line up to the terraces
  const low = [], A = near ? [0, .3, .6, .85] : [0, .6];
  for (const t of A) low.push(row(u => lerp(ring(u, 0), ring(u, 1), t), t * 9)); low.push(row(u => { const b = ring(u, 1); return b.map((v, k) => v * .84 + ring(u, 0)[k] * .06 + ring(u, 2)[k] * .1); }, 9.6));
  for (const t of near ? [.2, .45, .7, 1] : [1]) low.push(row(u => lerp(ring(u, 1), ring(u, 2), t), 10 + t * 6)); S.add(SH(low), white(), 'lower-shell', 1);
  // upper shell and roof in one surface
  const up = []; for (const t of near ? [0, .25, .5, .75] : [0, .5]) up.push(row(u => { const a = ring(u, 3), b = ring(u, 4), p = lerp(a, b, t), out = Math.sin(Math.PI * t); p[2] += out * 1.1; return p; }, 16 + t * 8));
  for (const t of near ? [0, .04, .1, .18, .28, .4, .55, .75, 1] : [0, .15, .4, 1]) up.push(row(u => roof(u, t), 24 + t * 22)); S.add(SH(up), white({ color: 0xf5f0e4 }), 'roof', 1);
  // terraces behind the parapet, and the glass under the roof
  const gap = u => { const a = ring(u, 2), b = ring(u, 3); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }, inward = (u, d, dh) => { const a = ring(u, 2), b = ring(u, 3), g = gap(u), t = g < .05 ? 0 : Math.min(d / g, .4), p = lerp(a, b, t); p[2] = a[2] + dh * Math.min(1, g / 2.5); return p; };
  K.put('deck', SH([row(u => ring(u, 2), 0), row(u => inward(u, .8, 0), 1)]), { c: 0xfaf6ee }); K.put('deck', SH([row(u => inward(u, .8, 0), 0), row(u => inward(u, .85, -1.1), 1), row(u => { const p = ring(u, 3); p[2] = inward(u, .8, -1.1)[2]; return lerp(p, ridge(p), .06); }, 2)]), { c: 0xcfc3b0 });
  S.add(K.done('deck'), S.mat({ roughness: .7, side: two }, GLOW.tail), 'terraces');
  const pane = canvas(THREE, 128, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#2c3d49'); q.addColorStop(1, '#4d6675'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(190,212,222,.22)'; g.beginPath(); g.moveTo(20, 0); g.lineTo(60, 0); g.lineTo(30, h); g.lineTo(-10, h); g.fill(); g.strokeStyle = '#1b252c'; g.lineWidth = 7; g.strokeRect(0, 0, w, h); }, [3, 1]);
  const glass = f => S.mat({ vertexColors: false, map: pane, roughness: .14, metalness: .35, side: two }, f || GLOW.glass);
  const cut = (f, h, d) => u => { const p = f(u), c = ridge(p), L = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1; return [p[0] + (c[0] - p[0]) / L * d, p[1] + (c[1] - p[1]) / L * d, h ?? p[2]]; };
  K.put('glass', SH([row(u => cut(v => ring(v, 3), null, .5)(u), 0), row(u => { const p = cut(v => ring(v, 3), null, .7)(u); p[2] = inward(u, .8, -1.1)[2]; return p; }, 3)]));
  // foyer glass leans in under the lower edge; the entrance under the nose lies deeper
  const deep = u => { const v = (u + M) % M, d = Math.min(Math.abs(v - 1), M - Math.abs(v - 1)); return 1.6 + 6.5 * clamp(1.9 - d * .75, 0, 1) + 8 * clamp(1.6 - Math.abs(v - 15.3), 0, 1); }, lip = u => { const p = cut(v => ring(v, 0), null, deep(u))(u); p[2] = p[2] < .4 ? 0 : p[2] + .35; return p; };
  S.add(SH([row(u => ring(u, 0), 0), row(lip, 2)]), white({ color: 0xcfc8bb }, GLOW.tail), 'soffit');
  K.put('glass', SH([row(lip, 0), row(u => lerp(lip(u), cut(v => ring(v, 0), 0, deep(u) + 1.5)(u), .5), 3), row(u => { const p = lip(u), h = p[2]; const q = cut(v => ring(v, 0), 0, deep(u) + 1.5 + h * .12)(u); return q; }, 6)])); S.add(K.done('glass'), glass(), 'glass');

  // ribbons in the roof: three nested slots at the west corner, three over the south terrace that run on into the tail
  const T = line(TAIL.map(r => r.flat()), near ? 8 : 3).map(r => Array.from({ length: 9 }, (_, k) => r.slice(k * 3, k * 3 + 3)));
  const ribbon = (f, w, n, bin = 'slot', c = 0x2b3136) => { const a = [], b = []; for (let i = 0; i <= n; i++) { const t = i / n, p = f(t, 0), q = f(t, w * Math.sin(Math.PI * clamp(t * .94 + .03, 0, 1)) ** .7); a.push(xyz(p)); b.push(xyz(q)); } K.put(bin, SH([a, b]), { c }); };
  const lifted = (u, t, o) => { const p = roof(u, t); p[2] += o; return p; }, N = near ? 48 : 18;
  for (let k = 0; k < 3; k++) { const a = 18.6 + k * .28 - M, b = 3.1 - k * .35, t0 = .035 + k * .085; const at = (t, w) => lifted(mix(a, b, t), t0 + .05 * (1 - t) ** 3 + w, .16); ribbon(at, .042, N); if (near) ribbon((t, w) => lifted(mix(a, b, t), t0 + .05 * (1 - t) ** 3 - .006 + (w ? 0 : -.012), .3), 1, N, 'lip', 0xfffaf0); }
  const face = (u, t) => { if (t >= 0) return lifted(u, t, .22); const p = lerp(ring(u, 3), ring(u, 4), 1 + t); p[2] += Math.sin(Math.PI * (1 + t)) * 1.1 + .15; p[1] -= .2; return p; };
  for (let k = 0; k < 3; k++) { const P = [[17.5, .34], [17.1, .29], [16.65, .23], [16.1, .15], [15.75, .02], [15.8, -.3], [15.95, -.62]].map(([u, t], i) => [u + k * [.05, .1, .2, .3][Math.min(i, 3)], i < 4 ? t * (1 - k * .3) : t, 0]);
    const L = line(P, near ? 7 : 3).map(([u, t]) => face(u, t)), a = [], b = []; L.forEach((p, i) => { const q = L[Math.max(0, i - 1)], n = L[Math.min(L.length - 1, i + 1)], d = Math.hypot(n[0] - q[0], n[1] - q[1], n[2] - q[2]) || 1, w = .5 * Math.sin(Math.PI * clamp(i / (L.length - 1), .02, .98)) ** .6, x = -(n[1] - q[1]) / d * w, y = (n[0] - q[0]) / d * w; a.push(xyz([p[0] - x, p[1] - y, p[2]])); b.push(xyz([p[0] + x, p[1] + y, p[2]])); }); K.put('slot', SH([a, b]), { c: 0x2b3136 }); }
  S.add(K.done('slot'), S.mat({ roughness: .4, side: two, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }, 'vec3(30.,15.,4.5)'), 'slots'); if (near) S.add(K.done('lip'), S.mat({ roughness: .5, side: two }, GLOW.tail), 'slot-lips');

  // tail, in strips so that its edges stay sharp
  let far = 0; const dist = T.map((r, i) => i ? far += Math.hypot(r[2][0] - T[i - 1][2][0], r[2][1] - T[i - 1][2][1]) : 0);
  const strip = (ks, v0, dv) => SH(T.map((r, i) => ks.map((k, j) => [...xyz(Array.isArray(k) ? lerp(r[k[0]], r[k[1]], k[2]) : r[k]), dist[i], v0 + j * dv])));
  for (const [ks, dv] of [[[0, 1, [1, 2, .5], [1, 2, .9]], 3], [[[1, 2, .9], 2, 3], 3.4], [[3, 4], 7], [[5, 6], 1], [[6, 7], 2.5], [[7, 8], 5]]) K.put('tail', strip(ks, 0, dv)); K.put('tail', strip([8, 0], 0, 14), { c: 0xb9b0a2 });
  S.add(K.done('tail'), S.mat({ color: 0xf5f1e8, map: skin, roughness: .55, side: two }, GLOW.tail), 'tail', 1);
  // the stair: flights with landings
  const tread = canvas(THREE, 256, 16, (g, w, h) => { g.fillStyle = '#e6dccb'; g.fillRect(0, 0, w, h); for (let i = 0; i < 20; i++) { g.fillStyle = 'rgba(88,76,60,.55)'; g.fillRect(i * 9.6, 0, 4, h); } }, [7.5, 1]);
  S.add(SH(T.map((r, i) => [[...xyz(r[4]), dist[i], 0], [...xyz(r[5]), dist[i], 1]])), S.mat({ vertexColors: false, map: tread, roughness: .85, side: two }, GLOW.tail), 'stair');
  const led = (P, w) => K.put('led', SH([P.map(xyz), P.map(p => xyz([p[0], p[1], p[2] + w]))])); led(T.slice(near ? 6 : 2, near ? 62 : 24).map(r => { const p = lerp(r[4], r[3], .12); p[0] += .15; return p; }), .35);

  // roots: two concrete ribs grow out of the forecourt and carry the nose; they run on as low walls in front of the foyer glass
  const roots = [[[[-135, 46, 0], [-135, 47, .1], [-135, 47.3, 0]], [[-108, 43.6, 0], [-108, 48.3, 2.6], [-108, 49.3, 0]], [[-92, 42.6, 0], [-92, 50, 5.4], [-92, 52, 0]], [[-74, 41, 0], [-74, 49.4, 8.9], [-73, 54, 0]], [[-57, 44, 0], [-57, 49.4, 9.4], [-54, 55.6, 0]], [[-40, 46, 0], [-39, 50.6, 9.8], [-34, 54.6, 0]], [[-26, 48, 0], [-28, 50.4, 6], [-26, 52.4, 0]]],
    [[[-135, 32.4, 0], [-135, 32, .1], [-135, 31, 0]], [[-110, 32.6, 0], [-110, 30.6, 2.4], [-110, 27.4, 0]], [[-92, 28.6, 0], [-92, 25.6, 5.4], [-92, 19, 0]], [[-76, 21.6, 0], [-76, 17.6, 8.2], [-73, 5, 0]], [[-68, 14, 0], [-68, 10.6, 8.8], [-65, -2, 0]], [[-59, 6.5, 0], [-59.4, 3.6, 9.2], [-57.5, -7, 0]], [[-52, 0, 0], [-54.4, .2, 4], [-52, -5.6, 0]]],
    [[[-8, -18, 0], [-8, -20.4, .1], [-7, -24, 0]], [[-1, -18, 0], [-1, -21.6, 4.2], [-.5, -25.6, 0]], [[7, -17, 0], [7, -21.4, 6.8], [7.5, -26, 0]], [[13, -17, 0], [13, -20.6, 4.4], [13.5, -24, 0]], [[18, -17, 0], [18, -19, .1], [18, -21, 0]]]];
  for (const r of roots) { const q = line(r.map(p => p.flat()), near ? 8 : 3); let L = 0; const rows = q.map((p, i) => { if (i) L += Math.hypot(p[3] - q[i - 1][3], p[4] - q[i - 1][4]); const a = p.slice(0, 3), b = p.slice(3, 6), c = p.slice(6, 9); b[2] = Math.max(.05, b[2]); a[2] = c[2] = 0; const m = lerp(b, c, .5), k = lerp(b, a, .5); m[2] *= 1.1; return [a, k, b, m, c].map((s, j) => [...xyz(s), L, j * 2.6]); }); K.put('root', SH(rows)); }
  S.add(K.done('root'), S.mat({ color: 0xe0dace, map: skin, roughness: .75, side: two }, 'vec3(1.,.76,.42)*(.2+.5*exp(-y/5.))'), 'roots', 1); led(line([[-134, 45.6, .15], [-108, 43.2, .15], [-92, 42.2, .15], [-78, 41, .15]], 6), .35);
for (const q of [[[2.2, -26.1, 0], [10.6, -25.7, 0], [8.4, -24.6, 3.6], [5.4, -24.9, 3.6]], [[-68.4, 1.6, 1.4], [-63.4, -4.2, 1.4], [-64.4, -.6, 5.2], [-69.2, 3.6, 5.2]], [[59.6, 17, 0], [58, 13.8, 0], [58.6, 13.6, 3.2], [60.2, 16.8, 3.2]]]) K.put('lens', SH([[q[0], q[1]].map(xyz), [q[3], q[2]].map(xyz)]));
  S.add(K.done('lens'), S.mat({ color: 0x23292d, roughness: .3, side: two }, 'vec3(36.,17.,5.)'), 'side-door');   // low door at the foot by the tail

  grounds(THREE, K, S, near, SH, led);
  S.lamp(K.done('led'), 0xffd58a, 2.4).material.side = two;
  S.update({}); return { group: S.g, update: S.update };
}

function grounds(THREE, K, S, near, SH, led) {
  const two = THREE.DoubleSide, area = (bin, P, y, c = 0xffffff) => K.put(bin, new THREE.ShapeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(...p)))).rotateX(-Math.PI / 2), { y, c }), soft = (P, n = near ? 5 : 2) => line(P, n, true);
  const flat = (o, f, r) => S.mat({ side: two, roughness: .92, polygonOffset: true, polygonOffsetFactor: -1 - r, polygonOffsetUnits: -4 - r * 4, ...o }, f);
  const pave = canvas(THREE, 256, 256, (g, w) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const k = 214 + hash(i, j) * 16; g.fillStyle = `rgb(${k},${k * .925 | 0},${k * .82 | 0})`; g.fillRect(i * 32, j * 32, 32, 32); } g.strokeStyle = 'rgba(110,94,72,.28)'; for (let i = 0; i < 8; i++) { g.strokeRect(i * 32, -2, 32, w + 4); g.strokeRect(-2, i * 32, w + 4, 32); } }, [9.6, 9.6]);
  const turf = canvas(THREE, 256, 256, (g, w) => { g.fillStyle = '#587d39'; g.fillRect(0, 0, w, w); for (let i = 0; i < 3600; i++) { g.fillStyle = ['rgba(40,72,22,.22)', 'rgba(140,170,82,.2)', 'rgba(84,122,46,.25)'][i % 3]; g.fillRect(hash(i, 1) * w, hash(i, 2) * w, 2 + hash(i, 3) * 5, 2 + hash(i, 4) * 5); } }, [14, 14]);
  const wide = (bin, P, w, y, c) => { const q = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / d * w / 2, n = (b[0] - a[0]) / d * w / 2; return [1, -1].map(s => [p[0] + x * s, y, -p[1] - n * s, p[0] + x * s, p[1] + n * s]); }); K.put(bin, SH(q), { c }); };
  area('court', COURT, .04); area('grass', soft(LAWN), .06); for (const b of BEDS) area('grass', b, .1); area('road', soft(TURN), .08, 0x5b5e61); area('grass', soft(ISLE, 3), .12);
  for (const [w, y, p] of PATHS) wide('path', line(p, 5), w, y, 0xf4ecdc); wide('kerb', soft(TURN).concat([soft(TURN)[0]]), .4, .13, 0xe9e2d4); wide('kerb', soft(ISLE, 3).concat([soft(ISLE, 3)[0]]), .3, .14, 0xf1ebdf);
  for (const p of STEPS) wide('kerb', line(p, 5), .4, .14, 0xf6f0e4);
  S.add(K.done('court'), flat({ map: pave }, GLOW.floor, 0), 'forecourt').renderOrder = -2; S.add(K.done('grass'), flat({ map: turf }, 'vec3(1.,.9,.6)*.08', 1), 'lawns').renderOrder = -1.9; S.add(K.done('road'), flat({}, GLOW.floor, 1), 'turning-circle').renderOrder = -1.95;
  S.add(K.done('path'), flat({ map: pave }, GLOW.floor, 2), 'paths').renderOrder = -1.8; S.add(K.done('kerb'), flat({}, GLOW.floor, 3), 'kerbs').renderOrder = -1.7;
  if (!near) return;
  // low walls round the lawn amphitheatre, its small stage, and the flag on the turning circle
  for (const [h, p] of WALLS) { const P = line(p, 6); for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); K.put('wall', K.box(L + .1, h, .5), { x: (a[0] + b[0]) / 2, z: -(a[1] + b[1]) / 2, ry: Math.atan2(b[1] - a[1], b[0] - a[0]) }); } }
  K.put('wall', K.box(6, .5, 10), { x: 177, z: 71, ry: .28 }); S.add(K.done('wall'), S.mat({ color: 0xe9e2d5, roughness: .8 }, GLOW.floor), 'amphitheatre-walls', 1);
  const F = [-107.7, 38.6]; K.put('pole', K.lathe([[0, 0], [.22, 0], [.1, 22], [0, 22]], 8), { x: F[0], z: F[1] });
  const post = [[-150, 8], [-128, 22], [-118, 60], [-96, 66], [-70, 74], [-66, -20], [-48, -34], [-30, -46], [-10, -54], [12, -62], [60, -88], [84, -96], [74, 20], [82, 0], [74, -22], [60, -36], [150, 6], [164, -24], [-126, -8], [-88, -10], [-60, -52], [-36, -68]];
  for (const [e, n] of post) { K.put('pole', K.lathe([[0, 0], [.12, 0], [.07, 8], [0, 8]], 6), { x: e, z: -n }); K.put('bulb', K.box(.9, .1, .3), { x: e, y: 7.95, z: -n }); }
  let left = 0; const R = line(RIVER, 12); for (let i = 1; i < R.length; i++) { left += Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]); if (left < 11) continue; left = 0; K.put('pole', K.lathe([[0, 0], [.1, 0], [.07, 4], [0, 4]], 5), { x: R[i][0], z: -R[i][1] }); K.put('bulb', K.box(.4, .3, .4), { x: R[i][0], y: 3.9, z: -R[i][1] }); }
  S.add(K.done('pole'), S.mat({ color: 0x474c4e, roughness: .5, metalness: .3 }), 'posts'); S.lamp(K.done('bulb'), 0xffe9bf, 2);
  const flag = canvas(THREE, 192, 128, (g, w, h) => { g.fillStyle = '#c1272d'; g.fillRect(0, 0, w, h); g.strokeStyle = '#006233'; g.lineWidth = 6; g.beginPath(); for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i * TAU * 2 / 5; g[i ? 'lineTo' : 'moveTo'](w / 2 + Math.cos(a) * 30, h / 2 + Math.sin(a) * 30); } g.closePath(); g.stroke(); }), rows = [];
  for (let j = 0; j <= 4; j++) rows.push(Array.from({ length: 13 }, (_, i) => [F[0] + .1 + i * .45, 18 + j * .95 - i * .05, F[1] + Math.sin(i * .8) * .35 * i / 12, i / 12, j / 4])); S.add(SH(rows), S.mat({ vertexColors: false, map: flag, side: two }, 'vec3(1.,.85,.6)*.5'), 'flag', 1);
  palms(THREE, K, S, G([[325, 283], [338, 280], [350, 282], [378, 333], [384, 342], [398, 352], [408, 360], [420, 372], [430, 384]]).map(([e, n]) => [e, 0, -n, .8]));
  const bush = G([[695, 588], [712, 593], [762, 604], [800, 612], [820, 614], [836, 616], [560, 482], [600, 512], [640, 540]]); S.many(new THREE.IcosahedronGeometry(1.9, 1).scale(1, .85, 1).translate(0, 2.6, 0), S.mat({ vertexColors: false, color: 0x4c6b34, flatShading: true }), 'shrubs', bush.map(([e, n], i) => { const k = .8 + hash(i) * .5; return [e, 0, -n, k, k, i]; }), 1);
}
