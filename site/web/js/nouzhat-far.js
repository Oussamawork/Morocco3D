// Nouzhat Hassan, the garden below the medina wall (the former Triangle de Vue). From far away the map's trees and paths are enough; nouzhat.js is fetched when someone comes near.
import { toLocal } from './geo.js';
// inside the railing nouzhat.js draws the ground itself; streets.js leaves it alone
export const INSIDE = [[111.1, 117.4], [128.7, 78.2], [184.2, 102.3], [202.5, 55.2], [227.3, 63.2], [265.7, 88.3], [324, 3.6], [319, -4.5], [316.5, -47.5], [216.9, -114.3], [202, -110], [180, -118], [171.5, -130.2], [171.1, -145.1], [61.7, -218.5], [49.4, -216.9], [36.1, -200.7], [20.3, -176.1], [31.1, -159.6], [61.6, -144.1], [59.1, -125.2], [53.3, -115.2], [-12.3, -55.7], [-94.4, -.8], [-94.8, 29.5]];
export const nouzhatSite = () => { const [x, y] = toLocal(-6.83535, 34.02236); return INSIDE.map(p => [p[0] + x, p[1] + y]); };
export const NOUZHAT = { turn: 0, z: 22, h: 8, ball: [290, 8], reach: 620, long: 250, sink: 0, land: 17.1, face: 335, load: () => import('./nouzhat.js').then(m => m.ready()) };
export const farNouzhat = THREE => ({ group: new THREE.Group(), update() {} });
