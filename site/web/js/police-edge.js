// What surrounds the police headquarters: the outer wall with its fence and hedge, the entrance signs at the two street corners, pavements, kerbs, verges and the streets beside it.
// Streets and the line of the wall: OpenStreetMap. Looks: the Le360 film of the opening (street corner, sign, the architects' model in the hall) and photographs by Medias24.
// The parked police cars and the officers are an illustration, not a record of who stands where. Cameras, barriers and the like are left out on purpose. The entrance itself: police-gate.js.
import { canvas } from './hassan.js';
import { drape, WALL } from './police-far.js';
import { force, paint, darkLivery } from './officers.js';
import { corner } from './police-gate.js';

const PI = Math.PI, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const CREAM = 0xe6dac2, STONE = 0xffffff, GREEN = 0x3f6b2c;
// [width, points]: roads round the site, x and v in metres
const ROADS = [
  [9, [[-235, 184], [-170, 204], [-25, 240], [46, 256], [138, 273], [206, 283], [250, 287]]], [9, [[250, 296], [205, 291], [137, 283], [43, 266], [-27, 250], [-180, 215], [-240, 201]]],
  [8, [[-170, 203], [-152, 203], [-133, 205], [-23, 231], [48, 247], [119, 260], [142, 264], [160, 264]]], [5.5, [[119, 260], [136, 257], [149, 252], [158, 245], [166, 235], [171, 224]]],
  [14, [[172, 218], [172, 178], [173, 90], [172, -7], [169.5, -120], [173, -207], [176, -218]]], [14, [[176, -218], [173, -232], [170, -277], [170, -299], [167.5, -320], [170, -461], [171, -475]]], [7, [[172, 214], [170, 232], [166, 249], [160, 264]]], [7, [[173, 214], [179, 234], [189, 266]]],
  [7, [[161, 208], [160, 100], [158.5, -278], [158.5, -310], [158, -462]]], [7, [[161, 204], [172, 204]]], [9, [[133, 197], [143, 207], [172, 208.5]]], [8, [[149, -278], [172, -278]]], [8, [[149, -310], [170, -310]]],
  [14, [[-161, 166], [-160.5, 14], [-161, -207], [-161, -457], [-159, -468], [-153, -477], [-140, -481.5], [125, -481.5], [156, -480]]], [7, [[-160, 162], [-165, 176], [-173, 187], [-192, 198]]], [7, [[-160, 162], [-158, 174], [-154, 187], [-148, 197], [-138, 204]]]];
const HUBS = [[171, 283, 31, 15], [176, -219, 19, 7.5], [171, -475, 23, 11]];          // roundabouts: middle, outer and inner radius
const ring = (x, v, r, n = 30) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * PI * 2) * r, v + Math.sin(i / n * PI * 2) * r]);
const along = (P, step, f, from = 0) => { let s = from; for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; for (; s < L; s += step) f(a[0] + d[0] * s, a[1] + d[1] * s, d); s -= L; } };
const side = (P, w) => P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], u = [p[0] - a[0], p[1] - a[1]], q = [b[0] - p[0], b[1] - p[1]], n = ([x, y]) => { const l = Math.hypot(x, y) || 1; return [-y / l, x / l]; }, m = i ? n(u) : n(q), o = i < P.length - 1 ? n(q) : m, k = Math.max(.5, 1 + m[0] * o[0] + m[1] * o[1]); return [p[0] + (m[0] + o[0]) / k * w, p[1] + (m[1] + o[1]) / k * w]; });

const soft = (P, n = 3) => { for (; n--;) P = P.flatMap((a, i) => { const b = P[(i + 1) % P.length]; return [[a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]]; }); return P; };   // round corners

