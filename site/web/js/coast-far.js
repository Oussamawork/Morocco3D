// The coast avenue beside Fort Rottembourg: its line, and the row of palms on the side of the sea that trees.js plants. What is seen and what is assumed stands in coast.js.
import { toLocal } from './geo.js';
export const AT = [-6.850878, 34.024909];
export const MID = [0, 60];   // middle of the whole shore; it is fetched by the distance from here
// metres east and north of the fort; OpenStreetMap
export const AVENUE = [[-490, -493], [-482, -468], [-418, -384], [-390, -365], [-346, -362], [-303, -364], [-272, -358], [-238, -343], [-206, -326], [-182, -297], [-148, -228], [-107, -136], [-91, -110], [-72, -90], [-52, -74], [27, -13], [38, -2], [51, 18], [79, 66], [101, 99], [118, 118], [142, 143], [198, 199], [230, 227], [279, 260], [346, 304]];
export const hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
export const walk = (L, step, f) => { let s = step / 2, i = 0; for (let k = 1; k < L.length; k++) { const [a, b] = [L[k - 1], L[k]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l; for (; s < l; s += step) f(a[0] + u * s, a[1] + v * s, u, v, i++); s -= l; } };
export const gate = (e, n) => Math.hypot(e - 33, n - 8) < 16;   // the way into the fort stays open
// height of the ground under each palm, in decimetres
const FOOT = [142,128,118,121,121,119,121,129,128,124,122,126,132,137,142,149,156,160,165,168,171,175,178,180,180,179,177,174,171,167,164,162,160,157,155,152,150,149,148,147,147,148,150,151,152,153,153,153,151,150,149,146,142,136,130,124,118,114,109,104,101,98,97,97,97,97,98,99,101,103,104,106,109,111,112,113,113,112,112,110,109];
// for trees.js: palms 8 m off the line of the road, on the side of the sea
export function coastPalms() { const at = [], kind = [], [X, Y] = toLocal(...AT); walk(AVENUE, 15, (e, n, u, v, i) => { const x = e - v * 8, y = n + u * 8; if (gate(x, y)) return; at.push(X + x, Y + y, FOOT[i] / 10, 6.2 + hash(i) * 2.6); kind.push(4.6 + hash(i, 2), 1); }); return [X - 70, Y - 90, 0, 32, new Float32Array(at), new Float32Array(kind), kind.length / 2, kind.length / 2, 620]; }
