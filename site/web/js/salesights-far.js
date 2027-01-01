// Salé's other sights from far away: Sidi Ben Achir, the aqueduct and the clock tower near Bab Lakhmiss, as plain volumes. The detailed ones are in salesights.js, fetched when someone comes near.
// Every model: x along its front (to the right for someone facing it), y up, z towards that person. Zero is the middle of the door, the middle of the three arches, the middle of the tower.
import { kit, stage, arch, rect } from './hassan.js';
import { sheet } from './shapes.js';
import { toLocal, toLngLat } from './geo.js';
const load = name => () => import('./salesights.js').then(m => m[name]), turned = t => { const C = Math.cos(t), N = Math.sin(t); return ([x, z]) => [x * C + z * N, x * N - z * C]; };
const solid = K => (bin, x0, x1, y0, y1, z0, z1, c) => K.put(bin, K.box(x1 - x0, y1 - y0, z1 - z0), { x: (x0 + x1) / 2, y: y0, z: (z0 + z1) / 2, c });

// --- Sidi Ben Achir. Outline: OpenStreetMap, 38 by 33 m
const BT = .9476, B = { x0: -18.05, x1: 19.97, z1: -33.2, top: 5.8 };
export const BENACHIR = { turn: BT, z: 8.5, h: 11, land: 18.2, face: 318, ball: [30, 5], reach: 480, sink: 0, load: () => import('./salesights.js').then(m => m.readyBenAchir()), pad: [{ z: 8.35, soft: 9, poly: [[-22, -37], [24, -37], [24, 9], [-22, 9]].map(turned(BT)) }], clear: [[[-19.5, 1], [21.5, 1], [21.5, -34.7], [-19.5, -34.7]].map(turned(BT))] };
export function farBenAchir(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), b = solid(K), W = 0xf4f2ec;
  b('wall', B.x0, B.x1, -3, B.top, B.z1, 0, W); b('wall', -3.8, 3.9, 0, 6.9, -1, .05, W); b('wall', -2.07, 2.07, 0, 5.9, 0, .5, 0xb98a55); b('wall', -2.2, 2.2, 5.9, 6.3, 0, 1.2, 0x3f6b4c); b('wall', -.92, .92, 0, 3.4, .5, .55, 0x1d3a30); b('wall', -15, -10, 5, 7.1, -12, -6, W); b('wall', 10.6, 18.6, 5, 6.5, -14, -3, W);
  K.put('wall', K.lathe([[2.8, 5.2], [2.8, 8.1], [2.25, 8.1], [2.2, 8.7], [1.8, 9.5], [1, 10], [0, 10.15]], 12), { x: 8.4, z: -10, c: 0xe9dcc2 });
  S.add(K.done('wall'), S.mat({}, 'vec3(1.,.86,.62)*(.14+.3*exp(-max(y,0.)/4.))'), 'wall', 1); return { group: S.g, update: S.update };
}

// --- the aqueduct. Line: OpenStreetMap. Three arches over the avenue, then walls for 1.7 km with gaps where streets go through: [east, north, ground]
const AT = -.6822, AX = [1273.1, 2860.05], AZ = 17.6;
export const ARCHES = [[-9.95, 6.3, 4.6, .55], [1, 5.2, 5.05, .56], [10.7, 5.2, 4.75, .56]], TOP = 11, HALF = 1;   // middle, width, height where the curve starts, pointedness
const LINES = [[[1291.8, 2844.9, 18.6], [1330, 2814, 20], [1380, 2804.9, 21.8], [1430, 2795.8, 23.2], [1546, 2775, 22.8]], [[1560, 2772, 22.7], [1589.5, 2767.1, 22.5], [1700, 2749.6, 22.3], [1809, 2732, 22.8]],
  [[1259.1, 2871.5, 17], [1217, 2905, 16.4], [1208, 2915, 16.8], [1192, 2929, 17.4], [1122, 2954, 19.5], [1026, 2990, 23], [955, 3017, 25.2], [900, 2958.5, 25.2], [862, 2917, 25.2]], [[856, 2910, 25.2], [781, 2828, 23.7]], [[776, 2822, 23.5], [732, 2774, 21.4], [638, 2709, 18.6], [541, 2633, 17.5], [440, 2554, 17.8], [417, 2536, 18.5]], [[402, 2524, 19.1], [393, 2517, 19.5]]];
