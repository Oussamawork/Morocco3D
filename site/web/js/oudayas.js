// Kasbah of the Oudayas in detail: Bab Oudaia, walls and towers, houses, mosque, museum, garden, semaphore terrace and the lower batteries.
// Metres, x = east and n = north of the landmark, y = height above the sea. Outlines come from the map data and a satellite photo; heights and carving are read from photographs.
import { kit, stage, canvas, arch, sebka, rect } from './hassan.js';
import { palms, mix, clamp } from './shapes.js';
import { floor, dem, inside, homes, TOWN, GARDEN, SEMA, TERRACE, MINARET, Z0 } from './kasbah.js';
const TAU = Math.PI * 2, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const circle = (r, a0 = 0, a1 = TAU, n = 40, cy = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [Math.sin(a) * r, cy + Math.cos(a) * r]; });   // a = 0 is the top

// walls: [east, north, top]
const WALLS = [
  [[72.8, 177.8, 18], [27.3, 134.2, 18], [0, 103.9, 24], [-36, 68.6, 28], [-90, 2.6, 31.4], [-52.4, -41.4, 31.8]],
  [[-28, -71.8, 32], [-15.2, -87.4, 31.6]], [[-11.8, -91.8, 31.4], [-2, -103.6, 31], [13.8, -123.6, 30.4]],
  [[13.8, -123.6, 27.6], [54, -92.4, 25.4], [113, -161.5, 16.5]],
  [[14, -124, 28.2], [9.1, -127.8, 28], [33, -164.5, 25.6], [56.8, -200, 23], [76, -231.4, 21.8]], [[84, -231.6, 21.4], [98.4, -221.2, 20.5]],
  [[127.6, -202.6, 16], [120.6, -190.2, 16], [105.1, -175.2, 16], [114.6, -165, 16]], [[115.2, -159.7, 13.8], [133, -131.2, 13.4]],
  [[133.7, -121.7, 13.6], [123.4, -126.5, 14], [118.5, -124.6, 14], [107.8, -123.4, 14.8], [97.8, -97.4, 14.6], [121.2, -75.2, 14], [108.4, -62.4, 14], [112.2, -57.9, 14], [106.1, -50.3, 14], [108.4, -47.3, 14], [108.1, -33.5, 13.6], [120.7, -5, 13.2], [116.6, -3.9, 13.2], [119.3, 22.4, 13.2], [118, 22.4, 13.2], [118.7, 33.6, 13.6], [117.2, 35.7, 14], [122.9, 41.9, 14.4]],
  [[122.6, 58.4, 14.6], [111.7, 68.9, 14.6], [115.8, 96.9, 15.4], [119.6, 123.2, 18]], [[119.6, 123.2, 18], [72.8, 177.8, 18]],
  [[50.7, 155.7, 12], [36.5, 169.5, 10]],
];
// towers: [east, north, width, depth, turn, top, merlons]
const T45 = .793, TOWERS = [
  ...[[28.7, 137.6, 19.6], [12.2, 120.2, 23.4], [-2.2, 102.9, 25.6], [-37.6, 67.2, 29.6], [-50.2, 52.6, 30.4], [-64.4, 36, 31.2], [-78.6, 20.9, 32.2]].map(([x, n, t]) => [x, n, 5.2, 4.2, T45 + .04, t, 1]), [-90.6, 4.2, 5.6, 5.6, T45, 33.4, 1],
  [-.4, -106.2, 5.4, 5, -.9, 35.2, 1], [14.2, -121.4, 8, 8, .67, 36.4, 1], [59.6, -101.6, 4.4, 4, -.85, 27.4, 1], [88.6, -137.6, 4.4, 4, -.85, 21.6, 1],
  [33.8, -166.8, 5.4, 5, -.99, 28.4, 1], [56.6, -202.6, 5.4, 5, -.99, 26, 1], [112, -162.6, 4.6, 4.4, .75, 19.4, 1],
  [136.6, -127.2, 7.6, 7.4, .1, 14.6, 0], [126.8, 50.2, 12.6, 9.6, .8, 17.2, 1],
];

