// Al Kamra (القامرة), seen from near: a round hall of 1977-1982 by the architect Abdelali Bennis under a folded concrete roof. It was Rabat's bus station until the end of 2022, when the new one (gare.js) opened; it has since been turned into a media library with a garden.
// Shown as it stands in 2026. Frame as in kamra-far.js. Outline of the grounds and of the hall: OpenStreetMap. Look: a drone film and press pictures of 2025 and 2026 and a satellite picture (looked at, not copied).
// Counted or measured: the folds (about twenty) and the hall's width. Scaled from the pictures, good to a metre or two: heights, the sunken circle, the paths. Assumed: where each tree, shrub and lantern stands, and the inside. Nothing tells whether the library is open yet.
import { kit, stage, canvas } from './hassan.js';
import { sheet, beam, palms } from './shapes.js';
import { FOLDS, SITE, BOWL, LAMPS, within, roof, rim, ring, folds, lawn } from './kamra-far.js';

const PI = Math.PI, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + 5.9) * 43758.5453; return s - Math.floor(s); }, N = FOLDS * 2, CONC = 0xcbc8c0, row = (n, f) => Array.from({ length: n }, (_, i) => f(i));
// paths of the garden: [half width, [east, north], ...]
const PATHS = [[2.6, [-13, -24], [-22, -39], [-35, -72], [-35, -105]], [2, [-84, -60], [-50, -48], [-22, -56], [18, -58]], [1.8, [-52, -10], [-66, -46], [-60, -96]], [1.8, [10, -26], [-4, -66], [-15, -109]], [1.8, [-64, -84], [-35, -82], [4, -84]], [2, [-35, -105], [-58, -106]], [2, [-35, -105], [-30, -130]]];
const near2 = (p, x, y) => { let m = 1e9; for (let i = 1; i + 1 < p.length; i++) { const [ax, ay] = p[i], [bx, by] = p[i + 1], dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); m = Math.min(m, Math.hypot(ax + dx * t - x, ay + dy * t - y)); } return m - p[0]; };
const free = (x, y, gap) => within(SITE, x, y) && Math.hypot(x, y) > 30 + gap && Math.hypot(x - BOWL[0], y - BOWL[1]) > 20.5 + gap && Math.hypot(x + 35, y + 105) > 10 + gap && PATHS.every(p => near2(p, x, y) > gap) && near2([0, ...SITE, SITE[0]], x, y) > 4.8;

