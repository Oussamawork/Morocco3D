// Saint-Pierre Cathedral on Place Al Joulane: the white front of 1937 between its two towers, the church of 1921 with its crossing tower, and the low church buildings beside it.
// Frame as in cathedral-far.js. Seen in photographs on Wikimedia Commons (looked at and measured, not copied): front, towers, rose, crossing tower, the arms, the window at the back, the street sides.
// Assumed: the roofs of the low buildings, the court on the south-east side, the inside (nothing is drawn there), and all light at night.
import { kit, stage, canvas } from './hassan.js';
import { sheet, palms } from './shapes.js';
import { ARMS, LOW, CX, W, gable } from './cathedral-far.js';

const PI = Math.PI, TAU = PI * 2, WHITE = 0xffffff, BROWN = 0x7b5a3c, SAND = 0xa98658, DARK = 0x2b2622, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const SLOPE = (26.3 - 22) / W, LONG = Math.hypot(1, SLOPE);

export function* buildCathedral(THREE, { near = true, site = null, lite = false } = {}) {
  yield; const K = kit(THREE), S = stage(THREE, site), two = THREE.DoubleSide, shape = p => new THREE.ShapeGeometry(new THREE.Shape(p.map(q => new THREE.Vector2(...q))));
  const b = (bin, x0, x1, v0, v1, y0, y1, c = WHITE) => K.put(bin, K.box(x1 - x0, y1 - y0, v1 - v0), { x: (x0 + x1) / 2, y: y0, z: -(v0 + v1) / 2, c });
  // g stands upright and looks along direction a (0 = to the square, a quarter turn = to the tram street), s metres from (x, v)
  const face = (bin, g, a, s, c = WHITE, x = CX, v = 0, y = 0) => K.put(bin, g, { x: x + Math.cos(a) * s, y, z: -(v + Math.sin(a) * s), ry: a + PI / 2, c });
  const fit = (g, x0, y0, w, h) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) - x0) / w, (p.getY(i) - y0) / h); return g; };
  const panel = (w, h, y = 0, x = 0) => new THREE.PlaneGeometry(w, h).translate(x, y + h / 2, 0);
  // a bar from [x, y] to [x, y] on an upright face
  const bar = (p, q, t, d, out = 0) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); return K.box(L, t, d).rotateZ(Math.atan2(q[1] - p[1], q[0] - p[0])).translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, out); };

  // --- the arms: walls, seamed metal roofs, pale copings and the toothed band under them
  yield; ARMS.forEach(([a, s0, s1, h, e, r], i) => {
    face('white', K.plate(gable(h, e, r, -2), [], s1 - s0), a, s1);
    const k = (r - e) / h, o = i === 4 ? .35 : .5, end = i ? s1 + .15 : s1;
    for (const s of [-1, 1]) {
      const P = (t, f) => { const q = s * f * (h + o), x = CX + Math.cos(a) * t - Math.sin(a) * q, v = Math.sin(a) * t + Math.cos(a) * q; return [x, r - f * (h + o) * k + .14, -v, t / 1.1, f]; };
      K.put('metal', sheet(THREE, [[P(s0, 0), P(end, 0)], [P(s0, 1), P(end, 1)]], false)); 
      if (i) { face('white', bar([s * (h + o), e - o * k + .12], [0, r + .12], .34, .7), a, s1 + .05); face('tooth', fit(shape([[0, r - .12], [0, r - .62], [s * h, e - .62], [s * h, e - .12]]), 0, 0, 1, 1), a, s1 + .06); }
      if (i < 4) { const side = a + s * PI / 2, mid = (Math.max(s0, W) + s1) / 2, L = s1 - Math.max(s0, W), cx = CX + Math.cos(a) * mid, cv = Math.sin(a) * mid;
        face('white', K.box(L, .3, .7).translate(0, e - .42, 0), side, h + .2, WHITE, cx, cv); face('stalk', fit(panel(L, 1.05, e - 1.5), 0, 0, 1.05, 1.05), side, h + .07, WHITE, cx, cv);
        // tall pierced windows between plain piers
        const X = i ? [W + 1.6] : Array.from({ length: 6 }, (_, j) => W + 1.7 + j * 3.9); for (const t of X) { const x = CX + Math.cos(a) * t, v = Math.sin(a) * t; face('hexes', fit(panel(1.5, 4.5, 7.7), 0, 0, 1.5, 1.5), side, h + .09, WHITE, x, v); face('white', K.box(1.9, .18, .3).translate(0, 7.5, 0), side, h + .05, WHITE, x, v); for (const q of [-.85, .85]) face('white', K.box(.2, 4.5, .2).translate(q, 7.7, 0), side, h + .05, WHITE, x, v); }
        // the cornice ends in a round nose beside each gable
        if (i) K.put('white', K.lathe([[0, 0], [.38, 0], [.38, .85], [.62, 1], [.66, 1.35], [0, 1.35]], 14), { x: CX + Math.cos(a) * (s1 - .9) - Math.sin(a) * s * (h - .25), y: e - 1.6, z: -(Math.sin(a) * (s1 - .9) + Math.cos(a) * s * (h - .25)) }); }
    }
  });
  // square pierced panels on the two side gables
  yield; for (const a of [PI / 2, -PI / 2]) { yield; face('filigree', fit(panel(4.3, 4.3, 7.3), -2.15, 7.3, 4.3, 4.3), a, 12.68); for (const s of [-1, 1]) { face('white', K.box(.22, 4.6, .25).translate(s * 2.25, 7.15, 0), a, 12.65); face('white', K.box(4.7, .22, .25).translate(0, s > 0 ? 11.6 : 7.05, 0), a, 12.65); } }

  // --- the crossing tower: four equal gabled faces, each with one great window of upright blades
  yield; for (let i = 0; i < 4; i++) { yield; 
    const a = i * PI / 2, F = [[-W, 11], [W, 11], [W, 22], [0, 26.3], [-W, 22]]; face('great', fit(shape(F), -W, 13, 2 * W, 13.4), a, W);
    for (let k = -3; k <= 3; k++) { const x = k * 1.06, y = 26.3 - Math.abs(x) * SLOPE - 2.5 * LONG; face('white', K.box(.26, y - 13, .55).translate(x, 13, .1), a, W); }
    for (const s of [-1, 1]) { face('white', bar([s * (W + .5), 22 - .5 * SLOPE + .1], [0, 26.4], .4, .8, .1), a, W); face('tooth', shape([[0, 26.1], [0, 25.5], [s * W, 21.2], [s * W, 21.8]]), a, W + .07); face('white', bar([s * (W - 2.45), 13], [s * (W - 2.45), 26.3 - (W - 2.45) * SLOPE - 2.5 * LONG], .24, .4), a, W + .05); face('white', bar([s * (W - 2.35), 26.3 - (W - 2.35) * SLOPE - 2.4 * LONG], [0, 26.3 - 2.4 * LONG], .24, .4), a, W + .05);
      const e = W + .45, y = h => 26.42 - h * SLOPE, c = Math.cos(a), n = Math.sin(a), Q = (t, q) => [CX + c * t - n * q, y(Math.abs(q)), -(n * t + c * q)]; K.put('metal', sheet(THREE, [[[...Q(0, 0), 0, 0], [...Q(e, 0), 6, 0]], [[...Q(0, 0), 0, 1], [...Q(e, s * e), 6, 1]]], false)); }
    // spouts at the corners
    const q = a + PI / 4; face('white', K.box(.16, .16, 1.1).translate(0, 21.6, .4), q, W * 1.414);
  }
  // --- its lantern: eight-sided roof, drum, two rings of small gables, and the cross
  const ring = (bin, r0, r1, y0, y1, c, n = 8) => K.put(bin, new THREE.CylinderGeometry(r1, r0, y1 - y0, n, 1, true).translate(0, (y1 - y0) / 2, 0), { x: CX, y: y0, ry: PI / 8, c });
  yield; ring('metal', 5.3, 3, 24.6, 27.3, WHITE); yield; ring('white', 3.15, 3.15, 27.2, 27.5); yield; ring('stalk', 2.85, 2.95, 27.5, 28); yield; ring('white', 3.2, 3.2, 28, 28.2); yield; K.put('white', new THREE.CylinderGeometry(3.2, 3.2, .1, 8).translate(0, 28.2, 0), { x: CX, ry: PI / 8 });
  yield; for (const [r, y, h, t] of [[2.25, 28.2, 1.25, .75], [1.3, 30, .85, .6]]) { yield; const w = r * Math.tan(PI / 8); K.put('white', new THREE.CylinderGeometry(r * .62, r * 1.08, .7, 8).translate(0, h + .5, 0), { x: CX, y, ry: PI / 8 });
    for (let i = 0; i < 8; i++) { const a = i * PI / 4; face('white', K.plate([[-w, 0], [w, 0], [w, h], [0, h + t], [-w, h]], [], .3), a, r, WHITE, CX, 0, y); face('hexes', shape([[-w * .55, .2], [w * .55, .2], [w * .55, h - .1], [0, h + t * .45], [-w * .55, h - .1]]), a, r + .02, WHITE, CX, 0, y); for (const s of [-1, 1]) face('white', bar([s * (w + .12), h], [0, h + t + .08], .14, .35), a, r + .05, WHITE, CX, 0, y); } }
  yield; K.put('white', K.lathe([[1, 0], [.8, .5], [.42, .9], [.3, 1.1], [0, 1.1]], 8), { x: CX, y: 31.1 }); yield; for (const [w, h, y] of [[.36, 2.3, 32.1], [1.5, .38, 33.2]]) K.put('sand', K.box(w, h, .36), { x: CX, y, ry: PI / 2, c: 0xcdb27e });

  // --- the back: tall window of stars under its stepped band; stepped blocks at both sides
  const BK = 16.55; yield; face('star', fit(shape(gable(3.1, 10.2, 12.3, 1.3)), -3.1, 1.3, 6.2, 11), PI, BK + .03); yield; face('white', bar([-1.75, 2.1], [1.75, 2.1], .2, .35), PI, BK);
  yield; for (const [x0, x1, v0, v1, h] of LOW) { yield; b('white', x0, x1, v0, v1, -2, h); b('flat', x0 + .25, x1 - .25, v0 + .25, v1 - .25, h, h + .05, h === 7.5 || h === 5.8 ? 0xc98f78 : 0xbdb9ac); for (const [a, c, d, e] of [[x0 - .1, x1 + .1, v0 - .1, v0 + .25], [x0 - .1, x1 + .1, v1 - .25, v1 + .1], [x0 - .1, x0 + .25, v0, v1], [x1 - .25, x1 + .1, v0, v1]]) b('white', a, c, d, e, h - .1, h + .45); }
  yield; for (const s of [-1, 1]) { yield; const x = -28.25; face('stalk', fit(panel(4.1, .8, 8.2), 0, 0, .8, .8), PI, 0, WHITE, x - .03 + .05, s * 5.1); 
    // the three little arched windows with their grilles
    const v = s * (s > 0 ? 9.9 : 9.3); for (const k of [-1, 0, 1]) face('arched', fit(panel(.75, 1.9, 2.7), -.375, 2.7, .75, 1.9), PI, .05, WHITE, x, v + k * 1.0); }
  yield; for (const k of [-1, 0, 1]) face('arched', fit(panel(.75, 1.9, 2.7), -.375, 2.7, .75, 1.9), PI / 2, 12.45, WHITE, -23 + k, 0);
  // eight-sided bays in the corners between the arms
  yield; for (const s of [-1, 1]) { yield; K.put('white', new THREE.CylinderGeometry(2.5, 2.5, 9.4, 8).translate(0, 2.7, 0), { x: CX - 7.3, z: -s * 7.3, ry: PI / 8 }); K.put('white', new THREE.CylinderGeometry(2.8, 2.6, .4, 8).translate(0, 7.5, 0), { x: CX - 7.3, z: -s * 7.3, ry: PI / 8 }); }
  // low parts beside the nave: windows, and a small gabled porch to the tram street
  yield; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { if (s < 0 && i > 0) continue; face('hexes', fit(panel(1.1, 2.4, 2.4), 0, 0, 1.1, 1.1), s * PI / 2, 10.65, WHITE, 1 + i * 4, 0); }
  yield; face('white', K.plate(gable(1.7, 4.2, 5.6, -1), [], 2.2), PI / 2, 12.4, WHITE, -3.2, 0); yield; face('dark', panel(1.5, 3), PI / 2, 12.44, 0x4a3324, -3.2, 0);
  yield; for (const s of [-1, 1]) face('white', bar([s * 2, 4.1], [0, 5.75], .22, 2.5, -1.1), PI / 2, 12.5, WHITE, -3.2, 0);
  // the parish buildings on Rue Ghafsa: a strip of small windows, a door, barred windows, a wall with a rounded corner
  yield; for (let i = 0; i < 12; i++) { yield; const x = -.2 + i * 1.5; b('dark', x, x + 1.1, -22.86, -22.7, 4.5, 5.6, 0x3f4a50); } yield; b('white', -.6, 17.3, -23.1, -22.8, 5.7, 5.85); yield; b('white', -.6, 17.3, -23.1, -22.8, 4.25, 4.4);
  yield; for (const x of [-29, -25, -21, -17]) { yield; b('dark', x - .7, x + .7, -27.06, -26.9, 2.2, 4, 0x2f363a); b('white', x - 1, x + 1, -27.4, -26.9, 4.2, 4.33); for (let k = -3; k < 4; k++) b('iron', x + k * .2 - .02, x + k * .2 + .02, -27.16, -27.1, 2.2, 4, 0x1d1d1d); } yield; b('white', -13.6, 20, -27, -26.7, -2, 2.9); yield; b('white', 19.7, 20, -27, -10, -2, 2.9); yield; b('flat', -13.6, 19.8, -26.8, -10.5, -2, .85, 0xc2bcae); yield; b('flat', -28.4, -18, 12.4, 14.7, -2, .7, 0xb7b0a2);

  // --- the front of 1937: a white wall with a deep square opening, brown stone around it and along the top
  const X = 26.85, B = 23.7, P = 6.3, TOP = 16, H = 21.3, V = 9.75, FL = 1.8;
  yield; for (const s of [-1, 1]) b('white', 19.5, X, s > 0 ? P : -V, s > 0 ? V : -P, -2, H); yield; b('white', 19.5, X, -P, P, TOP, H); yield; b('white', 19.5, B, -P, P, -2, TOP);
  yield; b('brown', 19.2, X + .3, -V - .35, V + .35, H, H + .32, BROWN); yield; b('brown', 19.3, X + .15, -V - .2, V + .2, H + .32, H + .5, BROWN); yield; b('flat', 19.6, X - .3, -V + .2, V - .2, H + .5, H + .52, 0xaaa598);
  yield; for (const s of [-1, 1]) { yield; b('brown', B, X + .12, s > 0 ? P - .32 : -P - .05, s > 0 ? P + .05 : -P + .32, FL, TOP, BROWN); b('brown', X - .05, X + .1, s > 0 ? P : -P - .28, s > 0 ? P + .28 : -P, FL, TOP + .28, BROWN); }
  yield; b('brown', B, X + .12, -P, P, TOP - .32, TOP + .05, BROWN); yield; b('brown', X - .05, X + .1, -P, P, TOP, TOP + .28, BROWN); yield; b('white', B + .5, X - .6, -P + .7, P - .7, TOP - .36, TOP - .3); yield; b('brown', B, B + .12, -P, P, TOP - .8, TOP - .3, BROWN);
  yield; face('rose', fit(panel(4.8, 4.8, 8.1), -2.4, 8.1, 4.8, 4.8), 0, .08, WHITE, B + .12, 0); yield; b('brown', B, B + .18, -2.45, 2.45, 8.05, 12.95, 0x6a4a30);
  // porch: a beam on round columns, higher in the middle, with the sign of Christ
  yield; b('sand', B, X - .2, -P + .3, P - .3, 5.4, 6.8, SAND); yield; b('sand', B, X + 1.3, -2.7, 2.7, 5.4, 7.3, SAND); yield; b('red', B + .1, X + 1.1, -2.5, 2.5, 5.3, 5.4, 0x6b2f22); yield; face('chi', fit(panel(1.15, 1.15, 5.95), -.575, 5.95, 1.15, 1.15), 0, 1.36, WHITE, X, 0); yield; b('sand', X + 1.2, X + 1.34, -.65, .65, 5.85, 7.2, 0x9c7a4f);
  const col = (x, v, y0 = FL) => K.put('sand', K.lathe([[0, 0], [.36, 0], [.36, .18], [.27, .3], [.24, 5.3 - y0 - .22], [.35, 5.3 - y0 - .02], [.36, 5.4 - y0], [0, 5.4 - y0]], 12), { x, y: y0, z: -v, c: 0xb39062 });
  yield; for (const s of [-1, 1]) { yield; col(X + .85, s * 2.15, 2.1); col(X - 1.1, s * 2.15); col(X - .55, s * 5.6); b('sand', X + .45, X + 1.25, s * 2.15 - .4, s * 2.15 + .4, -2, 2.1, 0xa07d50); }
  yield; b('brown', B, B + .15, -1.75, 1.75, FL, 5.1, 0x6f5136); yield; b('dark', B + .1, B + .2, -1.05, 1.05, FL, 4.4, 0x1c1410); yield; b('steps', B, X - .05, -P, P, -1, FL, 0xc9b6a0);
  yield; for (let i = 0; i < 7; i++) b('steps', X, X + .75 + i * .36, -1.75, 1.75, -1, FL - (i + 1) * .18, 0xd8c6b4);
  yield; for (let i = 0; i < 3; i++) K.put('steps', new THREE.CylinderGeometry(3.1 + i * .42, 3.1 + i * .42, 1, 28, 1, false, 0, PI).scale(1, 1, 1).translate(0, -.5, 0), { x: X + .75 + 0, y: .5 - i * .17, c: 0xdccab8 });
  // rough brown stone along the foot of the front and the street sides
  const foot = (x0, x1, v0, v1, h) => b('rubble', x0, x1, v0, v1, -2, h); yield; for (const s of [-1, 1]) { yield; foot(X, X + .14, s > 0 ? 1.8 : -14.95, s > 0 ? 14.95 : -1.8, FL - .1); foot(20.3, X + .1, s > 0 ? 14.8 : -14.97, s > 0 ? 14.97 : -14.8, FL - .1); }
  yield; foot(-28.42, -28.2, -11.4, 12.5, 1.25); yield; foot(-28.3, -18, 12.35, 12.55, 1.25);

  // --- the two towers: smooth shafts, then two crowns of pointed stone blades with dark slots between them
  yield; const blade = kit(THREE); yield; blade.put('a', blade.box(.46, 1, .5)); yield; const tips = [], tall = [];
  const crown = (v, h, n, y0, y1, w) => { for (let f = 0; f < 4; f++) { const a = f * PI / 2; for (let k = 0; k < n - 1; k++) { const u = (k + .5) / (n - 1) * 2 - 1; face('slot', fit(panel(2 * h / (n - 1), y1 - y0 - .5, y0 + .5, u * h), 0, 0, 1, 1), a, h - .2, WHITE, 23.4, v); }
    for (let k = 0; k < n; k++) { const u = (k / (n - 1) * 2 - 1) * (h - .05), x = 23.4 + Math.cos(a) * (h - .1) - Math.sin(a) * u, z = -(v + Math.sin(a) * (h - .1) + Math.cos(a) * u); tall.push([x, y0, z, 1, y1 - y0, a + PI / 2]); tips.push([x, y1, z, 1, k % (n - 1) ? 1 : 1.35, a + PI / 2]); if (!lite && y0 < 30) { for (const s of [-1, 1]) face('white', bar([u + s * .3, y0 - .55], [u, y0 + .15], .1, .3), a, h + .03, WHITE, 23.4, v); } }
    // spouts
    face('white', K.box(.16, .16, 1.2).translate(0, y1 - .5, .3), a + PI / 4, h * 1.414, WHITE, 23.4, v); } };
  yield; for (const s of [-1, 1]) { yield; const v = s * 11.85; const g = new THREE.CylinderGeometry(2.66 * 1.4142, 2.9 * 1.4142, 27.6, 4, 1).rotateY(PI / 4).toNonIndexed(); g.computeVertexNormals(); { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 22 + v, u.getY(i) * 27.6); } K.put('white', g, { x: 23.4, y: 11.8, z: -v }); b('white', 21, 25.8, v - 2.4, v + 2.4, 25, 34.2); b('white', 21.95, 24.85, v - 1.45, v + 1.45, 34, 39.9); b('white', 20.9, 25.9, v - 2.5, v + 2.5, 34, 34.25); b('white', 21.8, 25, v - 1.6, v + 1.6, 39.8, 40);
    crown(v, 2.72, 6, 25.6, 34.2, 1); crown(v, 1.68, 5, 33.6, 39.9, 1);
    for (const [a, y] of [[PI, 15], [PI, 20], [s * PI / 2, 9], [s * PI / 2, 17]]) face('arched', fit(panel(.5, 1.1, y), -.25, y, .5, 1.1), a, 2.9 - (y - 2) * .0087 + .03, WHITE, 23.4, v); }
  yield; S.many(blade.done('a'), S.mat({ color: 0xf6f3ec }, 'vec3(1.,.84,.58)*.34'), 'blades', tall, 1); yield; S.many(new THREE.ConeGeometry(.33, 1.25, 4).rotateY(PI / 4).translate(0, .57, 0), S.mat({ vertexColors: false, color: 0xf6f3ec, flatShading: true }, 'vec3(1.,.84,.58)*.3'), 'tips', tips, 1);
  // behind them: a gallery of pointed arches under a pierced parapet, above the roof of the nave
  yield; face('gallery', fit(panel(17.6, 3.4, 17.4), 0, 17.4, 1.35, 3.4), PI, .06, WHITE, 19.5, 0);

  // --- in front and along the tram street: fence, hedge, tubs, the blue street sign
  yield; const fence = (x0, x1, v0, v1, y, h) => { const L = Math.hypot(x1 - x0, v1 - v0), n = Math.round(L / (lite ? .4 : .2)); for (let i = 0; i <= n; i++) rails.push([x0 + (x1 - x0) * i / n, y, -(v0 + (v1 - v0) * i / n), 1, h]); for (const q of [.15, h - .2]) b('iron', Math.min(x0, x1) - .02, Math.max(x0, x1) + .02, Math.min(v0, v1) - .02, Math.max(v0, v1) + .02, y + q, y + q + .05, 0x7a2a22); }, rails = [];
  yield; for (const s of [-1, 1]) fence(X - .25, X - .25, s * 2.6, s * 6, FL, 1.6); yield; fence(-17.8, 19.8, 14.6, 14.6, .8, 1.35); yield; b('rubble', -18, 20, 14.45, 14.75, -2, .8); yield; b('rubble', -18, -17.7, 12.4, 14.75, -2, .8);
  yield; S.many(new THREE.CylinderGeometry(.018, .018, 1, 4).translate(0, .5, 0), S.mat({ vertexColors: false, color: 0x7a2a22 }, 'vec3(1.,.8,.5)*.12'), 'rails', rails);
  yield; b('flat', -18, 20.3, 10.6, 14.5, -1, .06, 0x6f7d4a); yield; const bush = []; yield; for (let i = 0; i < 34; i++) bush.push([-17 + i * 1.1 + hash(i) * .5, .6 + hash(i, 1) * .3, -(13.2 + hash(i, 2) * .9), .75 + hash(i, 3) * .5, .8 + hash(i, 4) * .7, i, [.07 + hash(i, 5) * .04, .15 + hash(i, 6) * .05, .05]]);
  yield; for (const s of [-1, 1]) { yield; K.put('brown', K.lathe([[0, 0], [.35, 0], [.5, .7], [0, .7]], 10), { x: X + 1.6, z: -s * 4.1, c: 0x6a5140 }); bush.push([X + 1.6, 1.05, -s * 4.1, .55, .55, s, [.09, .17, .05]], [X + .8, .5, -s * 7.4, .5, .6, s + 3, [.1, .2, .05]]); }
  yield; S.many(new THREE.IcosahedronGeometry(1, 1), S.mat({ vertexColors: false, flatShading: true }, 'vec3(1.,.85,.5)*.1'), 'hedge', bush, 1);
  yield; palms(THREE, K, S, [[31.5, -.4, 11.6, 1.5]]);   // the tall one before the south-east tower
  yield; b('sign', X, X + .05, 7.6, 8.3, 3.1, 3.5, 0x1f4f9a);
  yield; if (near) { yield; S.lamp(K.box(1, .05, .5).translate(X - .6, 5.24, 0), 0xffe2b0, 1.1); yield; for (const s of [-1, 1]) S.lamp(K.box(.3, .12, .3).translate(X + .5, .12, s * 8.3), 0xffe2b0, 1); }

  // --- surfaces
  const ink = (w, h, size, bg, draw) => canvas(THREE, w, h, (g, W2, H2) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W2, H2); } else g.clearRect(0, 0, W2, H2); draw(g, W2, H2); }, size);
  const GLASS = '#333a3c', PALE = '#efece3', RELIEF = '#8d8470';
  const comb = (g, w, h, r, line, over = 1) => { g.strokeStyle = PALE; g.lineWidth = line; const dx = r * 1.732, dy = r * 1.5; for (let j = -1; j * dy < h + r; j++) for (let i = -1; i * dx < w + dx; i++) { const x = i * dx + (j & 1 ? dx / 2 : 0), y = j * dy; g.beginPath(); for (let k = 0; k < 7; k++) g[k ? 'lineTo' : 'moveTo'](x + Math.sin(k * PI / 3) * r * .72, y + Math.cos(k * PI / 3) * r * .72); g.stroke(); if (over) for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(x + Math.sin(k * PI / 3) * r * .72, y + Math.cos(k * PI / 3) * r * .72); g.lineTo(x + Math.sin(k * PI / 3) * r, y + Math.cos(k * PI / 3) * r); g.stroke(); } } };
  const weave = (g, x0, y0, x1, y1, s) => { for (let j = 0; y0 + j * s < y1; j++) for (let i = 0; x0 + i * s < x1; i++) { const x = x0 + i * s, y = y0 + j * s, d = (i + j) % 2; g.fillStyle = d ? '#7f7661' : '#b3ab97'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y + (d ? 0 : s)); g.lineTo(x + (d ? 0 : s), y + s); g.fill(); g.fillStyle = '#f2efe7'; g.fillRect(x + s * .62, y + s * .1, s * .3, s * .3); } };
  yield; const hexes = ink(208, 240, [1, 240 / 208], GLASS, (g, w, h) => comb(g, w, h, 80 / 1.0, 13));   // periods: 138.6 and 240, near enough to hide the seam under the frame
  yield; const great = ink(1024, 1024, 0, '#f3f1ea', (g, w) => { const M = w / (2 * W), pent = i => { g.beginPath(); const q = x => (26.4 - (26.3 - Math.abs(x) * SLOPE - i * LONG)) * M, r = W - i; g.moveTo(w / 2 - r * M, w); g.lineTo(w / 2 - r * M, q(r)); g.lineTo(w / 2, q(0)); g.lineTo(w / 2 + r * M, q(r)); g.lineTo(w / 2 + r * M, w); g.closePath(); };
    g.save(); pent(.95); g.clip(); weave(g, 0, 0, w, w, 21); g.restore(); g.fillStyle = '#f3f1ea'; pent(2.15); g.fill(); g.save(); pent(2.5); g.clip(); g.fillStyle = GLASS; g.fillRect(0, 0, w, w); comb(g, w, w, 23.4, 4.4); g.restore(); });
  yield; const filigree = ink(512, 512, 0, '#e9e5da', (g, w) => { weave(g, 0, 0, w, w, 16); g.fillStyle = '#efece3'; g.fillRect(64, 64, w - 128, w - 128); g.fillStyle = '#5b554a'; g.fillRect(78, 78, w - 156, w - 156); g.save(); g.beginPath(); g.rect(78, 78, w - 156, w - 156); g.clip(); g.strokeStyle = '#e6e0d0'; g.lineWidth = 5; for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { const x = 78 + (i + .5) * 59.4, y = 78 + (j + .5) * 59.4; for (let k = 0; k < 8; k++) { g.beginPath(); g.arc(x + Math.cos(k * PI / 4) * 19, y + Math.sin(k * PI / 4) * 19, 13, 0, 7); g.stroke(); } } g.restore(); });
  yield; const star = ink(640, 1136, 0, '#f1efe8', (g, w, h) => { const M = w / 6.2, Y = y => h - (y - 1.3) * M, c = w / 2, band = (i, col) => { const r = 2.55 - i, t = 11.7 - i * 1.2, e = 9.95 - i * .8; g.fillStyle = col; g.beginPath(); g.moveTo(0, Y(6.9 + i * .0)); g.lineTo(0, Y(7.6 - i * .3)); g.lineTo(c - r * M, Y(7.6 - i * .3)); g.lineTo(c - r * M, Y(e)); g.lineTo(c, Y(t)); g.lineTo(c + r * M, Y(e)); g.lineTo(c + r * M, Y(7.6 - i * .3)); g.lineTo(w, Y(7.6 - i * .3)); g.lineTo(w, Y(6.9)); g.lineTo(c + (r - .5) * M, Y(6.9)); g.lineTo(c + (r - .5) * M, Y(e - .25)); g.lineTo(c, Y(t - .65)); g.lineTo(c - (r - .5) * M, Y(e - .25)); g.lineTo(c - (r - .5) * M, Y(6.9)); g.closePath(); };
    g.save(); band(0, '#000'); g.clip(); weave(g, 0, 0, w, h, 17); g.restore();
    const hex = (x, y, r, a = 0) => { g.beginPath(); for (let k = 0; k < 7; k++) g[k ? 'lineTo' : 'moveTo'](x + Math.sin(a + k * PI / 3) * r, y + Math.cos(a + k * PI / 3) * r); }, TEAL = '#3c5657';
    // three columns of hexagons with six-pointed stars
    g.fillStyle = TEAL; g.fillRect(c - 1.62 * M, Y(8), 3.24 * M, 5.7 * M); g.save(); g.beginPath(); g.rect(c - 1.62 * M, Y(8), 3.24 * M, 5.7 * M); g.clip(); const R = .625 * M; for (let i = -1; i <= 1; i++) for (let j = 0; j < 6; j++) { const x = c + i * 1.08 * M, y = Y(2.6 + j * 1.25 + (i ? 0 : .62)); g.strokeStyle = '#eeebe2'; g.lineWidth = 9; hex(x, y, R); g.stroke(); g.lineWidth = 4; g.strokeStyle = '#a9bdb6'; for (const a of [0, PI]) { g.beginPath(); for (let k = 0; k < 4; k++) g[k ? 'lineTo' : 'moveTo'](x + Math.sin(a + k * TAU / 3) * R * .8, y + Math.cos(a + k * TAU / 3) * R * .8); g.stroke(); } hex(x, y, R * .36); g.stroke(); } g.restore();
    g.fillStyle = '#f1efe8'; g.fillRect(c - .5 * M, Y(2.75), M, M);
    // the great rose: a hexagon with ten petals
    const y = Y(8.75), r = 1.78 * M; g.fillStyle = '#f1efe8'; hex(c, y, r + 9); g.fill(); g.fillStyle = TEAL; hex(c, y, r); g.fill(); g.save(); hex(c, y, r); g.clip(); g.strokeStyle = '#eeebe2'; for (let k = 0; k < 40; k++) { const a = k * TAU / 40; g.lineWidth = 5; g.beginPath(); g.moveTo(c + Math.cos(a) * r * .78, y + Math.sin(a) * r * .78); g.lineTo(c + Math.cos(a) * r * 1.05, y + Math.sin(a) * r * 1.05); g.stroke(); } for (let k = 0; k < 10; k++) { const a = k * TAU / 10; for (const [d, q, l] of [[.62, .2, 7], [.34, .15, 6]]) { g.lineWidth = l; hex(c + Math.cos(a) * r * d, y + Math.sin(a) * r * d, r * q, -a); g.stroke(); } g.lineWidth = 6; g.beginPath(); g.moveTo(c + Math.cos(a) * r * .1, y + Math.sin(a) * r * .1); g.lineTo(c + Math.cos(a) * r * .24, y + Math.sin(a) * r * .24); g.stroke(); } g.beginPath(); g.arc(c, y, r * .1, 0, 7); g.stroke(); g.restore(); });
  yield; const rose = ink(1024, 1024, 0, '#7d5a3e', (g, w) => { const c = w / 2, circ = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); }; for (const [i, k] of [[8, '#5d4029'], [38, '#9a7452'], [50, '#6b4b32']]) { g.strokeStyle = k; g.lineWidth = 9; g.strokeRect(i, i, w - 2 * i, w - 2 * i); }
    g.fillStyle = '#8a6546'; circ(c, c, 424); g.fill(); g.strokeStyle = '#5d4029'; g.lineWidth = 6; circ(c, c, 424); g.stroke(); for (let k = 0; k < 120; k++) { const a = k * TAU / 120; g.fillStyle = k % 2 ? '#a98360' : '#5f422b'; circ(c + Math.cos(a) * 404, c + Math.sin(a) * 404, 10); g.fill(); }
    g.fillStyle = '#4d3523'; circ(c, c, 342); g.fill(); g.fillStyle = '#20282e'; circ(c, c, 326); g.fill(); for (let i = 0; i < 46; i++) { g.fillStyle = ['#2b4560', '#35505a', '#1c2a33'][i % 3]; const a = hash(i) * TAU, r = 110 + hash(i, 1) * 180; g.fillRect(c + Math.cos(a) * r - 18, c + Math.sin(a) * r - 18, 36, 36); }
    g.strokeStyle = '#a07a58'; g.lineCap = 'round'; for (let k = 0; k < 32; k++) { const a = (k + .5) * TAU / 32, P2 = (r, d = 0) => [c + Math.cos(a + d) * r, c + Math.sin(a + d) * r]; g.lineWidth = 15; g.beginPath(); g.moveTo(...P2(92)); g.lineTo(...P2(232)); g.stroke(); g.lineWidth = 8; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(...P2(228)); g.quadraticCurveTo(...P2(262, s * .01), ...P2(290, s * TAU / 64)); g.stroke(); } circ(...P2(300, TAU / 64), 15); g.stroke(); }
    g.fillStyle = '#a07a58'; circ(c, c, 96); g.fill(); g.fillStyle = '#20282e'; for (let k = 0; k < 16; k++) { const a = k * TAU / 16; circ(c + Math.cos(a) * 72, c + Math.sin(a) * 72, 9); g.fill(); } circ(c, c, 46); g.fill(); g.fillStyle = '#a07a58'; for (let k = 0; k < 8; k++) { const a = k * PI / 4; g.beginPath(); g.moveTo(c + Math.cos(a) * 48, c + Math.sin(a) * 48); g.lineTo(c + Math.cos(a + .5) * 20, c + Math.sin(a + .5) * 20); g.lineTo(c + Math.cos(a - .5) * 20, c + Math.sin(a - .5) * 20); g.fill(); } g.fillStyle = '#20282e'; circ(c, c, 13); g.fill();
    // the four shields, with their words as they stand on the stone
    g.textAlign = 'center'; for (const [x, y, t] of [[128, 128, ['ANNO', '1921', 'FUND']], [896, 128, ['ANNO', '1937', 'PERF']], [128, 896, ['ANNO', '1933', 'CONS']], [896, 896, ['STET', 'IN', 'ÆTER']]]) { g.fillStyle = '#6c4c33'; g.strokeStyle = '#a07a58'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 58, y - 62); g.lineTo(x + 58, y - 62); g.lineTo(x + 58, y + 46); g.lineTo(x, y + 68); g.lineTo(x - 58, y + 46); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#c29b74'; g.font = '700 34px Arial, "Liberation Sans", sans-serif'; t.forEach((q, i) => g.fillText(q, x, y - 24 + i * 35)); } });
  yield; const chi = ink(128, 128, 0, '#a8845a', (g, w) => { for (const [o, k] of [[2, '#6b4f31'], [0, '#e0c195']]) { g.strokeStyle = k; g.lineWidth = 8; g.beginPath(); g.moveTo(34 + o, 40 + o); g.lineTo(94 + o, 112 + o); g.moveTo(94 + o, 40 + o); g.lineTo(34 + o, 112 + o); g.moveTo(64 + o, 14 + o); g.lineTo(64 + o, 114 + o); g.moveTo(64 + o, 16 + o); g.arc(70 + o, 28 + o, 13, -PI / 2, PI / 2); g.lineTo(64 + o, 41 + o); g.stroke(); } });
  yield; const tooth = ink(64, 64, [.42, .42], '#8f8671', g => { g.fillStyle = '#f0ede4'; for (const x of [0, 32]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 32, 0); g.lineTo(x + 16, 30); g.fill(); g.beginPath(); g.moveTo(x - 16, 32); g.lineTo(x + 16, 32); g.lineTo(x, 62); g.fill(); g.beginPath(); g.moveTo(x + 48, 32); g.lineTo(x + 80, 32); g.lineTo(x + 64, 62); g.fill(); } });
  yield; const stalk = ink(128, 128, [1, 1], '#d9d4c6', (g, w) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = (i + (j % 2) * .5) * 32, y = 8 + j * 40; for (const q of [x, x - 128]) { g.fillStyle = '#8d846f'; g.beginPath(); g.moveTo(q + 3, y + 36); g.lineTo(q + 3, y + 14); g.quadraticCurveTo(q + 16, y - 8, q + 29, y + 14); g.lineTo(q + 29, y + 36); g.fill(); g.fillStyle = '#f0ede4'; g.beginPath(); g.moveTo(q + 11, y + 36); g.lineTo(q + 16, y + 10); g.lineTo(q + 21, y + 36); g.fill(); } } });
  yield; const gallery = ink(128, 320, 0, '#f3f1ea', (g, w, h) => { g.fillStyle = '#4f443a'; g.beginPath(); g.moveTo(20, h - 40); g.lineTo(20, 190); g.quadraticCurveTo(26, 140, 64, 104); g.quadraticCurveTo(102, 140, 108, 190); g.lineTo(108, h - 40); g.fill(); g.fillStyle = '#9b9585'; for (let i = 0; i < 8; i++) g.fillRect(i * 16 + 4, 16, 8, 44); });
  yield; gallery.wrapS = THREE.RepeatWrapping;
  yield; const arched = ink(64, 160, 0, '#f3f1ea', (g, w, h) => { g.fillStyle = '#31383a'; g.beginPath(); g.arc(32, 32, 25, PI, 0); g.lineTo(57, h); g.lineTo(7, h); g.fill(); g.strokeStyle = '#171a1b'; g.lineWidth = 3; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(7 + i * 10, 8); g.lineTo(7 + i * 10, h); g.stroke(); } for (let y = 30; y < h; y += 26) { g.beginPath(); g.moveTo(7, y); g.lineTo(57, y); g.stroke(); } });
  yield; const slot = ink(64, 64, [1, .5], '#2c2722', g => { g.fillStyle = '#5d4835'; for (const y of [4, 36]) g.fillRect(0, y, 64, 14); });
  yield; const metal = ink(64, 64, [1, 1], '#7d7663', (g, w) => { g.fillStyle = '#5c5647'; g.fillRect(0, 0, 7, w); g.fillStyle = '#948c77'; g.fillRect(7, 0, 5, w); for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? 'rgba(60,50,35,.16)' : 'rgba(190,180,150,.14)'; g.fillRect(hash(i) * 64, hash(i, 1) * 64, 3, 9 + hash(i, 2) * 18); } });
  yield; const rubble = ink(512, 256, [4, 1.8], '#5b4330', (g, w, h) => { for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) { const k = .8 + hash(i, j) * .45, x = (i + (j % 2) * .5) * w / 7; g.fillStyle = `rgb(${138 * k | 0},${100 * k | 0},${68 * k | 0})`; for (const q of [x, x - w]) g.fillRect(q + 2, j * h / 5 + 2, w / 7 - 4, h / 5 - 4); } });
  // white plaster with faint streaks of rain
  yield; const plaster = ink(512, 512, [9, 9], '#f8f6f0', (g, w) => { for (let i = 0; i < 150; i++) { const x = hash(i) * w, y = hash(i, 1) * w, l = 30 + hash(i, 2) * 150; g.fillStyle = `rgba(150,140,118,${.012 + hash(i, 3) * .026})`; g.fillRect(x, y, 2 + hash(i, 4) * 9, l); if (y + l > w) g.fillRect(x, y - w, 2 + hash(i, 4) * 9, l); } });

  yield; const FLOOD = 'vec3(1.,.84,.58)*(.09+.34*exp(-max(y,0.)/13.))', GLOW = `${FLOOD}+vec3(1.,.6,.25)*26.*smoothstep(.16,.04,diffuseColor.g)`, tex = (map, o = {}) => ({ map, side: two, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, ...o });
  yield; const skins = {
    white: [{ map: plaster, side: two }, FLOOD, 1], metal: [{ map: metal, side: two, roughness: .7 }, 'vec3(1.,.8,.5)*.1', 1], flat: [{ roughness: .95 }, 'vec3(1.,.8,.5)*.08'], brown: [{}, FLOOD, 1], sand: [{}, 'vec3(1.,.8,.5)*.5', 1], red: [{}, 'vec3(1.,.8,.5)*.6'], dark: [{ roughness: .5 }, 'vec3(1.,.8,.5)*.1'], iron: [{}, 'vec3(1.,.8,.5)*.1'], steps: [{}, 'vec3(1.,.84,.58)*.4', 1], sign: [{}, 'vec3(.4)'],
    rubble: [{ map: rubble, side: two }, FLOOD], tooth: [tex(tooth), FLOOD], stalk: [tex(stalk), FLOOD], slot: [tex(slot), 'vec3(1.,.7,.38)*.9'], great: [{ map: great }, GLOW, 1], hexes: [tex(hexes), GLOW], star: [tex(star), `${FLOOD}+vec3(13.,5.,2.4)*smoothstep(.2,.06,diffuseColor.r)`], filigree: [tex(filigree), FLOOD], rose: [tex(rose), 'vec3(1.,.74,.42)*(.55+14.*smoothstep(.06,.02,diffuseColor.r))'], chi: [tex(chi), 'vec3(1.,.8,.5)*.6'], gallery: [tex(gallery), FLOOD], arched: [tex(arched), 'vec3(1.,.8,.5)*(.25+3.*smoothstep(.06,.02,diffuseColor.r))'],
  };
  yield; for (const k of Object.keys(K.bins)) if (skins[k]) S.add(K.done(k), S.mat(skins[k][0], skins[k][1]), k, skins[k][2]);
  yield; S.update({}); return { group: S.g, update: S.update };
}
