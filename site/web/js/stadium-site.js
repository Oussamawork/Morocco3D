// Everything around Prince Moulay Abdellah Stadium: gates, footbridges, the Olympic stadium, the covered hall, the pool, lights and trees.
// Metres from the stadium centre, x = east, y up, z = south. Traced from a 0.5 m satellite photo; heights are read from photographs.
import { kit, stage, canvas } from './hassan.js';
import { ground } from './geo.js';
import { flags } from './flag.js';
// foot of a tree above the forecourt (43 m): outside the levelled ground the slope may rise over the planted strip
const foot = (x, y, up) => up > 0 && Math.hypot(x, y) > 222 && Math.hypot(x + 196, y + 297) > 162 ? Math.max(up, ground(-6.88907 + x / 92330, 33.95979 + y / 110940) - 43) : up;
const TAU = Math.PI * 2, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };

// the white shells over the turnstiles, tip to tip, as [east, north]
const SHELLS = [[[94, 248], [77, 209]], [[94, 187], [120, 170]], [[122, 167], [144, 143]], [[146, 141], [164, 111]], [[166, 108], [179, 78]], [[180, 76], [189, 43]], [[189, 37], [191, 3]], [[219, 188], [250, 175]]];
const FENCE = [[[191, 3], [189, -34], [180, -66], [160, -104], [126, -139], [79, -170], [73, -162], [33, -174], [-14, -177], [-40, -174]], [[94, 187], [73, 198], [77, 209]], [[94, 248], [100, 262], [130, 350], [158, 358], [262, 316]], [[98, 246], [219, 188]], [[250, 175], [292, 164]], [[-94, -178], [-60, -262], [-50, -318], [-58, -372], [-92, -412]]];
const WALLS = [[[-316, -101], [-294, -126], [-192, -152]], [[-231, 14], [-191, -148]], [[-14, -178], [36, -240]], [[24, -176], [60, -214]], [[-110, -181], [-70, -245]], [[-82, -372], [-36, -390]], [[-206, -423], [-150, -470]]];
const PARK = [[124, 204], [154, 207], [161, 160], [184, 206], [190, 159], [201, 185], [207, 134], [224, 110], [230, 168], [236, 145], [248, 159], [251, 113], [264, 142], [194, 113], [212, 82], [213, 108], [102, 262], [92, 282], [104, 300], [116, 318], [123, 283], [96, 330], [131, 345], [147, 131], [168, 128], [180, 100], [205, 62], [226, 60], [120, 190], [140, 178], [60, 214], [40, 226], [-205, -20, -4.5], [-222, -60, -3], [-240, -100, -2], [-262, -60, -4.5], [-250, -128, -1.5], [-360, -150, -6.5], [-332, -120, -6], [-400, -205, -6], [-376, -240, -4]];
const HALL = [[159, 345], [253, 306], [213, 211], [120, 250]], POOL = [[230, 439], [221, 436], [213, 431], [208, 423], [205, 415], [206, 405], [210, 393], [216, 382], [229, 366], [247, 352], [262, 346], [278, 342], [291, 341], [300, 342], [310, 344], [319, 351], [323, 357], [325, 365], [322, 383], [313, 401], [306, 409], [294, 421], [282, 429], [272, 434], [262, 437], [252, 439]];
// planted strips: polygon, spacing, share of palms, ground height against the forecourt. A third number after a position is that height too.
const GROVES = [[[[196, 0], [226, 52], [232, 40], [196, -40], [150, -112], [96, -176], [66, -216], [60, -206], [128, -142], [184, -72]], 8, 0, 1.3], [[[243, 20], [262, 58], [300, 118], [312, 112], [276, 40], [252, 0]], 8, 0, 2.2], [[[222, -20], [236, -4], [250, -22], [160, -150], [80, -258], [64, -248]], 9, 0, 2.7], [[[-46, -212], [-30, -222], [28, -292], [8, -318], [-28, -330], [-58, -322], [-60, -262]], 9, 0, 1.6], [[[238, 215], [262, 238], [272, 212], [256, 186], [240, 188]], 9, .2, 0], [[[268, 262], [282, 306], [318, 330], [312, 262], [296, 250]], 9, .2, -1], [[[262, 316], [312, 352], [330, 345], [320, 322], [300, 304]], 10, .3, -1.5], [[[232, 226], [237, 212], [214, 208], [212, 214]], 7, 1, 0], [[[256, 258], [284, 250], [282, 228], [256, 234]], 8, 1, 0], [[[-86, -455], [-40, -430], [-70, -412], [-130, -432]], 11, .6, 2.2]];
// trees of these strips that would stand on the avenue as web/streets draws it, 'strip:number': the place beside it, or 0 for none. Made by build/trees/groves.py: run it again after a change to GROVES or to the avenue
const ASIDE = {'0:282': [124.7, -139.7], '0:423': [160.2, -102.2], '0:458': [162.2, -98.2], '1:17': [246.7, 8.3], '1:33': 0, '1:34': 0, '1:35': [258.7, 35.3], '1:49': 0, '1:50': 0, '1:51': [260.7, 39.8], '1:52': [265.7, 51.3], '1:66': 0, '1:67': 0, '1:68': 0, '1:69': [271.7, 64.3], '1:70': [274.2, 70.3], '1:71': [277.2, 76.8], '1:84': 0, '1:85': [276.7, 75.8], '1:86': [278.2, 78.8], '1:87': [281.7, 86.8], '1:100': 0, '1:101': 0, '1:102': 0, '1:103': 0, '1:117': 0, '1:118': 0, '1:119': 0, '1:120': 0, '1:134': 0, '2:32': [77.7, -241.7], '2:485': [208.7, -77.7], '2:515': [211.2, -72.2], '2:547': [223.7, -44.2], '2:577': 0, '2:606': 0, '2:607': 0, '3:22': [-47.3, -262.7], '3:23': [-46.3, -253.2], '3:36': [-43.8, -264.7], '3:37': [-42.8, -257.7], '3:38': [-46.3, -249.2], '3:50': 0, '3:62': [-21.8, -282.7], '3:68': [-28.3, -230.2], '3:75': [-16.3, -289.7], '3:88': [-6.8, -300.7], '3:100': [-0.8, -318.7], '3:118': [11.2, -285.2], '3:131': [19.2, -290.7], '4:16': 0, '4:17': [256.2, 222.8], '4:23': [263.7, 222.3], '5:11': [274.2, 261.3], '5:34': [297.2, 308.8], '5:43': [306.7, 309.8], '7:11': [233.7, 217.3], '8:6': [268.2, 232.8], '8:7': [264.7, 243.3], '8:10': [272.7, 239.8], '8:11': [272.7, 243.8], '8:14': [276.2, 231.8]};
const inside = (p, x, y) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };

