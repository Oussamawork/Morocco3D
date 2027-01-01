// A link that opens the same place, angle and hour: /#at=LAT,LON,ZOOM,PITCH,BEARING&place=hassan&time=20:30&base=map
// Everything after the # stays in the browser and is never sent to the server. Whatever a link says is checked, because anyone can write one.
import { tx, PLACES, t } from './i18n.js';
import { d, say, label } from './dock.js';
const $ = id => document.getElementById(id);

export function readLink(bounds, hash = location.hash) {
  const q = new URLSearchParams(hash.slice(1)), n = (q.get('at') || '').split(',').map(v => /^-?\d{1,3}(\.\d{1,8})?$/.test(v) ? +v : NaN), [[W, S], [E, N]] = bounds, o = {}, [lat, lon, z, p, b] = n;
  if (n.length === 5 && n.every(Number.isFinite) && lat > S && lat < N && lon > W && lon < E) o.view = { center: [lon, lat], zoom: Math.min(19.4, Math.max(10, z)), pitch: Math.min(84, Math.max(0, p)), bearing: b };
  if (Object.hasOwn(PLACES, q.get('place') || '')) o.place = q.get('place'); if (q.get('stop')) o.stop = q.get('stop');
  const h = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(q.get('time') || ''); if (h) o.time = (h[1] * 60 + +h[2]) * 6e4;
  if (q.get('base') === 'map') o.base = 'map'; const u = /^([a-z]{1,12})(?:\.(\d{1,2}))?$/.exec(q.get('tour') || ''); if (u) o.tour = [u[1], +(u[2] || 1)];
  return Object.keys(o).length ? o : null;
}
// a: map, clock (null when live, else "20:30"), sel, base, tour, here (true while the map is centred on the visitor)
export function makeLink(a) {
  const c = a.map.getCenter(), r = (v, k) => +v.toFixed(k), q = [`at=${[c.lat.toFixed(5), c.lng.toFixed(5), r(a.map.getZoom(), 2), Math.round(a.map.getPitch()), Math.round((a.map.getBearing() + 360) % 360)].join(',')}`], s = a.sel(), h = a.clock(), u = a.tour();
  if (u) q.push(`tour=${u}`); else if (s?.kind === 'mark') q.push('place=' + s.id); else if (s?.kind === 'stop') q.push('stop=' + encodeURIComponent(s.id));
  if (h && !u) q.push('time=' + h); if (a.base() === 'map') q.push('base=map'); return `${location.origin}${location.pathname}#${q.join('&')}`;
}
export function startShare(a) {
  $('b-share').onclick = () => {
    if (!a.here()) return send(); const b = document.createElement('button'); b.className = 'yes'; b.textContent = d('anyway'); b.onclick = () => send(); say(d('where'), b, 15000);   // the visitor's own place leaves the device only if they say so
  };
  const send = async () => {
    const url = makeLink(a), s = a.sel(), title = s?.kind === 'mark' ? tx(PLACES[s.id])[0] : t('title'); say();
    if (navigator.share && matchMedia('(pointer:coarse)').matches) try { await navigator.share({ title, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); say(d('copied')); }
    catch { const i = document.createElement('input'); i.readOnly = true; i.value = url; i.dir = 'ltr'; i.setAttribute('aria-label', d('share')); say(d('hand'), i, 30000); i.focus(); i.select(); }
  };
}
export const shareText = () => label('b-share', d('share'));
