// National Library of Morocco (BNRM) from far away: plain volumes. The detailed one is library.js, fetched when someone comes near.
// Frame: x runs along the front (to the right for someone facing it, roughly north-west), y up, z out to the plaza (north-east). Zero is the middle of the canopy's front edge, on the plaza.
// Outline, patios, tower and lawns: OpenStreetMap. Heights: read from photographs of 2013, 2015 and 2026, good to a metre or two; the tower's 41 m are counted from its foot, so about 36 above the plaza.
import { kit, stage } from './hassan.js';
import { toLocal } from './geo.js';
const TURN = 2.5273, C = Math.cos(TURN), N = Math.sin(TURN), AT = [-6.8420605, 34.0085193], Z = 33;
export const out = ([x, z]) => [x * C + z * N, x * N - z * C];
let at; const place = () => at ||= toLocal(...AT), world = p => { const [e, n] = out(p), [x, y] = place(); return [e + x, n + y]; };
// the plaza falls a little towards the tram
export const fall = x => x > 20 ? (20 - x) * .022 : 0;
export const BODY = [[51.2, -65], [51, -94.6], [51.3, -120], [51.5, -137.4], [51.2, -143.7], [50, -149.9], [47.9, -155.8], [44.8, -161.4], [34.4, -161.6], [31.6, -158.2], [31.5, -162], [24, -161.8], [21.2, -158], [21.1, -161.7], [9, -161.3], [-4.2, -160.4], [-12.9, -160.7], [-15.9, -164.5], [-19.6, -164.4], [-19.6, -65]];
export const PATIOS = [[19.8, 31.5, -90.2, -69.5], [19.8, 31.5, -115.7, -94.2], [19.8, 31.5, -129.1, -119.7], [-18.4, -10.6, -138.4, -120.8], [-18.4, -10.8, -113.3, -95.2], [-18.4, -11, -87.7, -68.5], [-3.9, 9, -154.4, -141.2]];
export const PLAZA = [[-19.8, 34], [-19.8, 0], [19.6, -40], [31, -56], [54.5, -50.5], [66, -45.5], [81, -38], [97, -34], [98.5, 13.8], [99, 48.9], [14, 49]];
const SITE = [[-70, 52], [-20, 52], [-20, 47.4], [14, 47.4], [14, 48.7], [98.9, 48.6], [98.4, 13.8], [96.9, -33.6], [81, -37.6], [66, -45.1], [54.4, -50], [51.3, -51], [51.6, -144], [44.8, -161], [-19.6, -164], [-19.9, -24], [-70, -24]];
// the garden on the hill behind the plaza: its height above the plaza, to the left of the retaining wall
export const hill = x => { const P = [[-19, 4.7], [-28, 4.8], [-34, 6.2], [-40, 7.1], [-46, 7.75], [-54, 8.2], [-62, 8.35], [-71, 8.25]], i = Math.max(1, P.findIndex(p => p[0] <= x)), [a, h] = P[i - 1], [b, k] = P[i]; return h + (k - h) * (x - a) / (b - a); };
const inside = (x, z) => { let r = false; for (let i = 0, j = SITE.length - 1; i < SITE.length; j = i++) { const [a, b] = SITE[i], [c, d] = SITE[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) r = !r; } return r; };
export const librarySite = () => SITE.map(world);
export const inLibrary = (x, y) => { const [px, py] = place(), e = x - px, n = y - py; return Math.abs(e) < 230 && Math.abs(n) < 230 && inside(e * C + n * N, e * N - n * C); };
// the slim white lamps of the plaza, and the light that falls out of the glass hall
export const LAMPS = [[8, 9], [8, 27], [39.5, -19], [39.5, 2], [39.5, 24], [39.5, 43], [73, -32], [73, -8], [73, 14], [73, 38], [90, 2], [90, 42]];
export const libraryLamps = () => ({ outline: [[-20, 50], [99, 50], [98, -52], [-20, -66]].map(world), rows: [...LAMPS.map(p => [p, fall(p[0]) + 5]), ...[[8, -20], [-8, -8], [24, -42], [33, -48]].map(p => [p, 9])].flatMap(([p, h]) => [...world(p), Z + h, 0, 0, 3, 1]) });
export const LIBRARY = { turn: TURN, z: Z, h: 37, ball: [150, 15], reach: 620, long: 70, sink: .3, land: 16.9, face: 205, load: () => import('./library.js').then(m => m.ready()),
  pad: [{ exact: 1, z: (e, n) => Z - .3 + fall(e * C + n * N), soft: 11, grow: 8, poly: [[-38, -12], [-38, 0], [-36, 2], [-34, 42], [4, 56], [98, 56], [96, -34], [54, -50], [32, -66], [-36, -66]].map(out) }, { z: Z + 3, soft: 6, poly: [[-22, -72], [6, -72], [6, -156], [-22, -156]].map(out) }],
  clear: [[[-70, -23], [-12, -23], [-12, 44], [-70, 44]].map(out), [[-21, 2], [56, 2], [56, -169], [-21, -169]].map(out), [[82, 45], [95, 45], [95, 20], [82, 20]].map(out), [[92, -18], [100, -18], [100, -26], [92, -26]].map(out)] };
