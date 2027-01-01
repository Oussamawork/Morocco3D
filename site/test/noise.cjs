// Browsers that protect against tracking (Brave, Firefox in private windows, Safari) change a few pixels whenever a page reads a canvas back. In height data one changed step of red is a spike of 256 m.
// This imitates it, in the page and in the map's workers, and compares the ground the map uses with the height file:  node test/noise.cjs URL [pictures folder] [clean]
const { chromium } = require('playwright');
const noise = () => {
  const spoil = d => { let v = 12345; for (let i = 0; i < Math.min(400, d.length / 64); i++) { v = (v * 1103515245 + 12345) % 2147483648; d[4 * (Math.floor(v / 7) % (d.length / 4)) + v % 3] ^= 1; } return d; };
  for (const C of [self.CanvasRenderingContext2D, self.OffscreenCanvasRenderingContext2D]) if (C) { const get = C.prototype.getImageData; C.prototype.getImageData = function (...a) { const r = get.apply(this, a); if (r.width > 5) spoil(r.data); return r; }; }
  if (self.HTMLCanvasElement) { const blob = HTMLCanvasElement.prototype.toBlob, get = CanvasRenderingContext2D.prototype.getImageData; HTMLCanvasElement.prototype.toBlob = function (...a) { const g = this.getContext('2d'); if (!g || !this.width) return blob.apply(this, a); const c = document.createElement('canvas'); c.width = this.width; c.height = this.height; const h = c.getContext('2d'); h.drawImage(this, 0, 0); h.putImageData(get.call(h, 0, 0, c.width, c.height), 0, 0); return blob.apply(c, a); }; }
};
(async () => {
  const [, , url = 'http://localhost:8080/', folder, clean] = process.argv, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 865, height: 733 } }), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  if (!clean) await p.addInitScript(`{ const noise = ${noise}; noise(); const B = self.Blob; self.Blob = class extends B { constructor(parts, o) { super(/javascript/.test(o?.type) ? ['(' + ${JSON.stringify(String(noise))} + ')();', ...parts] : parts, o); } }; }`);
  await p.goto(url); await p.waitForFunction(()=>window.rabat?.ready, null, { timeout: 90000 });
  let bad = 0; const T = (n, ok, x) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', n, x ?? ''); };
  for (const [name, view] of [['city', { center: [-6.853, 33.985], zoom: 14.6, pitch: 72, bearing: 100 }], ['coast', { center: [-6.8365, 34.031], zoom: 15, pitch: 60, bearing: 118 }]]) {
    await p.evaluate(v => { const d = new Date(); d.setUTCHours(21, 0, 0, 0); rabat.setTime(+d, 1, false); rabat.map.jumpTo(v); }, view);
    await p.waitForFunction(()=>rabat.map.areTilesLoaded(), null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(4000);
    const r = await p.evaluate(async () => {      // every height the map holds, beside the same spot of the height file
      const { ground } = await import('./js/geo.js'), sm = rabat.map.style.tileManagers.dem, o = { tiles: 0, points: 0, spikes: 0, highest: 0 };
      const tiles = [...Object.values(sm._inViewTiles?._tiles || sm._tiles || {})]; for (const t of rabat.map.terrain?.tileManager?.tileManager ? Object.values(rabat.map.terrain.tileManager.tileManager._inViewTiles?._tiles || {}) : []) if (!tiles.includes(t)) tiles.push(t);
      for (const t of tiles) { if (!t.dem) continue; o.tiles++; const { x, y, z } = t.tileID.canonical, n = 2 ** z; for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const lon = (x + (i + .5) / 256) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + (j + .5) / 256) / n))) * 180 / Math.PI, h = t.dem.get(i, j), g = ground(lon, lat); if (!g) continue; o.points++; o.highest = Math.max(o.highest, h); if (Math.abs(h - g) > 200) o.spikes++; } }
      return o;
    });
    T(name + ': the map has ground', r.tiles > 0 && r.highest > 5, JSON.stringify(r)); T(name + ': no spikes', r.spikes === 0, r.spikes);
    if (folder) await p.screenshot({ path: `${folder}/noise-${name}.png` });
  }
  const s = await p.evaluate(async () => { const [{ earth }, { ground, toLngLat }] = await Promise.all([import('./js/streets.js'), import('./js/geo.js')]); rabat.map.jumpTo({ center: [-6.8365, 34.0255], zoom: 17.5, pitch: 60 }); let n = 0, off = 0; for (let k = 0; k < 60 && n < 40000; k++) { await new Promise(r => setTimeout(r, 500)); n = 0; off = 0; for (let x = -2500; x < 1500; x += 15) for (let y = -2000; y < 1500; y += 15) { const h = earth(x, y); if (!h) continue; n++; if (Math.abs(h - ground(...toLngLat(x, y))) > 100) off++; } } return { n, off }; });
  T('streets: ground without spikes', s.n >= 40000 && s.off === 0, JSON.stringify(s));
  if (!clean) T('the imitation alters pixels', await p.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 64; return c.getContext('2d').getImageData(0, 0, 64, 64).data.some(v => v); })); T('no page errors', !errs.length, errs.slice(0, 3)); console.log(bad, 'failed'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 400)); process.exit(1); });