// a surface from rows of points; every row has the same length
const sheet = (THREE, rows, flip) => { const g = new THREE.BufferGeometry(), p = [], u = [], ix = [], n = rows[0].length; rows.forEach((r, j) => r.forEach((q, i) => { p.push(q[0], q[1], q[2]); u.push(q[3] ?? i / (n - 1), q[4] ?? j / (rows.length - 1)); })); for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < n; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; flip ? ix.push(a, c, b, b, c, d) : ix.push(a, b, c, b, d, c); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
const beam = (THREE, a, b, r, n = 5) => { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, n, 1); g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(...a); return g; };
const along = (line, step, f) => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step)), ry = Math.atan2(b[1] - a[1], b[0] - a[0]); for (let k = 0; k < n; k++) { const t = (k + .5) / n; f(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, ry, L / n); } } };
const LIT = { white: 'vec3(1.,.9,.74)*(.55*exp(-y/14.)+.22)', floor: 'vec3(1.,.84,.6)*.2', hall: 'vec3(1.,.86,.62)*.35' };

function gates(THREE, K, S, near) {
  const bars = [], posts = [];
  for (const [a, b] of SHELLS) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; let nx = dy, ny = -dx; if (nx * mx + ny * my < 0 && b[0] < 215) { nx = -nx; ny = -ny; } if (a[0] > 215) { nx = .38; ny = .92; }
    const n = near ? 16 : 6, m = near ? 8 : 4, at = (s, w, y) => [a[0] + dx * s + nx * w, y, -(a[1] + dy * s + ny * w)], half = t => .25 + 4.3 * Math.sin(Math.PI * t) ** .75, rows = [], low = [];
    for (let i = 0; i <= n; i++) { const t = i / n, w = half(t), q = [], l = []; for (let j = 0; j <= m; j++) { const v = j / m * 2 - 1, y = 4.3 + 2.1 * Math.sin(Math.PI * t) - 1.25 * v * v * Math.sin(Math.PI * t) + .22 * Math.cos(j * Math.PI) * (near ? 1 : 0); q.push(at(t * L, v * w, y)); l.push(at(t * L, v * w, y - .3)); } rows.push(q); low.push(l); }
    const up = nx * dy - ny * dx < 0; K.put('shell', sheet(THREE, rows, !up)); K.put('shell', sheet(THREE, low, up), { c: 0xd9d6cf });
    if (!near) continue;
    for (const t of [.2, .5, .8]) for (const v of [-.45, .45]) K.put('steel', beam(THREE, at(t * L, 0, 0), at(t * L, v * half(t), 5.5), .11), { c: 0xe9e7e2 });
    for (let s = 3; s < L - 2.5; s += 1.5) { const p = at(s, -.6, 0); posts.push([p[0], 0, p[2], 1, 1, Math.atan2(dy, dx)]); }                                       // turnstiles
    for (let k = 0; k < 7; k++) { const s = L * .18 + k * L * .64 / 6; for (const h of [.55, 1.05]) K.put('bar', beam(THREE, at(s, 4, h), at(s, 18, h), .035, 3)); for (let w = 4; w <= 18; w += 2.8) { const p = at(s, w, 0); bars.push([p[0], 0, p[2], 1, 1]); } }   // queue lanes
  }
  S.add(K.done('shell'), S.mat({ roughness: .55, side: THREE.DoubleSide }, LIT.white), 'gate-shells', 1);
  if (!near) return;
  S.add(K.done('bar'), S.mat({ color: 0x9aa0a3, roughness: .4, metalness: .4 }), 'queue-rails'); S.many(K.box(.06, 1.1, .06), S.mat({ vertexColors: false, color: 0x8b9194 }), 'queue-posts', bars);
  S.many(K.box(.35, 1.25, 1.3), S.mat({ vertexColors: false, color: 0x3a4a52, roughness: .4 }), 'turnstiles', posts);
}

function fences(THREE, K, S, near) {
  if (near) { const fins = []; for (const l of FENCE) { along(l, .55, (x, y, r) => fins.push([x, 0, -y, 1, 1, r])); along(l, 40, (x, y, r, w) => { for (const h of [.35, 2.3]) K.put('gold', K.box(w, .08, .06), { x, y: h, z: -y, ry: r, c: 0xa8925c }); }); } S.many(K.box(.09, 2.7, .16), S.mat({ vertexColors: false, color: 0xb9a26a, roughness: .5, metalness: .3 }, LIT.floor), 'fence', fins); S.add(K.done('gold'), S.mat({ metalness: .3 }), 'fence-rails'); }
  for (const l of WALLS) along(l, 60, (x, y, r, w) => K.put('wall', K.box(w + .2, 7.2, .5), { x, y: -6, z: -y, ry: r, c: 0xd8d3c8 }));
}

