// Rabat Agdal station from far away: one big roof over the hall and the tracks. The detailed one is agdal.js, fetched when someone comes near.
// Frame: x runs across the tracks to the forecourt (north-west), v along the tracks to the south-west, y up, z = -v. Zero is the forecourt's pavement, in the middle of the building.
import { kit, stage } from './hassan.js';
const [X0, Y0] = [-2527.39, -2314.94], TURN = 2.3534, C = Math.cos(TURN), N = Math.sin(TURN), out = ([x, v]) => [x * C - v * N, x * N + v * C];
// on the ground of the station, its platforms and its forecourt: the model brings its own palms
export const inAgdal = (x, y) => { const e = x - X0, n = y - Y0, u = e * C + n * N, v = n * C - e * N; return u > -98 && u < 214 && Math.abs(v) < (u < 98 ? 40 : 34) || u > -46 && u < 52 && Math.abs(v) < 235; };
// the tall lamps of the forecourt: [x, v]. night.js lets them light the ground, with the glow of the hall in front of the doors
export const POSTS = [[118, -6], [150, -6], [182, -6], [118, 21.5], [150, 21.5], [182, 21.5]];
export const agdalLamps = () => ({ rows: [...POSTS.map(p => [p, 10.5]), ...[-16, 6, 28].map(v => [[93, v], 18.8])].flatMap(([p, h]) => { const [x, y] = out(p); return [x + X0, y + Y0, 20.4 + h, 0, 0, 3, 1]; }) });
export const AGDAL = { turn: TURN, z: 20.4, h: 23, ball: [215, 10], reach: 800, long: 90, sink: 0, load: () => import('./agdal.js').then(m => m.buildAgdal),
  pad: [{ z: 20.3, soft: 12, poly: [[44, -42], [214, -34], [214, 34], [44, 42]].map(out) }], clear: [[[-98.5, -41], [98.5, -41], [98.5, 41], [-98.5, 41]].map(out)] };
export function farAgdal(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), b = (bin, x0, x1, v0, v1, y0, y1, c) => K.put(bin, K.box(x1 - x0, y1 - y0, v1 - v0), { x: (x0 + x1) / 2, y: y0, z: -(v0 + v1) / 2, c });
  b('wall', -96.5, 96.5, -39, 39, 19, 22.5, 0xd3d1cb); b('wall', 44, 96.5, 36.6, 39, -2, 19, 0xcfcdc7); b('wall', -44, 44, 36.6, 39, 7.2, 19, 0xcfcdc7); b('wall', -96.5, -44, 36.6, 39, -2, 19, 0xcfcdc7);
  b('pane', 48, 86, -23, 36.6, -2, 19, 0x4c666c); b('pane', -86, -48, -23, 36.6, -2, 19, 0x4c666c); b('pane', -48, 48, -23, 36.6, 7.2, 19, 0x4c666c); b('wall', 86, 86.5, -23, -9, -1, 19, 0xbdbab3); b('pane', -40, 62, 3, 12, 22.5, 23.8, 0x9dbab8);
  S.add(K.done('wall'), S.mat({}, 'vec3(1.,.9,.72)*.16'), 'wall', 1); S.add(K.done('pane'), S.mat({ roughness: .2, metalness: .2 }, 'vec3(2.6,2.2,1.5)*.8'), 'pane', 1);
  return { group: S.g, update: S.update };
}
