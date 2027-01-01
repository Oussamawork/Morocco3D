// Rabat's hospitals from far away: plain volumes with striped walls. The detailed ones are in hospitals.js, fetched when someone comes near one.
// Frame of the new Ibn Sina university hospital: x runs out of the tower's front (north-west), v along that front to the south-west, y up, z = -v. Zero is a point in the tower, on the pavement.
import { kit, stage, canvas } from './hassan.js';
import { sheet } from './shapes.js';
import { toLocal } from './geo.js';
const load = n => () => import('./hospitals.js').then(m => m[n]), frame = a => { const C = Math.cos(a), N = Math.sin(a); return ([x, v]) => [x * C - v * N, x * N + v * C]; };
const SINA = 2.3265, sina = frame(SINA);
export const TOWER = [-15.5, 21.9, -22.8, 36.4], HEART = [78, 117.2, 70, 131], DECK = 19.5, RIM = [[-15.6, -22.8], [-18, -32], [-13.6, -43.4], [-1.8, -51.5], [16.9, -53.5], [44.8, -48.4], [69.6, -33.9], [86.1, -18.2], [102.2, 1.7], [109.7, 25.5], [116, 50], [117.2, 70]];
const SITE = [[-58, -24], [-30, -62], [20, -72], [70, -55], [112, -18], [135, 30], [138, 140], [-62, 142]];
export const LAWN = [[-60, -26], [-36, -72], [20, -84], [84, -72], [140, -36], [172, 20], [176, 140], [-62, 144]];
// The Mohammed VI international university hospital: x runs north-east along Avenue Belarbi Alaoui, v towards that avenue, y = 0 at the avenue's pavement. The plaza on the other side is PLAZA higher.
const HMVI = 52.2 * Math.PI / 180, hmvi = frame(HMVI), rect = (x0, x1, v0, v1) => [[x0, v0], [x1, v0], [x1, v1], [x0, v1]];
export const PLAZA = 7.5, COURT = 3.5, LOW = [[-245.5, -61, 5.1, 58.4, 15.5], [3.1, 50.3, 3.3, 55.1, 15.5], [50.3, 110.8, -3.5, 18.5, 15.5], [63.2, 110.8, 3.3, 54.8, 15.5], [33.8, 124, -50, -4, 23], [110.8, 146.5, -5, 54.7, 15.5]],
  HIGH = [[-245.5, -198, 5.1, 58.4, 15.5, 36.5], [-184, -136.4, 5.1, 58.4, 15.5, 36.5], [-122, -74.3, 5.1, 58.4, 15.5, 36.5], [3.1, 50.3, 3.3, 55.1, 15.5, 36.5], [63.2, 110.8, 1, 54.8, 15.5, 36.5], [42, 105, -44, -7, 23, 35.5]], SLABS = [[-61, -41.7, 5, 40.5], [-37.2, -10, 3.4, 35.4]];
// outlines in metres from each hospital's point: the ground model brings its own trees there
export const SITES = [{ at: [-6.85147, 33.98295], poly: SITE.map(sina) }, { at: [-6.856562, 33.980444], poly: [[-250, 0], [-92, 0], [-92, -64], [206, -64], [206, 58], [150, 62], [-250, 62]].map(hmvi) }];
export const inHospital = (x, y) => SITES.some(s => { s.o ||= toLocal(...s.at); const e = x - s.o[0], n = y - s.o[1], p = s.poly; if (Math.hypot(e, n) > 320) return false; let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > n) !== (p[j][1] > n) && e < (p[j][0] - p[i][0]) * (n - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; });
const pad = (z, i, poly = SITES[i].poly) => ({ pad: [{ z, soft: 18, poly }], clear: [SITES[i].poly], sink: 0 });
export const IBNSINA = { turn: SINA, z: 64, h: 150, ball: [190, 75], reach: 900, long: 110, load: load('buildIbnSina'), ...pad(63.9, 0, LAWN.map(sina)) };
export const HM6 = { ...pad(0, 1), turn: HMVI, z: 55.5, h: 120, ball: [170, 50], reach: 900, long: 250, load: load('buildHM6'), pad: [[63, rect(-92, 33, -62, 3)], [59, rect(144, 206, -60, 56)]].map(([z, p]) => ({ z, soft: 18, poly: p.map(hmvi) })) };
// The older hospitals: the map's own buildings stay, and the detailed module adds their walls in front. [ground, height, radius, zoom on arrival, bearing on arrival]
export const OLDER = { zaid: [42.9, 15, 170, 17, 300], enfants: [49, 15, 130, 17, 330], maternite: [47, 20, 70, 17.2, 330], specialites: [53, 15, 110, 17.2, 150], moulayyoussef: [27.5, 19, 120, 17.2, 307] };
export const olderOnes = Object.entries(OLDER).map(([id, [z, h, r, land, face]]) => ({ id, z, h, land, face, turn: 0, sink: 0, ball: [r, 12], reach: 700, long: r * .6, load: load(id), build: THREE => ({ group: new THREE.Group(), update() {} }) }));
// the roof that flows out of the tower's front, turns and climbs the heart centre: u across it (0 inside, 1 outside), t along it
const bend = q => q >= 1 ? 0 : 1 - Math.sqrt(1 - (1 - q) ** 2);
export function flow(u, t, lift = 1) { const b = 33.6 + 59.2 * u, a = 56 + 39 * u, th = t * Math.PI / 2, L = 1.57 * Math.sqrt((a * a + b * b) / 2); return [21.9 + a * Math.sin(th), DECK + lift * 34 * bend(L * t / 30) + 24.5 * bend(L * (1 - t) / 24), 70 - b * Math.cos(th)]; }
export const volumes = (THREE, K) => ({
  box: (bin, x0, x1, v0, v1, y0, y1, c) => K.put(bin, K.box(x1 - x0, y1 - y0, v1 - v0), { x: (x0 + x1) / 2, y: y0, z: -(v0 + v1) / 2, c }),
  // an upright wall from [x, v] to [x, v]; its upper edge may slope. Texture coordinates are metres
  wall: (bin, a, b, y0, ya, yb = ya, c) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); K.put(bin, sheet(THREE, [[[a[0], y0, -a[1], 0, y0], [b[0], y0, -b[1], L, y0]], [[a[0], ya, -a[1], 0, ya], [b[0], yb, -b[1], L, yb]]]), { c }); } });
