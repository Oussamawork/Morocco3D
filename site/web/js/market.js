// The central market of Rabat (Marché central, built 1922 to 1925) and the long shop block across the lane from it.
// Seen in photographs (Wikimedia Commons, looked at, not copied): the arcades on square stone pillars, white parapet with its line of green tiles, the two kinds of shop, the stone portal with the green sign, the glass ridge inside, the lane with its lanterns.
// From the satellite view: the flat roof, the glass ridge running in a ring, the open court and the two light wells. Outline: OpenStreetMap (ODbL).
// Assumed: heights (to about half a metre), which sides have a portal, the plan inside. Goods and shop signs are invented.
import { kit, stage, canvas } from './hassan.js';
import { sheet } from './shapes.js';
import { MARKET, slab } from './medina-far.js';
const PI = Math.PI, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const STONE = 0xd8bf96, WHITE = 0xf5f1e8, CREAM = 0xe9dcc2, EAVE = 4.15, TOP = 5.35, DEEP = 3.2, { w: W, d: D, door: X, block: [BA, BB, BC, BD] } = MARKET;
const COURT = [-27, -21.6, -13.5, 13.5], RING = [-13.6, 25.6, -6, 6], WELLS = [[-15, -17], [27, -17]], r4 = (x0, x1, v0, v1) => [[x0, v0], [x1, v0], [x1, v1], [x0, v1]];

