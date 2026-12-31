// Trams and trains. Neither operator publishes live positions, so both are computed:
// trams from an announced frequency, trains from an unofficial copy of the ONCF timetable.
import { Path, secOfDay, weekday, smooth } from './geo.js';
import { grab } from './packs.js';
export const LINES = {
  L1: { color: 0xd8232a, css: '#ff6b61', run: 40 * 60 },
  L2: { color: 0xf2b200, css: '#ffc93c', run: 50 * 60 },
};
const FIRST = 7 * 3600, LAST = 22 * 3600, DWELL = 25;
let tram = [], trains = [], shapes = [];
export let tramStops = [];

const NICE = { Sale: 'Salé', 'Sale Tabriquet': 'Salé Tabriquet', Temara: 'Témara', Kenitra: 'Kénitra', Fes: 'Fès' }, nice = n => NICE[n] || n;
export async function loadTransit() {
  const d = await (await grab('data/rail.json')).json();
  for (const [line, dirs] of Object.entries(d.tram)) dirs.forEach((r, dir) => {
    const path = new Path(r.coords), k = path.length / r.len, stops = r.stops.map(([n, s]) => ({ n, s: s * k }));
    // Spread the published end-to-end time over the sections, by length plus a fixed loss per stop.
    const moving = LINES[line].run - DWELL * (stops.length - 2), sec = stops.slice(1).map((s, i) => s.s - stops[i].s + 180), sum = sec.reduce((a, b) => a + b);
    let t = 0; stops[0].arr = stops[0].dep = 0;
    sec.forEach((l, i) => { t += moving * l / sum; stops[i + 1].arr = t; if (i + 2 < stops.length) t += DWELL; stops[i + 1].dep = t; });
    tram.push({ line, dir, path, stops, to: stops.at(-1).n });
  });
  const seen = new Set();
  for (const t of tram) if (t.dir === 0) for (const s of t.stops) if (!seen.has(s.n)) { seen.add(s.n); const p = t.path.at(s.s); tramStops.push({ n: s.n, x: p.x, y: p.y, z: p.z, line: t.line }); }
  shapes = d.shapes.map(c => new Path(c));
  trains = d.trips.map((t, i) => ({ ...t, id: 'T' + i, to: nice(t.to), n: /^\d+$/.test(t.n) ? t.n : '', k: t.k.map(([a, b, c, n]) => [a, b, c, nice(n)]) }));
}
export const paths = () => ({ tram, shapes });
export const headway = ms => weekday(ms) === 6 ? 20 * 60 : 13 * 60;

function along(stops, t) {                       // stops: {s, arr, dep}; t in the same clock
  for (let i = 0; i < stops.length; i++) {
    const a = stops[i];
    if (t <= a.dep) {
      if (t >= a.arr || !i) return { s: a.s, next: i, at: true };
      const p = stops[i - 1], T = a.arr - p.dep, u = (t - p.dep) / T;
      // accelerate, cruise, brake: gentle ends without an unrealistic top speed
      const r = Math.min(.25, 28 / T), v = 1 / (1 - r);
      const f = u < r ? v * u * u / (2 * r) : u > 1 - r ? 1 - v * (1 - u) ** 2 / (2 * r) : v * (u - r / 2);
      return { s: p.s + (a.s - p.s) * f, next: i, at: false };
    }
  }
  return null;
}
export function trams(ms) {
  const out = [], now = secOfDay(ms), h = headway(ms);
  for (const r of tram) {
    const off = r.dir ? h / 2 : 0, run = r.stops.at(-1).arr;
    for (let k = Math.max(0, Math.ceil((now - run - FIRST - off) / h)); ; k++) {
      const dep = FIRST + off + k * h;
      if (dep > now || dep > LAST) break;
      const w = along(r.stops, now - dep);
      if (w) out.push({ id: `${r.line}${r.dir}-${k}`, kind: 'tram', line: r.line, to: r.to, path: r.path, s: w.s, at: w.at, stops: r.stops.slice(w.next, w.next + 4).map(s => ({ n: s.n, t: dep + s.arr })) });
    }
  }
  return out;
}
const prep = t => t.kk || (t.kk = t.k.map(([arr, dep, s, n]) => ({ arr, dep, s, n })));
export function trainsAt(ms) {
  const out = [], s0 = secOfDay(ms), wd = weekday(ms);
  for (const t of trains) for (const back of [0, 1]) {
    if (!(t.d >> ((wd + 7 - back) % 7) & 1)) continue;
    const now = s0 + back * 86400, k = prep(t);
    if (now < k[0].arr || now > k.at(-1).dep) continue;
    const w = along(k, now), path = shapes[t.s];
    if (!w || w.s < 0 || w.s > path.length) continue;
    out.push({ id: t.id + back, kind: 'train', line: t.r, num: t.n, to: t.to, path, s: w.s, at: w.at, stops: k.slice(w.next, w.next + 4).map(s => ({ n: s.n, t: s.arr })) });
  }
  return out;
}