export function farIbnSina(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), { box, wall } = volumes(THREE, K), [x0, x1, v0, v1] = TOWER, rows = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  wall('fin', [x1, v0], [x1, v1], 50, 132); wall('fin', [x0, v1], [x0, v0], 0, 150); wall('fin', [x0, v0], [x1, v0], 0, 150, 132); wall('fin', [x1, v1], [x0, v1], 0, 132, 150);
  K.put('plain', sheet(THREE, [[[x0, 148, -v0], [x0, 148, -v1]], [[x1, 131, -v0], [x1, 131, -v1]]]));
  K.put('fin', sheet(THREE, rows(5, u => rows(14, t => { const [x, y, v] = flow(u, t); return [x, y, -v, 59.2 * u, 0]; })))); K.put('plain', sheet(THREE, [DECK, 0].map(y => RIM.map(([x, v], i) => [x, y && y + (i > 10 ? 24 : i > 9 ? 4 : 0), -v]))));
  K.put('plain', sheet(THREE, [RIM.map(([x, v], i) => [x, DECK + (i > 10 ? 24 : i > 9 ? 4 : 0), -v]), rows(11, t => { const [x, y, v] = flow(1, Math.max(0, t * 1.5 - .5), 0); return [x, y, -v]; })]));
  box('plain', ...HEART, 0, 44, 0xe9e5dc); box('plain', -53, 39, 60, 135, 0, 22, 0xc9ccd0); box('plain', -50, 36, 63, 132, 22, 22.3, 0x7d9a5b); box('plain', 39, 78, 62, 135, 0, 18, 0xb9bdc2);
  const t = canvas(THREE, 64, 4, (g, w, h) => { g.fillStyle = '#93a1b0'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f3ef'; g.fillRect(0, 0, 26, h); }, [4.2, 4]);
  S.add(K.done('fin'), S.mat({ map: t, side: 2 }, 'vec3(1.,.93,.8)*.3'), 'fin', 1); S.add(K.done('plain'), S.mat({ side: 2 }, 'vec3(1.,.9,.74)*.22'), 'plain', 1); S.update({}); return { group: S.g, update: S.update };
}
export function farHM6(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), { box, wall } = volumes(THREE, K), ring = (x0, x1, v0, v1, y0, y1) => rect(x0, x1, v0, v1).forEach((a, i, R) => wall('skin', a, R[(i + 1) % 4], y0, y1));
  for (const [a, b, c, d, h] of LOW) { ring(a, b, c, d, -6, h); box('plain', a, b, c, d, h - .1, h, 0xa8a69c); }
  for (const [a, b, c, d, l, h] of HIGH) { box('plain', a + 1, b - 1, c + 1, d - 1, l, l + 3.5, 0x3a4650); ring(a, b, c, d, l + 3.5, h); box('plain', a - 2, b + 2, c - 2, d + 2, h + 1.4, h + 1.8, 0x9a5a40); }
  for (const s of SLABS) { ring(...s, -6, 120); box('plain', ...s, 112, 112.2, 0xb5b3ac); } box('plain', -42, -37, 10, 30, 0, 117, 0x8a4f38);
  const t = canvas(THREE, 128, 16, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = ['#f1f0ec', '#3a4d5e', '#dfe0de', '#33475a', '#f4f3ef'][(i * 7 + (i >> 2)) % 5]; g.fillRect(i * 8, 0, 8, h); } g.fillStyle = '#e4e3de'; g.fillRect(0, 0, w, 1); }, [19, 8.4]);
  S.add(K.done('skin'), S.mat({ map: t, side: 2 }, 'vec3(1.,.85,.62)*.3'), 'skin', 1); S.add(K.done('plain'), S.mat({ side: 2 }, 'vec3(1.,.9,.74)*.14'), 'plain', 1); S.update({}); return { group: S.g, update: S.update };
}
