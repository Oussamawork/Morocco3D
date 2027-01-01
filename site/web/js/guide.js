// The visitor's guide: stadiums, places to see, getting around, and routes drawn on the map. main.js shows it as a tab and adds it to the cards.
import { GUIDE, CATS, g, stopName } from './guide-data.js';
import { PLACES, SCENES, tx, getLang, oneScript } from './i18n.js';
import { toLngLat, hhmm, hhmmSec, dayStart } from './geo.js';
import { LINES, tramStops, every, paths } from './transit.js';
import { loadBus, buses, direct, closest } from './bus.js';
import { loadNet, plan, nearby, minutes, STATIONS, AIRPORT } from './route.js';
import { matcher, AREAS, areaName, SCHOOLS, schoolName } from './find.js';
import { narrow, small as tight } from './layout.js';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), G = (k, o) => g(getLang(), k, o), bdi = s => `<bdi>${esc(s)}</bdi>`;
const RAIL = '#5b3fa8', COLOR = s => s.mode === 'tram' ? LINES[s.line].css2 : s.mode === 'train' ? RAIL : s.mode === 'bus' ? '#0b7a5b' : s.mode === 'taxi' ? '#a86a00' : '#1f6fe0';
const TEAL = '#0b7a5b', LIVE = 'https://tuto.blassty.ma/en/';
let busLine = null;                                  // the city bus line whose stops are on the map
let app, view = 'home', from = null, to = null, res = null, opt = 0, state = '', picking = false, turn = 0;
const mark = id => ({ id, get n() { return tx(PLACES[id])[0]; }, at: GUIDE[id]?.at || app.marks.find(l => l.id === id).at });
const station = n => ({ get n() { return n === 'Rabat Ville' ? tx(PLACES.rabatville)[0] : n === 'Rabat Agdal' ? tx(PLACES.agdal)[0] : `${name(n)} (${G('trainst')})`; }, at: STATIONS[n] });
const airport = { get n() { return G('air'); }, at: AIRPORT };
const ALSA = 'https://www.alsa.ma/en/rabat/navette-aeroport-rabat';
const unsure = k => k === 'u_city' ? `<p class="g-u"><b>${G('unsure')}</b> ${G(k)} <a href="${LIVE}" target="_blank" rel="noopener">Blassty</a></p><p class="g-c">© OpenStreetMap contributors</p>` : k === 'u_bus' ? `<p class="g-u">${G(k)} <a href="${ALSA}" target="_blank" rel="noopener">${G('source')}</a></p>` : `<p class="g-u"><b>${G('unsure')}</b> ${G(k)}</p>`;
const time = s => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? G('min', { n: m }) : G('hmin', { h: m / 60 | 0, n: String(m % 60).padStart(2, '0') }); };
const dist = m => getLang() === 'ar' ? m < 950 ? `${Math.round(m / 50) * 50 || 50} م` : `${(m / 1000).toFixed(1)} كم` : m < 950 ? `${Math.round(m / 50) * 50 || 50} m` : `${(m / 1000).toFixed(1)} km`;
const name = n => stopName(getLang(), n), place = s => s.n === 'airport' ? G('airport') : name(s.n);

