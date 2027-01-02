// Walk mode: the city from eye height. W A S D or the arrow keys, or a thumb stick on a phone; drag to look around.
// Going straight on gets faster step by step, a turn slows down again. The Run button, or Shift, makes you run.
// Houses, walls, shop fronts and parked cars stop you. Leaving brings back the view you came from.
import * as THREE from 'three';
import { toLocal, toLngLat, clamp } from './geo.js';
import { getLang } from './i18n.js';
import { earth } from './streets.js';
import { deckTop } from './plages-far.js';
import { marinaTop } from './marina-far.js';
import { show } from './scene.js';
import { FLOOR } from './hassan.js';

const EYE = 1.68, BODY = .36, WALK = [3.6, 6.5], RUN = [8.5, 13], STEP = .15, RAD = Math.PI / 180, $ = id => document.getElementById(id);
const SAY = {
  en: { run: 'Run', stop: 'Stop walking', keys: [['W A S D', 'walk'], ['Drag', 'look around'], ['Shift', 'run'], ['Esc', 'stop']], stick: 'Move', none: 'You can only walk in Rabat and Salé.', wait: 'Getting the street ready' },
  fr: { run: 'Courir', stop: 'Quitter la marche', keys: [['Z Q S D', 'marcher'], ['Glisser', 'regarder'], ['Maj', 'courir'], ['Échap', 'quitter']], stick: 'Avancer', none: 'La marche est possible à Rabat et Salé.', wait: 'Préparation de la rue' },
  ar: { run: 'الجري', stop: 'إنهاء المشي', keys: [['W A S D', 'المشي'], ['اسحب', 'النظر حولك'], ['Shift', 'الجري'], ['Esc', 'إنهاء']], stick: 'تحرك', none: 'المشي ممكن في الرباط وسلا فقط.', wait: 'جار تجهيز الشارع' },
};
const CSS = `body.walking :is(#top,#tabs,#panel,#now,#card,#time,#dock,#busy,#b-walk){display:none!important}#walk{position:fixed;inset:0;z-index:9;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}#walk:active{cursor:grabbing}
#walk .w-top{position:absolute;inset-inline:14px;top:calc(14px + var(--safe-t));display:flex;justify-content:space-between;align-items:flex-start;gap:10px;pointer-events:none}#walk .w-n{background:var(--blue);border-radius:10px;padding:9px 14px;font-weight:600;line-height:1.25;max-width:62vw}#walk .w-n:empty{visibility:hidden}#walk .w-n small{display:block;font-weight:400;color:var(--soft);font-size:14px}
#walk .w-x{pointer-events:auto;background:#fff;color:var(--blue);font-weight:600;border-radius:10px;min-height:44px;padding:0 16px;margin-inline-start:auto;flex:none}
#walk .w-r{position:absolute;right:calc(26px + env(safe-area-inset-right,0px));bottom:calc(40px + var(--safe-b));min-width:84px;min-height:56px;padding:0 20px;border-radius:28px;background:var(--blue);color:#fff;font-weight:600;font-size:17px;border:2px solid #ffffff66;touch-action:manipulation}#walk .w-r[aria-pressed=true]{background:#fff;color:var(--blue);border-color:#fff}
#walk .w-k{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(26px + var(--safe-b));background:var(--blue);border-radius:10px;padding:10px 16px;display:flex;gap:16px;font-size:14px;white-space:nowrap;pointer-events:none;transition:opacity .8s}#walk .w-k b{background:#ffffff24;border-radius:5px;padding:2px 7px;margin-inline-end:7px;font-weight:600}
#walk .w-s{position:absolute;left:calc(26px + env(safe-area-inset-left,0px));bottom:calc(40px + var(--safe-b));width:124px;height:124px;border-radius:50%;background:#0c2a5799;border:2px solid #ffffff66;touch-action:none}#walk .w-s i{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px;border-radius:50%;background:#fff;box-shadow:0 2px 10px #0006}
@media(hover:hover) and (pointer:fine){#walk .w-r{bottom:calc(92px + var(--safe-b))}#walk .w-s{display:none}}@media(hover:none),(pointer:coarse){#walk .w-k{display:none}}`;

