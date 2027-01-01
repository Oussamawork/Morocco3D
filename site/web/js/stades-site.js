// The grounds round Moulay El Hassan and Al Medina stadiums: paving, lawns, hedges, trees, benches, lamps, and the Ibn Yassine sports hall. Fetched with stades.js.
// Seen on a photo of Moulay El Hassan from the south-west: the lawn strip with young trees, the pale ribbed fence behind it, the stone name wall, lamp posts with two lanterns, tall posts with floodlights.
// From OpenStreetMap: the line of the fence, the gaps in it, the outline of the hall and of the low front on the west side. Assumed: everything at Al Medina, the beds on the east side, the benches, the look of the hall.
import { canvas } from './hassan.js';
import { ring, Mesher } from './stadium.js';
import { GROUNDS, HALL, turned } from './stades-far.js';
const PI = Math.PI, hash = i => { const s = Math.sin(i * 127.1 + 4.7) * 43758.5453; return s - Math.floor(s); };
const inside = (P, x, z) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; };
// metres east and north of the middle of the pitch
const SITE = {
  moulayhassan: {
    sign: [-66, -106.5, [-.35, -.94]],
    lawns: [[[-118.3, 56], [-115, 10], [-113.8, 1], [-106.4, 1], [-112.2, 56]], [[-112.4, -10], [-103, -74], [-100.4, -79], [-97.2, -79], [-105, -10]], [[-94.6, -108.5], [-84.5, -115], [-76, -112.6], [-78, -105], [-86, -101.5], [-95, -100]], [[-55, -106.8], [-40, -102.8], [0, -91.5], [34, -82], [33, -80.6], [-1, -89], [-41, -99.5], [-56, -102.6]], [[86, 82], [96.5, 83.5], [101.5, 56], [91, 54]], [[93, 46], [103.4, 48], [111, 6], [100, 4]], [[101.5, -4], [112.8, -2], [119.5, -38], [108, -40]]],
    fences: [[[-113.4, 69], [-112.7, 65]], [[-111.9, 58.5], [-105.1, -2]], [[-104.2, -8.5], [-96.4, -80]], [[-95.3, -87.5], [-95, -89.5], [-83.5, -88]], [[-76, -93.5], [-54, -99.6], [-40, -97.6], [-8, -91]]],
    front: [[-71, 61.4], [-75, 65.2], [-82.4, 65.7], [-89.7, 61.9], [-92.3, 56.4], [-93.4, 48.9], [-76.1, -71.7], [-73.3, -79.4], [-69, -83.6], [-62.3, -84.8], [-56, -83.1], [-51.2, -78], [-55.5, -69.2], [-64.2, -7.9], [-73.3, 53]],
    masts: [[-97, -97], [-116, 64], [90, 92], [112, -56]],
  },
  almedina: {
    sign: [-72, -71.4, [-.3, -.95]],
    lawns: [[[-94, -65], [-80, -68.5], [-82, -63], [-92, -57]], [[10, -88.5], [66, -101.5], [70, -90], [60, -82.5], [36, -83.6], [12, -87]], [[16, 90], [31.5, 100], [34.4, 78.8], [26, 82]], [[60, 66.5], [72, 63.4], [104, 53], [99, 38], [86, 47], [74, 58]], [[-92, 52], [-86, 57], [-82, 50], [-86, 45]]],
    fences: [], front: null, masts: [[62, -92], [92, 44], [-88, -58]],
  },
};
export function grounds(THREE, { id, turn, K, S, st, near, lite }) {
  const D = SITE[id], to = p => turned(turn, p), P = GROUNDS[id].map(to), M = new Mesher(), V = l => l.map(p => new THREE.Vector2(p[0], -p[1])), front = D.front?.map(to), lawns = D.lawns.map(l => l.map(to)), up = ([x, z], y) => [x, y, z];
  const flat = (bin, l, y, holes = []) => { const s = new THREE.Shape(V(l)); s.holes = holes.map(h => new THREE.Path(V(h))); K.put(bin, new THREE.ShapeGeometry(s).rotateX(-PI / 2), { y }); };
  const wall = (l, y0, y1, c, shut = true) => l.forEach((a, i) => { if (!shut && i + 1 === l.length) return; const b = l[(i + 1) % l.length]; M.quad(up(a, y0), up(a, y1), up(b, y1), up(b, y0), c); });
  const along = (l, step, f, shut = true) => { let k = 0, left = step / 2; l.forEach((a, i) => { if (!shut && i + 1 === l.length) return; const b = l[(i + 1) % l.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; left < L; left += step) f(a[0] + (b[0] - a[0]) * left / L, a[1] + (b[1] - a[1]) * left / L, Math.atan2(b[1] - a[1], b[0] - a[0]), k++); left -= L; }); };
  const oval = Array.from({ length: 60 }, (_, i) => { const v = ring(i / 60 * PI * 2, 55, 37, 9, 0); return [v[0], v[2]]; });
  flat('pave', P, .06, [oval]); wall(P, -4, .06, [.5, .48, .44]);
  // lawns with a stone kerb, a clipped hedge on the side of the stadium
  for (const l of lawns) { flat('lawn', l, .17); along(l, 1.02, (x, z, a) => K.put('stone', K.box(1, .24, .22), { x, y: 0, z, ry: -a, c: 0xd2ccbe })); }
  // the low front before the west stand: three steps up to a paved platform
  if (front) { const c = [front.reduce((a, p) => a + p[0], 0) / front.length, front.reduce((a, p) => a + p[1], 0) / front.length]; for (const k of [0, 1, 2]) { const l = front.map(p => { const x = p[0] - c[0], z = p[1] - c[1], L = Math.hypot(x, z); return [c[0] + x * (1 - k * .5 / L), c[1] + z * (1 - k * .5 / L)]; }); wall(l, 0, .17 * (k + 1), [.74, .71, .65]); flat('pave', l, .17 * (k + 1)); } }
  for (const f of D.fences) { const l = f.map(to); l.forEach((a, i) => { const b = l[i + 1]; if (!b) return; const L = Math.hypot(b[0] - a[0], b[1] - a[1]), g = new THREE.PlaneGeometry(L, 2.3).translate(0, 1.25, 0), u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setX(k, u.getX(k) * L); K.put('fence', g, { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, ry: -Math.atan2(b[1] - a[1], b[0] - a[0]) }); }); along(l, 3, (x, z) => K.put('stone', K.box(.12, 2.5, .12), { x, z, c: 0xc9c7c0 }), false); }
  // --- lamp posts with two curled arms and lanterns, along the edge
  const post = (x, z, t) => { K.put('pole', K.lathe([[0, 0], [.26, 0], [.24, .5], [.13, .75], [.1, 1.4], [.13, 1.5], [.07, 1.6], [.055, 5.6], [.1, 5.7], [0, 6.1]], lite ? 5 : 8), { x, z }); for (const s of [-1, 1]) { const q = k => [x + Math.cos(t) * s * k[0], k[1], z - Math.sin(t) * s * k[0]]; [[[0, 4.9], [.5, 5.05]], [[.5, 5.05], [.95, 5.45]], [[.95, 5.45], [1.15, 5.3]], [[1.15, 5.3], [1.1, 5.1]]].forEach(([a, b]) => st.bar(q(a), q(b), .07, [.05, .06, .055])); const e = q([1.1, 4.45]); K.put('lamp', K.lathe([[0, 0], [.1, 0], [.2, .45], [0, .5]], 6), { x: e[0], y: e[1], z: e[2] }); K.put('pole', K.lathe([[0, .46], [.25, .46], [.08, .68], [0, .8]], 6), { x: e[0], y: e[1], z: e[2] }); } };
  const mid = [P.reduce((a, p) => a + p[0], 0) / P.length, P.reduce((a, p) => a + p[1], 0) / P.length], edge = P.map(p => { const x = p[0] - mid[0], z = p[1] - mid[1], L = Math.hypot(x, z); return [mid[0] + x * (1 - 1.4 / L), mid[1] + z * (1 - 1.4 / L)]; });
  along(edge, lite ? 44 : 30, (x, z, a) => post(x, z, -a + PI / 2));
  for (const m of D.masts) { const [x, z] = to(m), t = Math.atan2(-z, -x); K.put('pole', K.lathe([[0, 0], [.3, 0], [.28, .4], [.17, .5], [.1, 12], [0, 12]], 8), { x, z }); for (let j = 0; j < 4; j++) for (const s of [-1, 1]) { const X = x + Math.sin(t) * s * .55, Z = z - Math.cos(t) * s * .55, y = 10 + j * .62; st.bar([x, y + .2, z], [X, y + .2, Z], .07, [.2, .2, .2]); K.put('pole', K.lathe([[0, 0], [.25, 0], [.25, .3], [0, .34]], 8).rotateZ(-PI / 2 - .35), { x: X, y: y + .2, z: Z, ry: -t + PI }); K.put('lamp', K.box(.06, .34, .34), { x: X + Math.cos(t) * .1, y: y + .03, z: Z + Math.sin(t) * .1, ry: -t }); } }
  // --- trees on the lawns, hedges, benches
  const crowns = []; lawns.forEach((l, n) => { const c = [l.reduce((a, p) => a + p[0], 0) / l.length, l.reduce((a, p) => a + p[1], 0) / l.length]; along(l.map(p => [p[0] + (c[0] - p[0]) * .1, p[1] + (c[1] - p[1]) * .32]), lite ? 15 : 9, (x, z, a, i) => { const h = 2.3 + hash(i + n * 31) * 1.1, s = .8 + hash(i * 3 + n) * .5; if (Math.hypot(x - to(D.sign)[0], z - to(D.sign)[1]) < 11) return; K.put('bark', K.lathe([[0, 0], [.13, 0], [.08, h + .6], [0, h + .6]], 5), { x, z, c: 0x6b5843 }); for (let k = 0; k < (near ? 5 : 2); k++) { const u = k * 2.4 + i, r = k ? .75 * s : 0; crowns.push([x + Math.cos(u) * r, h + .9 * s + (k ? hash(k + i) * .8 - .1 : .5), z + Math.sin(u) * r, (k ? .85 : 1.15) * s, (k ? .8 : 1.05) * s, u, [[.07, .15, .035], [.1, .19, .045], [.13, .2, .06]][(i + k) % 3]]); } });
    if (!lite) for (let i = 0; i < 26; i++) { const a = l[i % l.length], t = hash(i * 7 + n * 13) * .8 + .1, b = l[(i + 2) % l.length], x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; if (inside(l, x, z)) crowns.push([x, .42, z, .5 + hash(i) * .25, .42, i, [[.09, .2, .05], [.16, .2, .07], [.25, .07, .1]][i % 3]]); } });
  S.many(new THREE.IcosahedronGeometry(1, 1), S.mat({ vertexColors: false }, 'vec3(1.,.9,.6)*.14'), 'lawn trees', crowns, 1);
  lawns.forEach((l, n) => along(l, 17, (x, z, a) => { const X = x + Math.sin(a) * 1.1, Z = z - Math.cos(a) * 1.1, out = !inside(l, X, Z), q = out ? [X, Z] : [x - Math.sin(a) * 1.1, z + Math.cos(a) * 1.1]; if (!inside(P, ...q)) return; K.put('stone', K.box(1.9, .1, .5), { x: q[0], y: .46, z: q[1], ry: -a, c: 0x9a7650 }); for (const s of [-.7, .7]) K.put('stone', K.box(.14, .46, .44), { x: q[0] + Math.cos(a) * s, z: q[1] + Math.sin(a) * s, ry: -a, c: 0xbdb7aa }); }));

  // --- the sports hall: pale walls with ribs, a band of windows, a low ribbed metal roof
  if (id === 'almedina') { const h = HALL.map(to), c = to([-126, -14]), F = (p, k) => [p[0] + (c[0] - p[0]) * k, p[1] + (c[1] - p[1]) * k]; wall(h, -5, 3.2, [.72, .69, .63]); wall(h.map(p => F(p, .012)), 3.2, 4.9, [.09, .13, .15]); wall(h, 4.9, 6.2, [.8, .78, .73]); for (const p of [[0, 3.2], [0, 4.9]]) h.forEach((a, i) => { const b = h[(i + 1) % h.length], A = F(a, .012), B = F(b, .012); M.quad(up(a, p[1]), up(b, p[1]), up(B, p[1]), up(A, p[1]), [.72, .7, .65]); });
    along(h, 3.1, (x, z, a) => K.put('stone', K.box(.35, 11.3, .5), { x, y: -5, z, ry: -a, c: 0xd9d4c8 }));
    const R = [[0, 6.1], [.06, 6.15], [.3, 7.5], [.62, 8.3], [1, 8.6]], n = h.length; for (let i = 0; i < n; i++) for (let s = 0; s < 4; s++) { const L = t => { const a = h[i], b = h[(i + 1) % n]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }, a = L(s / 4), b = L(s / 4 + .25); for (let k = 0; k + 1 < R.length; k++) { const q = [up(F(a, R[k][0]), R[k][1]), up(F(b, R[k][0]), R[k][1]), up(F(b, R[k + 1][0]), R[k + 1][1]), up(F(a, R[k + 1][0]), R[k + 1][1])]; M.quad(...q, s % 2 ? [.56, .58, .59] : [.63, .645, .65]); } } }
  // --- surfaces
  const grass = canvas(THREE, 128, 128, (g, k) => { g.fillStyle = '#5b7a34'; g.fillRect(0, 0, k, k); for (let i = 0; i < 2600; i++) { const v = hash(i); g.fillStyle = `rgb(${60 + v * 60 | 0},${96 + v * 58 | 0},${36 + v * 34 | 0})`; g.fillRect(hash(i + .3) * k, hash(i + .7) * k, 1.6, 2.4); } }, [3, 3]), ribs = canvas(THREE, 64, 16, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = '#dedcd5'; g.fillRect(i * 8, 0, 5, h); g.fillStyle = '#a9a7a0'; g.fillRect(i * 8 + 5, 0, 3, h); } }, null); ribs.wrapS = THREE.RepeatWrapping;
  const two = THREE.DoubleSide, lawn = K.done('lawn'), p = lawn.attributes.position, u = lawn.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i), p.getZ(i)); S.add(lawn, S.mat({ map: grass, side: two, roughness: 1 }, 'vec3(1.,.95,.75)*.22'), 'lawns');
  S.add(M.geo(THREE), S.mat({ side: two }, 'vec3(1.,.88,.66)*.32'), 'walls', 1); S.add(K.done('bark'), S.mat({}, 'vec3(.2)'), 'bark'); if (D.fences.length) S.add(K.done('fence'), S.mat({ map: ribs, side: two }, 'vec3(1.,.9,.75)*.25'), 'fence', 1);
  const [e, f, nrm] = D.sign, at = to([e, f]), nn = [nrm[0] * Math.cos(turn) + nrm[1] * Math.sin(turn), nrm[0] * Math.sin(turn) - nrm[1] * Math.cos(turn)];
  return { sign: [...at, Math.atan2(nn[0], nn[1])], taken: (x, z) => !inside(P, x, z) || (front && inside(front, x, z)) || lawns.some(l => inside(l, x, z)) };
}
