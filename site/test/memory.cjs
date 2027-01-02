// Who gets the plain version?  node test/memory.cjs URL
// Brave makes up the memory size it tells websites, so there it must not count. Elsewhere a phone with little memory gets the plain version. And trees must come although the visitor never stops moving the map.
const { chromium } = require('playwright'), url = process.argv[2] || 'http://localhost:8080/';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let ok = 0, bad = 0; const T = (n, c, x = '') => { c ? ok++ : bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)); };
  const open = async (memory, brave, line) => { const c = await b.newContext({ viewport: { width: 393, height: 660 }, hasTouch: true, isMobile: true, ignoreHTTPSErrors: true }), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.addInitScript(([memory, brave, line]) => { Object.defineProperty(Navigator.prototype, 'deviceMemory', { get: () => memory }); if (brave) Object.defineProperty(Navigator.prototype, 'brave', { get: () => ({ isBrave: async () => true }) }); if (line) Object.defineProperty(Navigator.prototype, 'connection', { get: () => ({ effectiveType: line }) }); }, [memory, brave, line]);
    await p.goto(url + '#at=34.0135,-6.8330,16,60,40'); await p.waitForFunction(()=>window.rabat?.ready, null, { timeout: 90000 }); return p; };
  let p = await open(.5, true); T('Brave with a made-up half gigabyte: the full version', await p.evaluate('!rabat.city.q.light'));
  await p.evaluate(() => { const t = () => { rabat.map.setBearing(rabat.map.getBearing() + .2); requestAnimationFrame(t); }; t(); });
  T('trees come although the map never rests', await p.waitForFunction(()=>rabat.city.woods?.cells.some(g => g.n > 20 && g.parts.some(q => q.mid.visible || q.far.visible)), null, { timeout: 20000 }).then(() => true, () => false)); T('no errors', !p.errs.length, p.errs); await p.context().close();
  p = await open(2, false); T('a phone with two gigabytes: the plain version', await p.evaluate('rabat.city.q.light')); await p.context().close();
  p = await open(8, false, '3g'); T('a line called 3g: the full version', await p.evaluate('!rabat.city.q.light')); await p.context().close();
  p = await open(8, false, '2g'); T('a very slow line: the plain version', await p.evaluate('rabat.city.q.light')); await b.close(); console.log(ok, 'passed', bad, 'failed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 400)); process.exit(1); });