export function* edge(THREE, K, S, { up, panel, tiled, bx, lite }) {
  const at = (x, v) => up(x, v), lift = k => (x, v) => up(x, v) + k, area = (bin, P, k, c) => drape(THREE, K, bin, P, lift(k), c), strip = (bin, P, w, k, c, off = 0) => { const A = side(P, off + w / 2), B = side(P, off - w / 2); for (let i = 1; i < P.length; i++) area(bin, [B[i - 1], B[i], A[i], A[i - 1]], k, c); };
  const bar = (bin, a, b, w, h, y, c) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ya = at(...a), yb = at(...b), g = K.box(L, h, w), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + (yb - ya) * (p.getX(i) / L)); K.put(bin, g, { x: (a[0] + b[0]) / 2, y: (ya + yb) / 2 + y, z: -(a[1] + b[1]) / 2, ry: Math.atan2(b[1] - a[1], b[0] - a[0]), c }); };
  const kerb = (P, off, striped) => { const Q = side(P, off); for (let i = 1; i < Q.length; i++) { const [a, b] = [Q[i - 1], Q[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9), m = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (let j = 0; j < n; j++) bar(striped ? 'kerb' : 'rim', m(j / n), m((j + 1) / n), .3, .55, -.28, striped ? STONE : 0xcfc9bd); } };

  // --- ground outside: lawn, pavement, asphalt, markings
  area('oLawn', [[-170, 200], [-133, 198], [-23, 224], [48, 240], [119, 253], [152, 240], [156, 196], [180.4, 196], [180.4, 256], [184, 286], [138, 284], [44, 266], [-26, 250], [-170, 214]], .03, 0x66893f); area('oPave', [[146, 195.8], [157, 195.8], [157, 203.2], [146, 203.2]], .09, 0xd9d2c4); area('oPave', [[141.4, 212.4], [158.6, 212.4], [158.6, 218.6], [141.4, 218.6]], .09, 0xd9d2c4); kerb([[141.4, 212.8], [141.4, 218.6], [158.6, 218.6], [158.6, 213.4]], 0, false);
  // across the street: pavement with a kerb, then on both sides of the side lane (v 171 to 183) a strip of grass with trees (police-far.js), a plain low wall and bare earth behind it
  yield; { const P = [[181.2, 126], [181.2, 214]], E = .06, N = [[203, 184.6], [189.2, 184], [189.2, 211], [191.5, 218.3], [210, 229.3]], R = [[189.2, 126], [189.2, 171.4], [203, 171.4]], low = (...A) => { for (let i = 1; i < A.length; i++) { const a = A[i - 1], b = A[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5), m = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (let k = 0; k < n; k++) bar('vKerb', m(k / n), m((k + 1) / n), .3, .6, -.42, 0xd8d3c8); } };
    strip('oPave', P, 3.4, .1, 0xd9d2c4); kerb(P, 1.75, false);
    area('vLawn', [[183, 183.3], [189.2, 183.4], [189.2, 211], [191.5, 218.3], [210, 229.3], [206, 230.8], [192.3, 222.5], [182.8, 216.2], [182.8, 212]], E, 0x66893f); area('vLawn', [[183, 126], [189.2, 126], [189.2, 172.5], [183, 172.5]], E, 0x66893f);
    area('vEarth', [[189.2, 183.4], [189.2, 211], [191.5, 218.3], [210, 229.3], [206, 183.7]], E, 0xb7a68a); area('vEarth', [[189.2, 126], [189.2, 172.5], [206, 172.5], [206, 126]], E, 0xb7a68a);
    low([206, 184], [183, 183.2], [183, 212], [182.9, 216.2], [192.3, 222.5], [206, 230.8]); low([183, 126], [183, 172.6], [206, 172.6]);
    const pier = q => K.put('vWall', K.box(.46, 2.8, .46), { x: q[0], y: at(...q) - 1, z: -q[1], c: 0xf0e6d2 });
    for (const W of [N, R]) for (let i = 1; i < W.length; i++) { const a = W[i - 1], b = W[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 7), m = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (let k = 0; k < n; k++) { bar('vWall', m(k / n), m((k + 1) / n), .28, 2.5, -1, 0xf0e6d2); bar('vKerb', m(k / n), m((k + 1) / n), .42, .12, 1.5, 0xe9dfc9); pier(m(k / n)); } pier(b); } }
 strip('oPave', [[172, 200], [172, 178], [173, 90], [172, -7], [169.5, -120], [172, -198]], 3.4, .07, 0xd9d2c4, 9);
  yield; area('oLawn', [[153, 214], [153, 196], [156, 196], [157, 214], [163, 224], [163, 236], [152, 248], [134, 255], [119, 256], [48, 243], [-23, 227], [-133, 201], [-147, 199], [-147, 180], [39, 221]], .07, 0x66893f);
  yield; area('oPave', [[150, 196], [157, 196], [157, -462], [145, -474], [142, -447], [152, -445], [150, -259]], .08, 0xd9d2c4); area('oPave', [[-154, 160], [-147, 178], [-149, -257], [-148, -459], [-142, -465], [-142, -475], [-154, -466]], .08, 0xd9d2c4); area('oPave', [[-142, -465], [120, -466], [142, -447], [148, -474], [-144, -475]], .08, 0xd9d2c4);
  yield; strip('oPave', [[172, 196], [172.5, 90], [172, -7], [169.5, -120], [172, -196]], 3, .08, 0xd9d2c4, -8.6); strip('oPave', [[119, 260], [136, 257], [149, 252], [158, 245], [166, 235], [171, 224]], 2.6, .09, 0xd9d2c4, -4); strip('oPave', [[-133, 205], [-23, 231], [48, 247], [119, 260]], 2.4, .09, 0xd9d2c4, -5.2);
  yield; area('oLawn', [[162, 197], [165.6, 197], [165.6, 90], [165, -7], [162.5, -120], [165, -198], [162, -202], [162, -120]], .1, 0x5f8a3a); area('oLawn', [[162, -236], [165.5, -236], [163, -271], [162, -271]], .1, 0x5f8a3a); area('oLawn', [[162, -318], [160.8, -458], [162.8, -458], [162.8, -318]], .1, 0x5f8a3a);
  for (const [w, P] of ROADS) { yield; strip('oRoad', P, w, .11, 0x5c5f64); } for (const [x, v, R, r] of HUBS) { yield; area('oRoad', ring(x, v, R), .11, 0x5c5f64); area('oGreen', ring(x, v, r), .2, 0x5b8a3c); const Q = ring(x, v, r + .2); Q.push(Q[0]); kerb(Q, 0, false); }
  // the junction: asphalt between the lanes, and islands with round corners and a kerb
  yield; area('oRoad', [[119, 260], [136, 257], [149, 252], [158, 245], [166, 235], [171, 224], [172, 214], [180, 211], [187.3, 240], [192, 255], [198, 275], [150, 275], [142, 264]], .11, 0x5c5f64);
  for (const P of [[[141, 259], [151, 255.4], [157.6, 250.4], [159, 253], [156.6, 259]], [[174.6, 229], [171.7, 247.6], [179.2, 249], [176.6, 238]]]) { const Q = soft(P); area('oGreen', Q, .2, 0x5b8a3c); kerb([...Q, Q[0]], 0, false); }
  yield; const mark = (x, v, d, l, w) => K.put('mark', new THREE.PlaneGeometry(l, w).rotateX(-PI / 2), { x, y: at(x, v) + .19, z: -v, ry: Math.atan2(d[1], d[0]) });
  const clear = (x, v, m = 2) => HUBS.every(([a, b, r]) => Math.hypot(x - a, v - b) > r + m);
  for (const [i, n] of [[0, 0], [1, 0], [2, 0], [4, 0], [5, 0], [8, 0], [13, 0]]) along(ROADS[i][1], 8, (x, v, d) => { if (!clear(x, v) || (i === 4 || i === 8) && Math.abs(v - 190) < 7 || i === 13 && Math.abs(v - 140) < 7 || i === 4 && v > 200 || i === 5 && v < -270 && v > -318) return; if (ROADS[i][0] < 14) mark(x, v, d, 3.2, .16); else { mark(x, v, d, 8, .14); for (const e of [-3.5, 3.5]) mark(x - d[1] * e, v + d[0] * e, d, 3.2, .14); } }, 3);
  yield; for (let i = 0; i < 9; i++) { mark(165.6 + i * 1.55, 190, [0, 1], 3.6, .75); mark(-167.2 + i * 1.55, 140, [0, 1], 3.6, .75); }          // crossings
  // kerbs: plain along the streets, red and white round the turning circle and the drive inside, as in the film
  yield; kerb([[157.2, 194], [156.6, 100], [155.2, -268]], 0, false); kerb([[155, -320], [154.5, -462]], 0, false); kerb([[162, 196], [161.6, 100], [162, -7], [162, -120], [162, -200]], .3, false); kerb([[165.6, 196], [165.8, 90], [165, -7], [162.6, -120], [164.9, -196]], 0, false); kerb([[119, 257], [134, 254.4], [146, 250], [155, 243.6], [163, 234], [168, 224], [167.5, 214]], 0, false); kerb([[-133, 201.2], [-23, 227.2], [48, 243.2], [119, 256.2]], 0, false); kerb([[-153.8, 158], [-153.5, 14], [-154, -207], [-154, -457]], 0, false); kerb([[-138, -474.5], [140, -474.5]], 0, false); kerb([[179, 196], [180, 90], [179, -7], [176.5, -120], [179, -192]], 0, false);
  // dark railing between the link road and the ring road
  yield; const RAIL = [[-120, 213], [-24, 235.6], [47, 251.4], [118, 264.6]]; along(RAIL, 2.4, (x, v, d) => { K.put('rail', K.box(.2, 1.05, .28), { x, y: at(x, v), z: -v, ry: Math.atan2(d[1], d[0]) }); }); for (let i = 1; i < RAIL.length; i++) { const a = RAIL[i - 1], b = RAIL[i], n = 12, m = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (let j = 0; j < n; j++) for (const y of [.35, .68, 1]) bar('rail', m(j / n), m((j + 1) / n), .1, .11, y, STONE); }

  // --- the wall: a low plinth, piers, and a fence of upright bars with planting before and behind it
  const gate = (x, v) => x > 140 && (v > 180 || v < -274 && v > -315), LOOP = [[153, 187.6], [150, -259], [150.4, -274]], LOOP2 = [[151, -315], [152, -445], [142, -447], [120, -466], [-142, -465], [-148, -459], [-149, -257], [-147, 180], [39, 221], [146.6, 216]];
  for (const P of [LOOP, LOOP2]) for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 6)), m = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], out = P === LOOP ? [1, 0] : [-d[1], d[0]], north = (a[1] + b[1]) / 2 > 150, o = P === LOOP ? [1, 0] : [d[1] * -1, d[0]];
    const sgn = (() => { const [x, v] = m(.5), q = [x + o[0] * 3, v + o[1] * 3]; return Math.hypot(q[0], q[1] + 120) > Math.hypot(x, v + 120) ? 1 : -1; })(), nx = o[0] * sgn, nv = o[1] * sgn;
    for (let j = 0; j < n; j++) { if (j % 4 === 0) yield;
      const p = m(j / n), q = m((j + 1) / n), y = Math.max(0, at(...p)), ry = Math.atan2(d[1], d[0]); bar('stone', p, q, .5, 2.1, -1.1, STONE); bar('white', p, q, .62, .12, 1, 0xefe6d4);
      const c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], g = new THREE.PlaneGeometry(L / n, 1.75).translate(0, .875, 0), u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getX(k) * L / n, u.getY(k)); K.put(north ? 'pickets' : 'palings', g, { x: c[0], y: at(...c) + 1.1, z: -c[1], ry, c: north ? 0x24382e : CREAM }); bar(north ? 'rail' : 'white', p, q, .08, .08, 2.72, north ? STONE : CREAM);
      K.put('stone', K.box(.62, 3.9, .62), { x: p[0], y: at(...p) - .9, z: -p[1], ry, c: STONE }); K.put('white', K.box(.82, .16, .82), { x: p[0], y: at(...p) + 3, z: -p[1], ry, c: 0xf5f0e4 });
      // clipped hedge behind, flowers and low shrubs in front
      const h = (off, hh, w, bin, col) => { const A = [p[0] + nx * off, p[1] + nv * off], B = [q[0] + nx * off, q[1] + nv * off]; bar(bin, A, B, w, hh, -.1, col); }; h(-1.1, 1.7, 1, 'hedge', GREEN); h(.95, .55 + hash(j, i) * .25, .8, 'hedge', [0x55803a, 0x6b8a42, 0x7d9a52][j % 3]);
      if (!lite) for (let k = 0; k < 4; k++) { const t = (j + (k + .5) / 4) / n, r = m(t); K.put('spray', new THREE.PlaneGeometry(1, 1).rotateX(-.5 - hash(j, k)).rotateY(hash(k, j) * 6), { x: r[0] + nx * .95, y: at(...r) + .75, z: -(r[1] + nv * .95), c: k % 2 ? 0x6f9448 : [0xb55a78, 0xd9c26a, 0xe9e4da, 0x7ea04c][j % 4] }); }
    }
  }
  // low flowers and shrubs scattered over the corner lawn
  yield; if (!lite) for (let i = 0; i < 90; i++) { const t = hash(i), x = -130 + 280 * t, f = 183 + (x + 130) * .223, v = Math.min(f + 2.5 + hash(i, 4) * 2.5, 219 + hash(i, 4) * 3); for (let k = 0; k < 3; k++) K.put('spray', new THREE.PlaneGeometry(1.5, 1.1).rotateY(k * 1.05 + t * 3), { x, y: at(x, v) + .5, z: -v, c: [0x5f8a3c, 0x7c9a4a, 0x8aa55a][i % 3] }); }

  // --- the corner sign: brown wall with a strip of tiles and the flag, the name, and the white canopy ending in a wall with the emblem
  yield; const flag = yield* corner(THREE, K, { at, panel, tiled, bx });
  // the same on the street side of the emblem fountain
  yield; bx('white', 145.4, 152.4, -315, -273, 6.5, 7.7, 0xf7f5f0); for (const v of [-315, -274.2]) bx('white', 145.4, 152.4, v, v + 1.2, -1, 6.6, 0xf7f5f0); bx('brick', 147.6, 149.8, -303.5, -285.5, -1, 6.6, 0x7b3226); panel('emblem', 149.88, -294.5, 1.3, 2.9, 4.35, -PI / 2); panel('emblem', 147.52, -294.5, 1.3, 2.9, 4.35, PI / 2); K.put('strip', K.box(.1, .06, 38), { x: 149, y: 6.46, z: 294 });
  for (let i = 0; i < 16; i++) { const v = 184 - i * 2.4; K.put('white', K.lathe([[0, 0], [.17, 0], [.17, .75], [.1, .9], [0, .92]], 10), { x: 156.2, y: at(156.2, v), z: -v, c: 0xf4f1ea }); }

  // --- kerbs along the drive in front, and the pool before the conference hall with its rim, jets and lanterns
  yield; { const N = [[-112, 134.6], [-79, 143], [-36, 157], [-24, 159.5]], M = [[14, 168.5], [43, 176], [107, 184], [124, 192]]; for (const P of [N, M]) { const flat = (A, off) => { const Q = side(A, off); for (let i = 1; i < Q.length; i++) { const [a, b] = [Q[i - 1], Q[i]]; K.put('kerb', K.box(Math.hypot(b[0] - a[0], b[1] - a[1]), .2, .32), { x: (a[0] + b[0]) / 2, z: -(a[1] + b[1]) / 2, ry: Math.atan2(b[1] - a[1], b[0] - a[0]), c: STONE }); } }; flat(P, 5.1); flat(P, -5.1); } for (let i = 0; i < 28; i++) { const a = i / 28 * PI * 2; if (Math.abs(Math.sin(a - .24)) < .29 || Math.sin(a) < -.84) continue; K.put('kerb', K.box(21.2 * PI / 14, .2, .32), { x: -5 + Math.cos(a) * 21.2, z: -164 - Math.sin(a) * 21.2, ry: a + PI / 2, c: STONE }); } }
  for (const [a, b, e, f] of [[56.4, 107.6, 167.6, 168.6], [56.4, 57.4, 142, 168.6], [106.6, 107.6, 142, 168.6]]) bx('white', a, b, e, f, 0, .45, 0xf1ece0);
  const jets = []; for (let i = 0; i < 28; i++) jets.push([62 + (i % 7) * 6.7, .1, -(146.5 + (i / 7 | 0) * 6), .55, .5 + hash(i) * .2]);
  for (const s of [123, 133]) for (const [v0, v1] of [[188, -250], [-318, -434]]) bx('white', s - .15, s + .15, v1, v0, 0, .18, 0xd2ccc0);

  // --- police cars in the colours of the force and officers, at the forecourt: an illustration
  yield; const { car } = force(THREE, K);
  for (const [x, v, a, k] of [[-48.9, 149, .315, 0], [-42.6, 151, .315, 1], [29, 168.7, .25, 0], [-20, 138.2, 1.4, 0], [20, 138.2, 1.74, 0]]) { yield; car(x, 0, -v, a, k); }
  yield; const people = [[-5.6, 96.6, 'ease'], [5.6, 96.6, 'ease'], [-5.6, 103, 'front'], [5.6, 103, 'side']].map(([x, v, pose], i) => ({ x, y: 0, z: -v, a: PI / 2, pose, woman: i === 2 }));
  people.push(...[[-17.4, 140.4, .395, 'talk'], [-16.3, 140.86, PI + .395, 'ease'], [17.6, 139, 2, 'radio']].map(([x, v, a, pose]) => ({ x, y: 0, z: -v, a, pose, dress: 0 })));
  // the black and red car and a few officers in front of the entrance
  const on = (x, v) => Math.max(0, at(x, v)) + .05; car(158.7, on(158.7, 200.6), -200.6, PI / 2, 1, 0x1b1d21); people.push(...[[156.2, 207.4, .2, 'radio', 0], [151, 205.3, .1, 'ease', 1], [151.2, 211.2, .85, 'talk', 1], [151.9, 212, PI + .85, 'front', 0]].map(([x, v, a, pose, dress]) => ({ x, y: on(x, v), z: -v, a, pose, dress })));
  return { jets, people, flag };
}

