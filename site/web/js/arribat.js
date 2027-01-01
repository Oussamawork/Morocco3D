// Arribat Center, opened in 2019-2020, with its offices and the Rabat Marriott, seen from near: glass buildings behind white screens cut like zellige, round open shopping streets under wooden slats and palms.
// Frame as in arribat-far.js. Outlines, mall streets, pools: OpenStreetMap. Seen in photographs (Wikimedia Commons, 2020, August 2025 and March 2026, looked at, not copied): the two north-west corners, the shopping streets.
// Assumed: every other side, which follows the two corners; the hotel's front, known only from descriptions (glass behind a zellige pattern); roofs, plants, and where each pillar stands. Shops carry no names.
import { kit, stage, canvas } from './hassan.js';
import { beam, palms, sheet } from './shapes.js';
import { PARTS, TERRACE, net, shape, walls } from './arribat-far.js';
const PI = Math.PI, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + 2.3) * 43758.5453; return s - Math.floor(s); }, WHITE = 0xf1efe9, WOOD = 0x9a6039, DARK = 0x3d4345;
// outline moved outwards by d
const grow = (P, d) => P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], n = (u, v) => { const L = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [(v[1] - u[1]) / L, -(v[0] - u[0]) / L]; }, s = n(a, p), t = n(p, b), k = d / Math.max(.45, 1 + s[0] * t[0] + s[1] * t[1]); return [p[0] + (s[0] + t[0]) * k, p[1] + (s[1] + t[1]) * k]; });
// walls with a glass end inside a broad frame of net, by building: edge number
// building: edge number, and how far along it the glass runs when it is not the whole wall
const OPEN = { west: { 0: 0, 6: 0 }, north: { 0: 0, 5: [3, 9] }, south: { 1: 0 }, hotel: { 11: 0 }, officea: { 2: 0 }, officeb: { 1: 0 } };

