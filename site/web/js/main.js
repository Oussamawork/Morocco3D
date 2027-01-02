import { sound } from './wrong-places.js';
import { loadGround, ground, sun, sunTimes, toLocal, toLngLat, dayStart, secOfDay, hhmm, hhmmSec, DAY, clamp, mix, smooth, Path } from './geo.js';
import { initPacks, need } from './packs.js';
import { relieve } from './relief.js';
import { askFirst, askPlace } from './first.js';
import { loadTransit, trams, trainsAt, tramStops, LINES } from './transit.js';
import { CityLayer, state, show, live } from './scene.js';
import { sharpen } from './photo.js';
import { choose as pickQuality, light, lean, watchGraphics, progress, trackLoad, firstView, keepTelling, back, remember } from './loading.js';
import { LANDMARKS as OWN } from './models.js';
import { MONUMENTS, NAMED } from './monuments.js';
import { every, pollFlights, pollWeather, weatherAt, movePlanes, status } from './feeds.js';
import { makeStyle, setMood, setBase, setGround, relabel, LABELS } from './style.js';
import { count as tally, ready as tallyReady } from './count.js';
import { fault } from './fault.js';
import { startGuide, panel as guidePanel, cardExtra, pickAt, routeTags, FIRST } from './guide.js';
import { stopName } from './guide-data.js';
import { fold, matcher, AREAS, areaName, areaAt, SCHOOLS, schoolName } from './find.js';
import { low, narrow, small } from './layout.js';
import { startDock, say, watch } from './dock.js';
import { readLink, makeLink, startShare, shareText } from './share.js';
import { startMe, meText, meFrame, leaveMe, here } from './me.js';
import { t, tx, setLang, getLang, firstLang, oneScript, kindOf, PLACES, SCENES } from './i18n.js';

const $ = id => document.getElementById(id), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), ml = window.maplibregl;
const phone = matchMedia('(max-width:820px)').matches || navigator.maxTouchPoints > 1 && innerWidth < 1100, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const quality = pickQuality(phone), stopAs = n => stopName(getLang(), n);
const HOME = { center: [-6.8262, 34.0232], zoom: phone ? 13.9 : 14.6, pitch: 64, bearing: 118 };
const LANDMARKS = [...OWN, ...NAMED, ...MONUMENTS];
// how close to land: gates and small towers are a speck from the usual height
const LARGE = new Set(['pontm6', 'ponth2', 'zoo', 'medinasale', 'airport', 'marina', 'medina', 'rabatville', 'agdal', 'telecom']), landAt = l => l.land || (LARGE.has(l.id) ? 16.4 : l.h <= 18 ? 18.3 : 17.5);
let map, city, base = 'sat', sel = null, following = null, tab = null, ready = false, wx = null, names = [], orbit = null, bare = true;

// --- clock: live, or a chosen moment that can run faster
const clock = { live: true, at: 0, real: 0, speed: 1, playing: true };
const simNow = () => clock.live ? Date.now() : clock.at + (clock.playing ? (performance.now() - clock.real) * clock.speed : 0);
const setTime = (ms, speed = clock.speed, playing = clock.playing) => { const lo = dayStart(Date.now()) - DAY, hi = dayStart(Date.now()) + 3 * DAY - 1; Object.assign(clock, { live: false, at: clamp(ms, lo, hi), real: performance.now(), speed, playing }); drawTime(true); };
const goLive = () => { Object.assign(clock, { live: true, speed: 1, playing: true }); drawTime(true); drawPanel(); };
export const app = { clock, setTime, goLive, state, live, status, get map() { return map; }, get city() { return city; }, scene: k => runScene(k), select: s => select(s), get ready() { return ready; } };
window.rabat = app;
if (/[?&]k=/.test(location.search)) { const u = new URL(location.href); u.searchParams.delete('k'); history.replaceState(null, '', u.pathname + u.search + u.hash); }   // links from the time the map was private

async function start() {
  firstLang(); $('load').className = ''; $('load').querySelector('button')?.remove(); drawText(); trackLoad();
  if (!document.createElement('canvas').getContext('webgl2')) throw new Error('no webgl2');
  if (ml.getRTLTextPluginStatus() === 'unavailable') ml.setRTLTextPlugin(new URL('vendor/rtl.js', location.href).href, false).catch(() => {});
  const link = back && readLink(BOUNDS, back.hash) || readLink(BOUNDS);
  await Promise.all([initPacks(ml).then(() => link || askFirst(phone)), loadGround(), loadTransit()]);
  pollWeather().then(() => drawNow()); pollFlights(); if (link) linkTime(link);
  if (phone) ml.setWorkerCount(1);                                               // Safari would start up to three, each with its own copy of the map's code
  map = new ml.Map({ container: 'map', ...phone ? { maxTileCacheSize: 12 } : {}, style: lean(makeStyle(getLang())), ...HOME, ...link?.view, minZoom: 10, maxZoom: 19.4, maxPitch: 84, maxBounds: BOUNDS, attributionControl: false, pixelRatio: Math.min(devicePixelRatio, quality.dpr), canvasContextAttributes: { antialias: !phone && !light, powerPreference: 'high-performance' }, fadeDuration: 150, dragRotate: true });
  relieve(map);
  const draw = map.triggerRepaint; paint = () => draw.call(map); map.triggerRepaint = () => { if (stride === 1) paint(); return map; };   // the map also asks for pictures itself, to fade names in and out; at rest they wait for the next one of frame()
  map.touchZoomRotate.enableRotation(); map.keyboard.enable(); map.getCanvas().setAttribute('aria-label', t('canvas'));
  map.on('webglcontextrestored', () => location.reload());
  document.addEventListener('visibilitychange', () => { if (!document.hidden && clock.live && Date.now() - status.flights.at > 3e4) pollFlights(); });
  map.on('error', e => console.warn('map', e.error?.message || e));
  await new Promise(r => map.once('style.load', r));
  if (link?.base) { base = link.base; setBase(map, base); }
  city = new CityLayer(quality); map.addLayer(city, LABELS[1]); watchGraphics(map, city); let asked = Date.now(); setInterval(() => { if (!document.hidden && clock.live && Date.now() - asked >= every * 1000) { asked = Date.now(); pollFlights().then(drawPanel); } }, 1000); setInterval(pollWeather, 15 * 6e4);
  sharpen(map, quality.best).catch(e => { console.warn('photo', e.message); tally('problem', 'photo'); });
  (link ? Promise.race([new Promise(r => map.once('render', () => setTimeout(r, 60))), new Promise(r => setTimeout(r, 1000))]) : Promise.resolve()).then(() => city.load()).catch(e => { console.error('city data', e); tally('problem', 'city'); });   // putting the city together keeps the page busy: with a shared place, whose pieces askFirst() does not know, the map asks for its ground first
  requestAnimationFrame(frame);
  await firstView(map, city);
  progress(100); ready = true; tallyReady(); $('load').classList.add('done'); setTimeout(() => $('load').remove(), 900); keepTelling(map, city);
  const go = map.flyTo; map.flyTo = function (o, ...a) { try { askPlace(city, o); } catch (e) { console.warn('ahead', e.message); } return go.call(this, o, ...a); };
  map.on('click', onClick); for (const e of ['dragstart', 'wheel', 'touchstart', 'boxzoomstart']) map.on(e, () => { orbit = null; flight++; if (e !== 'touchstart' && following && e !== 'wheel') stopFollow(); });
  startGuide({ map, marks: LANDMARKS, names: () => names, now: simNow, select, tab: () => tab, open: k => { if (tab !== k) openTab(k); }, stop: () => { stopFollow(); orbit = null; flight++; }, show: goMark, showStop: goStop, scene: runScene });
  startDock(); const now = { map, sel: () => sel, base: () => base, clock: () => clock.live ? null : hhmm(simNow()), tour: () => guide?.where(), here }; startShare(now); const broke = remember(() => new URL(makeLink(now)).hash); if (broke) say(broke, null, 9000); startMe({ map, city, calm, stop: () => { stopFollow(); orbit = null; flight++; } });
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) import('./turn.js').then(m => m.startTurn({ map, walking: () => app.walking, quiet: () => app.walking || !!guide?.where(), stop: () => { guide?.rest(); if (following) stopFollow(); orbit = null; flight++; } })).catch(e => console.warn('turn', e.message));   // a computer: dial, trackpad and keys
  if (!phone && !small() && !link?.place && !link?.tour) openTab('guide'); if (link) openLink(link, true); addEventListener('hashchange', () => { const l = readLink(BOUNDS); if (l) { linkTime(l); openLink(l); } });
  import('./zoo-names.js').then(({ MARKS }) => { LANDMARKS.push(...MARKS); if (MARKS.some(q => q.id === link?.place)) openLink(link, true); }).catch(e => console.warn('names', e.message));
  need('data/places.json', async r => { names = distinct(sound(await r.json())); });
}

