// Rabat's intercity bus station, seen from near: a long shell of white ribbed metal with bands of pierced panels, on a terrace above 46 bays for coaches; footbridges lead in from the forecourt and from the offices.
// Frame as in gare-far.js. Outline, lanes, bridges, taxi rank and car park: OpenStreetMap. Look: press pictures of the opening and two visitors' films of 2022 and 2023 (looked at, not copied).
// Known: 46 bays and the shell's shape. Scaled from the pictures, good to a metre or two: all heights. Assumed: the numbering of the bays, the exact place of each pierced band, the lane side of the offices, most of the inside.
// The coaches, taxis and cars are decoration: they show no company, no real traffic and no timetable.
import { flags } from './flag.js';
import { stage, canvas } from './hassan.js';
import { sheet, beam } from './shapes.js';
import { D, F, BRIDGES, DECK, LAMPS, lens, ridge, skin, tools, ground } from './gare-far.js';

const hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + 2.3) * 43758.5453; return s - Math.floor(s); };
const WHITE = 0xf1f0ec, STEEL = 0x8d9496, DARK = 0x2b3235, row = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const WEST = [[-97, -80], [-49, -35], [-4, 10], [43, 57], [82, 99]], EAST = [[-97, -84], [-46, -38], [-1, 7], [46, 54], [86, 99]];   // where the panels are pierced
const split = (a, b, step) => row(Math.max(1, Math.round((b - a) / step)) + 1, i => a + (b - a) * i / Math.max(1, Math.round((b - a) / step)));

