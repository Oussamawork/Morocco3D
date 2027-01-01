// The promenade on the Rabat bank of the Bouregreg, from the medina past the Hassan II bridge and the Grand Theatre: paving, edge stones, lamps and benches on the real ground.
// Mapped (OpenStreetMap, ODbL, see build/promenade.py): where the paths run; the two western ones are mapped as lit. Assumed: paving, width, edge stones and the place of each lamp and bench,
// which have the shape of those in Hassan II Park. Left out, because nobody could say where they stand: railings, the wooden footbridge and the pavilion of 2026.
import * as THREE from 'three';
import { U } from './city.js';
import { toLocal } from './geo.js';
import { readEarth, earth } from './streets.js';
import { level } from './closeups.js';
import { GROUND, TIME, KIT, crowd, felled, soil } from './park-kit.js';
import { AT, PLAN as D } from './promenade-plan.js';

const [OX, OY] = toLocal(...AT), F32 = THREE.Float32BufferAttribute, PI = Math.PI;
const LINES = D.line.map(([w, r]) => { const p = []; let x = 0, y = 0; for (let i = 0; i < r.length; i += 2) p.push([(x += r[i]) / 10 + OX, (y += r[i + 1]) / 10 + OY]); return { w, p }; });
const rows = l => Array.from({ length: l.length / 3 }, (_, i) => [l[i * 3] / 10 + OX, l[i * 3 + 1] / 10 + OY, l[i * 3 + 2] / 100]);

// points every few metres with the direction across, so that the strip bends smoothly and follows the ground
function steps({ p, w }) {
  const o = []; for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let j = 0; j < n; j++) o.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); } o.push(p.at(-1));
  return o.map(([x, y], i) => { const a = o[Math.max(0, i - 1)], b = o[Math.min(o.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x, y, nx: -(b[1] - a[1]) / l, ny: (b[0] - a[0]) / l, w }; });
}
function sheet(L) {
  const P = [], K = [], I = [];
  for (const s of L) { const band = (u, v, kind, pull, up) => { s.forEach((q, i) => { const b = P.length / 3; for (const t of [u, v]) { const x = q.x + q.nx * t, y = q.y + q.ny * t; P.push(x, y, earth(x, y) + up); K.push(kind, pull); } if (i) I.push(b - 2, b - 1, b, b, b - 1, b + 1); }); }, w = s[0].w;
    band(-w, 0, 0, 1.8, .26); band(0, w, 0, 1.8, .26); for (const e of [-w, w]) band(e - .14, e + .14, 7, 1.9, .28); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new F32(P, 3)); g.setAttribute('kind', new F32(K, 2)); g.setAttribute('field', new F32(new Float32Array(P.length / 3 * 4), 4)); g.setIndex(I); const m = new THREE.Mesh(g, GROUND()); m.frustumCulled = false; m.renderOrder = -.61; return m;
}

export async function takeOver(city) {
  const all = LINES.flatMap(l => l.p), X = all.map(p => p[0]), Y = all.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); if (!await readEarth(level, x0 - 20, y0 - 20, x1 + 20, y1 + 20)) throw new Error('no heights');
  const S = LINES.map(steps), g = new THREE.Group(), fine = new THREE.Group(), casts = new THREE.Group(), many = crowd(fine, casts), on = ([x, y, a]) => [x, y, earth(x, y) + .26, a]; const lamps = rows(D.lamp).map(on);
  g.add(sheet(S), fine); many(KIT.lamp(), lamps); many(KIT.bench(), rows(D.bench).map(on)); soil(city, earth); city.scene.add(g, casts); for (const q of [g, casts]) { q.visible = false; q.traverse(o => { o.matrixAutoUpdate = false; }); }
  const flat = S.flat(), seen = new WeakSet(), bad = (x, y) => flat.some(q => Math.abs(q.x - x) < 7 && Math.abs(q.y - y) < 7 && Math.abs((x - q.x) * q.nx + (y - q.y) * q.ny) < q.w + .5 && Math.abs((x - q.x) * q.ny - (y - q.y) * q.nx) < 3.5), BALL = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, 5), Math.hypot(x1 - x0, y1 - y0) / 2 + 20); let told = null;
  // each piece tells the night which street lamps give way, and where its own stand
  const owned = S.map(s => { const side = k => s.map(q => [q.x + q.nx * k, q.y + q.ny * k]), edge = [...side(4), ...side(-4).reverse()]; return { edge, lit: lamps.filter(l => s.some(q => Math.hypot(q.x - l[0], q.y - l[1]) < 5)).flatMap(([x, y, z]) => [x, y, z + 4.6, 0, 0, 3, 1]) }; });
  city.closeups.push({ update: () => {
    const e = city.eye, d = Math.hypot(Math.max(0, x0 - e.x, e.x - x1), Math.max(0, y0 - e.y, e.y - y1), e.z), v = city.map.getZoom() > 13.5 && d < 2600 * city.q.lod && city.frustum.intersectsSphere(BALL); g.visible = v; fine.visible = d < 1100 * city.q.lod; casts.visible = v && fine.visible && city.city.shadows && U.shade.value > .03; if (v) TIME.value = performance.now() / 1000 % 3600;
    if (city.woods) felled(city.woods, seen, c => c.x > x0 - 400 && c.x < x1 + 400 && c.y > y0 - 400 && c.y < y1 + 400, bad);
    if (city.nightly && told !== city.nightly) { told = city.nightly; owned.forEach((o, i) => told.setLamps('promenade' + i, o.edge, o.lit)); }
  } });
}