// --- a shared link: the view first, then what was open
const linkTime = l => { if (!l.tour) guide?.close(); if (l.time != null) setTime(dayStart(Date.now()) + l.time, 1, true); else if (!clock.live) goLive(); };
// --- guided tours: tour.js comes when one starts
let guide = null;
async function startTour(id, n) { const turn = ++flight; try { guide ||= await import('./tour.js'); } catch { return say(t('err')); } if (turn === flight) guide.open({ map, calm, watch, now: simNow, setTime: ms => setTime(ms, 1, true), goLive, stop: () => { stopFollow(); orbit = null; flight++; }, spin: v => { orbit = v && !calm ? v : null; }, route: k => { select({ kind: 'mark', id: k }); $('card').querySelector('.g-x .go')?.click(); }, lead: e => { if (touched) e?.focus({ preventScroll: true }); }, rest }, id, n); }
function openLink(l, first) {
  if (l.tour) { startTour(...l.tour); return; }
  if (!first) { stopFollow(); orbit = null; flight++; if (l.view) map.jumpTo(l.view); if (base !== (l.base || 'sat')) { base = l.base || 'sat'; setBase(map, base); drawPanel(); } }
  if (LANDMARKS.some(q => q.id === l.place)) { if (l.view) select({ kind: 'mark', id: l.place }); else goMark(l.place); } else if (tramStops.some(s => s.n === l.stop)) { if (l.view) select({ kind: 'stop', id: l.stop }); else goStop(l.stop); }
}

// --- every frame
let slow = 0, easy = 0, ups = 0, sharp = 0, prev = 0, steps = 0, lastOrbit = 0, flight = 0, lastUi = 0, lastMood = 0, chase = null, touched = 0, stride = 1, nth = 0, beat = 16, last = 0, paint = null;
// A phone that draws 60 pictures a second all the time gets hot, and a hot phone slows itself down. While nobody moves the map, 30 pictures a second are enough for the sea and the traffic, on computers after 10 seconds. After half a minute a phone goes down to 20.
for (const e of ['touchstart', 'touchmove', 'pointerdown', 'pointermove', 'wheel', 'keydown']) addEventListener(e, () => { touched = performance.now(); }, { passive: true, capture: true });
const quiet = now => ready && !following && !orbit && !app.walking && !air?.riding() && !guide?.where() && clock.speed <= 10 && now - city.prep.moved > 2000, calmly = now => phone && quiet(now), resting = now => quiet(now) && !city.prep.waiting && now - touched > (phone ? 2000 : 10000);
// one picture in how many? beat: milliseconds between two pictures of this screen, 8 to 17, or 33 on a phone that saves power
const pace = now => resting(now) ? Math.max(1, Math.round((phone && now - Math.max(touched, city.prep.moved) > 30000 ? 50 : 33) / beat)) : 1;
// While the map stands still, a phone draws finer: thin things such as fences and lamp posts no longer break up. At half as many pictures a second, 2 instead of 1.5 points is no more work than moving. A finger on the map brings the usual size back before it moves.
let fine = false, tooMuch = false, held = 0; for (const e of ['touchstart', 'pointerdown', 'wheel']) addEventListener(e, x => { if (x.target.closest?.('#map')) held = performance.now(); }, { passive: true, capture: true });
const points = v => { const stop = map.stop; map.stop = () => map; try { map.setPixelRatio(v); } finally { map.stop = stop; } map.redraw(); };   // drawn again at once: a canvas that changes its size is empty. MapLibre would also let go of the finger that is on the map: the first drag after a rest would do nothing
function finer(now) {
  if (!sharp || light || steps || tooMuch) { if (fine && sharp && !steps) { fine = false; points(sharp); } return; }
  const on = fine ? calmly(now) && now - held > 2000 : phone && resting(now) && now - held > 2000 && now - city.prep.moved > 2500; if (on !== fine) { fine = on; points(fine ? Math.max(sharp, Math.min(devicePixelRatio, 2)) : sharp); }
}
function frame(now) {
  requestAnimationFrame(frame); if (document.hidden || !city) { prev = 0; return; }
  if (now > last) beat = Math.max(6, Math.min(now - last, beat + .02)); last = now;
  finer(now); const n = pace(now); if (n !== stride) { stride = n; prev = 0; } if (++nth % stride) return;
  // step down on slower devices. One long frame, such as a building being put together, counts for little, and when the map runs easily again it gets its quality back
  if (ready && prev && city.ready) {
    const d = (now - prev) / stride; if (d < 400) slow += (Math.min(d, 75) - slow) * .02; easy = slow < 22 ? easy + 1 : 0; sharp ||= map.getPixelRatio();
    const by = slow > 42 && steps < 3 ? 1 : steps && ups < 3 && easy > 500 * 2 ** ups ? -1 : 0;
    if (fine && slow > 24) tooMuch = true;   // too much for this phone: stay with the usual size
    if (by) { steps += by; fine = false; slow = by > 0 ? 0 : 22; easy = 0; if (by > 0) city.lighter(); else { ups++; city.heavier(); city.city.shadows = city.q.lod >= .5 && !!on.shadows; } points(Math.min(sharp, Math.max(1, sharp * .75 ** steps))); }
  } prev = now;
  const ms = simNow(); state.ms = ms; state.sun = sun(ms);
  const T = trams(ms), R = trainsAt(ms); live.trams = T; live.trains = R; movePlanes(clock.live, sel?.id);
  if (now - lastMood > 120) {
    lastMood = now; wx = weatherAt(ms); if (wx) { state.wave = wx.wave_height ?? 1; state.period = wx.wave_period ?? 9; state.wind = (wx.wind_speed_10m ?? 14) / 3.6; state.windDir = wx.wind_direction_10m ?? 320; state.cloud = clamp((wx.cloud_cover ?? 20) / 100, 0, 1); }
    state.night = setMood(map, state.sun, state.cloud, base); if (bare && ready && map.isSourceLoaded('sat')) bare = false;   // until the ground photo is there, the drawn map stands in for it
    setGround(map, bare || base === 'map' || map.getZoom() > 18.2 && following?.kind !== 'flight');
  }
  if (now - lastUi > 500) { lastUi = now; airNews(); drawTime(); drawNow(); drawCard(); if (tab === 'layers') counts(); backStep(); }
  if (app.walking) app.walk.step(now); else camera(now); if (ready) meFrame(now); tags(); rain(now); paint();
}
// once per outage: an empty sky must not look like a quiet one
let airTold = false;
function airNews() { if (status.flights.ok) airTold = false; else if (ready && !airTold && status.flights.ok === false && clock.live && show.flights && !live.planes.length && !app.walking && $('say').hidden && !(narrow() && (sel || guide?.where()))) { airTold = true; say(t('noair'), null, 12000); } }
const find = s => s && (s.kind === 'tram' ? live.trams : s.kind === 'train' ? live.trains : s.kind === 'flight' ? live.planes : []).find(v => v.id === s.id);
const spot = v => { if (v.path) { const o = v.path.at(v.s); return { x: o.x, y: o.y, z: o.z + 3, hdg: 90 - Math.atan2(o.dy, o.dx) * 180 / Math.PI }; } return { x: v.x, y: v.y, z: v.z, hdg: v.hdg }; };
function camera(now) {
  if (following) {
    const v = find(following); if (!v) { stopFollow(); return; }
    if (air && v.kind === 'flight' && inView(v)) { if (!air.riding()) air.board(map, city, stopFollow); const c = $('card'), H = innerHeight; air.fly(v, now, narrow() && !c.hidden ? clamp(H / 2 - (c.offsetTop + 190) / 2, 0, H * .3) : 0); lastOrbit = now; return; }
    const p = spot(v), plane = v.kind === 'flight'; if (plane && !inView(v)) { stopFollow(); map.jumpTo(HOME); return; }
    const dt = clamp((now - (chase?.t || now)) / 1000, 0, .1), k = 1 - Math.exp(-dt * 2.2);
    chase ||= { b: map.getBearing(), z: map.getZoom(), p: map.getPitch(), t: now }; chase.t = now;
    chase.b += (((p.hdg + (plane ? 28 : 9) - chase.b) % 360 + 540) % 360 - 180) * k; chase.z += ((plane ? 16.7 : v.kind === 'tram' ? 19.3 : 18.6) - chase.z) * k; chase.p += ((plane ? 72 : 60) - chase.p) * k;
    // On a phone the card covers the middle of the map: look a little behind the vehicle, so that it stays in the free part above the card.
    const card = $('card'), H = innerHeight, up = narrow() && !card.hidden ? clamp(H / 2 - (card.offsetTop + 104) / 2, 0, H * .27) : 0; chase.up = (chase.up || 0) + (up - (chase.up || 0)) * k;
    const a = chase.p * Math.PI / 180, C = 1.5 * H, back = chase.up * C / (C * Math.cos(a) - chase.up * Math.sin(a)) * 78271.5 * Math.cos(34.02 * Math.PI / 180) / 2 ** chase.z, h = chase.b * Math.PI / 180;
    map.jumpTo({ center: toLngLat(p.x - Math.sin(h) * back, p.y - Math.cos(h) * back), elevation: p.z, bearing: chase.b, pitch: chase.p, zoom: chase.z });
  } else if (orbit) map.jumpTo({ bearing: map.getBearing() + orbit * clamp((now - (lastOrbit || now)) / 16.7, 0, 4) });
  lastOrbit = now;
}
const BOUNDS = [[-7.32, 33.7], [-6.4, 34.32]], inView = p => { const [x, y] = toLngLat(p.x, p.y); return x > -7.5 && x < -6.2 && y > 33.5 && y < 34.3; };
function startFollow(s) { leaveMe(); tally('ride', s.kind); orbit = null; flight++; if (s.kind === 'flight') map.setMaxBounds(null); following = s; chase = null; map.stop(); map.setCenterClampedToGround(false); drawCard(true); }
function stopFollow() { leaveMe(); if (!following) return; const up = following.kind === 'flight'; following = null; chase = null; if (up && air?.riding()) { air.leave(); map.setMaxBounds(BOUNDS); drawCard(true); return; } map.setCenterClampedToGround(true); if (up) { map.setMaxBounds(BOUNDS); map.jumpTo({ zoom: Math.min(map.getZoom(), 12.5), pitch: 55 }); } drawCard(true); }