// small trees in the lawns and along the wall of the plaza, and the wood on the hill beside it: [x, y, z, height, crown, kind]
export const libraryTree = () => { const h = i => { const s = Math.sin(i * 91.7) * 43758.5; return s - Math.floor(s); }, P = [[25.8, 27], [26, 2], [26.5, -29.5], [59, -29.5], [59, 2], [59, 27], [88.5, -29.5], [88.5, 2], [88.5, 27]].flatMap(([x, z], i) => [[x - 2.6, z - 2.4, 3.6, 2.4, 0], [x + 2.4, z + 2.6, 3.2 + h(i), 2.2, 0], ...(i % 3 ? [] : [[x + 2.6, z - 2.8, 4, 1.8, 2]])]); for (const x of [46, 51.5, 57.5]) P.push([x, -48.8, 3.4, 2.4, x < 50 ? 1 : 0]); for (const [a, b, c, d] of PATIOS) P.push([(a + b) / 2, (c + d) / 2, a < -15 && c < -115 ? 5 : 7, 5, 0, a < -15 && c < -115 ? 8 : 5.6]); for (let i = 0; i < 24; i++) { const x = -43 - h(i) * 17, z = -21 + i * 3; if (Math.abs(z + 16.4) > 2.5 && Math.hypot(x + 53, z - 40) > 7) P.push([x, z, 8 + h(i + 50) * 5, 8, i % 4 ? 2 : 0, hill(x) - .1]); } return P.map(([x, z, t, w, k, y = fall(x) + .1]) => [...world([x, z]), Z + y, t, w, k]); };
export function tools(THREE) {
  const K = kit(THREE);
  return { K, b: (bin, x0, x1, y0, y1, z0, z1, c) => K.put(bin, K.box(x1 - x0, y1 - y0, z1 - z0), { x: (x0 + x1) / 2, y: y0, z: (z0 + z1) / 2, c }),
    slab: (bin, poly, holes, y, deep, c) => K.put(bin, K.plate(poly.map(([x, z]) => [x, -z]), holes.map(([a, b, d, e]) => [[a, -d], [a, -e], [b, -e], [b, -d]]), deep).rotateX(-Math.PI / 2), { y, c }) };
}
export function farLibrary(THREE, { site = null } = {}) {
  const T = tools(THREE), { K, b, slab } = T, S = stage(THREE, site);
  slab('wall', BODY, PATIOS, 11, 15, 0xf1efe9); b('wall', 31.6, 54.5, -4, 10, -66, -50.7, 0xf6f5f1); b('wall', -19.6, 19.6, 11.7, 13.6, -66, 0, 0xe9dfc6); b('wall', -19.6, -6, -2, 4, -34, -3, 0xe2dccd); b('wall', -19.6, -18.8, 0, 12, -66, -2, 0xefece3);
  b('wall', -4.2, 9, -2, 29, -167.4, -154.3, 0xe4e1d9); b('top', -2.8, 7.6, 29, 36.4, -166, -155.7, 0x9a9a78); b('pane', -18, 17, -1, 11.7, -66, -34, 0x4c5f66);
  slab('wall', PLAZA, [], .05, 2, 0xcfc8ba);
  S.add(K.done('wall'), S.mat({}, 'vec3(1.,.9,.7)*(.1+.16*exp(-y/7.))'), 'wall', 1); S.add(K.done('pane'), S.mat({ roughness: .2, metalness: .2 }, 'vec3(2.6,2.,1.2)*.8'), 'pane', 1); S.add(K.done('top'), S.mat({}, 'vec3(1.2,1.1,.8)*.8'), 'top', 1);
  return { group: S.g, update: S.update };
}
export { world };