let W = null;
// app: what main.js shares. at: [lng, lat], otherwise the middle of the view
export async function enter(app, at, bearing) {
  if (W) return W; const { map, city } = app; if (!$('walkcss')) { const s = document.createElement('style'); s.id = 'walkcss'; s.textContent = CSS; document.head.append(s); }
  const say = SAY[getLang()] || SAY.en, c = at || map.getCenter().toArray(), streets = await city.lowDown(); const [x, y] = toLocal(...c); if (streets) { streets.first = { x, y }; map.triggerRepaint(); } await streets?.under(x, y);
  W = { goal: [x, y], x, y, z: 0, b: bearing ?? map.getBearing(), told: bearing != null, p: 88, keys: new Set(), stick: null, vx: 0, vy: 0, streets, city, map, app, say, grids: new Map(), named: 0, saved: { center: map.getCenter(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() } };
  if (streets) streets.first = W; const w = W; for (const h of HANDLERS) { w[h] = map[h].isEnabled(); map[h].disable(); } map.stop(); overlay(w);
  w.fov = map.getVerticalFieldOfView?.() ?? 36.87; w.max = [map.getMaxZoom(), map.getMaxPitch()]; map.setMaxPitch(120); map.setMaxZoom(25); map.setCenterClampedToGround(false); w.labels = LAB.map(l => [l, map.getLayoutProperty(l, 'visibility') || 'visible']); for (const l of LAB) map.setLayoutProperty(l, 'visibility', 'none');
  const e = city.eye; w.from = { x: e.x, y: e.y, z: e.z, b: w.saved.bearing, p: w.saved.pitch, f: w.fov }; app.walking = true; city.prep.onFoot(true); map.triggerRepaint();
  // come down first, then look for free ground: the street arrives while the camera is on its way
  const floor = () => ground(streets, w.x, w.y).z; w.z = Math.max(floor(), map.queryTerrainElevation(c) || 0); w.t0 = performance.now(); w.state = 'down'; return w;
}
const HANDLERS = ['dragPan', 'scrollZoom', 'dragRotate', 'touchZoomRotate', 'touchPitch', 'doubleClickZoom', 'keyboard', 'boxZoom'], LAB = ['l-road', 'l-hood', 'l-city'];
export function leave(now) {
  const w = W; if (!w || w.state === 'up') return; w.off?.(); w.box.remove(); document.body.classList.remove('walking'); w.from = { x: w.x, y: w.y, z: w.z + EYE, b: w.b, p: w.p, f: w.view };
  const s = w.saved, H = w.map.transform.height, D = H / 2 / Math.tan(w.fov * RAD / 2) / (H ? 512 * 2 ** s.zoom / 40075017 / Math.cos(s.center.lat * RAD) : 1), [cx, cy] = toLocal(s.center.lng, s.center.lat), g = Math.max(0, earth(cx, cy)); w.to = { x: cx - Math.sin(s.bearing * RAD) * Math.sin(s.pitch * RAD) * D, y: cy - Math.cos(s.bearing * RAD) * Math.sin(s.pitch * RAD) * D, z: g + Math.cos(s.pitch * RAD) * D, b: s.bearing, p: s.pitch, f: w.fov };
  w.t0 = performance.now(); w.state = 'up'; if (now || calm) done(w);
}
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
function done(w) {
  const { map, saved } = w; map.setVerticalFieldOfView?.(w.fov); map.setCenterClampedToGround(true); map.jumpTo(saved); map.setMaxPitch(w.max[1]); map.setMaxZoom(w.max[0]); for (const [l, v] of w.labels) map.setLayoutProperty(l, 'visibility', v); for (const h of HANDLERS) if (w[h]) map[h].enable(); if (w.streets) w.streets.first = null; W = null; w.app.walking = false; w.city.prep.onFoot(false); map.triggerRepaint();
}

function overlay(w) {
  document.body.classList.add('walking'); const o = w.box = document.createElement('div'); o.id = 'walk';
  o.innerHTML = `<div class="w-top"><div class="w-n" role="status"></div><button class="w-x"></button></div><div class="w-k">${w.say.keys.map(([k, v]) => `<span><b>${k}</b>${v}</span>`).join('')}</div><button class="w-r" aria-pressed="false"></button><div class="w-s" role="img" aria-label="${w.say.stick}"><i></i></div>`;
  o.querySelector('.w-x').textContent = w.say.stop; o.querySelector('.w-x').onclick = () => leave(); const rb = o.querySelector('.w-r'); rb.textContent = w.say.run; w.toggle = () => { w.run = !w.run; rb.setAttribute('aria-pressed', w.run); }; rb.onclick = () => { w.toggle(); rb.blur(); }; document.body.append(o); w.name = o.querySelector('.w-n'); w.name.textContent = w.say.wait; const k = o.querySelector('.w-k'); setTimeout(() => { k.style.opacity = 0; }, 14000);
  const stick = o.querySelector('.w-s'), knob = stick.firstElementChild; let sid = null, lid = null, lx = 0, ly = 0;
  const move = e => { const r = stick.getBoundingClientRect(); let dx = (e.clientX - r.left - r.width / 2) / 46, dy = (e.clientY - r.top - r.height / 2) / 46; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } knob.style.transform = `translate(${dx * 38}px,${dy * 38}px)`; w.stick = Math.min(l, 1) < .12 ? null : [dx, -dy, l]; };
  const down = e => { if (e.target.closest('button')) return; e.preventDefault(); o.setPointerCapture(e.pointerId); if (sid === null && e.target.closest('.w-s')) { sid = e.pointerId; move(e); } else if (lid === null) { lid = e.pointerId; lx = e.clientX; ly = e.clientY; } };
  const drag = e => { if (e.pointerId === sid) move(e); else if (e.pointerId === lid) { const s = (w.view || 60) / innerHeight * 1.25; w.b -= (e.clientX - lx) * s; w.p = clamp(w.p + (e.clientY - ly) * s, 48, 118); lx = e.clientX; ly = e.clientY; } };
  const up = e => { if (e.pointerId === sid) { sid = null; w.stick = null; knob.style.transform = ''; } if (e.pointerId === lid) lid = null; };
  o.addEventListener('pointerdown', down); o.addEventListener('pointermove', drag); o.addEventListener('pointerup', up); o.addEventListener('pointercancel', up); o.addEventListener('contextmenu', e => e.preventDefault());
  const kd = e => { if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); leave(); } else if (/^(Key[WASDQE]|Arrow\w+|Shift\w+)$/.test(e.code) && !e.metaKey && !e.ctrlKey && !e.altKey) { w.keys.add(e.code.replace('Right', e.code.startsWith('Shift') ? '' : 'Right').replace('ShiftLeft', 'Shift')); e.preventDefault(); } }, ku = e => { w.keys.delete(e.code.replace('Right', e.code.startsWith('Shift') ? '' : 'Right').replace('ShiftLeft', 'Shift')); }, blur = () => w.keys.clear();
  addEventListener('keydown', kd, true); addEventListener('keyup', ku, true); addEventListener('blur', blur); w.off = () => { removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); removeEventListener('blur', blur); };
}

