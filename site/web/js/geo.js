// Shared geometry: local metres around Rabat, terrain heights, sun position, time.
import { grab, inflate } from './packs.js';
export const ORIGIN = [-6.83, 34.022];
const R = 6378137 * Math.PI;
const mercX = lon => lon / 180 * R;
const mercY = lat => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / Math.PI * R;
const OX = mercX(ORIGIN[0]), OY = mercY(ORIGIN[1]);
export const SHRINK = Math.cos(ORIGIN[1] * Math.PI / 180);
export const toLocal = (lon, lat) => [(mercX(lon) - OX) * SHRINK, (mercY(lat) - OY) * SHRINK];
export const toLngLat = (x, y) => {
  const X = x / SHRINK + OX, Y = y / SHRINK + OY;
  return [X / R * 180, Math.atan(Math.exp(Y / R * Math.PI)) * 360 / Math.PI - 90];
};

let grid = null;
const G = { w: 720, h: 560, W: -7.05, E: -6.62, N: 34.15, S: 33.86 };
export async function loadGround() {
  const b = new Uint8Array(await inflate(await (await grab('guide/ground-heights.bin')).arrayBuffer())), n = G.w * G.h, g = new Uint16Array(n);      // made by build/heights-pack.py: differences to the neighbours, low bytes first
  for (let i = 0, k = 0; i < G.h; i++) for (let j = 0, left = 0; j < G.w; j++, k++) { const z = b[k] | b[k + n] << 8; left += z >> 1 ^ -(z & 1); g[k] = left + (i ? g[k - G.w] : 0); }
  grid = g;
}
export function ground(lon, lat) {
  if (!grid) return 0;
  const u = (lon - G.W) / (G.E - G.W) * G.w - .5, v = (G.N - lat) / (G.N - G.S) * G.h - .5;
  if (u < 0 || v < 0 || u >= G.w - 1 || v >= G.h - 1) return 0;
  const i = v | 0, j = u | 0, a = v - i, b = u - j, k = i * G.w + j;
  return ((grid[k] * (1 - b) + grid[k + 1] * b) * (1 - a) + (grid[k + G.w] * (1 - b) + grid[k + G.w + 1] * b) * a) / 10;
}

// A polyline in local metres that can be sampled by distance.
export class Path {
  constructor(coords) {
    this.p = coords.map(c => { const [x, y] = toLocal(c[0], c[1]); return [x, y, c[2] || 0]; });
    this.d = [0];
    // Distances use the same flat projection as the build scripts, so stops land where they should.
    for (let i = 1; i < coords.length; i++) this.d.push(this.d[i - 1] + Math.hypot((coords[i][0] - coords[i - 1][0]) * 92300, (coords[i][1] - coords[i - 1][1]) * 110900));
    this.length = this.d[this.d.length - 1];
  }
  at(s, out = {}) {
    s = Math.max(0, Math.min(this.length, s));
    let a = 0, b = this.d.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (this.d[m] <= s) a = m; else b = m; }
    const l = this.d[b] - this.d[a] || 1, t = (s - this.d[a]) / l, p = this.p[a], q = this.p[b];
    out.x = p[0] + (q[0] - p[0]) * t; out.y = p[1] + (q[1] - p[1]) * t; out.z = p[2] + (q[2] - p[2]) * t;
    out.dx = (q[0] - p[0]) / l; out.dy = (q[1] - p[1]) / l; out.dz = (q[2] - p[2]) / l;
    return out;
  }
  near(x, y) {                                      // distance along the line of the point closest to x, y
    const P = this.p; let best = 1e18, s = 0, x0 = P[0][0], y0 = P[0][1];      // asked thousands of times while the map starts, so without square roots and new lists
    for (let i = 1; i < P.length; i++) {
      const q = P[i], x1 = q[0], y1 = q[1], u = x1 - x0, v = y1 - y0, l = u * u + v * v; let t = ((x - x0) * u + (y - y0) * v) / (l || 1); t = t < 0 ? 0 : t > 1 ? 1 : t;
      const e = x0 + u * t - x, f = y0 + v * t - y, d = e * e + f * f; if (d < best) { best = d; s = this.d[i - 1] + (this.d[i] - this.d[i - 1]) * t; } x0 = x1; y0 = y1;
    }
    return s;
  }
}

// Sun position (NOAA short form). Returns degrees: altitude above the horizon, azimuth from north.
export function sun(ms, lat = ORIGIN[1], lon = ORIGIN[0]) {
  const r = Math.PI / 180, d = ms / 864e5 - 10957.5;
  const g = (357.529 + .98560028 * d) * r, L = (280.459 + .98564736 * d) * r + (1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * r;
  const e = (23.439 - 3.6e-7 * d) * r, dec = Math.asin(Math.sin(e) * Math.sin(L)), ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const H = ((280.46061837 + 360.98564736629 * d + lon) * r) - ra, f = lat * r;
  const alt = Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(f) - Math.sin(f) * Math.cos(H));
  return { alt: alt / r, az: (az / r + 360) % 360 };
}
export function sunTimes(dayStart) {
  let rise = null, set = null, prev = sun(dayStart).alt + .833;
  for (let m = 2; m <= 1440; m += 2) {
    const a = sun(dayStart + m * 6e4).alt + .833;
    if (prev < 0 && a >= 0) rise = dayStart + m * 6e4;
    if (prev >= 0 && a < 0) set = dayStart + m * 6e4;
    prev = a;
  }
  return { rise, set };
}

// Morocco has been on UTC all year round since September 2026. Browsers with an older time zone
// table still add an hour, so the clock here is UTC on purpose instead of 'Africa/Casablanca'.
export const DAY = 864e5;
export const dayStart = ms => Math.floor(ms / DAY) * DAY;
export const secOfDay = ms => (ms - dayStart(ms)) / 1000;
export const weekday = ms => (new Date(ms).getUTCDay() + 6) % 7;            // Monday = 0
export const hhmm = ms => new Date(ms).toISOString().slice(11, 16);
export const hhmmSec = s => { s = ((Math.round(s) % 86400) + 86400) % 86400; return String(s / 3600 | 0).padStart(2, '0') + ':' + String((s % 3600) / 60 | 0).padStart(2, '0'); };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
