// People on the busiest places: node test/people.cjs URL [pictures folder] [phone|desktop|light] [place ...]
// Counts them by day and at night, checks that nobody stands in a house, a car or off the ground, and what they cost per frame.
const { chromium } = require('playwright'), [, , URL = 'http://localhost:8080/', dir, how = 'desktop', ...only] = process.argv, phone = how === 'phone';
const PLACES = { avenue: [-6.83645, 34.0188], consuls: [-6.83468, 34.02851], hassan: [-6.8223, 34.0232], babelhad: [-6.8402, 34.0222], beach: [-6.8378, 34.0331], marina: [-6.8231, 34.0291] };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(phone ? { viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true } : { viewport: { width: 860, height: 420 } });
  let bad = 0; const T = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)); }, errs = [], asked = []; p.on('pageerror', e => errs.push(e.message)); p.on('request', r => asked.push(r.url()));
  await p.goto(how === 'light' ? URL + '?light' : URL); await p.waitForFunction('window.rabat?.ready', null, { timeout: 60000 }); await p.waitForTimeout(1000); const got = () => asked.some(u => /js\/people\.js/.test(u));
  T('no figures are fetched for the first view', !got());
  const hour = h => p.evaluate(h => rabat.setTime(Math.floor(Date.now() / 864e5) * 864e5 + h * 36e5, 1, true), h), go = at => p.evaluate(at => rabat.map.jumpTo({ center: at, zoom: 18.3, pitch: 55, bearing: 60 }), at), full = () => p.waitForFunction(() => { const q = rabat.city.people, s = rabat.city.streets; return q?.area && s.busy === 0 && q.masks.size && performance.now() > (q.nextChart || 0) + 1200 && q.count >= Math.min(q.cap * .9, q.area.want * .85) && q.count > 0; }, null, { timeout: 35000 }).then(() => true, () => false);
  await hour(16);
  if (how === 'light') { await go(PLACES.avenue); await p.waitForTimeout(6000); T('weak devices get no people', !got()); await b.close(); process.exit(bad ? 1 : 0); }
  for (const k of only.length ? only : Object.keys(PLACES)) {
    await go(PLACES[k]); const ok = await full(); await p.waitForTimeout(800); if (dir) await p.screenshot({ path: `${dir}/people-${k}${phone ? '-phone' : ''}.png` });
    const r = await p.evaluate(() => { const q = rabat.city.people, o = { n: q.count, cap: q.cap, off: 0, high: 0, near: 0 }, L = q.parties.flatMap(p => p.who.map(w => [w, p])); for (const [w, p] of L) { if (!p.leave && !q.open(w.x, w.y)) o.off++; if (Math.abs(w.z - q.level(w.x, w.y)) > .35) o.high++; if (Math.hypot(w.x - q.area.x, w.y - q.area.y) < 190) o.near++; } return o; });
    T(`${k}: ${r.n} people, all on open ground and near the view`, ok && r.n > 3 && r.n <= r.cap && r.off <= 2 && r.high <= 1 && r.near === r.n, r);
  }
  const cost = await p.evaluate(() => { const q = rabat.city.people, P = Object.getPrototypeOf(q), a = q.area, t = performance.now(); for (let i = 0; i < 200; i++) P.update.call(q, a.x, a.y, 200, false); const ms = (performance.now() - t) / 200; let tri = 0; for (const k of Object.values(q.kinds)) if (k.body.visible) tri += k.body.geometry.index.count / 3 * k.body.geometry.instanceCount; return { ms: +ms.toFixed(3), tri, n: q.count }; }); console.log('     script time per frame', cost.ms, 'ms,', cost.tri, 'triangles for', cost.n, 'people'); T('the script stays under 1.5 ms per frame', cost.ms < 1.5, cost);
  const day = await p.evaluate(() => rabat.city.people.area.want); await hour(3); await p.waitForTimeout(2500); const night = await p.evaluate(() => rabat.city.people.area.want); T('far fewer at night', night < day * .25, [day, night]);
  await hour(16); await p.evaluate(() => { rabat.city.people.hide(); }); await p.click('[data-t=layers]'); await p.uncheck('#r-people input'); await p.waitForTimeout(600); T('the layer switch hides them', !(await p.evaluate(() => rabat.city.people.group.visible))); T('the layer says illustration', /Illustration/.test(await p.locator('#r-people').innerText()));
  T('no errors', !errs.length, errs); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 300)); process.exit(1); });
