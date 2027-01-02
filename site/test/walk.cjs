// Walk mode: node test/walk.cjs URL [pictures folder] [phone|desktop] [part of a street name]
// Walks into walls, shop fronts and parked cars in a few streets, tries the thumb stick or the keys, and leaves again.
const { chromium } = require('playwright'), [, , URL = 'http://localhost:8080/', dir, how = '', only] = process.argv, phone = how === 'phone';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(phone ? { viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true } : { viewport: { width: 640, height: 420 } });
  let bad = 0; const T = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)); }, errs = []; p.on('pageerror', e => errs.push(e.message)); const asked = []; p.on('request', r => asked.push(r.url()));
  await p.goto(URL); await p.waitForFunction(()=>window.rabat?.ready, null, { timeout: 60000 }); await p.waitForTimeout(1500);
  T('nothing of the streets is fetched for the first view', !asked.some(u => /walk\.js|streets/.test(u)), asked.filter(u => /walk\.js|streets/.test(u)));
  const view = () => p.evaluate(() => [rabat.map.getZoom(), rabat.map.getPitch(), rabat.map.getBearing(), ...rabat.map.getCenter().toArray()]);
  for (const [name, at, bearing] of [['Avenue Mohammed V', [-6.8369, 34.01935], 157], ['Rue des Consuls', [-6.83313, 34.02714], 138], ['The way to the stadium', [-6.8872, 33.9628], 250], ['Hay Riad', [-6.8690, 33.9580], 30], ["L'Océan", [-6.8508, 34.0236], 20], ['Tabriquet', [-6.8045, 34.0428], 20], ['Tower of Hassan', [-6.8225, 34.0230]]]) {
    if (only && !name.includes(only)) continue;
    const before = await view(); if (name[0] === 'A') await p.click('#b-walk'); else await p.evaluate(([a, b]) => rabat.goWalk(a, b), [at, bearing]);
    T(name + ': arrives', await p.waitForFunction(() => rabat.walk?.here()?.state === 'walk', null, { timeout: 60000 }).then(() => true, () => false));
    T(name + ': the houses are there on arrival', await p.evaluate(() => { const h = rabat.walk.here(); return rabat.city.city.ready(h.x, h.y); }));
    await p.evaluate(async () => { const s = await rabat.city.lowDown(), t = Date.now(); while (Date.now() - t < 15000 && !(s.busy === 0 && [...s.cells.values()].every(c => c.g))) await new Promise(r => setTimeout(r, 300)); });
    if (name.endsWith('Hassan')) { const h = await p.evaluate(() => rabat.walk.here()); T(name + ': stands on the esplanade, between the columns', Math.abs(h.z - 32.6) < .05 && /Hassan/.test(await p.innerText('.w-n')), h); if (dir) await p.screenshot({ path: `${dir}/hassan${phone ? '-phone' : ''}.png` }); }
    // 24 straight runs, two at a time from new places: no step may jump, sink or end inside a house
    const r = await p.evaluate(async () => {
      const w = rabat.walk, key = (t, c) => dispatchEvent(new KeyboardEvent(t, { code: c })), o = { far: 0, drop: 0, inside: 0, low: 0 }; let t = performance.now() + 1e6; key('keydown', 'KeyW'); key('keydown', 'ShiftLeft');
      for (let k = 0; k < 24; k++) { w.turn(k * 137.5); for (let i = 0; i < 90; i++) { const a = w.here(); w.step(t += 33); const b = w.here(), m = Math.hypot(b.x - a.x, b.y - a.y); o.far += m; if (Math.abs(b.z - a.z) > 1) o.drop++; if (w.stuck()) o.inside++; } await new Promise(r => setTimeout(r)); }
      key('keyup', 'KeyW'); key('keyup', 'ShiftLeft'); return o; });
    T(name + ': walks without passing walls or falling', r.far > 60 && !r.drop && !r.inside, r); if (dir) await p.waitForTimeout(1500), await p.screenshot({ path: `${dir}/walk-${name.split(' ').pop()}${phone ? '-phone' : ''}.png` });
    if (name[0] === 'A') { const a = await p.evaluate(() => rabat.walk.here()); if (phone) { const q = await p.locator('.w-s').boundingBox(), x = q.x + q.width / 2, y = q.y + q.height / 2; await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x, y + 40); await p.waitForTimeout(4000); await p.mouse.up(); } else { await p.keyboard.down('KeyS'); await p.waitForTimeout(4000); await p.keyboard.up('KeyS'); } const c = await p.evaluate(() => rabat.walk.here()); T(phone ? 'the thumb stick moves you' : 'the keys move you', Math.hypot(a.x - c.x, a.y - c.y) > .05, [a, c]); }
    if (name[0] === 'A') {   // speed after one second and after seven seconds straight on, walking and with the Run button
      const go = () => p.evaluate(async () => { const w = rabat.walk, key = t => dispatchEvent(new KeyboardEvent(t, { code: 'KeyW' })), q = w.here(), o = []; w.turn(157, -565, -410); let t = performance.now() + 2e6; w.step(t); key('keydown'); for (const n of [30, 30, 150, 30]) { const a = w.here(); for (let i = 0; i < n; i++) w.step(t += 33); const b = w.here(); o.push(+(Math.hypot(b.x - a.x, b.y - a.y) / n / .033).toFixed(1)); } key('keyup'); for (let i = 0; i < 120; i++) w.step(t += 33); w.turn(q.b, q.x, q.y); return o; });
      const slow = await go(); await p.click('.w-r'); const on = await p.getAttribute('.w-r', 'aria-pressed'), fast = await go(); if (dir) await p.screenshot({ path: `${dir}/run${phone ? '-phone' : ''}.png` }); await p.click('.w-r'); const off = await p.getAttribute('.w-r', 'aria-pressed');
      T('walking gets faster straight on', slow[1] > 3.3 && slow[3] > slow[1] + 1.5, slow); T('the Run button runs, and stops running', on === 'true' && off === 'false' && fast[3] > slow[3] * 1.6, [slow, fast, on, off]); console.log('     m/s', slow.join(' '), '| running', fast.join(' ')); }
    await p.click('.w-x'); await p.waitForFunction(() => !rabat.walking, null, { timeout: 20000 }).catch(() => {}); const after = await view(); T(name + ': comes back to the same view', before.every((v, i) => Math.abs(v - after[i]) < 1e-3), [before, after]);
  }
  T('no errors', !errs.length, errs); await b.close(); process.exit(bad ? 1 : 0);
})();
