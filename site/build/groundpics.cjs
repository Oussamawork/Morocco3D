// The ground round the hospitals as seen from afar, painted from the squares of web/streets into web/guide/ground-*.bin (WebP pictures; the publishing step knows .bin).
// It was painted in the visitor's browser before, which stopped phones for seconds. Run it again after build/streets.py:  node build/groundpics.cjs http://localhost:8080/   (any running copy of the map)
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), URL_ = process.argv[2] || 'http://localhost:8080/';
const PAGE = String.raw`import { grab } from '/js/packs.js'; import { ORIGIN, SHRINK } from '/js/geo.js'; import { SITES, LAWN, IBNSINA } from '/js/hospitals-far.js'; import { PICTURES } from '/js/grounds.js';
const PI = Math.PI, M0 = 6378137, hash = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
const local = ([lo, la]) => [(lo - ORIGIN[0]) / 180 * PI * M0 * SHRINK, (Math.log(Math.tan(PI / 4 + la * PI / 360)) - Math.log(Math.tan(PI / 4 + ORIGIN[1] * PI / 360))) * M0 * SHRINK];
const KIND = ['#5c6064', '#8f8c84', '#a9a399', '#5f7a3a', '#b7a37f', '#8a8378', '#3f7484', '#a98d66'];
async function paint({ id, sq: [x0, y0, x1, y1] }) {
  const ix = await (await grab('streets/index.json')).json(), has = new Set(ix.has.map(h => h.join('_'))), T = ix.tile, k = 1.9, W = (x1 - x0 + 1) * T, H = (y1 - y0 + 1) * T, want = []; for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) if (has.has(i + '_' + j)) want.push([i, j]); if (!want.length) return;
  const c = document.createElement('canvas'); c.width = W * k; c.height = H * k; const g = c.getContext('2d'), P = KIND.map(() => new Path2D()), px = (x, y) => [(x - x0 * T) * k, (H - y + y0 * T) * k], zebra = [], cars = [], files = await Promise.all(want.map(async ([i, j]) => (await grab(\`streets/$\{i}_$\{j}.json?e=$\{ix.v || 0}\`)).json()));
  for (const [n_, [i, j]] of want.entries()) {
    const D = files[n_], at = (x, y) => px(x * ix.unit + i * T, y * ix.unit + j * T);
    for (const [kind, , dx, dy, di] of D.g) { let x = 0, y = 0, q = 0; const V = dx.map((v, n) => at(x += v, y += dy[n])), p = P[kind]; for (let n = 0; n < di.length; n += 3) { const a = V[q += di[n]], b = V[q += di[n + 1]], d = V[q += di[n + 2]]; p.moveTo(...a); p.lineTo(...b); p.lineTo(...d); p.closePath(); } }
    for (const m of D.m) zebra.push([m[0], at(m[1], m[2]), at(m[3], m[4]), m[5] / 100]); for (const [x, y, a] of D.c) cars.push([...at(x, y), a]); if (n_ % 4 === 3) await new Promise(r => setTimeout(r));
  }
  // the hospital models bring their own ground when you are near: until then, lawn and paving stand in for it
  const base = (poly, at, col) => { g.globalCompositeOperation = 'source-over'; const p = new Path2D(), [X, Y] = local(at); poly.forEach((q, n) => { const v = px(X + q[0], Y + q[1]); n ? p.lineTo(...v) : p.moveTo(...v); }); p.closePath(); g.fillStyle = g.strokeStyle = col; g.fill(p); g.lineWidth = 3 * k; g.stroke(p); }, C = Math.cos(IBNSINA.turn), S = Math.sin(IBNSINA.turn);
  if (id === 'univ') base(LAWN.map(([x, v]) => [x * C - v * S, x * S + v * C]), SITES[0].at, KIND[3]);
  const fill = L => { g.globalCompositeOperation = 'source-over'; for (const n of L) { g.fillStyle = KIND[n]; g.fill(P[n]); } g.globalCompositeOperation = 'source-atop'; };
  fill([7, 3]);
  for (let n = 0; n < W * H / 2600; n++) { const x = hash(n + .11) * c.width, y = hash(n + .37) * c.height, r = (9 + 22 * hash(n + .53)) * k, q = g.createRadialGradient(x, y, 0, x, y, r), a = n % 2 ? '150,140,70' : '40,70,20'; q.addColorStop(0, \`rgba($\{a},.17)\`); q.addColorStop(1, \`rgba($\{a},0)\`); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  if (id === 'univ') base(SITES[1].poly, SITES[1].at, KIND[2]); fill([4, 2, 5, 1, 0, 6]);
  for (let n = 0; n < W * H / 90; n++) { const r = hash(n), s = (1 + 5 * hash(n + .3)) * k; g.fillStyle = n % 2 ? \`rgba(20,24,10,$\{.03 + r * .05})\` : \`rgba(255,250,225,$\{.02 + r * .05})\`; g.beginPath(); g.arc(hash(n + .7) * c.width, hash(n + .9) * c.height, s, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(236,236,230,.75)'; for (const [t, a, b, w] of zebra) { g.lineWidth = Math.max(.7, w * k * (t === 2 ? .55 : 1)); g.setLineDash(t === 1 ? [3 * k, 4.5 * k] : t === 2 ? [] : []); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }
  cars.forEach(([x, y, a], n) => { g.save(); g.translate(x, y); g.rotate(-a * PI / 180); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(-2 * k, -.7 * k, 4.6 * k, 2.1 * k); g.fillStyle = ['#e9e9e4', '#b9bdc0', '#3b4147', '#7c2222', '#f0f0ec', '#2d4a72'][n * 7 % 6]; g.fillRect(-2.1 * k, -.9 * k, 4.2 * k, 1.8 * k); g.fillStyle = '#20262b'; g.fillRect(-1.1 * k, -.7 * k, 2 * k, 1.4 * k); g.restore(); });
  // its outer edge melts into the photo
  g.globalCompositeOperation = 'destination-out'; const e = 26 * k; for (const [a, b, d, f] of [[0, 0, e, 0], [c.width, 0, c.width - e, 0], [0, 0, 0, e], [0, c.height, 0, c.height - e]]) { const q = g.createLinearGradient(a, b, d, f); q.addColorStop(0, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, c.width, c.height); }
  return c;
}
window.pictures = async () => { const o = {}; for (const p of PICTURES) { const c = await paint(p), b = await new Promise(r => c.toBlob(r, 'image/webp', .82)), u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); o[p.id] = btoa(s); } return o; };
window.go = 1;
`.replace(/\\`/g, '`').replace(/\$\\\{/g, '${');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log(e.message));
  await p.route('**/paint.html', r => r.fulfill({ contentType: 'text/html', body: '<script type="importmap">{"imports":{"three":"./vendor/three.module.min.js"}}</script><script src="vendor/maplibre-gl.js"></script><script type="module" src="paint.js"></script>' })); await p.route('**/paint.js', r => r.fulfill({ contentType: 'text/javascript', body: PAGE }));
  await p.goto(URL_ + 'paint.html'); await p.waitForFunction(()=>window.go); const o = await p.evaluate('pictures()');
  for (const [id, s] of Object.entries(o)) { const f = path.join(__dirname, '../web/guide/ground-' + id + '.bin'), d = Buffer.from(s, 'base64'); fs.writeFileSync(f, d); console.log(f, d.length); }
  await b.close();
})();
