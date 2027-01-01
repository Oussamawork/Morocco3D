// Old Salé from far away: the Marinid Medersa and the Great Mosque as plain volumes. The detailed ones are medersa.js and mosque-sale.js, fetched when someone comes near.
import { kit, stage } from './hassan.js';
const placed = (turn, ox = 0, oy = 0) => { const C = Math.cos(turn), N = Math.sin(turn); return ([x, z]) => [ox + x * C + z * N, oy + x * N - z * C]; };
const WARM = 'vec3(1.,.72,.42)*(.16+.4*exp(-max(y,0.)/6.))', solid = K => (x0, x1, y0, y1, z0, z1, c) => K.put('wall', K.box(x1 - x0, y1 - y0, z1 - z0), { x: (x0 + x1) / 2, y: y0, z: (z0 + z1) / 2, c });
// Medersa: x runs along the street front (to the right for someone facing it, north-west), y up, z towards the street. Zero is the middle of the door, at street level.
const MT = 2.541;
export const MEDERSA = { turn: MT, z: 23.5, h: 13, ball: [17, 6], reach: 420, sink: .3, load: () => import('./medersa.js').then(m => m.buildMedersa), clear: [[[-17, 13], [13, 13], [8, -11.5], [-16.4, -11.5]].map(placed(MT))] };
export function farMedersa(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), b = solid(K), E = 0xdcb98c;
  b(-9.8, 7.2, -2, 11.2, -10.4, 0, E); b(-15.4, -9.8, -2, 7.9, -9.6, 0, E); b(-2.25, 2.25, 0, 6.7, 0, .2, 0xc99b64); b(-.75, .75, 1.1, 4.3, .2, .25, 0x33211a); b(-2.5, 2.5, 6.7, 9.8, 0, 1.3, 0x4a3226); b(-7.9, 1, 11.2, 11.25, -7.9, -2.6, 0x55483c); b(-5.6, -2.6, -1, 3.6, 0, .9, 0xc99b64);
  K.put('wall', new THREE.ConeGeometry(3.6, 2, 4).rotateY(Math.PI / 4).translate(0, 1, 0), { x: -12.5, y: 7.9, z: -4.8, c: 0x3d6b4c }); S.add(K.done('wall'), S.mat({}, WARM), 'wall', 1); return { group: S.g, update: S.update };
}
