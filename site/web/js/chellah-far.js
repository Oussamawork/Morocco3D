// The Chellah from afar: the lie of its land, the mapped paths and yards, and the trees inside the walls (trees.js plants them). The detailed model is chellah.js.
// Metres east and north of -6.8216, 34.0062. Walls, paths, tombs, yards: OpenStreetMap (ODbL). Woods: outlined from the satellite picture; single trees are an estimate.
import { toLocal } from './geo.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
// ground height every 20 m, from the map's own height tiles: 32 columns from 380 m west, 20 rows from 100 m south, two letters each, in 5 cm
const HIGH = 'J6J8JBJEJIJPJSJTJTJSJPJEIzIcI5HQGRFIE2CpBnAxARA49zA7ALAbApB2B5B1J0J1J4J7JBJHJMJPJQJQJQJIJ6IoIMHlGpFgEPD7BxAxAJ9o9a9c9nA2AIAZAgAiIvIuIvIxJ1J8JEJJJMJNJNJGJ7ItIUHwH6FzEiDMC7B1AF9d9J9E9H9V9lA3ACAHIrImIjIkInIuJ1J8JBJEJFJCJ6IuIXI2HFGAEuDWCFB7AG9Y968u8q909D9T9d9jInIeIYIWIYIeImIvIyJ2J5J5J2ItIXI4HJGGF2DcCKBDAJ9W8x8d8S8X8f8r9198IhIXIOIJIHILITIcIiInIsItIqIjIPHyHFGEF2DeCNBDAJ9V8s8S8B888A8G8N8TIeIRIFI6I1I3I9IGINIUIbIcIbIVIDHnH6G8EzDdCNBEAK9W8r8N7z7q7l7k7l7nIcIMI6HuHlHlHnHrI0I8IEIIIJIFHxHXGsFyEtDZCMBHAO9Z8u8M7t7d7R7I7B76IaIII0HlHZHRHQHSHZHhHpHtHuHqHbHFGcFjEhDSCJBHAP9d908R7v7Z7G6z6m6bIZIGHxHfHOH9H3H2H8HFHOHSHTHQHDGtGJFTETDLCGBIAT9j978Y807Z7A6m6T6CIbIJHxHcHGGvGjGdGgGlGsGyH1GxGkGRFvF9EDDBCDBKAa9t9H8h897e7B6j6I5uIgIPI4HgHGGrGYGKGJGKGNGRGUGSGHFzFVEpE0D4CBBMAgA29S8t8L7p7J6l6E5kImIXIFHoHLGrGSG7FzFuFtFuFvFvFlFWF5EUDmCwC9BPAmAC9e958X817S6q6D5dIxIlIUI3HZGzGWG6FnFbFUFPFMFKFBEzEeE7DUCmC5BRArAJ9m9G8k8C7a6w6F5bJAJ0ImIMHtHIGkGFFoFSFBEzEqEjEaEPE7DgD9CYByBQAtAO9t9O8s8J7h706H5aJOJHJ5IhIGHhH6GUFvFQExEdEME9DyDnDYDCCnCIBoBLAtAR9z9U8y8P7m746I5YJdJZJQJ9IlICHaGwGJFgF4EYE6DlDUDFCzCgCLBvBWB8AkAL9v9R8v8M7k736G5UJtJrJmJYJFIjI7HTGoG5FLEfE3DYD9CnCUCBBrBWBBArAWAB9n9J8n8G7e6z6B5OK9KBK8JwJgJGIhI5HQGeFnF0EEDYCyCSC4BhBLB2AkAUAE9w9Z978b857V6q625EKLKNKOKGK4JkJGIhI3HJGTFaEiDtDBCWBxBSB1AgANA59o9V9B8k8G7l7B6Y5l50';
const digit = c => c < 58 ? c - 48 : c < 91 ? c - 55 : c - 61, foot = (i, j) => { const k = (clamp(j, 0, 19) * 32 + clamp(i, 0, 31)) * 2; return (digit(HIGH.charCodeAt(k)) * 62 + digit(HIGH.charCodeAt(k + 1))) / 20; };
export const ground = (e, n) => { const a = (e + 380) / 20, b = (n + 100) / 20, i = Math.floor(a), j = Math.floor(b); return mix(mix(foot(i, j), foot(i + 1, j), a - i), mix(foot(i, j + 1), foot(i + 1, j + 1), a - i), b - j); };
// enclosure, clockwise from the west corner
export const WALL = [[-184, 92.5], [-154, 117], [-76.8, 165.2], [45.4, 229.8], [85, 244.2], [209, 119.9], [96.4, -35.2], [11, -57.5]];
// the white tombs in the garden: [east, north, width, depth, angle, dome]
export const TOMBS = [[49.4, 29.2, 5, 4.7, 45, 1], [57.5, 19.8, 3.7, 3.9, 45, 1], [74.8, 11.9, 10, 7.4, -28, 2], [69.3, 45, 4.5, 4.2, 25, 1], [81.2, -9.8, 5.6, 4.5, 36, 1]];
// main walk, and the smaller paths as [width, ...points]
export const WALK = [[-134, 74], [-122, 71], [-85, 78], [-62, 70], [-12, 62], [24, 63], [51, 64], [57, 62], [84, 43]];
export const PATHS = [
  [2, -131, 72, -131, 96, -146, 108, -147, 110, -116, 132, -113, 131, -89, 100, -88, 96, -92, 76], [1.8, -128, 68, -37, 1, -34, 3, -18, -11, -24, -19, 1, -40, 16, -47, 92, -26, 86, -7, 86, 11, 80, 17, 77, 26, 78, 46],
  [1.6, -63, 73, -63, 62, -61, 56, -47, 43], [1.8, -9, 62, -9, 74, -7, 84, -14, 101, -24, 104, -65, 94, -66, 92, -64, 74], [1.8, -115, 132, -118, 137, -49, 177, 42, 226, 77, 240, 86, 240, 157, 166], [1.8, 81, 126, 106, 144, 114, 157, 133, 180, 141, 184],
  [2, 128, 81, 126, 78, 123, 80, 111, 64, 116, 60, 113, 56, 120, 47, 104, 28], [1.6, 118, 17, 167, 81, 201, 124, 191, 134, 174, 114, 157, 92, 157, 88, 167, 81], [1.6, 86, 8, 96, 6, 105, 8, 113, 6, 121, -1], [1.6, 77, 25, 67, 15, 59, 6], [1.6, 51, 33, 67, 15],
  [1.8, 36, 64, 43, 74, 44, 83, 37, 103, 37, 109, 40, 112, 70, 131], [1.6, 93, 109, 65, 89, 44, 83], [1.8, 84, 42, 86, 43, 115, 82], [1.6, 66, 146, 97, 102], [1.6, 126, 125, 136, 116, 145, 117, 167, 146, 156, 157], [1.6, 157, 132, 174, 114],
  // outside the walls
  [3, 218, 123, 214, 131, 203, 145, 204, 170, 183, 191, 158, 184, 115, 227, 90, 248, 83, 249, 37, 232, 6, 216, -41, 192, -79, 171, -127, 141, -157, 123, -191, 93, -165, 72], [3, -129, 45, -127, 44, -28, -35, -28, -38, 9, -77, 20, -73], [3.4, 92, -55, 109, -47, 119, -39, 122, -34, 139, 13, 143, 20, 221, 127], [4, 260, 79, 234, 115, 217, 130, 210, 149, 214, 165, 224, 187, 260, 234],
];
// pale yards: inside the gate, the court beside it, round the two small houses; and the forecourt with the road to the car park
export const YARDS = [[-176, 91, -150, 110, -136, 91, -143, 80, -153, 74], [-145, 110, -116, 131, -90, 99, -95, 88, -131, 92], [-64, 76, -64, 93, -36, 101, -35, 74], [-43, -3, -36, 6, -18, -11, -26, -20], [68, 36, 84, 50, 94, 40, 84, 26, 72, 24], [-169, 76, -182, 61, -206, 47, -232, 39, -262, 30, -262, 15, -238, 20, -212, 26, -180, 25, -156, 17, -138, 35, -124, 46, -148, 65]];
export const WOODS = [[-112, 137, -60, 167, 40, 221, 80, 236, 100, 218, 136, 183, 104, 160, 78, 138, 40, 130, 20, 120, -8, 108, -30, 110, -68, 100, -88, 106], [-124, 64, -62, 66, -10, 57, 40, 58, 42, 40, 34, 10, 48, -14, 80, -22, 90, -30, 14, -52, -12, -32, -30, 10, -60, 24], [-82, 82, -68, 79, -68, 96, -84, 97], [-4, 68, 32, 68, 36, 80, 30, 104, -4, 100], [100, -22, 116, 0, 102, 6, 92, 4], [126, 20, 148, 42, 202, 112, 190, 104, 154, 62], [136, 96, 154, 92, 170, 112, 152, 112]];
// lanterns 4 m high, for chellah.js and night.js
export const LAMPS = [[-172, 44], [-189, 39], [-207, 46], [-176, 28], [-205, 24], [-228, 38], [-152, 27], [-140, 92], [-104, 78], [-76, 79], [-38, 70], [-6, 65], [22, 66], [58, 65], [80, 50]];
const pairs = q => { const r = []; for (let i = q.length & 1; i < q.length; i += 2) r.push([q[i], q[i + 1]]); return r; };
export const within = (q, e, n) => { const P = pairs(q); let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [x, y] = P[j]; if (b > n !== y > n && e < (x - a) * (n - b) / (y - b) + a) c = !c; } return c; };
// metres from a point to a line
export const off = (P, e, n) => { let d = 1e9; for (let i = 0; i + 1 < P.length; i++) { const [a, b] = P[i], u = P[i + 1][0] - a, v = P[i + 1][1] - b, t = clamp(((e - a) * u + (n - b) * v) / (u * u + v * v), 0, 1); d = Math.min(d, Math.hypot(a + u * t - e, b + v * t - n)); } return d; };
let at; const place = () => at ||= toLocal(-6.8216, 34.0062), ring = [...WALL, WALL[0]], outside = PATHS.slice(-4).map(pairs);
// no mapped tree inside the walls, on the path round them or on the forecourt
export const inChellah = (x, y) => { const [px, py] = place(), e = x - px, n = y - py; return e > -270 && e < 250 && n > -95 && n < 260 && (within(WALL.flat(), e, n) || off(ring, e, n) < 6 || within(YARDS[5], e, n) || outside.some(p => off(p, e, n) < 4)); };
// kinds: 0 broad crown, 2 umbrella pine, 3 round and low
export const chellahTrees = () => {
  const [px, py] = place(), A = [], B = [], lines = [WALK, ...PATHS.slice(0, -4).map(pairs)], put = (e, n, h, w, k) => { A.push(e + px, n + py, ground(e, n), h); B.push(w, k); };
  for (let j = 0; j < 46; j++) for (let i = 0; i < 52; i++) {
    const e = -190 + (i + (j & 1) * .5 + hash(i, j) * .8) * 7.8, n = -60 + (j + hash(j, i + 60) * .8) * 6.8, q = hash(i * 3, j * 7); if (q < .1 || !WOODS.some(w => within(w, e, n)) || off(ring, e, n) < 7 || lines.some(l => off(l, e, n) < 3.4) || TOMBS.some(t => Math.hypot(t[0] - e, t[1] - n) < 9) || Math.hypot(e - 55, n + 3) < 9 || Math.hypot(e - 91, n + 3) < 8) continue;
    const low = off(lines[0], e, n) < 9 || e > 40 && n < 60, k = low ? 3 : q > .9 ? 2 : 0, h = low ? 2.8 + q * 1.8 : 5 + hash(i, j + 9) * 5.5; put(e, n, h, h * (k === 3 ? .9 : .84 + hash(j, i) * .25), k);
  }
  for (const [e, n] of [[-190, 17], [-213, 20], [-236, 46], [-218, 50], [-196, 56], [-150, 24], [-136, 30], [-126, 110], [-112, 122], [-99, 104], [-60, 97], [-42, 97], [172, 128], [140, 168]]) put(e, n, 4.6 + hash(e, n) * 2.2, 4.4 + hash(n) * 1.5, 0);
  const m = B.length / 2; return [px, py + 90, 20, 75, new Float32Array(A), new Float32Array(B), m, m, 270];
};
export const chellahLamps = () => { const [px, py] = place(); return { rows: LAMPS.flatMap(([e, n]) => [e + px, n + py, ground(e, n) + 3.9, 0, 0, 3, 0]) }; };
