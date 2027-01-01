// Ways to get from one point to another: on foot, by tram, by train and by the airport bus. Everything runs in the browser.
// The walking network comes from OpenStreetMap (build/walknet.py), trams from announced frequencies, trains from an unofficial timetable copy.
import { toLocal, toLngLat, secOfDay, dayStart, weekday, clamp } from './geo.js';
import { paths, hours, every } from './transit.js';
const BOARD = 180;                                  // seconds to be at the platform before a train or bus with a set time
const PACE = 1.25;                                  // metres per second on foot, an easy walk
const FACTOR = [1, 1.5, .95, 1.12, 1.5];            // street, steps, footpath, big road, road whose pavement is mapped apart: how willingly a path is taken
export const STATIONS = { 'Rabat Ville': [-6.83688, 34.016], 'Rabat Agdal': [-6.85763, 34.00104], 'Rabat Riad': [-6.88257, 33.96405], 'Salé': [-6.81552, 34.03856], 'Salé Tabriquet': [-6.80509, 34.05227], 'Témara': [-6.93048, 33.91735] };
export const AIRPORT = [-6.74804, 34.03561];   // the bus stop in front of the terminal
// ALSA bus between the airport and Rabat Agdal station: times of day as printed on alsa.ma, read on 31 December 2026, taken as departures.
const CITY = '6:00 6:30 7:00 7:35 8:10 8:45 9:20 9:50 10:20 10:55 11:20 11:45 12:10 12:35 12:55 13:15 13:35 13:55 14:15 14:35 14:55 15:20 15:45 16:10 16:30 16:50 17:10 17:30 19:20 19:40 20:00 20:20 20:40 21:00 21:20 21:40 22:00 22:20 22:40 23:00';
const AIR = '6:45 7:15 7:45 8:35 9:05 9:35 10:05 10:30 10:55 11:20 11:45 12:05 12:25 12:45 13:05 13:25 13:45 14:05 14:30 14:55 15:20 15:40 16:00 16:20 16:40 17:05 17:30 19:20 19:40 20:00 20:20 20:40 21:00 21:20 21:40 22:00 22:20 22:40 23:00 23:20 23:40 24:00';
const secs = s => s.split(' ').map(x => { const [h, m] = x.split(':'); return h * 3600 + m * 60; }), BUS = { ride: 50 * 60, city: secs(CITY), air: secs(AIR) };
const buses = (n, wd) => n !== 'airport' ? BUS.city : wd === 0 || wd === 4 ? [21600, ...BUS.air] : BUS.air;       // the 6:00 from the airport runs on Monday and Friday only