// the map draws its own bare plots and pavements a little nearer to the eye than they are; ground that lies over them has to do the same
export const nearer = (m, k = 1.15) => { const f = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { f.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n{ vec3 v = eye - mvPosition.xyz; float d = length(v); gl_Position = projectionMatrix * vec4(mvPosition.xyz + v / d * min(3.4, (.02 * d + .03) * ${k.toFixed(2)}), 1.); }`); }; m.customProgramCacheKey = () => key + 'nearer' + k; return m; };

// pictures for the materials that police.js puts on the shapes above
export function* skins(THREE) {
  const pic = (w, h, f, size) => canvas(THREE, w, h, f, size);
  return {
    kerb: pic(128, 32, (g, w, h) => { g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#b3262c'; g.fillRect(0, 0, w / 2, h); }, [2.4, 1]),
    bars: (yield, pic(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) g.fillRect(i * 32 + 9, 0, 13, h); g.fillRect(0, 10, w, 7); g.fillRect(0, h - 18, w, 7); }, [.56, 1])),
    leaves: (yield, pic(256, 256, (g, w) => { g.fillStyle = '#5c5c5c'; g.fillRect(0, 0, w, w); for (let i = 0; i < 1500; i++) { const k = 110 + hash(i, 3) * 145 | 0, x = hash(i) * w, y = hash(i, 2) * w; g.fillStyle = `rgb(${k},${k},${k})`; for (const a of [0, w]) for (const b of [0, w]) { g.beginPath(); g.ellipse(x - a, y - b, 7, 3.2, hash(i, 7) * 6, 0, 7); g.fill(); } } }, [1.6, 1.6])),
    asphalt: (yield, pic(256, 256, (g, w) => { g.fillStyle = '#eee'; g.fillRect(0, 0, w, w); for (let i = 0; i < 5000; i++) { const k = 190 + hash(i, 3) * 65 | 0; g.fillStyle = `rgba(${k},${k},${k},.6)`; g.fillRect(hash(i) * w, hash(i, 2) * w, 2, 2); } }, [7, 7])),
    flags: (yield, pic(256, 256, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); g.fillStyle = 'rgba(95,85,70,.35)'; for (let i = 0; i < 8; i++) { g.fillRect(i * 32, 0, 1.6, w); g.fillRect(0, i * 32, w, 1.6); } }, [4, 4])),
    ...(yield, paint(THREE)), livery2: (yield, darkLivery(THREE)),
    // the forecourt's pattern of white bands over grey slabs
    bands: (yield, pic(512, 512, (g, w) => { g.fillStyle = '#c9c4ba'; g.fillRect(0, 0, w, w); g.strokeStyle = '#f7f5ef'; g.lineWidth = 30; const c = w / 2; for (const [a, b] of [[c, c], [0, 0], [w, 0], [0, w], [w, w]]) for (const q of [0, PI / 4]) { g.save(); g.translate(a, b); g.rotate(q); g.strokeRect(-c * .52, -c * .52, c * 1.04, c * 1.04); g.restore(); } g.fillStyle = 'rgba(90,80,64,.22)'; for (let i = 0; i < 16; i++) { g.fillRect(i * 32, 0, 1.5, w); g.fillRect(0, i * 32, w, 1.5); } }, [14, 14])),
  };
}
