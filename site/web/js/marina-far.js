// Bouregreg Marina, on the Salé bank, from far away: its quays, harbour walls, waterfront blocks and boatyard as plain volumes. The detailed version is marina.js, fetched when someone comes near.
// Frame: x runs along the promenade (north-north-east), z towards the water, y up from the quay; z = 0 is the edge of the western quay. Boats and pontoons are in boats.js.
// Outlines: OpenStreetMap (ODbL). Heights: counted floors and photographs, good to about a metre. Water and ground levels are estimates.
import { kit, stage, canvas } from './hassan.js';
import { toLocal } from './geo.js';
import { sheet } from './shapes.js';
export const TURN = 1.1055, Z = 2.35, WATER = .15 - Z, C = Math.cos(TURN), S = Math.sin(TURN), EDGE = -76.77, FLOOR = 3.3;
const [X0, Y0] = toLocal(-6.8219, 34.02946);
// from metres on the map to the frame, and back
export const uw = ([x, y]) => [(x - X0) * C + (y - Y0) * S, (x - X0) * S - (y - Y0) * C - EDGE], out = ([u, w]) => { w += EDGE; return [u * C + w * S, u * S - w * C]; }, world = p => { const [e, n] = out(p); return [e + X0, n + Y0]; };
const rel = p => p.map(([x, y]) => [x - X0, y - Y0]);
// --- edges of the water, as on the map; the water lies to the right of each line
export const WEST = [[624, 756], [760.2, 1027.3]], INNER = [[744.1, 677.3], [712.6, 693], [720.2, 708], [624, 756]], OUTER = [[556, 684], [557.5, 672], [562.3, 665.5], [573.8, 662], [645.9, 659.8], [737.1, 657.2], [740.8, 657.4], [744.2, 658.8], [746.9, 661.2], [748.7, 664.4], [749.3, 668.1], [748.7, 671.7], [746.9, 674.9], [744.1, 677.3]], EAST = [[812.2, 660.4], [812.9, 657.7], [816.5, 653.5], [821.9, 652.2], [847.4, 650.5], [881.4, 653.9], [941.4, 658.9]];
export const WALLS = [[[825.3, 993.8], [818.5, 910.7], [839.6, 909.2], [839.3, 902.7], [818.2, 904.5], [802.2, 723.7], [816, 722.4], [812.4, 663.2], [812.2, 660.4]], [[760.2, 1027.3], [763.9, 1025.5], [803, 1005.3]]], RAMP = [[803, 1005.3], [825.3, 993.8]];
// --- the blocks of flats: [0 white or 1 sandstone, outline]. Four floors; colours follow the photographs along the promenade and are a guess in the second row
export const BLOCKS = [
  [0, 161.3, -52.8, 161.6, -36.4, 151.1, -36.1, 150.9, -52.6],
  [0, 148.1, -52.5, 148.0, -38.3, 140.1, -38.3, 140.1, -39.6, 136.6, -39.6, 136.7, -52.6],
  [0, 111.3, -74.3, 111.0, -59.8, 121.6, -59.5, 121.9, -74.1],
  [0, 100.5, -56.0, 100.7, -41.0, 112.2, -41.2, 111.9, -56.3],
  [0, 88.5, -51.7, 98.9, -51.3, 98.5, -36.0, 88.0, -36.3],
  [0, 61.5, -51.9, 61.1, -38.0, 51.6, -38.3, 52.0, -52.3],
  [0, 26.0, -52.3, 26.3, -37.1, 38.9, -37.4, 38.5, -52.7],
  [0, -46.1, -36.7, -46.4, -49.2, -55.2, -48.9, -55.2, -52.8, -74.1, -52.4, -73.7, -36.1],
  [0, -1.2, -73.6, -0.9, -58.8, -14.4, -58.6, -14.5, -73.4],
  [0, 37.7, -73.3, 37.2, -60.0, 25.6, -60.4, 26.1, -73.7],
  [0, 135.9, -74.7, 136.4, -59.3, 129.6, -59.1, 129.9, -60.6, 126.0, -61.6, 125.8, -74.3],
  [0, 87.8, -75.5, 97.5, -75.4, 97.4, -60.6, 87.7, -60.7],
  [0, -58.3, -75.5, -58.7, -60.2, -48.5, -60.0, -48.2, -75.4],
  [0, -28.9, -71.2, -38.7, -71.1, -38.6, -57.4, -28.8, -57.5, -28.8, -60.8],
  [1, 177.5, -70.1, 177.7, -57.6, 167.0, -57.8, 167.4, -60.5, 164.0, -60.1, 147.3, -60.0, 147.8, -73.5, 163.2, -73.2, 163.0, -74.7, 168.9, -74.5, 169.1, -69.9],
  [1, 133.8, -52.3, 133.5, -37.5, 124.0, -37.7, 124.4, -52.5],
  [1, 102.3, -60.9, 102.8, -75.7, 110.3, -75.5, 110.2, -61.0],
  [1, 85.6, -53.7, 85.7, -39.0, 72.8, -38.9, 72.8, -53.5],
  [1, 63.8, -61.4, 63.9, -76.1, 86.5, -76.0, 86.5, -75.1, 86.4, -61.2],
  [1, 48.2, -52.8, 48.5, -37.7, 38.9, -37.4, 38.5, -52.7],
  [1, 9.5, -51.7, 9.1, -37.8, -21.2, -38.7, -20.8, -52.7],
  [1, -28.8, -60.8, -28.9, -71.2, -28.9, -75.7, -17.8, -75.7, -17.8, -60.9],
  [1, 21.8, -75.1, 22.0, -61.3, 10.5, -61.0, 10.3, -74.9],
  [1, 49.0, -61.1, 49.1, -76.2, 39.4, -76.3, 39.4, -61.0],
  [1, -76.3, -65.3, -76.2, -59.7, -78.2, -59.6, -79.1, -59.6, -86.0, -59.5, -86.2, -75.9, -76.4, -76.0, -76.4, -73.8, -76.4, -72.0, -76.3, -70.1],
  [1, -72.6, -73.8, -72.8, -59.0, -62.2, -58.9, -62.0, -73.6]];