function lights(THREE, K, S, near) {
  const low = K.lathe([[0, 0], [.16, 0], [.09, .5], [.07, 10], [0, 10]], 6), pm = S.mat({ vertexColors: false, color: 0x8d9296, roughness: .5, metalness: .3 });
  if (near) S.many(low, pm, 'lamp-posts', PARK.map(([x, y, h = 0]) => [x, h, -y, 1, 1]));
  for (const [x, y, h = 0] of PARK) for (const s of [-1, 1]) K.put('lamp', K.box(1.1, .12, .3), { x: x + s * .7, y: h + 10, z: -y });
  // tall disc masts on the forecourt
  const tall = [[214, 132], [270, 128], [150, 196], [232, 78], [108, 300], [-262, -84, -3.5], [-352, -176, -5]]; S.many(K.lathe([[0, 0], [.4, 0], [.3, 1], [.16, 26], [0, 26]], 8), pm, 'tall-masts', tall.map(([x, y, h = 0]) => [x, h, -y, 1, 1]), 1);
  for (const [x, y, h = 0] of tall) { K.put('disc', new THREE.CylinderGeometry(2.1, 1.7, .35, 16), { x, y: h + 26, z: -y, c: 0xd8dadb }); for (let i = 0; i < 10; i++) K.put('lamp', K.box(.55, .3, .3), { x: x + Math.cos(i * TAU / 10) * 1.9, y: h + 25.6, z: -y + Math.sin(i * TAU / 10) * 1.9 }); }
  // pools of light on the ground at night
  const spots = [...tall.map(([x, y, h = 0]) => [x, y, h, 34]), ...PARK.map(([x, y, h = 0]) => [x, y, h, 13]), ...SHELLS.map(([a, b]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, 20])]; for (const [x, y, h, r] of spots) K.put('pool', new THREE.CircleGeometry(r, 24).rotateX(-Math.PI / 2), { x, y: h + .15, z: -y });
  S.add(K.done('pool'), new THREE.ShaderMaterial({ uniforms: { night: S.night }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -20, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float night; void main(){ float d=1.-min(1.,length(v-.5)*2.); gl_FragColor=vec4(vec3(1.,.86,.62)*d*d*night*.42,1.); }' }), 'light-pools').renderOrder = -1;
  S.add(K.done('disc'), S.mat(), 'mast-heads'); S.lamp(K.done('lamp'), 0xfff2d8, 2.2);
}

// footbridge over the avenue and the railway: stairs at both ends, a deck hung from a leaning pylon
function footbridge(THREE, K, near, a, b, h, y1) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L, ry = Math.atan2(dy, dx), at = (s, w, y) => [a[0] + dx * s - dy * w, y, -(a[1] + dy * s + dx * w)], put = (s, w, y, g, c, bin = 'conc') => { const p = at(s, w, y); K.put(bin, g, { x: p[0], y: p[1], z: p[2], ry, c }); };
  put(L / 2, 0, h - .9, K.box(L + 4, .9, 4.6), 0xe4e2dc); put(L / 2, 0, h + .01, K.box(L + 4, .05, 4.1), 0xb9b4aa);
  for (const s of [-1, 1]) { put(L / 2, s * 2.25, h + 1.15, K.box(L + 4, .08, .1), 0xf4f3ef); if (near) for (let i = 0; i <= L / 1.6; i++) put(i * 1.6, s * 2.25, h, K.box(.05, 1.2, .05), 0xf4f3ef); else put(L / 2, s * 2.25, h, K.box(L + 4, .5, .06), 0xe8e6e0); }
  const m = L * .56; for (const s of [-1, 1]) K.put('conc', beam(THREE, at(m, s * 3.6, y1), at(m, s * .7, h + 21), .55, 8), { c: 0xf2f1ed }); put(m, 0, h + 20.4, K.box(1.2, 1.4, 2.4), 0xf2f1ed); put(m, 0, h + 8, K.box(.7, .7, 5), 0xf2f1ed);
  for (const s of [-1, 1]) for (let i = 1; i <= (near ? 5 : 3); i++) for (const e of [-1, 1]) { const q = e < 0 ? m : L - m, k = i / (near ? 5 : 3); K.put('conc', beam(THREE, at(m, s * .5, h + 20.6 - i * .5), at(m + e * q * k * .95, s * 2.2, h + .2), .07, 4), { c: 0xdfe0df }); }
  for (const [s, dir, base] of [[0, -1, 0], [L, 1, y1]]) {                                                                        // stairs fold back beside the deck
    const n = near ? 26 : 6, H = h - base, run = 11, half = H / 2; put(s + dir * 1.6, 5, base, K.box(5, H, 1), 0xd8d5cd); put(s + dir * 2, 5, h - .5, K.box(4.4, .5, 14), 0xdcd9d1);
    for (let i = 0; i < n; i++) { const t = (i + .5) / n; put(s - dir * (run * (1 - t)) + dir * 2, 11, base + half + (h - .4 - base - half) * t, K.box(run / n + .05, .5, 3.4), 0xd2cec4); put(s - dir * run * t + dir * 2, 7.2, base + half * t, K.box(run / n + .05, .5, 3.4), 0xd2cec4); }
    put(s - dir * (run - .6), 9, base + half - .4, K.box(3, .5, 7.4), 0xdcd9d1); put(s - dir * run, 9, base, K.box(.7, half, 5), 0xd8d5cd); for (const w of [5.4, 9, 12.8]) put(s + dir * 1, w, base + H + .6, K.box(5, .1, .1), 0xf4f3ef);
  }
}

function hall(THREE, K, S, near) {
  const H = 19, c = HALL.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]), q = k => HALL.map(p => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]), out = q(1), low = q(.95), top = q(.9);
  for (let i = 0; i < 4; i++) {
    const wall = (P, y0, y1, bin, Q = P) => { const a = P[i], b = P[(i + 1) % 4], d = Q[i], e = Q[(i + 1) % 4], L = Math.hypot(a[0] - b[0], a[1] - b[1]); K.put(bin, sheet(THREE, [[[a[0], y0, -a[1], 0, 0], [b[0], y0, -b[1], L, 0]], [[d[0], y1, -d[1], 0, 1], [e[0], y1, -e[1], L, 1]]], i >= 0), {}); };
    wall(low, 0, 6, 'glass'); wall(out, 6, H, 'skin'); wall(low, 6, 6, 'conc', out); wall(out, H, H, 'conc', top); wall(top, H, H + 1, 'conc');
    if (near) along([low[i], low[(i + 1) % 4]], 6, (x, y, r) => K.put('conc', K.box(.7, 6, .7), { x: x + (x - c[0]) * .025, y: 0, z: -(y + (y - c[1]) * .025), ry: r, c: 0xe6e1d6 }));
    const a = top[i], b = top[(i + 1) % 4]; K.put('cream', sheet(THREE, [[[a[0], H + 1, -a[1]], [b[0], H + 1, -b[1]]], [[c[0], H + 5.5, -c[1]], [c[0], H + 5.5, -c[1]]]], true), { c: 0xe9dcc3 });
  }
  const skin = canvas(THREE, 256, 256, (g, w) => { g.fillStyle = '#66737c'; g.fillRect(0, 0, w, w); for (let i = 0; i < 8; i++) { g.fillStyle = '#c9cfd2'; g.fillRect(i * 32, 0, 11, w); g.fillStyle = 'rgba(20,28,34,.5)'; g.fillRect(i * 32 + 11, 0, 5, w); } g.fillStyle = '#dfe2e2'; g.fillRect(0, 0, w, 12); g.fillRect(0, 122, w, 6); }, [9, 1]), glass = canvas(THREE, 256, 128, (g, w, h) => { g.fillStyle = '#27343c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = i % 3 ? '#3c4f5a' : '#5f7480'; g.fillRect(i * 32 + 2, 4, 28, h * .55); g.fillRect(i * 32 + 2, h * .62, 28, h * .36); } }, [12, 1]);
  S.add(K.done('skin'), S.mat({ map: skin, roughness: .5, side: THREE.DoubleSide }, LIT.hall), 'hall', 1); S.add(K.done('glass'), S.mat({ map: glass, roughness: .2, side: THREE.DoubleSide }, 'vec3(1.,.8,.5)*1.4'), 'hall-glass'); 
}
// paving between a building and the paved ground of the street squares, which leave these two ovals out (STADES in build/streets.py); without it a ring of blurred photo shows
function apron(THREE, S, rows) { S.add(sheet(THREE, rows), S.mat({ color: 0xb4b3b0, vertexColors: false, roughness: .95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -60 }, LIT.floor), 'apron').renderOrder = -1.9; }
// The wall of the pool, its glass and the entrance towards the hall are assumed.
function pool(THREE, K, S, near) {
  { const n = near ? 72 : 36, c = Math.cos(2.6), s = Math.sin(2.6), row = k => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * TAU, u = Math.cos(a) * 64 * k, v = Math.sin(a) * 46 * k; return [265 + u * c + v * s, .2, -(390 + u * s - v * c)]; }); apron(THREE, S, [row(.6), row(1.025)]); }
  const c = POOL.reduce((s, p) => [s[0] + p[0] / POOL.length, s[1] + p[1] / POOL.length], [0, 0]), ring = (k, y) => [...POOL, POOL[0]].map(p => [c[0] + (p[0] - c[0]) * k, y, -(c[1] + (p[1] - c[1]) * k)]);
  for (const [a, b, col] of [[ring(.94, 6), ring(1, 6.4), 0xd9d5cb], [ring(1, 6.4), ring(1, 8.4), 0xf1eee6], [ring(1, 8.4), ring(.93, 8.6), 0xf1eee6], [ring(.93, 8.6), ring(.6, 11), 0xe9e0cd], [ring(.6, 11), ring(.02, 12), 0xeee6d5]]) K.put('cream', sheet(THREE, [a, b]), { c: col });
  const low = ring(.94, 0), run = [0]; for (let i = 1; i < low.length; i++) run.push(run[i - 1] + Math.hypot(low[i][0] - low[i - 1][0], low[i][2] - low[i - 1][2])); const bays = Math.round(run.at(-1) / 9), wall = y => low.map((p, i) => [p[0], y, p[2], run[i] / run.at(-1) * bays, y / 6]);
  const map = canvas(THREE, 256, 192, (g, w, h) => { g.fillStyle = '#e4e0d6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { const x = i * 64 + 7; g.fillStyle = i % 2 ? '#35505d' : '#3f5c69'; g.fillRect(x, 22, 50, 148); g.fillStyle = 'rgba(190,215,225,.35)'; g.fillRect(x, 22, 50, 40 + i * 9); g.fillStyle = '#cfd4d4'; g.fillRect(x, 84, 50, 4); g.fillRect(x + 24, 22, 3, 148); } g.fillStyle = '#b9b2a4'; g.fillRect(0, 176, w, 16); }, [1, 1]);
  S.add(sheet(THREE, [wall(0), wall(6)]), S.mat({ map, vertexColors: false, roughness: .45, side: THREE.DoubleSide }, 'vec3(1.,.86,.6)*.5'), 'pool-wall');
  // entrance: a deep canopy on slim columns, glass doors and two steps
  const e = low.reduce((m, p, i) => Math.hypot(p[0] - 236, p[2] + 352) < Math.hypot(low[m][0] - 236, low[m][2] + 352) ? i : m, 0), p = low[e], d = [p[0] - c[0], p[2] + c[1]], l = Math.hypot(...d), ux = d[0] / l, uz = d[1] / l, ry = Math.atan2(ux, uz), at = (a, b) => ({ x: p[0] + ux * a + uz * b, z: p[2] + uz * a - ux * b, ry });
  K.put('conc', K.box(22, .7, 9), { ...at(5, 0), y: 4.9, c: 0xf4f1ea }); K.put('conc', K.box(24, .22, 11), { ...at(6, 0), y: .1, c: 0xcfcabf }); K.put('conc', K.box(23, .22, 9.6), { ...at(5.4, 0), y: .3, c: 0xd9d4c9 }); K.put('conc', K.box(15, 3.9, .5), { ...at(2.2, 0), y: .5, c: 0x3b525d }); for (const b of [-6, -3, 0, 3, 6]) K.put('conc', K.box(.16, 3.9, .7), { ...at(2.2, b), y: .5, c: 0xe9ecec }); for (const b of [-10, -5, 5, 10]) K.put('conc', K.box(.4, 4.6, .4), { ...at(8.6, b), y: .3, c: 0xf4f1ea });
}

// Stade Olympique: a crescent roof on the west stand, open terraces around the track, a white pleated skirt above a pierced base.
const O = { at: [-196, -297], lean: .27, a: 128, b: 104 };
function olympic(THREE, K, S, near) {
  const n = near ? 144 : 56, si = Math.sin(O.lean), co = Math.cos(O.lean), W = (u, v, y, ...t) => [O.at[0] - u * si - v * co, y, -(O.at[1] + u * co - v * si), ...t];   // u along the pitch to the north, v to the west
  const ell = (k, y, d = 0) => i => { const t = i / n * TAU; return [Math.cos(t) * (O.a * k + d), Math.sin(t) * (O.b * k + d), typeof y === 'function' ? y(t) : y]; }, row = (f, tu = 1, tv = 0) => Array.from({ length: n + 1 }, (_, i) => { const [u, v, y] = f(i); return W(u, v, y, i / n * tu, tv); });
  const track = (d, y) => i => { const t = i / n * TAU, c = Math.cos(t), s = Math.sin(t), r = 37 + d; return [Math.sign(c) * 42.5 * Math.min(1, Math.abs(c) * 3) + c * r + 2, s * r - 12 + 4 * 0, y]; };   // the oval of the running track
  const rim = t => 15 + 2.2 * Math.max(0, Math.sin(t)), band = (bin, a, b, tu, c, flip) => K.put(bin, sheet(THREE, [row(a, tu, 0), row(b, tu, 1)], flip), { c });
  apron(THREE, S, [row(ell(.9, .5)), row(ell(1.06, .5))]);
  band('pierced', ell(.93, 0), ell(.93, 5.6), 60, undefined, true); band('skirt', ell(.935, 5.2), ell(1, 13), 48, undefined, true); band('conc', ell(1, 13), ell(1, rim), 1, 0xf3f3f0, true);
  // terraces
  const steps = near ? 16 : 5; for (let j = 0; j < steps; j++) { const mix = (k, y) => i => { const a = track(9.5, 0)(i), b = ell(.97, 0)(i); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, y]; }, y0 = 2 + 12.5 * (j / steps) ** 1.12, y1 = 2 + 12.5 * ((j + 1) / steps) ** 1.12; band('seats', mix(j / steps, y1), mix((j + 1) / steps, y1), 60, undefined, true); band('conc', mix(j / steps, y0), mix(j / steps, y1), 1, 0xc9c8c2); }
  band('conc', track(9.5, .2), track(9.5, 2.8), 1, 0x9fb0bd); band('conc', ell(.97, 14.5), ell(1, 14.6), 1, 0xd8d8d3, true);
  // steel ring over the open side, with the video board
  if (near) for (let i = 0; i < n; i += 2) { const p = f => { const [u, v, y] = f; return W(u, v, y); }, t = i / n * TAU; if (Math.sin(t) > .12) continue; const A = p(ell(1, 14)(i)), B = p(ell(1.012, 20)(i)), C = p(ell(1, 14)(i + 2)), D = p(ell(1.012, 20)(i + 2)), E = p(ell(.985, 20.8)(i)), F = p(ell(.985, 20.8)(i + 2)); for (const [a, b, r] of [[A, B, .14], [B, C, .09], [B, D, .17], [E, F, .15], [B, E, .08], [E, D, .08]]) K.put('conc', beam(THREE, a, b, r, 4), { c: 0xf4f4f1 }); }
  else band('conc', ell(1.005, 19.4), ell(1.005, 20.4), 1, 0xf4f4f1, true);
  { const p = W(-O.a * .94, -22, 15); K.put('screen', K.box(17, 7.5, 1), { x: p[0], y: p[1], z: p[2], ry: O.lean + .18, c: 0x12171b }); }
  // crescent roof
  const m = near ? 60 : 24, k = near ? 8 : 3, roof = [], under = []; for (let j = 0; j <= k; j++) { const r = [], w = []; for (let i = 0; i <= m; i++) { const s = 1 - 2 * i / m, uo = Math.sin(s * Math.PI / 2) * O.a * 1.02, vo = Math.sqrt(Math.max(0, 1 - (uo / O.a / 1.02) ** 2)) * O.b * 1.02, ui = s * O.a * .985, vi = 57 * (1 - s * s) ** .72, q = j / k, lift = (1 - s * s) ** .6, y = 16.4 + lift * (11 * Math.sin(q * Math.PI / 2) ** .8) + (near ? .28 * Math.abs(Math.sin(i * Math.PI / 2)) * lift : 0) + 2.6 * q * (1 - lift); r.push(W(uo + (ui - uo) * q, vo + (vi - vo) * q, y)); w.push(W(uo + (ui - uo) * q, vo + (vi - vo) * q, y - .7 - 1.3 * lift * Math.sin(q * Math.PI))); } roof.push(r); under.push(w); }
  K.put('roof', sheet(THREE, roof), { c: 0xf7f3ec }); K.put('roof', sheet(THREE, under, true), { c: 0xc9ccd0 }); K.put('roof', sheet(THREE, [roof[k], under[k]]), { c: 0xeeeeea }); K.put('roof', sheet(THREE, [under[0], roof[0]]), { c: 0xf4f4f1 });
  { const r = [], w = []; for (let i = 0; i <= m; i++) { const t = Math.PI * i / m; r.push(W(Math.cos(t) * O.a * 1.003, Math.sin(t) * O.b * 1.003, 13, i / m * 60, 0)); w.push(W(Math.cos(t) * O.a * 1.02, Math.sin(t) * O.b * 1.02, 16.6, i / m * 60, 1)); } K.put('metal', sheet(THREE, [r, w], true)); }
  // track and pitch
  const field = canvas(THREE, near ? 2048 : 512, near ? 1024 : 256, (g, w, h) => {
    const X = u => (u + 95) / 190 * w, Y = v => (v + 52) / 104 * h, q = w / 190, oval = r => { g.beginPath(); g.arc(X(42.2), Y(0), r * q, -Math.PI / 2, Math.PI / 2); g.arc(X(-42.2), Y(0), r * q, Math.PI / 2, Math.PI * 1.5); g.closePath(); }; g.fillStyle = '#b0604f'; g.fillRect(0, 0, w, h); oval(37); g.fillStyle = '#a4533f'; g.fill();
    g.strokeStyle = 'rgba(255,240,230,.75)'; g.lineWidth = Math.max(1, q * .1); for (let i = 0; i <= 8; i++) { oval(36.8 + i * 1.22); g.stroke(); } g.fillStyle = '#b5674f'; oval(36.5); g.fill();
    for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#2f7a37' : '#388741'; g.fillRect(X(-55.5 + i * 111 / 14), Y(-35), 111 / 14 * q + 1, 70 * q); } g.strokeStyle = '#f4f8f2'; g.lineWidth = Math.max(1, q * .16); const R = (a, b, c, d) => g.strokeRect(X(a), Y(b), c * q, d * q); R(-52.5, -34, 105, 68); R(-52.5, -20.15, 16.5, 40.3); R(36, -20.15, 16.5, 40.3); R(-52.5, -9.15, 5.5, 18.3); R(47, -9.15, 5.5, 18.3); g.beginPath(); g.moveTo(X(0), Y(-34)); g.lineTo(X(0), Y(34)); g.stroke(); g.beginPath(); g.arc(X(0), Y(0), 9.15 * q, 0, TAU); g.stroke();
  });
  const f = (u, v) => W(u + 2, v - 12, .35, (u + 95) / 190, 1 - (v + 52) / 104); const inner = [], mid = []; for (let i = 0; i <= n; i++) { const [u, v] = track(9.6, 0)(i); inner.push(f(u - 2, v + 12)); mid.push(f(0, 0)); } S.add(sheet(THREE, [inner, mid], true), S.mat({ map: field, vertexColors: false, roughness: .95, side: THREE.DoubleSide }, 'vec3(1.,.97,.9)*.55'), 'track').renderOrder = -1.5;
  const pierced = canvas(THREE, 256, 128, (g, w, h) => { g.fillStyle = '#efe9e0'; g.fillRect(0, 0, w, h); const s = 32; for (let j = 0; j < 4; j++) for (let i = -1; i < 9; i++) for (const d of [0, 1]) { const x = i * s + (j % 2) * s / 2 + d * s / 2, y = j * s; g.fillStyle = (i + j + d) % 3 ? '#5b5048' : '#a79a8d'; g.beginPath(); if (d) { g.moveTo(x + 5, y + 4); g.lineTo(x + s - 5, y + 4); g.lineTo(x + s / 2, y + s - 7); } else { g.moveTo(x + 5, y + s - 4); g.lineTo(x + s - 5, y + s - 4); g.lineTo(x + s / 2, y + 7); } g.fill(); } }, [1, 1]);
  const skirt = canvas(THREE, 256, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, w, 0); l.addColorStop(0, '#d5d6d5'); l.addColorStop(.5, '#fbfaf7'); l.addColorStop(1, '#d5d6d5'); g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = '#59605f'; g.beginPath(); g.ellipse(w / 2, h * .13, w * .36, h * .085, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(w / 2, h * 1.02, w * .4, h * .06, 0, 0, TAU); g.fill(); }, [1, 1]);
  const seat = canvas(THREE, 256, 32, (g, w, h) => { g.fillStyle = '#cfd1cd'; g.fillRect(0, 0, w, h); for (let i = 0; i < 48; i++) for (let j = 0; j < 4; j++) { const r = hash(i, j); g.fillStyle = r > .66 ? '#f6f6f3' : r > .3 ? '#aab0b2' : '#8d979c'; g.fillRect(i * w / 48, j * h / 4, w / 48 - 1, h / 4 - 2); } g.fillStyle = '#bcbab2'; g.fillRect(0, 0, 9, h); }, [1, 1]);
  const metal = canvas(THREE, 128, 64, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#e6ebee' : '#f6f8f8'; g.fillRect(i * 16, 0, 16, h); } g.fillStyle = '#b9c3c9'; g.fillRect(0, h / 2, w, 2); }, [1, 1]);
  const D = THREE.DoubleSide; S.add(K.done('pierced'), S.mat({ map: pierced, side: D }, 'vec3(1.,.8,.55)*.5'), 'olympic-base'); S.add(K.done('skirt'), S.mat({ map: skirt, roughness: .6, side: D }, LIT.white), 'olympic-skirt', 1); S.add(K.done('seats'), S.mat({ map: seat, side: D }, 'vec3(1.,.95,.88)*.3'), 'olympic-seats'); S.add(K.done('metal'), S.mat({ map: metal, roughness: .35, side: D }, LIT.white), 'olympic-metal'); S.add(K.done('roof'), S.mat({ roughness: .6, side: D }, 'vec3(1.,.95,.86)*.24'), 'olympic-roof', 1); S.add(K.done('screen'), S.mat({ roughness: .3 }, 'vec3(3.,5.,9.)'), 'screen');
  // four leaning floodlight masts
  for (const t of [.62, 2.52, 3.76, 5.66]) { const c = Math.cos(t), s = Math.sin(t), a = W(c * O.a * 1.14, s * O.b * 1.14, 0), b = W(c * O.a * 1.06, s * O.b * 1.06, 44); K.put('conc', beam(THREE, a, b, .62, 8), { c: 0xb7bbbd }); const ry = Math.atan2(O.at[0] - b[0], -O.at[1] - b[2]); K.put('conc', K.box(6, 5, .5), { x: b[0], y: 43, z: b[2], ry, c: 0x757c80 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const e = (i - 1.5) * 1.4; K.put('flood', K.box(1, .8, .3), { x: b[0] + Math.cos(ry) * e + Math.sin(ry) * .4, y: 43.5 + j * 1.15, z: b[2] - Math.sin(ry) * e + Math.cos(ry) * .4, ry }); } }
  S.lamp(K.done('flood'), 0xf5f7ff, 2);
}

function trees(THREE, K, S, near) {
  const broad = [], palm = []; GROVES.forEach(([p, step, share, up], g) => { const xs = p.map(q => q[0]), ys = p.map(q => q[1]); let k = 0; for (let x = Math.min(...xs); x < Math.max(...xs); x += step) for (let y = Math.min(...ys); y < Math.max(...ys); y += step) { let X = x + (hash(k, g) - .5) * step * .9, Y = y + (hash(k++, g + 50) - .5) * step * .9; if (!inside(p, X, Y)) continue; const to = ASIDE[g + ':' + k]; if (to === 0) continue; if (to) [X, Y] = to; const r = hash(k, g + 9), v = .8 + r * .35; (r < share ? palm : broad).push([X, foot(X, Y, up), -Y, .75 + r * .5, .75 + hash(k, 77) * .55, r * TAU, [v, v, v * .95]]); } });
  const n = near ? 11 : 6; K.put('broad', K.lathe([[0, -3], [.3, -3], [.2, 3.2], [0, 3.2]], 5), { c: 0x5d4c3b }); for (const [x, y, z, r, c] of [[0, 5.2, 0, 2.9, 0x4b6630], [1.6, 4.4, .8, 2, 0x3f5a29], [-1.5, 4.7, -.9, 2.1, 0x55723a], [.2, 6.6, -.4, 2, 0x5f7d40]]) K.put('broad', new THREE.SphereGeometry(r, n, near ? 7 : 4).scale(1, .82, 1), { x, y, z, c });
  K.put('palm', K.lathe([[0, -3], [.34, -3], [.24, 1], [.2, 8.4], [0, 8.4]], 6), { c: 0x7b6549 }); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, up = i % 2 ? .9 : .3, q = []; for (let j = 0; j <= 4; j++) { const t = j / 4, r = 3.6 * t, y = 8.3 + up * Math.sin(t * 2.2) * 1.5 - 2.1 * t * t, w = .42 * Math.sin(Math.PI * Math.min(1, t * .85 + .14)); q.push([Math.cos(a) * r - Math.sin(a) * w, y - .12, Math.sin(a) * r + Math.cos(a) * w], [Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(a) * r + Math.sin(a) * w, y - .12, Math.sin(a) * r - Math.cos(a) * w]); } const rows = [0, 1, 2].map(o => q.filter((_, j) => j % 3 === o)); K.put('palm', sheet(THREE, rows), { c: i % 2 ? 0x55703a : 0x46602f }); }
  const m = S.mat({ side: THREE.DoubleSide }, 'vec3(1.,.80,.52)*.16*(1.2-.7*max(vUp.y,0.))'); S.many(K.done('broad'), m, 'trees', broad, 1); S.many(K.done('palm'), m, 'palms', palm, 1);
}

