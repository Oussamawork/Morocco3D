// Rabat-Salé Airport from far away: the terminal in use (2012), the new terminal with its wavy roof, and the old one, as plain shapes on their levelled ground.
// The detailed ones are in airport.js, fetched when someone comes near. Only the public, civil side belongs here; nothing else around the runway is named or modelled.
// Frames: x along the front of each terminal, v towards the runway, y up, z = -v. Zero of the first is the landmark's own point, the middle of today's entrance front.
// Outlines and stands: OpenStreetMap. Heights are read from press photographs, good to a metre or two (see airport.js).
import { kit, stage } from './hassan.js';
import { sheet } from './shapes.js';
import { toLocal } from './geo.js';
const SPOT = [-6.74818, 34.03644], turn = (a, e = 0, n = 0) => { const c = Math.cos(a), s = Math.sin(a); return ([x, v]) => [x * c - v * s + e, x * s + v * c + n]; };
export const TURN = [.1115, 1.028], OFF = [-645.3, -11.2];   // directions of the two fronts; the new terminal from the old point, metres east and north
const out = [turn(TURN[0]), turn(TURN[1], ...OFF)], rect = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]], on = (i, ...r) => rect(...r).map(out[i]);
// the front of today's terminal: middle block, wings, and the two-storey bay on the apron side
export const MID = [[-47, -8.1], [-14.7, -5.4], [17.6, -5.4], [55, -9], [55, 46], [-47, 46]], PLAZA = [[43.2, -64.2], [60.4, -64.1], [70.1, -60.8], [78.3, -56.1], [92.8, -41.5], [92, 12], [-83.4, 12], [-83.2, -59.3], [-80.3, -63.2], [-34.6, -65.8], [-29.3, -63.2], [-22.5, -56.6], [-18.2, -55.8], [28.8, -55.4], [34.2, -57.3]];
export const PARK = [[-33.9, -265], [-18.2, -220.8], [-17.7, -209.2], [-34.6, -207.6], [-35.4, -132.6], [22.7, -134.1], [25, -130.1], [63.6, -127.6], [67.1, -97.5], [-89.4, -96.5], [-119.9, -158.8], [-167, -254.8], [-133.5, -257.1]];
export const LAWNS = [[-48.8, -28.9, -57.2, -21.4], [39.2, 59.1, -57.1, -21.3]], APRON = [[-118, 47], [128, 47], [131, 189], [90, 190], [60, 214], [-64, 214], [-122, 196]];
export const NPARK = [[-70.6, -138.3], [-66.8, -260.6], [-76.7, -261], [-96.5, -277.8], [-96.6, -315.9], [-30, -316.8], [89.9, -201.3], [102.9, -181.2], [105.3, -168.7], [96.5, -151.7], [47.3, -151.1], [46.1, -136.1]], NAPRON = [[-146, 326.8], [-146.1, 60], [153.3, 60], [168.2, 70.5], [168.3, 328.5]], NROAD = [[-163, -140], [140, -142], [144, -66], [-155, -66]];
const PADS = [[[-122, 214], [-122, 46], [-112, 46], [-116, -62], [-118, -92], [-168, -255], [-34, -265], [2, -221], [-4, -156], [86, -154], [112, -98], [110, 46], [131, 47], [131, 190], [90, 214]].map(out[0]), [[-150, 327], [-162, 60], [-180, -60], [-185, -170], [-76, -170], [-72, -261], [-97, -278], [-97, -316], [-30, -317], [90, -201], [106, -169], [98, -150], [140, -142], [156, -66], [170, 329]].map(out[1])];
export const Z = [92.2, 86.4];
// the land around both, from the access roads to the apron, metres east and north of the landmark; drawn by airport-ground.js. OLD: the terminal used until 2012
export const LAND = [[-1050, -30], [-880, 312], [-862, 402], [-800, 366], [-510, 190], [-410, 348], [-290, 348], [-255, 385], [-170, 322], [225, 358], [258, 200], [165, 185], [185, 60], [230, 30], [180, -60], [115, -75], [100, -165], [45, -290], [10, -355], [-60, -450], [-130, -460], [-260, -395], [-375, -385], [-440, -520], [-500, -500], [-455, -420], [-470, -330], [-525, -420], [-545, -575], [-750, -600], [-775, -440], [-700, -330], [-800, -200], [-880, -100]];
export const OLD = [[-386, -54], [-398.5, -56], [-404.5, -56.5], [-405.5, -45.5], [-393, -44], [-395.5, -21.5], [-402, -22], [-403.5, -7], [-328, 1], [-325, -29], [-338, -31], [-337.5, -37], [-327, -36], [-326, -46.5], [-336, -48], [-335, -58], [-321, -56], [-320, -66], [-353.5, -70.5], [-352.5, -79], [-358, -80], [-365.5, -79], [-371.5, -76], [-376.5, -73], [-380.5, -68.5], [-384, -64], [-385.5, -59]], OLDZ = 87.2;
const inside = (P, x, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) r = !r; } return r; };
let at; const place = () => at ||= toLocal(...SPOT);
// the map's trees and lamps are older than the new building, and some stand where today's planes park: none of them inside
export const inAirport = (x, y) => { const e = x - place()[0], n = y - place()[1]; return e > -1100 && e < 300 && Math.abs(n) < 620 && (inside(LAND, e, n) || PADS.some(p => inside(p, e, n))); };
const far = l => () => import('./airport.js').then(m => m[l]);
export const AIRPORT = { turn: TURN[0], z: Z[0], h: 16, ball: [290, 8], reach: 900, long: 120, sink: .1, load: far('buildAirport'), pad: [{ z: OLDZ, soft: 14, grow: 3, poly: OLD }, ...PADS.map((poly, i) => ({ z: Z[i] - .1, soft: 26, grow: 18, poly }))],
  clear: [on(0, -85, 93, -12, 57), on(0, -53, 58, 75, 87), on(0, -411, -324, -41, 39), on(1, -156, 156, -90, 88), NPARK.map(out[1])],
  more: [{ build: farNew, at: OFF, turn: TURN[1], z: Z[1], ball: [350, 10], reach: 1100, long: 200, sink: .1, load: far('buildNew') },
    { build: farGround, turn: 0, z: Z[1], ball: [1150, 10], reach: 2100, long: 300, sink: Z[1] - OLDZ, load: () => import('./airport-ground.js').then(m => m.ready()) }] };

