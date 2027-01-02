// Is everything in reach on every screen, and does the page explain itself:  node test/room.cjs URL [sizes|start|search|keys]
// sizes: small phones, phones on their side and a low window. start: the map cannot start. search: spelling, equal names. keys: where the focus goes.
const { chromium } = require('playwright'), url = process.argv[2] || 'http://localhost:8080/', only = process.argv[3]; let ok = 0, bad = 0;
const T = (n, c, x = '') => { c ? ok++ : bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)); };
const open = async (b, w, h, locale = 'en-GB') => { const touch = w < 1100, p = await (await b.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch, locale })).newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.route('**/api/flights', r => r.fulfill({ json: { at: Date.now(), source: 't', ac: [] } })); await p.goto(url); await p.waitForFunction(()=>window.rabat?.ready, null, { timeout: 120000 }); await p.waitForTimeout(600); return p; };
// buttons that are cut off, or lie under something else
const hidden = (p, skip) => p.evaluate(skip => [...document.querySelectorAll('button,input,select')].filter(e => { const r = e.getBoundingClientRect(); if (!r.width || e.closest(skip)) return false; if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) return true; const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return t !== e && !e.contains(t) && !t?.contains(e); }).map(e => e.id || e.dataset.t || e.dataset.a || e.className || e.textContent), skip);
const run = {
  async sizes(b) {
    const one = async (w, h, lang) => {
      const n = `${w}x${h} ${lang}: `, p = await open(b, w, h, lang); let x = await hidden(p, '#panel,#hits,.g-k'); T(n + 'every button is in reach', !x.length, x);
      if (await p.locator('#panel').isHidden()) await p.click('#tabs [data-t=guide]'); await p.evaluate(() => rabat.setTime(Date.now() - 36e5)); await p.fill('#q', 'Hassan'); await p.waitForTimeout(250);
      T(n + 'the hits lie above the open panel', await p.evaluate(() => { const r = document.querySelector('#hits li').getBoundingClientRect(); return !!document.elementFromPoint(r.x + 20, r.y + 10)?.closest('#hits'); }));
      await p.click('#hits li >> nth=0'); await p.waitForTimeout(5500); x = await hidden(p, '#panel'); const at = await p.evaluate(() => { const c = document.querySelector('#card').getBoundingClientRect(), q = rabat.map.project([-6.8228, 34.0241]); return { free: q.x > 0 && q.x < innerWidth && q.y > 40 && q.y < innerHeight && !(q.x > c.left && q.x < c.right && q.y > c.top), panel: document.querySelector('#panel').hidden }; });
      T(n + 'the card and its button are in view, the place beside it', !x.length && at.free && at.panel, [x, at]);
      await p.click('#tabs [data-t=guide]'); await p.click('[data-tour=tourold]'); await p.waitForTimeout(3500); x = await hidden(p, '#panel'); T(n + 'so are the buttons of a tour', !x.length && await p.locator('#tour').isVisible(), x);
      if (w < 1100) { const a = p.url(); await p.goBack(); await p.waitForTimeout(700); T(n + 'back ends the tour and stays on the map', await p.locator('#tour').isHidden() && p.url() === a); }
      T(n + 'no page errors', !p.errs.length, p.errs); await p.context().close();
    };
    for (const pair of [[[320, 568, 'fr-FR'], [844, 390, 'ar-MA']], [[568, 320, 'fr-FR'], [1280, 620, 'en-GB']]]) await Promise.all(pair.map(a => one(...a)));
  },
  async start(b) {
    const one = async (n, locale, want, button, before) => { const p = await (await b.newContext({ viewport: { width: 390, height: 720 }, locale })).newPage(); await before(p); await p.goto(url, { waitUntil: 'commit' }); const got = await p.waitForFunction(w => document.querySelector('#loadt')?.textContent.includes(w), want, { timeout: 20000 }).then(() => true, () => false); T(n, got && (await p.locator('#load button').count() > 0) === button, await p.locator('#load').innerText().catch(() => '')); await p.context().close(); };
    await one('a lost program is explained, with a button', 'fr-FR', "n'est pas arrivée", true, p => p.route('**/js/main.js*', r => r.abort()));
    await one('so is a lost library', 'ar-MA', 'الاتصال', true, p => p.route('**/vendor/three*', r => r.abort()));
    await one('an old browser is told so', 'en-GB', 'too old', false, async p => { await p.route('**/js/main.js*', r => r.abort()); await p.addInitScript(() => { HTMLScriptElement.supports = t => t !== 'importmap'; }); });
    await one('no 3D graphics: says what to do', 'en-GB', 'hardware acceleration', false, p => p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; }));
  },
  async search(b) {
    const p = await open(b, 390, 760), hits = async q => { await p.fill('#q', q); await p.waitForTimeout(150); return (await p.locator('#hits li').allInnerTexts()).map(x => x.replace(/\n+/g, ' / ')); };
    for (const [q, want] of [['shella', 'Chellah'], ['hasan', 'Hassan Tower'], ['mohamed 6', 'Mohammed VI'], ['الاوداية', 'Oudaia'], ['stadum', 'Stadium'], ['bab', 'Bab '], ['ensias', 'ENSIAS'], ['hay riad', 'Hay Riad / District']]) { const h = await hits(q); T(`"${q}" finds ${want.trim()} first`, h[0]?.includes(want), h.slice(0, 3)); }
    const s = await hits('starbucks'); T('equal names say where they are', s.length > 1 && s.every(x => /near /.test(x)), s); T('nonsense finds nothing', (await hits('xyzqq'))[0] === 'Nothing found');
    await p.evaluate(() => rabat.setTime(Date.now() - 36e5)); T('the button back to now says so', (await p.innerText('#golive')) === 'Go live'); T('no page errors', !p.errs.length, p.errs); await p.context().close();
  },
  async keys(b) {
    const p = await open(b, 1280, 800), at = () => p.evaluate(() => { const a = document.activeElement; return a.id || a.dataset.t || a.tagName; });
    await p.focus('#tabs [data-t=guide]'); await p.keyboard.press('Enter'); T('a tab keeps the focus', await at() === 'guide', await at());
    await p.focus('#q'); await p.keyboard.type('hassan'); await p.keyboard.press('ArrowDown'); T('the chosen hit is announced', await p.evaluate(() => document.getElementById(document.querySelector('#q').getAttribute('aria-activedescendant'))?.getAttribute('aria-selected') === 'true'));
    await p.keyboard.press('Enter'); await p.waitForTimeout(600); T('a hit leads to its card', await at() === 'H2', await at()); await p.keyboard.press('Escape'); await p.waitForTimeout(200); T('Escape leads back to the map', await at() === 'CANVAS' && await p.locator('#card').isHidden(), await at());
    T('the time is read as a time', /^\d\d:\d\d$/.test(await p.getAttribute('#min', 'aria-valuetext'))); T('no page errors', !p.errs.length, p.errs); await p.context().close();
  },
};
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); for (const k in run) if (!only || k === only) await run[k](b).catch(e => T(k + ': finished', false, e.message.slice(0, 300))); console.log(ok, 'passed', bad, 'failed'); await b.close(); process.exit(bad ? 1 : 0); })().catch(e => { console.log('CRASH', e.message.slice(0, 400)); process.exit(1); });
