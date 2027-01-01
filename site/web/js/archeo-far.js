// History and Civilizations Museum from far away: plain white blocks. The detailed one is archeo.js, fetched when someone comes near.
// Frame: z runs out to Rue Al Brihi, x to the right for someone facing the entrance, y up. Zero is on the pavement, 10 m behind the mapped street front.
// Outline: OpenStreetMap; the street front stands 4.8 m further back than mapped, to leave room for the porch and the hedge seen in the photograph. Heights are read from it, good to about a metre.
import { kit, stage } from './hassan.js';
import { toLocal } from './geo.js';
const T = 2.5916, C = Math.cos(T), N = Math.sin(T), Z = 38.97, out = ([x, z]) => [x * C + z * N, x * N - z * C];
export const AT = [-6.831595, 34.013806];
// blocks: x from, to, z from, to, height. hall with the lettering, high block behind, low wing with three windows, side room, block beside the pavement, rear room
export const BOX = [[-5.5, 5.5, -3.4, 5.6, 6.1], [-19.3, 8.2, -12.4, -3.4, 8.5], [-19, -5.5, -3.4, 2.3, 4.5], [5.5, 11.4, -12.4, -2.4, 3.9], [-25, -14.9, 2.3, 8.6, 4.7], [-30, -22.6, -12.7, 2.3, 4.5]];
export const inArcheo = (x, y) => { const [px, py] = toLocal(...AT), e = x - px, n = y - py, u = e * C + n * N, z = e * N - n * C; return u > -33 && u < 13 && z > -15 && z < 10; };
export const archeoSite = () => { const [x, y] = toLocal(...AT); return [[-14.9, -3, 9.4, 9.25], [-18.7, -14.7, 7.7, -12]].map(([a, b, c, d]) => [[a, b], [c, b], [c, d], [a, d]].map(p => { const [e, n] = out(p); return [x + e, y + n]; })); };   // the front garden and the bed behind: streets.js paves nothing here
const ring = [[-31.5, -14], [13, -14], [13, -7.5], [11.55, -7.5], [11.55, 2], [6.5, 2], [6.5, 11.5], [-26, 11.5], [-31.5, 2]].map(out);
export const ARCHEO = { land: 18.4, face: 150, aim: [AT[0] + .00016, AT[1] - .00024], turn: T, z: Z, h: 12, ball: [34, 5], reach: 420, sink: 0, load: () => import('./archeo.js').then(m => m.buildArcheo), pad: [{ z: Z - .05, soft: 6, poly: [[-31, -13], [12, -13], [12, 9.4], [-31, 9.4]].map(out) }], clear: [ring] };
export function farArcheo(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), b = (x0, x1, z0, z1, h, y = -1, c = 0xf4f3ef) => K.put('wall', K.box(x1 - x0, h - y, z1 - z0), { x: (x0 + x1) / 2, y, z: (z0 + z1) / 2, c });
  for (const q of BOX) b(...q); b(-3.4, 1.8, 5.6, 8.9, 3.4, 3.1); b(-3.4, 1.8, 8.9, 9, 3.45, 3.2, 0x2f5a48); b(-1.5, 1, 5.6, 5.65, 3, .5, 0x6d2f27); b(3.6, 9.2, 8.5, 9.3, 1.9, -1, 0x3f5f2c); b(-14.6, -5.2, 8.5, 9.3, 1.9, -1, 0x3f5f2c);
  S.add(K.done('wall'), S.mat({}, 'vec3(1.,.77,.49)*.3*(1.-.9*max(vUp.y,0.))'), 'wall', 1); S.update({}); return { group: S.g, update: S.update };
}
