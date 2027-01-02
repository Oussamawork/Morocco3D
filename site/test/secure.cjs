// The security headers, and that nothing on the map needs what they forbid: start, labels in Arabic, planes, a walking route, close-ups, the sharp photo, and a day on which the free requests are used up.   node test/secure.cjs URL
const { chromium } = require('playwright'); (async () => {
  const url = (process.argv[2] || 'http://localhost:8080/').replace(/\/$/, ''), local = /localhost/.test(url), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0, ok = 0; const T = (n, c, x = '') => { c ? ok++ : bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)); };
  const ask = await b.newContext(), get = async u => { const r = await ask.request.get(url + u); return [r.status(), r.headers(), await r.text()]; };
  for (const p of ['/', '/fr', '/js/main.js']) { const [s, h] = await get(p); T(p + ' has the security headers', s === 200 && h['x-content-type-options'] === 'nosniff' && h['x-frame-options'] === 'SAMEORIGIN' && /max-age=\d{8}/.test(h['strict-transport-security']) && /geolocation=\(self\)/.test(h['permissions-policy']) && /default-src 'self'/.test(h['content-security-policy']) && !/script-src[^;]*unsafe/.test(h['content-security-policy']), h); }
  const [s, , txt] = await get('/.well-known/security.txt'), left = (Date.parse(/Expires: (\S+)/.exec(txt)?.[1]) - Date.now()) / 864e5; T('security.txt names the contact', s === 200 && /^Contact: mailto:contact@rabat3d\.com$/m.test(txt), s); T('security.txt is valid for 30 days or more, otherwise write a new date into it', left > 30 && left < 366, left);
  const open = async (where, opt, before) => {
    const p = await (await b.newContext({ viewport: { width: 1000, height: 650 }, locale: 'en-GB', ...opt })).newPage(); p.no = []; p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if (/Content Security Policy|Permissions policy/i.test(m.text())) p.no.push(m.text().slice(0, 300)); });
    if (before) await before(p); await p.goto(url + where); await p.waitForFunction(()=>window.rabat?.ready, null, { timeout: 90000 }); return p;
  };
  const still = (p, n) => { T(n + ': nothing was blocked', !p.no.length, p.no.slice(0, 3)); T(n + ': no page errors', !p.errs.length, p.errs.slice(0, 3)); };
  // a stand-in for Esri, which only answers the real address
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'); let tiles = 0;
  const esri = async p => { const h = { 'access-control-allow-origin': '*' };
    await p.route('**/api/photo', r => r.fulfill({ json: { key: 'test' } }));
    await p.route('https://*.arcgis.com/**', r => { if (/styles\/v2/.test(r.request().url())) return r.fulfill({ headers: h, json: { sources: { i: { type: 'raster', tileSize: 256, tiles: ['https://ibasemaps-api.arcgis.com/tile/{z}/{y}/{x}'], attribution: 'Esri' } } } }); tiles++; r.fulfill({ headers: h, contentType: 'image/png', body: png }); });
    await p.route('**/api/flights', r => r.fulfill({ json: { at: Date.now(), source: 'test', every: 30, ac: [{ hex: 'abc', flight: 'RAM761', reg: 'X', type: 'B738', desc: 'BOEING 737-800', lat: 34.03, lon: -6.82, alt: 2500, gs: 220, track: 60, vr: 0, seen: 0 }] } })); };
  await Promise.all([(async () => {
    const p = await open('/ar?a#at=34.0241,-6.8229,16,55,200', {}, esri); await p.waitForTimeout(7000);
    const names = () => p.evaluate(() => [maplibregl.getRTLTextPluginStatus(), rabat.map.queryRenderedFeatures().some(f => f.layer.type === 'symbol')]); let n = await names(); for (let i = 0; i < 40 && !(n[0] === 'loaded' && n[1]); i++) { await p.waitForTimeout(500); n = await names(); } T('Arabic place names arrive in the map', n[0] === 'loaded' && n[1], n); T('the sharp photo is asked for and shown', tiles > 3 && await p.evaluate(() => !!rabat.map.getSource('esri')), tiles);
    T('a plane is on the map', await p.evaluate(() => rabat.live.planes.length > 0));
    const gone = await p.evaluate(async () => { const { LANDMARKS } = await import('/js/models.js'), { SCENES } = await import('/js/i18n.js'); await new Promise(r => setTimeout(r, 1500)); return [LANDMARKS.map(l => l.id), Object.keys(SCENES)]; }), { PLACE, SCENE } = await import('../server/stats.js');
    const no = [...gone[0].filter(i => !Object.hasOwn(PLACE, i)), ...gone[1].filter(i => !Object.hasOwn(SCENE, i))]; T('every place and tour may be counted, otherwise add it to PLACE or SCENE in server/stats.js', gone[0].length > 50 && !no.length, no);
    still(p, 'Arabic, photo and planes');
    await p.context().close();
  })(), (async () => {
    const p = await open('/?a#at=34.0315,-6.8365,17,60,200', {}); for (const c of [[-6.8365, 34.0315], [-6.89402, 33.98105], [-6.8345, 34.0270]]) { await p.evaluate(c => rabat.map.jumpTo({ center: c, zoom: 17 }), c); await p.waitForTimeout(4000); }
    still(p, 'close-ups, ground pictures and people'); await p.context().close();
  })(), (async () => {
    if (!local) return;      // Cloudflare answers like this when 100,000 requests were made in a day
    const p = await open('/?a#at=34.0241,-6.8229,16,55,200', {}, async p => { for (const u of ['**/api/**', '**/packs/*.bin/*']) await p.route(u, r => r.fulfill({ status: 429, body: 'error code: 1027' })); }); await p.waitForTimeout(6000);
    const r = await p.evaluate(() => ({ b: rabat.map.queryRenderedFeatures().length, load: document.getElementById('load')?.className || 'gone' })); T('with the free requests used up the map still opens', r.b > 50 && /gone|done/.test(r.load), r); still(p, 'free requests used up'); await p.context().close();
  })()]);
  console.log(ok, 'passed', bad, 'failed'); await b.close();
})().catch(e => { console.log('CRASH', e.message.slice(0, 400)); process.exit(1); });
