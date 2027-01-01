// Trees on the ground that the new bus station brings along: two rows on the bank towards the railway, as mapped, and some on the islands of the coach park. Sizes and exact places are made up.
import { bank, world } from './gare-far.js';
const hash = i => { const s = Math.sin(i * 127.1 + 8.3) * 43758.5453; return s - Math.floor(s); };
export const busTrees = () => {
  const A = [], B = [], put = (u, w, y, h, i) => { A.push(...world(u, w), 36.8 + y, h * (.85 + hash(i) * .4)); B.push(h * (.72 + hash(i + 50) * .25), 0); };
  for (let u = -128, i = 0; u < 248; u += 8.5, i++) { const o = u > 140 ? 2.5 : 0; put(u + hash(i) * 2, 62.5 + o, bank(u, 62.5) - .1, 6, i); put(u + 4 + hash(i + 9) * 2, 70 + o, bank(u, 70) - .1, 6.6, i + 200); }
  for (let u = 170, i = 0; u < 246; u += 9, i++) put(u, 33 + (i % 2 ? .8 : -.8), .2, 4.6, i + 400);
  for (const [i, [u, w]] of [[169.5, 0], [169.5, 12], [247.7, 5.5], [165.5, 48.5], [249, 48.5], [136, 32.5]].entries()) put(u, w, .2, 4.4, i + 500);
  for (let i = 0; i < 9; i++) put(-96 - i * 7, -42 + (i % 3) * 5, 0, 4.8, i + 600);
  const [x, y] = world(60, 30), n = A.length / 4; return [x, y, 36, 52, new Float32Array(A), new Float32Array(B), n, n, 260];
};
