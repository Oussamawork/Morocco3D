// What the visitor sees while the map is still arriving, and the lighter version for weak phones and slow lines.
import { net, askAgain } from './packs.js';
import { getLang } from './i18n.js';
import { count } from './count.js';

const SAY = {
  en: { got: '{n} MB loaded', slow: 'Slow connection. The map will appear in a moment.', more: 'Loading the rest of the map', off: 'No internet connection right now', bad: 'Part of the map did not arrive.', again: 'Try again', back: 'The map needed too much memory and started again. It continues here with a little less detail.', gone: 'This phone ran out of graphics memory. Close other tabs and reload the page.' },
  fr: { got: '{n} Mo chargés', slow: 'Connexion lente. La carte arrive dans un instant.', more: 'Chargement du reste de la carte', off: 'Pas de connexion internet pour le moment', bad: "Une partie de la carte n'est pas arrivée.", again: 'Réessayer', back: "La carte demandait trop de mémoire et a redémarré. Elle continue ici avec un peu moins de détails.", gone: "Ce téléphone manque de mémoire graphique. Fermez d'autres onglets et rechargez la page." },
  ar: { got: 'تم تحميل {n} م.ب', slow: 'الاتصال بطيء. ستظهر الخريطة بعد لحظات.', more: 'جار تحميل بقية الخريطة', off: 'لا اتصال بالإنترنت الآن', bad: 'لم يصل جزء من الخريطة.', again: 'حاول مجددا', back: 'احتاجت الخريطة إلى ذاكرة أكثر من المتاح فأعيد تشغيلها. وهي تتابع هنا بتفاصيل أقل قليلا.', gone: 'نفدت ذاكرة الرسوميات في هذا الهاتف. أغلق علامات تبويب أخرى وأعد تحميل الصفحة.' },
};
const say = k => (SAY[getLang()] || SAY.en)[k], $ = id => document.getElementById(id), kept = { get n() { try { return +sessionStorage.getItem('rl-gl') || 0; } catch { return 0; } }, set n(v) { try { sessionStorage.setItem('rl-gl', v); } catch { /* private window */ } } };

// Where the visitor was, kept in this tab only. A page that ends normally takes the note with it; when it is still there, the phone closed the page (or took the graphics away), and the map opens at the same place.
const store = (k, v) => { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch { /* private window */ } }, read = k => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } };
const note = read('rl-at'), age = Date.now() - (note?.t || 0); store('rl-at'); let broke = false;
if (Date.now() - (read('rl-gl-t') || 0) > 12e5) kept.n = 0;            // twenty quiet minutes: full detail again
const closed = !!note && note.seen && age < 3e4 && !note.lost; if (closed) { kept.n++; store('rl-gl-t', Date.now()); }   // closed while someone was looking
export const back = note && age < 6e5 && kept.n < 4 ? { hash: note.hash, told: closed || note.lost && note.seen } : null;
export function remember(link) {
  const put = lost => store('rl-at', JSON.stringify({ hash: link(), t: Date.now(), seen: !document.hidden, lost })); setInterval(() => { if (!document.hidden && !broke && !left) put(); }, 3000);
  let left = false;   // browsers say "hidden" once more after the page was left: that must not bring the note back
  document.addEventListener('visibilitychange', () => { if (!broke && !left) put(); }); addEventListener('pagehide', () => { left = true; if (!broke) store('rl-at'); }); addEventListener('pageshow', e => { left = false; if (e.persisted && !broke) put(); });
  watchGraphics.lost = () => { broke = true; put(true); };
  if (back?.told) { if (closed) count('problem', 'closed'); return say('back'); }
}

// weak phone, data saver, very slow line, or the graphics chip gave up before.
// Brave makes up the memory size (anything from half a gigabyte to the true one), so that websites cannot recognise a visitor. Believing it showed strong computers the plainest version: no leaves, hardly a car, simple monuments.
// Whoever turns out to be too slow after all is helped by the steps in main.js, and by kept.n after a crash. A line called 3g (often just a slow answer) is measured instead: see keepTelling.
const c = navigator.connection || {}, memory = navigator.brave ? 8 : navigator.deviceMemory || 8;
export const light = c.saveData === true || /2g/.test(c.effectiveType || '') || memory <= 3 || kept.n > 0 || new URLSearchParams(location.search).has('light');
// every size starts with the small ground photos; the sharp ones follow when the first view stands
export function choose(phone) {
  const q = light ? { trees: 500, cars: 300, dpr: 1, reach: 3600, lod: .4, best: 14 } : phone ? { trees: 1300, cars: 900, dpr: 1.5, reach: 4200, lod: .6, best: 16 } : { trees: 3200, cars: 3200, dpr: 2, reach: 8000, lod: 1, best: 17 };
  return { ...q, photo: 14, light };
}
// a lost graphics context: start again in the light version, and stop after three times
export function watchGraphics(map, city) {
  if (light) city.city.shadows = false;
  map.on('webglcontextlost', () => { watchGraphics.lost?.(); if (document.hidden) return; count('problem', 'graphics'); kept.n++; store('rl-gl-t', Date.now()); if (kept.n < 4) setTimeout(() => location.reload(), 1200); else pill(say('gone')); });
}