// --- riding along with a plane: ride.js comes with the first one that is tapped
let air = null, airAsked = 0;
const getAir = () => { if (air || Date.now() - airAsked < 15000) return; airAsked = Date.now(); import('./ride.js').then(m => { air = m; drawCard(true); }).catch(() => {}); };

// --- floating names
const MAIN = new Set(['hassan', 'tower', 'udayas', 'chellah', 'theatre', 'stadium', 'pontm6', 'medina', 'medinasale', 'airport', 'agdal', 'rabatville', 'telecom', 'mausoleum', 'police', 'ibnsina', 'hm6', 'gare']);
function ranked() { const z = map.getZoom(), e = city.eye, R = z > 12.4 ? 1 : 0; return LANDMARKS.filter(l => R && !l.quiet).map(l => [Math.hypot(l.x - e.x, l.y - e.y, (l.gz - e.z) * .5) * (MAIN.has(l.id) ? .3 : 1), l]).filter(a => a[0] < 2600).sort((a, b) => (MAIN.has(b[1].id) - MAIN.has(a[1].id)) || a[0] - b[0]).map(a => a[1]); }
const pool = new Map();
function tags() {
  const want = [], o = {}, z = map.getZoom(), W = innerWidth, H = innerHeight, used = [];
  if (show.flights) for (const p of live.planes) if (following?.id !== p.id || !air) want.push(['f' + p.id, p.x, p.y, p.z + 8 * state.mpp, `${esc(p.flight || p.reg || p.hex)}<small>${p.alt ? Math.round(p.alt * .3048 / 10) * 10 + ' m' : t('gnd')}</small>`, '']);
  if (labels) for (const l of ranked()) want.push(['l' + l.id, l.x, l.y, l.gz + l.h + 6, esc(tx(PLACES[l.id])[0]), 'p']);
  if (labels && z > 14.6) for (const s of tramStops) want.push(['s' + s.n, s.x, s.y, s.z + 6, esc(stopAs(s.n)), '']);
  for (const [id, at, html] of routeTags()) { const [x, y] = toLocal(...at); want.unshift([id, x, y, ground(...at) + 4, html, 'p r']); }
  const plane = air?.riding() && air.cover(); if (plane) used.push(plane);
  const keep = new Set(), [cx, cy] = toLocal(...map.getCenter().toArray());
  for (const [id, x, y, h, html, c] of want) {
    if (!city.project(x, y, h, o) || o.x < -60 || o.x > W + 60 || o.y < (o.x < 340 ? 130 : 70) || o.y > H) continue;
    if (app.walking && id[0] !== 'f' && !app.walk.sees(x, y, h)) continue;
    if (id[0] === 's') { const r = Math.hypot(x - cx, y - cy); if (r > 1100 || following && r < 90) continue; }
    const w = html.replace(/<.*/, '').length * 7.4 + 8; if (c === 'p r') o.x = clamp(o.x, w / 2 + 10, Math.max(w / 2 + 10, W - w / 2 - 10)); const r = [o.x - w / 2, o.y - (c ? 38 : 34), o.x + w / 2, o.y]; if (used.some(u => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] && r[3] > u[1])) continue; used.push(r); keep.add(id);
    let e = pool.get(id); if (!e) { e = document.createElement('div'); e.className = 'tag ' + c; $('tags').append(e); pool.set(id, e); } if (e._h !== html) e.innerHTML = e._h = html;
    e.style.transform = `translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px) translate(-50%,-100%)`;
  }
  for (const [id, e] of pool) if (!keep.has(id)) { e.remove(); pool.delete(id); }
}
let labels = true;

// --- rain, only when the model says so
const drops = Array.from({ length: 260 }, () => [Math.random(), Math.random(), .5 + Math.random()]); let wet = false;
function rain(now) {
  const c = $('rain'), mm = wx?.precipitation || 0; if (mm < .15 || calm) { if (wet) { c.getContext('2d').clearRect(0, 0, c.width, c.height); wet = false; } return; }
  if (c.width !== innerWidth || c.height !== innerHeight) { c.width = innerWidth; c.height = innerHeight; } const g = c.getContext('2d'); wet = true; g.clearRect(0, 0, c.width, c.height); g.strokeStyle = 'rgba(205,220,240,.32)'; g.beginPath();
  const n = Math.min(260, 60 + mm * 90); for (let i = 0; i < n; i++) { const [a, b, s] = drops[i], y = ((b + now / 900 * s) % 1) * (c.height + 40) - 20, x = a * c.width - (y * .08); g.moveTo(x, y); g.lineTo(x - 1.6 * s, y + 19 * s); } g.stroke();
}

// --- picking
function onClick(e) {
  if (app.walking || guide?.grabbed() || pickAt(e.lngLat.toArray())) return;
  const o = {}, hits = [], add = (v, s, r) => { if (city.project(s.x, s.y, s.z, o)) { const d = Math.hypot(o.x - e.point.x, o.y - e.point.y); if (d < r) hits.push([d, v]); } };
  if (show.flights) for (const p of live.planes) add({ kind: 'flight', id: p.id }, p, 30); if (show.tram) for (const v of live.trams) add({ kind: 'tram', id: v.id }, spot(v), 26); if (show.train) for (const v of live.trains) add({ kind: 'train', id: v.id }, spot(v), 30);
  if (hits.length) return select(hits.sort((a, b) => a[0] - b[0])[0][1]); if (air?.riding()) return;   // a tap beside the plane does not end the flight
  for (const l of LANDMARKS) add({ kind: 'mark', id: l.id }, { x: l.x, y: l.y, z: l.gz + l.h * .5 }, clamp(l.h / state.mpp * .5, 14, 70)); for (const s of tramStops) if (map.getZoom() > 14.6) add({ kind: 'stop', id: s.n }, s, 16);
  if (hits.length) { const v = hits.sort((a, b) => a[0] - b[0])[0][1]; select(v); return uncover(v.kind === 'mark' ? LANDMARKS.find(l => l.id === v.id).at : (q => toLngLat(q.x, q.y))(tramStops.find(q => q.n === v.id))); }
  const b = city.city.visible && city.city.hit(...city.ray(e.point.x, e.point.y)); select(b ? { kind: 'bld', id: 'b' + b.t, name: oneScript(b.name) || (b.kind === 2 ? t('mosque') : ''), h: b.h, src: b.src } : null);
}
const goMark = id => { const l = LANDMARKS.find(q => q.id === id); if (phone && tab) openTab(tab); select({ kind: 'mark', id }); fly(l.aim || l.at, landAt(l), 60, l.face ?? map.getBearing(), 0); };
const goStop = n => { const s = tramStops.find(q => q.n === n); if (phone && tab) openTab(tab); select({ kind: 'stop', id: n }); fly(toLngLat(s.x, s.y), 16.8, 62, map.getBearing(), 0); };
function select(s) { if (s) { guide?.close(); if (tab && small()) openTab(tab); if (narrow() && touched) say(''); } if (s?.kind === 'flight') getAir(); if (s?.kind === 'mark') tally('place', s.id); if (following && (!s || s.id !== following.id)) stopFollow(); sel = s; drawCard(true); if (s) lead($('card').querySelector('h2')); else rest(); }
// Keyboards and screen readers: what was pressed has often gone with its panel, so they go on at the answer, or on the map when there is none. Whoever clicked on the map itself stays there.
const lost = () => { const a = document.activeElement; return !a || a === document.body || !!a.closest('[hidden]'); }, lead = e => { if (touched && lost()) e?.focus({ preventScroll: true }); }, rest = () => { if (touched) setTimeout(() => { if (lost() && !app.walking) map.getCanvas().focus({ preventScroll: true }); }); };