export function buildKamra(THREE, { near = true, site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), two = THREE.DoubleSide, SH = (r, f = false) => sheet(THREE, r, f), post = (bin, pts, x, y, z, c, n = 8) => K.put(bin, K.lathe(pts, n), { x, y, z, c }), pol = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];

  // --- the roof: twenty folds from the crown to the rim, gables at the edge, a thick lip
  K.put('roof', folds(THREE, 0, 8, false), { c: CONC }); K.put('soffit', folds(THREE, .42, 8, true), { c: 0xbfbbb1 });
  for (let k = 0; k < N; k++) { const a = roof(k, 1), b = roof(k + 1, 1), d = p => [p[0], p[1] - .42, p[2]]; K.put('soffit', SH([[a, b], [d(a), d(b)]]), { c: 0xd6d3cb }); if (near) K.put('roof', beam(THREE, a, b, .11, 4), { c: 0xd9d6ce }); }
  if (near) for (let k = 0; k < N; k += 2) for (let j = 0; j < 8; j++) { const a = roof(k, j / 8), b = roof(k, (j + 1) / 8); K.put('roof', beam(THREE, a, b, .09, 4), { c: 0xd9d6ce }); }
  // crown: a star of concrete blades round a low cone
  post('roof', [[0, 12.3], [2.6, 12.3], [2.2, 13.3], [.9, 14.2], [0, 14.5]], 0, 0, 0, 0xc4c1b8, 20);
  for (let k = 0; k < FOLDS; k++) { const a = k * 2 * PI / FOLDS, long = k % 2 ? 2.7 : 3.5, P = (r, y, o) => { const [x, z] = pol(r, a), [u, w] = pol(o, a + PI / 2); return [x + u, y, z + w]; }; for (const o of [-1, 1]) { K.put('roof', SH([[P(1.2, 13, o * .22), P(3.3, 12.7, o * .22)], [P(1.9, 14.6, o * .12), P(long, 15 + (k % 2 ? 0 : 1.5), 0)]], o > 0), { c: 0xd2cfc7 }); } K.put('roof', SH([[P(3.3, 12.7, -.22), P(3.3, 12.7, .22)], [P(long, 15 + (k % 2 ? 0 : 1.5), 0), P(long, 15 + (k % 2 ? 0 : 1.5), 0)]]), { c: 0xdcd9d1 }); }

  // --- piers: each valley comes down on one, narrow at the foot and opening like a V
  for (let k = 1; k < N; k += 2) { const a = k * PI / FOLDS, Q = (r, y, o) => { const [x, z] = pol(r, a), [u, w] = pol(o, a + PI / 2); return [x + u, y, z + w]; }, top = 5.5, R0 = [21.7, 22.9], R1 = [20.9, 24.2], f = .42, g = 1.75;
    K.put('pier', SH([[Q(R0[1], 0, -f), Q(R0[1], 0, f)], [Q(R1[1], top, -g), Q(R1[1], top, g)]]), { c: CONC }); K.put('pier', SH([[Q(R0[0], 0, -f), Q(R0[0], 0, f)], [Q(R1[0], top + .6, -g), Q(R1[0], top + .6, g)]], true), { c: 0xb9b5ab });
    for (const s of [-1, 1]) K.put('pier', SH([[Q(R0[0], 0, s * f), Q(R0[1], 0, s * f)], [Q(R1[0], top + .6, s * g), Q(R1[1], top, s * g)]], s > 0), { c: 0xc1beb5 });
    K.put('pier', SH([[Q(R1[1], top, -g), Q(R1[1], top, g)], [Q(24, 6.4, -2.6), Q(24, 6.4, 2.6)]]), { c: 0xc6c3ba }); K.put('pier', K.box(1.9, .35, 1.5), { ...(([x, , z]) => ({ x, z }))(Q(22.3, 0, 0)), y: .1, ry: -a, c: 0xaaa69c }); }

  // --- the wall behind them: doors and glass below, a concrete band, glass that fills each gable above
  const r = 20.5, under = k => { const t = (r - 1.6) / (rim(k) - 1.6); return roof(k, t)[1] - .44; }, W = (k, y, d = 0) => { const [x, z] = pol(r + d, k * PI / FOLDS); return [x, y, z]; };
  for (let k = 0; k < N; k++) { K.put('glass', SH([[W(k, .2), W(k + 1, .2)], [W(k, 3.7), W(k + 1, 3.7)]], true)); K.put('pier', SH([[W(k, 3.7, .25), W(k + 1, 3.7, .25)], [W(k, 4.7, .25), W(k + 1, 4.7, .25)]], true), { c: 0xd3d0c7 }); K.put('pier', SH([[W(k, 3.7), W(k + 1, 3.7)], [W(k, 3.7, .25), W(k + 1, 3.7, .25)]]), { c: 0xb5b1a7 }); K.put('pier', SH([[W(k, 4.7, .25), W(k + 1, 4.7, .25)], [W(k, 4.7), W(k + 1, 4.7)]], true), { c: 0xd3d0c7 });
    K.put('glass', SH([[W(k, 4.7), W(k + 1, 4.7)], [W(k, under(k)), W(k + 1, under(k + 1))]], true));
    if (near) { for (const q of [0, .5]) { const y = under(k) + (under(k + 1) - under(k)) * q; K.put('bar', beam(THREE, W(k + q, .2, .05), W(k + q, 3.7, .05), .06, 4), { c: 0x30393c }); K.put('bar', beam(THREE, W(k + q, 4.7, .05), W(k + q, y, .05), .06, 4), { c: 0x30393c }); } K.put('bar', beam(THREE, W(k, 2.6, .05), W(k + 1, 2.6, .05), .05, 4), { c: 0x30393c }); K.put('bar', beam(THREE, W(k, 6.6, .05), W(k + 1, 6.6, .05), .05, 4), { c: 0x30393c }); } }
  // inside: floor, a ring of shelves, round core; only guessed
  K.put('inner', new THREE.CircleGeometry(r, 40).rotateX(-PI / 2), { y: .22, c: 0xc9bda6 }); post('inner', [[3, 0], [3, 4.6], [2.6, 12.4]], 0, 0, 0, 0xd8d2c4, 20); for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2 + .1, [x, z] = pol(13.5, a); K.put('inner', K.box(3.4, 1.9, .6), { x, y: .22, z, ry: -a, c: [0x8a6a48, 0x9b7a54, 0x7a5e42][i % 3] }); }
  for (let i = 0; i < 20; i++) { const [x, z] = pol(17.4, (i + .5) / 20 * PI * 2); S.lamp(new THREE.BoxGeometry(.5, .08, .5).translate(x, 4.5, z), 0xffe6bd, .7); }

  // --- paving round the hall, and lawns with straight paths and a sunken circle
  lawn(K, .05, 0xffffff); K.put('pave', new THREE.CircleGeometry(29, 48).rotateX(-PI / 2), { y: .1, c: 0xd3ccbe }); K.put('pave', new THREE.ShapeGeometry(new THREE.Shape([[-41, -1], [-37, 5], [-30, 13], [-21, 24], [-7, 35], [-2, 37], [9, 35], [22, 26], [31, 18], [38, 7], [41, -6], [42, -13], [38, -28], [20, -20], [-22, -14], [-48, -6]].map(p => new THREE.Vector2(...p)))).rotateX(-PI / 2), { y: .08, c: 0xd0c9bb });
  K.put('pave', new THREE.CylinderGeometry(25.2, 25.5, .1, 48), { y: .12, c: 0xbdb7aa });
  PATHS.forEach((p, i) => { const q = p.slice(1); for (let j = 0; j + 1 < q.length; j++) { const [a, b] = [q[j], q[j + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L * p[0], (b[0] - a[0]) / L * p[0]], y = .09 + i * .004; K.put('pave', SH([[[a[0] - n[0], y, -a[1] + n[1]], [b[0] - n[0], y, -b[1] + n[1]]], [[a[0] + n[0], y, -a[1] - n[1]], [b[0] + n[0], y, -b[1] - n[1]]]]), { c: 0xdcd5c7 }); if (j) K.put('pave', new THREE.CircleGeometry(p[0], 14).rotateX(-PI / 2), { x: a[0], y, z: -a[1], c: 0xdcd5c7 }); } });
  K.put('pave', new THREE.CircleGeometry(10, 32).rotateX(-PI / 2), { x: -35, y: .125, z: 105, c: 0xd9d1c2 }); K.put('pave', new THREE.RingGeometry(3.4, 4, 28).rotateX(-PI / 2), { x: -35, y: .14, z: 105, c: 0xb29a80 }); post('pave', [[0, .1], [2.2, .1], [2.2, .55], [1.8, .55], [1.8, .3], [0, .3]], -35, 0, 105, 0xe0d9cb, 20);
  { const [e, n, q] = BOWL, z = -n; K.put('pave', new THREE.CircleGeometry(q, 40).rotateX(-PI / 2), { x: e, y: -.4, z, c: 0xe0d9ca }); K.put('pave', new THREE.RingGeometry(q - 3.4, q - 3, 40).rotateX(-PI / 2), { x: e, y: -.385, z, c: 0xc2b6a1 });
    for (let i = 0; i < 5; i++) { const a = q + i * 1.05, y = -.4 + (i + 1) * .11, part = (r0, y0, r1, y1) => { const pts = s => row(41, k => { const t = -.35 * PI + k / 40 * PI * 1.25; return s(t); }); return SH([pts(t => [e + Math.cos(t) * r0, y0, z - Math.sin(t) * r0]), pts(t => [e + Math.cos(t) * r1, y1, z - Math.sin(t) * r1])]); }; K.put('pave', part(a, y - .11, a, y), { c: 0xbfb7a7 }); K.put('pave', part(a, y, a + 1.05, y), { c: 0xe4ddcf }); }
    const back = (r0, y0, r1, y1, c, bin = 'pave') => K.put(bin, SH([r0, r1].map((g, j) => row(21, k => { const t = .9 * PI + k / 20 * PI * .75; return [e + Math.cos(t) * g, [y0, y1][j], z - Math.sin(t) * g]; }))), { c }); back(q, -.4, q + .1, .5, 0xcfc8b9); back(q + .1, .5, q + .6, .5, 0xe4ddcf); back(q + .6, .5, 17.6, .1, 0xffffff, 'lawn');
    K.put('pave', new THREE.RingGeometry(17.3, 20, 48).rotateX(-PI / 2), { x: e, y: .13, z, c: 0xdcd5c7 }); }
  // pavement on three sides, towards the avenue, the crossroads and the side street: kerb on the outline, slabs, a tree pit every few metres
  const Q = [...SITE.slice(3), SITE[0]], edge = d => Q.map((p, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], u = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...u); return [p[0] - u[1] / L * d, p[1] + u[0] / L * d]; }), strip = (d0, y0, d1, y1, c, bin = 'pave') => { const [a, b] = [edge(d0), edge(d1)]; K.put(bin, SH([a.map(p => [p[0], y0, -p[1]]), b.map(p => [p[0], y1, -p[1]])]), { c }); };
  strip(-.05, -1.6, -.05, .2, 0xb9b4a8, 'kerb'); strip(-.05, .2, .32, .2, 0xd9d5cb, 'kerb'); strip(.32, .2, .34, .155, 0xb9b4a8, 'kerb'); strip(.3, .155, 3.6, .155, 0xd8cfbd); strip(3.6, .155, 3.62, .3, 0xcfcabf, 'kerb'); strip(3.62, .3, 3.9, .3, 0xded9ce, 'kerb'); strip(3.9, .3, 3.92, 0, 0xcfcabf, 'kerb');
  // low white edge towards the buildings in the south
  for (let i = 0; i < SITE.length; i++) { const [a, b] = [SITE[i], SITE[(i + 1) % SITE.length]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (i > 2) continue; K.put('pave', K.box(L, .55, .35), { x: (a[0] + b[0]) / 2, y: -.1, z: -(a[1] + b[1]) / 2, ry: Math.atan2(b[1] - a[1], b[0] - a[0]), c: 0xddd6c8 }); }

  // --- planting: young palms on the lawns, shrubs, a red bed along one street, clipped figs along the avenue
  const P = [], bush = []; for (let i = 0; i < 900; i++) { const x = -105 + hash(i, 1) * 150, y = -138 + hash(i, 2) * 140; if (P.length < (near ? 46 : 20) && free(x, y, 1.6) && P.every(p => Math.hypot(p[0] - x, p[2] + y) > 8)) P.push([x, 0, -y, .55 + hash(i, 3) * .3]); else if (bush.length < 130 && free(x, y, .7)) bush.push([x, .1, -y, .5 + hash(i, 4) * .6, .5 + hash(i, 5) * .5, hash(i, 6) * 6, [[.09, .17, .035], [.14, .23, .05], [.06, .13, .03], [.24, .2, .07]][hash(i, 7) * 4 | 0]]); }
  palms(THREE, K, S, P);
  const along = (a, b, step, f) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = step / 2; s < L; s += step) f(a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L, s); };
  for (const [a, b] of [[[-86, -60], [-55, -10]]]) along(a, b, 0.8, (x, y, s) => bush.push([x + 3.9 + hash(s) * 1, .1, -y + 2.4 + hash(s, 2) * .9, .45 + hash(s, 3) * .35, .32 + hash(s, 4) * .2, s, [[.36, .03, .035], [.28, .03, .05], [.1, .16, .04]][hash(s, 5) * 3 | 0]]));
  const fig = (x, y) => { post('wood', [[0, 0], [.16, 0], [.12, 2.5], [0, 2.5]], x, .1, -y, 0x6b543c, 6); K.put('leaf', new THREE.CylinderGeometry(1.25, 1.15, 2, 10), { x, y: 3.5, z: -y, c: hash(x, y) > .5 ? 0x46652f : 0x527239 }); };
  { const line = edge(1.3); let left = 4; for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; left < L; left += 6.8) { const x = a[0] + (b[0] - a[0]) * left / L, y = a[1] + (b[1] - a[1]) * left / L; if (Math.hypot(x, y) < 29) continue; fig(x, y); K.put('kerb', K.box(1.3, .04, 1.3), { x, y: .14, z: -y, ry: Math.atan2(b[1] - a[1], b[0] - a[0]), c: 0x6f5d48 }); } left -= L; } }
  S.many(new THREE.IcosahedronGeometry(1, 1), S.mat({ vertexColors: false }, 'vec3(1.,.9,.7)*.1'), 'bushes', bush, 1);
  // old-style lanterns
  for (const [e, n] of LAMPS) { post('bar', [[0, 0], [.22, 0], [.2, .5], [.08, .7], [.06, 3.5], [.16, 3.6], [0, 3.6]], e, .1, -n, 0x23282a, 8); post('bar', [[.3, 4.2], [.2, 4.45], [.04, 4.6], [0, 4.75]], e, .1, -n, 0x23282a, 6); S.lamp(K.lathe([[.14, 3.6], [.27, 4.2], [0, 4.2]], 6).translate(e, .1, -n), 0xffdfa6, .9); }
  // benches by the paths
  if (near) PATHS.slice(0, 5).forEach((p, i) => { for (let j = 1; j + 1 < p.length; j++) along(p[j], p[j + 1], 15, (x, y) => { const [a, b] = [p[j], p[j + 1]], t = Math.atan2(b[1] - a[1], b[0] - a[0]), q = [x - Math.sin(t) * (p[0] + .7), y + Math.cos(t) * (p[0] + .7)]; if (!free(...q, .2)) return; K.put('wood', K.box(1.8, .09, .5), { x: q[0], y: .52, z: -q[1], ry: t, c: 0x8a6746 }); K.put('pier', K.box(1.5, .42, .36), { x: q[0], y: .1, z: -q[1], ry: t, c: 0xcfcabf }); }); });

  // --- surfaces
  const ink = (w, size, draw) => canvas(THREE, w, w, draw, size);
  const cast = ink(512, [1, 6], (g, w) => { g.fillStyle = '#f2f1ee'; g.fillRect(0, 0, w, w); for (let i = 0; i < 420; i++) { g.fillStyle = i % 3 ? `rgba(60,55,45,${.02 + hash(i, 1) * .045})` : 'rgba(255,255,255,.12)'; g.fillRect(hash(i, 2) * w, hash(i, 3) * w, 2 + hash(i, 4) * 16, 30 + hash(i, 5) * 180); } g.strokeStyle = 'rgba(70,64,54,.28)'; g.lineWidth = 2; for (let i = 0; i < 4; i++) g.strokeRect(-5, i * w / 4, w + 10, w / 4); });
  const slabs = ink(256, [4.8, 4.8], (g, w) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const k = 236 + hash(i, j) * 19 | 0; g.fillStyle = `rgb(${k},${k},${k - 2})`; g.fillRect(i * 64, j * 64, 64, 64); g.strokeStyle = 'rgba(96,86,70,.4)'; g.lineWidth = 1.5; g.strokeRect(i * 64, j * 64, 64, 64); } });
  const turf = ink(256, [7, 7], (g, w) => { g.fillStyle = '#7f9a50'; g.fillRect(0, 0, w, w); for (let i = 0; i < 5200; i++) { g.fillStyle = ['rgba(60,86,28,.35)', 'rgba(160,178,96,.3)', 'rgba(104,126,58,.35)'][i % 3]; g.fillRect(hash(i, 3) * w, hash(i, 4) * w, 2, 4); } });
  const flat = g => { const p = g.attributes.position, u = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < p.count; i++) if (Math.abs(n.getY(i)) > .6) u.setXY(i, p.getX(i), p.getZ(i)); return g; };
  const skins = { roof: [{ map: cast, side: two, roughness: .95 }, 'vec3(1.,.86,.62)*.2', 1], soffit: [{ side: two }, 'vec3(1.,.8,.52)*.55'], pier: [{ side: two }, 'vec3(1.,.84,.58)*(.18+.5*exp(-max(y,0.)/2.6))', 1], inner: [{ side: two }, 'vec3(1.,.86,.62)*.8'], pave: [{ map: slabs, side: two }, 'vec3(1.,.86,.62)*.16'], kerb: [{ side: two }, 'vec3(1.,.86,.62)*.16'], lawn: [{ map: turf, side: two }, 'vec3(1.,.9,.7)*.06'], bar: [{ roughness: .5 }, 'vec3(.1)'], wood: [{}, 'vec3(1.,.9,.7)*.1', 1], leaf: [{}, 'vec3(1.,.9,.7)*.1', 1] };
  for (const k of Object.keys(K.bins)) if (skins[k]) { const [o, glow, shade] = skins[k], g = K.done(k); S.add(k === 'pave' || k === 'lawn' ? flat(g) : g, S.mat(o, glow), k, shade); }
  S.add(K.done('glass'), S.mat({ vertexColors: false, color: 0x55797c, transparent: true, opacity: .72, roughness: .12, metalness: .2, side: two, depthWrite: false }, 'vec3(2.2,1.75,1.05)*.55'), 'glass').renderOrder = 2;
  S.update({}); return { group: S.g, update: S.update };
}
