// What happens when something goes wrong:  node test/faults.cjs URL [lost|broken|first]
// lost: files that do not arrive, and "Try again" once the line is back. broken: a building, or another part of the picture, whose program fails.
const { chromium } = require('playwright'), url = process.argv[2] || 'http://localhost:8080/', only = process.argv[3]; let ok = 0, bad = 0;
const T = (n, c, x = '') => { c ? ok++ : bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)); };
const until = (p, f, a, ms = 60000) => p.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
const open = async (b, before) => { const p = await (await b.newContext({ viewport: { width: 1000, height: 650 }, locale: 'en' })).newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.route('**/api/flights', r => r.fulfill({ json: { at: Date.now(), source: 't', ac: [] } })); await before(p); await p.goto(url); await p.waitForFunction(()=>window.rabat?.ready, null, { timeout: 120000 }); return [p, errs]; };
const found = async (p, q) => { await p.fill('#q', ''); await p.fill('#q', q); return until(p, q => document.querySelector('#hits')?.textContent.includes(q), q, 4000); };
const run = {
  async lost(b) {
    const LOST = /\/(data\/places\.json|streets\/index\.json|guide\/medina\.txt)/; let cut = true, asked = 0;
    const [p, errs] = await open(b, p => p.route(LOST, r => { asked++; return cut ? r.abort() : r.continue(); }));
    await p.evaluate(() => rabat.map.jumpTo({ center: [-6.8365, 34.0270], zoom: 17, pitch: 50 }));
    await p.evaluate(async () => { window.net = (await import('./js/packs.js')).net; });   // waitForFunction does not wait for a promise, it takes it as a yes
    const all = () => p.waitForFunction(() => ['data/places.json', 'streets/index.json', 'guide/medina.txt'].every(f => net.failed.has(f)) && !net.pending, null, { timeout: 90000, polling: 500 }).then(() => true, () => false);
    T('three files are given up', await all()); T('the map says so and offers a new try', await until(p, () => !document.querySelector('#busy')?.hidden && !!document.querySelector('#busy button')));
    T('the search still finds sights', await found(p, 'Hassan Tower')); T('but no cafes', !await found(p, 'Starbucks'));
    const houses = () => p.evaluate(() => rabat.city.city.tiles.get('14/7880/6543')?.n || 0), few = await houses();
    const n = asked; await p.click('#busy button'); await p.waitForTimeout(300); T('the message comes back while the line is still down', await all() && await until(p, () => !!document.querySelector('#busy button'))); T('the new try asked for all three, five times each', asked - n === 15, asked - n);
    cut = false; await p.click('#busy button'); T('later the search knows the cafes', await until(p, () => !net.failed.has('data/places.json'), null, 20000) && await found(p, 'Starbucks'));
    T('the detailed streets come', await until(p, () => [...rabat.city.streets?.cells.values() || []].some(c => c.g))); T('the medina gets its missing houses', await until(p, n => (rabat.city.city.tiles.get('14/7880/6543')?.n || 0) > n, few), few); T('the message goes', await until(p, () => document.querySelector('#busy')?.hidden));
    await p.fill('#q', ''); await p.evaluate(() => document.querySelector('#q').blur()); await p.keyboard.press('/'); T('"/" goes to the search', await p.evaluate(() => document.activeElement.id === 'q')); await p.keyboard.type('Hassan Tower'); await p.keyboard.press('Enter'); await p.click('#card .go');
    await p.waitForSelector('#g-from'); await p.focus('#g-from'); await p.keyboard.type('12/3'); T('but not out of a field one writes in', await p.evaluate(() => document.activeElement.id === 'g-from' && document.activeElement.value === '12/3'));
    T('no page errors', !errs.length, errs.slice(0, 4)); await p.close();
  },
  async broken(b) {
    const [p, errs] = await open(b, p => p.route('**/js/oudayas.js', r => r.fulfill({ contentType: 'text/javascript', body: 'export function* buildKasbah() { yield; window.tries = (window.tries || 0) + 1; throw new Error("broken on purpose"); }' })));
    const drawn = async () => { const f = () => p.evaluate(() => { rabat.map.triggerRepaint(); return rabat.city.r.info.render.frame; }), a = await f(); return until(p, a => { rabat.map.triggerRepaint(); return rabat.city.r.info.render.frame > a + 3; }, a, 20000); };
    const near = id => p.waitForFunction(id => { const b = rabat.city.closeups.find(c => c.l?.id === id).l.body; return b.children.length > 1 && b.children[1].visible; }, id, { timeout: 120000 }).then(() => true, () => false);
    await p.evaluate(() => rabat.map.jumpTo({ center: [-6.8362, 34.0310], zoom: 16.6, pitch: 55 })); T('the building is tried', await until(p, () => window.tries === 1)); T('the city is still drawn', await drawn());
    T('the broken building keeps its simple version', await p.evaluate(() => { const b = rabat.city.closeups.find(c => c.l?.id === 'udayas').l.body; return b.visible && b.children.length === 1 && b.children[0].visible; }));
    T('it is not tried in every picture', await p.evaluate(() => window.tries === 1)); T('the fault is told once', errs.filter(e => /broken on purpose/.test(e)).length === 1, errs);
    await p.evaluate(() => rabat.map.jumpTo({ center: [-6.8229, 34.0241], zoom: 16.6, pitch: 55 })); T('other buildings still get their details', await near('hassan'));
    await p.evaluate(() => { rabat.city.closeups.push({ update() { throw new Error('place on purpose'); } }); rabat.city.boats = { update() { throw new Error('boats on purpose'); } }; }); T('so it is when other parts break', await drawn());
    T('each is told once', ['place', 'boats'].every(k => errs.filter(e => e === k + ' on purpose').length === 1) && errs.length === 3, errs);
  },
  // the file with the pieces of the first picture (build/first.mjs): used when it comes, and never missed when it does not, or only half
  async first(b) {
    for (const how of ['come', 'are refused', 'end early']) {
      let pieces = 0, file = 0; const [p, errs] = await open(b, async p => {
        await p.route(/\/packs\/(osm|sat|b3|dem)-[\w-]+\.bin/, r => { pieces++; return r.continue(); });
        await p.route(/\/packs\/first-\w+\.bin/, async r => { file++; if (how === 'are refused') return r.fulfill({ status: 503, body: '' }); if (how === 'come') return r.continue(); const q = await r.fetch(), t = await q.body(); return r.fulfill({ contentType: 'application/octet-stream', body: t.subarray(0, t.length >> 1) }); });
      });
      const ground = await p.evaluate(() => rabat.map.isSourceLoaded('sat') && rabat.map.isSourceLoaded('dem')), houses = await until(p, () => [...rabat.city.city.tiles.values()].filter(t => t.g).length > 3);
      T(`the first picture stands when its three files ${how}`, file === 3 && ground && houses && (how === 'come' ? pieces < 4 : pieces > 4) && !errs.length, { file, pieces, ground, houses, errs: errs.slice(0, 3) }); await p.close();
    }
  },
};
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); for (const k in run) if (!only || k === only) await run[k](b).catch(e => T(k + ': finished', false, e.message.slice(0, 300))); console.log(ok, 'passed', bad, 'failed'); await b.close(); process.exit(bad ? 1 : 0); })().catch(e => { console.log('CRASH', e.message.slice(0, 400)); process.exit(1); });
