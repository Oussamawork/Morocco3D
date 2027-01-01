// Rabat Ville station as it stands since its rebuilding: the white hall with its curved canopy, and the glass vaults over the tracks behind it.
// Frame: x runs along the tracks towards Avenue Mohammed V, y up, z = -v (v points to Rue Zahla). Zero is the pavement at the entrance.
// The outline is from OpenStreetMap. Heights and rib spacing are measured in four photographs of January and February 2026 (Commons, CC0), so they are good to about a metre.
// A night view from the tram square gives the back: the side vaults are about 20 bays long, the high one stops four bays earlier under a second arch, and a block of several floors closes the row.
// Not visible in them and therefore assumed: the side towards Rue Zahla (mirrored), the roof and the rear of that block, everything inside, and the canopies on the open platform.
import { flags } from './flag.js';
import { kit, stage, canvas } from './hassan.js';
import { sheet } from './shapes.js';

const PI = Math.PI, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const FRONT = 58.7, MID = 4.2, AXIS = 6.2, R = 12.3, SPRING = 15.2, FLOOR = 6.5, X0 = -97, X1 = 38.4, STEP = 5.4, XA = X1 - 19.5 * STEP, XV = XA + 3.8 * STEP, XP = XA + 3 * STEP;   // ends of the block, the side vaults, the high vault and the patterned panels
const WHITE = 0xf4f1ea, SHADE = 0xe4dfd4, STONE = 0xb4b0a6, GREEN = 0x7d8570, DARK = 0x23211f;
const GLOW = { wall: 'vec3(1.,.8,.52)*(.7*exp(-abs(y-5.2)/2.2)+.16)', rib: 'vec3(1.,.9,.74)*.18', glass: 'vec3(1.75,1.2,.98)*(.2+.75*exp(-max(y-7.,0.)/7.))', under: 'vec3(1.,.84,.58)*.42', floor: 'vec3(1.,.86,.62)*.34', sign: 'vec3(1.,.94,.8)*.8' };
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

// Lines across the hall as [v, y], from the axis outwards. side: 1 towards Rue Zahla, -1 towards the tram.
const vault = (r, n, from = Math.asin(3.2 / R)) => range(n + 1, i => { const a = from + (PI - 2 * from) * i / n; return [AXIS - Math.cos(a) * r, SPRING + Math.sin(a) * r]; });
const arch = (r, n, foot) => [[AXIS - r, foot], ...vault(r, n, 0), [AXIS + r, foot]];
const aisle = (side, n) => [[AXIS + side * 11.9, 18.4], ...range(n + 1, i => { const a = PI / 2 * (1 - i / n); return [AXIS + side * (14.4 + Math.cos(a) * 7.9), 10.5 + Math.sin(a) * 7.9]; }), [AXIS + side * 22.3, FLOOR]];
// a strip of even width beside such a line
const band = (l, a, b) => { const off = d => l.map((p, i) => { const q = l[Math.max(0, i - 1)], r = l[Math.min(l.length - 1, i + 1)], u = r[0] - q[0], v = r[1] - q[1], L = Math.hypot(u, v) || 1; return [p[0] - v / L * d, p[1] + u / L * d]; }); return [...off(a), ...off(b).reverse()]; };

// platform between the tracks, from OpenStreetMap: x, v
const ISLAND = [[-209.3, 5], [-134.6, 12.6], [-112.2, 13.7], [-60, 13.9], [-12.4, 12.8], [8, 13], [8, 3.4], [-85.5, 3.4], [-123.6, 4], [-167.3, 1.9], [-208.6, -1.1]];

