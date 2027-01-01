// Jardin d'Essais botaniques, the botanical garden of 1914, from far away: its basins, the terrace and the pavilion. The detailed one is essais.js, fetched when someone comes near; the trees are in essais-trees.js.
// Frame: u runs along the garden's axis, from the round fountain at Avenue An Nasr up to Avenue Oqba (roughly east-south-east), y up, z to the right of someone walking up (roughly south-south-west).
// Paths, basins and lawns of the axis: OpenStreetMap. The beds beside it: the plan board at the entrance, photographed in October 2025 and straightened by hand, good to about five metres.
import { kit, stage } from './hassan.js';
import { toLocal } from './geo.js';
const TURN = -.41895, C = Math.cos(TURN), N = Math.sin(TURN), LON = -6.8489835, LAT = 34.0093598;
export const Z0 = 21.7, out = ([u, z]) => [u * C + z * N, u * N - z * C];
let at; const place = () => at ||= toLocal(LON, LAT);
export const world = p => { const [e, n] = out(p), [x, y] = place(); return [e + x, n + y]; };
// the ground rises seven metres along the axis: a smooth surface through the height data, in metres above the fountain. The map's own ground is levelled to it
const FIT = [[0, 0, -.002], [0, 1, .831], [0, 2, -.138], [0, 3, -.056], [1, 0, 1.421], [1, 1, .22], [1, 2, -.024], [2, 0, .281], [2, 1, -.02], [3, 0, -.007]];
const hill = (u, z) => FIT.reduce((s, [i, j, k]) => s + k * (u / 100) ** i * (z / 100) ** j, 0);
export const TERRACE = 8.3, UPPERMOST = 9.15;      // level of the terrace with the long basin, and of the landing above it
export const rise = (u, z) => u > 302 && u < 368 && z > -32 && z < 25 ? Math.min(hill(u, z), (u > 344 && z > -20 && z < 11 ? UPPERMOST : TERRACE) - .4) : hill(u, z);
// the map's own ground: kept under the terrace with room to spare, since its height data has one point every 32 metres
const under = (u, z) => u > 286 && u < 380 && z > -48 && z < 41 ? Math.min(hill(u, z), (u > 358 ? UPPERMOST : TERRACE) - .8) : hill(u, z);
export const MAIN = [[387.5, -103.6], [385.9, 86.5], [378.5, 94.3], [137, 95.3], [49.3, 97.7], [38, 99.2], [14.4, 81.7], [-65.9, 23.4], [-61.6, 19.3], [-57, 13.4], [-54, 4.9], [-53.5, -2.7], [-55.2, -11.5], [51.5, -105.1]];
export const UPPER = [[-76, -30.6], [51, -142.1], [-131.9, -279.1], [-219.8, -156.6], [-278.8, -125.1], [-252.3, -52.2], [-210.2, 67.4], [-200.4, 68.1], [-190.7, 70.3], [-114.6, 4.1], [-116.1, -2.4], [-116, -9], [-111.4, -21.3], [-101.6, -30.1], [-88.9, -33.4]];
const within = (P, x, z) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) r = !r; } return r; };
export const essaisSites = () => [[...MAIN.slice(4), ...MAIN.slice(0, 4)], UPPER].map(P => P.map(world));
export const inEssais = (x, y) => { const [px, py] = place(), e = x - px, n = y - py; if (Math.abs(e) > 420 || Math.abs(n) > 420) return false; const u = e * C + n * N, z = e * N - n * C; return within(MAIN, u, z) || within(UPPER, u, z); };
// the part beyond the avenue has a grid of its own: p along its alleys (east-north-east), q across them
export const nw = (p, q) => [-103.6 + p * .606 + q * .795, -58.2 - p * .795 + q * .606];
export const LAMPS = [...[18, 40, 62, 100, 128, 150, 178, 204, 240, 264, 288].flatMap(u => [[u, -9.2], [u, 8]]), [306, -27], [306, 20], [318, -30], [340, 22], [350, -19], [350, 9], [372, -12], [372, 4]];
const high = ([u, z]) => u > 342 ? UPPERMOST : u > 302 ? TERRACE : rise(u, z);
export const essaisLamps = () => ({ rows: LAMPS.flatMap(p => [...world(p), Z0 + high(p) + 3.9, 0, 0, 3, 0]) });
export const ESSAIS = { turn: TURN, z: Z0, h: 12, ball: [420, 10], reach: 700, long: 330, land: 17.1, face: 114, sink: 0, load: () => import('./essais.js').then(m => m.buildEssais),
  pad: [MAIN, UPPER].map(P => ({ exact: 1, z: (e, n) => Z0 + under(e * C + n * N, e * N - n * C) - .25, soft: 26, grow: 20, poly: P.map(out) })), clear: [[[-50, -74], [386, -74], [386, 72], [-50, 72]].map(out), [[69, -60], [69, -40], [85, -40], [85, -60]].map(p => out(nw(...p)))] };
export function farEssais(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), b = (bin, u0, u1, y0, y1, z0, z1, c) => K.put(bin, K.box(u1 - u0, y1 - y0, z1 - z0), { x: (u0 + u1) / 2, y: y0, z: (z0 + z1) / 2, c });
  b('wall', 300, 343, 5, TERRACE, -31, 24, 0xd9c3a6); b('wall', 342, 368, 6, UPPERMOST, -20, 10, 0xd9c3a6); b('water', 321.8, 333.2, 7, TERRACE + .3, -23.2, 18, 0x3f5f45); K.put('water', K.lathe([[0, .5], [4.6, .5], [4.9, 0]], 16), { c: 0x5d8f84 });
  const [x, z] = nw(76, -50); K.put('wall', K.box(9, 8, 12), { x, y: rise(x, z) - .5, z, ry: .919, c: 0xdcc29a });
  S.add(K.done('wall'), S.mat({}, 'vec3(1.,.85,.6)*.12'), 'wall', 1); S.add(K.done('water'), S.mat({ roughness: .2 }, 'vec3(.05)'), 'water'); return { group: S.g, update: S.update };
}
