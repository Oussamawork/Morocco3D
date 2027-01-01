// Live feeds, always through our own server so sources are asked once for all visitors.
import { toLocal, toLngLat, ground, clamp } from './geo.js';
import { live } from './scene.js';
export const status = { flights: { ok: null, at: 0 }, weather: { ok: null, at: 0 } };
const planes = new Map(); let wx = null; export let every = 8;   // seconds between questions, set by the server

export async function pollFlights() {
  try {
    const r = await fetch('api/flights'); if (!r.ok) throw new Error(r.status);
    const d = await r.json(), now = Date.now(), lag = clamp(now - d.at, 0, 24e4), seen = new Set();
    for (const a of d.ac) {
      seen.add(a.hex); const [x, y] = toLocal(a.lon, a.lat), gz = ground(a.lon, a.lat), g = a.alt === 0 ? gz : Math.max(a.alt * .3048, gz + 20); let p = planes.get(a.hex);
      const fresh = { ...a, id: a.hex, kind: 'flight', mx: x, my: y, mz: g, gz, v: (a.gs || 0) * .5144, vz: (a.vr || 0) * .00508, hdg: a.track ?? p?.hdg ?? 0, big: /^(A3[345678]|B7[4678])/.test(a.type || ''), t: now - lag - (a.seen || 0) * 1000 };
      if (!p) { p = { ...fresh, trail: [], x, y, z: g, shown: fresh.hdg, roll: 0, ex: 0, ey: 0, ez: 0 }; planes.set(a.hex, p); }
      else { const e = predict(p, now); Object.assign(p, fresh); const f = predict(p, now); p.ex = e.x - f.x; p.ey = e.y - f.y; p.ez = e.z - f.z; p.et = now; if (Math.hypot(p.ex, p.ey) > 4000) p.ex = p.ey = p.ez = 0; }
      const q = p.trail.at(-1); if (!q || Math.hypot(q[0] - x, q[1] - y) > 150) { p.trail.push([x, y, g]); if (p.trail.length > 120) p.trail.shift(); }
    }
    for (const [k, p] of planes) if (!seen.has(k) && now - p.t > 9e4) planes.delete(k);
    status.flights = { ok: true, at: d.at || now }; every = d.every || 8;
  } catch (e) { status.flights = { ok: false, at: status.flights.at }; }
}
// Reports can be five minutes apart: a plane flies on straight ahead until the next one. One that comes down is not drawn past the point where it would touch the ground, because nobody knows whether it landed or turned.
const gone = (p, now) => { const t = (now - p.t) / 1000; return t > 400 || p.alt && p.mz - p.gz <= 30 && p.v > 15 && p.vz < .5 && t > 20 || p.mz - p.gz > 30 && p.vz < -.5 && p.mz + p.vz * t < p.gz - 15; };
function predict(p, now) { const t = clamp((now - p.t) / 1000, 0, p.alt ? 330 : 15), a = (90 - p.hdg) * Math.PI / 180; return { x: p.mx + Math.cos(a) * p.v * t, y: p.my + Math.sin(a) * p.v * t, z: Math.max(p.gz || 0, p.mz + p.vz * t) }; }
let before = 0;
export function movePlanes(isLive, sel) {
  const now = Date.now(), dt = clamp((now - before) / 1000, 0, .2); before = now; live.planes.length = 0; if (!isLive) return;
  for (const p of planes.values()) { if (gone(p, now)) continue; const f = predict(p, now), k = p.et ? Math.exp(-(now - p.et) / 1500) : 0; p.x = f.x + p.ex * k; p.y = f.y + p.ey * k; p.z = f.z + p.ez * k; p.sel = p.id === sel; if (p.sel && p.alt) p.gz = ground(...toLngLat(p.x, p.y));
    const turn = ((p.hdg - p.shown) % 360 + 540) % 360 - 180, rate = clamp(turn * .5, -3, 3); p.shown += rate * dt; p.roll += ((p.alt && p.v > 30 ? clamp(rate * .15, -.42, .42) : 0) - p.roll) * (1 - Math.exp(-dt * 1.5));   // turns gently and leans into the turn
    live.planes.push(p); }
}

export async function pollWeather() {
  try { const r = await fetch('api/weather'); if (!r.ok) throw new Error(r.status); wx = await r.json(); status.weather = { ok: true, at: wx.at }; }
  catch (e) { status.weather = { ok: false, at: status.weather.at }; }
}
export function weatherAt(ms) {
  if (!wx) return null; const out = {};
  for (const [part, h] of Object.entries(wx.hourly)) { const t0 = h.t0, i = (ms / 1000 - t0) / 3600, a = Math.floor(i), f = i - a; for (const [k, v] of Object.entries(h.v)) { const p = v[a], q = v[a + 1]; out[k] = p == null ? null : q == null || /dir|code/.test(k) ? p : p + (q - p) * f; } }
  return out;
}