let N = null, asked = null;
export const loadNet = () => asked ||= fetch('guide/walk.bin', { priority: 'low' }).then(r => { if (!r.ok) throw new Error('walk ' + r.status); return r.arrayBuffer(); }).then(setNet).catch(e => { asked = null; throw e; });
export function setNet(buf) {
  const [magic, n, m, k] = new Uint32Array(buf, 0, 4); if (magic !== 0x4b4c4157) throw new Error('walk.bin');
  let o = 16; const u16 = c => { const a = new Uint16Array(buf, o, c); o += c * 2; return a; }, node = u16(n * 2), ev = u16(m * 2), el = u16(m), en = u16(m), pt = u16(k * 2), ek = new Uint8Array(buf, o, m);
  const XY = (a, i) => toLocal(-6.99 + a[i * 2] / 65535 * .29, 33.9 + a[i * 2 + 1] / 65535 * .18);
  const x = new Float32Array(n), y = new Float32Array(n), px = new Float32Array(k), py = new Float32Array(k), ps = new Uint32Array(m + 1), len = new Float32Array(m), cost = new Float32Array(m), deg = new Uint32Array(n + 1);
  for (let i = 0; i < n; i++) [x[i], y[i]] = XY(node, i); for (let i = 0; i < k; i++) [px[i], py[i]] = XY(pt, i);
  for (let e = 0; e < m; e++) { ps[e + 1] = ps[e] + en[e]; len[e] = el[e] / 4; cost[e] = len[e] * FACTOR[ek[e]]; deg[ev[e * 2] + 1]++; deg[ev[e * 2 + 1] + 1]++; }
  for (let i = 0; i < n; i++) deg[i + 1] += deg[i]; const at = deg.slice(), adj = new Uint32Array(m * 2); for (let e = 0; e < m; e++) { adj[at[ev[e * 2]]++] = e; adj[at[ev[e * 2 + 1]]++] = e; }
  N = { n, m, x, y, px, py, ps, ev, len, cost, deg, adj }; stops = null; return N;
}
const shape = e => { const o = [[N.x[N.ev[e * 2]], N.y[N.ev[e * 2]]]]; for (let i = N.ps[e]; i < N.ps[e + 1]; i++) o.push([N.px[i], N.py[i]]); o.push([N.x[N.ev[e * 2 + 1]], N.y[N.ev[e * 2 + 1]]]); return o; };
// The closest point of the walking network: edge, share of its length, position, distance.
export function snap(lngLat) {
  const [X, Y] = toLocal(...lngLat); let best = 1e18, r = null;
  for (let e = 0, far = 1e18; e < N.m; e++) {
    let ax = N.x[N.ev[e * 2]], ay = N.y[N.ev[e * 2]], j = 0; const gx = ax - X, gy = ay - Y, most = far + N.len[e] + 2; if (gx * gx + gy * gy > most * most) continue;   // no part of an edge is farther from its start than it is long
    for (let i = N.ps[e]; i <= N.ps[e + 1]; i++, j++) {
      const last = i === N.ps[e + 1], bx = last ? N.x[N.ev[e * 2 + 1]] : N.px[i], by = last ? N.y[N.ev[e * 2 + 1]] : N.py[i], u = bx - ax, v = by - ay, q = u * u + v * v, t = q ? clamp(((X - ax) * u + (Y - ay) * v) / q, 0, 1) : 0, dx = ax + u * t - X, dy = ay + v * t - Y, d = dx * dx + dy * dy;
      if (d < best) { best = d; far = Math.sqrt(d); r = { e, j, x: X + dx, y: Y + dy }; } ax = bx; ay = by;
    }
  }
  const s = shape(r.e); let a = 0, b = 0; for (let i = 1; i < s.length; i++) { const l = Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); b += l; if (i <= r.j) a += l; } a += Math.hypot(r.x - s[r.j][0], r.y - s[r.j][1]);
  return { ...r, f: b ? clamp(a / b, 0, 1) : 0, off: Math.sqrt(best), X, Y };
}
// Shortest walks from a snapped point to everywhere within reach (metres).
function tree(p, reach) {
  const D = new Float32Array(N.n).fill(1e9), L = new Float32Array(N.n), from = new Int32Array(N.n).fill(-1), hk = [], hv = [];
  const push = (k, v) => { let i = hk.length; hk.push(k); hv.push(v); while (i) { const q = (i - 1) >> 1; if (hk[q] <= k) break; hk[i] = hk[q]; hv[i] = hv[q]; i = q; } hk[i] = k; hv[i] = v; };
  const pop = () => { const v = hv[0], k = hk.pop(), w = hv.pop(), n = hk.length; if (n) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && hk[c + 1] < hk[c]) c++; if (hk[c] >= k) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } hk[i] = k; hv[i] = w; } return v; };
  const seed = (v, f) => { const d = N.cost[p.e] * f + p.off; if (d < D[v]) { D[v] = d; L[v] = N.len[p.e] * f + p.off; push(d, v); } }; seed(N.ev[p.e * 2], p.f); seed(N.ev[p.e * 2 + 1], 1 - p.f);
  const done = new Uint8Array(N.n);
  while (hk.length) { const u = pop(); if (done[u]) continue; done[u] = 1; if (D[u] > reach) break;
    for (let i = N.deg[u]; i < N.deg[u + 1]; i++) { const e = N.adj[i], v = N.ev[e * 2] === u ? N.ev[e * 2 + 1] : N.ev[e * 2], d = D[u] + N.cost[e]; if (d < D[v]) { D[v] = d; L[v] = L[u] + N.len[e]; from[v] = e; push(d, v); } } }
  return { p, D, L, from };
}
function reachOf(T, q) {                            // walk from the root of T to the snapped point q: { d: weighted, m: metres, v: last node }
  if (T.p.e === q.e) { const m = Math.abs(T.p.f - q.f) * N.len[q.e] + T.p.off + q.off; return { d: m, m, v: -1 }; }
  const a = N.ev[q.e * 2], b = N.ev[q.e * 2 + 1], da = T.D[a] + N.cost[q.e] * q.f, db = T.D[b] + N.cost[q.e] * (1 - q.f);
  return da <= db ? { d: da + q.off, m: T.L[a] + N.len[q.e] * q.f + q.off, v: a } : { d: db + q.off, m: T.L[b] + N.len[q.e] * (1 - q.f) + q.off, v: b };
}
function part(e, f, g) {                            // piece of an edge between two shares of its length, in that direction
  const s = shape(e), d = [0]; for (let i = 1; i < s.length; i++) d.push(d[i - 1] + Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]));
  const l = d.at(-1), lo = Math.min(f, g) * l, hi = Math.max(f, g) * l, at = z => { let i = 1; while (i < d.length - 1 && d[i] < z) i++; const t = (z - d[i - 1]) / (d[i] - d[i - 1] || 1); return [s[i - 1][0] + (s[i][0] - s[i - 1][0]) * t, s[i - 1][1] + (s[i][1] - s[i - 1][1]) * t]; };
  const o = [at(lo), ...s.filter((_, i) => d[i] > lo + .01 && d[i] < hi - .01), at(hi)]; return f <= g ? o : o.reverse();
}
function line(T, q) {                               // the walk itself, as [lon, lat] points
  const r = reachOf(T, q), out = []; if (r.v < 0) out.push(part(q.e, T.p.f, q.f)); else {
    out.push(part(q.e, r.v === N.ev[q.e * 2] ? 0 : 1, q.f)); let v = r.v;
    while (T.from[v] >= 0) { const e = T.from[v], u = N.ev[e * 2] === v ? N.ev[e * 2 + 1] : N.ev[e * 2]; out.push(part(e, N.ev[e * 2] === u ? 0 : 1, N.ev[e * 2] === u ? 1 : 0)); v = u; }
    out.push(part(T.p.e, T.p.f, v === N.ev[T.p.e * 2] ? 0 : 1)); out.reverse(); }
  return [[T.p.X, T.p.Y], ...out.flat(), [q.X, q.Y]].map(([x, y]) => toLngLat(x, y));
}