export function* buildMarket(THREE, { near = true, site = null, lite = false } = {}) {
  yield; const K = kit(THREE), S = stage(THREE, site), two = THREE.DoubleSide, goods = [], lamps = [];
  const bx = (bin, x0, x1, v0, v1, y0, y1, c) => K.put(bin, K.box(x1 - x0, y1 - y0, v1 - v0), { x: (x0 + x1) / 2, y: y0, z: -(v0 + v1) / 2, c });
  // the side from a to b, seen with the outside in front: x to the right, z towards the viewer
  const side = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(b[1] - a[1], b[0] - a[0]), C = Math.cos(ry), N = Math.sin(ry), at = { x: a[0], z: -a[1], ry }; return { L, ry,
    box: (bin, x0, x1, y0, y1, z0, z1, c) => K.put(bin, K.box(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, y0, (z0 + z1) / 2), { ...at, c }),
    face: (bin, x0, x1, y0, y1, z, s = 0, c) => K.put(bin, sheet(THREE, [y0, y1].map(y => [x0, x1].map(x => [x, y, z, x - x0 + s, y])), false), { ...at, c }), put: (bin, g, c) => K.put(bin, g, { ...at, c }), to: (x, z) => [a[0] + C * x + N * z, -a[1] - N * x + C * z] }; };

  // --- a gallery of square pillars in front of shops. gap: middle of a portal; kind: which shops
  function arcade(a, b, kind, { gap = null, ends = [0, 0] } = {}) {
    const s = side(a, b), { L } = s, n = Math.round(L / 4.4), free = x => gap === null || Math.abs(x - gap) > 3.5;
    for (let i = 0; i <= n; i++) { const x = .36 + (L - .72) * i / n; if (!free(x)) continue; s.box('stone', x - .29, x + .29, -.8, 3.2, -.65, -.07, STONE); s.box('stone', x - .36, x + .36, -.8, .55, -.72, 0, 0xcdb188); s.box('stone', x - .37, x + .37, 3.2, 3.36, -.73, .01, 0xe2cba4); s.box('stone', x - .42, x + .42, 3.36, 3.58, -.78, .06, 0xe2cba4); }
    s.box('white', 0, L, 3.58, EAVE, -.62, -.1, WHITE); s.box('white', 0, L, EAVE, TOP, -.5, -.16, WHITE); s.box('white', 0, L, TOP, TOP + .09, -.56, -.08, 0xe6e0d2);
    K.put('tiles', sheet(THREE, [[EAVE + .42, -.16, 0], [EAVE + .04, .3, .6]].map(([y, z, v]) => [0, L].map(x => [x, y, z, x, v])), true), { x: a[0], z: -a[1], ry: s.ry }); s.box('white', 0, L, EAVE - .03, EAVE + .05, -.14, .24, 0xe6e0d2);
    const x0 = ends[0], x1 = L - ends[1], wall = (p, q) => { if (q - p > .5) s.face('shop' + kind, p, q, 0, 3.9, -DEEP, hash(p, L) > .5 ? 8.8 : 0); }; if (gap === null) wall(x0, x1); else { wall(x0, gap - 2.5); wall(gap + 2.5, x1); }
    K.put('ceiling', sheet(THREE, [[3.72, -DEEP], [3.72, -.1]].map(([y, z]) => [0, L].map(x => [x, y, z, x, z])), false), { x: a[0], z: -a[1], ry: s.ry, c: 0xefe8da });
    // crates and stands in front of the shops, lanterns on the pillars
    for (let x = x0 + 1.2; x < x1 - 1; x += lite ? 3 : 1.5) if (free(x) && hash(x, L) > .42) { const z = -DEEP + .55 + hash(x, 3) * .25, k = hash(x, 7) > .5 ? 2 : 1; for (let j = 0; j < k; j++) goods.push([...s.to(x + j * .62, z), .12 + hash(x, j) * .5, s.ry, x * 3 + j]); }
    for (let i = 1; i < n; i += 3) { const x = .36 + (L - .72) * i / n; if (free(x)) lamps.push([...s.to(x, .55), 3.3, s]); }
    return s;
  }
  // --- portal: rough stone piers, white panel with lamps, tiled roof, green sign
  function portal(s, x) {
    for (const k of [-1, 1]) { s.box('rough', x + k * 2.75 - .75, x + k * 2.75 + .75, -.8, 6, -DEEP, .45, 0xdcc498); s.box('rough', x + k * 2.75 - .86, x + k * 2.75 + .86, -.8, .8, -DEEP, .58, 0xc9ad7f); s.box('plain', x + k * 1.97 - .05, x + k * 1.97 + .05, 0, 1.5, -DEEP + .1, .3, 0x7d5a44); }
    s.box('rough', x - 2.01, x + 2.01, 4.3, 6, -DEEP, .35, 0xdcc498); s.box('white', x - 2.3, x + 2.3, 4.72, 5.82, .35, .5, WHITE); s.face('board', x - 2.25, x + 2.25, 4.76, 5.78, .52);
    for (const k of [-1, 0, 1]) { s.box('iron', x + k * 1.25 - .03, x + k * 1.25 + .03, 5.3, 5.36, .5, .95, 0x1f2224); s.put('iron', K.lathe([[0, 0], [.16, 0], [.05, .2], [0, .22]], 8).translate(x + k * 1.25, 5.1, .95), 0x1f2224); S.lamp(new THREE.SphereGeometry(.07, 6, 4).translate(...(([a, b]) => [a, 5.1, b])(s.to(x + k * 1.25, .95))), 0xfff0d0, 1.2); }
    s.put('iron', K.lathe([[0, 0], [.22, 0], [.07, .28], [.02, .3], [.02, .8], [0, .8]], 10).translate(x, 3.5, -.6), 0x17191a); s.box('white', x - 3.85, x + 3.85, 6, 6.22, -DEEP - .2, .8, WHITE);
    const q = [[x - 4, 6.2, .98], [x + 4, 6.2, .98], [x + 4, 6.2, -DEEP - .4], [x - 4, 6.2, -DEEP - .4]], r = [[x - 2.1, 7.1, -1.3], [x + 2.1, 7.1, -1.3]], tri = (...p) => s.put('tiles', sheet(THREE, p, false)); const u = (p, a, b) => [...p, a, b];
    tri([u(q[0], 0, 2.5), u(q[1], 8, 2.5)], [u(r[0], 1.9, 0), u(r[1], 6.1, 0)]); tri([u(q[2], 0, 2.5), u(q[3], 8, 2.5)], [u(r[1], 1.9, 0), u(r[0], 6.1, 0)]); tri([u(q[1], 0, 2.2), u(q[2], 4.6, 2.2)], [u(r[1], 2.3, 0), u(r[1], 2.3, 0)]); tri([u(q[3], 0, 2.2), u(q[0], 4.6, 2.2)], [u(r[0], 2.3, 0), u(r[0], 2.3, 0)]);
    s.box('iron', x - 2.3, x + 2.3, 6.95, 8.35, -.16, -.06, 0x0c7a55); s.face('sign', x - 2.3, x + 2.3, 6.95, 8.35, -.04); for (const k of [-1.6, 1.6]) s.box('iron', x + k - .04, x + k + .04, 6.2, 8.2, -.5, -.2, 0x55595a);
  }
  yield; const e = [DEEP, DEEP], south = arcade([-W, -D], [W, -D], 'A', { gap: X + W, ends: e }), north = arcade([W, D], [-W, D], 'B', { gap: W - X, ends: e }); yield; arcade([W, -D], [W, D], 'A', { ends: e }); yield; arcade([-W, D], [-W, -D], 'B', { gap: D, ends: e });
  yield; portal(south, X + W); yield; portal(north, W - X);

  // --- inside: paved floor, the galleries under the glass ridge, the court
  yield; slab(THREE, K, 'floor', r4(-W, W, -D, D), .12, 0xffffff); yield; for (const q of [[[-W, -D], [W, -D]], [[W, -D], [W, D]], [[W, D], [-W, D]], [[-W, D], [-W, -D]]]) { yield; const s = side(...q); s.box('stone', 0, s.L, -1.2, .12, -.3, .02, 0xb9a98e); s.box('stone', 0, s.L, -1.2, -.14, .02, .5, 0xa99a82); }
  const hall = (x0, x1, v0, v1, out, s = 0) => { const c = r4(x0, x1, v0, v1), p = out ? c : [c[0], c[3], c[2], c[1]]; p.forEach((a, i) => side(a, p[(i + 1) % 4]).face('shopC', 0, Math.hypot(p[(i + 1) % 4][0] - a[0], p[(i + 1) % 4][1] - a[1]), .12, 3.72, 0, s + i * 4.4)); };
  yield; hall(RING[0] + 2.1, RING[1] - 2.1, RING[2] + 2.1, RING[3] - 2.1, true);      // the stalls in the middle
  yield; const S0 = (a, b) => side(a, b).face('shopC', 0, Math.hypot(b[0] - a[0], b[1] - a[1]), .12, 3.72, 0, 4.4), I = [RING[0] - 2.1, RING[1] + 2.1, RING[2] - 2.1, RING[3] + 2.1], f = D - DEEP, c0 = X - 2.5, c1 = X + 2.5;
  // walls of the ring's outer side, with the two passages to the portals and one to the court
  yield; S0([c0, I[2]], [I[0], I[2]]); yield; S0([I[1], I[2]], [c1, I[2]]); yield; S0([I[0], I[3]], [c0, I[3]]); yield; S0([c1, I[3]], [I[1], I[3]]); yield; S0([I[1], I[3]], [I[1], I[2]]); yield; S0([I[0], I[2]], [I[0], -2]); yield; S0([I[0], 2], [I[0], I[3]]);
  yield; for (const v of [-1, 1]) { yield; const a = v * f, b = v < 0 ? I[2] : I[3]; if (v < 0) { S0([c0, a], [c0, b]); S0([c1, b], [c1, a]); } else { S0([c0, b], [c0, a]); S0([c1, a], [c1, b]); } }
  yield; S0([COURT[1], 2], [I[0], 2]); yield; S0([I[0], -2], [COURT[1], -2]); yield; S0([-W + DEEP, 2.5], [COURT[0], 2.5]); yield; S0([COURT[0], -2.5], [-W + DEEP, -2.5]);
  yield; S0([COURT[1], COURT[3]], [COURT[1], 2]); yield; S0([COURT[1], -2], [COURT[1], COURT[2]]); yield; S0([COURT[0], COURT[2]], [COURT[0], -2.5]); yield; S0([COURT[0], 2.5], [COURT[0], COURT[3]]); yield; S0([COURT[1], COURT[2]], [COURT[0], COURT[2]]); yield; S0([COURT[0], COURT[3]], [COURT[1], COURT[3]]);

  // --- roof: one flat slab with the openings, glass ridges in a ring, roof lights in two rows
  yield; const o = r4(RING[0] - 1.2, RING[1] + 1.2, RING[2] - 1.2, RING[3] + 1.2), i = r4(RING[0] + 1.2, RING[1] - 1.2, RING[2] + 1.2, RING[3] - 1.2), co = r4(...COURT), well = WELLS.map(([x, v]) => r4(x - 1.5, x + 1.5, v - 1.5, v + 1.5));
  yield; slab(THREE, K, 'roof', r4(-W + .4, W - .4, -D + .4, D - .4), 4.75, 0xd6cfbf, [o, co, ...well]); yield; slab(THREE, K, 'roof', i, 4.75, 0xd6cfbf); yield; slab(THREE, K, 'ceiling', r4(-W + DEEP, W - DEEP, -f, f), 3.72, 0xe7e0d2, [o, co, ...well]); yield; slab(THREE, K, 'ceiling', i, 3.72, 0xe7e0d2);
  const curb = (p, y1, c) => p.forEach((a, k) => { const b = p[(k + 1) % 4], s = side(a, b); s.box('white', -.12, s.L + .12, 3.7, y1, 0, .14, c); }); yield; curb(o, 5.1, 0xe3dccd); yield; curb([...i].reverse(), 5.1, 0xe3dccd); yield; curb(co, 5, 0xe3dccd); yield; for (const p of well) { yield; curb(p, 5.1, 0xcfc8ba); slab(THREE, K, 'plain', p, 4, 0x35332f); }
  const ridge = (x0, v0, x1, v1, ax) => { const g = ax ? [[1.2, 5.1], [0, 5.75], [-1.2, 5.1]].map(([k, y], j) => [[x0 + k, y, -v0, 0, j / 2], [x1 + k, y, -v1, Math.abs(v1 - v0), j / 2]]) : [[1.2, 5.1], [0, 5.75], [-1.2, 5.1]].map(([k, y], j) => [[x0, y, -v0 - k, 0, j / 2], [x1, y, -v1 - k, Math.abs(x1 - x0), j / 2]]); K.put('sky', sheet(THREE, g, false)); };
  yield; for (const v of [RING[2], RING[3]]) ridge(RING[0] - 1.2, v, RING[1] + 1.2, v, 0); yield; for (const x of [RING[0], RING[1]]) ridge(x, RING[2], x, RING[3], 1);
  yield; for (const v of [-14.2, 14.2]) for (let x = -17; x < W - 5; x += 3.6) { if (Math.abs(x - X) < 2.4) continue; bx('white', x - .65, x + .65, v - 2.1, v + 2.1, 4.75, 5.25, 0xe0d9ca); K.put('sky', sheet(THREE, [[.65, 5.25], [-.65, 5.6]].map(([k, y], j) => [[x + k, y, -v + 2.1, 0, j], [x + k, y, -v - 2.1, 4.2, j]]), false)); }
  yield; for (let k = 0; k < 16; k++) { yield; const x = -36 + hash(k) * 72, v = (hash(k, 2) > .5 ? 1 : -1) * (17.3 + hash(k, 3) * 2.4); bx('plain', x - .6, x + .6, v - .4, v + .4, 4.75, 5.3 + hash(k, 4) * .5, k % 3 ? 0xbfc2c0 : 0x8d9698); }

  // --- the long block across the lane
  yield; arcade([BA, BC], [BB, BC], 'B', { ends: [0, 0] }); yield; { yield; const s = side([BB, BD], [BA, BD]); yield; s.face('shopA', 0, s.L, 0, 3.9, 0, 0); yield; s.box('white', 0, s.L, 3.9, TOP, -.4, .02, WHITE); yield; s.box('plain', 0, s.L, 2.95, 3.05, 0, 1.3, 0x8c6a45); yield; for (const [a, b] of [[[BB, BC], [BB, BD]], [[BA, BD], [BA, BC]]]) { const q = side(a, b); q.box('white', 0, q.L, -1, TOP, -.35, 0, CREAM); } }
  yield; slab(THREE, K, 'roof', r4(BA + .3, BB - .3, BC + .3, BD - .3), 4.85, 0xd3ccbc); yield; slab(THREE, K, 'floor', r4(BA, BB, BC, BC + DEEP), .12, 0xffffff); yield; { yield; const s = side([BA, BC], [BB, BC]); yield; s.box('stone', 0, s.L, -1.2, .12, -.3, .02, 0xb9a98e); yield; s.box('stone', 0, s.L, -1.2, -.14, .02, .5, 0xa99a82); }
  yield; for (let x = BA + 6; x < BB - 4; x += 9.5) bx('plain', x - .5, x + .5, 35.5, 36.6, 4.85, 5.6, 0xb7bab8);

  // --- things in front of the south side: orange trees between the pillars and the street
  yield; const tree = kit(THREE); yield; tree.put('t', tree.lathe([[0, 0], [.1, 0], [.08, 1.7], [0, 1.7]], 6), { c: 0x6a5138 }); yield; for (let k = 0; k < 7; k++) { yield; const a = k * 2.4, r = k ? .62 : 0; tree.put('t', new THREE.IcosahedronGeometry(k ? .82 : 1.05, 1).translate(Math.cos(a) * r, 2.6 + (k % 3) * .42, Math.sin(a) * r), { c: [0x3f6b2a, 0x4d7c30, 0x356024][k % 3] }); } yield; for (let k = 0; k < 15; k++) { yield; const a = k * 2.4, h = hash(k); tree.put('t', new THREE.IcosahedronGeometry(.075, 0).translate(Math.cos(a) * 1.28, 2.2 + h * 1.4, Math.sin(a) * 1.28), { c: 0xe88a1c }); }
  yield; const T = []; yield; for (let x = -34; x < W; x += 8.9) if (Math.abs(x - X) > 4.5) T.push([x, 0, D + 1.7, .85 + hash(x) * .25, .9 + hash(x, 2) * .2, x]); yield; S.many(tree.done('t'), S.mat({ flatShading: true }, 'vec3(1.,.85,.5)*.1'), 'trees', T, 1);

  // crates of fruit, vegetables and olives
  yield; const crate = kit(THREE); yield; crate.put('c', crate.box(.56, .28, .4), { c: 0xa9844f }); yield; crate.put('c', crate.box(.5, .02, .34).translate(0, .28, 0), { c: 0x6f5330 }); yield; S.many(crate.done('c'), S.mat({}, 'vec3(1.,.85,.6)*.3'), 'crates', goods.map(([x, z, y, r]) => [x, .12 + y, z, 1, 1, r]));
  yield; S.many(crate.box(.58, 1, .44), S.mat({ vertexColors: false, color: 0x8a8379 }, 'vec3(1.,.85,.6)*.2'), 'stands', goods.map(([x, z, y, r]) => [x, .12, z, 1, y, r]));
  yield; const FR = [[.85, .3, .04], [.72, .06, .04], [.3, .42, .06], [.85, .62, .08], [.2, .28, .08], [.5, .08, .2], [.75, .7, .5], [.16, .1, .08]]; yield; S.many(new THREE.SphereGeometry(.28, 9, 4, 0, PI * 2, 0, PI / 2).scale(.95, .55, .66), S.mat({ vertexColors: false, flatShading: true }, 'vec3(1.,.85,.6)*.45'), 'fruit', goods.map(([x, z, y, r, k]) => [x, .4 + y, z, 1, 1, r, FR[hash(k, 5) * 8 | 0]]));
  // lanterns on iron brackets, as in the lane
  yield; const lan = kit(THREE); yield; lan.put('l', lan.box(.05, .05, .6).translate(0, .5, -.3), { c: 0x6a4a34 }); yield; lan.put('l', lan.lathe([[0, -.02], [.1, 0], [.17, .04], [.17, .06]], 6), { c: 0x6a4a34 }); yield; lan.put('l', lan.lathe([[.27, .44], [.25, .5], [.1, .68], [.03, .74], [0, .84]], 6), { c: 0x7a563c }); yield; for (let k = 0; k < 6; k++) { yield; const a = k * PI / 3; lan.put('l', lan.box(.02, .42, .02).translate(Math.sin(a) * .21, .04, Math.cos(a) * .21), { c: 0x6a4a34 }); }
  yield; S.many(lan.done('l'), S.mat({ roughness: .5 }, 'vec3(1.,.8,.5)*.3'), 'lanterns', lamps.map(([x, z, y, s]) => [x, y, z, 1, 1, s.ry])); yield; for (const [x, z, y] of lamps) K.put('bulb', K.lathe([[0, .06], [.13, .06], [.2, .42], [0, .42]], 6), { x, y, z });
  yield; S.lamp(K.done('bulb'), 0xffdca4, 1.5);

  // --- surfaces
  const ink = (w, h, size, f) => canvas(THREE, w, h, f, size), B = 4.4, HH = 3.9;
  yield; const GOODS = ['#c8352b', '#e08a2a', '#e6c34a', '#5f8f3a', '#2f6f6a', '#7c3f2a', '#d9cdb5', '#3f5d8c', '#b06a8a'];
  const shelves = (g, x, y, w, h, k) => { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#6b563c'); q.addColorStop(.5, '#4a3a28'); q.addColorStop(1, '#33281c'); g.fillStyle = q; g.fillRect(x, y, w, h); for (let r = 0; r < 5; r++) { const Y = y + h * (r + 1) / 5.4; for (let i = 0; i * 9 < w - 12; i++) { g.fillStyle = GOODS[hash(i >> 1, r + k * 7) * 9 | 0]; const t = 9 + hash(i, r + k) * 15; g.globalAlpha = .9; g.fillRect(x + 6 + i * 9, Y - t, 7.5, t); } g.globalAlpha = 1; g.fillStyle = '#b08d5d'; g.fillRect(x + 3, Y, w - 6, 3); } };
  const bins = (g, x, y, w, h, k) => { shelves(g, x, y, w, h, k); g.fillStyle = '#d7d3c8'; g.fillRect(x + 8, y + h * .66, w - 16, h * .34); g.fillStyle = '#9fb7bd'; g.fillRect(x + 12, y + h * .52, w - 24, h * .15); for (let i = 0; i * 15 < w - 40; i++) { g.fillStyle = GOODS[hash(i, k) * 9 | 0]; g.beginPath(); g.ellipse(x + 24 + i * 15, y + h * .645, 8, 6, 0, PI, 0); g.fill(); } g.fillStyle = '#a62c26'; g.fillRect(x + 8, y + h * .83, w - 16, 7); };
  const roller = (g, x, y, w, h, c = '#b9b6ad') => { g.fillStyle = c; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(40,40,40,.22)'; for (let j = 0; j < h; j += 7) g.fillRect(x, y + j, w, 2); };
  // rectangular shops under a stepped frieze, brown band at the foot
  const shopA = (dark, n = 4) => ink(n * 256, 227, [n * B, HH], (g, w, h) => { g.fillStyle = dark ? '#ddd2be' : '#eadfc8'; g.fillRect(0, 0, w, h); g.fillStyle = '#80604a'; g.fillRect(0, h - 64, w, 64); for (let i = 0; i < n * 32; i++) { g.fillStyle = '#fbf8f0'; g.fillRect(i * 8, 20 + (i % 2) * 4, 5, 9); } g.fillRect(0, 17, w, 3); for (let i = 0; i < n; i++) { const x = i * 256 + 26, k = hash(i, dark ? 4 : 2), W = 204; g.fillStyle = '#5b4a3c'; g.fillRect(x - 5, 46, W + 10, h - 46); if (k < .24) roller(g, x, 50, W, h - 50, dark ? '#8f9a94' : '#b9b6ad'); else { (i % 2 ? bins : shelves)(g, x, 50, W, h - 50, i + 1); roller(g, x, 50, W, 16); } } });
  // pointed arches with ochre surrounds
  yield; const shopB = ink(1024, 227, [4 * B, HH], (g, w, h) => { g.fillStyle = '#f0e9da'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8c6a2'; g.fillRect(0, h - 30, w, 30); const path = (x, W, y) => { g.beginPath(); g.moveTo(x - W, h); g.lineTo(x - W, y); g.quadraticCurveTo(x - W, y - W * .75, x, y - W * 1.12); g.quadraticCurveTo(x + W, y - W * .75, x + W, y); g.lineTo(x + W, h); g.closePath(); }; for (let i = 0; i < 4; i++) { const x = i * 256 + 128, k = hash(i, 9); path(x, 86, 118); g.fillStyle = '#b98646'; g.fill(); path(x, 74, 120); g.save(); g.clip(); if (k < .25) { g.fillStyle = '#6b4327'; g.fillRect(x - 80, 0, 160, h); g.fillStyle = 'rgba(0,0,0,.3)'; for (let j = -80; j < 80; j += 14) g.fillRect(x + j, 0, 2, h); } else { shelves(g, x - 80, 36, 160, h - 36, i + 11); for (let j = 0; j < 8; j++) { g.fillStyle = GOODS[hash(j, i + 20) * 9 | 0]; g.fillRect(x - 68 + j * 17, 86 + hash(j, i) * 20, 12, 34); } } g.restore(); } });
  yield; const tiles = ink(128, 64, [.56, .6], (g, w, h) => { for (const x of [0, 64]) { const q = g.createLinearGradient(x, 0, x + 64, 0); q.addColorStop(0, '#16352a'); q.addColorStop(.3, '#3f7f62'); q.addColorStop(.5, '#6aa685'); q.addColorStop(.75, '#2d6149'); q.addColorStop(1, '#16352a'); g.fillStyle = q; g.fillRect(x, 0, 64, h); } g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, h - 5, w, 5); });
  yield; const rough = ink(256, 256, [1.6, 1.6], (g, w) => { for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) { const o = (j % 2) * 32, v = 205 + hash(i, j) * 50 | 0; g.fillStyle = `rgb(${v},${v - 4},${v - 12})`; for (const q of [0, -w]) g.fillRect((i * 64 + o) % w + q, j * 42.7, 63, 41.5); } g.fillStyle = 'rgba(110,80,40,.35)'; for (let k = 0; k < 90; k++) g.fillRect(hash(k) * w, hash(k, 1) * w, 9, 3); });
  yield; const paving = ink(256, 256, [4.8, 4.8], (g, w) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { const v = 150 + hash(i, j) * 26 | 0; g.fillStyle = `rgb(${v},${v - 5},${v - 14})`; g.fillRect(i * 64 + 1, j * 32 + 1, 62.5, 30.5); } });
  yield; const sign = ink(768, 232, null, (g, w, h) => { g.fillStyle = '#12a070'; g.fillRect(0, 0, w, h); g.fillStyle = '#123c2c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.font = '700 92px "Geeza Pro","Noto Kufi Arabic","Noto Sans Arabic",Tahoma,sans-serif'; g.fillText('السوق المركزي', w / 2, 76, w - 70); g.direction = 'ltr'; g.font = '700 64px Arial,"Liberation Sans",sans-serif'; g.fillText('MARCHE CENTRAL', w / 2, 178, w - 90); });
  yield; const board = ink(512, 116, null, (g, w, h) => { g.fillStyle = '#f5f1e8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8b8678'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12); g.strokeRect(28, 28, w - 56, h - 56); g.lineWidth = 2; for (let x = 10; x < w - 18; x += 14) { g.strokeRect(x, 12, 8, 8); g.strokeRect(x, h - 20, 8, 8); } });
  yield; const glass = ink(64, 64, [1.6, 1], (g, w, h) => { g.fillStyle = '#b9cfd0'; g.fillRect(0, 0, w, h); g.fillStyle = '#4d4038'; g.fillRect(0, 0, 4, h); g.fillStyle = 'rgba(80,80,70,.35)'; g.fillRect(0, h / 2 - 1, w, 2); });
  const add = (k, o, f, cast) => { if (K.bins[k]) return S.add(K.done(k), S.mat(o, f), k, cast); }, IN = 'vec3(1.,.84,.58)*(.62+.25*step(y,3.))', WARM = 'vec3(1.,.8,.5)*(.14+.42*exp(-abs(y-3.)/1.6))';
  yield; const SH = { vertexColors: false, side: two }; yield; add('shopA', { ...SH, map: shopA(false) }, IN); yield; add('shopC', { ...SH, map: shopA(true) }, IN); yield; add('shopB', { ...SH, map: shopB }, IN);
  yield; add('stone', { map: null }, WARM, 1); yield; add('rough', { map: rough }, WARM, 1); yield; add('white', {}, WARM, 1); yield; add('plain', {}, 'vec3(1.,.85,.6)*.1'); yield; add('iron', { roughness: .5 }, 'vec3(.6,1.,.8)*.2'); yield; add('tiles', { vertexColors: false, map: tiles, side: two, roughness: .45 }, 'vec3(1.,.9,.6)*.3'); yield; add('ceiling', { side: two }, 'vec3(1.,.84,.58)*.42'); yield; add('roof', { side: two }, 'vec3(0.)', 1);
  yield; add('floor', { map: paving, side: two, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }, 'vec3(1.,.8,.5)*.34'); yield; add('sky', { vertexColors: false, map: glass, side: two, roughness: .2, metalness: .1 }, 'vec3(1.,.9,.66)*.55');
  yield; add('sign', { vertexColors: false, map: sign }, 'vec3(1.,1.,.95)*.9'); yield; add('board', { vertexColors: false, map: board }, 'vec3(1.,.85,.6)*.8');
  yield; S.update({}); return { group: S.g, update: S.update };
}
