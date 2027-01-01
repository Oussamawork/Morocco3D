// Rabat Agdal station, where the high-speed trains stop: a flat roof that reaches far out on one side, a full-height wall on the other, pierced screens and a tall glass front on a forecourt with palms.
// Frame as in agdal-far.js. Outline, platforms, lifts and stairs: OpenStreetMap. Front and south-west wall: photographs of August 2018, of the station's fifth year and of 1 February 2026 (Wikimedia Commons, looked at, not copied).
// Heights are scaled from the mapped width in those pictures, good to about a metre and a half.
// Not visible in them and therefore assumed: the north-east side, the front towards Agdal (a plainer copy), the roof with its skylight, the part above the tracks, and most of the inside.
import { flags } from './flag.js';
import { kit, stage, canvas } from './hassan.js';
import { sheet, palms } from './shapes.js';
import { POSTS, DOMES, SLATS, flat, dome, grounds } from './agdal-far.js';

const PI = Math.PI, H = 22.5, UNDER = 19, FLOOR = 9, GX = 86, L0 = -8.6, L1 = 19.5, NE = -23, SW = 36.6;
const PALE = 0xd6d4ce, WHITE = 0xf0eee8, DARK = 0x2c3234, hash = i => { const s = Math.sin(i * 127.1 + 4.1) * 43758.5453; return s - Math.floor(s); };
const DAY = { wall: 'vec3(1.,.9,.72)*(.1+.3*exp(-max(y,0.)/5.))', under: 'vec3(1.,.93,.78)*.42', hall: 'vec3(1.,.95,.84)*.85', floor: 'vec3(1.,.86,.62)*.3', screen: 'vec3(1.,.9,.72)*.34' };

