// Turning and tilting on a computer: the dial with + and - beside the round buttons, a hint on the first visit,
// a sideways swipe of two fingers on a trackpad, and the keys without having to click the map first.
// Phones never load this file: two fingers do it there. Walk mode has its own keys and hides the buttons.
import { getLang } from './i18n.js';

const T = {
  en: { group: 'Look around', left: 'Turn left', right: 'Turn right', up: 'Look further ahead', down: 'Look from above', north: 'North up', in: 'Zoom in', out: 'Zoom out', close: 'Close', hint: 'Drag this dial to turn and tilt the city.', more: 'Two fingers sideways on a trackpad turn it too. So does dragging with the right mouse button.' },
  fr: { group: 'Regarder autour', left: 'Tourner à gauche', right: 'Tourner à droite', up: 'Regarder plus loin', down: "Voir d'en haut", north: 'Nord en haut', in: 'Zoomer', out: 'Dézoomer', close: 'Fermer', hint: 'Faites glisser ce cadran pour tourner et incliner la ville.', more: 'Deux doigts glissés de côté sur le pavé tactile la tournent aussi, tout comme le bouton droit de la souris maintenu en glissant.' },
  ar: { group: 'انظر حولك', left: 'أدر إلى اليسار', right: 'أدر إلى اليمين', up: 'انظر إلى الأفق', down: 'انظر من الأعلى', north: 'الشمال إلى الأعلى', in: 'تكبير', out: 'تصغير', close: 'إغلاق', hint: 'اسحب هذا القرص لتدوير المدينة وإمالتها.', more: 'يمكنك تدويرها أيضا بتمرير إصبعين جانبيا على لوحة اللمس، أو بالسحب مع الضغط على الزر الأيمن للفأرة.' },
};
const CSS = `#dock{align-items:flex-end}@media(min-width:821px){#dock{width:400px}#dock #say{flex:0 0 300px;margin-inline-end:100px}}
#turn{position:relative;display:flex;gap:8px;align-items:flex-end;direction:ltr}#turn .t-dial{position:relative;width:92px;height:92px;border-radius:50%;background:var(--blue);touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}#turn .t-dial.held{cursor:grabbing}#turn .t-dial.held button{cursor:grabbing}
#turn .t-dial button{position:absolute;width:28px;height:28px;min-height:0;background:none;cursor:inherit}#turn .t-dial button:hover{background:#ffffff24}#turn .t-dial svg{width:18px;height:18px;pointer-events:none}
#turn .t-left{left:3px;top:32px}#turn .t-right{right:3px;top:32px}#turn .t-up{top:3px;left:32px}#turn .t-down{bottom:3px;left:32px}#turn .t-dial .t-north{left:30px;top:30px;width:32px;height:32px}#turn .t-dial .t-north svg{width:26px;height:26px;stroke:none}
#turn .t-zoom{display:flex;flex-direction:column;border-radius:10px;overflow:hidden;background:var(--blue)}#turn .t-zoom button{width:44px;height:46px;border-radius:0;background:none}#turn .t-zoom button:hover{background:#ffffff24}#turn .t-zoom :focus-visible{outline-offset:-3px}
#turn .t-hint{position:absolute;inset-inline-start:calc(100% + 12px);bottom:0;width:290px;background:#fff;color:#0c2140;border-radius:10px;padding:11px 14px;font-size:14px;line-height:1.4}#turn .t-hint[dir=rtl]{text-align:right}#turn .t-hint b{display:block;font-size:15px;font-weight:600;padding-inline-end:30px}#turn .t-hint p{margin:4px 0 0;color:#46587a}#turn .t-hint button{position:absolute;top:3px;inset-inline-end:5px;width:36px;height:36px;min-height:0;background:none;color:#46587a;font-size:22px;line-height:1}
@media(max-width:820px){#turn .t-hint{inset-inline:auto 0;bottom:calc(100% + 10px)}}`;
const SEEN = 'rl.turn', line = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// map; stop: ends a ride, a slow turn or a flight, because the visitor has taken over; walking: is walk mode on
export function startTurn({ map, stop, walking, quiet }) {
  const css = document.createElement('style'); css.textContent = CSS; document.head.append(css);
  const box = document.createElement('div'); box.id = 'turn'; box.setAttribute('role', 'group');
  box.innerHTML = `<div class="t-dial"><button class="t-up" data-k="up">${line('M6 15l6-6 6 6')}</button><button class="t-left" data-k="left">${line('M15 6l-6 6 6 6')}</button><button class="t-north" data-k="north"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 16 12H8z" fill="#ff7a5c"/><path d="M12 22 8 12h8z" fill="currentColor"/></svg></button><button class="t-right" data-k="right">${line('M9 6l6 6-6 6')}</button><button class="t-down" data-k="down">${line('M6 9l6 6 6-6')}</button></div><div class="t-zoom"><button data-k="in">${line('M12 5v14M5 12h14')}</button><button data-k="out">${line('M5 12h14')}</button></div>`;
  document.getElementById('dock').append(box);
  const dial = box.querySelector('.t-dial'), needle = box.querySelector('.t-north svg'), at = k => box.querySelector(`[data-k=${k}]`);

  // --- the same direction everywhere: what you push to the right moves to the right
  const look = (right, up) => map.jumpTo({ bearing: map.getBearing() - right, pitch: Math.min(map.getMaxPitch(), Math.max(0, map.getPitch() + up)) });
  const WAY = { left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1] };
  let goal = null; map.on('moveend', () => { goal = null; });
  const glide = to => { const from = goal || { bearing: map.getBearing(), pitch: map.getPitch(), zoom: map.getZoom() }, next = to(from); stop(); map.easeTo({ ...next, duration: calm ? 0 : 350, essential: true }); goal = calm ? null : next; };
  const press = k => { used(); glide(g => k === 'north' ? { ...g, bearing: 0 } : k === 'in' || k === 'out' ? { ...g, zoom: g.zoom + (k === 'in' ? 1 : -1) } : { ...g, bearing: g.bearing - WAY[k][0] * 30, pitch: Math.min(map.getMaxPitch(), Math.max(0, g.pitch + WAY[k][1] * 15)) }); };

  // --- the dial: drag it as far as you like, hold an arrow to keep turning, or click for one step
  let drag = null, done = false;
  dial.addEventListener('pointerdown', e => {
    if (e.button) return; done = false; const k = e.target.closest('button')?.dataset.k; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: false }; const d = drag;
    if (WAY[k]) d.wait = setTimeout(() => { done = true; used(); stop(); map.stop(); let t = performance.now(); const go = now => { if (drag !== d || d.far) return; const s = Math.min(50, now - t) / 1000; t = now; look(WAY[k][0] * 70 * s, WAY[k][1] * 35 * s); requestAnimationFrame(go); }; requestAnimationFrame(go); }, 300);
  });
  addEventListener('pointermove', e => {
    const d = drag; if (!d || e.pointerId !== d.id) return; const x = e.clientX - d.x, y = e.clientY - d.y;
    if (!d.far) { if (Math.hypot(x, y) < 4) return; d.far = done = true; clearTimeout(d.wait); dial.classList.add('held'); dial.setPointerCapture(d.id); used(); stop(); map.stop(); }
    d.x = e.clientX; d.y = e.clientY; look(x * .6, -y * .4);
  });
  const end = e => { if (!drag || e.pointerId !== drag.id) return; clearTimeout(drag.wait); drag = null; dial.classList.remove('held'); }; addEventListener('pointerup', end); addEventListener('pointercancel', end);
  addEventListener('blur', () => { if (drag) { clearTimeout(drag.wait); drag = null; dial.classList.remove('held'); } });
  dial.addEventListener('dragstart', e => e.preventDefault()); dial.addEventListener('contextmenu', e => e.preventDefault());
  box.addEventListener('click', e => { const k = e.target.closest('[data-k]')?.dataset.k; if (k && !(done && e.detail)) press(k); done = false; });
  const point = () => { needle.style.transform = `rotate(${-map.getBearing()}deg)`; }; map.on('rotate', point); point();
  map.on('rotatestart', e => { if (e.originalEvent) { used(); stop(); } });       // the right mouse button, Ctrl and drag

  // --- two fingers sideways on a trackpad. Up and down stays zoom, and a slightly slanted swipe stays what it began as
  let sx = 0, sy = 0, last = 0, axis = '';
  map.getCanvasContainer().addEventListener('wheel', e => {
    if (walking() || e.ctrlKey) return; const k = e.deltaMode ? 16 : 1, x = e.deltaX * k, y = e.deltaY * k;
    if (e.timeStamp - last > 220) { sx = sy = 0; axis = ''; } last = e.timeStamp; sx = sx * .8 + Math.abs(x); sy = sy * .8 + Math.abs(y);
    if (sx > 2 * sy && sx > 4) axis = 'x'; else if (sy > 2 * sx || !axis && sy > 4) axis = 'y';
    if (axis === 'y') return; e.preventDefault(); e.stopPropagation(); if (!axis) return;
    used(); stop(); map.stop(); look(-Math.max(-60, Math.min(60, x)) * .25, 0);
  }, { capture: true, passive: false });

  // --- arrows move, Shift and arrows turn and tilt, + and - zoom: the map's own keys, also when nothing was clicked yet. Heard first, so that a ride or tour ends before the map moves
  const canvas = map.getCanvas(), KEYS = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, '+': 187, '=': 187, '-': 189 };
  addEventListener('keydown', e => {
    const code = KEYS[e.key], t = e.target; if (!code || walking() || e.ctrlKey || e.metaKey || e.altKey) return; if (t === canvas) { if (e.isTrusted) stop(); return; }
    if (t !== document.body && !t.closest?.('#turn,#dock,#tabs')) return;
    e.preventDefault(); stop(); const c = new KeyboardEvent('keydown', { key: e.key, code: e.code, shiftKey: e.shiftKey, bubbles: true, cancelable: true }); Object.defineProperty(c, 'keyCode', { value: code }); canvas.dispatchEvent(c);
  }, true);

  // --- the hint: on the first visit only, until the dial is used, the hint is closed or half a minute has passed
  let hint = null, seen = false; try { seen = !!localStorage.getItem(SEEN); } catch {}
  const used = () => { if (seen && !hint) return; seen = true; hint?.remove(); hint = null; try { localStorage.setItem(SEEN, '1'); } catch {} };
  const text = () => {
    const t = T[getLang()]; box.setAttribute('aria-label', t.group); for (const k of ['left', 'right', 'up', 'down', 'north', 'in', 'out']) { at(k).title = t[k]; at(k).setAttribute('aria-label', t[k]); }
    if (hint) { hint.dir = getLang() === 'ar' ? 'rtl' : 'ltr'; hint.querySelector('b').textContent = t.hint; hint.querySelector('p').textContent = t.more; hint.querySelector('button').setAttribute('aria-label', t.close); }
  };
  text(); document.getElementById('lang').addEventListener('click', text);
  if (!seen) setTimeout(() => { if (seen || quiet()) return; hint = document.createElement('div'); hint.className = 't-hint'; hint.setAttribute('role', 'status'); hint.innerHTML = '<b></b><p></p><button>×</button>'; hint.querySelector('button').onclick = used; box.append(hint); text(); try { localStorage.setItem(SEEN, '1'); } catch {} setTimeout(used, 30000); }, 1500);
}