// the channel on top runs almost level while the ground rises and falls, so the wall is low on the hill and tall in the dips: [x, z, ground, height]
export const RUNS = LINES.map(l => l.map(([e, n, g]) => { const u = e - AX[0], v = n - AX[1], C = Math.cos(AT), N = Math.sin(AT), x = u * C + v * N; return [x, u * N - v * C, g - AZ, Math.min(12, Math.max(3.8, AZ + TOP + .0012 * u - g))]; }));
export const onAqueduct = l => l[0][0] > 380 && l[0][1] > 2500;
const near2 = RUNS.slice(0, 1).concat(RUNS.slice(2, 3)), C0 = turned(AT);
export const AQUEDUCT = { turn: AT, z: AZ, h: 12, land: 17.9, face: 48, ball: [1000, 6], reach: 520, long: 420, sink: .15, load: () => import('./salesights.js').then(m => m.readyAqueduct()), clear: [[[-19, 3], [12, 3], [13, 15], [30, 15], [30, -3], [-19, -3]].map(C0), ...near2.flatMap(r => r.slice(1).map((b, i) => { const a = r[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L * 1.6, (b[0] - a[0]) / L * 1.6]; return [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]].map(C0); }))] };
// night.js: here the lamps of the avenue stand on the strips between the carriageways, not in the road. Rows as in night.js
export const aqueductLamps = () => { const C = Math.cos(AT), N = Math.sin(AT), at = (x, z) => [AX[0] + x * C + z * N, AX[1] + x * N - z * C]; return { outline: [[-21, 103], [22, 103], [22, -107], [-21, -107]].map(p => at(...p)), rows: [[-2.9, 97], [-2.9, 69], [-2.65, 41], [-2.9, 15], [-3.1, -19], [-3.8, -47], [-4.6, -75], [-5.4, -102]].flatMap(([x, z], i) => { const k = i % 2 ? 1 : -1; return [...at(x, z), 29.1 - .0165 * z, k * C, k * N, 1, 0]; }) }; };
// one run of wall: front, top, back and both ends; texture coordinates are metres, v = height above the ground
export function wallRun(THREE, K, bin, run, tint, step = 1e9) {
  const P = []; for (let i = 0; i + 1 < run.length; i++) { const [a, b] = [run[i], run[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = i ? 1 : 0; k <= n; k++) P.push(a.map((v, j) => v + (b[j] - v) * k / n)); }
  let s = 0; const Q = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (i) s += Math.hypot(p[0] - a[0], p[1] - a[1]); return { p, s, n: [-(b[1] - a[1]) / L, (b[0] - a[0]) / L] }; });
  const at = ({ p, s, n }, o, h, v) => [p[0] + n[0] * o, p[2] + h, p[1] + n[1] * o, s, v], put = (r, c) => K.put(bin, sheet(THREE, r, false), { c });
  for (let i = 0; i + 1 < Q.length; i++) { const q = [Q[i], Q[i + 1]], c = tint(i), f = (o0, h0, o1, h1, flat) => put([[o0, h0], [o1, h1]].map(([o, h]) => q.map(e => { const H = h < 0 ? h : e.p[3] + h - 1; return at(e, o, H, flat ? o : H); })), c); f(HALF, -3, HALF, 1); f(HALF, 1, -HALF, 1, 1); f(-HALF, 1, -HALF, -3); }
  for (const e of [Q[0], Q.at(-1)]) put([-3, e.p[3]].map(h => [HALF, -HALF].map(o => at(e, o, h, h))), tint(0));
}
export function farAqueduct(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), D = THREE.DoubleSide, glow = 'vec3(1.,.7,.42)*(.08+.34*exp(-max(y,0.)/3.))';
  K.put('wall', K.plate(rect(-18, -3, 24, TOP), ARCHES.map(a => arch(a[0], a[1], -2.9, a[2], a[3])), HALF * 2), { z: HALF, c: 0xa98360 }); for (const r of RUNS) wallRun(THREE, K, 'runs', r, () => 0xa9805c);
  S.add(K.done('wall'), S.mat({}, glow), 'arches', 1); S.add(K.done('runs'), S.mat({ side: D }, 'vec3(1.,.7,.42)*.1'), 'runs'); return { group: S.g, update: S.update };
}
// the map draws the aqueduct as a rampart with battlements: take it out of that list and keep only its shadow
export function apart(Layer) {
  const { heritage, cars } = Layer.prototype, C = Math.cos(AT), N = Math.sin(AT);
  // the two carriageways are mapped a few metres beside the openings: lead the cars through the arches
  Layer.prototype.cars = function (roads) {
    for (const r of roads) if (r.c === 'primary') for (let i = 0; i + 1 < r.p.length; i++) {
      const [a, b] = [r.p[i], r.p[i + 1]].map(p => { const [x, y] = toLocal(p[0], p[1]), u = x - AX[0], v = y - AX[1]; return [u * C + v * N, u * N - v * C]; }); if (a[1] * b[1] > 0 || Math.abs(a[0]) > 20 || Math.abs(b[0]) > 20 || Math.hypot(b[0] - a[0], b[1] - a[1]) < 30) continue;
      const mid = a[0] + (b[0] - a[0]) * a[1] / (a[1] - b[1]) < -2 ? -9 : 1, s = Math.sign(b[1] - a[1]), at = z => { const t = (z - a[1]) / (b[1] - a[1]), k = Math.abs(z) < 8 ? 1 : 0, x = (a[0] + (b[0] - a[0]) * t) * (1 - k) + mid * k; return [...toLngLat(AX[0] + x * C + z * N, AX[1] + x * N - z * C), r.p[i][2] + (r.p[i + 1][2] - r.p[i][2]) * t]; }, Z = [-24, -7, 7, 24].filter(z => (z - a[1]) * (z - b[1]) < 0); if (s < 0) Z.reverse();
      r.p.splice(i + 1, 0, ...Z.map(at)); i += Z.length;
    }
    return cars.call(this, roads);
  }; Layer.prototype.heritage = function (walls, ...a) {
    const E = [], L = []; for (const r of LINES) for (let i = 0; i + 1 < r.length; i++) { E.push(r[i][0], r[i][1], r[i + 1][0], r[i + 1][1]); L.push((r[i][2] + r[i + 1][2]) / 2, Math.min(12, Math.max(3.8, AZ + TOP - (r[i][2] + r[i + 1][2]) / 2))); }
    const out = heritage.call(this, { ...walls, w: walls.w.filter(l => !onAqueduct(l)) }, ...a), s = this.city.panels(E, L); this.scene.add(s); this.closeups.push({ update: () => { s.visible = this.wallShade.visible; } }); return out;
  };
}

