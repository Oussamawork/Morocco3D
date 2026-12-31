// City bus lines and stops from OpenStreetMap (build/buslines.py). They have no times and were not compared with ALSA's current network,
// so nothing here gives a travel or waiting time: only which line links two places, and where to get on and off.
import { toLocal } from './geo.js';
import { snap, walks } from './route.js';
const WALK = 800;                                  // metres on foot to or from a bus stop, at most
let B = null, asked = null;
export const buses = () => B;
export const loadBus = () => asked ||= fetch('guide/bus.json').then(r => { if (!r.ok) throw new Error('bus ' + r.status); return r.json(); }).then(d => {
  const stops = d.stops.map(([n, lon, lat], i) => { const [x, y] = toLocal(lon, lat); return { i, n, at: [lon, lat], x, y, lines: [] }; });
  const lines = d.lines.map(([ref, dirs]) => ({ ref, dirs: dirs.map(([from, to, s]) => ({ from, to, stops: s.map(i => stops[i]) })) }));
  for (const l of lines) for (const v of l.dirs) for (const s of v.stops) if (!s.lines.includes(l.ref)) s.lines.push(l.ref); return B = { stops, lines }; }).catch(e => { asked = null; throw e; });
// Stops within reach on foot of a point, as a map from stop to metres. The walking network must be loaded.
function around(at) {
  const [x, y] = toLocal(...at), to = walks(at), out = new Map(); for (const s of B.stops) if (Math.hypot(s.x - x, s.y - y) < WALK) { s.q ||= snap(s.at); const m = to(s.q); if (s.q.off < 80 && m < WALK) out.set(s, m); } return out;
}
// Lines that go from one place to the other without a change, least walking first.
export function direct(from, to, metres) {
  const A = around(from), Z = around(to), out = []; if (!A.size || !Z.size) return out;
  for (const l of B.lines) { let best = null; for (const v of l.dirs) { let on = null, ride = 0; v.stops.forEach((s, i) => {
      if (i) ride += Math.hypot(s.x - v.stops[i - 1].x, s.y - v.stops[i - 1].y);
      if (on && Z.has(s)) { const foot = A.get(on.s) + Z.get(s); if (ride - on.ride > 600 && (!best || foot < best.foot)) best = { ref: l.ref, line: l, to: v.to, on: on.s, off: s, a: A.get(on.s), b: Z.get(s), foot, count: i - on.i }; }
      if (A.has(s) && (!on || A.get(s) < A.get(on.s))) on = { s, i, ride }; }); }
    if (best && best.foot < metres * .6) out.push(best); }
  return out.sort((a, b) => a.foot - b.foot).slice(0, 4);
}
// The closest named stop and the lines that call there.
export function closest(at) { const l = [...around(at)].filter(([s]) => s.n).sort((a, b) => a[1] - b[1])[0]; if (!l) return null; const refs = new Set(); for (const s of B.stops) if (Math.hypot(s.x - l[0].x, s.y - l[0].y) < 60) s.lines.forEach(r => refs.add(r)); return { s: l[0], m: l[1], lines: B.lines.map(x => x.ref).filter(r => refs.has(r)) }; }