export const HOTEL = [[-93.4, -76.7], [-92.5, -37.1], [-102.4, -39.7], [-113, -40.9], [-120.4, -40.4], [-127.3, -38.8], [-132.7, -38.2], [-139.1, -42.9], [-141.5, -49.9], [-139, -55.1], [-139.6, -76.6]];
// low restaurants behind the promenade: from, to along the quay, back, front, look
export const CAFES = [[-109.2, -92.2, -28.9, -19.1, 0], [-78.8, -60.2, -28, -16.2, 1], [-58.2, -46, -29.2, -21.4, 2], [-21.6, -9.1, -28.5, -20.2, 3], [-9.1, 9.9, -28.6, -15.8, 1], [37.4, 50.7, -27.9, -16.7, 4], [61, 78, -28.1, -15.5, 1], [101.4, 113, -28.1, -15.9, 2], [113, 124.5, -28.1, -15.9, 5], [124.5, 135.9, -28.1, -16, 3], [138.1, 150.4, -28.4, -15.6, 0]];
// where the gangways meet the quay, metres along it
export const GANGS = [[657.3, 822.4], [677.5, 863.2], [694.5, 896.8], [711.6, 930.7], [728.3, 964.4], [746, 997.5]].map(p => uw(p)[0]);
export const roof = b => FLOOR * 4 + (b[0] ? 1.3 : .8), ring = b => Array.from({ length: (b.length - 1) / 2 }, (_, i) => [b[i * 2 + 1], b[i * 2 + 2]]);
export const within = (P, x, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) r = !r; } return r; };
// --- for the other modules: the paved part, the height of its floor, the lamps
const PAVED = [[-144, -80], [-144, -38], [-123, 0], [181, 0], [186, -12], [186, -80]], TIP = [[660, 660], [737, 658], [744, 660], [748, 668], [743, 677], [713, 693], [717, 700], [690, 714], [660, 694]], YARD = [[812.4, 661], [816, 722.4], [802.2, 723.7], [825.3, 993.8], [838, 1014], [864, 1012], [866, 938], [874, 926], [850, 800], [849, 661]];
// the mole with its car park (LOT), and the swimming club east of the harbour with the height of its lawn
const MOLE = [[556.5, 707], [556.5, 684], [558, 672], [563, 665.5], [574, 662.5], [660, 660], [737, 658], [744, 660], [748, 668], [743, 677], [713, 693], [718, 706], [625, 753], world([-120, -2]), world([-131, -28]), [590, 738], [587, 717]], DRIVE = [[566, 705], [568.2, 670.7], [572.8, 666.8], [649.2, 665.8], [653.3, 668.5], [654.6, 681.1], [651.3, 689.9], [597, 716.5], [593.3, 721], [595, 727], [605, 747], [615, 757.5]];
export const LOT = [[616.9, 745.5], [676, 715.1], [663.7, 691.5], [604.7, 721.9]], CLUB = [[842, 663], [840.3, 690], [840, 787], [842, 790], [957, 752], [950, 667], [927, 662.5], [882, 658]], CLUBTOP = .92;
export const BAYS = [2.5, 13.3, 24.1];
// parked cars on the mole as [x, y, heading, height], an illustration
export function marinaCars() { const [a, b, c] = LOT, L = Math.hypot(b[0] - a[0], b[1] - a[1]), W = Math.hypot(c[0] - b[0], c[1] - b[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], s = [(c[0] - b[0]) / W, (c[1] - b[1]) / W], h = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); }, out = []; for (let i = 0; i * 2.5 + 2.5 < L; i++) BAYS.forEach((w, j) => { if (h(i, j + 3) < [.68, .5, .3][j]) out.push([a[0] + d[0] * (i * 2.5 + 1.25) + s[0] * w, a[1] + d[1] * (i * 2.5 + 1.25) + s[1] * w, Math.atan2(s[1], s[0]) + (h(i, j + 9) < .5 ? Math.PI : 0), Z + .05]); }); return out; }
export const marinaSite = () => PAVED.map(world), moleSite = () => MOLE, clubSite = () => CLUB;
export const inMarina = (x, y) => Math.abs(x - X0) < 200 && Math.abs(y - Y0) < 260 && (within(PAVED, ...uw([x, y])) || within(MOLE, x, y) || within(YARD, x, y)), inClub = (x, y) => x > 839 && x < 960 && y > 655 && y < 792 && within(CLUB, x, y);
export const marinaTop = (x, y) => inMarina(x, y) ? Z : inClub(x, y) ? Z + CLUBTOP : 0;
export const MASTS = [...Array.from({ length: 12 }, (_, i) => [-112 + i * 26, -12.6, 11.5]), ...[[664, 690], [700, 695], [730, 664], [814, 790], [821, 870], [826, 950], [850, 960], [826, 690]].map(p => [...uw(p), 9.5])];
export const marinaLamps = () => ({ outline: marinaSite(), rows: [...MASTS, ...[-66, 22, 110].flatMap(u => [[u, -33, 5], [u + 30, -81.5, 7]])].flatMap(([u, w, h]) => [...world([u, w]), Z + h, 0, 0, 3, w < -30 ? 0 : 1]) });
const LAND = [[568, 690], [570, 672], [735, 667], [738, 671], [706, 691], [713, 705], [620, 752], [757, 1033], [826, 999], [846, 1012], [770, 1048], [734, 1056], [700, 1060], [560, 776]], BASIN = [[812, 668], [816, 722], [802, 724], [818, 904], [825, 994], [762, 1026], [624, 756], [720, 708], [745, 680], [758, 668]];
// the ground is known on a grid of 32 m only, and shows 16 m west of where closeups.js works it out, so the paved areas reach over its slope down into the basin
export const MARINA = { turn: TURN, z: Z, h: 20, ball: [330, 8], reach: 620, long: 170, sink: .18, land: 16.7, face: 312, load: () => import('./marina.js').then(m => m.ready()),
  pad: [{ z: 2.15, soft: 12, poly: rel(LAND) }, { z: 2.15, soft: 9, poly: rel([[816, 668], [852, 668], [862, 800], [884, 1000], [828, 996], [804, 726], [818, 724]]) }, { z: 3, soft: 11, poly: rel([[857, 656], [968, 656], [978, 750], [856, 790]]) }, { z: -2, soft: 4, grow: 7, poly: rel(BASIN) }, { z: -2, soft: 3, poly: rel([[812, 640], [841, 640], [841, 990], [812, 990]]) }],
  clear: [[[-150, -82], [182, -82], [182, -12], [-112, -12], [-150, -34]].map(out), rel([[568, 712], [568, 658], [752, 655], [752, 700], [620, 738]]), rel([[806, 722], [830, 722], [830, 772], [806, 772]]), rel([[886, 710], [924, 710], [924, 754], [886, 754]]), rel([[838, 958], [866, 958], [866, 1008], [838, 1008]])] };