export function startGuide(a) {
  app = a; const m = a.map, w = ['interpolate', ['linear'], ['zoom'], 11, 4, 17, 9], ls = { 'line-cap': 'round', 'line-join': 'round' };
  m.addSource('route', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  m.addSource('busstops', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  m.addLayer({ id: 'g-case', type: 'line', source: 'route', filter: ['!', ['in', ['get', 'mode'], ['literal', ['bus', 'taxi']]]], layout: ls, paint: { 'line-color': '#fff', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 7, 17, 14] } });
  m.addLayer({ id: 'g-line', type: 'line', source: 'route', filter: ['in', ['get', 'mode'], ['literal', ['tram', 'train']]], layout: ls, paint: { 'line-color': ['get', 'color'], 'line-width': w } });
  m.addLayer({ id: 'g-walk', type: 'line', source: 'route', filter: ['==', ['get', 'mode'], 'walk'], layout: { 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': w, 'line-dasharray': [1.2, .7] } });
  m.addLayer({ id: 'g-rough', type: 'line', source: 'route', filter: ['in', ['get', 'mode'], ['literal', ['bus', 'taxi']]], paint: { 'line-color': '#fff', 'line-width': 3, 'line-dasharray': [3, 2.5] } });
  m.addLayer({ id: 'g-stops', type: 'circle', source: 'busstops', layout: { visibility: 'none' }, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 3.5, 17, 9], 'circle-color': '#fff', 'circle-stroke-color': TEAL, 'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 11, 2, 17, 4] } });
  routeShown(false);
}
// Layers on the ground that come after the 3D city make the map draw the whole ground once more, even when they are empty. So they are off unless there is a route.
const routeShown = on => { for (const id of ['g-case', 'g-line', 'g-walk', 'g-rough']) app.map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none'); };
// Only the stops are drawn: the streets between them are not in the data.
function showBus(l, stops) {
  busLine = l; const s = l ? [...new Set(l.dirs.flatMap(v => v.stops))] : []; app.map.getSource('busstops').setData({ type: 'FeatureCollection', features: s.map(q => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: q.at } })) }); app.map.setLayoutProperty('g-stops', 'visibility', s.length ? 'visible' : 'none');
  if (l) frame((stops || s).map(q => q.at).filter(([x, y]) => x > -6.99 && x < -6.7 && y > 33.9 && y < 34.08));
}
// Bus and taxi rides have no mapped road here: a thin dashed straight line shows only where they start and end.
const rough = s => s.mode === 'bus' || s.mode === 'taxi', trace = s => s.geo || (rough(s) ? [s.from?.at || from.at, s.to?.at || to.at] : null);
function draw() {
  const o = res?.options[opt], f = (o?.steps || []).filter(trace).map(s => ({ type: 'Feature', properties: { mode: s.mode, color: COLOR(s) }, geometry: { type: 'LineString', coordinates: trace(s) } }));
  app.map.getSource('route').setData({ type: 'FeatureCollection', features: f }); routeShown(f.length > 0); return o ? [from.at, ...f.flatMap(x => x.geometry.coordinates), to.at] : [];
}
function frame(pts) {
  if (!pts.length) return; const W = innerWidth, H = innerHeight, small = narrow(), side = tight() && !small, rtl = document.dir === 'rtl', under = document.getElementById('panel').getBoundingClientRect().bottom + 32, over = H - document.getElementById('time').getBoundingClientRect().top + 10, x = pts.map(p => p[0]), y = pts.map(p => p[1]);
  app.stop(); app.map.fitBounds([[Math.min(...x), Math.min(...y)], [Math.max(...x), Math.max(...y)]], { padding: small ? { top: Math.min(under, H - over - 40), bottom: over, left: 40, right: 40 } : side ? { top: 80, bottom: over + 50, left: rtl ? 50 : 350, right: rtl ? 350 : 50 } : { top: 90, bottom: 120, left: rtl ? 290 : 430, right: rtl ? 430 : 290 }, pitch: tight() ? 0 : 30, bearing: 0, maxZoom: 17, duration: matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 1600 });
}
async function find() {
  const id = ++turn; res = null; opt = 0; draw(); showBus(null); if (!from || !to) return redraw(); state = 'working'; redraw();
  try {
    await loadNet(); await new Promise(r => setTimeout(r, 30)); if (id !== turn) return; const ms = app.now(), r = plan(from.at, to.at, ms);
    if (r.far) { state = 'outside'; return redraw(); }
    r.ms = ms; res = r; state = ''; redraw(); frame(draw());
    await loadBus().catch(() => null); if (id !== turn || !buses() || r.airport) return; r.bus = direct(from.at, to.at, r.metres).slice(0, r.later || r.none ? 4 : 2); if (r.bus.length) redraw();
  } catch (e) { console.error(e); if (id === turn) { state = 'failed'; redraw(); } }
}
export function routeTo(p) { to = p; from ||= station('Rabat Ville'); view = 'route'; app.select(null); app.open('guide'); find(); title(document.getElementById('panel')); }
const title = p => (p.querySelector('.g-h h2') || p.querySelector('button'))?.focus({ preventScroll: true });
// Drawn again, but whoever uses the keyboard or a screen reader stays at the same button, or begins at the new heading.
const redraw = () => { const p = document.getElementById('panel'); if (app.tab() !== 'guide' || p.hidden) return; const a = document.activeElement, k = p.contains(a) && !a.matches('.g-f input') ? Object.entries(a.dataset)[0] || ['x', ''] : null; panel(p); if (k) { const b = k[0] !== 'go' && p.querySelector(`[data-${k[0]}="${k[1]}"]`); if (b) b.focus({ preventScroll: true }); else title(p); } };
function leave() { turn++; view = 'home'; res = null; state = ''; picking = false; to = null; draw(); showBus(null); redraw(); }

// --- search inside the route form
export const FIRST = { stadium: 2, theatre: 1 };       // the place most visitors mean when several names match equally well
function lookup(q) {
  if (q.trim().length < 2) return []; for (const loose of [false, true]) { const r = match(matcher(q, loose)); if (r.length) return r; } return [];
}
function match(score) {
  const o = [], add = (names, v, w) => { let b = 9; for (const n of names) { const s = score(n); if (s >= 0) b = Math.min(b, s); } if (b === 1 && FIRST[v.id]) b = 0; if (b < 9) o.push([b + w - (w === -2 && b > 2 ? 3 : 0), v]); };
  for (const l of app.marks) add([...Object.values(PLACES[l.id]).map(x => x[0]), ...l.also || []], mark(l.id), -2);
  for (const n of Object.keys(STATIONS)) if (!/Ville|Agdal/.test(n)) add([n, stopName('ar', n)], station(n), -1.5);
  for (const s of tramStops) add([s.n, stopName('ar', s.n)], { n: name(s.n), k: G('tram'), at: toLngLat(s.x, s.y) }, -1);
  for (const a of SCHOOLS) add([a[0], a[1], a[2], a[5]], { n: schoolName(a, getLang()), at: [a[3], a[4]] }, -1); for (const a of AREAS) add([a[0], a[3]], { n: areaName(a, getLang()), at: [a[1], a[2]] }, -.5);
  for (const [n, , x, y] of app.names()) add([n], { n: oneScript(n), at: [x, y] }, .5);
  return o.sort((a, b) => a[0] - b[0] || (FIRST[b[1].id] || 0) - (FIRST[a[1].id] || 0) || a[1].n.length - b[1].n.length).slice(0, 5).map(x => x[1]);
}
function field(p, id, get, set) {
  const i = p.querySelector('#' + id), u = p.querySelector(`#${id}-l`); let hits = [];
  i.oninput = () => { hits = lookup(i.value); u.hidden = !hits.length; u.innerHTML = hits.map((h, k) => `<li><button data-k="${k}">${esc(h.n)}${h.k ? ` <small>${esc(h.k)}</small>` : ''}</button></li>`).join(''); };
  u.onpointerdown = e => e.preventDefault(); u.onclick = e => { const b = e.target.closest('[data-k]'); if (b) { title(p); set(hits[b.dataset.k]); find(); } };
  i.onfocus = () => i.select(); i.onblur = () => setTimeout(() => { if (!i.isConnected || u.contains(document.activeElement)) return; u.hidden = true; i.value = get()?.n || ''; }, 200);
  i.onkeydown = e => { if (e.key === 'Enter' && hits[0]) { set(hits[0]); title(p); find(); } };
}

// --- the panel
const head = (title, back = true) => `<div class="g-h">${back ? `<button class="g-b" data-go="home" aria-label="${G('back')}"><span aria-hidden="true">${document.dir === 'rtl' ? '›' : '‹'}</span></button>` : ''}<h2 tabindex="-1">${title}</h2></div>`;
export function panel(p) {
  const v = view; if (v === 'home') p.innerHTML = `<button class="g-main" data-go="route">${G('plan')}</button>` + ['tourold', 'tournew'].map(k => `<button class="scene" data-tour="${k}"><b>${tx(SCENES[k])[0]}</b><small>${tx(SCENES[k])[1]}</small></button>`).join('') + [...CATS, 'around'].map(c => `<button class="scene" data-go="${c}"><b>${G(c)}</b><small>${c === 'around' ? ['tram', 'train', 'a_air', 'a_taxi'].map(k => G(k)).join(', ') : esc(Object.keys(GUIDE).filter(k => GUIDE[k].cat === c).slice(0, 3).map(k => tx(PLACES[k])[0]).join(', '))}</small></button>`).join('') + `<p class="g-c"><a href="${{ en: '', fr: '/fr', ar: '/ar' }[getLang()]}/places">${G('pages')}</a></p>`;
  else if (v === 'around') p.innerHTML = head(G('around')) + `<div class="g-t">${['a_tram', 'a_train', 'a_city', 'a_air', 'a_taxi', 'a_2030', 'a_help'].map(k => `<h3>${G(k)}</h3><p>${G(k + '1')}</p>${{ a_tram: 1, a_train: 1, a_air: 1, a_city: 1 }[k] ? unsure({ a_city: 'u_city', a_tram: 'u_tram', a_train: 'u_train', a_air: 'u_bus' }[k]) : ''}${k === 'a_tram' ? lines() : k === 'a_city' ? '<div id="g-city"></div>' : ''}`).join('')}<p class="g-c">${G('checked')}</p></div>`;
  else if (v === 'route') { route(p); return; }
  else p.innerHTML = head(G(v)) + Object.keys(GUIDE).filter(k => GUIDE[k].cat === v).map(k => `<button class="scene" data-p="${k}"><b>${esc(tx(PLACES[k])[0])}</b><small>${esc(tx(PLACES[k])[1])}</small></button>`).join('') + (v === 'stadiums' ? `<p class="g-c">${G('stadiumday')}</p>` : '');
  wire(p); for (const b of p.querySelectorAll('[data-tour]')) b.onclick = () => app.scene(b.dataset.tour); for (const b of p.querySelectorAll('[data-p]')) b.onclick = () => app.show(b.dataset.p); for (const b of p.querySelectorAll('[data-stop]')) b.onclick = () => app.showStop(b.dataset.stop); if (v === 'around') city(p.querySelector('#g-city'));
}
function city(d) {
  loadBus().then(b => { if (!d.isConnected) return; const list = v => `<li class="g-d">${G('towards', { d: bdi(v.to) })}</li>` + v.stops.filter(s => s.n).map(s => `<li>${bdi(oneScript(s.n))}</li>`).join('');
    d.innerHTML = `<details class="g-all"><summary>${G('alllines', { n: b.lines.length })}</summary>${b.lines.map((l, i) => `<details data-l="${i}"><summary><i class="g-l" style="background:${TEAL}">${esc(l.ref)}</i>${bdi(l.dirs[0].from)} – ${bdi(l.dirs[0].to)}</summary></details>`).join('')}</details>`;
    for (const e of d.querySelectorAll('[data-l]')) e.ontoggle = () => { if (!e.open || e.querySelector('ol')) return; const l = b.lines[e.dataset.l]; e.insertAdjacentHTML('beforeend', `<button class="g-show">${G('onmap')}</button><ol class="g-s" style="--c:${TEAL}">${l.dirs.map(list).join('')}</ol>`); e.querySelector('.g-show').onclick = () => showBus(l); }; }).catch(() => { d.textContent = G('nobus'); });
}
function wire(p) { for (const b of p.querySelectorAll('[data-go]')) b.onclick = () => { const k = b.dataset.go; if (k === 'home') return leave(); view = k; if (k === 'route') from ||= station('Rabat Ville'); redraw(); document.getElementById('panel').scrollTop = 0; }; }
const lines = () => paths().tram.filter(r => !r.dir).map(r => `<details><summary><i class="g-l" style="background:${LINES[r.line].css2}">${r.line}</i>${bdi(name(r.stops[0].n))} – ${bdi(name(r.to))}</summary><ol class="g-s" style="--c:${LINES[r.line].css2}">${r.stops.map(s => { const o = tramStops.find(q => q.n === s.n)?.lines.find(l => l !== r.line); return `<li><button data-stop="${esc(s.n)}">${bdi(name(s.n))}${o ? `<small>${G('change', { l: o })}</small>` : ''}</button></li>`; }).join('')}</ol></details>`).join('');
const pause = s => s.wait > 420 ? G('wait', { n: Math.round(s.wait / 60) }) + '. ' : '';
function step(s, i, all) {
  const last = i === all.length - 1; if (s.mode === 'walk') { const o = { n: minutes(s.m), m: dist(s.m), p: s.to ? bdi(place(s.to)) : '' }; return s.to && !last ? G('w_to', o) : G('w_end', o); }
  if (s.mode === 'taxi') return G(s.to ? 'x_to' : s.from ? 'x_end' : 'x_all', { n: Math.max(1, Math.round(s.m / 1000)), p: s.to || s.from ? bdi(place(s.to || s.from)) : '' });
  if (s.mode === 'tram') return `${G('t_ride', { l: s.line, d: bdi(name(s.dir)), c: s.count === 1 ? G('stop1') : G('stops', { n: s.count }) })}<small>${G('every', { n: Math.round(s.gap / 60) })}. ${G('t_off', { p: bdi(name(s.to.n)), n: Math.max(1, Math.round((s.arr - s.dep) / 60)) })}</small>`;
  if (s.mode === 'train') return `${G('tr_ride', { l: esc(s.line), d: bdi(name(s.dir)), a: hhmmSec(s.dep), b: hhmmSec(s.arr) })}<small>${pause(s)}${G('t_off', { p: bdi(name(s.to.n)), n: Math.max(1, Math.round((s.arr - s.dep) / 60)) })}</small>`;
  return `${G('b_ride', { p: bdi(place(s.to)), a: hhmmSec(s.dep), b: hhmmSec(s.arr) })}<small>${pause(s)}${G('b_fare')}</small>`;
}
function route(p) {
  const o = res?.options[opt], soon = res?.later && res.options.find(x => x.kind !== 'walk' && x.kind !== 'taxi'), km = res ? Math.max(1, Math.round(res.metres / 1000)) : 0, chip = (k, l) => `<button data-c="${k}">${l}</button>`;
  const el = document.activeElement, typing = p.contains(el) && el.matches('.g-f input') ? [el.id, el.value, el.selectionStart, el.selectionEnd] : null;   // a route can arrive while the next place is being typed
  p.innerHTML = head(G('plan')).replace('</h2>', `</h2><button class="g-sw" data-c="swap" aria-label="${G('swap')}" title="${G('swap')}"><span aria-hidden="true">⇅</span></button>`) + `<div class="g-f"><label for="g-from">${G('from')}</label><input id="g-from" autocomplete="off" placeholder="${G('type')}" value="${esc(from?.n || '')}"><ul id="g-from-l" hidden></ul>
    <label for="g-to">${G('dest')}</label><input id="g-to" autocomplete="off" placeholder="${G('type')}" value="${esc(to?.n || '')}"><ul id="g-to-l" hidden></ul><div class="g-k">${chip('me', G('mine')) + chip('map', G('pick')) + chip('air', G('air'))}</div></div>`
    + `<div aria-live="polite">${picking ? `<p class="g-m">${G('picking')}</p>` : state ? `<p class="g-m">${G(state)}</p>` : ''}</div>`
    + (soon ? `<p class="g-m g-w">${G(dayStart(soon.go) === dayStart(res.ms) ? 'later' : 'tomorrow', { t: hhmm(soon.go) })}</p>` : '')
    + (o ? `<div class="g-o" role="group">${res.options.map((x, i) => `<button data-o="${i}" aria-pressed="${i === opt}"><b>${time(x.secs)}</b><small>${x.kind.split('+').map(k => G(k === 'taxi' ? 'taxi1' : k)).join(' + ')}</small><small dir="ltr">${hhmm(x.go)}–${hhmm(x.end)}</small></button>`).join('')}</div><p class="g-m"><b>${G('leave', { t: hhmm(o.go), a: hhmm(o.end) })}</b></p><ol class="g-r">${o.steps.map((s, i, a) => `<li style="--c:${COLOR(s)}" class="${s.mode}"><button data-i="${i}">${step(s, i, a)}</button></li>`).join('')}</ol>${['tram', 'train', 'bus'].filter(m => o.steps.some(s => s.mode === m)).map(m => unsure('u_' + m)).join('')}${o.steps.some(s => s.lent) ? unsure('u_fri') : ''}<p class="g-c">${G('est')}${o.steps.some(rough) ? ' ' + G('dash') : ''}</p>` : '')
    + (res?.bus?.length ? `<h3 class="g-bh">${G('citybus')}</h3><ul class="g-r">${res.bus.map((x, i) => `<li style="--c:${TEAL}"><button data-bus="${i}">${G('c_ride', { l: esc(x.ref), d: bdi(x.to) })}<small>${G('c_on', { a: bdi(oneScript(x.on.n) || G('noname')), n: minutes(x.a) })}. ${G('c_off', { b: bdi(oneScript(x.off.n) || G('noname')), n: minutes(x.b), c: x.count === 1 ? G('c_1') : G('c_n', { n: x.count }) })}</small></button></li>`).join('')}</ul>${unsure('u_city')}` : '')
    + (res ? `<p class="g-c">${res.airport ? G('taxiair') : km > 1 ? G(res.none ? 'nostop' : res.options.some(x => x.kind === 'taxi') ? 'meter' : 'taxi', { n: km }) : ''}</p>${GUIDE[to?.id]?.cat === 'stadiums' ? `<p class="g-c">${G('stadiumday')}</p>` : ''}` : '');
  wire(p); field(p, 'g-from', () => from, v => { from = v; picking = false; }); field(p, 'g-to', () => to, v => { to = v; });
  if (typing) { const i = p.querySelector('#' + typing[0]); i.focus(); i.value = typing[1]; i.setSelectionRange(typing[2], typing[3]); i.oninput(); }
  const act = { me: locate, map: () => { picking = !picking; app.select(null); redraw(); }, air: () => { from = airport; find(); }, swap: () => { [from, to] = [to, from]; find(); } }; for (const b of p.querySelectorAll('[data-c]')) b.onclick = act[b.dataset.c];
  for (const b of p.querySelectorAll('[data-o]')) b.onclick = () => { opt = +b.dataset.o; redraw(); frame(draw()); };
  for (const b of p.querySelectorAll('[data-bus]')) b.onclick = () => { const x = res.bus[b.dataset.bus]; showBus(x.line, [{ at: from.at }, x.on, x.off, { at: to.at }]); };
  for (const b of p.querySelectorAll('[data-i]')) b.onclick = () => { const l = trace(o.steps[b.dataset.i]); if (l) frame(l); };
}
function locate() {
  const bad = () => { state = 'noloc'; redraw(); }; if (!navigator.geolocation) return bad(); state = 'working'; redraw();
  navigator.geolocation.getCurrentPosition(p => { from = { get n() { return G('mine'); }, at: [p.coords.longitude, p.coords.latitude] }; find(); }, bad, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
}
// A click on the map while a start is being chosen. Returns true when it was used.
export function pickAt(lngLat) { if (!picking) return false; picking = false; from = { get n() { return G('point'); }, at: lngLat }; find(); return true; }
export const routeTags = () => view === 'route' && res ? [from && ['gA', from], to && ['gB', to]].filter(Boolean).map(([id, p]) => [id, p.at, esc(p.n)]) : [];

// --- extra lines on a card
const days = d => new Date(Date.UTC(2026, 0, 4 + d)).toLocaleDateString({ ar: 'ar-MA', fr: 'fr' }[getLang()] || 'en', { weekday: 'long', timeZone: 'UTC' });
let near = {}, stopBy = {};
// Notes and sources, folded on a phone so that the card leaves the place in view. The warning label always shows.
const more = (i, doubt, text) => !text ? doubt ? unsure('u_place') : '' : `<details class="g-more"${tight() ? '' : ' open'}><summary>${doubt ? `<b>${G('unsure')}</b> ` : ''}${G('details')}</summary>${doubt ? `<p>${G('u_place')}</p>` : ''}${text}</details>`;
export function cardExtra(c, sel) {
  const i = sel.kind === 'mark' ? GUIDE[sel.id] : null, s = sel.kind === 'stop' ? tramStops.find(q => q.n === sel.id) : null, p = sel.kind === 'mark' ? mark(sel.id) : s ? { n: s.n, at: toLngLat(s.x, s.y) } : sel.at ? { n: sel.name, at: sel.at } : null; if (!p) return;
  const d = document.createElement('div'), rows = []; d.className = 'g-x';
  if (i) { if (i.open) rows.push([G('open'), i.open === 'always' ? G('always') : `<span dir="ltr">${i.open.join('–')}</span>`]); if (i.fee != null) rows.push([G('price'), i.fee ? G('fee', { n: i.fee }) : G('free')]); }
  d.innerHTML = (rows.length ? `<dl>${rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>` : '') + (i?.shut ? `<p>${G('shut', { d: days(i.shut) })}</p>` : '') + (sel.kind === 'mark' ? '<div class="g-n"></div>' : '') + more(i, i && (Array.isArray(i.open) || i.fee) && !i.src?.startsWith('https://fnm.ma/'), (i?.note ? `<p>${esc(tx(i.note))}</p>` : '') + (i && (i.open || i.fee != null) ? `<p class="g-c">${G('checked')}${i.src ? ` <a href="${esc(i.src)}" target="_blank" rel="noopener">${G('source')}</a>` : ''}</p>` : i?.src ? `<p class="g-c"><a href="${esc(i.src)}" target="_blank" rel="noopener">${G('source')}</a></p>` : '')) + `<button class="go">${G('howto')}</button>`;
  d.querySelector('.go').onclick = () => routeTo(p); c.append(d); const box = d.querySelector('.g-n'); if (!box) return;
  const fill = l => { box.innerHTML = l.length ? `<b>${G('near')}</b><dl>${l.map(x => `<dt>${bdi(name(x.s.n))} <small>${x.s.mode === 'tram' ? G('tram') + ' ' + tramStops.find(q => q.n === x.s.n).lines.join(', ') : G('train')}</small></dt><dd>${G('walkmin', { n: minutes(x.m) })}</dd>`).join('')}</dl>` : ''; };
  const bus = () => { const x = stopBy[sel.id] ??= closest(p.at) || 0; if (x) box.insertAdjacentHTML('beforeend', `${box.children.length ? '' : `<b>${G('near')}</b>`}<dl><dt>${bdi(oneScript(x.s.n))} <small>${G('citybus')} ${x.lines.slice(0, 6).join(', ')}${x.lines.length > 6 ? '…' : ''} (${G('unsure').toLowerCase()})</small></dt><dd>${G('walkmin', { n: minutes(x.m) })}</dd></dl>`); };
  if (near[sel.id]) { fill(near[sel.id]); if (buses()) bus(); } else loadNet().then(() => { near[sel.id] = nearby(p.at, tight() ? 1 : 2).filter(x => x.m < 2600); if (box.isConnected) fill(near[sel.id]); return loadBus(); }).then(() => { if (box.isConnected) bus(); }).catch(() => {});
}
