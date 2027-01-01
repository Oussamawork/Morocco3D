// Four Seasons Hotel Rabat at Kasr Al Bahr, the "palace by the sea" of the 1790s, later the Marie Feuillet military hospital, from far away: plain volumes. The detailed one is kasralbahr.js, fetched when someone comes near.
// Frame: x runs along the wing that faces the sea (to the right for someone looking at the ocean, roughly east-north-east), y up, z inland. Zero is the hotel's point in OpenStreetMap, at the height of the gardens.
// Known: the outlines of the ten buildings, from OpenStreetMap and from this map's own building data, and the drive in from the roundabout. The hotel writes of eleven buildings, six old and five new, with domes, arched doors, courtyards with fountains, palms, olive and citrus trees, and a review names two outdoor pools, one towards the ocean and one in the garden.
// Assumed, because no recent photograph could be looked at: number of floors, where the domes, windows and courts are, the colours, the place and size of the pools, the layout of the gardens. Correct these when photographs are at hand.
import { kit, stage, canvas } from './hassan.js';
const C = .8965, N = .4431, out = ([x, z]) => [x * C + z * N, x * N - z * C];
export const SITE = [[-138, 90], [-141, 40], [-136, -26], [-116, -42], [-54, -62], [48, -62], [48, 90]], LOW = [[-46, -62], [-36, -88], [-26, -95], [18, -95], [30, -88], [40, -76], [44, -62]], DROP = -1.2;
// r: rectangles [x0, z0, x1, z1] that make up one building; n floors; y its floor; s style: 'wing' rooms with balconies, 'old' tall arches; d: domes [x, z, radius]
export const HOUSES = [
  { r: [[-36, -57, 26.4, -43], [18, -64, 26.7, -57], [-36, -60.5, -29, -57]], n: 3, s: 'wing', d: [[22.3, -50, 3], [-32.4, -50, 3]] },
  { r: [[-35, -4, -18, 37], [-40.7, 3, -35, 7.6]], n: 3, s: 'wing', d: [[-26.5, 31, 2.8]] },
  { r: [[-138, 42, -117, 86], [-117, 63, -72, 83], [-72, 31, -50, 81]], n: 3, s: 'wing', d: [[-127.5, 74, 3.4], [-61, 73, 3.4], [-61, 38, 2.6]] },
  { r: [[-28, 57.5, 36, 69.8], [-28, 69.8, -19, 77], [28, 55.2, 36, 57.5], [28, 69.8, 36, 73]], n: 3, s: 'wing', d: [[32, 63.6, 2.8], [-23.5, 63.6, 2.8]] },
  { r: [[18.5, 104.5, 41.5, 121.5], [23.4, 121.5, 35.4, 127.7], [20.3, 127.7, 61.2, 143], [20.3, 143, 50.8, 147.5]], n: 2, y: 1.7, s: 'old', d: [[30, 113, 3.2], [55, 135, 2.6]] },
  { r: [[-76.3, -36, -52.8, -12.3]], n: 1, s: 'old', h: 6.4, d: [[-64.5, -24.2, 5.2]] },
  { r: [[-30, 42, -8.7, 50.5], [-16.5, 37.6, -8.7, 42]], n: 1, s: 'old', h: 5.2, d: [[-25, 46.2, 2], [-19.4, 46.2, 2], [-13, 46.2, 2]] },
];
// the palace round its court
export const PALACE = { o: [-8, -19.4, 25, 23], c: [1, -10, 16, 10], h: 8.6 };
export const FLOOR = 3.6, height = b => b.h || b.n * FLOOR + .5;
export const inKasr = (x, y) => { const e = x + 2266.2, n = y + 148.3, u = e * C + n * N, z = e * N - n * C; return (u > -142 && u < 50 && z > -62 && z < 92) || (u > -48 && u < 46 && z > -100 && z < -60) || (u > 14 && u < 64 && z > 100 && z < 150) || (u > 46 && u < 116 && z > -16 && z < 8); };   // no mapped tree here
// streets.js leaves its paving out inside this outline: the hotel lies on its own terraces
export const kasrSite = () => [[-138, 90], [-141, 40], [-136, -26], [-116, -42], [-54, -62], [-46, -64], [-36, -87], [-26, -94], [18, -94], [30, -87], [40, -74], [42, -62], [45, -12], [45, 90]].map(p => { const [e, n] = out(p); return [e - 2266.2, n - 148.3]; });
export const KASR = { turn: Math.atan2(N, C), z: 21.4, h: 18, ball: [165, 5], reach: 640, long: 60, sink: .5, land: 17, face: 318, load: () => import('./kasralbahr.js').then(m => m.buildKasr),
  pad: [{ z: 20.2, soft: 16, poly: [[-138, 94], [-138, -18], [-112, -34], [60, -34], [60, 102], [10, 102]].map(out) }, { z: 16.6, soft: 7, poly: [[-36, -72], [-28, -92], [18, -92], [34, -76]].map(out) }],
  clear: [[[-142, 92], [-142, -27], [-117, -44], [-116, -42], [-91, -60], [-72, -62], [52, -62], [52, 92]], [[-72, -62], [-72, -44], [60, -44], [60, -84], [30, -100], [-16, -102], [-48, -84]], [[16, 102], [64, 102], [64, 150], [16, 150]], [[99, -40], [119, -40], [119, -12], [99, -12]]].map(p => p.map(out)) };
