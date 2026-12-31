// Paint for the detailed trams and trains, drawn in metres on a canvas after photos of the real vehicles (Wikimedia Commons, 2011 to 2026).
// Every car has one sheet with four rows: left side, right side, roof, and the ends. A second sheet marks glass (red), lamps (green) and what glows at night (blue).
export const H = 4.6, W = 3.2;                                  // height of a side and width of the roof and ends on the sheet, in metres
const INK = { glass: '#f00', lit: '#f0f', led: '#00f', lamp: '#0f0' };

class Pen {
  constructor(c, m, box, flip, len) { Object.assign(this, { c, m, flip, len }); for (const g of [c, m]) { g.save(); g.beginPath(); g.rect(...box); g.clip(); g.translate(box[0], box[1] + box[3]); g.scale(box[2] / len, -box[3] / (this.high = flip === 'top' ? W : H)); if (flip === true) { g.translate(len, 0); g.scale(-1, 1); } g.lineJoin = 'round'; } this.kx = box[2] / len; this.ky = box[3] / this.high; }
  done() { this.c.restore(); this.m.restore(); }
  shape(col, ink, draw) { this.c.fillStyle = col; this.c.beginPath(); draw(this.c); this.c.fill(); this.m.fillStyle = INK[ink] || '#000'; this.m.beginPath(); draw(this.m); this.m.fill(); }
  box(x0, z0, x1, z1, col, r = 0, ink) { this.shape(col, ink, g => g.roundRect(x0, z0, x1 - x0, z1 - z0, r)); }
  poly(p, col, ink) { this.shape(col, ink, g => p.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z))); }
  oval(x, z, a, b, col, ink) { this.shape(col, ink, g => g.ellipse(x, z, a, b, 0, 0, 7)); }
  line(p, col, w = .03) { const c = this.c; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); p.forEach(([x, z], i) => i ? c.lineTo(x, z) : c.moveTo(x, z)); c.stroke(); }
  ring(x, z, r0, r1, col) { this.shape(col, 0, g => { g.arc(x, z, r1, 0, Math.PI); g.arc(x, z, r0, Math.PI, 0, true); }); }   // half ring standing on z
  text(s, x, z, size, col, font = 'bold', ink) { for (const [g, f] of [[this.c, col], ...(ink ? [[this.m, INK[ink]]] : [])]) { g.save(); g.translate(x, z); g.scale(this.flip === true ? -1 : 1, -1); g.fillStyle = f; g.font = `${font} 100px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.scale(size / 100, size / 100); g.fillText(s, 0, 0); g.restore(); } }
  // window: dark frame, glass, a lighter reflection; ink 'lit' glows at night
  pane(x0, z0, x1, z1, r = .08, ink = 'lit', col = '#25323a') { this.box(x0 - .04, z0 - .04, x1 + .04, z1 + .04, '#14181a', r + .03); this.box(x0, z0, x1, z1, col, r, ink); }
}
const logo = (p, x, z, s, c1 = '#e8641b', c2 = c1) => { for (let i = 0; i < 3; i++) p.line([[x - s * (1.75 - i * .3), z - s * .38], [x - s * (1.15 - i * .12), z + s * .45]].map(([a, b]) => p.flip === true ? [2 * x - a, b] : [a, b]), c1, s * .1); p.text('ONCF', x + (p.flip === true ? -1 : 1) * s * .55, z, s, c2, 'italic bold'); };

// The white zellige flowers on the trams
function flower(p, x, z, r, seed = 1) {
  const c = p.c, w = 'rgba(250,248,242,.95)'; const star = (a, b, q, col, fill) => { c.beginPath(); for (let i = 0; i <= 16; i++) { const t = i / 16 * Math.PI * 2, k = i % 2 ? q * .72 : q; c[i ? 'lineTo' : 'moveTo'](a + Math.cos(t) * k, b + Math.sin(t) * k); } if (fill) { c.fillStyle = col; c.fill(); } else { c.strokeStyle = col; c.lineWidth = .022; c.stroke(); } };
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; p.line([[x + Math.cos(a) * r * .12, z + Math.sin(a) * r * .12], [x + Math.cos(a) * r * .48, z + Math.sin(a) * r * .48]], w, .035); }
  for (const [q, n] of [[.62, 14], [.82, 18]]) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; if (Math.sin(a * 1.5 + seed + q * 4) > .55) continue; star(x + Math.cos(a) * r * q, z + Math.sin(a) * r * q, r * .12, w); }
  for (let i = 0; i < 7; i++) star(x + r * (.95 + i * .2) * (seed % 2 ? 1 : -1), z - r * .1 + Math.sin(i * 1.7 + seed) * r * .3, r * .11, w);
  star(x, z, r * .13, '#e0a526', 1); for (let i = 0; i < 5; i++) { const a = 3.6 + i * .3; star(x + Math.cos(a) * r * .7, z + Math.sin(a) * r * .7, r * .055, ['#6e2430', '#5d78b8'][seed % 2], 1); }
}

// ---- Tram: Alstom Citadis 302 in champagne grey, 5 parts, always two coupled together
const BODY = '#b7ab9a', SEAM = '#8f8475', TDOOR = (p, a, b) => { p.box(a - .06, .36, b + .06, 2.66, '#121516', .05); const n = b - a > 1.1 ? 2 : 1, w = (b - a) / n; for (let i = 0; i < n; i++) p.box(a + i * w + .07, .56, a + (i + 1) * w - .07, 2.55, '#2b3a40', .05, 'lit'); };
const tramBase = p => { p.box(0, 0, p.len, H, BODY); p.box(0, 0, p.len, .5, '#a69a89'); p.box(0, 2.78, p.len, H, '#c3baab'); p.line([[0, 2.78], [p.len, 2.78]], SEAM, .03); p.line([[0, .92], [p.len, .92]], SEAM, .025); };
const tramRoof = p => { p.box(0, 0, p.len, W, '#c3baab'); p.box(0, .55, p.len, W - .55, '#a59d90'); for (let x = .5; x < p.len; x += 1.7) { p.box(x, .7, Math.min(x + 1.45, p.len - .3), W - .7, '#b4ac9f', .08); p.line([[x + .2, 1], [x + 1.2, 1]], '#8a8378', .05); p.line([[x + .2, 2.2], [x + 1.2, 2.2]], '#8a8378', .05); } };
const tramCab = {
  len: 7.7, cells: 4, side(p) {
    tramBase(p); p.box(.3, .98, 3.1, 2.64, '#14181a', .06); p.box(.36, 1.04, 1.66, 2.58, '#2b3a40', .05, 'lit'); p.box(1.74, 1.04, 3.04, 2.58, '#2b3a40', .05, 'lit'); TDOOR(p, 3.45, 4.3);
    const glass = g => { g.moveTo(5.0, 2.72); g.bezierCurveTo(5.05, 1.9, 5.6, 1.3, 6.4, 1.08); g.bezierCurveTo(6.9, .95, 7.3, .92, 7.75, .92); g.lineTo(7.75, 1.2); g.bezierCurveTo(7.0, 1.5, 6.5, 2.1, 6.2, 2.74); g.closePath(); };
    p.shape('#0f1416', 'glass', glass); p.box(5.6, 2.74, 8, H, '#23282b', 0, 'glass');
    flower(p, 1.9, .72, .42, 1); flower(p, 5.0, 1.25, .5, 2); p.box(4.62, 2.05, 4.7, 2.15, '#f0a02a', .02);
  }, roof: p => { tramRoof(p); p.box(5.5, 0, 8, W, '#23282b', 0, 'glass'); },
  end(p, k) {
    p.box(0, 0, W, H, BODY); p.box(0, 2.95, W, H, '#1d2225', 0, 'glass'); p.shape('#0f1416', 'glass', g => { g.moveTo(.62, 1.0); g.bezierCurveTo(.3, 1.8, .42, 2.6, .5, 3.0); g.lineTo(2.7, 3.0); g.bezierCurveTo(2.78, 2.6, 2.9, 1.8, 2.58, 1.0); g.quadraticCurveTo(1.6, .82, .62, 1.0); }); p.shape('#26343b', 'glass', g => { g.roundRect(.6, 1.25, 2, 1.2, .2); });
    p.box(.62, 2.55, 2.58, 2.86, '#0a0c0d', .05); p.text(['L1  مدينة العرفان', 'L1  حي كريمة', 'L2  يعقوب المنصور', 'L2  مولاي عبد الله'][k], 1.6, 2.7, .23, '#ffa224', 'bold', 'led');
    p.line([[1.1, 1.15], [1.75, 1.75]], '#07090a', .04); p.line([[2.1, 1.15], [1.75, 1.75]], '#07090a', .04); for (const y of [.86, W - .86]) p.oval(y, 1.16, .17, .1, '#eef2f2', 'lamp'); p.box(.2, 0, W - .2, .45, '#a69a89');
  },
};
const tramDoors = { len: 6.7, side(p) { tramBase(p); TDOOR(p, .45, 1.75); p.box(2.15, .98, 4.55, 2.64, '#14181a', .06); p.box(2.21, 1.04, 4.49, 2.58, '#2b3a40', .05, 'lit'); TDOOR(p, 4.95, 6.25); flower(p, 3.35, .72, .4, 2); }, roof: tramRoof };
const tramMid = { len: 3.4, side(p) { tramBase(p); p.box(.35, .98, 3.05, 2.64, '#14181a', .06); p.box(.41, 1.04, 1.66, 2.58, '#2b3a40', .05, 'lit'); p.box(1.74, 1.04, 2.99, 2.58, '#2b3a40', .05, 'lit'); flower(p, 1.7, .72, .44, 3); }, roof: tramRoof };

// ---- TNR: double-deck Z2M trains, white with orange and dark grey
const OR = '#ee6420', WH = '#e3e7e8', DG = '#57565b', zDoor = (p, a, b, z = .82) => { p.box(a, z, b, 3.05, '#9ba1a3', .04); for (const x of [a + .14, (a + b) / 2 + .06]) p.pane(x, 1.5, x + (b - a) / 2 - .2, 2.85, .05); p.line([[(a + b) / 2, z], [(a + b) / 2, 3.05]], '#4b4f51', .03); };
function decks(p, a, b) { p.box(a, 3.02, b, 3.86, DG, .02); p.box(a, 1.06, b, 1.98, DG, .02); const n = Math.round((b - a) / 1.75), w = (b - a) / n; for (let i = 0; i < n; i++) { p.pane(a + i * w + .2, 3.14, a + (i + 1) * w - .2, 3.76, .12, 'lit', '#3b5570'); p.pane(a + i * w + .25, 1.2, a + (i + 1) * w - .25, 1.84, .1); } }
const mids = (p, a, b, win = 1) => { p.box(a, 1.95, b, 2.75, DG, .02); if (win) { const n = Math.max(1, Math.round((b - a) / 1.2)), w = (b - a) / n; for (let i = 0; i < n; i++) p.pane(a + i * w + .14, 2.05, a + (i + 1) * w - .14, 2.65, .05); } p.box(a - .2, 3.3, b + .3, 4.02, OR); if (win) for (let x = a; x < b - .3; x += .75) p.box(x, 3.62, x + .5, 3.78, '#5a2c14'); };
const zBase = p => { p.box(0, 0, p.len, H, WH); p.box(0, 0, p.len, .72, '#3b3d3f'); p.box(0, .72, p.len, 1.06, OR); p.box(0, 4.02, p.len, H, '#8f969a'); };
const zRoof = p => { p.box(0, 0, p.len, W, '#8f969a'); for (let x = 1; x < p.len; x += 1.3) p.line([[x, .3], [x, W - .3]], '#7d8488', .05); };
const z2mCab = { len: 25.9, side(p) {
  zBase(p); mids(p, .9, 2.9); zDoor(p, 3.3, 4.6); decks(p, 5.1, 15.6); zDoor(p, 16, 17.3); mids(p, 17.8, 22.3, 0); p.box(22.6, 3.3, 25, 4.02, OR); for (const x of [19.4, 20.5]) for (let i = 0; i < 4; i++) p.box(x, 3.42 + i * .13, x + .85, 3.49 + i * .13, '#7a3a17');
  p.box(22.75, .95, 23.45, 3.1, '#d3d8d9', .05); p.pane(22.92, 2.2, 23.28, 2.95, .1, 'glass'); p.pane(24.0, 2.1, 24.42, 3.0, .1, 'glass'); p.box(24.9, 1.95, 27, H, OR); logo(p, 10.2, 2.5, .42); p.text('2', 15.3, 2.45, .3, '#2b2d2f'); p.text('2', 5.4, 2.45, .3, '#2b2d2f');
}, roof: p => { zRoof(p); p.box(24.6, 0, 27, W, OR); }, end(p) {
  p.box(0, 0, W, H, WH); p.shape(OR, 0, g => g.ellipse(1.6, 2.95, 1.42, 1.32, 0, 0, 7)); p.box(0, 3.1, W, H, OR); p.box(.44, 2.5, 2.76, 3.72, '#11161a', .2, 'glass'); p.box(.54, 2.6, 2.66, 3.62, '#31495c', .16, 'glass'); p.line([[1.2, 3.7], [1.75, 3.3], [2.1, 3.4]], '#0b0e10', .04);
  p.text('119', 1.6, 2.2, .26, '#2a1408'); p.oval(1.6, 4.0, .1, .1, '#f4f4ee', 'lamp'); for (const y of [.42, W - .42]) { p.oval(y, 1.52, .24, .24, '#4a4f52'); p.oval(y, 1.52, .17, .17, '#f1f1ea', 'lamp'); } p.box(.7, .62, 2.5, 1.36, '#2b2d2e', .1); p.box(0, 0, W, .62, '#d9d3cb'); for (let i = -2; i < 8; i++) p.poly([[i * .5, 0], [i * .5 + .25, 0], [i * .5 + .75, .62], [i * .5 + .5, .62]], '#d8552a'); p.box(0, .62, .7, .8, OR); p.box(2.5, .62, W, .8, OR);
} };
const z2mMid = { len: 25.9, side(p) { zBase(p); mids(p, .9, 3.1); zDoor(p, 3.5, 4.8); decks(p, 5.3, 20.6); zDoor(p, 21.1, 22.4); mids(p, 22.8, 25); logo(p, 13, 2.5, .42); p.text('2', 5.6, 2.45, .3, '#2b2d2f'); p.text('2', 20.3, 2.45, .3, '#2b2d2f'); }, roof: zRoof };

// ---- Al Atlas: Alstom Prima E 1400 locomotive and coaches with the orange arches
const LO = '#ee7a26', loco = { len: 19.4, side(p) {
  p.box(0, 0, p.len, H, '#e8e8e4'); p.box(0, 3.62, p.len, H, LO); p.shape(LO, 0, g => { g.arc(9.7, 1.3, 4.3, 0, Math.PI); g.arc(9.7, 1.3, 3.15, Math.PI, 0, true); }); p.ring(9.7, 1.3, 0, 1.35, LO); p.box(0, 0, p.len, 1.32, '#3e4244'); p.line([[0, 1.32], [p.len, 1.32]], '#22262a', .05);
  for (const s of [0, 1]) { const x = q => s ? p.len - q : q; p.poly([[x(0), 1.2], [x(1.05), 1.32], [x(1.75), 2.6], [x(1.5), 3.7], [x(0), 3.7]], LO); const [a, b] = [x(1.95), x(2.35)].sort((u, v) => u - v); p.pane(a, 2.35, b, 3.15, .08, 'glass'); const [c, d] = [x(2.75), x(3.4)].sort((u, v) => u - v); p.box(c, 1.36, d, 3.3, '#cfd2d0', .04); p.pane(c + .12, 2.35, d - .12, 3.15, .06, 'glass'); }
  for (let z = 1.8; z < 3.2; z += .13) p.box(3.95, z, 4.85, z + .07, '#9a9c9a'); logo(p, 15.0, 2.9, .5); p.text('E-1451', 15.2, 1.05, .3, '#dfe2e2');
}, roof: p => { p.box(0, 0, p.len, W, LO); p.box(1.8, .5, p.len - 1.8, W - .5, '#6c6460'); for (let x = 2.2; x < p.len - 2.5; x += 2.1) p.box(x, .75, x + 1.6, W - .75, '#4f4b4a', .06); }, end(p) {
  p.box(0, 0, W, H, LO); p.poly([[.55, 1.25], [2.65, 1.25], [2.75, 2.1], [2.4, 2.45], [.8, 2.45], [.45, 2.1]], '#d8dbda'); for (let i = 0; i < 4; i++) p.box(.95, 1.55 + i * .15, 2.25, 1.62 + i * .15, '#6f7577'); p.poly([[.62, 2.42], [2.58, 2.42], [2.78, 3.72], [.42, 3.72]], '#101518', 'glass'); p.box(.7, 2.75, 2.5, 3.55, '#2c3c46', .06, 'glass'); p.oval(1.6, 3.85, .12, .1, '#f4f4ee', 'lamp'); p.text('ONCF', 1.6, 2.28, .2, LO, 'italic bold'); p.text('E-1451', 1.6, 1.4, .17, '#2a2d2f');
  for (const y of [.42, W - .42]) { p.oval(y, 1.55, .25, .17, '#23282a'); p.oval(y, 1.55, .17, .12, '#f1f3f0', 'lamp'); } p.box(0, 0, W, 1.22, '#2e3234');
} };
const coach = { len: 26.4, side(p) {
  p.box(0, 0, p.len, H, '#efe9dd'); const m = p.len / 2; for (const [a, b, c] of [[5.2, 6.7, '#f39a36'], [3.9, 5.2, '#df4b32']]) p.shape(c, 0, g => { g.ellipse(m, .95, b * 1.25, b * .72, 0, 0, Math.PI); g.ellipse(m, .95, a * 1.25, a * .72, 0, Math.PI, 0, true); }); p.ring(m, .95, 0, 1.15, '#df3f33'); p.box(4.2, 3.35, p.len - 4.2, 3.6, '#efe9dd');
  for (const x of [.75, p.len - 1.55]) { p.box(x, 1, x + .8, 3.25, '#e8742a', .04); p.pane(x + .2, 2.1, x + .6, 3.0, .06); } const n = 11, w = (p.len - 5) / n; for (let i = 0; i < n; i++) { p.box(2.5 + i * w + .28, 2.0, 2.5 + (i + 1) * w - .28, 3.02, '#c9cbc8', .06); p.pane(2.5 + i * w + .36, 2.08, 2.5 + (i + 1) * w - .36, 2.94, .05); }
  p.box(0, 0, p.len, .98, '#4a4642'); p.box(0, 3.6, p.len, H, '#8d857a'); }, roof: p => { p.box(0, 0, p.len, W, '#8d857a'); for (let x = 1.2; x < p.len; x += 2.4) p.line([[x, 0], [x, W]], '#7e776d', .05); } };

// ---- Al Boraq: Alstom Euroduplex, silver with a red and a green ribbon
const SV = '#bcc2c6', RED = '#c9283c', GRN = '#1f7d55', ribbon = (p, z = 2.72) => { p.poly([[0, z], [p.len, z], [p.len, z + .3], [0, z + .3]], RED); p.poly([[0, z + .3], [p.len, z + .34], [p.len, z + .48], [0, z + .48]], GRN); };
const bPower = { len: 22.2, side(p) {
  p.box(0, 0, p.len, H, SV); p.poly([[0, 2.62], [15.3, 2.62], [18.6, 2.25], [20.6, 1.75], [18.9, 2.75], [16.6, 3.35], [0, 3.02]], RED); p.poly([[0, 3.0], [9, 3.08], [15, 2.78], [17.8, 2.2], [15, 2.95], [9, 3.24], [0, 3.16]], GRN); p.poly([[0, 3.16], [9, 3.2], [14.6, 3.06], [14.6, 3.12], [0, 3.24]], '#f3f4f4');
  p.box(1.2, 1.3, 13.4, 2.55, '#a79f90', .03); for (let x = 1.7; x < 13.2; x += .5) p.line([[x, 1.36], [x, 2.5]], '#989082', .04); p.box(1.6, 3.4, 13.2, 3.84, '#20262a', .04); for (let x = 2; x < 13; x += .8) p.line([[x, 3.4], [x, 3.84]], '#59626a', .05);
  p.box(14.0, 1.0, 14.8, 3.15, '#c4c9cc', .06); p.line([[14, 1], [14, 3.15], [14.8, 3.15], [14.8, 1]], '#8b9195', .03); p.shape('#12181c', 'glass', g => { g.moveTo(15.6, 2.45); g.lineTo(16.0, 3.15); g.quadraticCurveTo(16.9, 3.05, 18.1, 2.5); g.quadraticCurveTo(17, 2.3, 15.6, 2.45); });
  p.poly([[0, 0], [22.2, 0], [22.2, .8], [18, 1.05], [0, 1.12]], '#686d70'); p.text('1208', 18.6, 1.4, .34, '#23282b'); p.box(20.1, 1.42, 20.9, 1.66, '#23292d', .1, 'glass');
}, roof: p => { p.box(0, 0, p.len, W, '#aeb5b9'); p.box(1, .7, 13.4, W - .7, '#aab0b4', .1); for (let x = 1.8; x < 13; x += 2.2) p.box(x, .9, x + 1.5, W - .9, '#8f969b', .1); }, end(p) {
  p.box(0, 0, W, H, SV); p.shape('#171d21', 'glass', g => g.ellipse(1.6, 2.78, .98, 1.12, 0, 0, 7)); p.shape('#2b3a44', 'glass', g => g.ellipse(1.6, 2.95, .74, .72, 0, 0, 7)); p.text('ONCF', 1.68, 2.02, .27, '#f0701f', 'italic bold'); for (let i = 0; i < 9; i++) p.box(1.15 + i * .1, 1.42, 1.21 + i * .1, 1.6, '#6d757a');
  for (const y of [.62, W - .62]) { p.box(y - .32, 1.38, y + .32, 1.66, '#1d2327', .1, 'glass'); p.oval(y, 1.52, .17, .1, '#f3f6f6', 'lamp'); } p.line([[1.6, .5], [1.6, 1.35]], '#a5abaf', .025); p.box(0, 0, W, .55, '#7d8387');
} };
const bCoach = { len: 19.45, side(p) {
  p.box(0, 0, p.len, H, SV); ribbon(p, 2.42); const n = 8, w = (p.len - 3.4) / n; p.box(1.6, 3.12, p.len - 1.6, 3.82, '#30383e', .1); p.box(4.2, 1.32, p.len - 3.4, 1.98, '#30383e', .1); for (let i = 0; i < n; i++) { p.pane(1.7 + i * w + .12, 3.2, 1.7 + (i + 1) * w - .12, 3.74, .1); if (i > 1 && i < 7) p.pane(1.7 + i * w + .12, 1.4, 1.7 + (i + 1) * w - .12, 1.9, .1); }
  p.box(1.9, .95, 2.9, 2.95, '#c3c8cb', .05); p.line([[1.9, .95], [1.9, 2.95], [2.9, 2.95], [2.9, .95]], '#868d91', .03); p.pane(2.15, 1.9, 2.65, 2.75, .1); p.box(0, 0, p.len, 1.0, '#686d70'); p.box(0, 4.05, p.len, H, '#aeb5b9'); }, roof: p => { p.box(0, 0, p.len, W, '#aeb5b9'); for (let x = 1.5; x < p.len; x += 3) p.line([[x, .2], [x, W - .2]], '#adb3b7', .05); } };

export const CARS = { tramCab, tramDoors, tramMid, z2mCab, z2mMid, loco, coach, bPower, bCoach };

export function paint(name, size) {
  const car = CARS[name], sheet = n => { const c = document.createElement('canvas'); c.width = c.height = n; return [c, c.getContext('2d')]; }, [a, c] = sheet(size), [b, m] = sheet(size), q = size / 4;
  m.fillStyle = '#000'; m.fillRect(0, 0, size, size); let p;
  p = new Pen(c, m, [0, 0, size, q], true, car.len); car.side(p); p.done(); p = new Pen(c, m, [0, q, size, q], false, car.len); car.side(p); p.done(); p = new Pen(c, m, [0, 2 * q, size, q], 'top', car.len); car.roof(p); p.done();
  for (let k = 0; k < 4; k++) { p = new Pen(c, m, [k * q, 3 * q, q, q], 'end', W); p.box(0, 0, W, H, '#3a3d3f'); if (car.end) car.end(p, car.cells ? k : 0); p.done(); } return [a, b];
}
