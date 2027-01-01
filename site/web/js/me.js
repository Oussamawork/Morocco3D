// The visitor's own position. Nothing happens before the button is pressed and the browser's question is answered with yes.
// The position is kept only in this file's memory: it is never stored, and never sent anywhere.
import { toLocal, ground, clamp } from './geo.js';
import { getLang } from './i18n.js';
import { d, say, label } from './dock.js';
import { narrow } from './layout.js';
const $ = id => document.getElementById(id), rad = Math.PI / 180, AREA = [-7.05, 33.86, -6.62, 34.15];   // the part of the map that has a city
let a, held = false, mode = 'off', watch = null, fix = null, at = null, dir = null, seen = 0, told = false, stale = false, asking = false, prev = 0, dot, ring = '', compass = 0;   // mode: off, wait, free (dot only), on (centred), turn (centred and turning)
export const here = () => mode === 'on' || mode === 'turn';
const metres = m => { const ar = getLang() === 'ar'; return m < 1000 ? `${Math.round(m / 10) * 10} ${ar ? 'م' : 'm'}` : `${(m / 1000).toFixed(1)} ${ar ? 'كم' : 'km'}`; };
const canTurn = () => 'DeviceOrientationEvent' in window && matchMedia('(pointer:coarse)').matches;

export function meText() { label('b-me', d({ off: 'me', wait: 'wait', free: 'again', on: canTurn() ? 'turn' : 'off', turn: 'off' }[mode])); }
function set(m) { mode = m; const b = $('b-me'); b.dataset.mode = m; b.setAttribute('aria-pressed', m !== 'off'); meText(); }
export function startMe(app) {
  a = app; const m = a.map; dot = document.createElement('div'); dot.id = 'me'; dot.hidden = true; dot.innerHTML = '<i></i><b></b>'; $('tags').append(dot);
  m.addSource('me', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  m.addLayer({ id: 'me-ring', type: 'fill', source: 'me', layout: { visibility: 'none' }, paint: { 'fill-color': '#2f7bff', 'fill-opacity': .16, 'fill-outline-color': '#2f7bff' } }, m.getLayer('g-case') ? 'g-case' : undefined);   // off while empty and next to the route lines: every separate group of ground layers draws the whole ground once more (guide.js)
  m.on('dragstart', e => { if (!(e.originalEvent?.touches?.length > 1)) leaveMe(); }); m.on('rotatestart', e => { if (mode === 'turn' && e.originalEvent) set('on'); });
  for (const e of ['touchstart', 'touchend', 'touchcancel']) m.on(e, x => { held = x.originalEvent.touches.length > 0; }); m.on('mousedown', () => { held = true; }); addEventListener('mouseup', () => { held = false; });   // on a slow phone a drag is only announced a frame later, and moving the map before that would end it
  document.addEventListener('visibilitychange', () => { if (mode === 'off') return; if (document.hidden) quiet(); else listen(); });   // no listening in the background
  $('b-me').onclick = press; set('off');
}
export function leaveMe() { if (here()) set('free'); }                 // the map goes somewhere else; the dot stays
function press() {
  if (mode === 'off') { told = false; say(d('private')); set('wait'); return listen(); }
  if (mode === 'wait') return stop(); if (mode === 'free') return centre();
  if (mode === 'on' && canTurn()) return turn(); stop();
}
function quiet() { if (watch != null) navigator.geolocation.clearWatch(watch); watch = null; }
function listen() {
  quiet(); if (!navigator.geolocation) return stop('none'); seen = performance.now();
  watch = navigator.geolocation.watchPosition(got, e => { if (e.code === 1) stop('denied'); else if (mode === 'wait') stop('none'); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 });
}
function stop(why) { quiet(); fix = at = dir = null; ring = ''; stale = false; dot.classList.remove('old'); dot.hidden = true; a.map.getSource('me').setData({ type: 'FeatureCollection', features: [] }); a.map.setLayoutProperty('me-ring', 'visibility', 'none'); removeEventListener('deviceorientationabsolute', face); removeEventListener('deviceorientation', face); set('off'); say(why ? d(why) : ''); }
function got(p) {
  const { longitude: x, latitude: y, accuracy: r, heading: h, speed: v } = p.coords; if (mode === 'off') return;
  if (x < AREA[0] || x > AREA[2] || y < AREA[1] || y > AREA[3]) return stop('outside');
  fix = { x, y, r: r || 0 }; seen = performance.now(); if (stale) { stale = false; dot.classList.remove('old'); }
  if (h != null && !Number.isNaN(h) && v > .7 && performance.now() - compass > 3000) dir = h;
  if (r > 100 && !told) { told = true; say(d('rough', { n: metres(r) })); }
  if (mode === 'wait') { at = [x, y]; centre(); }
}
// the middle of the part of the map that nothing covers
function middle() { const small = narrow(), c = $('card'), p = $('panel'), low = Math.min($('time').getBoundingClientRect().top, small && !c.hidden ? c.getBoundingClientRect().top : 1e9), high = small ? p.hidden ? 60 : p.getBoundingClientRect().bottom : 60; return [innerWidth / 2, low - high < 120 ? innerHeight / 2 : (low + high) / 2 + (low - high) * .1]; }
function centre() {
  a.stop(); set('on'); const [x, y] = middle(), m = a.map, z = clamp(17.4 - Math.log2(Math.max(1, fix.r / 40)), 13, 17.4);
  m.flyTo({ center: at, offset: [0, y - innerHeight / 2], zoom: Math.max(z, Math.min(m.getZoom(), 18.5)), pitch: Math.min(m.getPitch(), 55), duration: a.calm ? 0 : 2400, essential: true });
}
async function turn() {
  try { if (DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') { set('on'); return stopTurn(); } } catch { return stopTurn(); }
  addEventListener('deviceorientationabsolute', face); addEventListener('deviceorientation', face); if (mode !== 'on') return; set('turn'); say(d('turning')); const t = performance.now();
  setTimeout(() => { if (mode === 'turn' && compass < t) stopTurn(); }, 2500);
}
let noTurn = false; function stopTurn() { if (noTurn) return stop(); noTurn = true; set('on'); say(d('nocompass')); }   // the next press switches the position off
function face(e) {
  let h = e.webkitCompassHeading; if (h == null) { if (!e.absolute || e.alpha == null) return; h = 360 - e.alpha; }
  dir = (h + (screen.orientation?.angle ?? 0) + 360) % 360; compass = performance.now();
}
const circle = (x, y, r) => { const [k, l] = [r / (111320 * Math.cos(y * rad)), r / 110900]; return Array.from({ length: 49 }, (_, i) => [x + k * Math.cos(i * 7.5 * rad), y + l * Math.sin(i * 7.5 * rad)]); }, o = {};
export function meFrame(now) {
  const dt = clamp((now - prev) / 1000, 0, .1); prev = now; if (!at || !fix || mode === 'off') return; const m = a.map, k = 1 - Math.exp(-dt * 3);
  at = Math.hypot(fix.x - at[0], fix.y - at[1]) > .003 ? [fix.x, fix.y] : [at[0] + (fix.x - at[0]) * k, at[1] + (fix.y - at[1]) * k];
  if (!stale && !asking && now - seen > 45000) { asking = true; navigator.geolocation.getCurrentPosition(p => { asking = false; got(p); }, () => { asking = false; if (mode === 'off' || performance.now() - seen < 45000) return; stale = true; dot.classList.add('old'); say(d('lost')); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }); }   // silence can also mean that the visitor stands still: ask before saying that the signal is gone
  const key = [at[0].toFixed(6), at[1].toFixed(6), Math.round(fix.r)].join(); if (key !== ring) { ring = key; m.getSource('me').setData({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [circle(...at, clamp(fix.r, 4, 5000))] } }); if (m.getLayoutProperty('me-ring', 'visibility') === 'none') m.setLayoutProperty('me-ring', 'visibility', 'visible'); }
  const see = a.city.project(...toLocal(...at), ground(...at) + 1, o); dot.hidden = !see; if (!see) return;
  dot.style.transform = `translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px)`; const f = dot.firstChild; f.hidden = dir == null; if (dir != null) f.style.transform = `rotateX(${Math.min(52, m.getPitch()).toFixed(0)}deg) rotateZ(${(dir - m.getBearing()).toFixed(1)}deg)`;
  if (!here() || held || m.isMoving()) return;                                  // never fight with a finger or a flight
  const [X, Y] = middle(), far = Math.hypot(o.x - X, o.y - Y), move = {}; if (mode === 'turn' && dir != null) { const b = ((dir - m.getBearing()) % 360 + 540) % 360 - 180; if (Math.abs(b) > 1.5) move.bearing = m.getBearing() + b * k; }
  if (far > 1.5) { const p = m.unproject([o.x, o.y]), q = m.unproject([o.x + (X - o.x) * k, o.y + (Y - o.y) * k]), c = m.getCenter(), j = clamp(1, 0, .01 / (Math.hypot(p.lng - q.lng, p.lat - q.lat) || 1)); move.center = [c.lng + (p.lng - q.lng) * j, c.lat + (p.lat - q.lat) * j]; }
  if (move.center || move.bearing != null) m.jumpTo(move);
}
