// What lies around the harbour in the detailed Bouregreg Marina: the car park and lawns on the mole, the gravel behind the boatyard, the trees between the tracks, and the walled swimming club with its skate park to the east.
// Outlines of pools, skate park, wall, gardens, roads and car park: OpenStreetMap. Assumed: the colours, the ramps of the skate park, loungers and planting, and which bays are taken. Nobody's car is shown, the cars are decoration.
import { sheet } from './shapes.js';
import { uw, world, within, TURN, Z, CLUB, CLUBTOP, LOT, BAYS } from './marina-far.js';

const PI = Math.PI, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const YARDBACK = [[843, 793], [887, 928], [895, 948], [913, 1006], [846, 1016], [840, 1000]], PLOT = [[980.4, 825.3], [1054, 1043], [1052.8, 1048.2], [1048, 1050.7], [970.5, 1057.8], [939.4, 966.8], [937.1, 948.6], [940.9, 928.6], [973.7, 824.9]], GROVE = [[848, 799], [946, 767], [904, 921], [890, 926]];
const POOLS = [[[863, 758.3], [887.1, 750.1], [868.9, 701.8], [845.2, 709.8]], [[903.3, 744.4], [915.7, 739.8], [907, 716], [894.6, 720.4]], Array.from({ length: 16 }, (_, i) => [925 + Math.cos(i / 8 * PI) * 4.4, 728.5 + Math.sin(i / 8 * PI) * 5.8])];
const SKATE = [[892.6, 682.5], [889.4, 687], [892.4, 691.3], [893.2, 702.2], [900.8, 705], [912.4, 703.4], [933.3, 696.7], [947.4, 692.3], [949, 687.4], [943.7, 684], [943.7, 676.4], [937.8, 671.2], [927.7, 666.8], [911.5, 665.5], [899.2, 663.5], [885.3, 663.5], [882.5, 669.8], [885.8, 674.1], [897.3, 679.3], [904.2, 678.5]];
const WALL = [[957.8, 752.4], [841.6, 790.8], [839.9, 787.4], [839.7, 740.2], [840.9, 690.2], [841.5, 664]];
const grow = (P, d) => { const c = P.reduce((r, p) => [r[0] + p[0] / P.length, r[1] + p[1] / P.length], [0, 0]); return P.map(([x, y]) => { const l = Math.hypot(x - c[0], y - c[1]); return [x + (x - c[0]) / l * d, y + (y - c[1]) / l * d]; }); };
// an outline cut to one square of the grid
const cut = (P, x0, y0, s) => { for (const [k, v, w] of [[0, x0, 1], [0, x0 + s, -1], [1, y0, 1], [1, y0 + s, -1]]) { const out = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = (p[k] - v) * w, b = (q[k] - v) * w; if (a >= 0) out.push(p); if (a * b < 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); P = out; if (P.length < 3) return []; } return P; };

