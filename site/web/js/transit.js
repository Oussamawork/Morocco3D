// Trams and trains. Neither operator publishes live positions, so both are computed:
// trams from an announced frequency, trains from an unofficial copy of the ONCF timetable.
import { Path, secOfDay, weekday, toLocal } from './geo.js';
import { grab } from './packs.js';
import { onTrack } from './rails.js';
export const LINES = {
  L1: { color: 0xd8232a, css: '#ff6b61', css2: '#c81f28', run: 40 * 60 },
  L2: { color: 0xf2b200, css: '#ffc93c', css2: '#a86f00', run: 50 * 60 },
};
const DWELL = 25, H = 3600;
// Announced service since 5 October 2026, as published by rabattram.com (independent of the operator): first and last departure,
// then [until hour, minutes between trams] for working days, Saturday and Sunday. Saturday is a middle value: 10 to 15 minutes by day.
const SERVICE = {
  L1: { first: 5.75, last: 22.68, wk: [[7, 15], [10, 5], [20.5, 8], [24, 20]], sat: [[7, 15], [20, 13], [24, 20]], sun: [[14, 20], [20, 13], [24, 20]] },
  L2: { first: 6, last: 22.13, wk: [[7, 15], [20, 9], [24, 20]], sat: [[7, 15], [20, 13], [24, 20]], sun: [[14, 20], [20, 15], [24, 20]] },
};
const bands = (line, wd) => SERVICE[line][wd === 6 ? 'sun' : wd === 5 ? 'sat' : 'wk'];
export const hours = line => [SERVICE[line].first * H, SERVICE[line].last * H];
export const every = (line, sec, wd) => bands(line, wd).find(b => sec < b[0] * H)?.[1] * 60 || 1200;     // seconds between trams
const plans = {}, departures = (line, wd) => plans[line + wd] ||= (() => { const [a, b] = hours(line), o = []; for (let t = a; t <= b; t += every(line, t, wd)) o.push(t); return o; })();
// Stops that the prepared line data lacks, and one new name (OpenStreetMap, December 2026).
const ADD = { L1: [['Place du 16 Novembre', -6.8253, 34.02517], ['Agdal-Avenue de France', -6.84927, 33.99723]], L2: [['Tour Hassan', -6.82662, 34.01933], ['Bab El Had', -6.84295, 34.02069], ['Hay El Wafaa', -6.75898, 34.02622]] };
const NEW = { 'Ibn Khaldoun': 'Stade Al Madina' };
let tram = [], trains = [], shapes = [];
export let tramStops = [];

const NICE = { Sale: 'Salé', 'Sale Tabriquet': 'Salé Tabriquet', Temara: 'Témara', Kenitra: 'Kénitra', Fes: 'Fès' }, nice = n => NICE[n] || n;
export async function loadTransit() {
  const d = await (await grab('data/rail.json')).json();
  let n0 = 0; for (const [line, dirs] of Object.entries(d.tram)) dirs.forEach((r, dir) => {
    const path = onTrack(new Path(r.coords), n0++, true), k = path.length / r.len, stops = [...r.stops.map(([n, s]) => ({ n: NEW[n] || n, s: s * k })), ...ADD[line].map(([n, lon, lat]) => ({ n, s: path.near(...toLocal(lon, lat)) }))].sort((a, b) => a.s - b.s);
    // Spread the published end-to-end time over the sections, by length plus a fixed loss per stop.
    const moving = LINES[line].run - DWELL * (stops.length - 2), sec = stops.slice(1).map((s, i) => s.s - stops[i].s + 180), sum = sec.reduce((a, b) => a + b);
    let t = 0; stops[0].arr = stops[0].dep = 0;
    sec.forEach((l, i) => { t += moving * l / sum; stops[i + 1].arr = t; if (i + 2 < stops.length) t += DWELL; stops[i + 1].dep = t; });
    tram.push({ line, dir, path, stops, to: stops.at(-1).n });
  });
  for (const t of tram) if (t.dir === 0) for (const s of t.stops) { const p = t.path.at(s.s), same = tramStops.find(q => q.n === s.n); if (same) same.lines.push(t.line); else tramStops.push({ n: s.n, x: p.x, y: p.y, z: p.z, line: t.line, lines: [t.line] }); }
  shapes = d.shapes.map((c, i) => onTrack(new Path(c), i));
  trains = d.trips.map((t, i) => ({ ...t, id: 'T' + i, to: nice(t.to), n: /^\d+$/.test(t.n) ? t.n : '', k: t.k.map(([a, b, c, n]) => [a, b, c, nice(n)]) }));
}
export const paths = () => ({ tram, shapes, trains });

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
  const out = [], now = secOfDay(ms), wd = weekday(ms);
  for (const r of tram) {
    const off = r.dir ? 150 : 0, run = r.stops.at(-1).arr;
    departures(r.line, wd).forEach((d, k) => {
      const dep = d + off; if (dep > now || now - dep > run) return; const w = along(r.stops, now - dep);
      if (w) out.push({ id: `${r.line}${r.dir}-${k}`, kind: 'tram', line: r.line, dir: r.dir, to: r.to, path: r.path, s: w.s, at: w.at, stops: r.stops.slice(w.next, w.next + 4).map(s => ({ n: s.n, t: dep + s.arr })) });
    });
  }
  return out;
}
// The timetable copy has no TNR or regular Al Boraq on Fridays: Thursday's times stand in there, as in the guide (route.js). The About text says so.
const runs = (t, wd) => t.d >> wd & 1 || wd === 4 && t.d >> 3 & 1 && t.r !== 'Al Atlas';
const prep = t => t.kk || (t.kk = t.k.map(([arr, dep, s, n]) => ({ arr, dep, s, n })));
export function trainsAt(ms) {
  const out = [], s0 = secOfDay(ms), wd = weekday(ms);
  for (const t of trains) for (const back of [0, 1]) {
    if (!runs(t, (wd + 7 - back) % 7)) continue;
    const now = s0 + back * 86400, k = prep(t);
    if (now < k[0].arr || now > k.at(-1).dep) continue;
    const w = along(k, now), path = shapes[t.s];
    if (!w || w.s < 0 || w.s > path.length) continue;
    out.push({ id: t.id + back, kind: 'train', line: t.r, num: t.n, to: t.to, path, s: w.s, at: w.at, stops: k.slice(w.next, w.next + 4).map(s => ({ n: s.n, t: s.arr })) });
  }
  return out;
}
