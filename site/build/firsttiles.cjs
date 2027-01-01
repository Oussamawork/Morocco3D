// Writes the lists in web/js/first.js: node build/firsttiles.cjs URL     (URL: a local server that serves web/ as it is, not minified)
// Opens the map at two phone sizes and one computer size, notes which map pieces are asked for before the first view stands, and keeps for phones those that either size needs.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const [s, l, desk] = await Promise.all([[393, 660, true], [430, 750, true], [1440, 900, false]].map(async ([width, height, phone]) => {
    const p = await (await b.newContext({ viewport: { width, height }, hasTouch: phone, isMobile: phone, ignoreHTTPSErrors: true })).newPage();
    await p.addInitScript(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[k] = () => {}; });   // nothing has to be drawn for this
    await p.route('**/js/first.js', r => r.fulfill({ contentType: 'text/javascript', body: 'export const askFirst = () => {};' }));
    await p.route('**/js/packs.js', async r => { const q = await r.fetch(), t = await q.text(), mark = 'const key = index[src][id];'; if (!t.includes(mark)) throw new Error('packs.js has changed'); await r.fulfill({ response: q, body: t.replace(mark, mark + ' if (key) (window.asked ||= new Set()).add(src + "/" + id);') }); });
    await p.goto(process.argv[2]); await p.waitForFunction(()=>window.rabat?.ready, null, { timeout: 90000 }); return p.evaluate(() => [...window.asked].sort());
  }));
  await b.close(); const f = path.join(__dirname, '../web/js/first.js'), phone = [...new Set([...s, ...l])].sort();
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/phone: '.*'/, `phone: '${phone.join(' ')}'`).replace(/desk: '.*'/, `desk: '${desk.join(' ')}'`)); console.log('phone', phone.length, 'desk', desk.length);
})();