// --- what stops you: outlines in a grid of 12 m, made once per map tile and street square
const CELL = 12, key = (x, y) => Math.floor(x / CELL) * 1e5 + Math.floor(y / CELL);
const drop = (g, a, b, c, d, top) => { const n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / CELL * 2)); let last; for (let i = 0; i <= n; i++) { const k = key(a + (c - a) * i / n, b + (d - b) * i / n); if (k === last) continue; last = k; const l = g.get(k); l ? l.push([a, b, c, d, top]) : g.set(k, [[a, b, c, d, top]]); } };
const box = (g, x, y, a, l, w) => { const c = Math.cos(a), s = Math.sin(a), p = [[-l, -w], [l, -w], [l, w], [-l, w]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]); p.forEach((q, i) => drop(g, ...q, ...p[(i + 1) % 4])); };
let pillars = null;       // the columns of the unfinished mosque
function grids(w) {
  const out = []; if (Math.hypot(w.x - FLOOR.tower[0], w.y - FLOOR.tower[1]) < 500) { if (!pillars) { pillars = new Map(); for (const [x, y] of FLOOR.columns()) box(pillars, x, y, .45, .8, .8); box(pillars, ...FLOOR.tower, .45, 8.1, 8.1); for (const f of [-21, 21]) for (const t of [0, .785]) box(pillars, ...FLOOR.from(f, 160), .45 + t, 4.2, 4.2); } out.push(pillars); } for (const t of w.city.city.tiles.values()) { if (!t.g || Math.hypot(t.org[0] - w.x, t.org[1] - w.y) > 1700) continue; let g = w.grids.get(t); if (!g) { g = new Map(); const { B, V, Rr } = t.pick; let q = 0, v = 0; for (let b = 0; b < t.n; b++) for (let r = B[b * 5]; r--; q++) { const n = Rr[q]; if (B[b * 5 + 3] > 0) for (let i = 0; i < n; i++) { const a = v + i, c = v + (i + 1) % n; drop(g, V[a * 2] / 10 + t.org[0], V[a * 2 + 1] / 10 + t.org[1], V[c * 2] / 10 + t.org[0], V[c * 2 + 1] / 10 + t.org[1], (B[b * 5 + 2] + B[b * 5 + 3]) / 10); } v += n; } w.grids.set(t, g); } out.push(g); }
  for (const c of w.streets?.cells.values() || []) { if (!c.g || Math.hypot(c.x - w.x, c.y - w.y) > 420) continue; let g = w.grids.get(c); if (!g) { g = new Map(); for (const q of c.cars) box(g, q[0], q[1], q[3], 2.1, .85); if (c.fronts) { const [a, s] = c.fronts; for (let i = 0; i < a.length; i += 4) box(g, a[i], a[i + 1], a[i + 3], s[i] / 2, s[i + 1] / 2); } for (const e of c.walls || []) box(g, ...e, .17); w.grids.set(c, g); } out.push(g); }
  return out;
}
const around = function* (G, x, y) { for (const g of G) for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const l = g.get(key(x + i * CELL, y + j * CELL)); if (l) yield* l; } };
// inside a house? counts outlines crossed on the way east, tile by tile
function inside(w, x, y) {
  for (const t of w.city.city.tiles.values()) { if (!t.g || Math.hypot(t.org[0] - x, t.org[1] - y) > 1700) continue; const { B, V, Rr, offs } = t.pick, X = (x - t.org[0]) * 10, Y = (y - t.org[1]) * 10; let q = 0; for (let b = 0; b < t.n; b++) { const n = Rr[q]; q += B[b * 5]; const v = offs[b]; if (B[b * 5 + 3] < 0 || Math.abs(V[v * 2] - X) > 2600 || Math.abs(V[v * 2 + 1] - Y) > 2600) continue; let c = false; for (let i = 0, j = n - 1; i < n; j = i++) { const yi = V[(v + i) * 2 + 1], yj = V[(v + j) * 2 + 1]; if (yi > Y !== yj > Y) { const xi = V[(v + i) * 2], xj = V[(v + j) * 2]; if (X < (xj - xi) * (Y - yi) / (yj - yi) + xi) c = !c; } } if (c) return true; } }
  return false;
}
// monuments, gates and ramparts are asked with a ray, because they have arches to walk through
function solids(w) {
  if (performance.now() - (w.solidAt || 0) < 700) return w.solid; w.solidAt = performance.now(); const o = [], seen = g => { for (let p = g; p; p = p.parent) if (!p.visible) return false; return true; }, add = g => g?.traverse(m => { if (m.isMesh && m.geometry.attributes.position && !m.geometry.isInstancedBufferGeometry && !(m.material.transparent && !m.material.depthWrite) && seen(m) && !/^columns|shade$/.test(m.name)) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); o.push(m); } });
  for (const l of w.city.marks) if (l.body && Math.hypot(l.x - w.x, l.y - w.y) < Math.max(420, (l.ball || 0) + 40)) add(l.body); for (const c of w.city.closeups || []) if (c.body) add(c.body); if (w.city.old) for (const g of w.city.old) add(g); w.city.scene.traverse(g => { if (g.userData.solid) add(g); }); return w.solid = o;
}
// Their triangles go into a grid of 6 m, one object at a time while you walk, so that a ray looks at a few dozen of them instead of all.
const FIELD = 6, A = new THREE.Vector3(), M = new THREE.Matrix4(), ball = new THREE.Sphere();
function* sort(m) {
  const g = m.geometry, p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, times = m.isInstancedMesh ? m.count : 1, bins = new Map(), P = new Float32Array(p.count * 3 * times); m.updateWorldMatrix(true, false); let t0 = performance.now();
  for (let k = 0; k < times; k++) {
    if (m.isInstancedMesh) { m.getMatrixAt(k, M); M.premultiply(m.matrixWorld); } else M.copy(m.matrixWorld); const o = k * p.count * 3; for (let i = 0; i < p.count; i++) { A.fromBufferAttribute(p, i).applyMatrix4(M).toArray(P, o + i * 3); if (i % 3000 === 0 && performance.now() - t0 > 4) { yield; t0 = performance.now(); } }
    for (let i = 0; i < n; i += 3) {
      const a = o + (ix ? ix.getX(i) : i) * 3, b = o + (ix ? ix.getX(i + 1) : i + 1) * 3, c = o + (ix ? ix.getX(i + 2) : i + 2) * 3, x0 = Math.floor(Math.min(P[a], P[b], P[c]) / FIELD), x1 = Math.floor(Math.max(P[a], P[b], P[c]) / FIELD), y0 = Math.floor(Math.min(P[a + 1], P[b + 1], P[c + 1]) / FIELD), y1 = Math.floor(Math.max(P[a + 1], P[b + 1], P[c + 1]) / FIELD);
      if (x1 - x0 < 200 && y1 - y0 < 200) for (let u = x0; u <= x1; u++) for (let v = y0; v <= y1; v++) { const q = u * 1e5 + v, l = bins.get(q); l ? l.push(a, b, c) : bins.set(q, [a, b, c]); } if (i % 3000 === 0 && performance.now() - t0 > 4) { yield; t0 = performance.now(); }
    }
  }
  return { P, bins };
}
const sorted = new WeakMap(); let sorting = null;
function prepare(w) {                                      // a few milliseconds of sorting per frame, the closest things first
  if (sorting) { const r = sorting.it.next(); if (r.done) { sorted.set(sorting.m, r.value); sorting = null; } return; }
  for (const m of solids(w)) { if (sorted.has(m)) continue; const s = m.isInstancedMesh ? (m.boundingSphere || m.computeBoundingSphere(), m.boundingSphere) : m.geometry.boundingSphere; ball.copy(s).applyMatrix4(m.matrixWorld); if (Math.hypot(ball.center.x - w.x, ball.center.y - w.y) < ball.radius + 40) { const it = sort(m); sorting = { m, it }; return; } }
}
// the first thing within reach of a short ray: [distance, normal x, y]
function ray(w, x, y, z, dx, dy, dz, far) {
  let best = null; const k0 = Math.floor(x / FIELD) * 1e5 + Math.floor(y / FIELD), k1 = Math.floor((x + dx * far) / FIELD) * 1e5 + Math.floor((y + dy * far) / FIELD);
  for (const m of w.solid || []) { const g = sorted.get(m); if (!g) continue; const { P, bins } = g; for (const k of k0 === k1 ? [k0] : [k0, k1]) { const l = bins.get(k); if (l) for (let i = 0; i < l.length; i += 3) {
    const a = l[i], b = l[i + 1], c = l[i + 2], ex = P[b] - P[a], ey = P[b + 1] - P[a + 1], ez = P[b + 2] - P[a + 2], fx = P[c] - P[a], fy = P[c + 1] - P[a + 1], fz = P[c + 2] - P[a + 2], hx = dy * fz - dz * fy, hy = dz * fx - dx * fz, hz = dx * fy - dy * fx, det = ex * hx + ey * hy + ez * hz; if (Math.abs(det) < 1e-9) continue;
    const sx = x - P[a], sy = y - P[a + 1], sz = z - P[a + 2], u = (sx * hx + sy * hy + sz * hz) / det; if (u < 0 || u > 1) continue; const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) continue; const t = (fx * qx + fy * qy + fz * qz) / det; if (t < 0 || t > (best ? best[0] : far)) continue; best = [t, ey * fz - ez * fy, ez * fx - ex * fz];
  } } } return best;
}
// what lies underfoot: the esplanade of Hassan Tower, the marina's quays, a street, or the ground, which is never lower than the water
function ground(streets, x, y) { if (FLOOR.on(x, y)) return { z: FLOOR.z, kind: 4 }; const top = marinaTop(x, y) || deckTop(x, y); return top ? { z: top } : streets?.surface(x, y) || { z: Math.max(.2, earth(x, y)) }; }
function floor(w, x, y) { const s = ground(w.streets, x, y), base = s.z; w.kind = s.kind; const top = (w.state === 'walk' ? w.z : base) + 1.2, h = ray(w, x, y, top, 0, 0, -1, 4.2); w.lift = h ? top - h[0] : null; return w.lift != null && w.lift > base - .35 ? w.lift : base; }
// a low edge ahead is a step to walk up, not a wall
const stair = (w, d, ux, uy) => { const z = Math.max(w.z, w.f ?? w.z), h = ray(w, w.x + ux * d, w.y + uy * d, z + 1.3, 0, 0, -1, 1.6); return !!h && 1.3 - h[0] < .62; };
const free = (w, G, x, y, r = BODY) => { for (const s of around(G, x, y)) if (reach(s, x, y)[0] < r) return false; return true; };
const reach = ([a, b, c, d], x, y) => { const u = c - a, v = d - b, t = clamp(((x - a) * u + (y - b) * v) / (u * u + v * v || 1), 0, 1), px = x - a - u * t, py = y - b - v * t; return [Math.hypot(px, py), px, py]; };
// are the trees around here already known?
const wooded = w => { const t = w.city.woods; return !show.trees || !!t && [...t.files.values()].every(f => f.state === 2 || Math.max(Math.abs(f.x - w.x), Math.abs(f.y - w.y)) > 1600); };
// trees around: x, y and how far to stay away, which is the whole crown where it hangs low
const trees = (w, far) => { const o = []; for (const c of w.city.woods?.cells || []) { if (Math.hypot(c.x - w.x, c.y - w.y) > far + 400) continue; const { at, kind } = c; for (let i = 0; i < c.n; i++) { const k = i * 4, h = at[k + 3]; if (!h || Math.abs(at[k] - w.x) > far || Math.abs(at[k + 1] - w.y) > far) continue; const palm = kind[i * 2 + 1] === 1, r = kind[i * 2] / 2; o.push([at[k], at[k + 1], palm && h > 4 ? 1.2 : h * .35 > 3.2 ? 1.5 : r + 2]); } } return o; };
// on the esplanade: is a column in the way of the first look?
function behind(w, x, y) { const b = (w.told ? w.b : toward(w, x, y)) * RAD, ux = Math.sin(b), uy = Math.cos(b); for (let d = 0; d < 16; d += 4) for (const s of around([pillars], x + ux * d, y + uy * d)) { const dx = s[0] - x, dy = s[1] - y, f = dx * ux + dy * uy; if (f > 0 && f < 14 && Math.abs(dx * uy - dy * ux) < 1.9) return true; } return false; }
const toward = (w, x, y) => { const m = FLOOR.from(41, 203), t = Math.hypot(w.goal[0] - m[0], w.goal[1] - m[1]) < 32 ? m : FLOOR.tower; return Math.atan2(t[0] - x, t[1] - y) / RAD; };
// the closest open spot, on a pavement or lane if there is one, with no tree or lamp post in the way of the first look
function settle(w) {
  [w.x, w.y] = w.goal; if (FLOOR.on(w.x, w.y)) { const [a, b] = FLOOR.to(w.x, w.y); if (a > 15 && b > 170) [w.x, w.y] = FLOOR.from(34.9, 146); }   // before the Mausoleum, far enough to see it whole
  const G = grids(w), T = trees(w, 150), L = w.city.lampAt || [], posts = []; for (let i = 0; i < L.length; i += 7) if (Math.abs(L[i] - w.x) < 150 && Math.abs(L[i + 1] - w.y) < 150) posts.push([L[i], L[i + 1]]);
  const ux = Math.sin(w.b * RAD), uy = Math.cos(w.b * RAD), ok = (x, y, any, open) => { if (T.some(t => { const dx = t[0] - x, dy = t[1] - y, f = dx * ux + dy * uy; return Math.hypot(dx, dy) < t[2] || open && f > 0 && f < 14 && Math.abs(dx * uy - dy * ux) < t[2] - 1; }) || posts.some(p => { const dx = p[0] - x, dy = p[1] - y, f = dx * ux + dy * uy; return Math.hypot(dx, dy) < 1 || open && f > 0 && f < 6 && Math.abs(dx * uy - dy * ux) < .8; })) return false; const s = ground(w.streets, x, y); if (FLOOR.on(x, y) && (!FLOOR.room(x, y) || open && behind(w, x, y))) return false; return (any || [2, 4, 5].includes(s.kind)) && free(w, G, x, y, open && s?.kind !== 5 ? 2 : .7) && !inside(w, x, y) && (s.kind != null || earth(x, y) > .8); };
  for (const [any, open] of [[false, true], [false, false], [true, false]]) for (let r = 0; r < (any ? 140 : open ? 25 : 70); r += r < 12 ? 1.5 : 4) for (let i = 0, n = Math.max(1, Math.ceil(r * 1.6)); i < n; i++) { const a = w.b * RAD + i / n * Math.PI * 2, x = w.x + Math.sin(a) * r, y = w.y + Math.cos(a) * r; if (ok(x, y, any, open)) { w.x = x; w.y = y; return; } }
}
// face along the street, on the side the camera already looked to
function along(w) { if (FLOOR.on(w.x, w.y)) { w.b = toward(w, w.x, w.y); return; } const n = nearest(w); if (!n || n[0] > 25) return; const a = (90 - Math.atan2(n[3], n[2]) / RAD + 720) % 360, o = Math.abs(((a - w.b) % 360 + 540) % 360 - 180) < 90 ? a : a + 180; w.b = o; }
// how far the way is open in a direction
function ahead(w, G, b, far) { const ux = Math.sin(b * RAD), uy = Math.cos(b * RAD); let m = far; for (let d = 0; d <= m; d += 10) for (const s of around(G, w.x + ux * d, w.y + uy * d)) { const ex = s[2] - s[0], ey = s[3] - s[1], det = ux * ey - uy * ex; if (Math.abs(det) < 1e-9) continue; const px = s[0] - w.x, py = s[1] - w.y, t = (px * ey - py * ex) / det, u = (px * uy - py * ux) / det; if (t > 0 && t < m && u >= 0 && u <= 1) m = t; } return m; }
// never begin with the nose at a wall or a shop window: turn to the closest open direction
function faceOpen(w) { const G = grids(w).filter(g => g !== pillars), b = w.b, view = a => Math.min(ahead(w, G, a, 30), ahead(w, G, a - 12, 30) * 1.5, ahead(w, G, a + 12, 30) * 1.5); const need = w.streets?.surface(w.x, w.y)?.kind === 5 ? 8 : 20; if (view(b) >= need) return; let best = [0, b]; for (let i = 15; i <= 180; i += 15) for (const a of [b + i, b - i]) { const v = view(a); if (v >= need) { w.b = a; return; } if (v > best[0]) best = [v, a]; } w.b = best[1]; }
function nearest(w) { let best = null; for (const c of w.streets?.cells.values() || []) if (c.names && Math.hypot(c.x - w.x, c.y - w.y) < 260) for (const [n, p] of c.names) for (let i = 1; i < p.length; i++) { const s = [...p[i - 1], ...p[i]], d = reach(s, w.x, w.y)[0]; if (!best || d < best[0]) best = [d, n, s[2] - s[0], s[3] - s[1]]; } return best; }

