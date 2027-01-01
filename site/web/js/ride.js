// Flying along with a live plane: six views, closer and further, and what is known about the flight. Fetched when a plane is tapped.
import { toLocal, toLngLat, SHRINK, ground, clamp, mix, sun } from './geo.js';
import { getLang } from './i18n.js';
import { shape, airlineOf, airlineName } from './jets.js';

const RAD = Math.PI / 180, $ = id => document.getElementById(id), RBA = [-6.7515, 34.0515], CITY = [-6.83, 34.022], TOWER = [-6.80501, 34.01909, 270];
const SAY = {
  en: { views: ['Behind', 'Beside', 'Window', 'Cockpit', 'From above', 'From the tower'], bar: 'Views', stop: 'Stop', route: 'Usual route of this flight', sure: 'Not confirmed for today', land: 'Landing in Rabat', min: 'about {n} min', age: 'Last signal', now: 'just now', ago: '{s} ago', alt: 'Altitude', spd: 'Speed', up: 'climbing', down: 'descending', gnd: 'On the ground', reg: 'Registration', type: 'Aircraft', hint: 'Drag to look around. Scroll or pinch to come closer.', hdg: 'Heading', kmh: 'km/h', m: 'm', far: 'Too far away to follow: about {n} km {d} of Rabat.', dirs: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'] },
  fr: { views: ['Derrière', 'À côté', 'Hublot', 'Cockpit', "D'en haut", 'Depuis la tour'], bar: 'Vues', stop: 'Arrêter', route: 'Trajet habituel de ce vol', sure: "Non confirmé pour aujourd'hui", land: 'Arrivée à Rabat', min: 'environ {n} min', age: 'Dernier signal', now: "à l'instant", ago: 'il y a {s}', alt: 'Altitude', spd: 'Vitesse', up: 'en montée', down: 'en descente', gnd: 'Au sol', reg: 'Immatriculation', type: 'Avion', hint: 'Glissez pour regarder autour. Molette ou deux doigts pour approcher.', hdg: 'Cap', kmh: 'km/h', m: 'm', far: 'Trop loin pour être suivi : à environ {n} km {d} de Rabat.', dirs: ['au nord', 'au nord-est', "à l'est", 'au sud-est', 'au sud', 'au sud-ouest', "à l'ouest", 'au nord-ouest'] },
  ar: { views: ['من الخلف', 'بجانبها', 'النافذة', 'قمرة القيادة', 'من الأعلى', 'من البرج'], bar: 'زوايا الرؤية', stop: 'إيقاف', route: 'المسار المعتاد لهذه الرحلة', sure: 'غير مؤكد لهذا اليوم', land: 'الهبوط في الرباط', min: 'حوالي {n} د', age: 'آخر إشارة', now: 'الآن', ago: 'قبل {s}', alt: 'الارتفاع', spd: 'السرعة', up: 'في صعود', down: 'في نزول', gnd: 'على الأرض', reg: 'التسجيل', type: 'الطائرة', hint: 'اسحب للنظر حولك. استعمل العجلة أو إصبعين للاقتراب.', hdg: 'الاتجاه', kmh: 'كم/س', m: 'م', far: 'بعيدة جدا ولا يمكن مرافقتها: على بعد حوالي {n} كم {d} الرباط.', dirs: ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب'] },
};
const say = () => SAY[getLang()] || SAY.en, VIEWS = ['behind', 'beside', 'window', 'cockpit', 'above', 'tower'];
const CSS = `#views{position:fixed;z-index:6;left:50%;transform:translateX(-50%);bottom:calc(104px + var(--safe-b));display:flex;gap:4px;padding:5px;background:var(--blue);border-radius:12px;max-width:calc(100vw - 660px)}#views button{padding:0 13px;border-radius:8px;white-space:nowrap}#views [aria-pressed=true]{background:#fff;color:var(--blue);font-weight:600}#views .end{display:none}
#pfd{position:fixed;z-index:4;left:50%;bottom:0;transform:translateX(-50%);pointer-events:none}body.riding #card{max-height:calc(100% - 250px)}body.cockpit #tags,body.riding :is(#tabs,#panel,#now,#dock){display:none}body.riding #map{cursor:grab;touch-action:none}
#card .far{margin-top:8px;font-weight:600;color:#0c2140}#card .fl{margin:10px 0 0;padding:10px 12px;border-radius:8px;background:#eaf0fb}#card .fl b{font-size:20px;letter-spacing:.02em}#card .fl div{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px}#card .fl div>:last-child{text-align:end}#card .fl span{display:block;font-size:13px;color:#46587a;line-height:1.25}#card .fl svg{width:26px;height:26px;fill:#0c2a57}[dir=rtl] #card .fl svg{transform:scaleX(-1)}#card .fl small{display:block;margin-top:6px;font-size:13px;color:#46587a}
@media(max-width:1230px) and (min-width:821px){#views{bottom:auto;top:calc(72px + var(--safe-t));max-width:none}}
@media(max-width:820px){#views{bottom:auto;top:calc(62px + var(--safe-t));left:10px;right:10px;transform:none;max-width:none;display:grid;grid-template-columns:repeat(3,1fr)}#views button{padding:0 4px;font-size:14px;min-height:38px}body.riding #busy{display:none!important}body.riding #time{display:none}body.riding #card{padding:10px 14px;bottom:calc(16px + var(--safe-b));display:grid;grid-template-columns:1fr auto;column-gap:16px;align-items:center}body.riding #card[hidden]{display:none}body.riding #card>:is(h2,p,.fl,div){grid-column:1/-1}body.riding #card dl{margin-top:8px}body.riding #card dl :nth-child(n+5){display:none}body.riding #card .fl{padding:7px 10px;margin-top:7px}body.riding #card .go{margin-top:8px;width:auto;padding:0 16px;box-shadow:none}body.cockpit #card{display:none}body.cockpit #views .end{display:block;grid-column:1/-1;background:#b83c22}}`;

// --- the flight: usual route from open schedule data, asked through our own server, by call sign only
const routes = new Map();
async function ask(flight) { if (!airCode(flight) || routes.has(flight)) return; routes.set(flight, null); try { const r = await fetch('api/route/' + flight); if (!r.ok) throw 0; routes.set(flight, (await r.json()).stops || null); } catch { setTimeout(() => routes.delete(flight), 6e4); } }
const airCode = f => /^[A-Z]{3}\d[A-Z0-9]{0,4}$/.test(f || '');
const gap = (a, b) => { const x = (b[0] - a[0]) * Math.cos((a[1] + b[1]) / 2 * RAD) * 111.32, y = (b[1] - a[1]) * 110.9; return Math.hypot(x, y); };   // km, good enough for a plausibility check
const way = (a, b) => { const l = (b[0] - a[0]) * RAD, p = a[1] * RAD, q = b[1] * RAD; return (Math.atan2(Math.sin(l) * Math.cos(q), Math.cos(p) * Math.sin(q) - Math.sin(p) * Math.cos(q) * Math.cos(l)) / RAD + 360) % 360; };
// the leg this plane can be on: near the line between both airports and pointing the right way. Otherwise nothing is shown.
export function legOf(p, stops) {
  const at = toLngLat(p.x, p.y), home = gap(at, RBA) < 25 && p.z < 1500; let best = null;
  for (let i = 0; i + 1 < (stops?.length || 0); i++) { const [a, b] = [stops[i], stops[i + 1]], A = [a.lon, a.lat], B = [b.lon, b.lat], d = gap(A, B), more = gap(A, at) + gap(at, B) - d, turn = Math.abs(((way(at, B) - p.hdg) % 360 + 540) % 360 - 180); if (more > Math.max(70, d * .14)) continue; if (turn > 75 && Math.min(gap(A, at), gap(at, B)) > 70) continue; if (home && a.iata !== 'RBA' && b.iata !== 'RBA') continue; if (!best || more < best.more) best = { a, b, more, left: gap(at, B) }; }
  return best;
}
const tidy = s => String(s || '').toLowerCase().replace(/(^|[\s-])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase()).replace(/^(\w+) \1\b/i, '$1').replace(/\bAtr\b/, 'ATR').replace(/\b[a-z]{1,3}-\d/gi, m => m.toUpperCase()).replace(/\b([a-z]?\d+[a-z]*|[A-Z]-\d+)\b/gi, m => m.toUpperCase()).replace(/\bA-(\d{3})/, 'A$1');
const time = s => { const n = Math.round(s); return getLang() === 'ar' ? n < 90 ? `${n} ث` : `${Math.round(n / 60)} د` : n < 90 ? `${n} s` : `${Math.round(n / 60)} min`; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// the card needs these styles before anyone rides along, and also for a plane that cannot be followed
{ const s = document.createElement('style'); s.id = 'ridecss'; s.textContent = CSS; document.head.append(s); }
// what the card shows: title, line below, rows, and the route
export function facts(p, near = true) {
  const S = say(); ask(p.flight); const code = airlineOf(p.flight), leg = legOf(p, routes.get(p.flight)), m = Math.round(p.z / 10) * 10, age = (Date.now() - p.t) / 1000, kmh = Math.round(p.v * 3.6 / 5) * 5;
  const rows = [[S.alt, p.alt ? `${p.vz < -1.2 ? '↓ ' : p.vz > 1.2 ? '↑ ' : ''}${m.toLocaleString('en').replace(',', ' ')} ${S.m}` : S.gnd], [S.spd, p.v ? `${kmh} ${S.kmh}` : '–']];
  if (leg?.b.iata === 'RBA' && p.alt && p.v > 50 && leg.left > 2) rows.push([S.land, S.min.replace('{n}', Math.max(1, Math.round(leg.left / (p.v * 3.6 * .78) * 60)))]);
  rows.push([S.reg, p.reg || '–'], [S.age, age < 20 ? S.now : S.ago.replace('{s}', time(Math.round(age / 10) * 10))]);
  const end = a => `<p><b dir="ltr">${esc(a.iata || a.icao)}</b><span>${esc(a.city)}</span></p>`;
  return { h: p.flight || p.reg || p.hex, p: [airlineName(code), tidy(p.desc) || p.type].filter(Boolean).join(' · '), rows, more: (near ? '' : `<p class="far">${S.far.replace('{n}', Math.round(gap(CITY, toLngLat(p.x, p.y)) / 5) * 5).replace('{d}', S.dirs[Math.round(way(CITY, toLngLat(p.x, p.y)) / 45) % 8])}</p>`) + (leg ? `<div class="fl"><div>${end(leg.a)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 12c0-.9-.8-1.500-1.700-1.500H15L10 3H8l2.300 7.500H5L3.300 8.300H1.800L2.900 12l-1.100 3.700h1.500L5 13.500h5.300L8 21h2l5-7.500h5.300c.9 0 1.700-.6 1.700-1.500z"/></svg>${end(leg.b)}</div><small>${S.route}. ${S.sure}.</small></div>` : '') };
}

// --- the camera
let R = null, chosen = 'behind'; export const riding = () => !!R;
const HANDLERS = ['dragPan', 'scrollZoom', 'dragRotate', 'touchZoomRotate', 'touchPitch', 'doubleClickZoom', 'keyboard', 'boxZoom'], calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const bend = (a, b) => ((b - a) % 360 + 540) % 360 - 180, ease = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
export function board(map, city, stop) {
  if (R) leave();
  const w = R = { map, city, stop, fov: map.getVerticalFieldOfView(), max: [map.getMaxZoom(), map.getMaxPitch()], was: {}, now: null, t: 0 }; for (const h of HANDLERS) { w.was[h] = map[h].isEnabled(); map[h].disable(); }
  map.stop(); map.setMaxPitch(140); map.setMaxZoom(25); map.setCenterClampedToGround(false); document.body.classList.add('riding');
  const b = w.bar = document.createElement('div'); b.id = 'views'; b.setAttribute('role', 'group'); document.body.append(b); w.pfd = document.createElement('canvas'); w.pfd.id = 'pfd'; w.pfd.hidden = true; document.body.append(w.pfd); draw(w); use(chosen);
  // one finger or the mouse turns the view, the wheel or two fingers come closer. The map's own clicks keep working.
  const c = map.getCanvasContainer(), at = new Map(); let wide = 0;
  const down = e => { at.set(e.pointerId, [e.clientX, e.clientY]); wide = 0; }, up = e => { at.delete(e.pointerId); wide = 0; };
  const move = e => { const q = at.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; at.set(e.pointerId, [e.clientX, e.clientY]); if (at.size > 1) { const [a, b] = [...at.values()], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (wide) closer(wide / l); wide = l; return; } const k = (w.v === 'window' || w.v === 'cockpit' || w.v === 'tower' ? w.f / innerHeight : .32); if (w.v === 'window' || w.v === 'cockpit') { w.yaw = clamp(w.yaw - dx * k, -75, 75); w.el = clamp(w.el - dy * k, -40, 60); } else if (w.v !== 'tower') { w.yaw -= dx * k; w.el = clamp(w.el + dy * k, -50, 89); } };
  const wheel = e => { e.preventDefault(); closer(Math.exp(clamp(e.deltaY * (e.deltaMode ? 25 : 1), -120, 120) * .0022)); };
  const key = e => { if (e.target.closest?.('input,select')) return; const i = +e.key; if (i >= 1 && i <= 6) use(VIEWS[i - 1]); else if (e.key === '+' || e.key === '=') closer(.8); else if (e.key === '-') closer(1.25); else if (e.key === 'Escape') w.stop(); };
  c.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); c.addEventListener('wheel', wheel, { passive: false }); addEventListener('keydown', key);
  w.off = () => { c.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); c.removeEventListener('wheel', wheel); removeEventListener('keydown', key); };
}
function closer(k) { const w = R; if (w.v === 'window' || w.v === 'cockpit') w.zoom = clamp(w.zoom * k, .35, 1.25); else w.zoom = clamp(w.zoom * k, w.v === 'tower' ? .25 : .32, w.v === 'tower' ? 30 : 220); }
function draw(w) { const S = say(); w.lang = getLang(); w.bar.setAttribute('aria-label', S.bar); w.bar.title = S.hint; w.bar.innerHTML = VIEWS.map((v, i) => `<button data-v="${v}" aria-pressed="${v === w.v}">${S.views[i]}</button>`).join('') + `<button class="end">${S.stop}</button>`; for (const b of w.bar.querySelectorAll('[data-v]')) b.onclick = () => use(b.dataset.v); w.bar.querySelector('.end').onclick = () => w.stop(); }
export function use(v) { const w = R; if (!w || !VIEWS.includes(v)) return; chosen = w.v = v; w.zoom = 1; w.from = w.now && { ...w.now }; w.t0 = performance.now(); [w.yaw, w.el] = { behind: [24, 13], beside: [96, 10], window: [0, 9], cockpit: [0, 7], above: [0, 64], tower: [0, 0] }[v]; w.side = null; w.sy = w.yaw; w.se = w.el; w.sz = 1; for (const b of w.bar.querySelectorAll('[data-v]')) b.setAttribute('aria-pressed', b.dataset.v === v); document.body.classList.toggle('cockpit', v === 'cockpit'); w.pfd.hidden = v !== 'cockpit'; }
export function leave() {
  const w = R; if (!w) return; R = null; w.off(); w.bar.remove(); w.pfd.remove(); document.body.classList.remove('riding', 'cockpit'); const { map } = w; if (w.p) w.p.inside = false; map.setVerticalFieldOfView(w.fov); for (const h of HANDLERS) if (w.was[h]) map[h].enable(); map.setCenterClampedToGround(true); const at = w.p && toLngLat(w.p.x, w.p.y); map.jumpTo({ ...at ? { center: at } : {}, zoom: 13.4, pitch: 58, bearing: w.now?.b ?? 0, elevation: 0, ...'getRoll' in map ? { roll: 0 } : {} }); map.setMaxPitch(w.max[1]); map.setMaxZoom(w.max[0]);
}
// the part of the screen the plane covers: no place names over it
export function cover() { const p = R?.p, o = {}; if (!p || !R.city.project(p.x, p.y, p.z + 3, o)) return null; const s = shape(p.type, p.v), r = Math.max(s.L, s.S) * .55 / o.w * innerHeight / 2 / Math.tan(R.f * RAD / 2); return [o.x - r, o.y - r * .6, o.x + r, o.y + r * .6]; }
// every frame: where the eye is, where it looks. up: how many pixels above the middle the plane should stand, when a card covers the lower part
export function fly(p, now, up) {
  const w = R; w.p = p; if (w.lang !== getLang()) draw(w); const dt = clamp((now - (w.t || now)) / 1000, 0, .1), k = 1 - Math.exp(-dt * 9); w.t = now; w.sy += (w.yaw - w.sy) * k; w.se += (w.el - w.se) * k; w.sz *= (w.zoom / w.sz) ** k;
  const s = shape(p.type, p.v), H = w.map.transform.height, tall = innerWidth < innerHeight, a = (90 - p.shown) * RAD, fx = Math.cos(a), fy = Math.sin(a), mid = p.z + s.zc, on = (x, y, z) => [p.x + fx * x - fy * y, p.y + fy * x + fx * y, p.z + z + x * Math.sin(Math.atan2(p.vz, Math.max(p.v, 20)))]; let e, b, pt, f = w.fov, D, roll = 0;
  if (w.v === 'window' || w.v === 'cockpit') {
    f = clamp((w.v === 'cockpit' ? 58 : 62) * w.sz * (tall ? 1.15 : 1), 15, 85); D = 60; if (w.v === 'cockpit') { e = on(s.nose - s.r * 1.3, 0, s.zc + s.r * .55); b = p.shown + w.sy; pt = 90 - w.se + Math.atan2(p.vz, Math.max(p.v, 20)) / RAD * .6; roll = (p.roll || 0) / RAD; } else { const high = s.family === 'p' || s.family === 'g', x = -s.L * (high ? .1 : .21); e = on(x, s.r + .22, s.zc + s.r * (high ? .1 : .32)); b = p.shown - 58 + w.sy; pt = 90 - w.se; }
  } else if (w.v === 'tower') {
    const [x, y] = toLocal(...TOWER); e = [x, y, TOWER[2]]; const d = Math.hypot(p.x - x, p.y - y), dz = mid - e[2]; D = Math.hypot(d, dz); b = 90 - Math.atan2(p.y - y, p.x - x) / RAD; pt = 90 + Math.atan2(dz, d) / RAD; f = clamp(2 * Math.atan(Math.max(s.L, s.S) * (tall ? 1.9 : 1.1) * w.sz / D) / RAD, .35, 60);
  } else {
    if (w.v === 'beside' && w.side == null) { const t = sun(Date.now()), d = bend(p.shown, t.az); w.side = d > 0 ? 1 : -1; w.yaw = w.sy = -96 * w.side; }   // from the sunny side
    const room = innerWidth > 820 ? H / (innerWidth - 340) : 0;   // beside the card: far enough for the whole plane
    D = Math.max(s.L, s.S) * { behind: Math.max(1.75, 1.8 * room), beside: Math.max(2.15, 1.95 * room), above: Math.max(3.2, 2 * room) }[w.v] * (tall ? 1.8 : 1) * w.sz; b = p.shown + w.sy; let el = w.se; const lo = mid + Math.sin(el * RAD) * D, g = (p.gz || 0) + 2.2; if (lo < g) el = Math.asin(clamp((g - mid) / D, -1, 1)) / RAD; pt = 90 - el; const c = Math.cos(el * RAD) * D; e = [p.x - Math.sin(b * RAD) * c, p.y - Math.cos(b * RAD) * c, mid + Math.sin(el * RAD) * D];
  }
  if (innerWidth > 820 && w.v !== 'cockpit') b += Math.atan(150 * (document.documentElement.dir === 'rtl' ? -1 : 1) / (H / 2) * Math.tan(f * RAD / 2)) / RAD;   // the card stands at the side
  if (w.v !== 'cockpit' && up) pt -= Math.atan(up / (H / 2) * Math.tan(f * RAD / 2)) / RAD;
  // glide from the last view: the eye's place is kept relative to the plane, so that the plane never runs away
  const rel = [e[0] - p.x, e[1] - p.y, e[2] - p.z], first = !w.now; if (first) { const q = w.city.eye; w.from = { rel: [q.x - p.x, q.y - p.y, q.z - p.z], b: w.map.getBearing(), pt: w.map.getPitch(), f: w.fov, roll: 0 }; w.long = clamp(1400 + Math.hypot(...w.from.rel) / 6, 1400, 3400); w.t0 = now; }
  let t = w.from && !calm ? clamp((now - w.t0) / (w.long || 1100), 0, 1) : 1, inside = w.v === 'cockpit' && t > .8;
  if (t < 1) { const q = ease(t), o = w.from, l0 = Math.max(1, Math.hypot(...o.rel)), l1 = Math.max(1, Math.hypot(...rel)), l = Math.exp(mix(Math.log(l0), Math.log(l1), q)), v = rel.map((x, i) => mix(o.rel[i] / l0, x / l1, q)), n = Math.hypot(...v) || 1; for (let i = 0; i < 3; i++) rel[i] = v[i] / n * l; rel[2] = Math.max(rel[2], (p.gz || 0) + 2 - p.z); b = o.b + bend(o.b, b) * q; pt = mix(o.pt, pt, q); f = Math.exp(mix(Math.log(o.f), Math.log(f), q)); roll = mix(o.roll, roll, q); D = Math.max(l, 20); } else { w.from = null; w.long = 0; }
  w.now = { rel: [...rel], b, pt, f, roll }; w.f = f; p.inside = inside; look(w, p.x + rel[0], p.y + rel[1], p.z + rel[2], b, clamp(pt, 1, 139), f, D, roll); if (w.v === 'cockpit') panel(w, p, now);
}
// The scene is drawn at one scale, that of the middle of the map, and MapLibre counts heights in metres at the latitude it looks at. Both are taken
// from the scene's own matrix: 15 km away a small difference is already 30 m, enough to lose a plane that fills the picture.
const ROUND = 2 * Math.PI * 6378137, ROUNDZ = 2 * Math.PI * 6371008.8;   // the earth's girth in our map coordinates, and in MapLibre's heights
function look(w, x, y, z, b, pt, f, D, roll) {
  const { map } = w, m = w.city.model.elements, k = m[0] * ROUND * SHRINK; map.setVerticalFieldOfView(f); const H = map.transform.height, h = D * Math.sin(pt * RAD), [lng, lat] = toLngLat((x + Math.sin(b * RAD) * h) * k, (y + Math.cos(b * RAD) * h) * k);
  map.jumpTo({ center: [lng, lat], elevation: (z - D * Math.cos(pt * RAD)) * m[10] * ROUNDZ * Math.cos(lat * RAD), bearing: b, pitch: pt, zoom: Math.log2(H / 2 / Math.tan(f * RAD / 2) / (D * m[0]) / 512), ...'getRoll' in map ? { roll: -roll } : {} });
}

// --- cockpit: a plain panel with the plane's own numbers
function panel(w, p, now) {
  if (now - (w.pt || 0) < 90) return; w.pt = now; const c = w.pfd, phone = innerWidth < 821, W = innerWidth, H = phone ? 250 : 360, r = Math.min(devicePixelRatio, 2); if (c.width !== Math.round(W * r) || c.height !== H * r) { c.width = Math.round(W * r); c.height = H * r; c.style.width = W + 'px'; c.style.height = H + 'px'; } c.style.bottom = '0';
  const g = c.getContext('2d'), S = say(); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H); const m = W / 2, top = phone ? 20 : 26, full = (a, b) => { g.beginPath(); g.moveTo(0, H); g.lineTo(0, top + a); g.quadraticCurveTo(m, top - b, W, top + a); g.lineTo(W, H); g.closePath(); }; full(34, 30); let q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#1b1f24'); q.addColorStop(.25, '#2a3037'); q.addColorStop(1, '#171a1e'); g.fillStyle = q; g.fill(); g.strokeStyle = '#0a0c0e'; g.lineWidth = 5; g.stroke();
  const w2 = phone ? Math.min(W - 24, 360) : 400, h2 = phone ? 168 : 150, card = W > 820 && W < 1230 ? 157 * (document.documentElement.dir === 'rtl' ? -1 : 1) : 0, px = m - card, x0 = px - w2 / 2, y0 = phone ? 62 : 48, cx = px, cy = y0 + h2 / 2 - 8; g.save(); g.beginPath(); g.roundRect(x0, y0, w2, h2, 10); g.fillStyle = '#05080b'; g.fill(); g.strokeStyle = '#4a525a'; g.lineWidth = 3; g.stroke(); g.clip();
  const hw = w2 * .27, hh = h2 * .4, pitch = Math.atan2(p.vz, Math.max(p.v, 20)) / RAD + 1.5; g.save(); g.beginPath(); g.roundRect(cx - hw, cy - hh, hw * 2, hh * 2, 8); g.clip(); g.translate(cx, cy); g.rotate(-(p.roll || 0)); g.translate(0, pitch * 4); g.fillStyle = '#2f86d6'; g.fillRect(-300, -400, 600, 400); g.fillStyle = '#7a5230'; g.fillRect(-300, 0, 600, 400); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-300, 0); g.lineTo(300, 0); for (let d = -20; d <= 20; d += 5) if (d) { const l = d % 10 ? 10 : 22; g.moveTo(-l, d * 4); g.lineTo(l, d * 4); } g.stroke(); g.restore();
  g.strokeStyle = '#ffd400'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 44, cy); g.lineTo(cx - 18, cy); g.lineTo(cx - 18, cy + 7); g.moveTo(cx + 44, cy); g.lineTo(cx + 18, cy); g.lineTo(cx + 18, cy + 7); g.stroke();
  const cell = (x, name, val, unit) => { g.textAlign = 'center'; g.fillStyle = '#9fb0c0'; g.font = '13px Readex,sans-serif'; g.fillText(name, x, cy - 26); g.fillStyle = '#7CFFB0'; g.font = '600 25px Readex,sans-serif'; g.fillText(val, x, cy + 6); g.fillStyle = '#9fb0c0'; g.font = '13px Readex,sans-serif'; g.fillText(unit, x, cy + 26); }, side = w2 * .5 - (w2 * .5 - hw) / 2; cell(cx - side, S.spd, Math.round(p.v * 3.6 / 5) * 5, S.kmh); cell(cx + side, S.alt, Math.round(p.z / 10) * 10, S.m); g.fillStyle = '#fff'; g.font = '600 15px Readex,sans-serif'; g.textAlign = 'center'; g.fillText(`${S.hdg} ${String(Math.round((p.shown + 360) % 360)).padStart(3, '0')}°`, cx, y0 + h2 - 8); g.restore();
}