export function buildGare(THREE, { near = true, site = null, lite = false } = {}) {
  const T = tools(THREE), { K, bx, slab } = T, S = stage(THREE, site), two = THREE.DoubleSide, SH = (r, f = false) => sheet(THREE, r, f);
  ground(T, THREE);
  // a run of low posts and a round top rail along a line [x, z] at height y
  const rail = (line, y, step = 1.9, high = 1.1) => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step)); K.put('bars', SH([0, high].map(h => [[a[0], y + h, a[1], 0, h], [b[0], y + h, b[1], L, h]]))); K.put('steel', beam(THREE, [a[0], y + high, a[1]], [b[0], y + high, b[1]], .05, 4), { c: 0xb4b9ba }); if (near) for (let k = 0; k < n; k++) bx('steel', a[0] + (b[0] - a[0]) * k / n - .035, a[0] + (b[0] - a[0]) * k / n + .035, a[1] + (b[1] - a[1]) * k / n - .035, a[1] + (b[1] - a[1]) * k / n + .035, y, y + high, 0xb4b9ba); } };

  // --- the shell: ribbed metal with pierced bands between, a strip of glass along the ridge under a thin roof edge
  const arc = row(13, i => i / 12);
  const piece = (side, a, b, bin) => { const X = split(a, b, 3.5), long = 17.5; K.put(bin, SH(arc.map(t => X.map(x => [...skin(x, side, t), x, t * long])), side > 0), { c: bin === 'holes' ? 0xd9dee0 : side < 0 ? WHITE : 0xf1ede2 }); K.put('under', SH(arc.map(t => X.map(x => skin(x, side, t, -.35))), side < 0), { c: 0xb98f63 });
    for (const x of [a, b]) for (let i = 0; i < 12; i++) K.put('trim', beam(THREE, skin(x, side, i / 12, .05), skin(x, side, (i + 1) / 12, .05), .12, 4), { c: 0xc9cdcd }); };
  for (const [side, B] of [[-1, WEST], [1, EAST]]) { let x = -97; for (const [a, b] of B) { if (a > x) piece(side, x, a, 'rib'); piece(side, a, b, 'holes'); x = b; } if (x < 99) piece(side, x, 99, 'rib'); }
  { const X = split(-97, 99, 4), top = x => skin(x, -1, 1), low = x => skin(x, 1, 1); K.put('clear', SH([X.map(x => { const p = low(x); return [x, p[1] - .25, p[2] - .1]; }), X.map(x => { const p = top(x); return [x, p[1] - .1, p[2] - .1]; })])); K.put('trim', SH([X.map(x => { const p = top(x); return [x, p[1] + .08, p[2] - .5]; }), X.map(x => { const p = top(x); return [x, p[1] + .2, p[2] + 1]; })], true), { c: 0xe9e9e5 }); K.put('under', SH([X.map(x => { const p = top(x); return [x, p[1] - .06, p[2] - .3]; }), X.map(x => { const p = top(x); return [x, p[1] + .1, p[2] + .95]; })]), { c: 0x9a6b42 });
    for (const x of split(-94, 96, 4.75)) { const p = top(x), q = low(x); K.put('under', beam(THREE, [x, q[1], q[2] + .1], [x, p[1] + .06, p[2] + .5], .09, 4), { c: 0x8a5f3a }); } }
  for (const [x, s] of [[-97, 1], [99, 0]]) { const P = [...arc.map(t => skin(x, -1, t)), ...arc.map(t => skin(x, 1, t)).reverse()], c = [x, D, 2]; K.put('holes', SH([P.map(p => [...p, p[2], p[1]]), P.map(() => [...c, 2, D])], !!s), { c: 0xc3c8ca }); }
  for (const s of [-1, 1]) for (let i = 0; i < 28; i++) { const x = -97 + i * 7, y = Math.min(99, x + 7), [p, q] = [skin(x, s, 0), skin(y, s, 0)]; K.put('trim', beam(THREE, [p[0], D + .12, p[2] + s * .1], [q[0], D + .12, q[2] + s * .1], .22, 4), { c: 0xa9aeae }); }

  // --- entrances: round white porches towards the city, plain glass doors towards the offices
  for (const u of BRIDGES) { const w = lens(u)[0], r = 5.2, H = 5.6, A = row(15, i => Math.PI * (i / 14)), P = (a, k, y) => [u - Math.cos(a) * k, y, w + .9 - Math.sin(a) * k * .82];
    K.put('glass2', SH([D, D + 3.7].map(y => A.map(a => P(a, r, y))))); K.put('trim', SH([D + 3.7, D + H].map(y => A.map(a => P(a, r + .25, y)))), { c: WHITE }); K.put('trim', SH([[...A.map(a => P(a, r + .25, D + H))], A.map(() => [u, D + H + .1, w + 2])]), { c: 0xe6e5e0 }); K.put('under', SH([A.map(a => P(a, r + .25, D + 3.7)), A.map(() => [u, D + 3.72, w + 2])]), { c: 0xded9cf });
    for (let i = 0; i < 15; i++) { const p = P(A[i], r, 0); K.put('steel', K.box(.1, 3.7, .1), { x: p[0], y: D, z: p[2], c: i === 6 || i === 8 ? 0x454d50 : 0xa9b0b2 }); }
    const e = skin(u, 1, 0)[2]; bx('dark', u - 3.6, u + 3.6, e - .8, e + .5, D, D + 3.3, 0x4f6268); bx('trim', u - 4.1, u + 4.1, e - 1.2, e + 1.1, D + 3.3, D + 3.9, WHITE); for (let k = -3; k <= 3; k++) bx('steel', u + k * 1.2 - .05, u + k * 1.2 + .05, e + .5, e + .58, D, D + 3.3, 0xb4babb);
    if (near) for (let k = -2; k < 3; k++) S.lamp(new THREE.BoxGeometry(.5, .05, .5).translate(u + k * 1.7, D + 3.6, w - 1.6), 0xfff0d2, .8); }
  { const w = lens(3)[0] - 4.2; K.put('steel', beam(THREE, [3, D + 5.6, w], [3, D + 12.4, w], .06, 5), { c: 0xdcdcdc }); flags(THREE, S, [[3, D + 12.4, w, 3, D + 6.6, .06]], { lite }); }

  // --- terrace: round white edge, rail, pots with clipped figs; gaps where the bridges arrive
  const ringed = [...DECK, DECK[0]]; for (let i = 0; i + 1 < ringed.length; i++) { const [a, b] = [ringed[i], ringed[i + 1]]; K.put('trim', beam(THREE, [a[0], D - .45, a[1]], [b[0], D - .45, b[1]], .5, 8), { c: WHITE }); if (a[1] === b[1] && Math.abs(b[0] - a[0]) > 100) { const s = [-119, ...BRIDGES.flatMap(u => [u - 6, u + 6]), 119].map((v, j, l) => j ? j === l.length - 1 ? Math.max(a[0], b[0]) : v : Math.min(a[0], b[0])); for (let k = 0; k < s.length; k += 2) rail([[s[k], a[1]], [s[k + 1], a[1]]], D); } else rail([a, b], D); }
  for (const u of BRIDGES) for (const s of [-6, 6]) { rail([[u + s, -31], [u + s, -17]], D); rail([[u + s, 21], [u + s, 46]], D); for (const [z0, z1] of [[-31, -17], [21, 46]]) K.put('trim', beam(THREE, [u + s, D - .45, z0], [u + s, D - .45, z1], .45, 6), { c: WHITE }); for (const z of [-29.8, 31.5]) K.put('post', K.lathe([[0, 0], [.42, 0], [.42, D - .8], [0, D - .8]], 10), { x: u + s * .75, z, c: 0xe4e2dc }); }
  { const s = [-88, ...BRIDGES.flatMap(u => [u - 6, u + 6]), 88]; for (let k = 0; k < s.length; k += 2) rail([[s[k], -31.2], [s[k + 1], -31.2]], D); }
  const pot = (x, z, y, k = 1) => { K.put('trim', K.lathe([[0, 0], [.34 * k, 0], [.48 * k, .75 * k], [0, .7 * k]], 8), { x, y, z, c: 0xe2ded5 }); K.put('leaf', new THREE.IcosahedronGeometry(.72 * k, 1), { x, y: y + 1.75 * k, z, c: hash(x, z) > .5 ? 0x4b6a35 : 0x56743c }); K.put('steel', K.box(.09, .7, .09), { x, y: y + .7 * k, z, c: 0x6b543c }); };
  for (let x = -104; x < 108; x += 11) if (!BRIDGES.some(u => Math.abs(u - x) < 7.5)) { pot(x, -16, D); pot(x + 3, 20, D); } 

  // --- below the terrace: round columns, the lower hall, 46 bays with boards
  for (let x = -108; x <= 112; x += 10) for (const z of [-15.4, 19.4]) K.put('post', K.lathe([[0, 0], [.48, 0], [.48, D - .9], [0, D - .9]], near ? 12 : 6), { x, z, c: 0xdedcd5 });
  bx('inner', -116, 116, -5.9, 9.9, .1, D - .92, 0xd9d2c4); for (const [z, s] of [[-5.9, -1], [9.9, 1]]) { for (let x = -114; x < 114; x += 4.6) bx('pane', x, x + 3.5, Math.min(z, z + s * .08), Math.max(z, z + s * .08), .1, 3.1, 0x53686d); bx('trim', -116, 116, Math.min(z, z + s * .14), Math.max(z, z + s * .14), 3.2, 3.9, 0x9c3b32); }
  const bays = []; for (const s of [-1, 1]) for (let i = 0; i < 23; i++) bays.push([-105 + i * 9.6, s, s < 0 ? i + 1 : 46 - i]);
  const lean = .82, coaches = [], V = []; bays.forEach(([x, s, no], i) => {
    const z0 = s < 0 ? -7.6 : 11.6, c = Math.cos(lean), d = Math.sin(lean), tip = (k, side) => [x + k * c - side * d * s * s, z0 + s * (k * d + side * c)];
    for (const q of [-1.95, 1.95]) { const a = tip(0, q), b = tip(11.6, q); V.push([a, b]); }
    K.put('kerb', new THREE.CapsuleGeometry(.42, 6.2, 3, 8).rotateZ(Math.PI / 2).scale(1, .45, 1).rotateY(s < 0 ? lean : -lean).translate(...(([a, b]) => [a + 4.8 * c, .1, b + s * 0])(tip(3.4, 0))), { c: 0xb9b8b3 });
    if (hash(i, 3) < .62) coaches.push([x + 6 * c, .12, z0 + s * 6 * d, 1, 1, (s < 0 ? lean : -lean) + (hash(i, 9) > .75 ? Math.PI : 0), [[.96, .96, .95], [.95, .95, .93], [.25, .42, .68], [.72, .2, .18], [.9, .88, .8], [.28, .5, .42]][hash(i, 5) * 6 | 0]]);
    const y = D - 2.35, X = x + 3.2, z = s < 0 ? -16.7 : 20.7; bx('board', X - .75, X + .75, z - .06, z + .06, y, y + 1.15, 0x8f2a26); for (const k of [-.6, .6]) bx('steel', X + k - .03, X + k + .03, z - .03, z + .03, y + 1.1, D - .8, STEEL);
    const n = no - 1, u0 = (n % 8) / 8, v0 = 1 - Math.floor(n / 8) / 6, q = f => [0, 1].map(j => [-1, 1].map(k => [X + k * .74 * f, y + .02 + j * 1.11, z + f * .075, u0 + (k + 1) / 16, v0 - (1 - j) / 6])); K.put('number', SH(q(1))); K.put('number', SH(q(-1))); });
  const line = (a, b, w, y, c = 0xe9e8e2) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / L * w / 2, (b[0] - a[0]) / L * w / 2]; K.put('paint', SH([[[a[0] + n[0], y, a[1] + n[1]], [b[0] + n[0], y, b[1] + n[1]]], [[a[0] - n[0], y, a[1] - n[1]], [b[0] - n[0], y, b[1] - n[1]]]]), { c }); };
  for (let x = -110; x < 118; x += 6) { line([x, -24], [x + 2.6, -24], .15, .1); if (x > -100) { line([x, 42], [x + 2.6, 42], .15, .1); } } line([-112, -30.2], [118, -30.2], .15, .1);
  bx('red', -104, 120, 32, 36, .05, .22, 0xa8584a); bx('kerb', -104, 120, 31.7, 32, .05, .24, 0xcfcdc6); bx('kerb', -104, 120, 36, 36.3, .05, .24, 0xcfcdc6); bx('kerb', -112, 118, -31.3, -30.9, 0, D, 0xc9c4b8);
  for (let x = -98; x < 118; x += 9) { if (BRIDGES.some(u => Math.abs(u - x) < 8)) continue; K.put('steel', K.box(.16, 2, .16), { x, y: .2, z: 34, c: 0x6b543c }); K.put('leaf', new THREE.IcosahedronGeometry(1.25, 1).scale(1, 1.15, 1), { x, y: 3, z: 34, c: 0x56743c }); }
  // park for long stays in the north: two blocks of eleven places between lanes, with planted islands
  const island = (a, b, z0, z1) => { bx('kerb', a, b, z0, z1, 0, .2, 0xc9c6bd); bx('grass', a + .3, b - .3, z0 + .3, z1 - .3, 0, .3, 0x7f8b55); };
  for (const [a, b, z0, z1] of [[166, 246, 29.5, 36.5], [168, 242, -11.5, -8.5], [166, 173, -6, 18], [245.5, 250, -2, 13], [163, 168, 43, 54], [246.5, 251, 43, 54], [131, 141, 30, 35]]) island(a, b, z0, z1);
  for (const [z, k] of [[48.6, 1], [5.6, 2]]) { for (let i = 0; i < 12; i++) V.push([[172.6 + i * 6.05 - (k > 1 ? -3 : 0) * .9, z - 5.4], [180.4 + i * 6.05 - (k > 1 ? -3 : 0) * .9 - 1.2, z + 5.4]]); for (let i = 0; i < 11; i++) if (hash(i, k * 41) < .72) coaches.push([179.3 + i * 6.05 + (k > 1 ? 2.7 : 0), .12, z, 1, 1, -1 + (hash(i, k * 5) > .6 ? Math.PI : 0), [[.96, .96, .95], [.95, .95, .93], [.25, .42, .68], [.72, .2, .18], [.9, .88, .8], [.28, .5, .42]][hash(i, k * 13) * 6 | 0]]); }


  for (const [a, b] of V) line(a, b, .14, .1);

  // --- offices: windows, doors under the overhang
  for (let x = -38; x < 45; x += 3.3) bx('steel', x - .08, x + .08, 45.86, 45.96, 7, 9.4, 0xd5d7d5); for (let x = -38; x < 45; x += 5) for (const y of [1.2, 7]) bx('dark', x - 1.7, x + 1.7, 53.45, 53.56, y, y + 2, 0x4a5b60);
  for (const [z0, z1] of [[44.9, 45.02], [54.48, 54.6]]) for (const c of [-46, 52]) for (const y of [1.2, 5.2, 9.2]) for (const k of [-3.4, 0, 3.4]) bx('dark', c + k - 1.1, c + k + 1.1, z0, z1, y, y + 2, 0x4a5b60);
  for (let x = -36; x < 46; x += 8) K.put('post', K.lathe([[0, 0], [.28, 0], [.28, D - .7], [0, D - .7]], 8), { x, z: 46.5, c: 0xe4e2dc }); for (const u of BRIDGES) bx('dark', u - 2, u + 2, 45.86, 45.98, D, 9, 0x3f4f54);

  // --- forecourt: steps, lanes, taxi rank, car park, planting
  for (let k = 0; k < 4; k++) bx('deck', -88, 88, -44.6 - (k + 1) * .36, -44.5, F - .1, D - (k + 1) * (D - F) / 5, 0xcbc5b8);
  for (const [a, b] of [[-79, -49], [-34, -5], [11, 36], [58, 83]]) { bx('grass', a, b, -40.6, -36.6, D, D + .28, 0x6f8a48); bx('kerb', a - .2, b + .2, -40.85, -40.6, D, D + .36, 0xd9d5ca); bx('kerb', a - .2, b + .2, -36.6, -36.35, D, D + .36, 0xd9d5ca); for (let x = a + 4; x < b - 2; x += 8) { K.put('steel', K.box(.16, 2.2, .16), { x, y: D + .2, z: -38.6, c: 0x6b543c }); K.put('leaf', new THREE.IcosahedronGeometry(1.35, 1), { x, y: D + 3.3, z: -38.6, c: hash(x) > .5 ? 0x4b6a35 : 0x5d7c42 }); } }
  const isle = (a, b, z0, z1, c = 0xc9c4b8, green) => { bx('kerb', a, b, z0, z1, F - .1, F + .17, c); if (green) bx('grass', a + .3, b - .3, z0 + .3, z1 - .3, F, F + .3, 0x6f8a48); };
  isle(-70, 74, -55.2, -52.2); isle(-92, -72, -57, -52.4, 0xc9c4b8, 1); isle(76, 88, -57, -52.4, 0xc9c4b8, 1); isle(-68, 70, -64.4, -62.6, 0xc9c4b8, 1);
  for (let x = -66; x < 74; x += 5.6) line([x, -60.2], [x, -55.4], .12, F + .04); for (let x = -62; x < 65; x += 2.6) { line([x, -70], [x, -64.6], .1, F + .04); line([x, -82], [x, -77.2], .1, F + .04); } for (let x = -80; x < 86; x += 6) line([x, -48.6], [x + 2.6, -48.6], .14, F + .04);
  for (const u of BRIDGES) for (let k = 0; k < 9; k++) bx('paint', u - 4 + k * .95, u - 4 + k * .95 + .5, -52.1, -45.9, F + .03, F + .06, k % 2 ? 0xf2f1ec : 0xf2f1ec);
  // ramp to the avenue at the south end, and the way up at the north end
  { const R = [[-108, F + .03, -69.5, 8], [-118, F + .02, -65.5, 7], [-126, 3.2, -62, 6.5], [-140, 1.5, -56, 6], [-158, .45, -45, 6], [-168, .1, -38, 6]], side = (k, dy, s) => R.map(([x, y, z, w]) => [x + k * s * .45, Math.max(y + dy, -1.4), z + k * s * .9]); K.put('yardtop', SH([R.map(([x, y, z, w]) => [x - w * .25, y, z - w * .55]), R.map(([x, y, z, w]) => [x + w * .25, y, z + w * .55])], true), { c: 0x6a6a67 }); for (const s of [-1, 1]) K.put('grass', SH([R.map(([x, y, z, w]) => [x + s * w * .25, y - .03, z + s * w * .55]), R.map(([x, y, z, w]) => [x + s * (w * .25 + y * .7), -.6, z + s * (w * .55 + y * 1.5)])]), { c: 0x7f8b55 }); }
  // letters on the edge of the plaza, in both languages, read from the forecourt
  { const t = canvas(THREE, 2048, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 150px Arial, "Liberation Sans", sans-serif'; g.fillText('GARE ROUTIERE DE RABAT', w / 2, 70, 2000); g.font = '800 120px "Noto Sans Arabic", "Geeza Pro", Tahoma, Arial, sans-serif'; g.direction = 'rtl'; g.fillText('المحطة الطرقية للرباط', w / 2, 186, 1300); }), put = (x, v0, v1, W, H) => { for (const d of [0, .1, .2]) K.put(d ? 'letters2' : 'letters', SH([0, 1].map(j => [[x + W / 2, D + 1.25 + j * H, -31.35 + d, 0, v0 + (v1 - v0) * j], [x - W / 2, D + 1.25 + j * H, -31.35 + d, 1, v0 + (v1 - v0) * j]]))); };
    put(26.5, .48, 1, 28, 1.8); put(-20, 0, .48, 28, 1.8); const o = { map: t, vertexColors: false, alphaTest: .4, side: two }; S.add(K.done('letters'), S.mat({ ...o, color: 0xffffff }, 'vec3(1.,.97,.9)*.8'), 'letters'); S.add(K.done('letters2'), S.mat({ ...o, color: 0x9a9c9b }, 'vec3(.2)'), 'letters2'); }
  // totems in front of two of the entrances
  for (const [u, k] of [[-50, 0], [57, 1]]) { bx('board', u - .6, u + .6, -33.4, -33, D, D + 4.2, 0xa5231f); K.put('totem', SH([0, 1].map(j => [1, 0].map(i => [u - .55 + i * 1.1, D + 2.4 + j * 1.6, -33.43, (1 - i) / 2 + k / 2, j])))); }

  // --- lamps: tall masts with rings of floodlights
  for (const [x, z, h] of LAMPS) { const y0 = h > 11 ? z < -60 ? F : D : 0; K.put('steel', K.lathe([[0, y0], [.17, y0], [.09, h + .4], [0, h + .4]], 6), { x, z, c: 0x9aa1a3 }); if (near) for (let k = 0; k < 4; k++) S.lamp(new THREE.BoxGeometry(.5, .14, .3).rotateY(k * Math.PI / 2).translate(x + Math.cos(k * Math.PI / 2) * .5, h + .2, z + Math.sin(k * Math.PI / 2) * .5), 0xfff4e0, 1); }

  // --- coaches, taxis and cars, each shape once. Pointing along +x, wheels on the ground
  const b = (bin, x0, x1, z0, z1, y0, y1, c) => bx(bin, x0, x1, z0, z1, y0, y1, c);
  { const q = [[-6, .42], [-6, 3.5], [5.5, 3.5], [5.9, 2.9], [6.05, 1.3], [6, .42]]; K.put('coach', K.plate([...q].reverse(), [], 2.5), { z: 1.25, c: 0xffffff }); for (const s of [-1, 1]) { b('coach', -5.7, 5.35, s * 1.265 - .01, s * 1.265 + .01, 1.72, 3.05, 0x1d2529); b('coach', -5.9, 5.9, s * 1.262 - .01, s * 1.262 + .01, .75, .95, 0x9fa6a8); for (const x of [-3.9, -2.7, 3.9]) K.put('coach', new THREE.CylinderGeometry(.5, .5, .3, 10).rotateX(Math.PI / 2), { x, y: .5, z: s * 1.13, c: 0x1a1a1a }); b('coach', 6, 6.3, s * 1.4 - .1, s * 1.4 + .1, 2.3, 2.9, 0x23282a); } K.put('coach', SH([[[6.07, 1.45, -1.15], [6.07, 1.45, 1.15]], [[5.72, 3.25, -1.15], [5.72, 3.25, 1.15]]], true), { c: 0x1d2529 }); b('coach', -6.03, -6, -1, 1, 2, 3.1, 0x1d2529); b('coach', -4, 1, -.9, .9, 3.5, 3.72, 0xdadada); for (const s of [-1, 1]) { b('coach', 5.98, 6.06, s * .9 - .2, s * .9 + .2, .75, 1, 0xf3f1e0); b('coach', -6.04, -6, s * 1.05 - .12, s * 1.05 + .12, .8, 1.3, 0xa33); } }
  { const q = [[-2, .3], [-2.05, .85], [-1.5, .95], [-1.05, 1.45], [.45, 1.45], [1.05, .95], [1.95, .8], [2, .3]]; K.put('car', K.plate([...q].reverse(), [], 1.66), { z: .83, c: 0xffffff }); for (const s of [-1, 1]) { K.put('car', K.plate([[-1.35, .95], [.85, .95], [.38, 1.38], [-1, 1.38]], [], .01), { z: s * .84, c: 0x20282b }); for (const x of [-1.25, 1.25]) K.put('car', new THREE.CylinderGeometry(.31, .31, .22, 9).rotateX(Math.PI / 2), { x, y: .31, z: s * .76, c: 0x191919 }); } K.put('car', SH([[[1.07, .97, -.72], [1.07, .97, .72]], [[.49, 1.44, -.66], [.49, 1.44, .66]]], true), { c: 0x20282b }); }
  const cars = []; for (let i = 0; i < 25; i++) for (const [z, blue] of [[-57.8, 1]]) if (hash(i, 31) < .84) cars.push([-63.2 + i * 5.6, F + .02, z, 1, 1, Math.PI / 2 * 0 + .02 * hash(i), i < 15 ? [.1, .3, .62] : [.93, .93, .91]]);
  const PAINT = [[.9, .9, .9], [.72, .73, .74], [.25, .26, .28], [.5, .12, .11], [.16, .22, .34], [.82, .8, .74]]; for (let i = 0; i < 49; i++) for (const [z, k] of [[-67.3, 1], [-79.7, 2]]) if (hash(i, k * 17) < .5) cars.push([-60.7 + i * 2.6, F + .02, z, 1, 1, Math.PI / 2 * (hash(i, k) > .4 ? 1 : -1), PAINT[hash(i, k * 7) * 6 | 0]]);
  S.many(K.done('coach'), S.mat({ roughness: .45 }, 'vec3(1.,.93,.8)*.22'), 'coach', coaches, 1); S.many(K.done('car'), S.mat({ roughness: .45 }, 'vec3(1.,.93,.8)*.16'), 'car', lite ? cars.filter((_, i) => i % 2) : cars, 1);

  // --- surfaces
  const ink = (w, h, size, draw) => canvas(THREE, w, h, draw, size);
  const ribs = ink(256, 64, [2.4, 4], (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { const x = (i + .5) * w / 6, l = g.createLinearGradient(x - 9, 0, x + 9, 0); l.addColorStop(0, 'rgba(70,80,84,0)'); l.addColorStop(.42, 'rgba(70,80,84,.42)'); l.addColorStop(.58, 'rgba(255,255,255,1)'); l.addColorStop(1, 'rgba(70,80,84,0)'); g.fillStyle = l; g.fillRect(x - 9, 0, 18, h); } });
  const holes = ink(512, 512, [5, 5], (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) { const r = 3.5 + 6.5 * hash(i, j); g.fillStyle = '#5d696e'; g.beginPath(); g.arc((i + .5) * w / 20, (j + .5) * w / 20, r, 0, 7); g.fill(); } g.strokeStyle = 'rgba(70,82,88,.8)'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.strokeRect(i * w / 4, -5, w / 4, w + 10); g.strokeRect(-5, i * w / 4, w + 10, w / 4); } });
  const pave = ink(256, 256, [3.2, 3.2], (g, w) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const k = 238 + hash(i, j) * 17 | 0; g.fillStyle = `rgb(${k},${k},${k - 2})`; g.fillRect(i * 64, j * 64, 64, 64); g.strokeStyle = 'rgba(90,84,74,.45)'; g.lineWidth = 1.5; g.strokeRect(i * 64, j * 64, 64, 64); } });
  const tar = ink(256, 256, [14, 14], (g, w) => { g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, w, w); for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,.13)' : 'rgba(255,255,255,.2)'; g.fillRect(hash(i, 1) * w, hash(i, 2) * w, 2, 2); } });
  const turf = ink(256, 256, [6, 6], (g, w) => { g.fillStyle = '#f0f0e8'; g.fillRect(0, 0, w, w); for (let i = 0; i < 3800; i++) { g.fillStyle = i % 2 ? 'rgba(40,60,10,.16)' : 'rgba(255,250,200,.14)'; g.fillRect(hash(i, 3) * w, hash(i, 4) * w, 2, 4); } });
  const bars = ink(128, 64, [1, 1.1], (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#aeb4b6'; for (let i = 0; i < 8; i++) g.fillRect(i * 16 + 6, 0, 4, h); g.fillRect(0, h - 8, w, 5); });
  const numbers = ink(1024, 576, null, (g) => { g.fillStyle = '#8f2a26'; g.fillRect(0, 0, 1024, 576); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 74px Arial, "Liberation Sans", sans-serif'; for (let n = 0; n < 46; n++) g.fillText(n + 1, (n % 8) * 128 + 64, Math.floor(n / 8) * 96 + 50); });
  const totem = ink(256, 192, null, g => { g.fillStyle = '#a5231f'; g.fillRect(0, 0, 256, 192); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 150px Arial, "Liberation Sans", sans-serif'; g.fillText('1', 64, 100); g.fillText('2', 192, 100); });
  const ways = g => { const p = g.attributes.position, u = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < p.count; i++) if (Math.abs(n.getY(i)) > .6) u.setXY(i, p.getX(i), p.getZ(i)); return g; };   // flat ground: one metre is one unit
  const skins = {
    rib: [{ map: ribs, side: two, roughness: .55 }, 'vec3(1.,.94,.82)*(.1+.3*exp(-max(y-5.5,0.)/4.))', 1], holes: [{ map: holes, side: two, roughness: .5 }, 'vec3(1.,.9,.72)*.5', 1], under: [{ side: two }, 'vec3(1.,.82,.58)*.5'], clear: [{ vertexColors: false, color: 0x39474c, side: two, roughness: .15 }, 'vec3(5.,4.2,3.)*.9'],
    trim: [{ side: two }, 'vec3(1.,.93,.8)*.26'], steel: [{ roughness: .5 }, 'vec3(1.,.93,.8)*.16'], deck: [{ map: pave }, 'vec3(1.,.9,.72)*.3', 1], yard: [{ map: tar }, 'vec3(1.,.92,.78)*.26'], yardtop: [{ map: tar, side: two }, 'vec3(1.,.92,.78)*.24'], grass: [{ map: turf, side: two }, 'vec3(1.,.9,.7)*.08'],
    post: [{}, 'vec3(1.,.9,.72)*.4', 1], inner: [{}, 'vec3(1.,.9,.72)*.4'], pane: [{ roughness: .2 }, 'vec3(3.,2.6,1.9)*.8'], dark: [{ roughness: .3 }, 'vec3(2.4,2.1,1.6)*.45'], office: [{}, 'vec3(1.,.93,.8)*.2', 1], board: [{}, 'vec3(.7)'], kerb: [{}, 'vec3(1.,.9,.72)*.2'], red: [{ map: pave }, 'vec3(1.,.9,.72)*.15'], paint: [{ side: two, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }, 'vec3(.3)'], leaf: [{}, 'vec3(1.,.9,.7)*.1', 1],
    bars: [{ vertexColors: false, map: bars, alphaTest: .35, side: two }, 'vec3(.16)'], number: [{ vertexColors: false, map: numbers, side: two }, 'vec3(.8)'], totem: [{ vertexColors: false, map: totem, side: two }, 'vec3(.8)'],
  };
  for (const k of Object.keys(K.bins)) if (skins[k]) { const [o, glow, cast] = skins[k], g = K.done(k); S.add(['deck', 'yard', 'yardtop', 'grass', 'red'].includes(k) ? ways(g) : g, S.mat(o, glow), k, cast); }
  S.add(K.done('glass2'), S.mat({ vertexColors: false, color: 0x8fb0b6, transparent: true, opacity: .5, roughness: .1, side: two, depthWrite: false }, 'vec3(1.,.9,.7)*1.2'), 'glass').renderOrder = 2;
  S.update({}); return { group: S.g, update: S.update };
}
