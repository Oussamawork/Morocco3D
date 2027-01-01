// Rabat Ville station from far away: hall, wings and the three glass vaults as plain shapes. The detailed one is station.js, fetched when someone comes near.
import { kit, stage, canvas } from './hassan.js';
import { sheet } from './shapes.js';
// the station's frame in the map: x along the tracks, and where its plain building box and the older outline lie, metres east and north
const TURN = .461, C = Math.cos(TURN), N = Math.sin(TURN), out = ([x, v]) => [x * C - v * N, x * N + v * C];
// on the station's own ground: no mapped tree belongs on the platforms or through the glass
export const inStation = (x, y) => { const e = x + 572, n = y + 645.6, u = e * C + n * N, v = n * C - e * N; return u > -182 && u < 60 && v > -18 && v < 39; };
export const STATION = { turn: TURN, z: 23.2, h: 28, ball: [150, 8], reach: 760, long: 60, sink: 0, load: () => import('./station.js').then(m => m.buildStation),
  pad: [{ z: 23.1, soft: 10, poly: [[50, -10], [76, -8], [76, 22], [50, 34]].map(out) }], clear: [[[-225, -22], [-225, 34], [15, 34], [22, 42], [64, 42], [76, 5], [64, -16], [52, -22]].map(out)] };
export function farStation(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), two = THREE.DoubleSide, b = (x0, x1, v0, v1, y0, y1, c = 0xf1eee6, bin = 'wall') => K.put(bin, K.box(x1 - x0, y1 - y0, v1 - v0), { x: (x0 + x1) / 2, y: y0, z: -(v0 + v1) / 2, c });
  b(39, 58.7, -8.8, 17, -3, 15.6); b(38.4, 59.4, -9.4, 17.6, 15.3, 16, 0x8b9780); b(20, 58.7, 17, 38, -3, 7.8); b(18, 55, -17.2, -8.8, -3, 8.7); b(59, 69, -6, 14, 8, 8.6); b(58.8, 58.9, -2.5, 10.9, .9, 7.8, 0x23211f); b(-97, 18, -16.3, 28.7, 6.1, 6.5); b(-97, -67, -16.1, 28.5, 6.5, 18.6, 0xcfd8d4); b(-97.4, -66.8, -14, 26.4, 18.6, 21.6, 0x8f948f); b(-67, -46.4, -5.8, 18.2, 18.1, 18.4, 0xd8d4ca); b(17.8, 18, -16, 28, -3, 6.2, 0x55524d); b(-182, 8, 2.6, 13, -3, -.4, 0xc6bfb1);
  for (let x = -96; x < 18; x += 11) for (const v of [-15, 27.4]) b(x, x + .9, v - .45, v + .45, -3, 6.2);
  const l = [[-16.1, 6.5], [-16.1, 10.5], [-14, 15.5], [-8.5, 18.4], [-5.6, 18.4], [-3, 23.4], [1, 26.4], [6.2, 27.6], [11.4, 26.4], [15.4, 23.4], [18, 18.4], [20.9, 18.4], [26.4, 15.5], [28.5, 10.5], [28.5, 6.5]];
  const skin = (q, x1) => K.put('glass', sheet(THREE, [38.4, x1].map(x => q.map(([v, y]) => [x, y, -v, x / 5.4, y])), false)), cap = (q, x) => K.put('end', new THREE.ShapeGeometry(new THREE.Shape(q.map(p => new THREE.Vector2(...p)))), { x, ry: Math.PI / 2, c: 0x9dbab8 });
  skin(l.slice(0, 5), -66.9); skin(l.slice(4, 11), -46.4); skin(l.slice(10), -66.9); cap(l, 38.4); cap(l.slice(4, 11), -46.4);
  const map = canvas(THREE, 64, 4, (g, w, h) => { g.fillStyle = '#a9c8c5'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 9, h); }, [1, 1]), glow = 'vec3(2.4,1.15,.45)*(.12+.45*exp(-max(y-7.,0.)/7.))';
  S.add(K.done('wall'), S.mat({}, 'vec3(1.,.8,.52)*(.4*exp(-abs(y-5.2)/2.2)+.14)'), 'wall', 1); S.add(K.done('glass'), S.mat({ map, side: two, roughness: .4 }, glow), 'glass', 1); S.add(K.done('end'), S.mat({ side: two, roughness: .4 }, glow), 'end');
  return { group: S.g, update: S.update };
}