export const lean = style => { style.sources.sat.maxzoom = 14; return style; };

let box, bar = 0;
function pill(text, act) {
  if (!text) { if (box) box.hidden = true; return; }
  if (!box) { box = document.createElement('div'); box.id = 'busy'; box.setAttribute('role', 'status'); box.style.cssText = `position:fixed;z-index:4;left:50%;transform:translateX(-50%);top:calc(${innerWidth < 821 ? 116 : 76}px + var(--safe-t));background:var(--blue);color:#fff;border-radius:20px;padding:7px 14px;font-size:13px;white-space:nowrap;max-width:calc(100vw - 20px);overflow:hidden;text-overflow:ellipsis`; document.body.append(box); }
  if (box._t === text + !!act) { box.hidden = false; return; } box._t = text + !!act; box.textContent = text; box.hidden = false;
  if (act) { const b = document.createElement('button'); b.textContent = say('again'); b.style.cssText = 'margin-inline-start:10px;font-weight:600;text-decoration:underline;min-height:28px'; b.onclick = act; box.append(b); }
}
const FIRST = 4e6;   // about what the first view needs
export const progress = p => { bar = Math.max(bar, p); const b = $('bar'); if (b) b.style.width = bar + '%'; };
export function trackLoad() {
  const t0 = performance.now(), i = setInterval(() => { const l = $('loadt'); if (!l || net.stop || $('load').className) return clearInterval(i); progress(Math.min(95, 5 + 90 * net.got / FIRST));
    let s = $('loadm'); if (!s) { s = document.createElement('small'); s.id = 'loadm'; s.style.cssText = 'display:block;margin-top:14px;color:var(--soft);font-size:14px;min-height:3em;max-width:80vw'; l.parentNode.append(s); }
    s.textContent = (net.got > 2e5 ? say('got').replace('{n}', (net.got / 1e6).toFixed(1)) : '') + (performance.now() - t0 > 12000 ? ' · ' + say('slow') : ''); }, 300);
}
// the first view stands when its ground photo and the city's own data are there; after a minute it opens anyway and says what is missing
export const firstView = (map, city) => new Promise(done => { const t0 = performance.now(), i = setInterval(() => { const t = performance.now() - t0, ground = map.isSourceLoaded('sat') && map.isSourceLoaded('dem'); if (t > 600 && city.ready && (!city.prep.waiting || t > 12000) && ground && (map.areTilesLoaded() || map.isSourceLoaded('osm') || t > 12000) || t > 60000) { clearInterval(i); done(); } }, 200); });
// afterwards a small line says when something is still on its way, and offers a new try when it failed
export function keepTelling(map, city) {
  let since = 0, first = true, speed = net.got / performance.now(); const again = () => { askAgain(); for (const s of ['sat', 'osm', 'dem', 'sathi']) map.getSource(s)?.setTiles([`pack://${s === 'sathi' ? 'sat' : s}/{z}/{x}/{y}`]); if (!city.ready || !city.woods) city.load().catch(() => {}); };
  addEventListener('online', () => { if (net.failed.size) again(); });
  setInterval(() => {
    if (net.pending) { since ||= performance.now(); if (performance.now() - since > 1500) pill(say(navigator.onLine === false ? 'off' : 'more')); return; }
    since = 0; if (net.failed.size) count('problem', 'missing'); pill(net.failed.size ? say('bad') : '', again);
    if (first) { first = false; if (!light && (city.q.best < 17 ? speed > 400 : speed > 250)) city.q.photo = Math.max(city.q.photo, city.q.best); }   // sharper roofs, when the line is quick enough (bytes per millisecond)
  }, 500);
}
