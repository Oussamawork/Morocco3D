// The short check before every release, about 2 minutes: node publish/smoke.cjs URL [PICTURES]
// Opens the map on a computer and on a phone, goes to some places, searches, changes the language. Any script error or missing file stops the release. The full checks are in checks.sh.
const { chromium } = require('playwright'), url = process.argv[2] || 'http://localhost:8080/', out = process.argv[3] || '/tmp';
(async () => {
  let bad = 0; const T = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)); };
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all([['desktop', { viewport: { width: 1200, height: 720 } }], ['phone', { viewport: { width: 393, height: 740 }, isMobile: true, hasTouch: true }]].map(async ([name, opt]) => {
    const x = await b.newContext({ ...opt, locale: 'en' }), p = await x.newPage(), errs = [];
    p.on('pageerror', e => errs.push((e.stack || e.message).slice(0, 300)));
    p.on('response', r => { const u = new URL(r.url()); if (u.origin === new URL(url).origin && !u.pathname.startsWith('/api/') && r.status() >= 400) errs.push(r.status() + ' ' + u.pathname); });
    try {
      await p.goto(url); await p.waitForFunction(() => window.rabat?.ready, null, { timeout: 180000 }); T(name + ': the map opens', true);
      await p.waitForTimeout(5000); await p.screenshot({ path: `${out}/${name}-start.png` });
      await p.fill('#q', 'hassan'); T(name + ': search finds the Hassan Tower', await p.waitForFunction(() => /Hassan Tower/.test(document.querySelector('#hits')?.textContent), null, { timeout: 15000 }).then(() => true, () => false)); await p.fill('#q', '');
      for (const [place, c] of [['hassan', [-6.8229, 34.0241]], ['medina', [-6.8365, 34.0270]], ['agdal', [-6.8575, 33.9790]]]) {
        await p.evaluate(c => rabat.map.jumpTo({ center: c, zoom: 16.8, pitch: 55 }), c); await p.waitForTimeout(8000); await p.screenshot({ path: `${out}/${name}-${place}.png` });
      }
      // on a slow machine one picture can take seconds, and what was not in a picture for 6 seconds leaves the graphics memory for a moment (prepare.js), so this waits for the buildings instead of looking once
      const drawn = () => { const i = rabat.city.r.info; return { shapes: i.memory.geometries, calls: i.render.calls, houses: [...rabat.city.city.tiles.values()].flatMap(t => t.parts || []).length }; };
      const there = await p.waitForFunction(() => rabat.city.r.info.memory.geometries > 20 && [...rabat.city.city.tiles.values()].some(t => t.parts?.length), null, { timeout: 60000 }).then(() => true, () => false), now = await p.evaluate(drawn);
      T(name + ': buildings are drawn', there, now); console.log('    ', name, JSON.stringify(now));
      await p.evaluate(() => document.querySelector('[data-l=ar]').click()); T(name + ': Arabic runs from right to left', await p.waitForFunction(() => document.documentElement.dir === 'rtl', null, { timeout: 15000 }).then(() => true, () => false));
    } catch (e) { T(name + ': finished', false, e.message.slice(0, 300)); }
    T(name + ': no script errors, no missing files', !errs.length, [...new Set(errs)].slice(0, 8)); await x.close();
  }));
  await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
