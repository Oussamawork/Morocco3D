// The two town beaches at the river mouth from far away. Rabat beach: the long low building of cafés and surf clubs on its promenade. Salé beach: nothing but the shape of the ground.
// The detailed ones are both in plages.js, fetched when someone comes near. Every place here is in the map's local metres (x east, y north).
import { kit, stage } from './hassan.js';
import { toLocal } from './geo.js';
export const ID = { beach: [-6.83760, 34.03305], plagesale: [-6.83195, 34.03500] };
const at = {}; export const origin = id => at[id] ||= toLocal(...ID[id]);
export const DECK = 7.2, ROOF = 11.3;                    // height of the promenade and of the walkable roof
// outline of the building, OpenStreetMap: front (towards the sea) from west to east, then the straight back
export const FRONT = [[-869.4, 1160.5], [-866.8, 1164.1], [-862.9, 1166.2], [-856.5, 1166.1], [-850.3, 1166.6], [-845.2, 1167.8], [-840.2, 1169.6], [-835.4, 1172.1], [-826.7, 1177.2], [-819.8, 1180.2], [-812.7, 1182.5], [-805.3, 1184], [-797.8, 1184.7], [-790.3, 1184.6], [-782.8, 1183.7], [-773.5, 1183], [-767, 1183], [-760.6, 1183.7], [-754.3, 1185], [-748.2, 1186.9], [-742.3, 1189.5], [-723.7, 1200.3], [-717.3, 1203.4], [-710.7, 1205.9], [-703.8, 1207.8], [-696.8, 1208.9], [-689.7, 1209.4], [-662.1, 1210.7], [-654.3, 1208.9]];
export const BACK = [[-652.6, 1201.1], [-850.8, 1148.7], [-865, 1144.9], [-867.2, 1152.7]];
// where the promenade ends and the sand begins
export const EDGE = [[-858, 1211.3], [-847.6, 1207], [-843.7, 1205.5], [-835.6, 1194.6], [-826.6, 1200], [-814.5, 1204], [-801.8, 1204], [-789, 1201], [-782.4, 1201.1], [-769.9, 1206.1], [-758.4, 1213.7], [-747, 1212], [-737.1, 1210.9], [-728.2, 1216.9], [-721.4, 1225.6], [-714.9, 1229.6], [-690.3, 1227.7], [-681.3, 1224.5], [-668.7, 1228.5], [-657.6, 1225.1], [-649, 1227.5], [-638.8, 1233.2], [-624.5, 1238.2], [-592.4, 1245.4], [-579.5, 1252.9]];
export const along = (P, x) => { if (x <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (x <= P[i][0]) { const [a, b] = P[i - 1], [c, d] = P[i]; return b + (d - b) * (x - a) / (c - a || 1); } return P.at(-1)[1]; };
export const shore = x => 1333 + 12 * ((x + 705) / 155) ** 2;   // mean waterline at Rabat
// the height data is too coarse for the foot of the hill: it lets the slope run on into the beach
const bed = (x, y) => { const w = shore(x), f = along(EDGE, x), s = y - w; return s > 0 ? .1 - Math.min(1, s * .03) : .1 + 5.1 * Math.min(1, -s / (w - f)) ** 1.15 - Math.min(1.9, Math.max(0, f - y) * .2); };
export const within = (P, x, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) r = !r; } return r; };
export const SITE = [...[...FRONT].slice(1, -1), [-640, 1206], [-613, 1219], [-576, 1232], [-545, 1270], [-512, 1330], [-508, 1440], [-855, 1440], [-862, 1300], [-868, 1215], [-878, 1180]];
export const TOP = [...FRONT, [-638, 1206], [-630, 1214], [-634, 1223], [-640, 1231], ...EDGE.slice(0, 21).reverse()]; export const deckTop = (x, y, more = 0) => x > -880 && x < -620 && y > 1160 && y < 1245 && (within(TOP, x, y) || more && [-1, 0, 1].some(k => within(TOP, x + k * more * .8, y - more * (k ? .5 : 1)))) ? DECK : 0;   // night.js lays its light on the promenade, walk.js its visitor
const hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + 2.3) * 43758.5453; return s - Math.floor(s); };
// parasols with their loungers: [x, y, number]. Made up, like everything that is for hire on a beach
const rows = (n, f) => Array.from({ length: n }, (_, i) => f(i)).filter(Boolean);
export const spots = { beach: rows(64, i => { const r = i % 4, x = -842 + (i >> 2) * 14.2 + r * 3.1 + hash(i) * 3, y = along(EDGE, x) + 26 + r * 12 + hash(i, 2) * 4; return hash(i, 3) < .8 && y < 1302 && [x, y, i]; }),
  plagesale: rows(96, i => { const r = i % 4, x = -262 + r * 10 + (i >> 2) * 1.1 - Math.max(0, 1600 - (1560 + (i >> 2) * 10.5)) * .35 + hash(i) * 3, y = 1560 + (i >> 2) * 10.5 + hash(i, 2) * 4; return hash(i, 3) < .8 && [x, y, i + 100]; }) };