export function* buildStation(THREE, { near = true, site = null } = {}) {
  yield; const K = kit(THREE), S = stage(THREE, site), two = THREE.DoubleSide, SH = r => sheet(THREE, r, false);
  const bx = (bin, x0, x1, v0, v1, y0, y1, c) => K.put(bin, K.box(x1 - x0, y1 - y0, v1 - v0), { x: (x0 + x1) / 2, y: y0, z: -(v0 + v1) / 2, c });
  const across = (bin, outline, x, d, c, holes = []) => K.put(bin, K.plate(outline, holes, d, 2), { x, ry: PI / 2, c });   // an outline in [v, y], standing across the tracks
  const south = (bin, outline, v, d, c, holes = []) => K.put(bin, K.plate(outline, holes, d), { z: -v, c });                 // an outline in [x, y], facing the tram
  const box4 = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const slab = (bin, plan, y0, y1, c) => { const g = K.plate(plan.map(([x, v]) => [x, v]), [], y1 - y0, 6); g.rotateX(-PI / 2); K.put(bin, g, { y: y1, c }); };   // a plan in [x, v]

  // --- the old hall
  yield; const door = box4(MID - 6.7, .9, MID + 6.7, 7.8), HN = 17, HS = -8.8, TOP = 15.2;
  yield; across('wall', [[HS, -3], [HN, -3], [HN, 12.3], [HS, 12.3]], FRONT, 1.2, WHITE, [door]); yield; bx('wall', X1 + .6, FRONT - 1.2, HS, HN, -3, 12.3, WHITE);
  yield; bx('frieze', X1 + .6, FRONT + .02, HS - .02, HN + .02, 12.3, TOP, 0xffffff);
  yield; for (const [y, o, h] of [[12.15, .22, .26], [14.95, .3, .3], [15.25, .75, .22]]) bx('wall', X1 + .6 - o, FRONT + o, HS - o, HN + o, y, y + h, y > 15 ? WHITE : SHADE);
  yield; { yield; const o = .85, i = -1.3, y = 15.47, a = [[X1 + .6 - o, HS - o], [FRONT + o, HS - o], [FRONT + o, HN + o], [X1 + .6 - o, HN + o]], b = [[X1 + .6 - i, HS - i], [FRONT + i, HS - i], [FRONT + i, HN + i], [X1 + .6 - i, HN + i]]; const ring = (p, h) => [...p, p[0]].map(([x, v]) => [x, h, -v]); yield; K.put('tile', SH([ring(a, y), ring(b, y + .95)]), { c: GREEN }); yield; slab('roof', b, y + .7, y + .9, 0xbab4a7); }
  // doors: black iron and glass with five gilded stars
  yield; across('dark', door, FRONT - .9, .2, DARK); yield; for (let i = 1; i < 6; i++) across('dark', box4(MID - 6.7 + i * 2.23 - .08, .9, MID - 6.7 + i * 2.23 + .08, 7.8), FRONT - .8, .12, 0x3a3631); yield; across('dark', box4(MID - 6.7, 3.9, MID + 6.7, 4.1), FRONT - .8, .12, 0x3a3631);
  yield; if (near) for (let i = 0; i < 5; i++) { const cx = MID + (i - 2) * 2.68, star = range(10, k => { const a = k * PI / 5 + PI / 2, r = k % 2 ? .3 : .72; return [cx + Math.cos(a) * r, 6 + Math.sin(a) * r]; }), ring = r => range(18, k => [cx + Math.cos(k * PI / 9) * r, 6 + Math.sin(k * PI / 9) * r]); across('gold', ring(.95), FRONT - .7, .06, 0xb08d3c, [ring(.85)]); across('gold', star, FRONT - .7, .06, 0xb08d3c); }
  yield; for (let i = 0; i < 6; i++) bx('stone', FRONT - 1, FRONT + 2.6 - i * .36, MID - 9.4 + i * .3, MID + 9.4 - i * .3, i * .15 - (i ? 0 : 1.5), i * .15 + .15, 0xc7c2b6);

  // --- low wings on both sides; grey stone at the foot, a ledge at 6.3 m, a parapet with the name
  const wing = (plan, top) => { slab('wall', plan, -3, top, WHITE); slab('roof', plan, top - .02, top + .02, 0xc4beb1); };
  yield; const NORTH = [[20.3, HN], [FRONT, HN], [FRONT, 29], [20.3, 29]], BILL = [[25.3, 29], [FRONT, 29], [FRONT, 38.2], [25.3, 38.2]], SOUTH = [[18, -17.2], [52.1, -17.2], [FRONT, -11.2], [FRONT, HS], [18, HS]];
  yield; wing(NORTH, 8.4); yield; wing(BILL, 7.2); yield; wing(SOUTH, 8.7);
  const along = (a, b, v) => { const dx = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(dx, dv), ry = Math.atan2(dv, dx), n = [dv / L, -dx / L]; return { L, put: (bin, g, s, y, out, c) => K.put(bin, g, { x: a[0] + dx * s / L + n[0] * out, y, z: -(a[1] + dv * s / L + n[1] * out), ry, c }) }; };
  yield; const sconce = [];
  yield; for (const [a, b, door0] of [[[18, -17.2], [52.1, -17.2], 1], [[52.1, -17.2], [FRONT, -11.2]], [[FRONT, -11.2], [FRONT, HS]], [[FRONT, HS], [FRONT, MID - 6.7]], [[FRONT, MID + 6.7], [FRONT, HN]], [[FRONT, HN], [FRONT, 38.2]], [[FRONT, 38.2], [25.3, 38.2]]]) { yield; 
    const w = along(a, b); w.put('stone', K.box(w.L + .1, 6.9, .16), w.L / 2, -3, .08, STONE); if (!(a[0] === FRONT && b[0] === FRONT && (b[1] < 0 || b[1] === HN))) w.put('wall', K.box(w.L + .9, .22, .9), w.L / 2, 6.15, .4, SHADE);
    if (near) for (let s = 2.2; s < w.L - .5; s += 4.4) { w.put('dark', new THREE.ConeGeometry(.2, .5, 4).rotateX(PI), s, 4.3, .3, DARK); const k = .3, L = w.L; sconce.push([a[0] + (b[0] - a[0]) * s / L + (b[1] - a[1]) / L * k, 4.62, -(a[1] + (b[1] - a[1]) * s / L - (b[0] - a[0]) / L * k)]); }
    if (door0) for (const s of [15.5, 23.5]) { w.put('dark', K.box(4.2, 3.6, .2), s, 0, .12, DARK); w.put('dark', K.box(4.2, 1.1, .2), s, 4.6, .12, 0x59646a); }
  }
  // the side towards Rue Zahla: tall glass between posts, under the same ledge
  yield; for (let i = 0; i < 6; i++) bx('pane', 28 + i * 5, 32 + i * 5, 38.2, 38.42, .4, 5.9, 0x5d7378);

  // --- the curved canopy in front of the doors
  const edge = (k, n = near ? 28 : 14, d = 12.4, w = 13.2) => range(n + 1, i => { const a = -PI / 2 + PI * i / n; return [FRONT + Math.max(0, Math.cos(a)) ** .62 * (d + k), MID + Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .8 * (w + k)]; });
  yield; slab('wall', edge(0), 8.05, 8.4, WHITE); yield; const rim = edge(.12), inn = edge(-1.1); yield; K.put('tile', SH([rim.map(([x, v]) => [x, 8.32, -v]), inn.map(([x, v]) => [x, 8.78, -v])]), { c: GREEN }); yield; slab('roof', inn, 8.6, 8.74, 0xc4beb1);
  yield; for (const s of [-1, 1]) for (const d of [0, 1.7]) { K.put('wall', K.lathe([[0, 0], [.5, 0], [.5, 7.2], [.72, 7.7], [.72, 8.06], [0, 8.06]], near ? 14 : 7), { x: FRONT + 8.6 - d * .35, z: -(MID + s * (5.2 + d)), c: WHITE }); K.put('stone', K.lathe([[0, -2], [.56, -2], [.56, 3], [0, 3]], near ? 14 : 7), { x: FRONT + 8.6 - d * .35, z: -(MID + s * (5.2 + d)), c: STONE }); }
  yield; if (near) { yield; K.put('dark', K.lathe([[0, 0], [.1, .25], [.55, .7], [.62, 1.3], [.4, 1.7], [.1, 1.9], [.04, 2.6], [0, 2.6]], 8), { x: FRONT + 4.6, y: 5.5, z: -MID, c: 0x2d2620 }); yield; S.lamp(new THREE.SphereGeometry(.3, 8, 6).translate(FRONT + 4.6, 6.4, -MID), 0xffc877, .9); }

  // --- the name, in two scripts
  yield; const sign = canvas(THREE, 1024, 112, (g, w, h) => { g.fillStyle = '#f3f0e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#26262a'; g.textBaseline = 'middle'; g.font = '800 66px Arial, "Liberation Sans", sans-serif'; g.textAlign = 'left'; g.fillText('GARE RABAT VILLE', 22, h / 2 + 4, 560); g.font = '700 68px "Noto Sans Arabic", "Geeza Pro", Tahoma, Arial, sans-serif'; g.textAlign = 'right'; g.direction = 'rtl'; g.fillText('محطة الرباط المدينة', w - 22, h / 2 + 2, 400); });
  const name = p => K.put('sign', SH([p.map(([x, v], i) => [x, 0, -v, i / (p.length - 1), 0]), p.map(([x, v], i) => [x, 1.65, -v, i / (p.length - 1), 1])]), { y: p.y });
  const plaque = (a, b, y) => { const n = [b[1] - a[1], a[0] - b[0]], L = Math.hypot(...n), o = .42, q = [a, b].map(p => [p[0] + n[0] / L * o, p[1] + n[1] / L * o]); q.y = y; name(q); const w = along(a, b); w.put('wall', K.box(w.L, 1.75, .4), w.L / 2, y - .05, .2, WHITE); if (near) for (let s = 1; s < w.L; s += 2.6) w.put('dark', K.box(.09, .09, .9), s, y + 1.95, .6, DARK); };
  yield; plaque([FRONT, HN - 3.5], [FRONT, 29], 8.35); yield; plaque([32, -17.2], [45.6, -17.2], 7); yield; { yield; const c = edge(-2.4, 40).filter(([, v]) => Math.abs(v - MID) < 8.4); yield; c.y = 8.75; yield; name(c); yield; K.put('wall', SH([c.map(([x, v]) => [x - .06, 8.7, -v]), c.map(([x, v]) => [x - .06, 10.45, -v])]), { c: WHITE }); }

  // --- glass vaults: a high one in the middle and a lower one on each side, on a deck that stands on columns
  yield; const n = near ? 22 : 10, m = near ? 9 : 4, main = vault(R, n), sides = [aisle(1, m), aisle(-1, m)], len = X1 - XA, ribs = Math.round(len / STEP), high = Math.floor((X1 - XV) / STEP), at = i => X1 - (i + .7) * STEP;
  const skin = (l, bin, end) => K.put(bin, SH([l.map(([v, y]) => [X1, y, -v]), l.map(([v, y]) => [end, y, -v])]));
  yield; skin(main, 'glass', XV); yield; for (const s of sides) skin(s, 'glass', XA);
  yield; if (near) for (const s of sides) { let d = 0; const q = [...s].reverse().map((p, i, a) => { if (i) d += Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]); return [...p, d / 2.7]; }), o = s === sides[0] ? .07 : -.07; K.put('panel', SH([X1, XP].map(x => q.map(([v, y, u]) => [x, y, -v - o, x / 2.7, u])))); }
  yield; { yield; const all = [[AXIS - 22.3, FLOOR], ...[...sides[1]].reverse().slice(1), ...main, ...sides[0]], end = new THREE.ShapeGeometry(new THREE.Shape(all.map(p => new THREE.Vector2(...p)))); yield; K.put('glass', end, { x: X1 - .4, ry: PI / 2 }); yield; across('glass', [...main, [main.at(-1)[0], 18.4], [main[0][0], 18.4]], XV, .05, WHITE); }
  // the ribs outside the glass
  yield; const rib = lines => { const w = near ? .56 : .7; for (const [l, s] of lines) across('rib', band(l, s * -.12, s * .5), w / 2, w, WHITE); return K.done('rib'); }, paint = S.mat({ side: two, roughness: .6 }, GLOW.rib);
  yield; for (const [name, lines, count] of [['ribs', [[sides[0], 1], [sides[1], -1]], ribs], ['ribs high', [[main, 1]], high]]) S.many(rib(lines), paint, name, range(count, i => [at(i), 0, 0, 1, 1]), 1);
  // rails along the glass, gutters between the vaults, and the arches at both ends
  const lengthwise = (v, y, w, h, x0 = XA, c = WHITE) => bx('steel', x0, X1, v - w / 2, v + w / 2, y - h / 2, y + h / 2, c);
  yield; if (near) { yield; for (let i = 2; i < n; i += 3) lengthwise(...main[i], .12, .12, XV); yield; for (const s of sides) for (const i of [3, 6, m]) lengthwise(...s[i], .12, .12); }
  yield; for (const s of [-1, 1]) { yield; lengthwise(AXIS + s * 12.1, 18.3, 1.1, .5); lengthwise(AXIS + s * 22.35, FLOOR + .25, .7, .7); }
  yield; for (const x of [X1 + .5, XA + .3]) { yield; for (const [s, l] of [[1, sides[0]], [-1, sides[1]]]) across('steel', band(l, s * -.35, s * .6), x, .8, WHITE); }
  yield; { const a = r => arch(r, near ? 36 : 16, FLOOR); yield; for (const [r0, r1] of near ? [[8.1, 8.6], [10.15, 10.45], [12, 12.75]] : [[8.1, 12.75]]) across('steel', band(a(r0), 0, r1 - r0), X1 + .9, .8, WHITE);
    yield; for (const [r0, r1] of [[9.9, 10.4], [12, 14.4]].slice(near ? 0 : 1)) across('steel', band(vault(r0, near ? 30 : 12, 0), 0, r1 - r0 - (r1 > 14 ? 1.9 : 0)), XV + 2.4, .7, WHITE); yield; across('steel', band(vault(14.1, near ? 30 : 12, 0), 0, .5), XV + 2.4, .7, WHITE);
    // two bands of open metalwork: knotted arches outside, pointed leaves inside
    yield; if (near) for (const [r0, r1, bin, count] of [[10.45, 12, 'knots', 34], [8.6, 10.15, 'leaves', 26]]) { const lo = a(r0), hi = a(r1); let d = 0; const at = lo.map((p, i) => { if (i) d += Math.hypot(hi[i][0] - hi[i - 1][0], hi[i][1] - hi[i - 1][1]); return d; }), u = at.map(t => t / d * count); for (const x of [X1 + .75, X1 + .35]) K.put(bin, SH([lo.map(([v, y], i) => [x, y, -v, u[i], 0]), hi.map(([v, y], i) => [x, y, -v, u[i], 1])])); }
    yield; if (near) { yield; const lo = vault(12.5, 36, 0), hi = vault(14.1, 36, 0); yield; K.put('knots', SH([lo, hi].map((l, j) => l.map(([v, y], i) => [XV + 2.05, y, -v, i, j])))); } }
  // deck, columns and what can be seen below: the platform between the two tracks
  yield; bx('deck', X0, 20.3, AXIS - 22.5, AXIS + 22.5, FLOOR - .35, FLOOR, SHADE); yield; bx('hall', X0 + .5, X1, AXIS - 21.6, AXIS + 21.6, FLOOR + .02, FLOOR + .06, 0xc9c2b4);
  yield; const cols = []; yield; for (let x = X0 + 1.2; x < 18; x += 2 * STEP + .2) for (const v of [AXIS - 21.2, AXIS + 21.2]) cols.push([x, v]); yield; for (const [x, v] of cols) bx('deck', x - .45, x + .45, v - .45, v + .45, -4, FLOOR - .3, WHITE);
  yield; bx('gravel', -212, 18, AXIS - 22, AXIS + 21.8, -4, -1.42, 0x9d9588); yield; slab('paving', ISLAND, -3, -.4, 0xc6bfb1); yield; bx('back', 18.05, 18.2, AXIS - 22, AXIS + 22, -5, FLOOR - .35, 0x55524d);
  yield; for (const [v, x0] of [[AXIS - 22.1, -182], [AXIS + 21.9, -182]]) bx('stone', x0, 18, v - .2, v + .2, -4, .35, STONE);   // low wall along both streets
  yield; if (near) {
    yield; for (const v of [AXIS - 22.1, AXIS + 21.9]) { bx('dark', -182, 18, v - .03, v + .03, 1.35, 1.42, 0x4c5552); bx('dark', -182, 18, v - .03, v + .03, .8, .85, 0x4c5552); }
    yield; for (const v of [5, 12]) S.lamp(new THREE.BoxGeometry(108, .06, .18).translate((X0 + 18) / 2 - 1, FLOOR - .4, -v), 0xfff0d4, .5);
    // inside: rows of lights under the ridge, benches and gates, all assumed
    yield; for (const v of [AXIS - 15, AXIS + 15]) S.lamp(new THREE.BoxGeometry(len - 8, .1, .22).translate((XA + X1) / 2, 12.2, -v), 0xfff0d4, .5);
    yield; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) bx('hall', XA + 3 + i * 11, XA + 8 + i * 11, AXIS + s * 6 - .5, AXIS + s * 6 + .5, FLOOR + .06, FLOOR + .6, 0x8d7a62);
    yield; for (const s of [-1, 1]) for (let i = 0; i < ribs; i += 2) { const x = at(i); bx('hall', x - .2, x + .2, AXIS + s * 11.9 - .2, AXIS + s * 11.9 + .2, FLOOR, 18.2, WHITE); }
  }
  // the back: glass down to the pavement in the last bays, then a block of floors behind glass under a flat curved roof
  yield; const B0 = AXIS - 22.3, B1 = AXIS + 22.3, LEVELS = [5, 9.3, 13.6];
  yield; slab('roof', [[XA, AXIS - 12], [XV, AXIS - 12], [XV, AXIS + 12], [XA, AXIS + 12]], 18.1, 18.4, 0xd8d4ca);
  yield; for (const [v, s] of [[B0, -1], [B1, 1]]) { yield; 
    south('glass', box4(XA, 0, XP, FLOOR), v, .05, WHITE); for (let i = ribs - 3; i < ribs; i++) bx('steel', at(i) - .2, at(i) + .2, v - .2, v + .2, -3, FLOOR, WHITE);
    south('glass', box4(X0, 0, XA, 18), v, .05, WHITE); bx('wall', X0, XA, v - .3, v + .3, 17, 18.6, WHITE);
    for (const y of LEVELS) bx('floors', X0 + .2, XA, v - s * 5 - 4.6, v - s * 5 + 4.6, y - .5, y + .6, WHITE);
    for (let x = X0 + .4; x < XA + 1; x += (XA - X0 - .4) / 4) bx('floors', x - .35, x + .35, v - s * .9 - .35, v - s * .9 + .35, -4, 18, WHITE);
    if (near) for (let y = 2; y < 17; y += 2.2) bx('steel', X0, XA, v - .05, v + .05, y, y + .08, WHITE);
    if (near) for (const y of LEVELS) S.lamp(new THREE.BoxGeometry(XA - X0 - 3, .08, .2).translate((X0 + XA) / 2, y + 3, -(v - s * 3)), 0xfff3dc, .6);
  }
  yield; slab('floors', [[X0 + .2, B0 + 9.6], [XA, B0 + 9.6], [XA, B1 - 9.6], [X0 + .2, B1 - 9.6]], FLOOR, 18, 0xe4dfd4);
  yield; for (const y of [7.4, 11.4, 15]) for (let v = B0 + 10.4; v < B1 - 12; v += 4) bx('pane', X0 + .1, X0 + .3, v, v + 3.1, y, y + 2.3, 0x6f868a);
  yield; { yield; const l = range(near ? 13 : 7, i => { const a = PI * i / (near ? 12 : 6); return [AXIS - Math.cos(a) * 22.6, 18.5 + Math.sin(a) ** .55 * 3.6]; }); yield; K.put('tile', SH([X0 - .4, XA + .2].map(x => l.map(([v, y]) => [x, y, -v]))), { c: 0x8f948f }); yield; for (const x of [X0 - .1, XA]) across('wall', [...l, [AXIS + 22.6, 18.3], [AXIS - 22.6, 18.3]], x, .3, SHADE); }
  yield; if (near) for (const v of [B0, B1]) { const g = []; for (let x = XP; x < X1; x += STEP / 2) g.push(new THREE.BoxGeometry(.3, .2, .3).translate(x, FLOOR + .5, -v)); g.forEach(q => K.put('up', q)); S.lamp(K.done('up'), 0xfff6e6, .9); }   // small lights along the foot of the panels
  // canopies on the open part of the platform: three little barrel roofs side by side on two rows of posts
  yield; const shed = []; yield; for (let x = -112; x > -150; x -= 15) shed.push(x);
  yield; for (const x of shed) { yield; const v = 8.7 + (x + 112) * .04, L = 11; for (const [o, w, h] of [[-3.1, 2.4, .7], [0, 3.8, 1.1], [3.1, 2.4, .7]]) { const l = range(7, i => [v + o - w / 2 + w * i / 6, 3.7 + h * Math.sin(PI * i / 6)]); K.put('shed', SH([l.map(([q, y]) => [x + L / 2, y, -q]), l.map(([q, y]) => [x - L / 2, y, -q])]), { c: 0xd8d6cd }); } for (const o of [-1.9, 1.9]) { bx('deck', x - L / 2, x + L / 2, v + o - .15, v + o + .15, 3.4, 3.7, 0x9c9a92); for (const e of [-3.6, 3.6]) bx('deck', x + e - .16, x + e + .16, v + o - .16, v + o + .16, -.4, 3.4, 0x9c9a92); } }

  // --- on the roof and in front: the flag and the old street lamps
  yield; if (near) {
    yield; bx('dark', 47, 47.12, -5.06, -4.94, 16, 21.5, 0xd8d8d8); yield; flags(THREE, S, [[47.06, 21.5, 5, 2.85, 17, .085]]);
    yield; const heads = []; yield; for (const [x, v] of [[FRONT + 9.5, 21], [FRONT + 9.5, -12], [FRONT + 6.5, 33]]) { K.put('dark', K.lathe([[0, -1.5], [.42, -1.5], [.42, .8], [.3, 1.1], [.14, 1.4], [.1, 7.6], [0, 7.6]], 8), { x, z: -v, c: 0x1f3a2e }); const hook = range(9, i => { const a = PI * i / 8; return [x, 7.5 + Math.sin(a) * .9, -v - .55 + Math.cos(a) * .55]; }); for (let i = 1; i < 9; i++) { const a = hook[i - 1], b = hook[i], L = Math.hypot(b[1] - a[1], b[2] - a[2]), g = K.box(.09, L, .09); g.rotateX(Math.atan2(b[2] - a[2], b[1] - a[1])); K.put('dark', g, { x, y: a[1], z: a[2], c: 0x1f3a2e }); } heads.push([x, 6.7, -v - 1.1]); K.put('dark', new THREE.ConeGeometry(.36, .35, 6), { x, y: 7.35, z: -v - 1.1, c: 0x1f3a2e }); }
    yield; for (const [x, y, z] of heads) K.put('lantern', new THREE.CylinderGeometry(.27, .17, .6, 6), { x, y: y + .15, z }); yield; S.lamp(K.done('lantern'), 0xffe2b0, .7);
    yield; sconce.forEach(p => K.put('sc', new THREE.BoxGeometry(.26, .06, .26).translate(...p))); yield; S.lamp(K.done('sc'), 0xffd9a0, .8);
  }

  // --- surfaces
  yield; const ashlar = canvas(THREE, 512, 256, (g, w, h) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const k = 232 + hash(i, j) * 23 | 0; g.fillStyle = `rgb(${k},${k},${k - 3})`; g.fillRect((i + (j % 2) * .5) * w / 4 - w / 8, j * h / 4, w / 4, h / 4); g.strokeStyle = 'rgba(80,78,72,.55)'; g.lineWidth = 2; g.strokeRect((i + (j % 2) * .5) * w / 4 - w / 8, j * h / 4, w / 4, h / 4); } }, [6, 2.6]);
  // carved plaster: beads, a net of scales, upright leaves; 2.9 m high, starting at the ledge
  yield; const carved = canvas(THREE, 256, 512, (g, w, h) => {
    g.fillStyle = '#f2eee5'; g.fillRect(0, 0, w, h); const line = 'rgba(104,94,78,.75)', soft = 'rgba(120,110,92,.38)';
    const Y = m => h - m / 2.9 * h; g.strokeStyle = soft; g.lineWidth = 3; for (let j = 0; j < 7; j++) for (let i = -1; i < 9; i++) { const x = (i + (j % 2) * .5) * w / 8, y = Y(1.35 + j * .19); g.beginPath(); g.arc(x + w / 16, y, w / 17, PI, 0); g.stroke(); }
    g.strokeStyle = line; g.lineWidth = 5; for (let i = 0; i < 6; i++) { const x = (i + .5) * w / 6; g.beginPath(); g.moveTo(x - 17, Y(.32)); g.lineTo(x - 17, Y(.7)); g.quadraticCurveTo(x - 15, Y(1), x, Y(1.12)); g.quadraticCurveTo(x + 15, Y(1), x + 17, Y(.7)); g.lineTo(x + 17, Y(.32)); g.stroke(); g.beginPath(); g.moveTo(x, Y(.4)); g.lineTo(x, Y(.8)); g.stroke(); }
    g.fillStyle = line; for (const m of [.2, 1.24, 2.72]) for (let i = 0; i < 16; i++) g.fillRect(i * w / 16 + 3, Y(m), w / 32, 9);
  }, [2.4, 2.9]); yield; carved.offset.set(0, -12.3 / 2.9);
  const open = draw => { const t = canvas(THREE, 128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineJoin = 'round'; draw(g); }, [1, 1]); return S.mat({ map: t, vertexColors: false, color: WHITE, alphaTest: .4, side: two, roughness: .6 }, GLOW.rib); };
  yield; const lace = canvas(THREE, 256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 11; for (let j = 0; j < 7; j++) for (let i = -1; i < 3; i++) { const x = (i + (j % 2) * .5) * 128, y = j * 64; for (let k = 0; k < 3; k++) { const r = 58 - k * 21, t = y - 92 + k * 27; g.beginPath(); g.moveTo(x - r, y + 6); g.lineTo(x - r, t + r * .7); g.lineTo(x, t); g.lineTo(x + r, t + r * .7); g.lineTo(x + r, y + 6); if (!k) { g.globalCompositeOperation = 'destination-out'; g.fill(); g.globalCompositeOperation = 'source-over'; } g.stroke(); } } }, [1, 1]);   // nested pointed arches, as on the panels
  const path = (g, w, p) => { g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  yield; const skins = {
    wall: [S.mat({ side: two }, GLOW.wall), 1], stone: [S.mat({ map: ashlar }, GLOW.wall)], frieze: [S.mat({ map: carved }, 'vec3(1.,.8,.52)*(.12+.3*exp(-(y-12.)/1.6))'), 1], tile: [S.mat({ side: two }, GLOW.wall)], roof: [S.mat({ side: two })], dark: [S.mat({ roughness: .5, side: two }, 'vec3(.5,.4,.3)')], gold: [S.mat({ metalness: .5, roughness: .4 }, 'vec3(1.,.7,.3)*.8')],
    pane: [S.mat({ roughness: .15, metalness: .3 }, 'vec3(2.6,1.9,1.1)')], sign: [S.mat({ map: sign, side: two }, GLOW.sign)], steel: [S.mat({ side: two, roughness: .6 }, GLOW.rib), 1], deck: [S.mat({}, GLOW.under), 1], hall: [S.mat({ side: two }, 'vec3(1.,.8,.52)*.9')], paving: [S.mat({ map: ashlar }, GLOW.floor)], back: [S.mat({}, GLOW.floor)], gravel: [S.mat({}, 'vec3(1.,.86,.62)*.14')], shed: [S.mat({ side: two }, GLOW.under), 1],
    floors: [S.mat({ side: two }, 'vec3(1.,.9,.7)*.75'), 1], panel: [near && S.mat({ map: lace, vertexColors: false, color: WHITE, transparent: true, opacity: .9, side: two, depthWrite: false, roughness: .6 }, 'vec3(1.,.97,.88)*.85')],
    knots: [near && open(g => { path(g, 17, [[0, 118], [26, 118], [26, 58], [44, 34], [44, 10]]); path(g, 17, [[128, 118], [102, 118], [102, 58], [84, 34], [84, 10]]); path(g, 15, [[64, 128], [64, 74]]); path(g, 15, [[44, 12], [84, 12]]); })],
    leaves: [near && open(g => { path(g, 16, [[2, 128], [20, 74], [64, 8], [108, 74], [126, 128]]); path(g, 12, [[40, 128], [46, 92], [64, 62], [82, 92], [88, 128]]); })],
  };
  yield; for (const k of Object.keys(K.bins)) if (skins[k]?.[0]) { const m = S.add(K.done(k), skins[k][0], k, skins[k][1]); if (k === 'panel') m.renderOrder = 3; }
  yield; const glass = S.mat({ vertexColors: false, color: 0xa9d4d0, transparent: true, opacity: .42, roughness: .1, metalness: .1, side: two, depthWrite: false }, GLOW.glass); yield; S.add(K.done('glass'), glass, 'glass').renderOrder = 2;
  yield; S.update({}); return { group: S.g, update: S.update };
}