// --- the clock tower. Place: where the directions of two geotagged photographs cross, good to about 10 m
const CT = -.314;
export const HORLOGE = { turn: CT, z: 8.5, h: 13, land: 18.6, face: 120, ball: [9, 6], reach: 360, sink: .05, load: load('buildHorloge'), clear: [[[-6, 3], [3, 3], [3, -4], [-6, -4]].map(turned(CT))] };
export function farHorloge(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), b = solid(K), W = 0xf3eee2;
  b('wall', -1.72, 1.72, -1, 11.1, -1.72, 1.72, W); b('wall', -1.9, 1.9, 11.1, 12.5, -1.9, 1.9, 0x8d7458); b('wall', -2.15, 2.15, 12.5, 12.75, -2.15, 2.15, 0x574638); b('wall', -5.6, -1.7, -1, 3.3, -3.2, 1, W); for (const x of [-1, 1]) for (const z of [-1, 1]) b('wall', x * 1.6 - .22, x * 1.6 + .22, 0, 11.1, z * 1.6 - .22, z * 1.6 + .22, 0x9a8063);
  for (let i = 0; i < 4; i++) K.put('wall', new THREE.CylinderGeometry(1.03, 1.03, .1, 16).rotateX(Math.PI / 2).translate(0, 9.7, 1.76), { ry: i * Math.PI / 2, c: 0xd9d3c4 });
  S.add(K.done('wall'), S.mat({}, 'vec3(1.,.86,.62)*(.14+.3*exp(-max(y,0.)/5.))'), 'wall', 1); return { group: S.g, update: S.update };
}
// inside the shrine or the clock tower: no mapped tree
export const SPOT = [[1097.99, 1413.69, CT, -6.5, 3.6, -4.2, 3.6], [-137.34, 2301.59, BT, -19, 21, -34.5, 4], [...AX, AT, -12, 14, -106, 8], [...AX, AT, -12, 8, 8, 102]];
export const inSights = (x, y) => SPOT.some(([X, Y, t, x0, x1, z0, z1]) => { const e = x - X, n = y - Y, u = e * Math.cos(t) + n * Math.sin(t), z = e * Math.sin(t) - n * Math.cos(t); return u > x0 && u < x1 && z > z0 && z < z1; });
