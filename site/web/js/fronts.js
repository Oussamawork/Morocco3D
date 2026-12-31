// What stands out from the house fronts close up: balconies, awnings, cooling units, cornices. All invented.
// They sit on the bays that the wall shader in city.js draws; plan() there gives the same bays here. Loaded together with roofs.js.
import { plan } from './city.js';

const AWN = [[.62, .22, .18], [.20, .38, .30], [.24, .36, .56], [.84, .78, .64], [.72, .48, .22], [.88, .86, .80]], IRON = [-.16, .16, .17];
// edge: ends p and q in metres, z foot of the wall, H its height, st style, sb own number, c wall colour, free(x, y, top): nothing built there; put(x, y, z, angle, width, depth, height, colour, tilt)
export function front(p, q, z, H, st, sb, c, free, put, R) {
  if (st !== 0 && st !== 1 && st !== 2) return; const L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 2.5) return; const ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L, a = Math.atan2(uy, ux), at = (u, d) => [p[0] + ux * u + uy * d, p[1] + uy * u - ux * d], pale = c.map(v => v * .35 + .60);
  const box = (u, d, h, w, t, tall, col, tilt = 0) => put(...at(u, d), z + h, a, w, t, tall, col, tilt);
  if (st === 1 && H > 7 && free(...at(L / 2, .6), z + H)) { box(L / 2, .17, H - 1.02, L + .3, .4, .16, pale); box(L / 2, .09, H - 1.16, L + .12, .22, .14, pale); }
  for (const f of plan(st, sb, L, H)) for (let i = 0; i < f.nb; i++) {
    const u = f.at + (i + .5) * f.wn, open = free(...at(u, 1.3), z + 2); if (!open && !free(...at(u, 1.3), z + H - 2)) continue; const from = open ? 1 : Math.max(1, Math.ceil((H - 4) / f.fh));
    if (f.bal(i)) for (let k = from; k < f.nf; k++) {
      const loggia = st === 0 && f.v < .33, d = loggia ? .5 : st === 1 ? .85 : 1.05, w = Math.min(loggia ? f.wn * .92 : st === 1 ? 1.75 : 2.6, f.wn - .12), h = k * f.fh, iron = st === 1 || f.sb % 3 === 0, col = iron ? IRON : f.sb % 3 === 1 ? pale : c, t = iron ? .03 : .09, rail = iron ? .98 : .92;
      box(u, d / 2, h - .06, w, d, .15, pale.map((v, i) => v * [.86, .83, .77][i])); box(u, d - t / 2, h + .09, w, t, rail, col); for (const s of [-1, 1]) put(...at(u + s * (w - t) / 2, d / 2), z + h + .09, a + Math.PI / 2, d, t, rail, col, 0);
      const r = R(); if (r < .13) box(u + (R() - .5) * w * .4, d + .03, h + .42, .7 + R() * .6, .04, .66, [[.92, .91, .88], [.70, .28, .26], [.32, .46, .66], [.85, .70, .42]][R() * 4 | 0]); else if (r < .3) box(u + (R() - .5) * w * .5, d - .16, h + .85, .5 + R() * .7, .24, .34, [.24, .38, .17]);
    } else if (st !== 1) for (let k = from; k < f.nf; k++) if (R() < (st === 0 ? .16 : .07)) box(u + (R() < .5 ? -1 : 1) * Math.min(1.15, f.wn * .36), .2, k * f.fh + .25, .82, .34, .56, [.86, .86, .83]);
    if (f.shops && open && R() < .42) { const g = 1.1 + R() * .5; box(u, g / 2, 2.35, f.wn * .9, g, .05, AWN[R() * AWN.length | 0], .32); }
  }
}