export function* buildAgdal(THREE, { near = true, site = null } = {}) {
  yield; const K = kit(THREE), S = stage(THREE, site), two = THREE.DoubleSide, SH = r => sheet(THREE, r, false);
  const bx = (bin, x0, x1, v0, v1, y0, y1, c) => K.put(bin, K.box(x1 - x0, y1 - y0, v1 - v0), { x: (x0 + x1) / 2, y: y0, z: -(v0 + v1) / 2, c });
  // an upright sheet from [x, v] to [x, v]; size: metres per picture
  const pane = (bin, a, b, y0, y1, size = 1) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); K.put(bin, SH([y0, y1].map(y => [[a[0], y, -a[1], 0, y / size], [b[0], y, -b[1], L / size, y / size]]))); };

  // --- roof, soffit and the south-west wall: pale panels; above the tracks everything stands on a deck
  yield; bx('panel', -96.5, 96.5, -39, 39, UNDER + .15, H, PALE); yield; bx('under', -96.4, 96.4, -38.9, 38.9, UNDER, UNDER + .15, 0xb9b8b2); yield; bx('roof', -95.9, 95.9, -38.4, 38.4, H, H + .05, 0xe2e1dc);
  yield; for (const [x0, x1, y] of [[44, 96.5, -3], [-44, 44, 7.2], [-96.5, -44, -3]]) bx('panel', x0, x1, SW, 39, y, UNDER + .1, PALE);
  yield; for (const [a, b, c, d] of [[-96.5, 96.5, 38.6, 39], [-96.5, 96.5, -39, -38.6], [96.1, 96.5, -39, 39], [-96.5, -96.1, -39, 39]]) bx('roof', a, b, c, d, H, H + .5, PALE);
  // triangles cut into that wall, few near the corner and many further back, then tall windows
  yield; const TX = [[90, 82, .3], [82, 62, 1], [62, 44, 2]]; yield; for (const s of [1]) for (const [x0, x1, k] of TX) pane(`cut${k}`, [x0, 39.06 * s], [x1, 39.06 * s], 4, 18, 3.6);
  yield; pane('cut2', [44, 39.06], [-20, 39.06], 9.7, 18, 3.6); yield; for (let i = 0; i < 9; i++) bx('dark', -26 - i * 7, -22.6 - i * 7, 38.9, 39.1, i < 3 ? 9.7 : 4, 17.6, 0x3d5055);

  // --- the two ends: glass front, screens of open hexagons, and the wall that leads in at an angle
  yield; for (const s of [1, -1]) { yield; 
    const g = s * GX, e = s * 96.5;
    pane('glass', [g, NE], [g, SW], -3, UNDER); for (let v = L0; v < L1 + .1; v += near ? 2.81 : 5.62) bx('steel', g - .07, g + .07, v - .06, v + .06, -3, UNDER, 0x8d9698); for (const y of near ? [3.2, 6.4, 9.6, 12.8, 16] : [6.4, 12.8]) bx('steel', g - .06, g + .06, L0, L1, y, y + .1, 0x8d9698);
    pane('lace', [g + s * .12, L0], [g + s * .12, L1], 13, UNDER, 2.4);
    for (const [v0, v1] of [[NE, -14.9], [-14, L0]]) { pane('hex', [g + s * .9, v0], [g + s * .9, v1], s > 0 ? 0 : 6.6, UNDER, 2.6); bx('dark', g + s * .35 - .05, g + s * .35 + .05, v0, v1, -2, UNDER, 0x39464a); for (const v of [v0, v1]) bx('panel', g + s * .7 - .3, g + s * .7 + .3, v - .15, v + .15, -2, UNDER, WHITE); }
    K.put('panel', SH([-3, UNDER].map(y => [[g, y, -L1, 0, y / 2.4], [e, y, -SW, 20 / 2.4, y / 2.4]])), { c: PALE }); pane('cut2', [g + s * .2, L1 + .2], [g + s * 6, L1 + 9.7], 1.2, 11, 3);
    // doors
    bx('dark', g - .12, g + .12, 1, 11, s > 0 ? 0 : 2.6, s > 0 ? 3.2 : 6.1, DARK); for (let v = 1; v < 11.1; v += 2) bx('steel', g - .16, g + .16, v - .07, v + .07, 0, s > 0 ? 3.2 : 6.1, 0xb9bfc0);
  }
  // the big clock on the narrow screen of the side towards Agdal
  yield; { yield; const x = -GX - 1.25, v = -11.8, hex = (r, d, c) => { const g = new THREE.CylinderGeometry(r, r, .3, 6); g.rotateZ(PI / 2); K.put('dark', g, { x: x - d, y: 16.2, z: -v, c }); }; yield; hex(2.1, 0, 0xe2702c); yield; hex(1.6, .05, 0x3c4043); yield; for (const [w, h, a] of [[.14, 1.25, 1.2], [.18, .9, 1.9]]) { const g = K.box(.1, h, w); g.rotateX(a); K.put('dark', g, { x: x - .28, y: 16.2, z: -v, c: 0xf0a04a }); } }
  yield; { yield; const t = canvas(THREE, 1024, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#33383b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 110px "Noto Sans Arabic", "Geeza Pro", Tahoma, Arial, sans-serif'; g.direction = 'rtl'; g.fillText('محطة الرباط أكدال', w / 2, 72, 980); g.direction = 'ltr'; g.font = '700 92px Arial, "Liberation Sans", sans-serif'; g.fillText('GARE RABAT AGDAL', w / 2, 192, 980); }, [1, 1]);
    yield; for (const s of [1, -1]) { const d = [10.5, 17.1], L = Math.hypot(...d), P = k => [s * (GX + d[0] * k / L) - s * d[1] / L * .1, L1 + d[1] * k / L - d[0] / L * -.1]; const q = [P(3.2), P(18.6)], o = [s * .12, -.08]; const [a, b] = s > 0 ? q : [q[1], q[0]]; K.put('sign', SH([0, 1].map(j => [[a[0] + o[0], 12 + j * 4.1, -a[1] - o[1] * -1, 0, j], [b[0] + o[0], 12 + j * 4.1, -b[1] - o[1] * -1, 1, j]]))); }
    yield; S.add(K.done('sign'), S.mat({ map: t, vertexColors: false, color: 0xffffff, alphaTest: .35, side: two, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }, 'vec3(1.,.95,.85)*.5'), 'sign'); }

  // --- the north-east side under the deep roof: glass between slim posts, with screens in between
  yield; for (const [x0, x1, y] of [[44, GX, -3], [-44, 44, FLOOR], [-GX, -44, -3]]) { yield; pane('glass', [x0, NE], [x1, NE], y, UNDER); for (let x = x0; x <= x1; x += 5.5) bx('steel', x - .1, x + .1, NE - .1, NE + .1, y, UNDER, 0x9aa1a2); }
  yield; for (const x of [72, 44, 16, -12, -40, -68]) { yield; pane('hex', [x, NE - .8], [x + 11, NE - .8], Math.abs(x + 5) < 46 ? FLOOR : 0, UNDER, 2.6); }

  // --- deck over the tracks on columns that stand on the platforms, and floors inside
  yield; bx('deck', -44.5, 44.5, -24, 39, 8.3, FLOOR, 0xcfccc4); yield; for (const x of [45, 20, 9, -6.7, -22.7, -40]) for (const v of near ? [-20, -6, 8, 22, 35] : [-20, 8, 35]) bx('deck', x - .45, x + .45, v - .45, v + .45, -1, 8.4, 0xe2dfd7);
  yield; for (const s of [1, -1]) { yield; bx('hall', s > 0 ? 44 : -GX, s > 0 ? GX : -44, NE + .2, SW, s > 0 ? -.3 : 2.5, s > 0 ? .04 : 2.9, 0xd9d6ce); bx('hall', s > 0 ? 44 : -64, s > 0 ? 64 : -44, NE + .3, L0, 8.5, FLOOR, WHITE); bx('hall', s > 0 ? 44 : -64, s > 0 ? 64 : -44, L1, SW, 8.5, FLOOR, WHITE); bx('back', s * 44 - .2, s * 44 + .2, NE + .3, SW, -2, 8.3, 0x8f8b82); }
  yield; bx('hall', -44, 44, 30, 31, FLOOR, 12.5, 0xd8cdbb); yield; bx('hall', -84, 84, NE + .4, SW - .2, UNDER - .35, UNDER - .05, WHITE);   // shops along the wall, the ceiling
  yield; if (near) {
    yield; for (const s of [1, -1]) for (const v of [-4, -1.5, 12, 14.5]) { const y = s > 0 ? 0 : 2.9, a = [s * 76, y], b = [s * 62, FLOOR], w = .9, c = v === 14.5 ? 0x7d5f45 : 0x5d666a; K.put('hall', SH([-w, w].map(d => [[a[0], a[1] + .2, -v - d], [b[0], b[1] + .2, -v - d]])), { c }); for (const d of [-w, w]) K.put('dark', SH([.2, 1.1].map(h => [[a[0], a[1] + h, -v - d], [b[0], b[1] + h, -v - d]])), { c: 0x7e9093 }); }
    yield; for (const k of [1, -1]) { bx('dark', k * 70 - .1, k * 70 + .1, 2, 9, 10.3, 13.7, 0x15181a); for (let i = 0; i < 6; i++) bx('glowing', k * 70.14 - .02, k * 70.14 + .02, 2.4, 7, 10.7 + i * .46, 10.88 + i * .46, 0xff9a3c); }   // the boards with the departures
    // upper floor: shops and cafés where OpenStreetMap has them, rails of patterned glass round the openings, plants
    yield; for (const [x0, x1, v0, v1, c] of [[-58.8, -25.6, 19.7, 31.4, 0x5a3a2c], [21.1, 54.3, 17.7, 29.1, 0x4a3f38], [61.4, 64, 3, 11, 0x7a2f2a], [-38.8, -36.5, -22, -12, 0x6d4a35], [21.5, 28.5, -15.9, -12.6, 0x35525a], [5.5, 16, -15.5, -12.3, 0x8b4a2b], [-10.7, 3.8, -15.2, -12, 0x3e5a46], [-22.7, -12.2, -14.9, -11.7, 0x6b3a3a]]) {
      const y = x1 - x0 > 20 ? 13.6 : 11.9; bx('hall', x0, x1, v0, v1, FLOOR, y, 0xcdbda4); bx('dark', x0 - .1, x1 + .1, v0 - .12, v1 + .1, y - .9, y, c);
      for (let x = x0 + .5, i = 0; x + 4.6 <= x1 + .1; x += 5.5, i++) { bx('shop', x, x + 4.4, v0 - .08, v0, FLOOR + .3, y - 1.1, 0xffe2b0); bx('glowing', x + .9, x + 3.4, v0 - .2, v0 - .13, y - .62, y - .3, [0xfff1d0, 0xffb347, 0xff7a59][i % 3]); } }
    yield; for (const k of [1, -1]) { pane('rail', [k * 64, L0], [k * 64, L1], FLOOR, FLOOR + 1.15, 1.3); for (const v of [L0, L1]) pane('rail', [k * 64, v], [k * 84, v], FLOOR, FLOOR + 1.15, 1.3); bx('dark', k * 64 - .05, k * 64 + .05, L0, L1, FLOOR + 1.15, FLOOR + 1.22, 0x8c9496); }
    yield; for (let i = 0; i < 24; i++) { const x = -52 + i * 4.6, v = i % 2 ? 13.5 : -3.5; bx('hall', x - .5, x + .5, v - .5, v + .5, FLOOR, FLOOR + .75, [0xd8d3c8, 0xc2452f, 0x9fae3c][i % 3]); if (i % 4 === 0) { bx('dark', x + 1.4, x + 2.2, v - .4, v + .4, FLOOR, FLOOR + .7, 0x474c4b); K.put('leaf', new THREE.IcosahedronGeometry(.75, 0), { x: x + 1.8, y: FLOOR + 1.4, z: -v, c: 0x4d7a3c }); } }
    yield; for (const k of [1, -1]) for (const v of [-20, 31]) for (let i = 0; i < 3; i++) { const x = k * (78 - i * 3); bx('hall', x - .5, x + .5, v - .3, v + .3, k > 0 ? 0 : 2.8, k > 0 ? 2 : 4.8, 0xe8692c); }   // ticket machines
    // café terrace under the screens on the side towards Agdal
    yield; for (let i = 0; i < 4; i++) { const v = -21 + i * 3.6; K.put('leaf', new THREE.CylinderGeometry(.06, 1.35, .5, 8), { x: -90.5, y: 5.6, z: -v, c: 0xb9ab95 }); bx('steel', -90.53, -90.47, v - .03, v + .03, 2.9, 5.6, 0x6d6a64); bx('hall', -91, -90, v - .5, v + .5, 2.9, 3.65, 0x8a5a3c); } yield; bx('dark', -92.3, -92.2, -23, -9.5, 2.9, 3.8, 0x8f7c66);
    // under each dome the ceiling opens to the glass, with ring lamps hanging in it
    yield; for (const x of DOMES) { dome(THREE, K, sheet, 'well', x, UNDER - .42 - 1.9); for (const [a, b, r, h] of [[-7, -3, 1.9, 3], [-2.5, 3.5, 2.6, 3.8], [3.5, -3.6, 2.2, 2.9], [8, 2.6, 1.7, 3.5]]) { const t = new THREE.TorusGeometry(r, .09, 4, 28); t.rotateX(PI / 2); K.put('ring', t, { x: x + a, y: UNDER - h, z: -4.4 - b }); } }
    yield; S.lamp(K.done('ring'), 0xfff4e0, 1);
    yield; for (let i = 0; i < 9; i++) for (const v of [-16, 27]) bx('hall', -78 + i * 19.5 - .4, -78 + i * 19.5 + .4, v - .4, v + .4, 0, UNDER - .3, WHITE);
    yield; for (let i = 0; i < 34; i++) for (const v of [-16, 25]) K.put('strip', K.box(.18, .05, 7), { x: -82 + i * 5, y: UNDER - .42, z: -v + (i % 2) * 3 }); yield; S.lamp(K.done('strip'), 0xfff3dc, .6);   // rows of light strips
    yield; for (let i = 0; i < 7; i++) S.lamp(new THREE.BoxGeometry(.5, .06, .5).translate(92, UNDER - .06, 30 - i * 9), 0xfff0d2, .9);
  }
  // --- on the roof, from the satellite picture: three glass domes, dark slatted fields along the edges, triangles of glass between them that also show in the soffit
  yield; for (const x of DOMES) dome(THREE, K, sheet, 'sky', x, H);
  yield; for (const p of SLATS) flat(THREE, K, 'slats', p, H + .08, 0xffffff);
  yield; { yield; const P = []; yield; for (let i = 0; i < 46; i++) P.push(i < 8 ? [93 - hash(i) * 7, -30 + i * 7.4] : i < 16 ? [-92 + hash(i) * 6, -31 + (i - 8) * 7.4] : [84 - (i - 16) * 5.7 + hash(i) * 3, -36.5 + hash(i + 50) * 17]);
    yield; for (const [i, [x, v]] of P.entries()) { const r = .7 + hash(i + 9) * .7, k = hash(i + 70) * 6, t = [0, 1, 2].map(q => [x + Math.cos(k + q * 2.1) * r, v + Math.sin(k + q * 2.1) * r]); flat(THREE, K, 'dark', t, H + .09, 0x59645f); if (near && (v < NE - 1 || Math.abs(x) > GX + 1.5)) flat(THREE, K, 'gem', t, UNDER - .03, 0x9fc4ae, true); } }
  yield; grounds(THREE, K, near, 'panel', 'panel');
  yield; bx('steel', 92, 92.12, 3.5, 3.62, H, H + 6, 0xd8d8d8); yield; flags(THREE, S, [[92.06, H + 6, -3.56, 2.85, H + 1, .085]]);

  // --- the paving goes on under the roof up to the doors; the three basins stand in low steps of black stone
  yield; for (const [x0, x1, v0, v1] of [[GX - .2, 96.3, NE - 8, 38.6], [44, GX - .2, NE - 8, NE]]) bx('deck', x0, x1, v0, v1, -.6, .12, 0x94959a);
  yield; for (const [x, v] of [[126.7, -3.5], [156.1, -3.8], [185.1, -4]]) for (const [o, w, y] of [[1.3, .8, .24], [.5, .9, .46]]) { const a = x - o, b = x + 20.8 + o, c = v - o, d = v + 12.8 + o; for (const r of [[a, b, c, c + w], [a, b, d - w, d], [a, a + w, c + w, d - w], [b - w, b, c + w, d - w]]) bx('rim', ...r, -.4, y, 0x3c4043); }

  // --- on the forecourt, which streets.js draws from the map: rows of palms and tall lamps
  yield; const P = []; yield; for (let i = 0; i < 9; i++) { yield; P.push([104 + i * 12.6, 0, -25.4, 1], [110 + i * 12.6, 0, -30.4, .9]); if (i < 7) P.push([126 + i * 13, 0, 30.5, .95]); } yield; palms(THREE, K, S, near ? P : P.filter((_, i) => i % 2));
  yield; for (const [x, v] of POSTS) { yield; K.put('steel', K.lathe([[0, 0], [.16, 0], [.09, 12], [0, 12]], 6), { x, z: -v, c: 0x7c8285 }); if (near) for (let k = 0; k < 4; k++) S.lamp(new THREE.BoxGeometry(.5, .22, .3).translate(x + (k % 2 ? .4 : -.4), 9.4 + k * .6, -v), 0xfff3dc, 1); }

  // --- surfaces
  const ink = (w, h, size, draw) => canvas(THREE, w, h, (g, W, Q) => { g.clearRect(0, 0, W, Q); draw(g, W, Q); }, size);
  yield; const slabs = canvas(THREE, 512, 256, (g, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const k = 240 + hash(i * 3 + j) * 14 | 0; g.fillStyle = `rgb(${k},${k},${k - 2})`; g.fillRect(i * 128, j * 128, 128, 128); g.strokeStyle = 'rgba(90,90,86,.5)'; g.lineWidth = 2; g.strokeRect(i * 128, j * 128, 128, 128); } }, [7.2, 7]);
  // a honeycomb: pale bars round wide openings, every other cell crossed by a three-pointed star
  yield; const comb = ink(222, 384, [1, 384 / 222], (g, w, h) => { const r = h / 3; g.strokeStyle = '#fff'; g.lineJoin = 'round'; for (const [x, y, star] of [[0, 0, 1], [w, 0, 1], [0, h, 1], [w, h, 1], [w / 2, h / 2, 0]]) { const q = (m, k) => [x + Math.cos(k * PI / 3 + PI / 6) * m, y + Math.sin(k * PI / 3 + PI / 6) * m]; g.lineWidth = 34; g.beginPath(); for (let k = 0; k < 7; k++) g[k ? 'lineTo' : 'moveTo'](...q(r, k)); g.stroke(); g.lineWidth = 22; for (let k = star; k < 6; k += 2) { g.beginPath(); g.moveTo(x, y); g.lineTo(...q(r, k)); g.stroke(); } } });
  const tri = k => ink(256, 256, [1, 1], (g, w) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { if (hash(i * 9 + j + k * 77) > [.16, .42, .82][k]) continue; const x = i * 32 + 16, y = j * 32 + 16, u = (i + j) % 2 ? 1 : -1, r = 9 + k * 1.5; g.fillStyle = '#3b4548'; g.beginPath(); g.moveTo(x, y - r * u); g.lineTo(x + r, y + r * .7 * u); g.lineTo(x - r, y + r * .7 * u); g.fill(); } });
  yield; const net = ink(128, 128, [1, 1], g => { g.strokeStyle = '#5f8f86'; g.lineWidth = 9; for (const p of [[[0, 0], [64, 128], [128, 0], [0, 0]], [[0, 128], [64, 0], [128, 128]]]) { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); } });
  yield; const frame = canvas(THREE, 128, 128, (g, w, h) => { g.fillStyle = '#9fc0c4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2f1ec'; g.lineWidth = 7; for (const p of [[[0, 0], [128, 128]], [[0, 128], [128, 0]], [[0, 0], [128, 0]], [[0, 0], [0, 128]]]) { g.beginPath(); g.moveTo(...p[0]); g.lineTo(...p[1]); g.stroke(); } }, [1, 1]);
  yield; const slat = ink(128, 96, [1.9, 1.43], (g, w, h) => { g.strokeStyle = '#fff'; g.lineWidth = 34; for (const d of [-1, 0, 1]) { g.beginPath(); g.moveTo(-w + d * w, h * 2); g.lineTo(w * 2 + d * w, -h); g.stroke(); } });
  yield; const over = { vertexColors: false, color: 0xffffff, side: two, alphaTest: .4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 };
  // streets.js draws its paving a little closer to the eye than it lies: the low steps must come along, or they would vanish
  yield; const near1 = S.mat({ roughness: .45 }), was = near1.onBeforeCompile; yield; near1.onBeforeCompile = s => { was(s); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec3 e=eye-mvPosition.xyz; gl_Position=projectionMatrix*vec4(mvPosition.xyz+normalize(e)*min(3.5,.02*length(e)+.1),1.); }'); }; yield; near1.customProgramCacheKey = () => 'agdal-rim';
  yield; const skins = {
    panel: [S.mat({ map: slabs, side: two }, DAY.wall), 1], under: [S.mat({}, DAY.under)], roof: [S.mat({}), 0], dark: [S.mat({ roughness: .4, side: two }, 'vec3(1.,.9,.7)*.25')], steel: [S.mat({ roughness: .5 }, 'vec3(1.,.95,.85)*.3')], deck: [S.mat({}, DAY.under), 1], back: [S.mat({}, DAY.floor)], hall: [S.mat({ side: two }, DAY.hall), 1],
    ...site && { rim: [near1] },
    slats: [S.mat({ ...over, map: slat, color: 0x8d938e }, '0.')], rail: [S.mat({ ...over, map: net, color: 0xa9d4c8 }, 'vec3(1.,.95,.85)*.3')], well: [S.mat({ map: frame, vertexColors: false, side: two, emissive: 0xbfd0d2, emissiveIntensity: .4 })], gem: [S.mat({ side: two }, 'vec3(1.,.95,.8)*.4')], shop: [S.mat({}, 'vec3(1.,.85,.6)*1.1')], leaf: [S.mat({}, 'vec3(.5)')],
    glowing: [S.mat({}, 'vec3(1.2)')],
    hex: [S.mat({ ...over, map: comb, color: WHITE }, DAY.screen)], lace: [S.mat({ ...over, map: net }, DAY.screen)], sky: [S.mat({ map: frame, vertexColors: false, side: two, roughness: .2 }, 'vec3(1.,.95,.8)*.8')],
    'cut0.3': [S.mat({ ...over, map: tri(0) }, '0.')], cut1: [S.mat({ ...over, map: tri(1) }, '0.')], cut2: [S.mat({ ...over, map: tri(2) }, '0.')],
  };
  yield; for (const k of Object.keys(K.bins)) if (skins[k]) S.add(K.done(k), skins[k][0], k, skins[k][1]);
  yield; S.add(K.done('glass'), S.mat({ vertexColors: false, color: 0x8fb4b8, transparent: true, opacity: .38, roughness: .1, metalness: .15, side: two, depthWrite: false }, 'vec3(1.,.93,.78)*.5'), 'glass').renderOrder = 2;
  yield; S.update({}); return { group: S.g, update: S.update };
}