// --- card
let cardKey = '';
function drawCard(force) {
  const c = $('card'); if (!sel) { c.hidden = true; cardKey = ''; return; }
  const v = find(sel); let h = '', p = '', rows = [], go = false, extra = '';
  if (['tram', 'train', 'flight'].includes(sel.kind) && !v) { select(null); return; }
  const nowS = secOfDay(state.ms);
  if (sel.kind === 'flight' && air) { go = inView(v); ({ h, p, rows, more: extra } = air.facts(v, go)); }
  else if (sel.kind === 'flight') { go = inView(v); h = v.flight || v.reg || v.hex; p = v.desc || v.type; rows = [[t('alt'), v.alt ? `${Math.round(v.alt * .3048).toLocaleString('en').replace(',', ' ')} m` : t('gnd')], [t('spd'), v.gs ? `${Math.round(v.gs * 1.852)} ${t('kmh')}` : '–'], [t('reg'), v.reg || '–']]; }
  else if (v) { go = true; h = v.kind === 'tram' ? `${t('tram1')} ${v.line}` : `${v.line} ${v.num}`; p = t('to', { n: stopAs(v.to) }); rows = v.stops.map((s, i) => [stopAs(s.n), i === 0 && v.at ? t('at') : hhmmSec(s.t)]); }
  else if (sel.kind === 'mark') { [h, p] = tx(PLACES[sel.id]); }
  else if (sel.kind === 'stop') { const s = tramStops.find(x => x.n === sel.id); h = stopAs(sel.id); p = `${t('stopn')} ${s.lines.join(', ')}`; rows = live.trams.concat().filter(x => x.stops.some(q => q.n === s.n && q.t >= nowS)).map(x => [`${x.line} ${t('to', { n: stopAs(x.to) })}`, x.stops.find(q => q.n === s.n).t]).sort((a, b) => a[1] - b[1]).slice(0, 4).map(([a, b]) => [a, hhmmSec(b)]); }
  else if (sel.kind === 'bld') { h = sel.name || t('building'); rows = [[t('height'), `${Math.round(sel.h)} m`]]; p = sel.src ? t('hs')[sel.src] : ''; }
  else { h = sel.name; p = sel.cat || t('place'); }
  const on = following && following.id === sel.id, key = JSON.stringify([h, p, rows.map(r => r[0]), rows.length, extra, on, go, getLang()]), dds = c.querySelectorAll(':scope>dl dd'); c.hidden = false;
  if (!force && key === cardKey && dds.length === rows.length) { rows.forEach((r, i) => { if (dds[i].textContent !== String(r[1])) dds[i].textContent = r[1]; }); return; } cardKey = key;   // only the numbers changed: keep the buttons, or a tap could be lost
  const f = document.activeElement, had = c.contains(f) ? f.tagName + (f.className ? '.' + f.className : '') : null;
  c.innerHTML = `<button class="x" aria-label="${t('close')}">×</button><h2 tabindex="-1">${esc(h)}</h2><p>${esc(p)}</p>${extra}${rows.length ? `<dl>${rows.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>` : ''}${go ? `<button class="go" aria-pressed="${!!on}">${on ? t('stop') : t('follow')}</button>` : ''}`;
  cardExtra(c, sel); c.querySelector('.x').onclick = () => select(null); if (go) c.querySelector('.go').onclick = () => on ? stopFollow() : startFollow({ kind: sel.kind, id: sel.id }); if (had) c.querySelector(had)?.focus({ preventScroll: true });
}

// --- conditions
const compass = d => ({ en: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], fr: ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'], ar: ['ش', 'ش ق', 'ق', 'ج ق', 'ج', 'ج غ', 'غ', 'ش غ'] })[getLang()][Math.round(d / 45) % 8];
function drawNow() {
  const el = $('now'), ms = simNow(), w = weatherAt(ms), s = sunTimes(dayStart(ms)); el.hidden = !w && phone && status.weather.ok === false; if (!w) { el.innerHTML = `<p style="margin:0;display:block">${status.weather.ok === false ? t('n_err') : t('n_load')}</p>`; return; }
  const later = weatherAt(ms + 18e5), q = w.european_aqi, i = q == null ? null : q <= 20 ? 0 : q <= 40 ? 1 : q <= 60 ? 2 : q <= 80 ? 3 : q <= 100 ? 4 : 5, up = later && later.sea_level_height_msl > w.sea_level_height_msl, nextSun = ms < s.rise ? ['sunrise', s.rise] : ['sunset', s.set];
  const rows = [[t('wind'), `${Math.round(w.wind_speed_10m)} ${t('kmh')} ${compass(w.wind_direction_10m)}`]];
  if (w.wave_height != null) rows.push([t('waves'), getLang() === 'ar' ? `${w.wave_height.toFixed(1)} م، ${Math.round(w.wave_period)} ث` : `${w.wave_height.toFixed(1)} m, ${Math.round(w.wave_period)} s`], [t('tide'), up ? t('rising') : t('falling')], [t('water'), `<bdi dir="ltr">${Math.round(w.sea_surface_temperature)} °C</bdi>`]); if (i != null) rows.push([t('air'), t('aq')[i]]); rows.push([t(nextSun[0]), hhmm(nextSun[1])]);
  const html = `<h2 dir="ltr">${Math.round(w.temperature_2m)}°<span>${w.precipitation > .1 ? w.precipitation.toFixed(1) + ' mm' : ''}</span></h2><dl>${rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><p>${t('model', { t: hhmm(ms) })}</p>`; if (el._h !== html) el.innerHTML = el._h = html;
  if (small()) { el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-expanded', el.classList.contains('open')); } else if (el.hasAttribute('role')) for (const a of ['tabindex', 'role', 'aria-expanded']) el.removeAttribute(a);
}
$('now').onclick = () => { $('now').classList.toggle('open'); drawNow(); }; $('now').onkeydown = e => { if (small() && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); $('now').click(); } };

// --- time bar
function buildTime() {
  $('time').innerHTML = `<div id="clock" dir="ltr"></div><div class="ctl"><button id="golive"></button><button id="play"></button><select id="speed" dir="ltr" aria-label="${t('speed')}">${[1, 10, 60, 180, 300].map(s => `<option value="${s}">${s}×</option>`).join('')}</select></div><div id="track"><canvas width="720" height="14"></canvas><input id="min" type="range" min="0" max="1439" step="1" aria-label="${t('tod')}"></div><div id="date"><button id="dp" aria-label="${t('day')}">‹</button><span id="dl"></span><button id="dn" aria-label="${t('dayn')}">›</button></div>`;
  $('golive').onclick = goLive; $('play').onclick = () => clock.live ? setTime(Date.now(), 1, false) : setTime(simNow(), clock.speed, !clock.playing);
  $('speed').onchange = e => setTime(simNow(), +e.target.value, true); $('min').oninput = e => setTime(dayStart(simNow()) + e.target.value * 6e4, clock.speed, clock.playing);
  $('dp').onclick = () => setTime(simNow() - DAY); $('dn').onclick = () => setTime(simNow() + DAY); barDay = 0; drawTime(true);
}
let barDay = 0;
function drawTime(force) {
  if (!$('clock')) return; const ms = simNow(), d = dayStart(ms), k = Math.round((d - dayStart(Date.now())) / DAY); $('clock').textContent = hhmm(ms);
  $('dl').textContent = k === 0 ? t('today') : k === -1 ? t('yest') : k === 1 ? t('tom') : new Date(ms).toLocaleDateString(getLang() === 'ar' ? 'ar-MA' : getLang(), { weekday: 'long', timeZone: 'UTC' });
  if (document.activeElement !== $('min') || force) $('min').value = Math.floor(secOfDay(ms) / 60); $('min').setAttribute('aria-valuetext', hhmm(ms)); $('golive').textContent = t(clock.live ? 'live' : small() ? 'live1' : 'now'); $('golive').title = t('now'); $('golive').classList.toggle('on', clock.live); $('play').textContent = clock.playing ? '❚❚' : '▶'; $('play').setAttribute('aria-label', clock.playing ? t('pause') : t('play')); $('play').title = clock.playing ? t('pause') : t('play'); $('speed').value = clock.speed; $('dp').disabled = k <= -1; $('dn').disabled = k >= 2;
  if (barDay !== d) { barDay = d; const c = $('track').querySelector('canvas'), g = c.getContext('2d'); for (let x = 0; x < 720; x++) { const a = sun(d + x * 12e4).alt; g.fillStyle = a > 8 ? '#7fb7ea' : a > 0 ? '#f7b27c' : a > -6 ? '#d9694c' : a > -12 ? '#4a4a86' : '#1c2c5a'; g.fillRect(x, 0, 1, 14); } }
}

// --- panels
const LAYERS = ['flights', 'tram', 'train', 'cars', 'people', 'boats', 'sea', 'buildings', 'trees', 'shadows', 'labels'], on = Object.fromEntries(LAYERS.map(k => [k, 1]));
function setLayer(k, v) { on[k] = v; if (k in show) show[k] = !!v; if (k === 'buildings') city.city.visible = !!v; if (k === 'shadows') city.city.shadows = !!v; if (k === 'labels') { labels = !!v; for (const l of LABELS) map.setLayoutProperty(l, 'visibility', v ? 'visible' : 'none'); } }
const note = k => k === 'flights' ? !clock.live ? t('n_off') : status.flights.ok === false ? t('n_err') : status.flights.ok ? `${t('n_flights')}, ${t('n_ago', { s: Math.max(0, Math.round((Date.now() - status.flights.at) / 1000)) })}` : t('n_load') : ['tram', 'train', 'cars', 'people', 'boats', 'sea', 'trees'].includes(k) ? t('n_' + k) : '';
const count = k => k === 'flights' ? clock.live ? live.planes.length : '' : k === 'tram' ? live.trams.length : k === 'train' ? live.trains.length : '';
function counts() { for (const k of LAYERS) { const r = $('r-' + k); if (r) { r.querySelector('output').textContent = count(k); const s = r.querySelector('small'); if (s) s.textContent = note(k); } } }
function openTab(k) { tab = tab === k ? null : k; drawPanel(); }
function drawTabs() { const was = $('tabs').contains(document.activeElement) && document.activeElement.dataset.t; $('tabs').innerHTML = ['guide', 'scenes', 'layers', 'about'].map(k => `<button data-t="${k}" aria-expanded="${tab === k}" aria-controls="panel">${t(k === 'about' && small() ? 'about1' : k)}</button>`).join(''); for (const b of $('tabs').children) b.onclick = () => openTab(b.dataset.t); if (was) $('tabs').querySelector(`[data-t=${was}]`).focus(); }
let panelKey = '';
function drawPanel() {
  const key = tab + getLang() + base; if (key === panelKey) { if (tab === 'layers') counts(); return; } panelKey = key; drawTabs(); const p = $('panel'); p.hidden = !tab; if (!tab) return rest();
  if (tab === 'layers') { p.innerHTML = LAYERS.map(k => `<label class="row" id="r-${k}"><input type="checkbox" ${on[k] ? 'checked' : ''}><span>${t(k)}${note(k) ? `<small>${note(k)}</small>` : ''}</span><output></output></label>`).join('') + `<div class="seg" role="group" aria-label="${t('base')}">${['sat', 'map'].map(b => `<button data-b="${b}" aria-pressed="${base === b}">${t(b)}</button>`).join('')}</div>`;
    for (const k of LAYERS) p.querySelector(`#r-${k} input`).onchange = e => setLayer(k, e.target.checked); for (const b of p.querySelectorAll('[data-b]')) b.onclick = () => { base = b.dataset.b; setBase(map, base); drawPanel(); }; counts(); }
  if (tab === 'guide') guidePanel(p);
  if (tab === 'scenes') { p.innerHTML = Object.entries(SCENES).map(([k, v]) => `<button class="scene" data-s="${k}"><b>${tx(v)[0]}</b><small>${tx(v)[1]}</small></button>`).join(''); for (const b of p.querySelectorAll('.scene')) b.onclick = () => runScene(b.dataset.s); }
  if (tab === 'about') p.innerHTML = `<div id="about">${ABOUT[getLang()].map(x => `<p>${x}</p>`).join('')}<p dir="ltr">${CREDITS}</p></div>`;
}
const CREDITS = '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a> (ODbL), <a href="https://openfreemap.org">OpenFreeMap</a>, <a href="https://openmaptiles.org">OpenMapTiles</a>, <a href="https://overturemaps.org">Overture Maps</a>, Microsoft ML Buildings (ODbL), <a href="https://github.com/zhu-xlab/GlobalBuildingAtlas">GlobalBuildingAtlas</a> (CC BY-NC 4.0). Close-up ground photo: <a href="https://www.esri.com">Powered by Esri</a>. Sources: Esri, Vantor, Earthstar Geographics, and the GIS User Community. Wider ground photo: <a href="https://satellogic-earthview.s3.us-west-2.amazonaws.com/index.html">Satellogic EarthView</a> (CC BY 4.0, modified) and <a href="https://huggingface.co/tacofoundation/sen2sr">SEN2SR</a> (CC0). Contains modified Copernicus Sentinel data 2026 and Copernicus GLO-30 elevation © DLR, Airbus, provided by ESA. Aircraft: <a href="https://adsb.fi">adsb.fi</a>, <a href="https://adsb.lol">adsb.lol</a> (ODbL). Usual routes: <a href="https://github.com/vradarserver/standing-data">Virtual Radar Server standing data</a>. Weather and sea: <a href="https://open-meteo.com">Open-Meteo.com</a> (CC BY 4.0). Trains: <a href="https://github.com/orhazal/oncf-gtfs-unofficial">unofficial ONCF timetable</a>. Built with MapLibre and Three.js. Fonts: Readex Pro and Reem Kufi (OFL). <a href="/licences.txt">All parts and their licences</a>.';
const ABOUT = {
  en: ['A free, non-commercial prototype. Not affiliated with any operator or authority. Do not use it to fly or sail.', '<b>Guide:</b> walking routes use OpenStreetMap paths from December 2026. Travel times are estimates, and opening times and prices were checked in December 2026. City bus lines come from OpenStreetMap and are not confirmed by the operator. Confirm times that matter with the operator.', '<b>Live:</b> aircraft, received by volunteers. Positions arrive every 30 seconds to 5 minutes and are projected in between. Aircraft without a signal, military or state aircraft, and private aircraft whose owners asked not to be shown are left out. Shapes are simplified and the paint is chosen from the airline code, so a real aircraft can look different. Routes are the usual ones for a flight number, not today\'s flight plan.', '<b>Weather model:</b> weather, waves, tide and air quality. They are not measured on the spot.', '<b>Calculated:</b> trams from the announced frequency (every 5 to 20 minutes) and trains from an unofficial timetable copy. The copy has no Friday times for most trains, so Fridays use the times of the other weekdays. Real services can differ.', '<b>Illustration:</b> the people on the busiest places (all invented, nobody is counted or filmed), cars, the coaches and taxis at the bus station, boats, windows, facades, roof surfaces, what stands on the roofs, and street lamps. Boats are never live, nor are the planes parked at the terminal. Trees stand where open satellite pictures of 2022 and 2026 or OpenStreetMap show them; in some districts their number is an estimate, and their kinds are partly guessed. The police cars and officers at the police headquarters and the Parliament are drawn for the picture only and say nothing about the real places. Where each plant in the Parliament\'s garden stands is assumed. The Royal Palace is shown only as visitors photograph it from the square; the guards, staff and their uniforms there are drawn after the custom and do not show how the place is guarded.', 'About 9,000 building heights come from OpenStreetMap, 131,000 are satellite estimates and 12,000 are rough guesses. In the medina, about 1,400 houses fill gaps in the map where the photo shows roofs; their outlines are invented. The same goes for about 440 houses around the Great Mosque of Salé, where yards, trees, benches and lamps are added too. Around 250 minarets stand on mapped mosques, with estimated heights. Monuments are simplified models. The ground photo combines Sentinel-2 colours from spring 2026 with Satellogic detail from late 2022, so new buildings can be missing.', '<b>Privacy:</b> no accounts and no advertising. Only your language choice, and that you have closed the hint about turning the map, stay in this browser, and your last view stays in this tab until you leave, in case the phone closes the page. The map sets no cookies. The site runs at Cloudflare, and as soon as the map opens it also asks Esri for the close-up ground photo, so both receive your IP address, as every website does. To see how the map is used, we count daily totals: visits, countries, device types, places opened and loading problems. We store no IP address and cannot recognise anyone. So that one program cannot fill these totals, our server remembers in its memory for up to half an hour how many messages came from an address. Your location is used only if you ask for it and allow it. It stays in this browser and is not sent to us, but the map loads the pictures of the area around it. A shared link holds the view on your screen, and shows where you are only if you agree.', '<b>Contact:</b> Rabat 3D, <a href="mailto:contact@rabat3d.com">contact@rabat3d.com</a>'],
  fr: ["Prototype gratuit et non commercial, sans lien avec un opérateur ou une autorité. Ne l'utilisez pas pour voler ou naviguer.", "<b>Guide :</b> les trajets à pied suivent les chemins d'OpenStreetMap de décembre 2026. Les durées sont estimées ; horaires et prix ont été vérifiés en décembre 2026. Les lignes de bus urbains viennent d'OpenStreetMap et ne sont pas confirmées par l'exploitant. Confirmez les horaires importants auprès de l'exploitant.", '<b>En direct :</b> les avions, captés par des bénévoles. Les positions arrivent toutes les 30 secondes à 5 minutes et sont prolongées entre-temps. Les avions sans signal, militaires ou d\'État, et les avions privés dont le propriétaire a demandé à ne pas apparaître, ne sont pas affichés. Les formes sont simplifiées et les couleurs choisies selon le code de la compagnie : un avion réel peut être différent. Les trajets sont ceux habituels d\'un numéro de vol, pas le plan de vol du jour.', "<b>Modèle météo :</b> temps, vagues, marée et qualité de l'air. Rien n'est mesuré sur place.", "<b>Calculés :</b> les tramways selon la fréquence annoncée (toutes les 5 à 20 minutes) et les trains selon une copie non officielle de l'horaire. Elle n'a pas d'horaires du vendredi pour la plupart des trains : le vendredi reprend ceux des autres jours de semaine. La réalité peut différer.", '<b>Illustration :</b> les passants des lieux les plus animés (tous inventés, personne n\'est compté ni filmé), voitures, autocars et taxis de la gare routière, bateaux, fenêtres, façades, surface des toits et ce qui s\'y trouve, lampadaires. Les bateaux ne sont jamais en direct, pas plus que les avions garés devant l\'aérogare. Les arbres sont placés selon des images satellite libres de 2022 et 2026 ou OpenStreetMap ; dans certains quartiers leur nombre est estimé, et les espèces sont en partie supposées. Les voitures de police et les agents devant le siège de la police et le Parlement sont un simple décor et ne disent rien des lieux réels. L’emplacement des plantes du jardin du Parlement est supposé. Le Palais royal est montré seulement tel que les visiteurs le photographient depuis la place ; les gardes, le personnel et leurs tenues y sont dessinés selon la coutume et ne disent pas comment le lieu est gardé.', "Environ 9 000 hauteurs de bâtiments viennent d'OpenStreetMap, 131 000 sont estimées par satellite et 12 000 sont approximatives. Dans la médina, environ 1 400 maisons comblent les vides de la carte là où la photo montre des toits ; leurs contours sont inventés. De même pour environ 440 maisons autour de la Grande Mosquée de Salé, où des cours, des arbres, des bancs et des lampadaires sont aussi ajoutés. Environ 250 minarets sont placés sur les mosquées cartographiées, hauteurs estimées. Les monuments sont simplifiés. La photo du sol combine les couleurs de Sentinel-2 (printemps 2026) et le détail de Satellogic (fin 2022) : des bâtiments récents peuvent manquer.", "<b>Vie privée :</b> ni compte ni publicité. Seuls le choix de la langue et le fait que vous avez fermé l'astuce pour tourner la carte restent dans ce navigateur, et votre dernière vue reste dans cet onglet jusqu'à votre départ, au cas où le téléphone fermerait la page. La carte ne dépose aucun cookie. Le site est hébergé chez Cloudflare et, dès son ouverture, la carte demande aussi à Esri la photo rapprochée du sol : tous deux reçoivent votre adresse IP, comme tout site web. Pour savoir comment la carte est utilisée, nous comptons des totaux par jour : visites, pays, types d'appareil, lieux ouverts et problèmes de chargement. Nous n'enregistrons pas d'adresse IP et ne pouvons reconnaître personne. Pour qu'un programme ne puisse pas gonfler ces totaux, notre serveur retient en mémoire, une demi-heure au plus, combien de messages sont venus d'une adresse. Votre position n'est utilisée que si vous le demandez et l'autorisez. Elle reste dans ce navigateur et ne nous est pas envoyée, mais la carte charge les images du secteur autour. Un lien partagé contient la vue à l'écran et ne montre où vous êtes que si vous l'acceptez.", '<b>Contact :</b> Rabat 3D, <a href="mailto:contact@rabat3d.com">contact@rabat3d.com</a>'],
  ar: ['نموذج أولي مجاني وغير تجاري، ولا علاقة له بأي مشغل أو سلطة. لا تعتمد عليه في الطيران أو الملاحة.', '<b>الدليل:</b> تتبع مسارات المشي طرق OpenStreetMap لدجنبر 2026. المدد تقديرية، وقد روجعت الأوقات والأسعار في دجنبر 2026. خطوط حافلات المدينة مأخوذة من OpenStreetMap ولم يؤكدها المشغل. تأكد من المواعيد المهمة لدى المشغل.', '<b>مباشر:</b> الطائرات، ويلتقط إشاراتها متطوعون. تصل المواقع كل 30 ثانية إلى 5 دقائق، ويجري تقديرها فيما بينها. لا تظهر الطائرات بلا إشارة ولا الطائرات العسكرية أو الحكومية ولا الطائرات الخاصة التي طلب أصحابها عدم إظهارها. الأشكال مبسطة والألوان مختارة حسب رمز الشركة، وقد تبدو الطائرة الحقيقية مختلفة. المسارات هي المعتادة لرقم الرحلة وليست خطة رحلة اليوم.', '<b>نموذج الطقس:</b> الطقس والأمواج والمد وجودة الهواء. ليست قياسات ميدانية.', '<b>محسوب:</b> الترامواي حسب التواتر المعلن (كل 5 إلى 20 دقيقة)، والقطارات حسب نسخة غير رسمية من المواعيد. لا تتضمن النسخة أوقات الجمعة لمعظم القطارات، لذلك نستعمل يوم الجمعة أوقات باقي أيام الأسبوع. قد يختلف الواقع.', '<b>رسم توضيحي:</b> الناس في الأماكن الأكثر حركة (كلهم متخيلون ولا يحصى أحد ولا يصور) والسيارات وحافلات المحطة الطرقية وسيارات أجرتها والقوارب والنوافذ والواجهات والأسطح وما عليها ومصابيح الشوارع. القوارب ليست مباشرة أبدا، وكذلك الطائرات المتوقفة أمام المحطة. الأشجار حيث تظهرها صور أقمار صناعية مفتوحة من 2022 و2026 أو OpenStreetMap، وعددها في بعض الأحياء تقديري وأنواعها مقدرة جزئيا. سيارات الشرطة وأفرادها أمام مقر الأمن الوطني والبرلمان رسم للصورة فقط ولا تدل على الواقع في المكانين. ومواضع النباتات في حديقة البرلمان مقدرة. ويظهر القصر الملكي كما يصوره الزوار من الساحة فقط، والحراس والعاملون وأزياؤهم رسم وفق التقاليد ولا يبينون كيف يحرس المكان.', 'نحو 9000 ارتفاع للمباني من OpenStreetMap، و131000 تقدير من الأقمار الصناعية، و12000 تقدير تقريبي. وفي المدينة العتيقة يسد نحو 1400 منزل فراغات الخريطة حيث تظهر الصورة أسطحا، وحدودها متخيلة. وكذلك نحو 440 منزلا حول المسجد الأعظم بسلا، حيث أضيفت أيضا أفنية وأشجار ومقاعد ومصابيح. وضعت نحو 250 مئذنة على المساجد المسجلة بارتفاعات تقديرية. المعالم نماذج مبسطة. تجمع صورة الأرض بين ألوان Sentinel-2 لربيع 2026 وتفاصيل Satellogic لأواخر 2022، وقد تغيب المباني الجديدة.', '<b>الخصوصية:</b> لا حسابات ولا إعلانات. يحفظ المتصفح فقط اختيار اللغة وأنك أغلقت نصيحة تدوير الخريطة، وتبقى آخر صورة للخريطة في هذه النافذة إلى أن تغادر، تحسبا لإغلاق الهاتف للصفحة. ولا تستعمل الخريطة ملفات تعريف الارتباط. الموقع مستضاف لدى Cloudflare، وبمجرد فتح الخريطة تطلب أيضا صورة الأرض القريبة من Esri، لذلك يتلقى كلاهما عنوان IP الخاص بك كما في أي موقع. لمعرفة كيفية استخدام الخريطة نحسب مجاميع يومية: الزيارات والبلدان وأنواع الأجهزة والأماكن المفتوحة ومشاكل التحميل. لا نخزن عناوين IP ولا يمكننا التعرف على أي شخص. وحتى لا يضخم برنامج واحد هذه المجاميع، يتذكر خادمنا في ذاكرته لمدة نصف ساعة على الأكثر عدد الرسائل الواردة من كل عنوان. لا يستعمل موقعك إلا إذا طلبت ذلك وسمحت به. يبقى في هذا المتصفح ولا يرسل إلينا، لكن الخريطة تحمل صور المنطقة المحيطة به. يتضمن الرابط المشترك المنظر الظاهر على شاشتك، ولا يبين مكانك إلا إذا وافقت.', '<b>للتواصل:</b> Rabat 3D، <bdi><a href="mailto:contact@rabat3d.com">contact@rabat3d.com</a></bdi>'],
};

// --- scenes
// What was tapped must not vanish behind its own card: if its foot is covered, slide it up and leave zoom and angle alone.
const uncover = at => { const c = $('card'), r = c.getBoundingClientRect(), p = map.project(at); if (!phone && !low() || c.hidden || (narrow() ? p.y < r.top - (c.querySelector('.g-n:empty') ? 135 : 20) : p.x < r.left - 20 || p.x > r.right + 20)) return; orbit = null; flight++; map.easeTo({ center: at, offset: above(), duration: calm ? 0 : 700, essential: true }); };
let toastT;
function toast(m) { select({ kind: 'msg', id: 'm', name: m, cat: ' ' }); clearTimeout(toastT); toastT = setTimeout(() => { if (sel?.kind === 'msg') select(null); }, 6000); }
// On a phone the open card covers the lower part, or one side when the phone lies on its side: aim for the part of the map that is free. The card grows once the nearest stops are known.
const above = () => { const c = $('card'); if (!phone && !low() || c.hidden) return [0, 0]; if (!narrow()) return [(c.offsetWidth + 14) / 2 * (document.dir === 'rtl' ? 1 : -1), 0]; const top = c.getBoundingClientRect().top - (c.querySelector('.g-n:empty') ? 115 : 0); return [0, Math.max(150, 110 + (top - 110) * .72) - innerHeight / 2]; };
// The ground's height is often still loading when a flight lands, which leaves the place too low or too high in the picture: bring it in once the height is known, unless someone has moved on.
const settle = () => { const was = () => [map.getCenter().lng.toFixed(6), map.getCenter().lat.toFixed(6), map.getZoom().toFixed(3), map.getPitch().toFixed(1)].join(), at = was(); const t0 = performance.now(); let t = t0; const i = setInterval(() => { const now = performance.now(), k = 1 - Math.exp((t - now) / 200); t = now; if (now - t0 > 15000 || map.isMoving() || following || app.walking || was() !== at) return clearInterval(i); const z = map.queryTerrainElevation(map.getCenter()), d = z == null ? 0 : z - map.getCenterElevation(); if (Math.abs(d) > .3) map.setCenterElevation(map.getCenterElevation() + d * (calm ? 1 : k)); }, 50); };
const fly = (center, zoom, pitch, bearing, spin = .012) => { stopFollow(); orbit = null; map.once('moveend', settle); map.flyTo({ center, offset: above(), zoom: zoom - (phone ? .5 : 0), pitch, bearing, duration: calm ? 0 : 3600, essential: true }); if (spin && !calm) { const id = ++flight; map.once('moveend', () => { if (id === flight) orbit = spin; }); } };
function tour(stops) { stopFollow(); orbit = null; const id = ++flight, go = i => { if (id !== flight) return; const [center, zoom, pitch, bearing] = stops[i]; map.flyTo({ center, zoom: zoom - (phone ? .5 : 0), pitch, bearing, duration: calm ? 0 : i ? 7000 : 3600, curve: 1.1, essential: true }); map.once('moveend', () => { if (id !== flight) return; orbit = calm ? null : .03; setTimeout(() => { if (id === flight) { if (i + 1 < stops.length) { orbit = null; go(i + 1); } else orbit = .01; } }, 4200); }); }; go(0); }
function runScene(k) {
  tally('scene', k); if (tab && k.startsWith('tour')) openTab(tab); if (k.startsWith('tour')) { select(null); return startTour(k.slice(4)); } guide?.close();
  const d = dayStart(simNow()), s = sunTimes(d); select(null); if (phone && tab) openTab(tab);
  if (k === 'sunset') { setTime(s.set - 14 * 6e4, 10, true); fly([-6.8372, 34.0318], 16.1, 74, sun(s.set).az - 4, .004); }
  if (k === 'heritage') { if (state.sun.alt < 8) setTime(d + 15.2 * 36e5, 1, true); tour([[[-6.8231, 34.0066], 16.6, 62, 60], [[-6.8375, 34.0128], 17, 66, -10], [[-6.8402, 34.0215], 16.9, 66, 30], [[-6.8366, 34.0308], 17, 66, 35], [[-6.8203, 34.0335], 17, 64, 330], [[-6.8226, 34.0238], 16.6, 62, 330]]); }
  if (k === 'bridge') { if (state.sun.alt < 6) setTime(d + 15.5 * 36e5, 1, true); fly([-6.7597, 33.9385], 15.3, 72, 330, .012); }
  if (k === 'tower') { setTime(s.set + 50 * 6e4, 1, true); fly([-6.8056, 34.0196], 15.9, 74, 300, .02); }
  if (k === 'match') { setTime(s.set + 75 * 6e4, 1, true); fly([-6.88907, 33.95979], 16.4, 62, 30, .02); }
  if (k === 'rush') { setTime(d + 6.5 * 36e5, 180, true); fly([-6.8330, 34.0150], 14.9, 60, 25, .008); }
  if (k === 'surf') { goLive(); fly([-6.8440, 34.0352], 16, 72, 118, .004); }
  if (k === 'tram') {                                             // jump to the next moment a line 1 tram heads onto the bridge
    let from = simNow(), v; const h = secOfDay(from) / 3600; if (h < 7.4 || h > 22) from = d + 10 * 36e5;
    for (let i = 0; i < 200 && !v; i++) { v = trams(from + i * 5000).find(x => x.line === 'L1' && x.to.startsWith('Madinat') && x.s > 3300 && x.s < 3700); if (v) setTime(from + i * 5000, 1, true); }
    if (!v) return toast(t('notram')); live.trams = trams(simNow()); select({ kind: 'tram', id: v.id }); startFollow({ kind: 'tram', id: v.id }); }
  if (k === 'train') { const inside = x => { const o = x.path.at(x.s), l = toLngLat(o.x, o.y); return l[0] > -6.95 && l[0] < -6.7 && l[1] > 33.9 && l[1] < 34.12; }; let ms = simNow(), v = []; for (let i = 0; i < 720 && !v.length; i++) { v = trainsAt(ms + i * 12e4).filter(inside); if (v.length && i) setTime(ms + i * 12e4, 1, true); }
    if (!v.length) return toast(t('notrain')); live.trains = v; select({ kind: 'train', id: v[0].id }); startFollow({ kind: 'train', id: v[0].id }); }
  if (k === 'flight') { goLive(); movePlanes(true); const v = live.planes.filter(p => p.alt > 0 && inView(p)).sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0]; if (!v) return toast(t(status.flights.ok === false && !live.planes.length ? 'noair' : 'noplane')); select({ kind: 'flight', id: v.id }); startFollow({ kind: 'flight', id: v.id }); }
}

// --- search
// places that repeat a landmark of this map under a misspelt name, or in the wrong spot
const COPIES = new Set(['Stade Mly Abdlah', 'Stade Molay Abdellah', 'Prince Moulay Abdellah Stadium', 'Complexe sportif Prince Moulay Abdellah', 'المجمع الرياضي الأمير مولاي عبد الله', 'صومعة حسان', 'Hassan Tower - صومعة حسان', 'مسجد حسان العمر', 'مسجد حسان الرباط', 'Mausoleum of Mohammed V', 'Mausolée De Hassan', 'Théâtre National Mohammed V', 'Le parlement', 'Mosque Moulay Sliman مسجد مولاي سليمان']);
let hits = [], pick = 0;
// Leaves out places that carry a landmark's own name (their spot is often wrong) and the same name and kind twice within about 600 m.
function distinct(list) {
  const own = new Set(LANDMARKS.flatMap(l => [...Object.values(PLACES[l.id]).map(v => v[0]), ...l.also || []].map(fold)).concat(AREAS.flatMap(a => [fold(a[0]), fold(a[3])]))), seen = new Map();
  return list.filter(([n, c, x, y]) => { const k = fold(n.split(',')[0]).trim(); if (COPIES.has(n) || own.has(k) || k === 'kasbah des gnaouas' && y < 34.05) return false;   // that kasbah is in Sale; the second entry sits in Rabat
    const at = seen.get(k) || []; if (at.some(([u, v, d]) => { const m = Math.hypot((u - x) * 92, (v - y) * 111); return m < .15 || d === c && m < .6; })) return false; seen.set(k, [...at, [x, y, c]]); return true; });
}
function search() {
  const text = $('q').value.trim(), lang = getLang(); if (fold(text).length < 2) return closeHits(); let out = [];
  for (const loose of [false, true]) {                               // a letter may be wrong only when nothing else fits
    const score = matcher(text, loose), best = names => Math.min(...names.map(n => { const s = score(n); return s < 0 ? 99 : s; })), add = (names, title, kind, go, w = 0, more = {}) => { const s = best(names); if (s < 99) out.push({ s: s + w - (w === -2 && s > 2 ? 3 : 0), title, kind, go, ...more }); };   // a landmark that sounds right comes before a shop that is spelt right
    for (const p of live.planes) { const n = p.flight || p.reg || p.hex; if (!loose && fold(n).includes(fold(text))) out.push({ s: -3, title: n, kind: t('flights'), go: () => { select({ kind: 'flight', id: p.id }); if (inView(p)) startFollow({ kind: 'flight', id: p.id }); } }); }
    for (const l of LANDMARKS) add([...Object.values(PLACES[l.id]).map(v => v[0]), ...l.also || []], tx(PLACES[l.id])[0], '', () => { select({ kind: 'mark', id: l.id }); fly(l.aim || l.at, landAt(l), 62, l.face ?? map.getBearing(), 0); }, -2, { first: FIRST[l.id] || 0 });
    for (const s of tramStops) add([s.n, stopName('ar', s.n)], stopAs(s.n), t('stopn'), () => { select({ kind: 'stop', id: s.n }); fly(toLngLat(s.x, s.y), 16.8, 62, map.getBearing(), 0); }, -1);
    for (const a of AREAS) add([a[0], a[3]], areaName(a, lang), t(a[4] ? 'town' : 'district'), () => { select({ kind: 'place', id: 'p', name: areaName(a, lang), cat: t(a[4] ? 'town' : 'district'), at: [a[1], a[2]] }); fly([a[1], a[2]], 15.6, 56, map.getBearing(), 0); }, -.5);
    for (const a of SCHOOLS) { const n = schoolName(a, lang), at = [a[3], a[4]]; add([a[0], a[1], a[2], a[5]], n, t('uni'), () => { select({ kind: 'place', id: 'p', name: n, cat: t('uni'), at }); fly(at, 17, 60, map.getBearing(), 0); }, -1); }
    for (const [n, c, x, y] of names) add([n], n, kindOf(c), () => { select({ kind: 'place', id: 'p', name: oneScript(n), cat: kindOf(c), at: [x, y] }); fly([x, y], 17, 58, map.getBearing(), 0); }, .5, { at: [x, y] });
    if (out.length) break;
  }
  hits = out.sort((a, b) => a.s - b.s || (b.first || 0) - (a.first || 0) || a.title.length - b.title.length).slice(0, 8); pick = 0; $('hits').hidden = false; $('q').setAttribute('aria-expanded', 'true');
  for (const h of hits) if (h.at && hits.some(o => o !== h && fold(o.title) === fold(h.title))) h.kind = [h.kind, t('near', { n: areaName(areaAt(...h.at), lang) })].filter(Boolean).join(' · ');   // several shops of one name: say which is which
  $('hits').innerHTML = hits.length ? hits.map((h, i) => `<li role="option" id="hit-${i}" data-i="${i}"><span>${esc(h.title)}</span><small>${esc(h.kind)}</small></li>`).join('') : `<li role="option" aria-disabled="true">${t('none')}</li>`; picked();
}
function picked() { [...$('hits').children].forEach((l, i) => { l.setAttribute('aria-selected', i === pick && !!hits.length); if (i === pick) l.scrollIntoView({ block: 'nearest' }); }); if (hits.length) $('q').setAttribute('aria-activedescendant', 'hit-' + pick); else $('q').removeAttribute('aria-activedescendant'); }
const closeHits = () => { $('hits').hidden = true; $('q').setAttribute('aria-expanded', 'false'); $('q').removeAttribute('aria-activedescendant'); }, choose = i => { const h = hits[i]; if (h) { if (tab) openTab(tab); closeHits(); $('q').blur(); h.go(); } };
$('q').oninput = search; $('q').onfocus = search; $('q').onblur = () => setTimeout(closeHits, 180); $('hits').onpointerdown = $('hits').onmousedown = e => e.preventDefault(); $('hits').onclick = e => { const l = e.target.closest('[data-i]'); if (l) choose(+l.dataset.i); };   // on click: closing the list earlier lets a tap fall through to the button behind it
$('q').onkeydown = e => { if (e.key === 'Enter') { if (!$('hits').hidden) choose(pick); } else if (e.key === 'Escape') { closeHits(); $('q').blur(); } else if (/^Arrow(Up|Down)$/.test(e.key) && hits.length) { e.preventDefault(); if ($('hits').hidden) return search(); pick = clamp(pick + (e.key === 'ArrowDown' ? 1 : -1), 0, hits.length - 1); picked(); } };

// --- the back button and gesture of a phone close what is open, as in an app, instead of leaving the map
const shut = () => { if (app.walking) app.walk.leave(); else if (!$('hits').hidden) { closeHits(); $('q').blur(); } else if (guide?.where()) { guide.close(); rest(); } else if (sel) select(null); else if (tab && small()) openTab(tab); else return false; return true; };
let going = 0, walked = false;
function backStep() {                                                // one extra step in the history while something is open
  if (walked && !app.walking && lost()) foot.focus({ preventScroll: true }); walked = app.walking;
  if (!ready || !phone && !small() || Date.now() - going < 1500) return; const open = app.walking || guide?.where() || sel || tab && small() || !$('hits').hidden, have = history.state?.open === 1;
  if (open && !have) history.pushState({ open: 1 }, ''); else if (!open && have) { going = Date.now(); history.back(); }
}
addEventListener('popstate', () => { if (Date.now() - going < 1500) going = 0; else if (ready && (phone || small())) shut(); });

// --- walk mode: its module comes with the first tap
ABOUT.en.splice(6, 0, '<b>Streets up close:</b> streets, squares and their names follow OpenStreetMap from December 2026, and road widths are partly estimated. Parked cars, paving, lane lines, name signs, the gardens of the villas and between large buildings, lawns, earth, car parks and most trees between the houses of Tabriquet, lawns, trees and furniture around the hospitals, the ground of empty plots and the walls round them, and the shop fronts, goods and wooden roofs of the medina and its central market are illustration. So are the benches, lamps, palms and flower beds on Place Bab El Had and Place Al Joulane, and the steps round the large fountain.');
ABOUT.fr.splice(6, 0, "<b>Rues de près :</b> rues, places et noms suivent OpenStreetMap (décembre 2026) ; la largeur des rues est en partie estimée. Voitures garées, pavage, marquage au sol, plaques de rue, jardins des villas et entre les grands bâtiments, pelouses, terre, parkings et la plupart des arbres entre les maisons de Tabriquet, pelouses, arbres et mobilier autour des hôpitaux, sol des terrains vides et murs qui les entourent, devantures, marchandises et toits en bois de la médina et du marché central sont des illustrations, comme les bancs, lampadaires, palmiers et massifs de la place Bab El Had et de la place Al Joulane, et les marches autour de la grande fontaine.");
ABOUT.ar.splice(6, 0, '<b>الشوارع عن قرب:</b> تتبع الشوارع والساحات وأسماؤها OpenStreetMap لدجنبر 2026، وعرض الطرق مقدر جزئيا. السيارات المتوقفة والتبليط وخطوط الطرق ولوحات الأسماء وحدائق الفيلات وما بين المباني الكبيرة والعشب والتراب ومواقف السيارات ومعظم الأشجار بين منازل تابريكت والعشب والأشجار والأثاث حول المستشفيات وأرضية القطع الفارغة وأسوارها وواجهات الدكاكين والسلع والسقوف الخشبية في المدينة العتيقة والسوق المركزي رسم توضيحي، وكذلك المقاعد والمصابيح والنخيل وأحواض النباتات في ساحة باب الأحد وساحة الجولان، والدرجات حول النافورة الكبيرة.');
ABOUT.en[6] += ' The park between the Royal Theatre and the Moulay Youssef bridge is assumed in part: satellite pictures still show a building site there.';
ABOUT.fr[6] += " Le parc entre le Théâtre Royal et le pont Moulay Youssef est en partie supposé : les photos satellite y montrent encore un chantier.";
ABOUT.ar[6] += ' المنتزه بين المسرح الملكي وجسر مولاي يوسف مفترض جزئيا: صور الأقمار الصناعية ما زالت تظهر ورشا هناك.';
ABOUT.en[6] += ' At Rabat Zoo the map shows which animal lives where; how many there are and where they stand is illustration. Around the central market and the Great Mosque, the outlines of the running track, pitches and courts come from OpenStreetMap. The stalls, carts, delivery tricycles, people, benches, planting and paved yards there are illustration.';
ABOUT.fr[6] += " Au zoo, la carte indique où vit chaque espèce ; le nombre d'animaux et leur place sont une illustration. Autour du marché central et de la Grande Mosquée, le contour de la piste et des terrains de sport vient d'OpenStreetMap. Étals, charrettes, triporteurs, personnes, bancs, plantations et cours pavées y sont des illustrations.";
ABOUT.ar[6] += ' وفي حديقة الحيوانات تبين الخريطة مكان كل نوع، أما عدد الحيوانات ومواضعها فرسم توضيحي. وحول السوق المركزي والمسجد الأعظم، حدود حلبة الجري والملاعب من OpenStreetMap. أما البسطات والعربات والدراجات ثلاثية العجلات والأشخاص والمقاعد والمزروعات والساحات المبلطة فرسم توضيحي.';
ABOUT.en.splice(7, 0, '<b>Rabat and Salé beaches:</b> the outline of the promenade building, its roof walks, the steps and the jetties follow OpenStreetMap. Its shop fronts, railings and planting, the café tables, parasols, surfboards, rowing boats and football pitches are illustration, and the waves only follow the size in the sea forecast.');
ABOUT.fr.splice(7, 0, '<b>Plages de Rabat et de Salé :</b> le contour du bâtiment de la promenade, les allées de son toit, les escaliers et les jetées suivent OpenStreetMap. Ses vitrines, garde-corps et plantations, les tables, parasols, planches de surf, barques et terrains de foot sont des illustrations ; les vagues ne suivent que la hauteur prévue en mer.');
ABOUT.ar.splice(7, 0, '<b>شاطئا الرباط وسلا:</b> يتبع محيط مبنى الممشى وممرات سطحه والأدراج وحواجز الأمواج OpenStreetMap. أما واجهاته وأسواره ونباتاته والطاولات والمظلات وألواح ركوب الأمواج والقوارب وملاعب الكرة فهي للتوضيح فقط، والأمواج لا تتبع سوى العلو المتوقع في البحر.');
ABOUT.en.splice(7, 0, '<b>Hassan II Park and the river promenade:</b> lawns, paths, pitches and fountains follow OpenStreetMap. Their look follows a few photographs. The places of hedges, trees (also along the avenues beside it), lamps and benches, the ramps, the climbing holds and the grass along the old wall are illustration.');
ABOUT.fr.splice(7, 0, "<b>Parc Hassan II et promenade du fleuve :</b> pelouses, allées, terrains et fontaines suivent OpenStreetMap ; leur aspect suit quelques photos. L'emplacement des haies, arbres (aussi le long des avenues voisines), lampadaires et bancs, les rampes, les prises d'escalade et l'herbe au pied de la vieille muraille sont des illustrations.");
ABOUT.ar.splice(7, 0, '<b>حديقة الحسن الثاني ومتنزه ضفة النهر:</b> تتبع المساحات الخضراء والممرات والملاعب والنافورات OpenStreetMap، ويتبع شكلها بعض الصور. أماكن الأسيجة النباتية والأشجار (أيضا على الشوارع المجاورة) والمصابيح والمقاعد، والمنحدرات ومقابض التسلق والعشب عند السور القديم رسم توضيحي.');
const foot = document.createElement('button'); foot.id = 'b-walk'; foot.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 5.2v-.1M9 21l2.4-6 2.6 2.6V21M6.8 12.4 9 9.2l3.4-.7 1.6 3 3 1.2M12.4 8.5l-1 6.5"/></svg><span></span>';
app.goWalk = async (at, bearing) => { if (!ready || app.walking) return; foot.disabled = true; try { app.walk ||= await import('./walk.js'); guide?.close(); stopFollow(); orbit = null; flight++; await app.walk.enter(app, at || (map.getZoom() < 15 ? FIRST_WALK : null), at ? bearing : map.getZoom() < 15 ? 157 : undefined); } catch (e) { console.warn('walk', e.message); say(t('err'), null, 9000); } foot.disabled = false; };
const FIRST_WALK = [-6.8362, 34.01845]; foot.onclick = () => app.goWalk(); ($('dock') || document.body).append(foot); const footText = () => { foot.lastChild.textContent = foot.title = { en: 'Walk', fr: 'Marcher', ar: 'تجوّل' }[getLang()]; }; setTimeout(footText); $('lang').addEventListener('click', footText);
function drawText() { document.title = t('tab'); $('brand').textContent = t('title'); $('q').placeholder = t('search'); $('q').setAttribute('aria-label', t('search')); if ($('loadt')) $('loadt').textContent = t('loading'); for (const b of $('lang').children) b.setAttribute('aria-pressed', b.dataset.l === getLang()); panelKey = ''; shareText(); meText(); guide?.text(); buildTime(); drawTabs(); if (map) { map.getCanvas().setAttribute('aria-label', t('canvas')); relabel(map, getLang()); drawPanel(); drawNow(); drawCard(true); } }
for (const b of $('lang').children) b.onclick = () => { setLang(b.dataset.l); if (location.pathname !== '/') history.replaceState(history.state, '', '/' + location.search + location.hash); drawText(); };   // / remembers the choice, /fr and /ar would not
addEventListener('keydown', e => { if (e.key === 'Escape' && document.activeElement !== $('q')) { if (guide?.where()) { guide.close(); rest(); } else if (sel) select(null); else if (tab && small()) openTab(tab); } if (e.key === '/' && !document.activeElement?.matches('input:not([type=range]),textarea')) { e.preventDefault(); $('q').focus(); } });

start().catch(e => { if (ready) return fault('start', e);   // the map itself stands
  console.error(e); const gl = e.message === 'no webgl2'; tally('problem', gl ? 'nowebgl' : 'start'); window.noMap(t(gl ? 'fail' : 'err'), gl); });   // noMap is in index.html, where it also works when this file does not
for (const q of ['(max-width:820px)', '(min-width:500px) and (max-height:500px)']) matchMedia(q).addEventListener('change', () => { drawTabs(); drawTime(true); if (ready) drawNow(); });