export function surround(THREE, { K, S, t, up, bush }) {
  const { slab, band } = t, at = (e, n) => uw([e, n]), top = CLUBTOP;
  // ground that follows the land: cut into squares of 8 m, each corner at its own height
  const lay = (bin, P, lift, c) => { const X = P.map(p => p[0]), Y = P.map(p => p[1]), g = [], u = [], n = []; for (let x = Math.floor(Math.min(...X) / 8) * 8; x < Math.max(...X); x += 8) for (let y = Math.floor(Math.min(...Y) / 8) * 8; y < Math.max(...Y); y += 8) { const q = cut(P, x, y, 8); if (q.length < 3) continue; for (const f of THREE.ShapeUtils.triangulateShape(q.map(p => new THREE.Vector2(...p)), [])) { const [a, b, d] = f.map(i => q[i]), turn = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]); for (const [e, m] of turn > 0 ? [a, b, d] : [a, d, b]) { const [x1, z1] = at(e, m); g.push(x1, up(e, m) + lift, z1); u.push(e, m); n.push(0, 1, 0); } } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(g, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); K.put(bin, G, { c }); };
  lay('gravel', YARDBACK, .05, 0xcfc3ae); lay('gravel', PLOT, .05, 0xd8ccb4); lay('lawn', GROVE, .05, 0xfff0c8);

  // --- the bays on the mole; the cars in them come with the streets (bays in marina-far.js)
  const [A, B, C] = LOT.map(p => at(...p)), L = Math.hypot(B[0] - A[0], B[1] - A[1]), W = Math.hypot(C[0] - B[0], C[1] - B[1]), d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], s = [(C[0] - B[0]) / W, (C[1] - B[1]) / W], spot = (i, w) => [A[0] + d[0] * i + s[0] * w, A[1] + d[1] * i + s[1] * w];
  const ry = -Math.atan2(s[1], s[0]); for (let i = 0; i * 2.5 <= L; i++) for (const w of BAYS) { const p = spot(i * 2.5, w); K.put('plain', K.box(4.7, .012, .1), { x: p[0], y: .06, z: p[1], ry, c: 0xe9e8e2 }); }

  // --- the swimming club: lawn, terraces, pools, loungers under parasols, wall
  const P = l => l.map(p => at(...p)), deck = [[842, 696], [889, 680], [918, 712], [936, 712], [942, 742], [868, 767], [843, 767]];
  slab('green', P(CLUB), top, .6, 0xffffff, POOLS.map(P)); band('wallc', P([...CLUB, CLUB[0]]), .02, top, .02, top - 3.5, 0xc9bfad); slab('pale', P(deck), top + .1, .2, 0xf1ebdf, POOLS.map(P));
  POOLS.forEach((q, i) => { slab('pool', P(q), top - .12, .1, 0xffffff); const rim = grow(q, .45); slab('plain', P(rim), top + .16, .3, 0xfbf9f4, [P(q)]); });
  const shade = [], bed = [], row = (a, b, n, k) => { for (let i = 0; i < n; i++) { const f = (i + .5) / n, e = a[0] + (b[0] - a[0]) * f, m = a[1] + (b[1] - a[1]) * f, [x, z] = at(e, m), r = -Math.atan2(b[1] - a[1], b[0] - a[0]) * -1 - TURN; bed.push([x, top + .1, z, 1, 1, r]); if (i % 2 === k) { const [u, w] = at(e + 1.2, m); shade.push([u, top + .1, w, 1, 1, i]); } } };
  row([890, 748], [872.5, 700.5], 16, 0); row([842.7, 714], [860, 760.5], 16, 1); row([918, 738], [910.5, 716], 7, 0); row([866, 762], [889, 754], 8, 0);
  K.put('bed', K.box(.66, .1, 1.9), { y: .32, c: 0xfaf8f2 }); K.put('bed', K.box(.62, .62, .1).rotateX(-.5), { y: .34, z: -.85, c: 0xfaf8f2 }); for (const x of [-.26, .26]) for (const z of [-.7, .7]) K.put('bed', K.box(.06, .32, .06), { x, z, c: 0xb9bec1 }); S.many(K.done('bed'), S.mat({}, 'vec3(.05)'), 'beds', bed, 1);
  K.put('shade', K.lathe([[.04, 0], [.04, 2.5]], 5), { c: 0xd8d4ca }); K.put('shade', new THREE.ConeGeometry(1.6, .55, 8, 1, true).toNonIndexed(), { y: 2.45, c: 0xe9dfc8 }); S.many(K.done('shade'), S.mat({ side: THREE.DoubleSide }, 'vec3(.05)'), 'shades', shade, 1);
  // --- the skate park: smooth concrete with quarter pipes, a box and a bank
  slab('smooth', P(SKATE), top + .08, .3, 0xffffff); const pipe = (e, n, turn, w, h) => { const [x, z] = at(e, n), R = 9, r = []; for (let i = 0; i < R; i++) { const a = i / (R - 1) * PI / 2; r.push([[Math.sin(a) * h * 1.2 - h * 1.2, h * (1 - Math.cos(a)), -w / 2], [Math.sin(a) * h * 1.2 - h * 1.2, h * (1 - Math.cos(a)), w / 2]]); } const o = { x, y: top + .08, z, ry: turn - TURN, c: 0xdad7d0 }; K.put('ramp', sheet(THREE, r, true), o); K.put('ramp', K.box(1.3, h, w).translate(.65, 0, 0), o); K.put('metal', K.box(.07, .07, w).translate(0, h - .035, 0), { ...o, c: 0xb9bec1 }); };
  pipe(942, 689, .3, 9, 1.7); pipe(890.5, 667.5, PI + .1, 6, 1.5); { const [x, z] = at(922, 682); K.put('ramp', K.box(5, .5, 2), { x, y: top + .08, z, ry: .3 - TURN, c: 0xcfccc4 }); K.put('metal', K.box(6, .06, .06), { x, y: top + 1, z: z + 4, ry: .3 - TURN, c: 0xb9bec1 }); for (const k of [-2.6, 2.6]) K.put('metal', K.box(.06, .92, .06).translate(k, 0, 0), { x, y: top + .08, z: z + 4, ry: .3 - TURN, c: 0xb9bec1 }); }
  // the wall towards the road and the quay, with a coping
  const w = P(WALL); band('plain', w, .12, top - 2.5, .12, top + 2, 0xf3efe6); band('plain', w, -.12, top + 2, -.12, top - 2.5, 0xf3efe6); band('plain', w, .2, top + 2, -.2, top + 2, 0xe4ddcf);
  for (let i = 0; i < 26; i++) { const f = i / 25, e = 845 + 108 * f, n = 787.5 - 35.6 * f, [x, z] = at(e, n); bush.push([x, top + .7, z, 1.1, .95, i, [.06 + hash(i, 1) * .03, .14 + hash(i, 2) * .05, .035]]); }
  // palms of the club, a few in the boatyard's hedge line and along the car park
  return [[846, 772], [866, 775], [890, 763], [914, 755], [940, 748], [892, 734], [891, 712], [846, 700], [862, 690], [879, 683], [934, 706], [918, 714]].map(([e, n], i) => [...at(e, n).flatMap((v, j) => j ? [top, v] : [v]), .62 + hash(i, 4) * .2]);
}