// paving round the podium. The photo underneath still holds the hard shadow of the day it was taken, widest in the north-west: this covers it and fades into the photo.
function paving(THREE, S, near) {
  const n = near ? 120 : 60, T = .24 + Math.PI / 2, c = Math.cos(T), s = Math.sin(T), rows = [[], [], [], []];
  for (let i = 0; i <= n; i++) {
    const a = i / n * TAU, r = ((Math.abs(Math.cos(a)) / 154) ** 2.45 + (Math.abs(Math.sin(a)) / 133) ** 2.45) ** (-1 / 2.45), x = Math.cos(a) * r, z = Math.sin(a) * r, e = x * c + z * s, no = x * s - z * c, L = Math.hypot(e, no);
    const off = Math.abs(Math.atan2(Math.sin(Math.atan2(no, e) - 1.95), Math.cos(Math.atan2(no, e) - 1.95))), w = 20 + 38 * Math.exp(-((off / 1.3) ** 4));
    rows.forEach((q, j) => { const k = 1 + w * j / 3 / L; q.push([e * k, .22, -no * k, i / n * 60, j / 3]); });
  }
  const map = canvas(THREE, 128, 256, (g, W, H) => { const im = g.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4, v = 1 - y / H, joint = x % 64 < 2 || y % 32 < 2 ? .93 : 1, k = joint * (.97 + hash(x >> 6, y >> 5) * .05), f = Math.min(1, (1 - v) / .38); im.data[o] = 238 * k; im.data[o + 1] = 231 * k; im.data[o + 2] = 214 * k; im.data[o + 3] = 255 * f * f * (3 - 2 * f); } g.putImageData(im, 0, 0); }, [1, 1]); map.wrapT = THREE.ClampToEdgeWrapping;
  S.add(sheet(THREE, rows), S.mat({ map, vertexColors: false, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -10 }, LIT.floor), 'paving').renderOrder = -2;
}