// lamps: [x, v, height]. night.js throws their light on everything around
const row = (n, f) => Array.from({ length: n }, (_, i) => f(i));
export const LAMPS = [[...row(8, i => [(i % 2 ? 1 : -1) * 24.6 + 4, -12 - (i >> 1) * 13, 7]), ...row(6, i => [i % 2 ? 81 : -73, 2 - (i >> 1) * 24, 7]), ...row(7, i => [-76 + i * 25, -75, 9]), ...row(10, i => [-96 + i * 16, -102, 8]), ...row(15, i => [-74 - (i % 3 - 1) * 32 - (i / 3 | 0) * 3, -124 - (i / 3 | 0) * 28, 8])],
  [...row(14, i => [-143 + i * 21, i % 2 ? -117 : -138, 9]), ...row(12, i => [-64 + (i % 4) * 46, -166 - (i >> 2) * 33, 8])]];
// along the access roads: x, y, foot, in rows from one end to the other
export const ROADLAMPS = [[-98, -126, 92, -146, -258, 94.5, 6], [-182, -280, 95, -312, -285, 94.8, 5], [-207, -71, 91, -291, -200, 92.5, 5], [-626, -222, 87.3, -738, -400, 87.3, 7]].flatMap(([a, b, c, d, e, f, n]) => row(n, i => { const t = i / (n - 1); return [a + (d - a) * t, b + (e - b) * t, c + (f - c) * t]; }));
export const airportLamps = () => ({ outline: LAND.map(([x, y]) => [x + place()[0], y + place()[1]]), rows: LAMPS.flatMap((l, i) => l.flatMap(([x, v, h]) => { const [e, n] = out[i]([x, v]); return [e + place()[0], n + place()[1], Z[i] + h, 0, 0, 3, 1]; })).concat(ROADLAMPS.flatMap(([x, y, h]) => [x + place()[0], y + place()[1], h + 9, 0, 0, 3, 1])) });
// its palms and young trees for trees.js: x, y, foot, height and width, kind. Leafy ones first
export const avenue = () => {
  const A = [], B = [], h = i => { const s = Math.sin(i * 127.1 + 1.3) * 43758.5453; return s - Math.floor(s); }; let n = 0, leafy = 0; const put = (f, [x, v], k) => { const [e, q] = out[f]([x, v]); A.push(e + place()[0], q + place()[1], Z[f], k ? 7 + h(n) * 2.4 : 3.4 + h(n) * 1.4); B.push(k ? 5.6 + h(n + 9) : 3.4 + h(n + 9), k); n++; };
  for (let i = 0; i < 46; i++) { const p = [-40 - i % 6 * 17 - (i / 6 | 0) * 6 + h(i) * 3, -116 - (i / 6 | 0) * 17.4]; if (inside(PARK, ...p)) put(0, p, 0); } for (let i = 0; i < 22; i++) put(1, [-56 + (i % 6) * 24 + h(i) * 2, -176 - (i / 6 | 0) * 23], 0); leafy = n;
  for (const p of [[-36.5, -25], [-36.1, -34], [-42.5, -39], [-43, -48.5], [-35.4, -49], [51.4, -25.4], [51.8, -33.7], [43.6, -34.7], [54.4, -45.4], [45.6, -50]]) put(0, p, 1); for (let i = 0; i < 12; i++) put(0, [-70 + i * 12.4, -74.8], 1); for (let i = 0; i < 26; i++) put(1, [-138 + i * 10.6, -133], 1);
  const [x, y] = out[0]([-330, -60]); return [x + place()[0], y + place()[1], Z[1], Z[0] + 20, new Float32Array(A), new Float32Array(B), leafy, n, 640];
};