const ease = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, bend = (a, b) => ((b - a) % 360 + 540) % 360 - 180;
function look(w, x, y, z, b, p, f) {                       // the map's own camera, told by eye position
  const { map } = w; if (map.setVerticalFieldOfView && Math.abs((w.view ?? w.fov) - f) > .01) map.setVerticalFieldOfView(f); w.view = f; const H = map.transform.height, D = clamp(8 + (z - w.z - EYE) * 1.2, 8, 4000), P = p * RAD, B = b * RAD, h = D * Math.sin(P), [lng, lat] = toLngLat(x + Math.sin(B) * h, y + Math.cos(B) * h);
  map.jumpTo({ center: [lng, lat], elevation: z - D * Math.cos(P), bearing: b, pitch: p, zoom: Math.log2(H / 2 / Math.tan(f * RAD / 2) / D * 40075017 * Math.cos(lat * RAD) / 512) });
}
const wide = () => innerWidth < innerHeight ? 68 : 56;
const there = w => { const T = w.streets?.index?.tile; return !!T && !!w.streets.cells.get(Math.floor(w.x / T) + '_' + Math.floor(w.y / T))?.g; };
export function step(now) {                                // called every frame by main.js
  const w = W; if (!w) return; prepare(w); if (w.loose && w.state === 'walk') { if ((w.far || 0) > .5) w.loose = false; else if (there(w) && w.city.city.ready(w.x, w.y) && wooded(w)) { w.loose = false; settle(w); if (!w.told) along(w); faceOpen(w); } } if (now - (w.under || 0) > 1500) { w.under = now; w.streets?.under(w.x, w.y).catch(() => {}); } const dt = clamp((now - (w.t || now)) / 1000, 0, .1); w.t = now;
  if (w.state === 'down' || w.state === 'up') {
    const down = w.state === 'down', ready = there(w) && w.city.city.ready(w.x, w.y) && (wooded(w) || performance.now() - w.t0 > 9000), known = !w.streets?.index || w.streets.has.has(Math.floor(w.x / w.streets.index.tile) + '_' + Math.floor(w.y / w.streets.index.tile)), late = performance.now() - w.t0 > (known ? 25000 : 4000);
    if (down && !w.set && (ready || late)) { w.set = true; w.loose = !ready || !wooded(w); settle(w); if (!w.told) along(w); faceOpen(w); w.z = floor(w, w.x, w.y); }
    const t = clamp((performance.now() - w.t0) / (calm ? 1 : 1500), 0, 1), k = ease(down && !w.set ? Math.min(t, .55) : w.since ? clamp((performance.now() - w.since) / 900, 0, 1) * .45 + .55 : t), to = down ? { x: w.x, y: w.y, z: w.z + EYE, b: w.b, p: w.p, f: wide() } : w.to, f = w.from; if (down && w.set && !w.since && t >= .5) w.since = performance.now();
    const kk = down ? (w.since ? ease(clamp((performance.now() - w.since) / 1100, 0, 1)) * .75 + .25 : Math.min(.25, t * .5)) : k, lz = Math.exp(Math.log(Math.max(1, f.z - to.z + 1e-3)) * (1 - kk)), high = down ? Math.max(0, f.z - to.z) : Math.max(0, to.z - f.z), e = down ? (high > 2 ? (Math.exp(Math.log(high + 1) * (1 - kk)) - 1) / high : 1 - kk) : (high > 2 ? 1 - (Math.exp(Math.log(high + 1) * kk) - 1) / high : 1 - kk); void lz;
    look(w, to.x + (f.x - to.x) * e, to.y + (f.y - to.y) * e, to.z + (f.z - to.z) * e, f.b + bend(f.b, to.b) * kk, f.p + (to.p - f.p) * kk, f.f + (to.f - f.f) * kk);
    if (kk >= 1) { if (down) { w.state = 'walk'; w.grids.clear(); } else done(w); } return;
  }
  const K = k => w.keys.has(k) ? 1 : 0; w.b += (K('ArrowRight') - K('ArrowLeft') + K('KeyE') - K('KeyQ')) * 75 * dt; let sx = K('KeyD') - K('KeyA'), sy = K('KeyW') + K('ArrowUp') - K('KeyS') - K('ArrowDown'), push = 1; if (w.stick) { sx = w.stick[0]; sy = w.stick[1]; push = clamp(w.stick[2] * 1.15, .35, 1); }
  const turned = Math.abs(bend(w.was ?? w.b, w.b)) / Math.max(dt, .001), going = sy > .5 && Math.abs(sx) < .6, pace = !!w.run !== !!K('Shift') ? RUN : WALK; w.was = w.b; w.go = clamp((w.go || 0) + (!going ? -2 : turned > 45 ? -.9 : .28) * dt, 0, 1); const v = (pace[0] + (pace[1] - pace[0]) * w.go * w.go * (3 - 2 * w.go)) * push * (sy < -.1 ? .7 : 1); const l = Math.hypot(sx, sy); if (l > 1) { sx /= l; sy /= l; }
  const s = Math.sin(w.b * RAD), c = Math.cos(w.b * RAD), q = 1 - Math.exp(-dt * 11); w.vx += ((sx * c + sy * s) * v - w.vx) * q; w.vy += ((sy * c - sx * s) * v - w.vy) * q; let mx = w.vx * dt, my = w.vy * dt; const m = Math.hypot(mx, my);
  if (m > 1e-4) {
    const ux = mx / m, uy = my / m; for (const h of [.45, 1.35]) { const hit = ray(w, w.x, w.y, w.z + h, ux, uy, 0, m + BODY + .1); if (hit && hit[0] < m + BODY && !(h < 1 && stair(w, hit[0] + .06, ux, uy))) { const nl = Math.hypot(hit[1], hit[2]); if (nl > 1e-6) { const nx = hit[1] / nl, ny = hit[2] / nl, d = mx * nx + my * ny; mx -= d * nx; my -= d * ny; const again = Math.hypot(mx, my); if (again > 1e-4 && ray(w, w.x, w.y, w.z + h, mx / again, my / again, 0, again + BODY)) mx = my = 0; } else mx = my = 0; } }
    const G = grids(w), n = Math.max(1, Math.ceil(Math.hypot(mx, my) / STEP)); for (let i = 0; i < n; i++) { let x = w.x + mx / n, y = w.y + my / n; for (let r = 0; r < 3; r++) for (const e of around(G, x, y)) { const [d, px, py] = reach(e, x, y); if (d < BODY && d > 1e-5) { x += px / d * (BODY - d); y += py / d * (BODY - d); } } if (!free(w, G, x, y, BODY - .06) || !w.streets?.surface(x, y) && earth(x, y) < .5) break; const in0 = FLOOR.on(w.x, w.y); if (in0 !== FLOOR.on(x, y) && !FLOOR.gate(x, y)) { if (!in0) break; [x, y] = FLOOR.keep(x, y); } w.x = x; w.y = y; }
    w.far = (w.far || 0) + Math.hypot(mx, my);
  }
  const f = w.f = floor(w, w.x, w.y), up = f - w.z; w.z += Math.abs(up) > 2.5 ? up : up * (1 - Math.exp(-dt * 12)); const bob = calm ? 0 : Math.sin(w.gait = (w.gait || 0) + dt * (pace === RUN ? 15 : 11)) * .018 * clamp(Math.hypot(w.vx, w.vy) / WALK[0], 0, 1);
  look(w, w.x, w.y, w.z + EYE + bob, w.b, w.p, wide());
  if (now - w.named > 350) { w.named = now; const n = nearest(w), [a, b] = FLOOR.on(w.x, w.y) ? FLOOR.name : n && n[0] < 22 ? n[1] : ['', '']; const ar = getLang() === 'ar', h = `${ar ? b || a : a || b}\n${ar ? (b ? a : '') : a ? b : ''}`; if (w.said !== h) { w.said = h; const [p, r] = h.split('\n'); w.name.textContent = p; if (r) { const e = document.createElement('small'); e.dir = 'auto'; e.textContent = r; w.name.append(e); } } }
}
export const here = () => W && { x: W.x, y: W.y, z: W.z, b: W.b, state: W.state, kind: W.kind };
// is the way towards a sight open for the first 60 m? Its name is only shown then
// Is the top of a place (z, a little above it) in the line of sight, over the houses, ramparts and gates on the whole way there? What stands within 20 m of it (45 m from afar) belongs to it.
// A few names a call, the rest keep their last answer.
let walls = null;
function rampart(w) { if (walls) return walls; walls = new Map(); for (const l of w.city.wallData?.w || []) for (let i = 0; i + 1 < l.length; i++) drop(walls, l[i][0], l[i][1], l[i + 1][0], l[i + 1][1], Math.min(l[i][2], l[i + 1][2]) + 8.6); for (const m of w.city.marks) if (m.d != null && m.h < 16) { const a = m.d * RAD, c = Math.cos(a) * 12, s = Math.sin(a) * 12; drop(walls, m.x - c, m.y - s, m.x + c, m.y + s, m.gz + m.h - 2); } return walls; }
function open(w, x, y, z, l) {
  const e = w.z + 1.7, ux = (x - w.x) / l, uy = (y - w.y) / l, far = l - (l < 100 ? 20 : 45), rise = (z - e) / l, R = rampart(w), T = []; for (const t of w.city.city.tiles.values()) { const g = t.g && w.grids.get(t); if (g) T.push([t.org[0], t.org[1], g]); }
  const hit = (s, top) => { const ex = s[2] - s[0], ey = s[3] - s[1], det = ux * ey - uy * ex; if (Math.abs(det) < 1e-9) return false; const px = s[0] - w.x, py = s[1] - w.y, t = (px * ey - py * ex) / det, u = (px * uy - py * ux) / det; return t > .5 && t < far && u >= 0 && u <= 1 && top > e + rise * t; };
  for (let d = 0, last; d <= far; d += 4) { const X = w.x + ux * d, Y = w.y + uy * d, k = key(X, Y); if (k === last) continue; last = k; for (const s of R.get(k) || []) if (hit(s, s[4])) return false; for (const t of T) if (Math.abs(X - t[0]) < 1300 && Math.abs(Y - t[1]) < 1300) for (const s of t[2].get(k) || []) if (s[4] > e + rise * d - 2 && hit(s, s[4])) return false; }
  return true;
}
export function sees(x, y, z = 0) {
  const w = W; if (!w || w.state !== 'walk') return false; const l = Math.hypot(x - w.x, y - w.y); if (l > 2500) return false; if (l < 25) return true;
  const now = performance.now(), N = w.near ||= { m: new Map(), at: 0, n: 0 }; if (now - N.at > 15) { N.at = now; N.n = 8; } const k = `${x},${y}`, o = N.m.get(k); if (o && (Math.hypot(o[0] - w.x, o[1] - w.y) < (l > 300 ? 4 : 1.5) && now - o[3] < 3000 || N.n < 1)) return o[2]; if (N.n < 1) return false;
  N.n--; if (now - (N.tiles || 0) > 1000) { N.tiles = now; grids(w); } const ok = open(w, x, y, z, l); N.m.set(k, [w.x, w.y, ok, now]); return ok;
}
// for test/walk.cjs: turn or be put somewhere, and ask whether you stand inside a house
export const turn = (b, x = W?.x, y = W?.y) => { if (W) Object.assign(W, { b, x, y, loose: false }); };
export const stuck = () => !!W && inside(W, W.x, W.y);
// how close the next wall is
export const clear = () => { let d = 9; for (const s of around(grids(W), W.x, W.y)) d = Math.min(d, reach(s, W.x, W.y)[0]); return d; };