// Every platform: one per tram line and stop, one per station, and the airport bus stop. Links are walks between nearby platforms.
let stops = null;
const atAirport = q => Math.hypot(q.X - stops.at(-1).q.X, q.Y - stops.at(-1).q.Y) < 1500;
function platforms() {
  if (stops) return stops; stops = [];
  for (const r of paths().tram) if (!r.dir) for (const s of r.stops) { const p = r.path.at(s.s); stops.push({ mode: 'tram', line: r.line, n: s.n, at: toLngLat(p.x, p.y) }); }
  for (const [n, at] of Object.entries(STATIONS)) stops.push({ mode: 'train', n, at }); stops.push({ mode: 'bus', n: 'Rabat Agdal', at: STATIONS['Rabat Agdal'] }, { mode: 'bus', n: 'airport', at: AIRPORT });
  stops.forEach((s, i) => { s.i = i; s.q = snap(s.at); s.links = []; });
  for (const s of stops) { const near = stops.filter(o => o !== s && Math.hypot(o.q.X - s.q.X, o.q.Y - s.q.Y) < 700); if (!near.length) continue; const T = tree(s.q, 1100);
    for (const o of near) { const w = s.mode === 'tram' && o.mode === 'tram' && s.n === o.n ? { d: 0, m: 0 } : reachOf(T, o.q); if (w.d < 1000) s.links.push([o, w.m]); } }
  return stops;
}
const walk = m => m / PACE, weigh = m => walk(m) * 1.35 + Math.max(0, m - 1200) / PACE;       // long walks at either end count double
// Rides that start at platform p at time t (seconds of the day): [platform, ride].
function rides(p, t, wd, only) {
  const out = [], find = (mode, n, l) => stops.find(s => s.mode === mode && s.n === n && s.line === l);
  if (p.mode === 'tram') { const [a, b] = hours(p.line); for (const r of paths().tram) { if (r.line !== p.line) continue; const i = r.stops.findIndex(s => s.n === p.n), S = r.stops[i], ready = Math.max(t, a + S.arr); if (t > b + S.arr || ready > t + 1800) continue; const gap = every(p.line, ready, wd), dep = ready + gap / 2;
    for (let j = i + 1; j < r.stops.length; j++) { const e = r.stops[j]; out.push([find('tram', e.n, p.line), { mode: 'tram', line: p.line, to: r.to, dep, arr: dep + e.arr - S.dep, count: j - i, gap, path: r.path, s0: S.s, s1: e.s }]); } } }
  else if (p.mode === 'train' && only !== 'tram') { const { trains, shapes } = paths();
    for (const r of trains) { const lent = wd === 4 && !(r.d >> 4 & 1) && r.d >> 3 & 1 && r.r !== 'Al Atlas'; if (!(r.d >> wd & 1) && !lent) continue;   // the timetable copy has no TNR or regular Al Boraq on Fridays: Thursday's times stand in, and the guide says so
      const i = r.k.findIndex(k => k[3] === p.n); if (i < 0 || r.k[i][1] < t + BOARD || r.k[i][1] > t + 5400) continue;
      for (let j = i + 1; j < r.k.length; j++) { const o = find('train', r.k[j][3]); if (o) out.push([o, { mode: 'train', lent, line: r.r, to: r.to, dep: r.k[i][1], arr: r.k[j][0], wait: r.k[i][1] - t, count: j - i, path: shapes[r.s], s0: r.k[i][2], s1: r.k[j][2] }]); } } }
  else if (p.mode === 'bus') { const o = stops.find(s => s.mode === 'bus' && s !== p); const dep = buses(p.n, wd).find(d => d >= t + BOARD && d < t + 7200); if (dep) out.push([o, { mode: 'bus', to: o.n, dep, arr: dep + BUS.ride, wait: dep - t, count: 1 }]); }
  return out;
}
const slice = (path, a, b) => { const o = [], p = {}, n = Math.max(2, Math.ceil(Math.abs(b - a) / 25)); for (let i = 0; i <= n; i++) { path.at(a + (b - a) * i / n, p); o.push(toLngLat(p.x, p.y)); } return o; };
function transit(A, B, from, to, t0, wd, only) {
  const S = platforms(), reach = (T, s) => s.n === 'airport' && atAirport(T.p) ? { d: 60, m: 60, near: true } : reachOf(T, s.q), lab = S.map(s => { const w = reach(A, s); return w.m < 2600 ? { t: t0 + walk(w.m), c: weigh(w.m), w: w.m } : null; }), done = new Set();
  for (;;) {
    let u = null; for (const s of S) if (lab[s.i] && !done.has(s) && (!u || lab[s.i].c < lab[u.i].c)) u = s; if (!u) break; done.add(u); const L = lab[u.i];
    const put = (o, t, c, x) => { if (o && !done.has(o) && (!lab[o.i] || c < lab[o.i].c)) lab[o.i] = { t, c, prev: u, ...x }; };
    if (!L.ride) for (const [o, r] of rides(u, L.t, wd, only)) put(o, r.arr, L.c + r.arr - L.t + (r.arr - r.dep) * .15 + 240, { ride: r });
    if (L.ride) { for (const [o, m] of u.links) put(o, L.t + walk(m) + 60, L.c + walk(m) * 1.35 + 60, { w: m }); }
  }
  let best = null; for (const s of S) { const L = lab[s.i]; if (!L?.ride) continue; const w = reach(B, s); if (w.m > 2600) continue; const c = L.c + weigh(w.m); if (!best || c < best.c) best = { c, s, w, t: L.t + walk(w.m) }; }
  if (!best) return null;
  const steps = [{ mode: 'walk', m: best.w.m, from: best.s, to: null, geo: best.w.near ? null : line(B, best.s.q).reverse() }]; let s = best.s;
  for (;;) { const L = lab[s.i]; if (L.ride) { steps.unshift({ ...L.ride, dir: L.ride.to, from: L.prev, to: s, geo: L.ride.path ? slice(L.ride.path, L.ride.s0, L.ride.s1) : null}); s = L.prev; } else if (L.prev) { if (L.w > 30) steps.unshift({ mode: 'walk', m: L.w, from: L.prev, to: s, geo: line(tree(L.prev.q, 1100), s.q) }); s = L.prev; } else { steps.unshift({ mode: 'walk', m: L.w, from: null, to: s, geo: s.n === 'airport' ? null : line(A, s.q) }); break; } }
  const list = steps.filter(x => x.mode !== 'walk' || x.m > 25), foot = list.reduce((a, x) => a + (x.mode === 'walk' ? x.m : 0), 0), mid = list.filter(x => x.mode !== 'walk');
  return { kind: mid.map(x => x.mode).filter((m, i, a) => a.indexOf(m) === i).join('+'), secs: best.t - t0, foot, steps: list };
}
// from and to: [lon, lat]; ms: the earliest moment to leave. Returns the sensible options, first to arrive first. Each has go (when to leave) and end, in ms.
// If nothing useful runs then, it looks up to a day ahead for the first ride (later: true). none: true when no line gets you closer at any hour.
export function plan(from, to, ms) {
  const a = snap(from), b = snap(to), A = tree(a, 1e9), B = tree(b, 1e9), w = reachOf(A, b), air = p => platforms() && atAirport(p);
  const foot = { kind: 'walk', secs: walk(w.m), foot: w.m, go: ms, end: ms + walk(w.m) * 1e3, steps: [{ mode: 'walk', m: w.m, from: null, to: null, geo: line(A, b) }] };
  const ride = (at, only) => { const r = transit(A, B, from, to, secOfDay(at), weekday(at), only); return r && r.foot < w.m * .85 ? { ...r, go: at, end: at + r.secs * 1e3 } : null; };
  const best = (at, only) => {                      // the same arrival with the latest start, so nobody stands waiting for an hour
    const r = ride(at, only); if (!r) return null; let spare = r.steps.reduce((s, x) => s + (x.wait ? x.wait - BOARD - 30 : 0), 0);
    for (; spare > 240; spare -= 240) { const q = dayStart(at + spare * 1e3) === dayStart(at) && ride(at + spare * 1e3, only); if (q && q.end <= r.end + 6e4 && q.kind === r.kind) return q; } return r; };
  // Airport bus plus a petit taxi: late flights land when no tram or train meets the bus. Taxi times are a guess at 20 km/h and 5 minutes to find one.
  const cab = t => {
    const out = air(a), S = platforms(), hub = S.find(s => s.mode === 'bus' && s.n !== 'airport'), port = S.at(-1); if (!out && !air(b)) return null;
    const m = reachOf(out ? B : A, hub.q).m, drive = 300 + m / 5.6, day = dayStart(t), T = secOfDay(t); if (m < 1200) return null;
    const dep = buses(out ? 'airport' : hub.n, weekday(t)).find(d => d >= T + BOARD + (out ? 0 : drive) && d < T + 7200); if (!dep) return null;
    const taxi = { mode: 'taxi', m, from: out ? hub : null, to: out ? null : hub, geo: null }, bus = { mode: 'bus', to: out ? hub : port, from: out ? port : hub, dep, arr: dep + BUS.ride, wait: BOARD, count: 1, geo: null };
    const s0 = dep - BOARD - (out ? 0 : drive), s1 = dep + BUS.ride + (out ? drive : 0); return { kind: out ? 'bus+taxi' : 'taxi+bus', secs: s1 - s0, foot: 0, go: day + s0 * 1e3, end: day + s1 * 1e3, steps: out ? [bus, taxi] : [taxi, bus] }; };
  const taxi = { kind: 'taxi', secs: 300 + w.m / 5.6, foot: 0, go: ms, end: ms + (300 + w.m / 5.6) * 1e3, steps: [{ mode: 'taxi', m: w.m, from: null, to: null, geo: null }] };
  const at = t => { const o = []; for (const r of [best(t), best(t, 'tram'), cab(t)]) if (r && !o.some(x => x.kind === r.kind)) o.push(r); return o; };
  let all = at(ms), later = false, none = false; if (!all.length && foot.secs > 900) { for (let k = 1; k <= 48 && !all.length; k++) all = at(ms + k * 18e5); later = all.length > 0; none = !later && foot.secs > 1800; }
  const out = all.filter(r => r.secs < foot.secs * 1.15); if (!out.length) later = false; if (w.m < 5500) out.push(foot);
  if (!air(a) && !air(b) && foot.secs > 1800 && (later || !out.some(o => o !== foot))) out.push(taxi);          // a long walk is no answer by itself, least of all at night
  const rank = o => o === foot && later && foot.secs > 2400 ? Infinity : o.end;
  return { options: out.sort((p, q) => rank(p) - rank(q)), later, none, metres: w.m, far: [a, b].some(p => p.off > 400 && !air(p)), airport: air(a) || air(b) };
}
// The closest tram stops and stations on foot, nearest first.
export function nearby(at, n = 3) { const T = tree(snap(at), 4500), seen = new Set(); return platforms().filter(s => s.mode !== 'bus').map(s => ({ s, m: reachOf(T, s.q).m, d: reachOf(T, s.q).d })).filter(x => x.d < 4500).sort((a, b) => a.m - b.m).filter(x => { const k = x.s.mode + x.s.n; return !seen.has(k) && seen.add(k); }).slice(0, n); }
export const walks = at => { const T = tree(snap(at), 1500); return q => reachOf(T, q).m; };
export const minutes = m => Math.max(1, Math.round(walk(m) / 60));