// the new terminal's roof: one sheet, a high crest across the middle, low at 80 m on either side, rising again to the ends
const S2 = t => t * t * (3 - 2 * t), lerp = (P, x) => { let i = 1; while (i < P.length - 1 && P[i][0] < x) i++; const [a, b] = [P[i - 1], P[i]]; return a[1] + (b[1] - a[1]) * S2(Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0])))); };
export const edge = (x, air) => lerp(air ? [[-153, 71], [-80, 71.5], [0, 85], [66, 72], [153, 71]] : [[-153, -71], [-75, -71.5], [0, -87], [66, -72], [153, -71]], x);
export const crest = (x, v) => { const a = Math.abs(x), k = .5 - Math.max(-1, Math.min(1, v / 72)) * .5, top = 22.5 + 6.5 * k; return lerp([[0, top], [80, 14.6 + (1 - k)], [153, 19.5]], a); };   // upper side
export const glassLine = x => lerp([[0, -56], [70, -64], [128, -55]], Math.abs(x));
export const wave = (THREE, y = 0, nx = 48, nv = 12) => sheet(THREE, row(nv + 1, j => row(nx + 1, i => { const x = -153.3 + 306.6 * i / nx, v = edge(x) + (edge(x, 1) - edge(x)) * j / nv; return [x, crest(x, v) + y, -v, x, v]; })), false);
export const rim = (THREE, t = 1.7) => { const q = [...row(49, i => { const x = -153.3 + i * 6.3875; return [x, edge(x)]; }), ...row(49, i => { const x = 153.3 - i * 6.3875; return [x, edge(x, 1)]; })]; q.push(q[0]); return sheet(THREE, [q.map(([x, v]) => [x, crest(x, v) - t, -v]), q.map(([x, v]) => [x, crest(x, v), -v])], false); };

