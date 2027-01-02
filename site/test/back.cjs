// Does the map open at the same tour stop after the phone took its graphics away, and only then?  node test/back.cjs URL
const { chromium } = require('playwright'), url = process.argv[2] || 'http://localhost:8080/';
(async () => {
  let bad = 0; const T = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)); };
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), x = await b.newContext({ viewport: { width: 393, height: 740 }, isMobile: true, hasTouch: true, locale: 'en' }), p = await x.newPage(), errs = []; p.on('pageerror', e => p.taken || errs.push((e.stack || e.message).slice(0, 500)));
  const open = async u => { if (u) await p.goto(url + u); await p.waitForFunction(()=>window.rabat?.ready, null, { timeout: 90000 }); await p.waitForTimeout(6000); }, at = () => p.evaluate(() => { const c = rabat.map.getCenter(), t = document.querySelector('#tour'); return { x: c.lng, y: c.lat, tour: t && !t.hidden ? t.querySelector('.t-n')?.textContent : '', lod: rabat.city.q.lod }; }), near = (a, c) => Math.hypot(a.x - c.x, a.y - c.y) < .002;
  await open('#tour=old.4'); const tour = await at(); T('the tour opens at stop 4', /4/.test(tour.tour), tour);
  await open('?b#at=33.98105,-6.89402,16.5,50,0'); const link = await at(); T('a new link in the same tab opens its own place, not the last one', near(link, { x: -6.89402, y: 33.98105 }) && !link.tour, link); T('and in full detail', link.lod === tour.lod, link);
  await open('?c'); const plain = await at(); T('a plain visit afterwards starts at the usual view', !near(plain, link) && !plain.tour, plain);
  await open('?d#tour=old.4'); p.taken = 1; await Promise.all([p.waitForEvent('load', { timeout: 30000 }), p.evaluate(() => { rabat.map.getCanvas().getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(); })]); p.taken = 0;   // in the second before it reloads, MapLibre stumbles over its missing graphics
  await p.waitForFunction(()=>window.rabat?.ready, null, { timeout: 90000 }); const said = await p.waitForFunction(() => /needed too much memory/.test(document.body.textContent), null, { timeout: 8000 }).then(() => 1, () => 0); await p.waitForTimeout(6000); const again = await at();
  T('after the graphics were taken away, the same stop opens again', near(again, tour) && /4/.test(again.tour), again); T('with less detail', again.lod < tour.lod, again); T('and the map says why', said); T('no errors', !errs.length, errs);
  await b.close(); process.exit(bad ? 1 : 0);
})();
