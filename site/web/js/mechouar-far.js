// The way to the Royal Palace, from Bab Soufara to the squares: where its ground lies. What stands on it is mechouar.js, fetched when someone comes near.
// Frame of palais-far.js: x away from the palace gate towards Bab Soufara (about north), z from the palace out to the east, in metres. Roads, paths, lawns and the pool: OpenStreetMap.
import { toLocal } from './geo.js';
import { stage } from './hassan.js';
import { AT, TURN, DRAWN, out, back } from './palais-far.js';
import { inAhlfas } from './ahlfas-far.js';
export const MID = [430, 100], Z = 45;   // the model's own zero in this frame, and its height
const along = L => x => { let i = 1; while (i < L.length - 1 && L[i][0] < x) i++; const [a, b] = L[i - 1], [c, d] = L[i]; return b + (d - b) * (x - a) / (c - a); };
// middle of the avenue and of the small road along the palace wall
export const avenue = along([[-118, 135.7], [15, 139.1], [91, 141.1], [248, 145.1], [396, 148.8], [535, 152.8], [739, 157.6], [885, 160.6], [898, 158.6], [916, 157.8]]), lane = along([[94, 27.3], [172, 28.9], [250, 30.5], [335, 32.3], [397, 35.2], [454, 35.6], [539, 38.4]]);
export const SITE = [[101, 32.9], [186, 32.9], [186, 19], [300, 22], [420, 26], [549, 29], [549, 140], [700, 144], [911, 145], [911, 171], [740, 170], [562, 166], [500, 164], [291, 158], [291, 230], [284, 252], [268, 268], [248, 274], [230, 272], [171, 242], [55, 181], [6, 147], [-58, 147], [-58, 138], [-42, 134.5], [101, 134.5]];
let p0; const here = () => p0 ||= toLocal(...AT), flat = (P, x, z) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; };
export const waySite = () => { const [X, Y] = here(); return SITE.map(out).map(([e, n]) => [X + e, Y + n]); };
// where the map's own streets give way: also under the pavement of the avenue beside the squares
export const wayHole = () => { const [X, Y] = here(); return [...SITE.slice(0, -3), ...[-58, 15, 101].map(x => [x, avenue(x) - 10.4])].map(out).map(([e, n]) => [X + e, Y + n]); };
export const onWay = (x, y) => { const [X, Y] = here(), [u, w] = back(x - X, y - Y); return u > -60 && u < 913 && w > 18 && w < 276 && flat(SITE, u, w) && !inAhlfas(x, y, -.5); };
export const WAY = { at: out(MID), z: Z, turn: TURN, build: THREE => { const S = stage(THREE, null); return { group: S.g, update() { DRAWN.y = 0; } }; }, ball: [500, 8], long: 430, reach: 480, sink: 0, load: () => import('./mechouar.js').then(m => m.ready()) };