const flat = (THREE, K, bin, P, y, c) => K.put(bin, new THREE.ShapeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(...p)))).rotateX(-Math.PI / 2), { y, c });
export const PAINT = { road: 0x77746f, apron: 0xb0a899, pave: 0xe6dcc8, lawn: 0x6d8a42, park: 0x85817b };
export function farAirport(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), b = (x0, x1, v0, v1, y0, y1, c = 0xf3f0e8, bin = 'wall') => K.put(bin, K.box(x1 - x0, y1 - y0, v1 - v0), { x: (x0 + x1) / 2, y: y0, z: -(v0 + v1) / 2, c });
  const up = (P, y0, y1, c, bin = 'wall') => K.put(bin, new THREE.ExtrudeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(...p))), { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2), { y: y0, c });
  up(MID, 0, 10.2, 0xd8cdb8); up(MID.map(([x, v]) => [x + Math.sign(x - 4) * 1.5, v < 0 ? v - 1.8 : v]), 10.2, 12.6); b(-83.7, -47, 11, 46, 0, 8.6, 0xddd3c0); b(55, 91.8, 11.3, 46, 0, 8.6, 0xddd3c0); b(-14.4, 16.6, 46, 54.3, 0, 11.4);
  b(-46, 54, -9.1, -8.9, .3, 6, 0x2c3a40, 'glass'); b(-46, 54, -9.3, -8.8, 6, 10.2, 0xeef0ea);
  flat(THREE, K, 'apron', APRON, .01, PAINT.apron); flat(THREE, K, 'apron', PARK, .01, PAINT.park); flat(THREE, K, 'pave', PLAZA, .02, PAINT.pave); for (const r of LAWNS) flat(THREE, K, 'pave', rect(...r), .06, PAINT.lawn);
  return finish(S, K);
}
function farGround(THREE, { site = null } = {}) { const K = kit(THREE), S = stage(THREE, site); K.put('wall', new THREE.ExtrudeGeometry(new THREE.Shape(OLD.map(p => new THREE.Vector2(...p))), { depth: 9.4, bevelEnabled: false }).rotateX(-Math.PI / 2), { y: 1, c: 0xf0ece2 }); S.add(K.done('wall'), S.mat({}, 'vec3(1.,.86,.62)*.06'), 'wall', 1); S.update({}); return { group: S.g, update: S.update }; }
function farNew(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), two = THREE.DoubleSide, w = (a, c) => K.put('glass', sheet(THREE, [a.map(([x, v]) => [x, 0, -v]), a.map(([x, v]) => [x, crest(x, v) - 1.5, -v])], false), { c });
  w([...row(21, i => [-128 + i * 12.8, glassLine(-128 + i * 12.8)]), [128, 57], ...row(20, i => [115.2 - i * 12.8, 57]), [-128, -55]], 0x46545e); K.put('roof', wave(THREE), { c: 0xf0eee8 }); K.put('roof', rim(THREE), { c: 0xf4f2ec });
  flat(THREE, K, 'apron', NAPRON, .01, 0xc9bfac); flat(THREE, K, 'apron', NPARK, .01, PAINT.park); flat(THREE, K, 'apron', NROAD, .02, PAINT.road); flat(THREE, K, 'pave', [[-150, -112], [140, -112], [140, 62], [-150, 62]], .03, PAINT.pave);
  S.add(K.done('roof'), S.mat({ side: two, roughness: .6 }, 'vec3(1.,.9,.75)*.12'), 'roof', 1); return finish(S, K, two);
}
function finish(S, K, side = 0) {
  if (K.bins.wall) S.add(K.done('wall'), S.mat({}, 'vec3(1.,.86,.62)*(.5*exp(-y/7.)+.14)'), 'wall', 1); if (K.bins.glass) S.add(K.done('glass'), S.mat({ roughness: .3, side }, 'vec3(4.,2.7,1.4)*.5'), 'glass', 1);
  ['apron', 'pave'].forEach((k, i) => { if (K.bins[k]) S.add(K.done(k), S.mat({ polygonOffset: true, polygonOffsetFactor: -1 - i, polygonOffsetUnits: -4 - i * 4 }, 'vec3(1.,.86,.66)*.14'), 'ground-' + k).renderOrder = -2 + i * .1; });
  S.update({}); return { group: S.g, update: S.update };
}
