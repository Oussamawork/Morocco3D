// Rabat Zoo (Jardin zoologique national, reopened in Témara's forest in 2012). From far away the map's own houses and trees are enough, so this part is empty; zoo.js is fetched when someone comes near.
import { toLocal } from './geo.js';
// the part where zoo.js draws the ground itself; streets.js leaves it alone
export const GROUND = [[-350, -75], [-100, -310], [200, -250], [225, -130], [330, -40], [370, 60], [290, 88], [175, 165], [138, 198], [135, 245], [172, 300], [150, 310], [80, 300], [20, 215], [-10, 178], [-120, 180]];
export const zooSite = () => { const [x, y] = toLocal(-6.8954, 33.9535); return GROUND.map(p => [p[0] + x, p[1] + y]); };
export const ZOO = { turn: 0, z: 42, h: 12, ball: [470, 10], reach: 900, long: 420, sink: 0, land: 16.9, face: 222, load: () => import('./zoo.js').then(m => m.ready()) };
export const farZoo = THREE => ({ group: new THREE.Group(), update() {} });
