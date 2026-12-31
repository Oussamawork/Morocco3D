// Rabat Ville station as it stands since its rebuilding: the white hall with its curved canopy, and the glass vaults over the tracks behind it.
// Frame: x runs along the tracks towards Avenue Mohammed V, y up, z = -v (v points to Rue Zahla). Zero is the pavement at the entrance.
// The outline is from OpenStreetMap. Heights and rib spacing are measured in two photographs of January and February 2026 (Commons, CC0), so they are good to about a metre.
// Not visible in them and therefore assumed: the side towards Rue Zahla (mirrored), the far end of the vaults, everything inside, and the canopies on the open platform.
import { kit, stage, canvas } from './hassan.js';
import { sheet } from './shapes.js';

const PI = Math.PI, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const FRONT = 58.7, MID = 4.2, AXIS = 6.2, R = 12.3, SPRING = 15.2, FLOOR = 6.5, X0 = -97, X1 = 38.4, STEP = 5.4;
const WHITE = 0xf4f1ea, SHADE = 0xe4dfd4, STONE = 0xb4b0a6, GREEN = 0x7d8570, DARK = 0x23211f;
const GLOW = { wall: 'vec3(1.,.8,.52)*(.7*exp(-abs(y-5.2)/2.2)+.16)', rib: 'vec3(1.,.8,.5)*.1', glass: 'vec3(3.4,1.35,.42)*(.2+.75*exp(-max(y-7.,0.)/7.))', under: 'vec3(1.,.84,.58)*.42', floor: 'vec3(1.,.86,.62)*.34', sign: 'vec3(1.,.94,.8)*.8' };
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

// Lines across the hall as [v, y], from the axis outwards. side: 1 towards Rue Zahla, -1 towards the tram.
const vault = (r, n, from = Math.asin(3.2 / R)) => range(n + 1, i => { const a = from + (PI - 2 * from) * i / n; return [AXIS - Math.cos(a) * r, SPRING + Math.sin(a) * r]; });
const arch = (r, n, foot) => [[AXIS - r, foot], ...vault(r, n, 0), [AXIS + r, foot]];
const aisle = (side, n) => [[AXIS + side * 11.9, 18.4], ...range(n + 1, i => { const a = PI / 2 * (1 - i / n); return [AXIS + side * (14.4 + Math.cos(a) * 7.9), 10.5 + Math.sin(a) * 7.9]; }), [AXIS + side * 22.3, FLOOR]];
// a strip of even width beside such a line
const band = (l, a, b) => { const off = d => l.map((p, i) => { const q = l[Math.max(0, i - 1)], r = l[Math.min(l.length - 1, i + 1)], u = r[0] - q[0], v = r[1] - q[1], L = Math.hypot(u, v) || 1; return [p[0] - v / L * d, p[1] + u / L * d]; }); return [...off(a), ...off(b).reverse()]; };

// platform between the tracks, from OpenStreetMap: x, v
const ISLAND = [[-209.3, 5], [-134.6, 12.6], [-112.2, 13.7], [-60, 13.9], [-12.4, 12.8], [8, 13], [8, 3.4], [-85.5, 3.4], [-123.6, 4], [-167.3, 1.9], [-208.6, -1.1]];