let face; const facade = T => face ||= canvas(T, 128, 128, (g, W) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, W); g.fillStyle = '#5b5a55'; g.fillRect(42, 46, 44, 62); g.beginPath(); g.arc(64, 46, 22, Math.PI, 0); g.fill(); g.fillStyle = 'rgba(120,96,66,.35)'; g.fillRect(0, 0, W, 4); }, [FLOOR, FLOOR]);
export function farKasr(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), b = (bin, x0, z0, x1, z1, y0, y1, c) => K.put(bin, K.box(x1 - x0, y1 - y0, z1 - z0), { x: (x0 + x1) / 2, y: y0, z: (z0 + z1) / 2, c }), W = 0xf3eadb, flat = (p, d, y, c) => K.put('ground', K.plate(p.map(([x, z]) => [x, -z]), [], d).rotateX(-Math.PI / 2), { y, c });
  flat(SITE, 8, 0, 0xb9ad8f); flat(LOW, 6, DROP, 0xcdbd9f); for (const [x0, z0, x1, z1] of LAWNS) b('ground', x0, z0, x1, z1, -.2, .12, 0x6f8a45); for (const [x0, z0, x1, z1, y] of POOLS) b('pool', x0, z0, x1, z1, y - .3, y + .12, 0x3fa9b8);
  const dome = (x, z, r, y) => { K.put('wall', K.lathe([[r * 1.06, 0], [r * 1.06, r * .35], [r, r * .4], [r * .93, r * .8], [r * .7, r * 1.15], [r * .36, r * 1.36], [0, r * 1.44]], 12), { x, y, z, c: 0xf7f1e6 }); };
  for (const h of HOUSES) { const y = h.y || 0, t = y + height(h); for (const q of h.r) { b('front', ...q, y - 4, t, W); b('wall', q[0] - .15, q[1] - .15, q[2] + .15, q[3] + .15, t - .1, t + .9, 0xe9dec9); } for (const [x, z, r] of h.d) dome(x, z, r, t + .7); }
  const { o, c, h } = PALACE; for (const q of [[o[0], o[1], c[0], o[3]], [c[2], o[1], o[2], o[3]], [c[0], o[1], c[2], c[1]], [c[0], c[3], c[2], o[3]]]) { b('front', ...q, -3, h, W); b('wall', ...q, h - .1, h + .8, 0xe9dec9); } dome(8.5, 16.5, 4.2, h + .6);
  const add = (k, o, f, cast) => S.add(K.done(k), S.mat(o, f), k, cast), F = 'vec3(1.,.76,.46)*(.14+.4*exp(-max(y,0.)/5.))'; add('front', { map: facade(THREE) }, F, 1); add('wall', {}, F, 1); add('ground', {}, 'vec3(1.,.8,.5)*.1'); add('pool', { roughness: .2 }, 'vec3(.3,.9,1.)*.8'); return { group: S.g, update: S.update };
}
// gardens: lawns [x0, z0, x1, z1] and pools with the height of their rim
export const LAWNS = [[-34, -39, -12, -24], [-2, -39, 20, -33], [28, -39, 44, -24], [28, 12, 45, 50], [-46, 54, -32, 84], [-112, 41, -76, 50], [-112, 54, -76, 60], [-132, -20, -112, 36], [-106, -28, -82, -10], [-106, -4, -84, 24], [-46, -38, -40, -6], [-8, 26.5, 24, 34], [-4, 38, 24, 52], [-12, 73, 24, 86]];
export const POOLS = [[-76, 2, -48, 13, 0], [-24, -93.8, 14, -84, DROP]];