// The forecourt between the turnstiles and the hall, [east, north]: pale slabs with darker bands that run out from the stadium, and a row of national flags. The outline is mapped; the pattern and the flags are assumed.
const COURT = [[194, 2], [193, 44], [183, 79], [168, 112], [147, 146], [123, 173], [97, 190], [78, 200], [80, 208], [98, 246], [120, 249], [213, 210], [219, 187], [250, 174], [268, 166], [247, 112], [226, 62], [212, 27], [203, 2]], POLES = [[226, 158], [222, 148], [218, 138], [214, 128], [210, 118], [206, 108], [202, 98]];
function court(THREE, S, near) {
  const g = new THREE.ShapeGeometry(new THREE.Shape(COURT.map(([x, y]) => new THREE.Vector2(x, y)))), p = g.attributes.position, u = g.attributes.uv; g.rotateX(-Math.PI / 2); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = -p.getZ(i), c = Math.cos(.62), s = Math.sin(.62); u.setXY(i, (x * c + y * s) / 24, (y * c - x * s) / 24); p.setY(i, .36); }
  const map = canvas(THREE, 512, 512, (q, W) => { const m = W / 24; for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const k = 226 + hash(i, j) * 9; q.fillStyle = `rgb(${k | 0},${k - 4 | 0},${k - 13 | 0})`; q.fillRect(i * 32, j * 32, 32, 32); } q.fillStyle = 'rgba(120,112,100,.28)'; for (let i = 0; i < 16; i++) { q.fillRect(i * 32, 0, 1, W); q.fillRect(0, i * 32, W, 1); } q.fillStyle = '#b3a891'; q.fillRect(0, 0, W, 1.5 * m); q.fillRect(0, 12 * m, W, .75 * m); q.fillStyle = '#c4baa5'; q.fillRect(0, 0, 1.5 * m, W); }, [1, 1]);
  S.add(g, S.mat({ map, vertexColors: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -60 }, LIT.floor), 'forecourt'); if (!near) return;
  const K = kit(THREE); for (const [x, y] of POLES) K.put('pole', K.lathe([[0, 0], [.09, 0], [.06, 9], [0, 9]], 6), { x, z: -y, c: 0xe3e5e6 }); S.add(K.done('pole'), S.mat({}, LIT.floor), 'flagpoles'); flags(THREE, S, POLES.map(([x, y]) => [x, 9, -y, 2.4, 9, .06]));
}