export function buildStation(THREE, { near = true, site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), two = THREE.DoubleSide, SH = r => sheet(THREE, r, false);
  const bx = (bin, x0, x1, v0, v1, y0, y1, c) => K.put(bin, K.box(x1 - x0, y1 - y0, v1 - v0), { x: (x0 + x1) / 2, y: y0, z: -(v0 + v1) / 2, c });
  const across = (bin, outline, x, d, c, holes = []) => K.put(bin, K.plate(outline, holes, d, 2), { x, ry: PI / 2, c });   // an outline in [v, y], standing across the tracks
  const south = (bin, outline, v, d, c, holes = []) => K.put(bin, K.plate(outline, holes, d), { z: -v, c });                 // an outline in [x, y], facing the tram
  const box4 = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const slab = (bin, plan, y0, y1, c) => { const g = K.plate(plan.map(([x, v]) => [x, v]), [], y1 - y0, 6); g.rotateX(-PI / 2); K.put(bin, g, { y: y1, c }); };   // a plan in [x, v]

  // --- the old hall
  const door = box4(MID - 6.7, .9, MID + 6.7, 7.8), HN = 17, HS = -8.8, TOP = 15.2;
  across('wall', [[HS, -3], [HN, -3], [HN, 12.3], [HS, 12.3]], FRONT, 1.2, WHITE, [door]); bx('wall', X1 + .6, FRONT - 1.2, HS, HN, -3, 12.3, WHITE);
  bx('frieze', X1 + .6, FRONT + .02, HS - .02, HN + .02, 12.3, TOP, 0xffffff);
  for (const [y, o, h] of [[12.15, .22, .26], [14.95, .3, .3], [15.25, .75, .22]]) bx('wall', X1 + .6 - o, FRONT + o, HS - o, HN + o, y, y + h, y > 15 ? WHITE : SHADE);
  { const o = .85, i = -1.3, y = 15.47, a = [[X1 + .6 - o, HS - o], [FRONT + o, HS - o], [FRONT + o, HN + o], [X1 + .6 - o, HN + o]], b = [[X1 + .6 - i, HS - i], [FRONT + i, HS - i], [FRONT + i, HN + i], [X1 + .6 - i, HN + i]]; const ring = (p, h) => [...p, p[0]].map(([x, v]) => [x, h, -v]); K.put('tile', SH([ring(a, y), ring(b, y + .95)]), { c: GREEN }); slab('roof', b, y + .7, y + .9, 0xbab4a7); }
  // doors: black iron and glass with five gilded stars
  across('dark', door, FRONT - .9, .2, DARK); for (let i = 1; i < 6; i++) across('dark', box4(MID - 6.7 + i * 2.23 - .08, .9, MID - 6.7 + i * 2.23 + .08, 7.8), FRONT - .8, .12, 0x3a3631); across('dark', box4(MID - 6.7, 3.9, MID + 6.7, 4.1), FRONT - .8, .12, 0x3a3631);
  if (near) for (let i = 0; i < 5; i++) { const cx = MID + (i - 2) * 2.68, star = range(10, k => { const a = k * PI / 5 + PI / 2, r = k % 2 ? .3 : .72; return [cx + Math.cos(a) * r, 6 + Math.sin(a) * r]; }), ring = r => range(18, k => [cx + Math.cos(k * PI / 9) * r, 6 + Math.sin(k * PI / 9) * r]); across('gold', ring(.95), FRONT - .7, .06, 0xb08d3c, [ring(.85)]); across('gold', star, FRONT - .7, .06, 0xb08d3c); }
  for (let i = 0; i < 6; i++) bx('stone', FRONT - 1, FRONT + 2.6 - i * .36, MID - 9.4 + i * .3, MID + 9.4 - i * .3, i * .15 - (i ? 0 : 1.5), i * .15 + .15, 0xc7c2b6);

  // --- low wings on both sides; grey stone at the foot, a ledge at 6.3 m, a parapet with the name
  const wing = (plan, top) => { slab('wall', plan, -3, top, WHITE); slab('roof', plan, top - .02, top + .02, 0xc4beb1); };
  const NORTH = [[20.3, HN], [FRONT, HN], [FRONT, 29], [20.3, 29]], BILL = [[25.3, 29], [FRONT, 29], [FRONT, 38.2], [25.3, 38.2]], SOUTH = [[18, -17.2], [52.1, -17.2], [FRONT, -11.2], [FRONT, HS], [18, HS]];
  wing(NORTH, 8.4); wing(BILL, 7.2); wing(SOUTH, 8.7);
  const along = (a, b, v) => { const dx = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(dx, dv), ry = Math.atan2(dv, dx), n = [dv / L, -dx / L]; return { L, put: (bin, g, s, y, out, c) => K.put(bin, g, { x: a[0] + dx * s / L + n[0] * out, y, z: -(a[1] + dv * s / L + n[1] * out), ry, c }) }; };
  const sconce = [];
  for (const [a, b, door0] of [[[18, -17.2], [52.1, -17.2], 1], [[52.1, -17.2], [FRONT, -11.2]], [[FRONT, -11.2], [FRONT, HS]], [[FRONT, HS], [FRONT, MID - 6.7]], [[FRONT, MID + 6.7], [FRONT, HN]], [[FRONT, HN], [FRONT, 38.2]], [[FRONT, 38.2], [25.3, 38.2]]]) {
    const w = along(a, b); w.put('stone', K.box(w.L + .1, 6.9, .16), w.L / 2, -3, .08, STONE); if (!(a[0] === FRONT && b[0] === FRONT && (b[1] < 0 || b[1] === HN))) w.put('wall', K.box(w.L + .9, .22, .9), w.L / 2, 6.15, .4, SHADE);
    if (near) for (let s = 2.2; s < w.L - .5; s += 4.4) { w.put('dark', new THREE.ConeGeometry(.2, .5, 4).rotateX(PI), s, 4.3, .3, DARK); const k = .3, L = w.L; sconce.push([a[0] + (b[0] - a[0]) * s / L + (b[1] - a[1]) / L * k, 4.62, -(a[1] + (b[1] - a[1]) * s / L - (b[0] - a[0]) / L * k)]); }
    if (door0) for (const s of [15.5, 23.5]) { w.put('dark', K.box(4.2, 3.6, .2), s, 0, .12, DARK); w.put('dark', K.box(4.2, 1.1, .2), s, 4.6, .12, 0x59646a); }
  }
  // the side towards Rue Zahla: tall glass between posts, under the same ledge
  for (let i = 0; i < 6; i++) bx('pane', 28 + i * 5, 32 + i * 5, 38.2, 38.42, .4, 5.9, 0x5d7378);

  // --- the curved canopy in front of the doors
  const edge = (k, n = near ? 28 : 14, d = 12.4, w = 13.2) => range(n + 1, i => { const a = -PI / 2 + PI * i / n; return [FRONT + Math.max(0, Math.cos(a)) ** .62 * (d + k), MID + Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .8 * (w + k)]; });
  slab('wall', edge(0), 8.05, 8.4, WHITE); const rim = edge(.12), inn = edge(-1.1); K.put('tile', SH([rim.map(([x, v]) => [x, 8.32, -v]), inn.map(([x, v]) => [x, 8.78, -v])]), { c: GREEN }); slab('roof', inn, 8.6, 8.74, 0xc4beb1);
  for (const s of [-1, 1]) for (const d of [0, 1.7]) { K.put('wall', K.lathe([[0, 0], [.5, 0], [.5, 7.2], [.72, 7.7], [.72, 8.06], [0, 8.06]], near ? 14 : 7), { x: FRONT + 8.6 - d * .35, z: -(MID + s * (5.2 + d)), c: WHITE }); K.put('stone', K.lathe([[0, -2], [.56, -2], [.56, 3], [0, 3]], near ? 14 : 7), { x: FRONT + 8.6 - d * .35, z: -(MID + s * (5.2 + d)), c: STONE }); }
  if (near) { K.put('dark', K.lathe([[0, 0], [.1, .25], [.55, .7], [.62, 1.3], [.4, 1.7], [.1, 1.9], [.04, 2.6], [0, 2.6]], 8), { x: FRONT + 4.6, y: 5.5, z: -MID, c: 0x2d2620 }); S.lamp(new THREE.SphereGeometry(.3, 8, 6).translate(FRONT + 4.6, 6.4, -MID), 0xffc877, .9); }

  // --- the name, in two scripts
  const sign = canvas(THREE, 1024, 112, (g, w, h) => { g.fillStyle = '#f3f0e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#26262a'; g.textBaseline = 'middle'; g.font = '800 66px Arial, "Liberation Sans", sans-serif'; g.textAlign = 'left'; g.fillText('GARE RABAT VILLE', 22, h / 2 + 4, 560); g.font = '700 68px "Noto Sans Arabic", "Geeza Pro", Tahoma, Arial, sans-serif'; g.textAlign = 'right'; g.direction = 'rtl'; g.fillText('محطة الرباط المدينة', w - 22, h / 2 + 2, 400); });
  const name = p => K.put('sign', SH([p.map(([x, v], i) => [x, 0, -v, i / (p.length - 1), 0]), p.map(([x, v], i) => [x, 1.65, -v, i / (p.length - 1), 1])]), { y: p.y });
  const plaque = (a, b, y) => { const n = [b[1] - a[1], a[0] - b[0]], L = Math.hypot(...n), o = .42, q = [a, b].map(p => [p[0] + n[0] / L * o, p[1] + n[1] / L * o]); q.y = y; name(q); const w = along(a, b); w.put('wall', K.box(w.L, 1.75, .4), w.L / 2, y - .05, .2, WHITE); if (near) for (let s = 1; s < w.L; s += 2.6) w.put('dark', K.box(.09, .09, .9), s, y + 1.95, .6, DARK); };
  plaque([FRONT, HN - 3.5], [FRONT, 29], 8.35); plaque([32, -17.2], [45.6, -17.2], 7); { const c = edge(-2.4, 40).filter(([, v]) => Math.abs(v - MID) < 8.4); c.y = 8.75; name(c); K.put('wall', SH([c.map(([x, v]) => [x - .06, 8.7, -v]), c.map(([x, v]) => [x - .06, 10.45, -v])]), { c: WHITE }); }

  // --- glass vaults: a high one in the middle and a lower one on each side, on a deck that stands on columns
  const n = near ? 22 : 10, m = near ? 9 : 4, main = vault(R, n), sides = [aisle(1, m), aisle(-1, m)], len = X1 - X0, ribs = Math.round(len / STEP);
  const skin = (l, bin, d = 0) => K.put(bin, SH([l.map(([v, y]) => [X1, y - d, -v]), l.map(([v, y]) => [X0, y - d, -v])]));
  skin(main, 'glass'); for (const s of sides) skin(s, 'glass');
  { const all = [[AXIS - 22.3, FLOOR], ...[...sides[1]].reverse().slice(1), ...main, ...sides[0]], end = new THREE.ShapeGeometry(new THREE.Shape(all.map(p => new THREE.Vector2(...p)))); for (const x of [X0, X1 - .4]) K.put('glass', end.clone(), { x, ry: PI / 2 }); }
  // the ribs outside the glass
  const rib = new THREE.BufferGeometry(); { const w = near ? .56 : .7; for (const [l, s] of [[main, 1], [sides[0], 1], [sides[1], -1]]) across('rib', band(l, s * -.12, s * .5), w / 2, w, WHITE); const g = K.done('rib'); rib.copy(g); }
  S.many(rib, S.mat({ side: two, roughness: .6 }, GLOW.rib), 'ribs', range(ribs, i => [X0 + (i + .3) * len / ribs, 0, 0, 1, 1]), 1);
  // rails along the glass, gutters between the vaults, and the arches at both ends
  const lengthwise = (v, y, w, h, c = WHITE) => bx('steel', X0, X1, v - w / 2, v + w / 2, y - h / 2, y + h / 2, c);
  if (near) { for (let i = 2; i < n; i += 3) lengthwise(...main[i], .12, .12); for (const s of sides) for (const i of [3, 6, m]) lengthwise(...s[i], .12, .12); }
  for (const s of [-1, 1]) { lengthwise(AXIS + s * 12.1, 18.3, 1.1, .5); lengthwise(AXIS + s * 22.35, FLOOR + .25, .7, .7); }
  for (const x of [X1 + .5, X0 + .3]) { for (const [s, l] of [[1, sides[0]], [-1, sides[1]]]) across('steel', band(l, s * -.35, s * .6), x, .8, WHITE); }
  { const a = r => arch(r, near ? 36 : 16, FLOOR); for (const [r0, r1] of near ? [[8.1, 8.6], [10.15, 10.45], [12, 12.75]] : [[8.1, 12.75]]) across('steel', band(a(r0), 0, r1 - r0), X1 + .9, .8, WHITE);
    across('steel', band(a(11.7), 0, .9), X0 + .3, .8, WHITE);
    // two bands of open metalwork: knotted arches outside, pointed leaves inside
    if (near) for (const [r0, r1, bin, count] of [[10.45, 12, 'knots', 34], [8.6, 10.15, 'leaves', 26]]) { const lo = a(r0), hi = a(r1); let d = 0; const at = lo.map((p, i) => { if (i) d += Math.hypot(hi[i][0] - hi[i - 1][0], hi[i][1] - hi[i - 1][1]); return d; }), u = at.map(t => t / d * count); for (const x of [X1 + .75, X1 + .35]) K.put(bin, SH([lo.map(([v, y], i) => [x, y, -v, u[i], 0]), hi.map(([v, y], i) => [x, y, -v, u[i], 1])])); } }
  // deck, columns and what can be seen below: the platform between the two tracks
  bx('deck', X0, 20.3, AXIS - 22.5, AXIS + 22.5, FLOOR - .35, FLOOR, SHADE); bx('hall', X0 + .5, X1, AXIS - 21.6, AXIS + 21.6, FLOOR + .02, FLOOR + .06, 0xc9c2b4);
  const cols = []; for (let x = X0 + 1.2; x < 18; x += 2 * STEP + .2) for (const v of [AXIS - 21.2, AXIS + 21.2]) cols.push([x, v]); for (const [x, v] of cols) bx('deck', x - .45, x + .45, v - .45, v + .45, -4, FLOOR - .3, WHITE);
  bx('gravel', -212, 18, AXIS - 22, AXIS + 21.8, -4, -1.42, 0x9d9588); slab('paving', ISLAND, -3, -.4, 0xc6bfb1); bx('back', 18.05, 18.2, AXIS - 22, AXIS + 22, -5, FLOOR - .35, 0x55524d);
  for (const [v, x0] of [[AXIS - 22.1, -182], [AXIS + 21.9, -182]]) bx('stone', x0, 18, v - .2, v + .2, -4, .35, STONE);   // low wall along both streets
  if (near) {
    for (const v of [AXIS - 22.1, AXIS + 21.9]) { bx('dark', -182, 18, v - .03, v + .03, 1.35, 1.42, 0x4c5552); bx('dark', -182, 18, v - .03, v + .03, .8, .85, 0x4c5552); }
    for (const v of [5, 12]) S.lamp(new THREE.BoxGeometry(len - 6, .06, .18).translate((X0 + 18) / 2 - 1, FLOOR - .4, -v), 0xfff0d4, .5);
    // inside: rows of lights under the ridge, benches and gates, all assumed
    for (const v of [AXIS - 15, AXIS + 15]) S.lamp(new THREE.BoxGeometry(len - 8, .1, .22).translate((X0 + X1) / 2, 12.2, -v), 0xfff0d4, .5);
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) bx('hall', X0 + 12 + i * 12, X0 + 17 + i * 12, AXIS + s * 6 - .5, AXIS + s * 6 + .5, FLOOR + .06, FLOOR + .6, 0x8d7a62);
    for (const s of [-1, 1]) for (let i = 0; i < ribs; i += 2) { const x = X0 + (i + .3) * len / ribs; bx('hall', x - .2, x + .2, AXIS + s * 11.9 - .2, AXIS + s * 11.9 + .2, FLOOR, 18.2, WHITE); }
  }
  // canopies on the open part of the platform: three little barrel roofs side by side on two rows of posts
  const shed = []; for (let x = -112; x > -172; x -= 15) shed.push(x);
  for (const x of shed) { const v = 7.4 - (x < -140 ? (-140 - x) * .06 : 0), L = 11; for (const [o, w, h] of [[-3.6, 2.6, .75], [0, 4.2, 1.2], [3.6, 2.6, .75]]) { const l = range(7, i => [v + o - w / 2 + w * i / 6, 3.7 + h * Math.sin(PI * i / 6)]); K.put('shed', SH([l.map(([q, y]) => [x + L / 2, y, -q]), l.map(([q, y]) => [x - L / 2, y, -q])]), { c: 0xd8d6cd }); } for (const o of [-2.1, 2.1]) { bx('deck', x - L / 2, x + L / 2, v + o - .15, v + o + .15, 3.4, 3.7, 0x9c9a92); for (const e of [-3.6, 3.6]) bx('deck', x + e - .16, x + e + .16, v + o - .16, v + o + .16, -.4, 3.4, 0x9c9a92); } }

  // --- on the roof and in front: the flag and the old street lamps
  if (near) {
    bx('dark', 47, 47.12, -5.06, -4.94, 16, 21.5, 0xd8d8d8); const flag = [0, 1].map(j => range(7, i => [47.1 + i * .06, 21.4 - j * 1.9 + Math.sin(i * 1.1) * .07, 5 - i * .46])); K.put('flag', SH(flag), { c: 0xc1272d });
    const heads = []; for (const [x, v] of [[FRONT + 9.5, 21], [FRONT + 9.5, -12], [FRONT + 6.5, 33]]) { K.put('dark', K.lathe([[0, -1.5], [.42, -1.5], [.42, .8], [.3, 1.1], [.14, 1.4], [.1, 7.6], [0, 7.6]], 8), { x, z: -v, c: 0x1f3a2e }); const hook = range(9, i => { const a = PI * i / 8; return [x, 7.5 + Math.sin(a) * .9, -v - .55 + Math.cos(a) * .55]; }); for (let i = 1; i < 9; i++) { const a = hook[i - 1], b = hook[i], L = Math.hypot(b[1] - a[1], b[2] - a[2]), g = K.box(.09, L, .09); g.rotateX(Math.atan2(b[2] - a[2], b[1] - a[1])); K.put('dark', g, { x, y: a[1], z: a[2], c: 0x1f3a2e }); } heads.push([x, 6.7, -v - 1.1]); K.put('dark', new THREE.ConeGeometry(.36, .35, 6), { x, y: 7.35, z: -v - 1.1, c: 0x1f3a2e }); }
    for (const [x, y, z] of heads) K.put('lantern', new THREE.CylinderGeometry(.27, .17, .6, 6), { x, y: y + .15, z }); S.lamp(K.done('lantern'), 0xffe2b0, .7);
    sconce.forEach(p => K.put('sc', new THREE.BoxGeometry(.26, .06, .26).translate(...p))); S.lamp(K.done('sc'), 0xffd9a0, .8);
  }

  // --- surfaces
  const ashlar = canvas(THREE, 512, 256, (g, w, h) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const k = 232 + hash(i, j) * 23 | 0; g.fillStyle = `rgb(${k},${k},${k - 3})`; g.fillRect((i + (j % 2) * .5) * w / 4 - w / 8, j * h / 4, w / 4, h / 4); g.strokeStyle = 'rgba(80,78,72,.55)'; g.lineWidth = 2; g.strokeRect((i + (j % 2) * .5) * w / 4 - w / 8, j * h / 4, w / 4, h / 4); } }, [6, 2.6]);
  // carved plaster: beads, a net of scales, upright leaves; 2.9 m high, starting at the ledge
  const carved = canvas(THREE, 256, 512, (g, w, h) => {
    g.fillStyle = '#f2eee5'; g.fillRect(0, 0, w, h); const line = 'rgba(104,94,78,.75)', soft = 'rgba(120,110,92,.38)';
    const Y = m => h - m / 2.9 * h; g.strokeStyle = soft; g.lineWidth = 3; for (let j = 0; j < 7; j++) for (let i = -1; i < 9; i++) { const x = (i + (j % 2) * .5) * w / 8, y = Y(1.35 + j * .19); g.beginPath(); g.arc(x + w / 16, y, w / 17, PI, 0); g.stroke(); }
    g.strokeStyle = line; g.lineWidth = 5; for (let i = 0; i < 6; i++) { const x = (i + .5) * w / 6; g.beginPath(); g.moveTo(x - 17, Y(.32)); g.lineTo(x - 17, Y(.7)); g.quadraticCurveTo(x - 15, Y(1), x, Y(1.12)); g.quadraticCurveTo(x + 15, Y(1), x + 17, Y(.7)); g.lineTo(x + 17, Y(.32)); g.stroke(); g.beginPath(); g.moveTo(x, Y(.4)); g.lineTo(x, Y(.8)); g.stroke(); }
    g.fillStyle = line; for (const m of [.2, 1.24, 2.72]) for (let i = 0; i < 16; i++) g.fillRect(i * w / 16 + 3, Y(m), w / 32, 9);
  }, [2.4, 2.9]); carved.offset.set(0, -12.3 / 2.9);
  const open = draw => { const t = canvas(THREE, 128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineJoin = 'round'; draw(g); }, [1, 1]); return S.mat({ map: t, vertexColors: false, color: WHITE, alphaTest: .4, side: two, roughness: .6 }, GLOW.rib); };
  const path = (g, w, p) => { g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  const skins = {
    wall: [S.mat({ side: two }, GLOW.wall), 1], stone: [S.mat({ map: ashlar }, GLOW.wall)], frieze: [S.mat({ map: carved }, 'vec3(1.,.8,.52)*(.12+.3*exp(-(y-12.)/1.6))'), 1], tile: [S.mat({ side: two }, GLOW.wall)], roof: [S.mat({ side: two })], dark: [S.mat({ roughness: .5, side: two }, 'vec3(.5,.4,.3)')], gold: [S.mat({ metalness: .5, roughness: .4 }, 'vec3(1.,.7,.3)*.8')],
    pane: [S.mat({ roughness: .15, metalness: .3 }, 'vec3(2.6,1.9,1.1)')], sign: [S.mat({ map: sign, side: two }, GLOW.sign)], steel: [S.mat({ side: two, roughness: .6 }, GLOW.rib), 1], deck: [S.mat({}, GLOW.under), 1], hall: [S.mat({ side: two }, 'vec3(1.,.8,.52)*.9')], paving: [S.mat({ map: ashlar }, GLOW.floor)], back: [S.mat({}, GLOW.floor)], gravel: [S.mat({}, 'vec3(1.,.86,.62)*.14')], shed: [S.mat({ side: two }, GLOW.under), 1], flag: [S.mat({ side: two }, 'vec3(.5)')],
    knots: [near && open(g => { path(g, 17, [[0, 118], [26, 118], [26, 58], [44, 34], [44, 10]]); path(g, 17, [[128, 118], [102, 118], [102, 58], [84, 34], [84, 10]]); path(g, 15, [[64, 128], [64, 74]]); path(g, 15, [[44, 12], [84, 12]]); })],
    leaves: [near && open(g => { path(g, 16, [[2, 128], [20, 74], [64, 8], [108, 74], [126, 128]]); path(g, 12, [[40, 128], [46, 92], [64, 62], [82, 92], [88, 128]]); })],
  };
  for (const k of Object.keys(K.bins)) if (skins[k]?.[0]) S.add(K.done(k), skins[k][0], k, skins[k][1]);
  const glass = S.mat({ vertexColors: false, color: 0xa9d4d0, transparent: true, opacity: .42, roughness: .1, metalness: .1, side: two, depthWrite: false }, GLOW.glass); S.add(K.done('glass'), glass, 'glass').renderOrder = 2;
  S.update({}); return { group: S.g, update: S.update };
}