const rel = (id, P) => P.map(([x, y]) => [x - origin(id)[0], y - origin(id)[1]]);
const get = id => import('./plages.js').then(m => m.ready(id));
export const BEACH = { turn: 0, z: 0, h: 13, ball: [560, 5], reach: 900, long: 170, sink: -DECK, land: 16.6, face: 168, load: () => get('beach'),
  pad: [{ z: (e, n) => bed(e + origin('beach')[0], n + origin('beach')[1]), soft: 12, poly: rel('beach', [[-878, 1158], [-850, 1158], [-826, 1168], [-800, 1174], [-760, 1172], [-740, 1180], [-712, 1194], [-646, 1186], [-618, 1204], [-604, 1246], [-566, 1285], [-550, 1400], [-855, 1400], [-862, 1300]]) }],
  clear: [rel('beach', [[-874, 1140], [-648, 1199], [-640, 1214], [-575, 1240], [-560, 1300], [-860, 1300], [-868, 1215], [-880, 1180]])] };
export const SALEBEACH = { turn: 0, z: 0, h: 9, ball: [620, 5], reach: 900, long: 260, sink: -3, land: 16, face: 300, load: () => get('plagesale') };
export const beachLamps = () => ({ outline: [[-867, 1146], [-850, 1143], [-650, 1196], ...SITE.slice(FRONT.length - 2)], rows: LAMPS.flatMap(([x, y, z]) => [x, y, z + 5, 0, 0, 3, 1]) });
export const pier = y => Math.max(3.6, Math.min(DECK, DECK - (y - 1205) * .045));   // the western jetty comes down from the promenade
export const LAMPS = [...[[-850, 1183], [-831, 1194], [-808, 1198.5], [-784, 1196.5], [-760, 1200], [-741, 1206], [-722, 1218], [-700, 1220.5], [-677, 1219], [-656, 1221]].map(p => [...p, DECK]), ...rows(17, i => { const y = 1215 + i * 32; return [y < 1300 ? -871.5 : -871.5 + Math.min(10, (y - 1300) * .045) - Math.max(0, y - 1550) * .17, y, pier(y)]; })];
export function farBeach(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), [X, Y] = origin('beach'), P = [...FRONT, ...BACK].map(([x, y]) => [x - X, y - Y]);
  const slab = (bin, Q, y0, y1, c) => K.put(bin, K.plate(Q, [], y1 - y0).rotateX(-Math.PI / 2), { y: y1, c });
  slab('wall', P, ROOF - .9, ROOF, 0xd9c7a6); slab('pane', P.map(([x, y], i) => i < FRONT.length ? [x, y - 2] : [x, y]), DECK - 2, ROOF - .9, 0x66706c);
  slab('wall', [...FRONT, ...[...EDGE].slice(0, 21).reverse()].map(([x, y]) => [x - X, y - Y]), 4.6, DECK, 0xcdbd9f);
  S.add(K.done('wall'), S.mat({ side: THREE.DoubleSide }, 'vec3(1.,.86,.62)*.22'), 'wall', 1); S.add(K.done('pane'), S.mat({ side: THREE.DoubleSide, roughness: .3 }, 'vec3(2.6,2.,1.2)*.7'), 'pane');
  return { group: S.g, update: S.update };
}
export const farSale = THREE => ({ group: new THREE.Group(), update() {} });
