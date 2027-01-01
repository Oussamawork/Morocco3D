// Moulay El Hassan Stadium (Hay Nahda) and Al Medina Stadium (Agdal), opened in 2025, from far away: white shells with their band of dark lozenges and an open roof. The detailed ones are in stades.js, fetched when someone comes near.
// Frame: x along the pitch towards the north, z towards the east touchline, y up from the grass. Outlines and openings: OpenStreetMap (ODbL). Heights are read from photographs, good to about two metres.
import { stage } from './hassan.js';
import { ring, evenAngles, Mesher } from './stadium.js';
import { toLocal } from './geo.js';
const load = n => () => import('./stades.js').then(m => m[n]), PI = Math.PI;
// a, b: half length and width of the shell, n: squareness, off: how far its middle lies from the pitch's; A, B, N: the opening; low: lower edge, mid, top; bays: lozenges
export const HASSAN = { a: 85, b: 64, n: 4.6, off: 0, A: 61, B: 40, N: 9, low: 4, mid: 13.5, top: 27, lid: 24.6, foot: 8, bays: 42, arch: 6.5 };
export const MEDINA = { a: 76.6, b: 77, n: 3.3, off: -6.8, A: 57, B: 40, N: 11, low: 4, mid: 11.5, top: 22, lid: 20, foot: 6, bays: 40, arch: 3 };
// lower edge: lifted in a wide arch over the entrances on the long sides
export const edge = (D, p) => D.low + D.arch * Math.exp(-((Math.cos(p) * 1.9) ** 2) * 1.6) * (Math.sin(p) < 0 ? 1 : .6);
// a point of the shell: t 0 lower edge, 1 widest line, 2 top edge, 3 edge of the opening
export function skin(D, p, t) { const k = (x, y, q) => x + (y - x) * q, at = (i, y) => { const v = ring(p, D.a - i, D.b - i, D.n, y); v[2] += D.off; return v; }, lo = edge(D, p); if (t <= 1) return at(D.foot * (1 - t) ** 1.25, k(lo, D.mid + (lo - D.low) * .3, t)); if (t <= 2) return at((t - 1) ** 1.8 * 7, k(D.mid + (lo - D.low) * .3, D.top, t - 1)); const q = t - 2, a = at(7 + 2 * q, D.top), b = ring(p, D.A, D.B, D.N, D.lid); return a.map((v, i) => i === 1 ? k(D.top, D.lid, q) + .9 * Math.sin(PI * Math.min(1, q * 1.6)) * (1 - q) : k(v, b[i], q)); }
const spot = (at, turn, z, D, more) => ({ at, turn, z, h: D.top, ball: [115, 12], reach: 640, long: 60, sink: 0, ...more });
const oval = (D, turn, g) => Array.from({ length: 28 }, (_, i) => { const v = ring(i / 28 * PI * 2, D.a + g, D.b + g, D.n, 0), x = v[0], z = v[2] + D.off; return [x * Math.cos(turn) + z * Math.sin(turn), x * Math.sin(turn) - z * Math.cos(turn)]; });
// the paved grounds round each stadium up to the pavements outside, in metres east and north, and the sports hall beside Al Medina
export const GROUNDS = { moulayhassan: [[-119, 71], [20, 89.5], [97, 100], [124, -54], [80, -71], [50, -79], [0, -93], [-40, -104.5], [-84, -117], [-96, -110], [-99.5, -95], [-103.5, -74], [-111.5, -18], [-115.5, 10]], almedina: [[-96, 57], [-74, 74], [-48, 82.5], [-30, 83.5], [-12, 85], [14, 91], [33, 103], [36, 79], [45, 71], [72, 65], [107, 54], [99, 25], [95, 5], [89, -15], [68, -104], [0, -88], [-60, -75], [-92, -67], [-95, -40], [-95, -10], [-98, 8], [-92, 32], [-84, 42]] };
export const HALL = [[-143, 17], [-154, 11], [-154.8, 2], [-152.3, -13], [-144.5, -30], [-134.7, -41.2], [-123, -48.6], [-115.9, -48.1], [-110.2, -42.5], [-100.3, -37.5], [-97.6, -21.6], [-101.8, -3.4], [-110.8, 9.7], [-122.5, 19.1], [-134, 23], [-140, 21]];
// metres east and north to the model's frame
export const turned = (t, [e, n]) => [e * Math.cos(t) + n * Math.sin(t), e * Math.sin(t) - n * Math.cos(t)];
const SPOTS = [['moulayhassan', [-6.823835, 33.975845], 1.7264, 88.2, HASSAN, { land: 16.9, face: 42, load: load('buildMoulayHassan') }], ['almedina', [-6.84501, 34.005263], 1.3179, 36.2, MEDINA, { land: 16.9, face: 350, load: load('buildAlMedina') }]];
export const STADES = Object.fromEntries(SPOTS.map(([id, at, turn, z, D, m]) => [id, spot(at, turn, z, D, { ...m, build: (THREE, o) => far(THREE, D, { ...o, id, turn }), pad: [{ z: z - .25, soft: 16, grow: id === 'moulayhassan' ? 32 : 24, poly: GROUNDS[id] }], clear: [oval(D, turn, 3), ...(id === 'almedina' ? [HALL.map(p => [p[0] * 1.03 + 4, p[1] * 1.06])] : []), ...(id === 'moulayhassan' ? [[[36, 94], [-53, 83], [-77, 66], [-76, 48], [-58, -76], [-46, -88], [-26, -92], [52, -80], [74, -62], [75, -46], [55, 80]], [[-95, 72], [-58, 72], [-40, -78], [-80, -90]]] : [])] })]));
export const inStade = (x, y) => SPOTS.some(s => { s.o ||= toLocal(...s[1]); s.p ||= GROUNDS[s[0]]; const e = x - s.o[0], n = y - s.o[1], P = s.p; if (Math.hypot(e, n) > 150) return false; let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > n) !== (P[j][1] > n) && e < (P[j][0] - P[i][0]) * (n - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; });
// lozenges with a fold down the middle, white triangles between them
export function shell(D, w, m) {
  const ang = evenAngles(D.bays, D.a, D.b, D.n), W = [.93, .925, .91], G = [.57, .5, .41]; for (let i = 0; i < D.bays; i++) {
    const a = ang[i], b = ang[i + 1], c = (a + b) / 2, d = (b + (ang[i + 2] ?? ang[1] + PI * 2)) / 2, s = (p, t) => skin(D, p, t), L = s(a, 1), R = s(b, 1), T = s(c, 1.88), B = s(c, .12), T2 = s(d, 1.88), B2 = s(d, .12);
    m.tri(L, T, B, G); m.tri(T, R, B, G.map(v => v * 1.08)); w.tri(T, T2, R, W); w.tri(B, R, B2, W); w.quad(T, s(c, 2), s(d, 2), T2, W); w.quad(s(c, 0), B, B2, s(d, 0), W);
    for (const [q, r] of [[2, 2.3], [2.3, 2.65], [2.65, 3]]) w.quad(s(c, q), s(c, r), s(d, r), s(d, q), W);
  }
}
function far(THREE, D, { site = null, id, turn } = {}) {
  const S = stage(THREE, site), w = new Mesher(), m = new Mesher(), o = new Mesher(), n = 40; shell(D, w, m);
  for (let i = 0; i < n; i++) { const p = i / n * PI * 2, q = (i + 1) / n * PI * 2, f = (k, y, d = D.off) => [p, q].map(u => { const v = ring(u, k ? D.a - k : 56, k ? D.b - k : 38, k ? D.n : 8, y); v[2] += k ? d : 0; return v; }), Q = (a, b, c) => o.quad(a[0], b[0], b[1], a[1], c); Q(f(13, -2), f(13, 12), [.28, .28, .27]); Q(f(0, 1), f(11, D.top - 5), [.4, .06, .06]); }
  o.quad([-57, .5, -39], [-57, .5, 39], [57, .5, 39], [57, .5, -39], [.1, .27, .07]);   // the grass: the ground below has a hole there
  const P = GROUNDS[id].map(p => turned(turn, p)), two = { side: THREE.DoubleSide }, lot = new THREE.Shape(P.map(p => new THREE.Vector2(p[0], -p[1]))), flat = (lot.holes.push(new THREE.Path([[-56, -38], [56, -38], [56, 38], [-56, 38]].map(p => new THREE.Vector2(...p)))), new THREE.ShapeGeometry(lot)).rotateX(-Math.PI / 2).translate(0, .04, 0); S.add(flat, S.mat({ vertexColors: false, color: 0xc4bfb5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }, 'vec3(1.,.9,.75)*.2'), 'ground');
  if (id === 'almedina') { const h = HALL.map(p => turned(turn, p)); h.forEach((a, i) => { const b = h[(i + 1) % h.length]; o.quad([a[0], -5, a[1]], [a[0], 6, a[1]], [b[0], 6, b[1]], [b[0], -5, b[1]], [.62, .6, .55]); o.tri([a[0], 6, a[1]], [b[0], 6, b[1]], turned(turn, [-126, -14]).toSpliced(1, 0, 8.4), [.5, .51, .52]); }); } S.add(w.geo(THREE), S.mat(two, 'vec3(1.,.95,.86)*.45'), 'shell', 1); S.add(m.geo(THREE), S.mat(two, 'vec3(1.,.9,.72)*.4'), 'mesh', 1); S.add(o.geo(THREE), S.mat(two, 'vec3(1.,.9,.7)*.5'), 'bowl');
  S.update({}); return { group: S.g, update: S.update };
}