export function* buildArribat(THREE, { near = true, site = null, lite = false } = {}) {
  yield; const K = kit(THREE), S = stage(THREE, site), two = THREE.DoubleSide, SH = (r, f) => sheet(THREE, r, f);
  const box = (bin, e, n, y, w, h, d, c, ry = 0) => K.put(bin, K.box(w, h, d), { x: e, y, z: -n, ry, c });
  const along = (a, b, step, f) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(L / step)), t = Math.atan2(b[1] - a[1], b[0] - a[0]); for (let i = 0; i <= m; i++) f(a[0] + (b[0] - a[0]) * i / m, a[1] + (b[1] - a[1]) * i / m, t, i, L / m); };
  // an upright strip from a to b between two heights, texture in metres
  const strip = (bin, a, b, y0, y1, c, s = 0) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); K.put(bin, SH([y0, y1].map(y => [[a[0], y, -a[1], s, y], [b[0], y, -b[1], s + L, y]])), { c }); };
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

  yield; for (const [name, y, top, P, kind] of PARTS) { yield; 
    const G = kind === 1 ? 4.4 : 4.8, roof = grow(P, -.1);
    walls(THREE, K, 'wall', P, y - 9, y + .35, 0x8f8a80); K.put('roof', shape(THREE, roof, top - .5), { c: 0xffffff });
    if (kind === 1) {
      // shops under a dark fascia, one dark floor, then offices or rooms behind the net
      walls(THREE, K, 'shop', grow(P, -.9), y + .3, y + 3.5); walls(THREE, K, 'wall', grow(P, .15), y + 3.5, y + G + .5, DARK); K.put('wall', shape(THREE, grow(P, .15), y + 3.5), { c: 0x6c6a66 }); walls(THREE, K, 'glass', grow(P, -.35), y + G + .5, top - .6);
      const Q = grow(P, .95), lo = y + G + (name === 'north' ? .3 : 1.6), hi = top + .9, open = OPEN[name] || {}; let s = 0;
      P.forEach((_, i) => { const j = (i + 1) % P.length, a = Q[i], b = Q[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]), w = Math.min(4, L * .2);
        if (i in open) { const [u0, u1] = open[i] || [w, L - w], [c, d] = [u0, u1].map(u => lerp(a, b, u / L)), [g0, g1] = [u0, u1].map(u => lerp(P[i], P[j], u / L));
          strip('net', a, c, lo - 3, hi, 0xffffff, s); strip('net', d, b, lo - (open[i] ? -2 : 3), hi, 0xffffff, s + u1); strip('net', c, d, top - 1.6, hi, 0xffffff, s + u0); for (const [u, v] of [[c, g0], [d, g1]]) strip('net', u, v, lo - 3, top - 1.6, 0xf7e2c4); K.put('net', SH([[c, d], [g0, g1]].map((r, k) => r.map(v => [v[0], top - 1.6, -v[1], Math.hypot(v[0] - c[0], v[1] - c[1]), k]))), { c: 0xf7e2c4 });
          // amber light from the top of the frame, as in the evening photograph
          along(lerp(g0, g1, .1), lerp(g0, g1, .9), 2.6, (e, n, t) => box('amber', e, n, top - 2, 1.1, .22, .3, 0xffffff, t)); }
        else strip('net', a, b, lo, hi, 0xffffff, s);
        // steel behind the net, floor edges, glazing bars
        if (near) { along(P[i], P[j], 7.8, (e, n, t, k, d) => { if (k * d < L - 1) box('bar', e, n, lo, .16, hi - lo - .6, .16, 0xc9c7c1, t); }); }
        s += L; });
      for (let f = y + G + .5; f < top - 1; f += 3.55) walls(THREE, K, 'wall', grow(P, -.22), f, f + .5, 0xa9aba9);
      // white lid that ties the net to the roof
      const O = grow(P, .95), I = grow(P, -1.2); O.forEach((a, i) => { const j = (i + 1) % O.length; K.put('wall', SH([[a, O[j]], [I[i], I[j]]].map(r => r.map(v => [v[0], top + .9, -v[1]]))), { c: WHITE }); strip('wall', I[i], I[j], top - .5, top + .9, 0xdedbd3); });
    } else if (kind === 2) {
      walls(THREE, K, 'shop', grow(P, -1.2), y + .3, y + 4); walls(THREE, K, 'wall', P, y + 4, y + 5.6, WHITE); K.put('wall', shape(THREE, P, y + 4), { c: 0x8b5a3a }); walls(THREE, K, 'shop', grow(P, -1.2), y + 5.6, y + 9); walls(THREE, K, 'wall', P, y + 9, top + .4, name === 'cinema' ? 0xd9d3c6 : WHITE); K.put('wall', shape(THREE, P, y + 9), { c: 0x8b5a3a });
      const I = grow(P, -.5); P.forEach((a, i) => { const j = (i + 1) % P.length; K.put('wall', SH([[a, P[j]], [I[i], I[j]]].map(r => r.map(v => [v[0], top + .4, -v[1]]))), { c: WHITE }); strip('wall', I[i], I[j], top - .5, top + .4, 0xcfcbc2); });
      P.forEach((a, i) => along(a, P[(i + 1) % P.length], 6.5, (e, n, t) => box('wall', e, n, y, .5, 9, .5, WHITE, t)));
    } else { // the conference centre: glass between stone fins
      walls(THREE, K, 'glass', grow(P, -.6), y, top - 1); for (const q of [y + 4.6, top - 1.4]) walls(THREE, K, 'wall', P, q, q + 1.6, 0xe4dfd4); K.put('wall', shape(THREE, P, y + 4.6), { c: 0xd8d2c5 }); K.put('wall', shape(THREE, P, top - 1.4), { c: 0xd8d2c5 });
      P.forEach((a, i) => along(a, P[(i + 1) % P.length], 2.4, (e, n, t) => box('wall', e, n, y, .28, top - y - 1, .7, 0xe4dfd4, t)));
    }
    // plant rooms and machines on the roof, all guessed
    const xs = P.map(p => p[0]), ns = P.map(p => p[1]), hit = (x, v) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > v) !== (P[j][1] > v) && x < (P[j][0] - P[i][0]) * (v - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; }; let c = 0;
    for (let i = 0; i < 90 && c < (near ? 14 : 5); i++) { const e = Math.min(...xs) + hash(i, top) * (Math.max(...xs) - Math.min(...xs)), n = Math.min(...ns) + hash(i, top + 9) * (Math.max(...ns) - Math.min(...ns)); if (![[4, 0], [-4, 0], [0, 4], [0, -4]].every(d => hit(e + d[0], n + d[1]))) continue; const big = c++ % 5 === 0, t = Math.atan2(P[1][1] - P[0][1], P[1][0] - P[0][0]); box('wall', e, n, top - .5, big ? 5 : 2.2, big ? 2.6 : 1.3, big ? 3.6 : 1.4, big ? 0xe2dfd7 : 0xb4b8b9, t); }
  }

  // --- the streets of the mall: light paving, a long opening down to the lower floor with glass rails and palms, white portals carrying wooden slats
  yield; const FLOOR = [[-87, 21], [-68, 30], [-40, -29], [-32, -44], [-13, -37], [-1, 13], [10, 6], [38, -10], [28, -49], [-4, -138], [-17, -143]]; yield; K.put('pave', shape(THREE, FLOOR, .32), { c: 0xffffff }); yield; K.put('pave', shape(THREE, [[-100, 53], [-51, 47], [-44, 45], [-5, 17], [-49, 42], [-68, 30], [-87, 21]], .26), { c: 0xffffff });
  yield; const street = [[[-74, 24], [-29, -84]], [[22, -14], [2, -92]]], P = [], vines = [];
  yield; street.forEach(([a, b], k) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(b[1] - a[1], b[0] - a[0]), u = [Math.cos(t), Math.sin(t)], v = [-u[1], u[0]], at = (s, o) => [a[0] + u[0] * s + v[0] * o, a[1] + u[1] * s + v[1] * o], W = k ? 2.1 : 2.9;
    for (let s = 2; s + 20 < L; s += 26) { const q = [at(s, -W), at(s + 20, -W), at(s + 20, W), at(s, W)]; K.put('pave', shape(THREE, q, .36), { c: 0x26221f }); q.forEach((p, i) => { const r = q[(i + 1) % 4]; strip('rail', p, r, .36, 1.4); strip('wall', p, r, .33, .5, 0xa9abaa); K.put('bar', beam(THREE, [p[0], 1.42, -p[1]], [r[0], 1.42, -r[1]], .035, 4), { c: 0xb9bcbd }); }); for (const o of [5, 15]) P.push([at(s + o, 0)[0], -1.5, -at(s + o, 0)[1], 1.18]); }
    for (let s = 0; s <= L; s += 8.8) { const o = W + 1.1; for (const d of [-1, 1]) { const [e, n] = at(s, d * o); box('wall', e, n, .3, .75, 7.8, .75, WHITE, t); K.put('wood', K.box(.79, 3.1, .79), { x: e, y: .3, z: -n, ry: t, c: 0xb58a58 }); } const m = at(s, 0); box('wall', m[0], m[1], 7.7, .5, .7, (o + 3) * 2, WHITE, t); }
    for (const d of [-1, 1]) { const m = at(L / 2, d * (W + 1.1)); box('wall', m[0], m[1], 7.5, L, .7, .5, WHITE, t); }
    // slats: panels beside the opening, a few across it
    for (let s = .6, i = 0; s < L; s += near ? .55 : 1.1, i++) for (const d of [-1, 1]) { if (Math.floor(s / 8.8) % 4 === 3) continue; const [e, n] = at(s, d * (W + 2.7)); box('wood', e, n, 7.95, .09, .32, 3.1, [WOOD, 0x8c5533, 0xa76a41][i % 3], t); }
    if (near) for (let i = 0; i < L * 5; i++) { const [e, n] = at(hash(i, k) * L, (hash(i, k + 4) > .5 ? 1 : -1) * (W + .9 + hash(i, 7) * .8)), h = hash(i, 8) * 3.6 * hash(i >> 2, 3); vines.push([e, 7.7 - h, -n, .1 + hash(i, 9) * .12, .16 + hash(i, 6) * .2, i, [[.1, .2, .04], [.15, .27, .06], [.2, .3, .09]][i % 3]]); }
  });
  // the square between the two streets: slats on white beams, stalls, sails
  yield; { const row = (n, q) => { const f = (n + 47) / (-102 + 47); return [q < 0 ? -33.5 + 20 * f : 8 - 10 * f, n]; }; yield; for (let n = -50; n > -102; n -= 8.5) { const a = row(n, -1), b = row(n, 1); box('wall', (a[0] + b[0]) / 2, n, 7.7, b[0] - a[0], .7, .5, WHITE); for (const q of [.18, .82]) { const [e] = lerp(a, b, q); box('wall', e, n, .3, .75, 7.8, .75, WHITE); K.put('wood', K.box(.79, 3.1, .79), { x: e, y: .3, z: -n, c: 0xb58a58 }); } }
    yield; for (let n = -49.5, i = 0; n > -101; n -= near ? .6 : 1.2, i++) { if (i % 28 > 22) continue; const a = row(n, -1), b = row(n, 1); box('wood', (a[0] + b[0]) / 2, n, 8.1, b[0] - a[0] - 1, .3, .09, [WOOD, 0x8c5533, 0xa76a41][i % 3]); }
    yield; for (const [e, n] of [[-20, -62], [-6, -60], [-14, -78], [-4, -84]]) { box('wall', e, n, .32, 4, 1.15, 2.4, 0xefede8); box('wood', e, n, 1.47, 4.2, .12, 2.6, 0x6f4a30); } }
  // canvas sails over the crossing by the cinema
  yield; for (const [e, n, r, h] of [[-6, -26, 7, 11.5], [14, -36, 7, 11], [-60, 2, 6, 11.5], [-47, -28, 6, 11.5], [-22, -112, 6, 11.5]]) { yield; const q = []; for (let j = 0; j <= 6; j++) q.push(Array.from({ length: 7 }, (_, i) => { const u = i / 3 - 1, v = j / 3 - 1; return [e + u * r, h + u * v * 1.7 - .9 * (1 - u * u) * (1 - v * v), -n + v * r]; })); K.put('sail', SH(q), { c: 0xefe7d6 }); for (const [u, v] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) K.put('bar', beam(THREE, [e + u * r, .3, -n + v * r], [e + u * r, h + u * v * 1.7, -n + v * r], .09, 5), { c: 0xdcdad4 }); }
  // steps up to the southern gate
  yield; for (let i = 0; i < 9; i++) box('wall', -13 - i * .25, -128 - i * .55, 0, 9.5, .32 + i * .3, 1.2, 0xcac5ba, -1.2);

  // --- the garden over the lower floor, and the hotel's pool garden
  yield; K.put('lawn', shape(THREE, TERRACE, 1.05), { c: 0xffffff }); yield; walls(THREE, K, 'wall', TERRACE, -6, 1.2, 0xbdb7ab);
  yield; for (const [a, b, w] of [[[22, -62], [62, -84], 2.4], [[10, -96], [34, -92], 2], [[34, -92], [44, -62], 2], [[62, -84], [96, -72], 2]]) { yield; const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L * w, (b[0] - a[0]) / L * w]; K.put('pave', shape(THREE, [[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], 1.1 + L * .0003), { c: 0xffffff }); }
  yield; for (const [e, n] of [[16, -70], [12, -84], [28, -78], [36, -72], [52, -68], [64, -74], [80, -76], [46, -86], [24, -100], [4, -118]]) P.push([e, 1, -n, .8 + hash(e, n) * .35]);
  yield; const POOL = [[40, 8], [64, 5], [95, 3], [128, 0], [122, -12], [108, -44], [70, -24], [45, -8]]; yield; K.put('lawn', shape(THREE, POOL, 1), { c: 0xffffff }); yield; walls(THREE, K, 'wall', POOL, -6, 1.1, 0xbdb7ab); yield; K.put('pave', shape(THREE, [[70, 1], [104, -2], [101, -28], [72, -22]], 1.06), { c: 0xf6efe2 });
  yield; for (const q of [[[76.5, -11.5], [94, -12], [92.5, -22.5], [75, -20]], [[103.5, -2], [108, -2.5], [106.5, -9], [103, -8]]]) { yield; K.put('water', shape(THREE, q, 1.16)); walls(THREE, K, 'wall', grow(q, .4), 1, 1.2, WHITE); }
  yield; box('wall', 54, -6, 1, 19, 3.6, 9, 0xe9e4d8, -.12); yield; box('roof', 54, -6, 4.6, 20, .3, 10, 0xffffff, -.12); yield; for (let i = 0; i < 5; i++) { yield; const e = 63 + i * 7.2; for (const d of [-2.2, 2.2]) box('wood', e + d, 5, 1, .18, 2.7, .18, 0x7a4f32); box('sail', e, 6.3, 3.7, 4.9, .12, 3.4, 0xf3ecdd); } yield; for (let i = 0; i < 18; i++) { yield; const top = i < 9; box('sail', 77 + (i % 9) * 1.95, top ? -8.6 : -24, 1.15, .7, .35, 1.9, 0xf4f0e6, .05); }
  yield; for (const [e, n] of [[70, -6], [73, -18], [98, -8], [99, -20], [112, -12], [104, -32], [48, 4], [90, -28]]) P.push([e, 1, -n, .85 + hash(e, n) * .3]);
  yield; palms(THREE, K, S, P);
  yield; if (vines.length) S.many(new THREE.OctahedronGeometry(1, 0), S.mat({ vertexColors: false }, 'vec3(1.,.9,.6)*.25'), 'vines', vines);
  yield; const shrubs = []; yield; for (let i = 0; i < 90; i++) { yield; const q = i % 2 ? [[20, -52], [-2, -134], [100, -70], [78, -84]] : [[42, 6], [122, -3], [106, -40], [72, -24]], a = q[i >> 1 & 3], b = q[(i >> 1) + 1 & 3], [e, n] = lerp(a, b, hash(i, 2)); shrubs.push([e + 1, 1.3, -n, .6 + hash(i, 3) * .5, .5 + hash(i, 4) * .4, i, [[.1, .19, .04], [.16, .24, .06], [.3, .1, .14]][i % 7 ? i % 2 : 2]]); } yield; S.many(new THREE.IcosahedronGeometry(1, 1), S.mat({ vertexColors: false }, 'vec3(1.,.9,.6)*.16'), 'shrubs', shrubs, 1);

  // --- the sign by the north corner, and the hotel's name on the front
  yield; box('bar', -97, 64, 0, 4.2, 9.6, .8, 0x4a3a30, .62); yield; K.put('sign', new THREE.PlaneGeometry(4, 4).translate(0, 7.2, .43), { x: -97, z: -64, ry: .62 + PI }); yield; K.put('sign', new THREE.PlaneGeometry(4, 4).translate(0, 7.2, .43), { x: -97, z: -64, ry: .62 }); yield; K.put('name', new THREE.PlaneGeometry(13, 2.2).translate(0, 20.6, 0), { x: 54, z: -36.2, ry: PI });
  // hotel porch on Inaouin Avenue
  yield; box('wall', 54, 40, 6.4, 20, .7, 9.5, WHITE, .03); yield; for (const e of [46, 62]) box('wall', e, 43.6, -4, .7, 10.5, .7, WHITE); yield; for (let i = 0; i < 6; i++) box('lamp', 47 + i * 2.9, 40, 6.33, .5, .06, .5);
  yield; for (const [a, b] of street) along(a, b, 8.8, (e, n) => box('lamp', e, n, 7.55, .3, .1, .3));

  // --- surfaces
  yield; const glass = canvas(THREE, 512, 512, (g, w) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const k = hash(i, j); g.fillStyle = `rgb(${62 + k * 34 | 0},${78 + k * 38 | 0},${90 + k * 42 | 0})`; g.fillRect(i * 64, j * 128, 64, 128); g.fillStyle = 'rgba(210,225,235,.13)'; g.fillRect(i * 64, j * 128, 64, 30 + k * 50); } g.fillStyle = '#2b3235'; for (let i = 0; i < 8; i++) g.fillRect(i * 64, 0, 4, w); for (let j = 0; j < 4; j++) g.fillRect(0, j * 128, w, 7); }, [12.4, 14.2]);
  yield; const shop = canvas(THREE, 1024, 128, (g, w, h) => { const C = ['#c9b99c', '#8d8b88', '#d8cdb8', '#6f7f88', '#b99a78', '#dcd8cf']; for (let i = 0; i < 8; i++) { g.fillStyle = C[hash(i, 3) * 6 | 0]; g.fillRect(i * 128, 0, 128, h); g.fillStyle = 'rgba(20,22,24,.55)'; g.fillRect(i * 128, 0, 128, 22); for (let q = 0; q < 7; q++) { g.fillStyle = ['#7a2f2b', '#f0ece2', '#2f4f63', '#3b3b3b', '#a98a4f'][hash(i * 9 + q, 5) * 5 | 0]; g.fillRect(i * 128 + 8 + q * 17, h - 20 - hash(i, q) * 50, 11, 20 + hash(i, q) * 50); } g.fillStyle = '#25292a'; g.fillRect(i * 128, 0, 5, h); g.fillRect(i * 128 + 64, 0, 2, h); g.fillRect(i * 128, 0, 128, 5); } }, [27, 3.4]);
  yield; const pave = canvas(THREE, 256, 256, (g, w) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { const k = 178 + hash(i, j) * 40 | 0; g.fillStyle = `rgb(${k},${k},${k - 5})`; g.fillRect(i * 64, j * 32, 64, 32); g.strokeStyle = 'rgba(90,88,82,.4)'; g.strokeRect(i * 64, j * 32, 64, 32); } }, [4.8, 4.8]);
  yield; const gravel = canvas(THREE, 128, 128, (g, w) => { g.fillStyle = '#d6d3cb'; g.fillRect(0, 0, w, w); for (let i = 0; i < 700; i++) { g.fillStyle = i % 2 ? 'rgba(120,115,105,.16)' : 'rgba(255,255,255,.2)'; g.fillRect(hash(i) * w, hash(i, 2) * w, 3, 3); } g.strokeStyle = 'rgba(110,105,98,.25)'; g.strokeRect(0, 0, w, w); }, [6, 6]);
  yield; const turf = canvas(THREE, 128, 128, (g, w) => { g.fillStyle = '#7d9750'; g.fillRect(0, 0, w, w); for (let i = 0; i < 1800; i++) { g.fillStyle = ['rgba(60,86,28,.35)', 'rgba(160,178,96,.3)'][i % 2]; g.fillRect(hash(i, 3) * w, hash(i, 4) * w, 2, 3); } }, [5, 5]);
  yield; const text = (w, h, draw) => canvas(THREE, w, h, draw, null), sign = text(256, 256, (g, w) => { g.fillStyle = '#211d1b'; g.fillRect(0, 0, w, w); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 7; for (let i = 0; i < 8; i++) { const a = i * PI / 4 + .2; g.beginPath(); g.moveTo(128 + Math.cos(a) * 14, 88 + Math.sin(a) * 14); g.lineTo(128 + Math.cos(a) * 56, 88 + Math.sin(a) * 56); g.lineTo(128 + Math.cos(a + .5) * 30, 88 + Math.sin(a + .5) * 30); g.stroke(); } g.textAlign = 'center'; g.font = '700 30px "Noto Kufi Arabic","Geeza Pro",Tahoma,sans-serif'; g.direction = 'rtl'; g.fillText('الرباط سنتر', 128, 190); g.direction = 'ltr'; g.font = '600 24px Arial,"Liberation Sans",sans-serif'; g.fillText('ARRIBAT CENTER', 128, 228); });
  yield; const name = text(1024, 172, (g, w, h) => { g.fillStyle = '#9b1f2b'; g.font = '700 128px Georgia,"Liberation Serif",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MARRIOTT', w / 2, h / 2, w - 20); });
  const room = (w, h, share, k) => `step(${(1 - share).toFixed(2)},fract(sin(dot(floor(vec2((vLoc.x-vLoc.z)/${w.toFixed(1)},vLoc.y/${h.toFixed(2)})),vec2(12.9898,78.233)))*43758.5453))*vec3(1.25,.86,.5)*${k.toFixed(1)}+vec3(.05)`;
  const add = (k, o, f, cast) => K.bins[k] && S.add(K.done(k), S.mat(o, f), k, cast);
  yield; add('wall', { side: two }, 'vec3(1.,.88,.66)*.2', 1); yield; add('roof', { map: gravel, side: two }, 'vec3(.04)'); yield; add('glass', { map: glass, roughness: .2, metalness: .25, side: two }, room(3.1, 3.55, .42, 3)); yield; add('shop', { map: shop, roughness: .35, side: two }, 'vec3(2.,1.6,1.05)*.95'); yield; add('wood', {}, 'vec3(1.,.8,.5)*.42', 1); yield; add('bar', { roughness: .5 }, 'vec3(.25)');
  yield; add('pave', { map: pave, side: two }, 'vec3(1.,.86,.6)*.42'); yield; add('lawn', { map: turf, side: two }, 'vec3(1.,.9,.6)*.14'); yield; add('sail', { side: two }, 'vec3(1.,.88,.66)*.35', 1); yield; add('sign', { map: sign }, 'vec3(1.2)'); yield; add('water', { vertexColors: false, color: 0x3fa9c4, roughness: .1, metalness: .1 }, 'vec3(.5,1.1,1.2)*.9');
  yield; add('name', { map: name, transparent: true, side: two }, 'vec3(2.2,1.1,1.)');
  yield; S.add(K.done('rail'), S.mat({ vertexColors: false, color: 0x9fb6b4, transparent: true, opacity: .32, roughness: .1, side: two, depthWrite: false }, 'vec3(.2)'), 'rail').renderOrder = 3;
  // the net is see-through close by; brighter towards its foot and round the glass ends at night
  yield; S.add(K.done('net'), S.mat({ map: net(THREE, null, 2.9, lite ? 256 : 512), transparent: true, alphaTest: .12, side: two }, 'mix(vec3(1.,.92,.8)*.3,vec3(1.,.6,.2)*1.2,step(.05,vColor.r-vColor.b))'), 'net', 1).renderOrder = 2;
  yield; S.lamp(K.done('amber'), 0xffa53c, 1.6); yield; S.lamp(K.done('lamp'), 0xffe2b4, 1.3);
  yield; S.update({}); return { group: S.g, update: S.update };
}