export function buildKasbah(THREE, { site = null, lite = false } = {}) {
  const K = kit(THREE), S = stage(THREE, site), Q = {}, HOT = '*(.3+.3*exp(-abs(y-20.)/14.))', FLOOD = 'vec3(1.,.66,.36)' + HOT;
  S.g.position.y = -Z0;
  // flat pieces with four corners [x, y, n]; texture in metres
  const quad = (bin, a, b, c, d, col = 0xffffff, uv) => { (Q[bin] ??= []).push([a, b, c, d, col, uv]); };
  const flush = bin => {
    const p = [], nn = [], u = [], cc = [], C = new THREE.Color(), A = new THREE.Vector3(), B = new THREE.Vector3();
    for (const [a, b, c, d, col, uv] of Q[bin] || []) {
      C.set(col); A.set(b[0] - a[0], b[1] - a[1], a[2] - b[2]); B.set(d[0] - a[0], d[1] - a[1], a[2] - d[2]); const L = A.length(); const N = A.clone().cross(B).normalize(), flat = Math.abs(N.y) > .7;
      const T = q => uv ? uv(q) : flat ? [q[0], q[2]] : [((q[0] - a[0]) * (b[0] - a[0]) + (q[2] - a[2]) * (b[2] - a[2])) / (L || 1) + a[0] + a[2], q[1]];
      for (const q of [a, b, c, a, c, d]) { p.push(q[0], q[1], -q[2]); nn.push(N.x, N.y, N.z); u.push(...T(q)); cc.push(C.r, C.g, C.b); }
    }
    const g = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', p, 3], ['normal', nn, 3], ['uv', u, 2], ['color', cc, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); delete Q[bin]; return g;
  };
  const tex = (base, rows, cols, size, joint, vary, spots) => canvas(THREE, 512, 512, (g, W, H) => {
    const h = H / rows; g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, W, H);
    for (let j = 0; j < rows; j++) for (let i = 0, s = hash(j, 5); i < cols; i++) { const w = W / cols, x = (i + s) * w % W, k = 1 + (hash(i, j) - .5) * vary, t = 1 + (hash(j, i + 40) - .5) * vary * .5; g.fillStyle = `rgb(${base[0] * k},${base[1] * k * t},${base[2] * k * t * t})`; for (const o of [0, -W]) g.fillRect(x + o, j * h, w - joint, h - joint); }
    for (let i = 0; i < spots; i++) { g.fillStyle = i % 2 ? 'rgba(70,35,12,.12)' : 'rgba(255,232,195,.1)'; g.fillRect(hash(i, 1) * W, hash(i, 2) * H, 2 + hash(i, 3) * 12, 1 + hash(i, 4) * 5); }
  }, size);
  const cut = tex([214, 182, 142], 18, 9, [8, 8], .9, .13, 2200), rubble = tex([200, 164, 125], 34, 22, [8, 8], .6, .2, 3200), plain = tex([250, 247, 240], 4, 3, [6, 6], 0, .03, 0), pave = tex([232, 221, 204], 16, 12, [6, 6], 1.4, .12, 700);
  const stone = S.mat({ map: cut }, FLOOD), wallM = S.mat({ map: rubble, side: THREE.DoubleSide }, FLOOD);

  // --- walls with walkway, parapet and pointed merlons
  const merl = [], T = .95, cap = (x, y, n, r, s = .86) => merl.push([x, y, -n, s, s, r]);
  const row = (a, b, step = 1.5) => { const L = Math.hypot(b[0] - a[0], b[2] - a[2]), k = Math.max(1, Math.round(L / step)), r = Math.atan2(b[2] - a[2], b[0] - a[0]); for (let i = 0; i < k; i++) { const f = (i + .5) / k; cap(mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f), r); } };
  const foot = (x, n) => Math.min(dem(x, n), dem(x + 5, n), dem(x - 5, n), dem(x, n + 5), dem(x, n - 5)) - 3;
  for (const w of WALLS) for (let i = 0; i + 1 < w.length; i++) {
    const [x0, n0, t0] = w[i], [x1, n1, t1] = w[i + 1], L = Math.hypot(x1 - x0, n1 - n0), ex = (x1 - x0) / L, en = (n1 - n0) / L, nx = -en * T, nn = ex * T, k = Math.max(1, Math.round(L / 12)), P0 = (f, s, y) => [mix(x0, x1, f) + nx * s, y, mix(n0, n1, f) + nn * s], out = [-1, 1].find(s => { const q = P0(.5, s * 4, 0); return !inside(TOWN, q[0], q[2]) && !inside(GARDEN, q[0], q[2]); }) || -1, river = x0 > 90 && n0 > -127, P = (f, s, y) => P0(f, river && s === out ? s * 2.4 : s, y);   // the mapped houses lean over the river wall, so it is thicker there
    for (let j = 0; j < k; j++) { const f = j / k, g = (j + 1) / k, ya = mix(t0, t1, f), yb = mix(t0, t1, g), za = foot(...P(f, 0, 0).filter((_, q) => q !== 1)), zb = foot(...P(g, 0, 0).filter((_, q) => q !== 1)), tint = [0xffffff, 0xf3e6d8, 0xffeedd][hash(j, x0) * 3 | 0];
      quad('wall', P(f, -1, za), P(g, -1, zb), P(g, -1, yb), P(f, -1, ya), tint); quad('wall', P(g, 1, zb), P(f, 1, za), P(f, 1, ya), P(g, 1, yb), tint); quad('wall', P(f, -1, ya), P(g, -1, yb), P(g, 1, yb), P(f, 1, ya), 0xe6d6c4); }
    const e = out * (river ? 1.9 : .72); row(P0(0, e, t0), P0(1, e, t1));
  }
  for (const w of WALLS) for (const [x, n, t] of w) if (x > 90 && n > -127 && n < 125) { const z = foot(x, n), c = Array.from({ length: 9 }, (_, i) => [x + Math.cos(i / 8 * TAU) * 2.36, n + Math.sin(i / 8 * TAU) * 2.36]); for (let i = 0; i < 8; i++) quad('wall', [c[i][0], z, c[i][1]], [c[i + 1][0], z, c[i + 1][1]], [c[i + 1][0], t - .02, c[i + 1][1]], [c[i][0], t - .02, c[i][1]]), quad('wall', [c[i][0], t - .02, c[i][1]], [c[i + 1][0], t - .02, c[i + 1][1]], [x, t - .02, n], [x, t - .02, n], 0xe6d6c4); }
  const tower = ([x, n, w, d, r, top, m]) => {
    const c = Math.cos(r), s = Math.sin(r), P = (i, j) => [x + i * w / 2 * c - j * d / 2 * s, n + i * w / 2 * s + j * d / 2 * c], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]], z = foot(x, n) - 1;
    q.forEach((a, i) => { const b = q[(i + 1) % 4], A = P(...a), B = P(...b), g = 1.05, A2 = P(a[0] * g, a[1] * g), B2 = P(b[0] * g, b[1] * g); quad('wall', [A2[0], z, A2[1]], [B2[0], z, B2[1]], [B[0], top, B[1]], [A[0], top, A[1]], i % 2 ? 0xffffff : 0xf6eadd); if (m) row([mix(A[0], x, .06), top, mix(A[1], n, .06)], [mix(B[0], x, .06), top, mix(B[1], n, .06)], 1.55); });
    const R = q.map(a => P(...a)); quad('wall', ...R.map(p => [p[0], top, p[1]]), 0xe0d0be);
  };
  TOWERS.forEach(tower);
  // small openings and doors on a face: position, direction the face looks to (angle from east), size
  const at = (x, n, a, y = 0) => ({ x, y, z: -n, ry: a + Math.PI / 2 }), hole = (x, y, n, a, w, h, c = 0x2a1a10) => K.put('dark', K.plate(arch(0, w, 0, h - w * .55, .56), [], .06), { ...at(x, n, a, y), c });
  const door = (x, y, n, a, w, h, leaf = 0x4a2f1c) => { hole(x, y, n, a, w, h, leaf); K.put('stone', K.plate(rect(-w * .85, 0, w * .85, h + w * .42), [arch(0, w, .02, h - w * .55, .56)], .35), at(x + Math.cos(a) * .3, n + Math.sin(a) * .3, a, y)); K.put('stone', K.box(w * 1.8, .22, .6), { ...at(x + Math.cos(a) * .2, n + Math.sin(a) * .2, a, y + h + w * .42), c: 0xf4e2cc }); };
  const side = Math.atan2(-38, -47) ;   // the garden wall looks south-west
  for (const f of [-1.6, 1.6]) hole(14.2 - 4.1 * .784 + f * .62, 31.6, -121.4 - 4.1 * .62 - f * .784 * -1, side + .02, 1.2, 1.9);
  door(12.8, dem(11, -133) - .4, -135.4, -2.57, 2.6, 5, 0x3a2415);

  // --- polygonal bastion with its low dome beside the gate, and the octagonal tower at the garden's southern corner
  const poly = (x, n, r, top, sides, turn, z) => { for (let i = 0; i < sides; i++) { const a = turn + i / sides * TAU, b = turn + (i + 1) / sides * TAU, p = (t, k) => [x + Math.cos(t) * k, n + Math.sin(t) * k], A = p(a, r * 1.03), B = p(b, r * 1.03), C = p(b, r), D = p(a, r); quad('wall', [A[0], z, A[1]], [B[0], z, B[1]], [C[0], top, C[1]], [D[0], top, D[1]], i % 2 ? 0xffffff : 0xf4e8da); quad('wall', [D[0], top, D[1]], [C[0], top, C[1]], [x, top, n], [x, top, n], 0xe0d0be); } };
  poly(-15.2, -91.2, 5.3, 31.2, 8, .4, 18); K.put('stone', new THREE.SphereGeometry(4.6, 18, 6, 0, TAU, 0, Math.PI / 2).scale(1, .42, 1), { x: -15.2, y: 31.1, z: 91.2, c: 0xf0dcc4 });
  for (const y of [22.6, 27, 31]) K.put('stone', K.lathe([[5.3, 0], [5.55, .08], [5.55, .26], [5.3, .34]], 8).rotateY(-.4 + Math.PI / 8 * 5), { x: -15.2, y, z: 91.2, c: 0xe9d3ba }); for (const i of [3, 4, 5, 6]) { const a = .4 + (i + .5) / 8 * TAU, r = 5.3 * Math.cos(Math.PI / 8) + .06; hole(-15.2 + Math.cos(a) * r, 28, -91.2 + Math.sin(a) * r, a, 1.15, 1.8); }
  poly(80, -235.2, 5.2, 24.4, 8, .39, 8); for (let i = 0; i < 8; i++) { const p = t => [80 + Math.cos(t) * 4.8, 24.4, -235.2 + Math.sin(t) * 4.8]; row(p(.39 + i / 8 * TAU), p(.39 + (i + 1) / 8 * TAU)); }

  // --- the great block above the riverside square, its lower neighbour, and the slim round turret
  const block = (x, n, w, d, r, z, top, c = 0xffffff) => { const co = Math.cos(r), si = Math.sin(r), P = (i, j) => [x + i * w / 2 * co - j * d / 2 * si, n + i * w / 2 * si + j * d / 2 * co], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(a => P(...a)); q.forEach((A, i) => { const B = q[(i + 1) % 4]; quad('cut', [A[0], z, A[1]], [B[0], z, B[1]], [B[0], top, B[1]], [A[0], top, A[1]], c); row([mix(A[0], x, .05), top, mix(A[1], n, .05)], [mix(B[0], x, .05), top, mix(B[1], n, .05)], 1.25); }); quad('cut', ...q.map(p => [p[0], top, p[1]]), 0xe6d6c2); return P; };
  { const r = .644, a = r - Math.PI / 2, F = block(122.9, -212.3, 15.6, 13.2, r, 3, 21.4), G = block(109, -222.4, 13.6, 15, r, 4, 19.4, 0xf6e4d0), f = (P, i) => { const [x, n] = P(i, -1); return [x + Math.cos(a) * .06, n + Math.sin(a) * .06]; }, z = Math.max(dem(120, -224), dem(134, -215), dem(127, -220)) + .1, pale = 0xf2ddc4;
    const pl = (P, i, y, w, h, c) => { const [x, n] = f(P, i); K.put('plaster', K.plate(Array.from({ length: 26 }, (_, k) => { const t = k / 26 * TAU, q = .86 + .14 * hash(k, w); return [Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** .5 * w / 2 * q, Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** .5 * h / 2 * q]; }), [], .03), { ...at(x, n, a, y), c }); };
    const h = 7.6; pl(F, -.05, h + 6.6, 8.6, 5.4, pale); pl(F, -.45, h + 12.4, 5.4, 1.7, pale); pl(F, .5, h + 12.4, 5, 1.7, pale);
    for (const y of [h + 3, h + 8.9, h + 11.4]) { const [x, n] = f(F, 0); K.put('stone', K.box(15.8, .16, .3), at(x, n, a, y)); }
    for (const i of [-.3, .3]) { const [x, n] = f(F, i); door(x, h + 9.2, n, a, 1.15, 1.6, 0x1f1510); K.put('stone', new THREE.CylinderGeometry(.16, .22, 1.7, 8).rotateX(Math.PI / 2 - .2).translate(0, 0, .8), { ...at(x, n, a, h + 9.7), c: 0x35302c }); } { const [x, n] = f(F, 0); door(x, z, n, a, 1.9, 2.8); } { const [x, n] = f(G, 0); door(x, z, n, a, 1.9, 2.9); } { const [x, n] = f(G, 0); door(x, h + 6, n, a, 1.3, 1.6, 0x1f1510); }
    K.put('plaster', K.lathe([[2.3, 2], [2.1, 18.4], [2.35, 18.6], [2.35, 18.9], [2, 19], [1.7, 20.2], [.5, 21], [.35, 22], [0, 22.6]], 16), { x: 116.4, z: 160.4, c: 0xd9a57a }); for (const y of [13, 15.6]) hole(118.6, y, -161.2, -.45, .5, .9); }

  // --- Bab Oudaia, built round its own axis: z towards the stairs, width along x
  const G = { x: -45.6, n: -60.9, y: 23.3, r: .676 }, gateAt = (x, y, z, ry = 0) => ({ x: G.x + x * Math.cos(G.r) + z * Math.sin(G.r), y: G.y + y, z: -G.n - (x * Math.sin(G.r) - z * Math.cos(G.r)), ry: G.r + ry });
  const gput = (bin, g, x, y, z, ry = 0, c = 0xffffff) => K.put(bin, g, { ...gateAt(x, y, z, ry), c });
  const shoe = (r, cy, y0, n = 26) => { const a = Math.acos(clamp((y0 - cy) / r, -1, 1)); return circle(r, -a, a, n, cy); }, band = (r0, r1, cy, y0) => [...shoe(r1, cy, y0, 44), ...shoe(r0, cy, y0, 44).reverse()];
  // the carved front: placed with its middle at (px, pz), looking along ry
  const front = (px, pz, ry, k, inner) => {
    const co = Math.cos(ry), si = Math.sin(ry), put = (bin, g, x, y, z, c) => gput(bin, g.scale(k, k, 1), px + x * k * co + z * si, y * k, pz - x * k * si + z * co, ry, c), cy = 3.75, R = 2.17, dr = [[-1.86, 0], [-1.86, 2.35], ...shoe(R, cy, 2.55), [1.86, 2.35], [1.86, 0]], low = 2.62;
    put('stone', K.plate(rect(-4.75, -1, 4.75, 10.9), [dr], 1.5), 0, 0, 0);
    put('stone', K.plate(band(R + .02, 2.94, cy, low - .3), [], .16), 0, 0, .14, 0xf3dcc0);                                          // plain ring of wedge stones
    const N = 27, a1 = Math.acos((low - cy) / 3.02), lob = []; for (let i = 0; i < N; i++) for (const t of [.25, .5, .75, 1]) { const a = -a1 + (i + t) / N * 2 * a1, r = 3.02 + (t === 1 ? 0 : t === .5 ? .34 : .27); lob.push([Math.sin(a) * r, cy + Math.cos(a) * r]); }
    put('stone', K.plate([...shoe(3.47, cy, low, 44), ...lob.reverse()], [], .3), 0, 0, .28, 0xffe9cf);                                // ring of small lobes
    put('dark', K.plate(band(2.95, 3.4, cy, low), [], .04), 0, 0, .05, 0x7a4e2e);
    const net = []; if (!lite) for (const [r, s, o] of [[3.63, .8, 0], [3.86, 1, .5], [4.06, .7, 0]]) { const n = 34, A = Math.acos((low - cy) / r) - .05; for (let i = 0; i < n; i++) { const a = -A + (i + .5 + o * .98) / n * 2 * A; if (a > A) continue; const q = [[0, .13], [.045, .06], [.11, .03], [.11, -.03], [.045, -.06], [0, -.13], [-.045, -.06], [-.11, -.03], [-.11, .03], [-.045, .06]].map(([u, v]) => { const rr = r + v * s * .8, b = a + u * s / r * 1.25; return [Math.sin(b) * rr, cy + Math.cos(b) * rr]; }); net.push(q); } }
    put('dark', K.plate(band(3.4, 4.2, cy, low), [], .04), 0, 0, .07, 0x9a6a42); put('stone', K.plate(band(3.45, 4.2, cy, low), net, .16), 0, 0, .22, 0xffe6ca); put('stone', K.plate(band(4.18, 4.3, cy, low), [], .3), 0, 0, .3, 0xffecd4);
    for (const s of [-1, 1]) {
      put('stone', K.box(.62, 5.5, .22), s * 4.42, 2.62, .1, 0xf1d6b8); put('script', new THREE.PlaneGeometry(.46, 5.3).translate(0, 2.65, 0), s * 4.42, 2.7, .23);
      put('stone', K.box(1.55, 2.6, .34), s * 3.9, 0, .16, 0xf6e0c8);
      for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 2.7; put('stone', new THREE.CapsuleGeometry(.055, .34, 2, 5).translate(0, .28, 0).rotateZ(-a), s * 3.5, 7.18, .14, 0xffeed8); } put('stone', new THREE.TorusGeometry(.56, .05, 5, 18), s * 3.5, 7.2, .14);   // shell
      if (!lite) for (const [x, y, r] of [[2.5, 7.75, .2], [2.9, 7.6, .14], [4, 6.35, .17], [3.95, 5.9, .11], [2.1, 7.88, .1], [3.98, 7.75, .14]]) { put('stone', new THREE.TorusGeometry(r, .045, 4, 12, 5), s * x, y, .1, 0xffe9d0); put('stone', new THREE.TorusGeometry(r * .45, .04, 4, 9), s * x, y, .1, 0xffe9d0); }
      put('stone', K.lathe([[0, 6.6], [.1, 6.7], [.2, 6.9], [.15, 7], [.15, 9], [.2, 9.05], [.32, 9.5], [.32, 9.7], [0, 9.7]], 9), s * 4.62, 0, .32, 0xf6dfc6); put('stone', K.box(.5, .75, .95), s * 4.62, 9.7, .3, 0xecd0b2);
    }
    for (const y of [8.06, 8.98, 10.06]) put('stone', K.box(9.5, .13, .34), 0, y, .14, 0xffe9d0);
    put('script', new THREE.PlaneGeometry(8.7, .72), 0, 8.58, .06); put('stone', K.plate(rect(-4.4, 9.1, 4.4, 10.06), lite ? [] : sebka(-4.35, 4.35, 9.12, 10.04, .62, .3), .16), 0, 0, .18, 0xffe8cc); put('dark', K.plate(rect(-4.4, 9.1, 4.4, 10.06), [], .02), 0, 0, .03, 0x9a6a42);
    put('stone', K.box(9.5, .7, .3), 0, 10.2, .1, 0xf5dcc0); put('leaf', new THREE.PlaneGeometry(4.6, 6.2).translate(0, 3.1, 0), 0, -.1, -.95);
    for (let i = 0; i < 3; i++) put('stone', K.box(9.4 - i * .5, .2, 1.8 - i * .5), 0, -.3 + i * .19, .6, 0xd8c6b0);
  };
  front(0, 17.7, 0, 1); front(8.05, -6, Math.PI / 2, .93, 1);
  gput('stone', K.box(13.9, 12.6, 35.6), 0, -2, -1.7); gput('stone', K.box(13.9, .5, 36.4), 0, 10.6, -1.3, 0, 0xf3dcc2);
  for (const s of [-1, 1]) { gput('stone', K.box(2.5, 13.2, 6), s * 5.72, -2, 16.5); gput('stone', K.box(2.66, .24, 6.1), s * 5.72, 9.7, 16.5, 0, 0xffe6cc); gput('stone', K.box(2.3, .9, 5.8), s * 5.72, 11.2, 16.5, 0, 0xf4dcc2); gput('stone', K.box(1.2, 13, 2.2), 7.4, -2, -6 + s * 5.1); }
  for (const z of [-15, 6, 12]) gput('dark', K.box(.05, 1.2, .3), -6.98, 6, z, 0, 0x2a1a10);
  door(-24.6, 23.2, -77.4, G.r - Math.PI / 2 - Math.PI / 2 - .02, 1.9, 4, 0x2a1a10);
  const wood = canvas(THREE, 256, 384, (g, w, h) => { for (let i = 0; i < 16; i++) { const k = .8 + hash(i, 2) * .4; g.fillStyle = `rgb(${96 * k},${66 * k},${46 * k})`; g.fillRect(i * 16, 0, 16, h); g.fillStyle = 'rgba(20,10,5,.5)'; g.fillRect(i * 16, 0, 1.5, h); } g.fillStyle = '#1d120b'; g.fillRect(w / 2 - 2, 0, 4, h); g.strokeStyle = '#24160d'; g.lineWidth = 2; g.strokeRect(150, 290, 46, 90); g.fillStyle = '#20140c'; for (let j = 0; j < 8; j++) for (const o of [0, 11]) for (let i = 0; i < 25; i++) { g.beginPath(); g.arc(6 + i * 10.3, 14 + j * 50 + o, 2, 0, 7); g.fill(); } for (const x of [116, 140]) for (let j = 0; j < 38; j++) { g.beginPath(); g.arc(x, 5 + j * 10, 2, 0, 7); g.fill(); } });
  // an invented pattern of upright strokes and leaves in place of the carved inscription
  const script = canvas(THREE, 512, 64, (g, w, h) => { g.fillStyle = '#c99a6b'; g.fillRect(0, 0, w, h); for (const [c, o] of [['#7d5232', 0], ['#efcfa8', -2]]) { g.strokeStyle = c; g.lineWidth = 5; for (let i = 0; i < 21; i++) { const x = i * 24.4 + 8, t = 8 + hash(i, 3) * 18; g.beginPath(); g.moveTo(x + o, 54 + o); g.lineTo(x + o, t + o); g.lineTo(x + 6 + o, t + 5 + o); g.moveTo(x + o, 54 + o); g.lineTo(x + 15 + o, 54 + o); g.stroke(); g.beginPath(); g.arc(x + 14 + o, 26 + hash(i, 5) * 14 + o, 4.5, 0, 5); g.stroke(); } } });

  // --- the stepped ramp up to the gate, its kerbs, lawn, palms and lamps
  const A = [-29, -83.5], B = [1.4, -131], N = 26, dir = Math.atan2(B[1] - A[1], B[0] - A[0]), up = dem(A[0], A[1]) + .1, dn = dem(B[0], B[1]) + .25;
  for (let i = 0; i < N; i++) { const f = (i + .5) / N, w = mix(9.5, 14.5, f), L = Math.hypot(B[0] - A[0], B[1] - A[1]) / N, x = mix(A[0], B[0], f), n = mix(A[1], B[1], f), y = mix(up, dn, i / (N - 1)); K.put('pave', K.box(L + .03, 3, w), { x, y: y - 3, z: -n, ry: dir, c: i % 2 ? 0xffffff : 0xf0e8dd }); K.put('pave', K.box(.1, .06, w), { x: x + Math.cos(dir) * (L / 2 - .02), y: y - .02, z: -(n + Math.sin(dir) * (L / 2 - .02)), ry: dir, c: 0x9a8f82 }); for (const s of [-1, 1]) K.put('stone', K.box(L + .05, 3.5, .5), { x: x - Math.sin(dir) * s * (w / 2 + .2), y: y - 2.9, z: -(n + Math.cos(dir) * s * (w / 2 + .2)), ry: dir, c: 0xe8bd96 }); }
  const posts = [], fan = [], off = (f, s, d) => { const w = mix(9.5, 14.5, f) / 2 + d; return [mix(A[0], B[0], f) - Math.sin(dir) * s * w, mix(A[1], B[1], f) + Math.cos(dir) * s * w]; };
  for (const [f, s] of [[.05, -1], [.3, -1], [.55, -1], [.8, -1], [.15, 1], [.5, 1], [.9, 1]]) posts.push(off(f, s, 1)); for (const f of [.18, .36, .5, .64, .8, .97]) fan.push([...off(f, -1, 2.6), 1.05]); for (const f of [.3, .46, .8]) fan.push([...off(f, 1, 2.6), .9]);
  for (const [px, py] of [[560, 425], [485, 505], [515, 505], [530, 555], [565, 530], [570, 570], [620, 555], [615, 625], [665, 635], [695, 650], [690, 675], [705, 690]]) fan.push([(px - 756) * .1875, -88.8 - (py - 386) * .1875, .95]);
  for (const [x, n] of [[128, -224], [138, -214], [126, -180], [136, -168], [146, -190], [142, -150]]) posts.push([x, n]);
  for (const l of [posts, fan]) l.splice(0, 1e3, ...l.filter(p => Math.hypot(p[0] + 15.2, p[1] + 91.2) > 7.6));   // not inside the bastion
  const LP = posts.map(([x, n]) => [x, dem(x, n) + .1, -n, 1, 1]); S.many(K.lathe([[0, 0], [.3, 0], [.3, .25], [.18, .4], [.16, .9], [.08, 1.1], [.06, 4.2], [0, 4.2]], 8), S.mat({ vertexColors: false, color: 0x1f4037, roughness: .6 }), 'lamp-posts', LP);
  for (const [x, y, z] of LP) for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .4; K.put('iron', K.box(.6, .06, .06).translate(.3, 0, 0), { x, y: y + 3.7, z, ry: a }); K.put('bulb', new THREE.CylinderGeometry(.2, .11, .42, 6), { x: x + Math.cos(a) * .6, y: y + 4, z: z - Math.sin(a) * .6 }); }
  // fan palms: bare trunk, round crown
  K.put('fan', K.lathe([[0, -1], [.34, -1], [.24, .8], [.19, 9], [0, 9]], 7), { c: 0x7d6a55 }); K.put('fan', new THREE.SphereGeometry(.7, 7, 5).scale(1, 1.5, 1), { y: 8.5, c: 0x86704f });
  for (let i = 0; i < (lite ? 14 : 38); i++) { const a = i * 2.4, e = -.55 + 1.75 * hash(i, 4), g = new THREE.CircleGeometry(.85, 6, .5, TAU - 1).rotateX(-1.2).translate(1.5, 0, 0).rotateZ(e); K.put('fan', g, { y: 9.3, ry: a, c: i % 3 ? 0x4c6a32 : 0x5e7c3d }); const s = K.box(1.1, .04, .05).translate(.6, 0, 0).rotateZ(e); K.put('fan', s, { y: 9.3, ry: a, c: 0x77854a }); }
  const green = S.mat({ side: THREE.DoubleSide }, 'vec3(1.,.8,.5)*.14'); S.many(K.done('fan'), green, 'fan-palms', fan.map(([x, n, s], i) => { const k = s * (.85 + hash(i, 9) * .3); return [x, dem(x, n), -n, k, k * 1.05, hash(i) * TAU]; }), 1);

  // --- draped surfaces: lanes between the houses, the square inside the gate
  const drape = (bin, ring, st, lift, H, c = 0xffffff) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, n] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, n); y1 = Math.max(y1, n); } const M = new Map(), h = (x, n) => { const k = x + '_' + n; if (!M.has(k)) M.set(k, H(x, n) + lift); return M.get(k); }; for (let x = Math.floor(x0 / st) * st; x < x1; x += st) for (let n = Math.floor(y0 / st) * st; n < y1; n += st) if ([0, st].every(a => [0, st].every(b => inside(ring, x + a, n + b)))) quad(bin, [x, h(x, n), n], [x + st, h(x + st, n), n], [x + st, h(x + st, n + st), n + st], [x, h(x, n + st), n + st], c); };
  const ledge = (x, n) => Math.max(dem(x, n), floor(x, n) === TERRACE ? 0 : floor(x, n)); drape('pave', TOWN.filter((_, i) => i !== 4 && i !== 5), 2.5, .5, ledge);

  // --- semaphore terrace with its low signal house and the tower on the corner
  { const s = new THREE.Shape(SEMA.map(([x, n]) => new THREE.Vector2(x, n))), g = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); K.put('terrace', g, { y: TERRACE, c: 0xffffff }); for (let i = 0; i < SEMA.length; i++) { const a = SEMA[i], b = SEMA[(i + 1) % SEMA.length]; quad('wall', [a[0], 6, a[1]], [b[0], 6, b[1]], [b[0], TERRACE, b[1]], [a[0], TERRACE, a[1]]); quad('wall', [b[0], 6, b[1]], [a[0], 6, a[1]], [a[0], TERRACE, a[1]], [b[0], TERRACE, b[1]]); }
    tower([115.6, 121.4, 8, 7.4, -.86, 23.8, 0]); const a = -.86 - Math.PI / 2; for (const i of [-1.6, 1.6]) hole(115.6 + Math.cos(a) * 3.76 + Math.cos(-.86) * i, 21.6, 121.4 + Math.sin(a) * 3.76 + Math.sin(-.86) * i, a, .9, 1.4); K.put('stone', new THREE.CylinderGeometry(3.9, 3.9, 7.2, 14, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(1, .25, 1), { x: 115.6, y: 23.7, z: -121.4, ry: -.86 }); }

  // --- batteries below the terrace: long house, cannon platform with sentry turrets, round bastion
  const plat = (ring, z, y, m) => { ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; quad('wall', [a[0], z, a[1]], [b[0], z, b[1]], [b[0], y + (m ? 1 : 0), b[1]], [a[0], y + (m ? 1 : 0), a[1]]); quad('wall', [b[0], z, b[1]], [a[0], z, a[1]], [a[0], y + (m ? 1 : 0), a[1]], [b[0], y + (m ? 1 : 0), b[1]]); if (m && Math.hypot(a[0] - b[0], a[1] - b[1]) > 3) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(L / 3)), r = Math.atan2(b[1] - a[1], b[0] - a[0]); for (let j = 0; j < k; j++) { const f = (j + .5) / k; K.put('stone', K.box(1.8, 1.1, .7), { x: mix(a[0], b[0], f), y: y + 1, z: -mix(a[1], b[1], f), ry: r }); } } }); const g = new THREE.ShapeGeometry(new THREE.Shape(ring.map(p => new THREE.Vector2(...p)))).rotateX(-Math.PI / 2); K.put('terrace', g, { y, c: 0xe6c8a8 }); };
  const low = [[95.9, 154], [109, 143], [110.9, 142], [110.9, 164.4], [107, 175.6], [97.8, 178.4], [92, 174], [91.4, 158.7]]; plat(low, -1, 7.4, 1);
  for (const [x, n] of [[110.9, 142.4], [110.9, 164.4], [107, 175.8]]) K.put('stone', K.lathe([[0, -1.6], [.5, -.9], [.95, 0], [.95, 2.3], [1.15, 2.4], [1.1, 2.6], [.6, 3.3], [.15, 3.6], [.12, 4], [0, 4.1]], 10), { x: x + .5, y: 8.2, z: -n, c: 0xefd8bc });
  for (const n of [150, 157, 169]) { K.put('iron', new THREE.CylinderGeometry(.16, .27, 2.6, 9).rotateZ(-Math.PI / 2 - .06), { x: 108.6, y: 8.5, z: -n }); K.put('stone', K.box(1.5, .7, .8), { x: 107.8, y: 7.4, z: -n, c: 0x8a5f3c }); }
  { const c = Array.from({ length: 18 }, (_, i) => [111.5 + Math.cos(i / 18 * TAU) * 8.6, 191 + Math.sin(i / 18 * TAU) * 8.6]); plat(c, -2, 4.4, 1); }
  { const r = .516, co = Math.cos(r), si = Math.sin(r), q = [[-21.5, -7.5], [21.5, -7.5], [21.5, 7.5], [-21.5, 7.5]].map(([i, j]) => [49 + i * co - j * si, 188 + i * si + j * co]); q.forEach((a, i) => { const b = q[(i + 1) % 4]; quad('wall', [a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], 11.4, b[1]], [a[0], 11.4, a[1]]); row([a[0], 11.4, a[1]], [b[0], 11.4, b[1]], 2.4); }); quad('wall', ...q.map(p => [p[0], 11.2, p[1]]), 0xf0dfcb); }

  // --- old mosque's minaret: square stone tower, blind arches, crown of merlons, small lantern
  { const [x, n, z, , w, r] = MINARET, h = 21.4, q = (bin, g, y, c, ry = 0, d = 0) => K.put(bin, g, { x: x + Math.sin(r + ry) * d, y: z + y, z: -(n - Math.cos(r + ry) * d), ry: r + ry, c }), pale = 0xffe2bd;
    q('stone', K.box(w, h + 3, w), -3, pale); for (let f = 0; f < 4; f++) { const a = f * Math.PI / 2; for (const [y, k] of [[8.2, 1], [14, 2]]) { q('stone', K.plate(rect(-1.7, 0, 1.7, 4.6), k === 1 ? [arch(0, 2.2, .3, 2.5, .62, lite ? 0 : 6, .95)] : [-.82, .82].map(c => arch(c, 1.3, .3, 2.9, .66, lite ? 0 : 4, .9)), .16), y, 0xffeccf, a, w / 2 + .15); q('dark', K.box(.42, 1.5, .06), y + 1.2, 0x3a2416, a, w / 2 + .03); } q('stone', K.plate(rect(-1.9, 0, 1.9, 1.4), lite ? [] : sebka(-1.85, 1.85, .05, 1.35, .62, .42), .14), 19.3, 0xffeccf, a, w / 2 + .13); q('tile', K.box(w, .42, .06), 20.85, 0xffffff, a, w / 2 + .04); }
    q('stone', K.box(w + .36, .24, w + .36), h, 0xffeed4); const c = Math.cos(r), s = Math.sin(r); for (let i = 0; i < 12; i++) { const u = (i % 3 - 1) * 1.35, v = w / 2 - .25, [a, b] = [[u, v], [v, u], [u, -v], [-v, u]][i / 3 | 0]; cap(x + a * c - b * s, z + h + .2, n + a * s + b * c, r + (i / 3 | 0) % 2 * Math.PI / 2, .9); }
    q('stone', K.box(1.9, 3.1, 1.9), h, pale); q('stone', K.box(2.1, .2, 2.1), h + 3.1, 0xffeed4); K.put('stone', new THREE.SphereGeometry(.95, 12, 7), { x, y: z + h + 3.4, z: -n, c: 0xffeed4 }); K.put('gold', K.lathe([[0, 0], [.06, 0], [.06, .5], [.24, .75], [.06, 1], [.17, 1.25], [.05, 1.45], [.1, 1.6], [.02, 2.1], [0, 2.1]], 8), { x, y: z + h + 4.2, z: -n }); }

  // --- museum in the garden: main pavilion with a white covered court, side wings, a green pyramid roof
  { const r = .68, X = (u, v) => [47 + u * Math.cos(r) - v * Math.sin(r), -125.6 + u * Math.sin(r) + v * Math.cos(r)], y = 17.4, box = (u, v, w, d, h, c = 0xf3dcc0, bin = 'plaster', y0 = y - 4) => { const [x, n] = X(u, v); K.put(bin, K.box(w, h + y - y0, d), { x, y: y0, z: -n, ry: r, c }); return [x, n]; }, crown = (u, v, w, d, h) => { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => X(u + i * w / 2, v + j * d / 2)); q.forEach((a, i) => { const b = q[(i + 1) % 4]; row([a[0], y + h, a[1]], [b[0], y + h, b[1]], 1.5); }); };
    box(0, 0, 18, 21, 7.4); box(0, -3, 14, 12, 8.3, 0xffffff); box(-1, 14.4, 25, 5, 4.6); box(12.5, 9, 6.4, 15, 4.8); crown(12.5, 9, 6, 14.6, 4.8); box(-15.2, 1.5, 11.4, 5, 4.4); box(-18.4, -9, 5.4, 15, 4.4, 0xf0d3b2); box(-12.6, -5, 6.8, .4, 3.4); box(-12.6, -9.8, 7, .4, 2.6);
    // the tall stone tower: small windows on every floor, green tiled roof
    const [tx, tn] = box(-10.6, 8.6, 5.6, 5.6, 17.2, 0xffe6c4, 'stone'), th = r + Math.PI / 2; for (const h of [5.4, 9.2, 12.8]) K.put('stone', K.box(5.75, .16, 5.75), { x: tx, y: y + h, z: -tn, ry: r, c: 0xf0d2ab }); for (let f = 0; f < 4; f++) { const a = th + f * Math.PI / 2; for (const [u, h, w] of [[0, 4, .8], [0, 7, .9], [-1.2, 7.3, .55], [1.2, 7.3, .55], [0, 10.8, .85], [0, 14.4, .85]]) hole(tx + Math.cos(a) * 2.82 - Math.sin(a) * u, y + h, tn + Math.sin(a) * 2.82 + Math.cos(a) * u, a, w, w * 1.25); } K.put('green', new THREE.ConeGeometry(4.3, 2.3, 4).rotateY(Math.PI / 4), { x: tx, y: y + 18.35, z: -tn, ry: r });
    const [gx, gn] = X(-18.4, -13.6); K.put('green', new THREE.ConeGeometry(4, 2.4, 4).rotateY(Math.PI / 4), { x: gx, y: y + 5.6, z: -gn, ry: r }); { const [x, n] = X(-12.6, -7.4); K.put('water', K.box(5.4, .1, 3.6), { x, y: y + .3, z: -n, ry: r }); }
    const fa = r - Math.PI / 2; for (const u of [-6, -3, 0, 3, 6]) { const [x, n] = X(u, -10.56); door(x, y - 1.6, n, fa, 1.7, u ? 3.3 : 4.2, u ? 0x3a2a1e : 0x53351f); } for (const v of [-7, -3, 1]) { const [x, n] = X(9.06, v); hole(x, y + 2.6, n, r, 1, 1.8); } }

  // --- Andalusian garden on its mapped plan (beds © OpenStreetMap contributors, half metres): pebble paths, clipped hedges, two basins joined by water channels, flowers, cypresses, palms
  const BEDS = '91 325 99 333 130 307 135 304 127 295|165 339 151 322 137 332 152 350|150 392 165 411 172 405 170 402 172 401 159 384|131 371 145 388 164 373 150 356|188 394 205 414 218 403 202 383|168 307 155 318 184 351 190 351 199 343|192 362 205 377 218 366 202 347 192 355|115 351 129 369 148 354 134 336|206 379 222 398 232 390 222 378 225 375 219 368|179 406 192 422 200 416 185 397 179 402 181 405|167 412 182 431 190 424 177 408 175 409 174 407|180 279 183 283 188 280 184 275|183 396 168 377 160 383 174 399 175 398 177 400|181 438 173 427 165 433 179 453 194 443 211 431 204 421|209 417 217 428 225 422 246 408 238 395|150 234 145 238 161 256 165 252|196 290 189 296 195 302 191 305 186 299 176 307 210 349 223 336 229 329 224 324|105 340 109 346 141 319 136 314|136 314 130 307 99 333 105 340|92 298 78 309 88 321 102 310|63 298 59 302 75 322 80 318|58 280 60 282 75 269 74 267|141 242 118 262 123 267 117 273 127 285 131 282 136 287 156 270 161 265|114 298 123 290 118 284 113 288 114 292 114 294 113 296|112 277 107 281 113 288 118 284|73 283 69 286 73 291 77 287|79 278 75 281 79 286 83 282|68 277 64 280 68 285 72 282|74 271 70 275 74 280 78 277|151 308 164 297 156 287 143 298|173 289 156 270 136 287 131 291 140 301 143 298 156 287 164 297|147 394 142 398 162 429 170 423|180 365 171 373 186 392 200 381 187 365|153 352 168 369 177 361 178 354 167 341'.split('|').map(s => { const v = s.split(' '), p = []; for (let i = 0; i < v.length; i += 2) p.push([v[i] / 2, -v[i + 1] / 2]); return p; });
  const bush = [], date = [], flower0 = [], soil = (x, n) => dem(x, n);
  { drape('path', GARDEN, 1.25, .4, soil);
    const up = (p, d = .62) => [p[0], soil(p[0], p[1]) + d, p[1]], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], cut3 = (a, b, c, k) => { if (k) { const d = mid(a, b), e = mid(b, c), f = mid(c, a); cut3(a, d, f, k - 1); cut3(d, b, e, k - 1); cut3(f, e, c, k - 1); cut3(d, e, f, k - 1); } else { const q = [a, b, c].map(p => up(p)); quad('lawn', ...q, q[2]); } };
    BEDS.forEach((bed, j) => {
      for (const t of THREE.ShapeUtils.triangulateShape(bed.map(p => new THREE.Vector2(...p)), [])) cut3(...t.map(i => bed[i]), 2);
      bed.forEach((a, i) => { const b = bed[(i + 1) % bed.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.ceil(L / 3), r = Math.atan2(b[1] - a[1], b[0] - a[0]); for (let q = 0; q < k; q++) { const f = (q + .5) / k, x = mix(a[0], b[0], f) - Math.sin(r) * .32, n = mix(a[1], b[1], f) + Math.cos(r) * .32; K.put('hedge', K.box(L / k + .1, .75, .55), { x, y: soil(x, n) + .45, z: -n, ry: r, c: hash(q, i + j) > .5 ? 0x4c6f33 : 0x567a39 }); } });
      const xs = bed.map(p => p[0]), ns = bed.map(p => p[1]), x0 = Math.min(...xs), n0 = Math.min(...ns), w = Math.max(...xs) - x0, d = Math.max(...ns) - n0, all = [];
      for (let i = 0, m = w * d * (lite ? .3 : 1); i < m; i++) { const x = x0 + hash(i, j) * w, n = n0 + hash(i, j + 50) * d, k = hash(i, j + 90), y = soil(x, n), clear = r => [[r, 0], [-r, 0], [0, r], [0, -r]].every(([a, b]) => inside(bed, x + a, n + b)) && all.every(p => Math.hypot(p[0] - x, p[1] - n) > r + p[2]); if (homes.some(h => inside(h.rings[0], x, n))) continue;
        if (k < .16 && clear(1.3)) { all.push([x, n, 1.5]); if (k < .02) date.push([x, y, -n, 1.1]); else if (k < .07) bush.push([x, y + 4, -n, .85, 4.2, k * 99, [.04, .08, .032]]); else { const s = 1.4 + hash(i, j + 4) * 1.5; bush.push([x, y + 2.1 + s * .8, -n, s, s * .85, k * 99, [.05 + k * .3, .11 + k * .3, .03]]); K.put('iron', K.box(.26, 3.4, .26), { x, y: y - .4, z: -n, c: 0x6d543c }); } }
        else if (clear(.6)) flower0.push([x, y + .85, -n, .3 + k * .24, .24 + k * .14, k * 50, k < .45 ? [.62, .62, .52] : k < .72 ? [.3, .25, .55] : [.09, .19, .05]]); } });
    const strip = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.ceil(L / 3), r = Math.atan2(b[1] - a[1], b[0] - a[0]); for (let i = 0; i < k; i++) for (const [w, bin, h] of [[1.1, 'plaster', .1], [.34, 'water', .13]]) { const f = (i + .5) / k, x = mix(a[0], b[0], f), n = mix(a[1], b[1], f); K.put(bin, K.box(L / k + .05, h, w), { x, y: soil(x, n) + .5, z: -n, ry: r }); } }; strip([86.6, -200.2], [79.2, -191.2]); strip([88.6, -175.2], [77.2, -161.2]); strip([94.6, -181.6], [110, -199.6]);
    { const [x, n] = [88.2, -202], y = soil(x, n) + .4; K.put('plaster', K.lathe([[0, 0], [2.5, 0], [2.5, .5], [2.05, .5], [2.05, .3], [0, .3]], 8), { x, y, z: -n, c: 0xf0dcc0 }); K.put('plaster', K.lathe([[0, 0], [.4, 0], [.24, .3], [.24, .7], [.8, .9], [.95, 1.3], [.85, 1.3], [0, 1.2]], 12), { x, y: y + .3, z: -n, c: 0xb7a88c }); K.put('water', new THREE.CylinderGeometry(2.1, 2.1, .04, 8), { x, y: y + .4, z: -n }); }
    { const [x, n] = [92, -179], y = soil(x, n) + .4; for (const [w, h, c] of [[4.4, .22, 0xe9c49a], [3.7, .24, 0xcfae84]]) K.put('plaster', K.box(w, h, w), { x, y, z: -n, ry: .72, c }); K.put('plaster', K.lathe([[0, 0], [1.3, 0], [1.6, .55], [1.45, .6], [1.3, .45], [0, .45]], 20), { x, y: y + .1, z: -n, c: 0xf0dcc0 }); K.put('water', new THREE.CylinderGeometry(1.34, 1.34, .04, 20), { x, y: y + .6, z: -n }); } }
  palms(THREE, K, S, date);
  // green slope between the river walls and the water
  for (let i = 0; i < 130; i++) { const f = hash(i, 7), n = -118 + f * 250, e = [[-118, 106], [-100, 101], [-74, 122], [-50, 110], [-20, 116], [30, 120], [52, 134], [70, 114], [122, 121], [135, 112]]; let j = 0; while (j < e.length - 2 && e[j + 1][0] < n) j++; const x = mix(e[j][1], e[j + 1][1], (n - e[j][0]) / (e[j + 1][0] - e[j][0])) + 2.4 + hash(i, 8) * 9, z = dem(x, n); if (z < .8 || inside(low, x, n)) continue; const s = 1.7 + hash(i, 9) * 2; bush.push([x, z + s * .45, -n, s, s * .8, f * 9, [.07 + f * .05, .125 + hash(i, 5) * .06, .04]]); }

  // --- finish what does not depend on the houses
  const crown = new THREE.SphereGeometry(1, lite ? 8 : 12, lite ? 5 : 8), cp = crown.attributes.position; for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), k = 1 + .17 * Math.sin(x * 5 + y * 3) * Math.cos(z * 5 + y * 4); cp.setXYZ(i, x * k, y * k, z * k); } crown.computeVertexNormals();
  S.many(crown, S.mat({ vertexColors: false }, 'vec3(1.,.8,.5)*.16'), 'trees', bush, 1); S.many(new THREE.IcosahedronGeometry(1, lite ? 0 : 1), S.mat({ vertexColors: false }, 'vec3(1.,.8,.5)*.1'), 'flowers', flower0);
  const mg = K.box(.86, 1, .62), tip = new THREE.ConeGeometry(.6, .62, 4).rotateY(Math.PI / 4).scale(1, 1, .74).translate(0, 1.3, 0); K.put('mer', mg); K.put('mer', tip, { c: 0xfff0dc }); S.many(K.done('mer'), wallM, 'merlons', merl, 1);
  S.add(flush('wall'), wallM, 'walls', 1); S.add(flush('cut'), stone, 'blocks', 1); S.add(K.done('stone'), S.mat({ map: cut, side: THREE.DoubleSide }, FLOOD), 'gate', 1); S.add(K.done('dark'), S.mat(), 'openings'); S.add(K.done('leaf'), S.mat({ map: wood }, 'vec3(1.,.7,.4)*.4'), 'gate-doors'); S.add(K.done('script'), S.mat({ map: script }, FLOOD), 'gate-bands');
  S.add(K.done('plaster'), S.mat({ map: plain }, 'vec3(1.,.8,.55)*.34'), 'museum', 1); S.add(K.done('green'), S.mat({ color: 0x2a7d52, roughness: .4 }), 'green-roofs'); S.add(K.done('water'), S.mat({ color: 0x3e8f96, roughness: .12 }), 'basins'); S.add(K.done('gold'), S.mat({ color: 0xd9ad45, roughness: .35, metalness: .5 }), 'finial');
  const zel = canvas(THREE, 128, 64, (g, w, h) => { const c = ['#1f6f8b', '#2a8a5c', '#f2ead8', '#c98f2e']; for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { g.fillStyle = c[(i + j * 3) % 4]; g.fillRect(i * 16, j * 16, 15, 15); } }, [1.2, .6]); S.add(K.done('tile'), S.mat({ map: zel, roughness: .4 }, FLOOD), 'tiles');
  S.add(K.done('hedge'), S.mat({}, 'vec3(1.,.8,.5)*.12'), 'hedges'); S.add(K.done('iron'), S.mat({ color: 0x6b5a4a }), 'iron'); S.lamp(K.done('bulb'), 0xffdf9e, 2.4);
  const over = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 };
  S.add(flush('pave'), S.mat({ map: pave }, 'vec3(1.,.78,.5)*.2'), 'lanes').renderOrder = -1; S.add(K.done('pave'), S.mat({ map: pave }, 'vec3(1.,.78,.5)*.24'), 'steps'); S.add(flush('path'), S.mat({ map: pave, color: 0xe6d8c4 }, 'vec3(1.,.78,.5)*.2'), 'garden-paths').renderOrder = -1.3; S.add(flush('lawn'), S.mat({ color: 0x5d7038, map: plain }), 'garden').renderOrder = -1.2; S.add(K.done('terrace'), S.mat({ map: pave, color: 0xf2e2cc, ...over }, 'vec3(1.,.78,.5)*.22'), 'terrace');

  // --- the houses, dressed from the map's own outlines as soon as those have arrived
  const paint = S.mat({ map: plain, side: THREE.DoubleSide }, 'vec3(1.,.8,.55)*.2'), roofM = S.mat({ map: plain }), ocher = S.mat({ map: cut }, FLOOD);
  let rev = -1, old = [];
  const BLUE = [0x2f6fb8, 0x3f83c6, 0x5a9bd0, 0x2a5fa6], LEAF = [[.02, .1, .36], [.04, .17, .47], [.01, .05, .24], [.16, .07, .025], [.03, .17, .11], [.1, .28, .45]];
  const dress = () => {
    rev = homes.rev; for (const m of old) { S.g.remove(m); m.geometry.dispose(); } old = []; const n0 = S.g.children.length, dl = [], df = [], wf = [], wp = [], wl = [], hood = [], pot = [], lamp = [], flower = [];
    const box = homes.map(h => { const xs = h.rings[0].map(p => p[0]), ns = h.rings[0].map(p => p[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...ns), Math.max(...ns)]; });
    const who = (x, n, me) => { for (let i = 0; i < homes.length; i++) if (i !== me && x > box[i][0] && x < box[i][1] && n > box[i][2] && n < box[i][3] && inside(homes[i].rings[0], x, n)) return homes[i]; };
    homes.forEach((h, me) => {
      const { rings, z, s, kind } = h, top = z + h.h, par = kind === 'mosque' ? .9 : .7, blue = kind === 'house' && s < .7, B = BLUE[s * 97 % 4 | 0], white = kind === 'ochre' ? 0xe9c49a : s > .94 ? 0xf3e0be : s > .8 ? 0xf3efe6 : 0xffffff, skirt = 1.1 + s * .8, bin = 'house', warm = hash(s * 99, 3); let doors = 0;
      rings.forEach((ring, ri) => ring.forEach((p, i) => {
        const q = ring[(i + 1) % ring.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < .3) return; const dx = (q[0] - p[0]) / L, dn = (q[1] - p[1]) / L, nx = dn, nn = -dx, e = .06, a = [p[0] + nx * e - dx * e, p[1] + nn * e - dn * e], b = [q[0] + nx * e + dx * e, q[1] + nn * e + dn * e], mx = (p[0] + q[0]) / 2, mn = (p[1] + q[1]) / 2;
        const nb = ri ? null : who(mx + nx * 1.1, mn + nn * 1.1, me), base = nb ? nb.z + nb.h : -99; if (base > top + par) return; const g = floor(mx + nx, mn + nn) + .5, y0 = Math.max(base, z === TERRACE ? z - .6 : Math.min(z, g) - 2.5), Q4 = (lo, hi, c) => quad(bin, [a[0], lo, a[1]], [b[0], lo, b[1]], [b[0], hi, b[1]], [a[0], hi, a[1]], c), band = g + skirt;
        if (blue && !nb && !ri) { Q4(y0, band, B); Q4(band, top + par, white); } else Q4(y0, top + par, white);
        const t = .22, c = [p[0] - nx * t, p[1] - nn * t], d = [q[0] - nx * t, q[1] - nn * t]; quad(bin, [a[0], top + par, a[1]], [b[0], top + par, b[1]], [d[0], top + par, d[1]], [c[0], top + par, c[1]], white); quad(bin, [d[0], top, d[1]], [c[0], top, c[1]], [c[0], top + par, c[1]], [d[0], top + par, d[1]], white);
        if (lite && ri) return; const ry = Math.atan2(nx, -nn), on = (f, y, sx = 1, sy = 1, col) => [p[0] + dx * L * f + nx * .08, y, -(p[1] + dn * L * f + nn * .08), sx, sy, ry, col]; let taken = -1;
        if (!nb && !ri && L > 2.4 && doors < 2 && hash(mx, mn) < .55) { doors++; taken = .25 + hash(mn, mx) * .5; const c = LEAF[hash(mx, 5) * 6 | 0], f = kind === 'mosque' ? 1.35 : .92 + hash(mn, 4) * .16; dl.push(on(taken, g, f, f, c)); df.push(on(taken, g, f, f, hash(mx, 8) < .5 ? [1, .93, .8] : [.93, .8, .62])); if (hash(mx, 9) < .35) hood.push(on(taken, g + 2.75 * f, 1, 1)); if (hash(mn, 9) < .5) lamp.push(on(clamp(taken + 1.1 / L, 0, 1), g + 2.5)); if (hash(mx, 11) < .55) for (const o of [-1.05, 1.05, 1.55]) if (hash(mx, o) < .7) { const f2 = taken + o / L; if (f2 > .05 && f2 < .95) { const r = on(f2, g, .8 + hash(o, mx) * .5, .8 + hash(mx, o) * .7); r[0] += nx * .3; r[2] -= nn * .3; pot.push(r); } } }
        if (!nb && !ri && L > 4 && hash(mx, 21) < .13) { const k = [[.62, .03, .22], [.5, .04, .33], [.8, .16, .04]][hash(mx, 22) * 3 | 0]; for (let j = 0; j < 22; j++) { const d = hash(mx, j), r = on(.72 + (hash(j, mx) - .5) * 2.4 * (1.1 - d) / L, top + .7 - d * 3.4, .2 + hash(j, 2) * .3, .16 + hash(j, 3) * .22, j % 3 ? k : [.06, .14, .04]); r[0] += nx * .2; r[2] -= nn * .2; flower.push(r); } }
        const fl = Math.max(1, Math.floor((top - g) / 2.9)), k = Math.floor(L / 2.5); for (let f = 0; f < fl; f++) for (let j = 0; j < k; j++) { const u = (j + .5) / k, y = g + f * 2.9 + 1.45, v = hash(mx + j * 3, mn + f * 7); if (v > (f ? .62 : .24) || y < base + .5 || y + 1.2 > top + .3 || f === 0 && Math.abs(u - taken) * L < 1.5) continue; const w = f ? 1 : .72, c = v * 40 % 1 < .7 ? [.03, .14, .45] : [.06, .06, .06]; wf.push(on(u, y, w, w, c)); (hash(mn + j, f) < .34 ? wl : wp).push(on(u, y, w, w)); }
      }));
      const R = rings.map(r => r.map(p => new THREE.Vector2(p[0], p[1]))), tri = THREE.ShapeUtils.triangulateShape(R[0], R.slice(1)), P = rings.flat(), col = kind === 'mosque' ? 0xd8c8b2 : kind === 'ochre' ? 0xf0dcc0 : [0xe0a48e, 0xe3ad98, 0xd1907c, 0xf0ebe0, 0xfaf7f0, 0xe6dac6, 0xd6cfc4][s * 53 % 7 | 0]; let best = 0, mid; for (const f of tri) { const [A, C, E] = f.map(i => P[i]), ar = Math.abs((C[0] - A[0]) * (E[1] - A[1]) - (E[0] - A[0]) * (C[1] - A[1])); if (ar > best) { best = ar; mid = [(A[0] + C[0] + E[0]) / 3, (A[1] + C[1] + E[1]) / 3]; } const up = (C[0] - A[0]) * (E[1] - A[1]) - (E[0] - A[0]) * (C[1] - A[1]) > 0 ? [A, C, E, E] : [A, E, C, C]; quad('roof', ...up.map(p => [p[0], top + .1, p[1]]), col); }
      if (best > 34 && kind === 'house' && hash(s * 77) < .6) { const w = 1.8 + hash(s * 31) * 1.3, r = Math.atan2(rings[0][1][1] - rings[0][0][1], rings[0][1][0] - rings[0][0][0]); K.put('stair', K.box(w, 2.2, 2), { x: mid[0], y: top, z: -mid[1], ry: r, c: white }); K.put('stair', K.box(.7, 1.6, .06), { x: mid[0] + Math.sin(r) * 1.02, y: top + .1, z: -mid[1] + Math.cos(r) * 1.02, ry: r, c: [0x5b86ab, 0x7a5c44, 0xa9b4b8][s * 41 % 3 | 0] }); }
    });
    // horseshoe door in a carved surround, windows with their iron grille
    const dA = arch(0, 1.05, 0, 1.55, .56), frame = K.plate(rect(-.82, 0, .82, 2.62), [dA], .16).translate(0, 0, .1); K.put('df', frame); K.put('df', K.box(1.8, .12, .34).translate(0, 2.62, .06)); K.put('df', K.box(1.5, .16, .7).translate(0, -.02, .3), { c: 0xcfc6ba });
    K.put('dl', K.plate(dA, [], .03).translate(0, 0, .03)); if (!lite) for (let j = 0; j < 6; j++) for (let i = -2; i < 3; i++) K.put('dl', new THREE.BoxGeometry(.05, .05, .05).translate(i * .19, .22 + j * .27, .05), { c: 0xe8c070 }); K.put('dl', new THREE.BoxGeometry(.025, 2, .03).translate(0, 1, .04), { c: 0x333333 });
    K.put('wf', K.plate(rect(-.52, -.08, .52, 1.18), [rect(-.4, .04, .4, 1.06)], .12).translate(0, 0, .1)); for (const x of lite ? [0] : [-.2, 0, .2]) K.put('wf', K.box(.03, 1.02, .03).translate(x, .04, .07)); if (!lite) for (const y of [.3, .55, .8]) K.put('wf', K.box(.8, .03, .03).translate(0, y, .07));
    const pane = new THREE.PlaneGeometry(.8, 1.02).translate(0, .55, .02), put = (g, m, name, l) => l.length && S.many(g, m, name, l);
    put(K.done('df'), S.mat({}, 'vec3(1.,.8,.5)*.35'), 'door-frames', df); put(K.done('dl'), S.mat({ roughness: .6 }, 'vec3(1.,.8,.5)*.35'), 'doors', dl); put(K.done('wf'), S.mat({ roughness: .6 }), 'window-frames', wf); put(pane, S.mat({ vertexColors: false, color: 0x263743, roughness: .2 }), 'windows', wp);
    if (wl.length) { const m = S.lamp(pane, 0x3a2c1c, 26); S.g.remove(m); S.many(pane, m.material, 'lit-windows', wl); }
    const slope = K.box(1.9, .08, .75).rotateX(.5).translate(0, .28, .34); K.put('hood', slope); put(K.done('hood'), S.mat({ color: 0x2a7d52, roughness: .4 }), 'door-hoods', hood);
    K.put('pot', K.lathe([[0, 0], [.17, 0], [.26, .42], [.28, .46], [0, .46]], lite ? 5 : 8), { c: 0xb5603a }); K.put('pot', new THREE.IcosahedronGeometry(.36, lite ? 0 : 1), { y: .75, c: 0x4f7a35 }); put(K.done('pot'), S.mat(), 'pots', pot); put(new THREE.IcosahedronGeometry(1, lite ? 0 : 1), S.mat({ vertexColors: false }, 'vec3(1.,.8,.5)*.15'), 'flowers', flower);
    K.put('lan', K.box(.2, .34, .2).translate(0, 0, .28)); const lg = K.done('lan'); delete K.bins.lan; if (lamp.length) { const m = S.lamp(lg, 0xffd890, 3); S.g.remove(m); S.many(lg, m.material, 'lanterns', lamp); }
    if (Q.house) S.add(flush('house'), paint, 'houses'); if (Q.roof) S.add(flush('roof'), roofM, 'roofs'); if (K.bins.stair) S.add(K.done('stair'), paint, 'stair-houses');
    for (const b of ['df', 'dl', 'wf', 'hood', 'pot', 'stair']) delete K.bins[b]; old = S.g.children.slice(n0); for (const o of old) { o.frustumCulled = false; o.updateMatrix(); o.matrixAutoUpdate = false; } S.g.updateMatrixWorld(true);
  };
  for (const b in K.bins) delete K.bins[b]; dress();
  return { group: S.g, update: o => { if (rev !== homes.rev) dress(); S.update(o); } };
}
