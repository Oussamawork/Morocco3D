// Arribat Center in Agdal, with the Rabat Marriott, from far away: plain volumes behind white screens. The detailed one is arribat.js, fetched when someone comes near.
// Frame: x east, z south (n = -z north), y up from the level of the mall's streets. Outlines: OpenStreetMap (ODbL). Heights: read from a photograph of the north corner, good to about two metres; the others follow from it and the mapped storeys.
import { kit, stage, canvas } from './hassan.js';
import { sheet } from './shapes.js';
import { toLocal } from './geo.js';
const AT = [-6.8452, 34.0038], Z = 31.3;
// [name, foot, top, outline as east and north, kind: 1 white screens, 2 shops, 3 glass and stone]
export const PARTS = [
  ['west', 0, 22, [[-36.9, -152.2], [-17.5, -143.3], [-57.1, -49.4], [-58.8, -45.4], [-87.3, 22.3], [-100.4, 53.2], [-118.7, 66.5], [-126.4, 63]], 1],
  ['north', 0, 22, [[-50.2, 47.2], [-40, 62.2], [-41.3, 64.8], [-49.1, 69], [-108.1, 81.9], [-110.8, 76.8]], 1],
  ['south', 3, 20, [[-30.3, -168.1], [-10.8, -170.2], [37.2, -126.5], [42.3, -106.7], [36.8, -100.9], [-7.4, -140.9], [-17.5, -143.3], [-36.9, -152.2]], 1],
  ['hotel', 1.5, 22.5, [[-44.2, 45.4], [-11.3, 27.5], [15.3, 12.6], [39.9, 12.3], [86.2, 10.3], [126.2, 4.5], [141.6, 1.2], [145.7, 17.1], [130.8, 22.6], [82.5, 34.8], [25.6, 33.4], [19.6, 33.3], [-35.2, 65]], 1],
  ['cinema', 0, 15, [[-32.1, -44.5], [-13, -37], [-1.4, 12.6], [-5, 16.8], [-49.2, 41.9], [-52.5, 36.7], [-68.3, 30.1], [-61.4, 14.9], [-59.2, 15.8], [-40.6, -29.2]], 2],
  ['east', 0, 11, [[28, -49], [105.8, -70.6], [110.3, -51.3], [38, -10], [33, -22]], 2],
  ['conference', 5, 15, [[146.2, -15.3], [170.2, -45.1], [187.5, -16.9], [173.6, 5], [168.2, 11], [165.6, 9.4], [145.7, 15], [142, .8]], 3],
  ['officea', 5.2, 23, [[40.9, -147.7], [45.5, -159.7], [145.9, -118.1], [162.5, -111.2], [155.3, -96.8], [152.5, -93.4], [56.8, -132.5]], 1],
  ['officeb', 3, 20, [[45.9, -96.4], [52.8, -114.8], [83.5, -103.3], [76.6, -84.9]], 1]];
export const TERRACE = [[21.4, -47.1], [-4.4, -138.1], [36.8, -100.9], [45.9, -96.4], [76.6, -84.9], [105.8, -70.6]];
const SITE = [[-130, 62], [-36, -172], [-8, -174], [44, -162], [166, -112], [192, -18], [170, 16], [84, 38], [24, 38], [-48, 72], [-110, 86]];
let at; const place = () => at ||= toLocal(...AT), hit = (P, x, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) r = !r; } return r; };
export const inArribat = (x, y) => { const [e, n] = place(); return Math.hypot(x - e, y - n) < 230 && hit(SITE, x - e, y - n); };
export const ARRIBAT = { land: 16.9, face: 128, turn: 0, z: Z, h: 23, ball: [215, 10], reach: 620, long: 110, sink: 0, load: () => import('./arribat.js').then(m => m.buildArribat),
  pad: [{ z: Z + 2.5, soft: 10, poly: [[-32, -174], [-10, -176], [44, -134], [84, -108], [44, -108], [-4, -146]] }, { z: Z - .5, soft: 12, grow: 26, poly: [[-112, 62], [-28, -138], [0, -132], [104, -64], [92, 18], [-44, 60]] }], clear: [SITE, [[40, -164], [170, -112], [156, -90], [50, -128]]] };
// a zellige net: eight-pointed stars joined by straight bands, one star to a tile
export const net = (THREE, back, size = 2.9, px = 256) => canvas(THREE, px, px, (g, w) => {
  if (back) { g.fillStyle = back; g.fillRect(0, 0, w, w); } g.strokeStyle = '#f3f1ec'; g.lineJoin = 'round';
  const star = (x, y, r, k, o, lw) => { g.lineWidth = lw * w; g.beginPath(); for (let i = 0; i <= 8; i++) { const a = (i * k / 8 + o) * Math.PI * 2; g.lineTo((x + Math.cos(a) * r) * w, (y + Math.sin(a) * r) * w); } g.stroke(); };
  star(.5, .5, .541, 3, 1 / 16, .056); star(.5, .5, .25, 3, 0, .036); star(.5, .5, .36, 1, 1 / 16, .022);
  for (const x of [0, 1]) for (const y of [0, 1]) { star(x, y, .3, 3, 0, .05); star(x, y, .13, 1, 1 / 16, .03); }
}, [size, size]);
// walls round an outline, texture in metres; roof on top
export const shape = (THREE, P, y) => new THREE.ShapeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(...p)))).rotateX(-Math.PI / 2).translate(0, y, 0);
export const walls = (THREE, K, bin, P, y0, y1, c, skip = () => false) => { let s = 0; P.forEach((a, i) => { const b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!skip(i)) K.put(bin, sheet(THREE, [y0, y1].map(y => [[a[0], y, -a[1], s, y], [b[0], y, -b[1], s + L, y]])), { c }); s += L; }); };
export function farArribat(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), two = { side: THREE.DoubleSide };
  for (const [, y, h, P, k] of PARTS) { walls(THREE, K, 'low', P, y - 9, y + 5, k > 1 ? 0xb9b3a8 : 0x59605f); walls(THREE, K, k === 1 ? 'net' : 'low', P, y + 5, h, k > 1 ? 0xe6e2d9 : 0xffffff); K.put('low', shape(THREE, P, h - .1), { c: k > 1 ? 0xcfcac0 : 0xdcd9d2 }); }
  K.put('low', shape(THREE, TERRACE, 1), { c: 0x8c9a66 }); K.put('low', shape(THREE, [[-36, -50], [30, -46], [4, -130], [-16, -128]], 7.6), { c: 0x9a7455 });
  S.add(K.done('low'), S.mat(two, 'vec3(1.,.86,.62)*.22'), 'low', 1); S.add(K.done('net'), S.mat({ ...two, map: net(THREE, '#5d666b') }, 'vec3(1.,.88,.68)*.3'), 'net', 1);
  S.update({}); return { group: S.g, update: S.update };
}