// --- lines and areas
// a line moved sideways by d, away from the water when d is negative
export const shift = (P, d, closed) => P.map((p, i) => { const n = P.length, a = P[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = P[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], s = (p, q) => { const x = q[0] - p[0], z = q[1] - p[1], l = Math.hypot(x, z); return l < .01 ? null : [-z / l, x / l]; }, u = s(a, p) || s(p, b), v = s(p, b) || u, x = u[0] + v[0], z = u[1] + v[1], k = Math.min(1.6, 2 / Math.max(.3, x * x + z * z)); return [p[0] + x * k * d, p[1] + z * k * d]; });
export const SLOPES = [WEST, INNER, OUTER, EAST].map(l => l.map(uw));
export function tools(THREE) {
  const K = kit(THREE), two = THREE.DoubleSide;
  const b = (bin, x0, x1, y0, y1, z0, z1, c) => K.put(bin, K.box(x1 - x0, y1 - y0, z1 - z0), { x: (x0 + x1) / 2, y: y0, z: (z0 + z1) / 2, c });
  const g = (bin, e0, e1, n0, n1, y0, y1, c) => { const [x, z] = uw([(e0 + e1) / 2, (n0 + n1) / 2]); K.put(bin, K.box(e1 - e0, y1 - y0, n1 - n0), { x, y: y0, z, ry: -TURN, c }); };   // a box that follows the compass: from west to east, from south to north
  const slab = (bin, P, y, deep, c, holes = []) => K.put(bin, K.plate(P.map(([u, w]) => [u, -w]), holes.map(h => h.map(([u, w]) => [u, -w])), deep).rotateX(-Math.PI / 2), { y, c });
  const band = (bin, P, d0, y0, d1, y1, c) => { const A = shift(P, d0), B = shift(P, d1); let s = 0; const k = P.map((p, i) => s += i ? Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), w = Math.hypot(d1 - d0, y1 - y0); K.put(bin, sheet(THREE, [A.map(([x, z], i) => [x, y0, z, k[i], 0]), B.map(([x, z], i) => [x, y1, z, k[i], w])], true), { c }); };
  // an upright wall from a to b; the picture on it counts in metres
  const face = (bin, a, e, y0, y1, c, u = 0) => { const l = Math.hypot(e[0] - a[0], e[1] - a[1]); K.put(bin, sheet(THREE, [[[a[0], y0, a[1], u, y0], [e[0], y0, e[1], u + l, y0]], [[a[0], y1, a[1], u, y1], [e[0], y1, e[1], u + l, y1]]], false), { c }); };
  return { K, b, g, slab, band, face, two };
}
// what both versions share: ground, quays, slopes, harbour walls, slipway
export function harbour({ K, b, slab, band }) {
  const T = TIP.map(uw), Y = YARD.map(uw), paved = [[-144, -80], [-144, -38], [-126, -11.2], [184, -11.2], [184, -80]];
  slab('plaza', paved, .04, .6, 0xd9cfbd); b('asphalt', -123, 184, -.8, 0, -11.2, -1.6, 0x6b6b6a); b('plain', -122, 183, 0, .015, -11.35, -11.2, 0xf1f0ea); b('plain', -123.5, 181, -.9, .14, -1.6, .05, 0xc9bfaa);
  slab('pale', MOLE.map(uw), 0, .7, 0xcdc5b6); slab('asphalt', LOT.map(uw), .05, .2, 0x77777a); band('asphalt', DRIVE.map(uw), -2.8, .045, 2.8, .045, 0x77777a); slab('concrete', T, .02, .7, 0xc8c1b2); slab('pale', [[813, 662], [814, 656], [822, 653], [847.4, 651.5], [881.4, 654.9], [941, 660], [951, 668], [927, 663], [882, 658.5], [842, 663.5]].map(uw), .03, 2.6, 0xc9c0b0); slab('concrete', Y, .04, .7, 0xbdb8ac);
  for (const [i, P] of SLOPES.entries()) { band('bank', P, .05, .1, 5.2, WATER - .5, 0x9a8f80); if (i) { band('plain', P, -3.2, .13, .06, .13, 0xc9bfaa); if (i === 1) band('concrete', P, -14, .05, -3.2, .05, 0xbdb8ac); band('plain', P, .06, .13, .06, -.5, 0xb9ae99); band('plain', P, -3.2, .13, -3.2, -.6, 0xb9ae99); } }
  for (const P of WALLS) { const L = P.map(uw); band('wallc', L, 0, .3, 0, WATER - 2, 0xb4ab9b); band('plain', L, -1.1, .3, 0, .3, 0xcfc6b4); band('plain', L, -1.1, -.2, -1.1, .3, 0xb9ae99); } band('concrete', WALLS[1].map(uw), -13, .05, -1, .05, 0xc2bbad); band('concrete', RAMP.map(uw), -5, .05, 15, WATER - .7, 0xaaa396); band('concrete', RAMP.map(uw), -13, .05, -4.8, .05, 0xbdb8ac);
}
export const SOFT = 'vec3(1.,.86,.62)*(.09+.30*exp(-max(y,0.)/6.))', DIM = 'vec3(1.,.9,.72)*.06';
export const surfaces = (THREE, S) => { const add = (K, k, o, f, cast) => K.bins[k] && S.add(K.done(k), S.mat(o, f), k, cast); return add; };
export function farMarina(THREE, { site = null } = {}) {
  const t = tools(THREE), { K, b, g, slab, face, two } = t, S_ = stage(THREE, site), add = surfaces(THREE, S_); harbour(t);
  for (const B of BLOCKS) { const P = ring(B), H = roof(B); P.forEach((p, i) => face(B[0] ? 'stone' : 'white', p, P[(i + 1) % P.length], -.6, H, 0xffffff, i * 5)); slab('plain', P, H - .5, .2, B[0] ? 0xd9c8a8 : 0xe9e6de); }
  for (let f = 0; f < 6; f++) { const P = f < 5 ? HOTEL : shift(HOTEL, 3.6, true); slab('plain', P, 4.2 + f * FLOOR, .5, 0xf4f2ec); if (f < 5) { const q = shift(HOTEL, 1.5, true), y = f ? 4.2 + (f - 1) * FLOOR : 0; q.forEach((p, i) => face('white', p, q[(i + 1) % q.length], y, 4.2 + f * FLOOR, 0xd8cfbf, i * 3)); } else P.forEach((p, i) => face('plain', p, P[(i + 1) % P.length], 17.4, 20.7, 0xefece4)); }
  for (const [x0, x1, z0, z1, k] of CAFES) { b('dark', x0, x1, 0, 3.3, z0, z1, k === 1 ? 0x54463b : 0x8b8378); b('plain', x0 - .4, x1 + .4, 3.3, 3.7, z0, z1 + 1.2, [0xe9e4d8, 0x5a4a3e, 0xd99a9c, 0xefece4, 0x6b5138, 0xe4dccb][k]); }
  g('dark', 665.8, 684, 666, 690, 0, 3.6, 0x4a3a31); g('dark', 692.5, 717.6, 665.5, 682, 0, 3.6, 0x4a3a31); g('plain', 573, 582, 675.4, 688, 0, 3.4, 0xeeeae2); g('plain', 573.3, 582, 692, 706.5, 0, 3.6, 0xd9c7a6); for (const e of [595.6, 606.2, 616.7]) g('plain', e, e + 7.2, 674.2, 681.6, 0, 3, 0xf1efe9);
  g('dark', 811, 821.5, 737, 765.5, 0, 4.4, 0x6b4438); g('plain', 811.5, 825.6, 725.8, 734.6, 0, 3.2, 0x8d8a84); g('plain', 845.5, 860.5, 966.5, 1001.5, 0, 6.4, 0xc4c8ca); g('plain', 845.3, 860.7, 966.3, 1001.7, 6.4, 8, 0x2746b0);
  for (const [p, c] of [[[737.7, 668.2], 0xc2262a], [[824, 660], 0x1f8f5f]]) { const [x, z] = uw(p); K.put('plain', K.lathe([[1.1, 0], [.62, 2.9], [0, 2.9]], 10), { x, z, c: 0xf4f2ec }); K.put('plain', K.lathe([[.6, 2.9], [.6, 4.3], [0, 4.5]], 10), { x, z, c }); }
  const win = (base, seed) => canvas(THREE, 512, 512, (q, w, h) => { q.fillStyle = base; q.fillRect(0, 0, w, h); for (let f = 0; f < 4; f++) for (let i = 0; i < 4; i++) { const r = Math.abs(Math.sin(i * 12.9 + f * 78.2 + seed) * 437.5) % 1, W = r < .3 ? 78 : r < .7 ? 42 : 30; q.fillStyle = r < .3 ? '#6f6a62' : '#4f5a62'; q.fillRect(i * 128 + 20 + r * 20, h - (f + 1) * 128 + 30, W, 74); } }, [14, FLOOR * 4]);
  add(K, 'white', { map: win('#f4f2ec', 1), side: two }, SOFT, 1); add(K, 'stone', { map: win('#d8bd8d', 5), side: two }, SOFT, 1); add(K, 'plain', { side: two }, SOFT, 1); add(K, 'dark', {}, SOFT, 1);
  add(K, 'plaza', {}, DIM); add(K, 'concrete', { side: two }, DIM); add(K, 'asphalt', { side: two }, DIM); add(K, 'pale', {}, DIM); add(K, 'bank', { side: two }, DIM); add(K, 'wallc', { side: two }, DIM);
  S_.g.position.z = EDGE; return { group: S_.g, update: S_.update };
}