export function* buildStadiumSite(THREE, { near = true, site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site);
  paving(THREE, S, near); yield; court(THREE, S, near); gates(THREE, K, S, near); yield; fences(THREE, K, S, near); lights(THREE, K, S, near); yield; hall(THREE, K, S, near); pool(THREE, K, S, near); yield; olympic(THREE, K, S, near); yield; trees(THREE, K, S, near);
  yield; footbridge(THREE, K, near, [234, 39], [326, -25], 10.4, 3.4); yield; footbridge(THREE, K, near, [-93, -456], [-15, -514], 10.4, 4);
  yield; for (const [x, y, r] of [[351, 268, 1.13], [380, 254, 1.13]]) { K.put('conc', K.box(8, .18, 2), { x, y: 1.7, z: -y, ry: r, c: 0x2f6f63 }); for (const e of [-3.6, 3.6]) K.put('conc', K.box(.12, 2.7, 1.6), { x: x + Math.cos(r) * e, y: -1, z: -y - Math.sin(r) * e, ry: r, c: 0x59666a }); }   // the two bus shelters
  S.add(K.done('wall'), S.mat({}, LIT.floor), 'walls'); S.add(K.done('conc'), S.mat({ roughness: .7, side: THREE.DoubleSide }, LIT.white), 'structures', 1); S.add(K.done('cream'), S.mat({ roughness: .7, side: THREE.DoubleSide }, LIT.hall), 'roofs', 1); if (K.bins.steel) S.add(K.done('steel'), S.mat({}, LIT.white), 'gate-columns');
  S.update({}); return { group: S.g, update: S.update };
}
