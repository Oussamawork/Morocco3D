// Mohammed VI Museum of modern and contemporary art, opened in 2014: white arcades on two floors, pierced screens, a tall gate with a wide roof on Avenue Moulay Hassan.
// Frame as in mmvi-far.js. Outline, entrances, steps and lawns: OpenStreetMap. Fronts: photographs of 2014 to 2024 on Wikimedia Commons (looked at, not copied).
// Not visible in them and therefore assumed: the back, the gate towards Rue Benghazi (a copy of the western one), the roof with its dome (a glass dome over the patio is described, not shown), the number of bays.
// The large pictures behind the arches change with the exhibitions: these here are invented, and so are the sculptures on the lawn.
import { flags } from './flag.js';
import { kit, stage, canvas } from './hassan.js';
import { X0, X1, Z0, Z1, MAIN, SIDE, TOP, FLOOR, RUNS, LAMPS, PI, opening } from './mmvi-far.js';

const WHITE = 0xf6f4ef, SHADE = 0xe4e1da, GREY = 0x8b8a86, STEEL = 0x9aa2a4, hash = i => { const s = Math.sin(i * 127.1 + 4.7) * 43758.5453; return s - Math.floor(s); };
const HOLE = [[0, .5], [.17, .26], [.46, .13], [.44, -.07], [.19, -.2], [0, -.5]];
// staggered holes of a pierced screen between two heights; above(x): the arch below it
function screen(x0, x1, y0, y1, px, py, above = () => -1e9) {
  const H = [], n = Math.round((x1 - x0) / px), w = (x1 - x0) / n, hw = w * .98, hh = py * 1.72, cols = HOLE.concat(HOLE.slice(1, -1).reverse().map(([x, y]) => [-x, y]));
  for (let j = 0, y = y1 - hh * .52; y - hh / 2 > y0; j++, y -= py) for (let i = 0; i < n + j % 2; i++) { const x = x0 + (i + (j % 2 ? 0 : .5)) * w; if (x - hw / 2 < x0 || x + hw / 2 > x1 || [-.45, 0, .45].some(t => y - hh * (t ? .12 : .5) < above(x + t * hw) + .1)) continue; H.push(cols.map(([a, b]) => [x + a * hw, y + b * hh])); }
  return H;
}
const over = (cx, w, top) => { const r = w * .4; return x => { const d = Math.abs(x - cx); return d < r ? top - r + Math.sqrt(r * r - d * d) : d < w / 2 + .1 ? top - r : -1e9; }; };
const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

export function* buildMmvi(THREE, { near = true, site = null, lite = false } = {}) {
  yield; const K = kit(THREE), S = stage(THREE, site), two = THREE.DoubleSide, V = P => P.map(p => new THREE.Vector2(...p));
  const bx = (bin, x0, x1, y0, y1, z0, z1, c = WHITE) => K.put(bin, K.box(Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0)), { x: (x0 + x1) / 2, y: y0, z: (z0 + z1) / 2, c });
  // a wall with holes: its face, and the thickness seen inside every hole
  const pierced = (outline, holes, depth) => {
    const s = new THREE.Shape(V(outline)); s.holes = holes.map(h => new THREE.Path(V(h))); const f = new THREE.ShapeGeometry(s).toNonIndexed(), p = [...f.attributes.position.array], n = [...f.attributes.normal.array], u = [...f.attributes.uv.array];
    for (const h of holes) { let A = 0; h.forEach(([x, y], i) => { const [X, Y] = h[(i + 1) % h.length]; A += x * Y - X * y; }); const k = Math.sign(A); h.forEach((a, i) => { const b = h[(i + 1) % h.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-4) return; const nx = -(b[1] - a[1]) / L * k, ny = (b[0] - a[0]) / L * k, q = k > 0 ? [[a, 0], [a, -depth], [b, 0], [b, 0], [a, -depth], [b, -depth]] : [[a, 0], [b, 0], [a, -depth], [b, 0], [b, -depth], [a, -depth]]; for (const [c, z] of q) { p.push(c[0], c[1], z); n.push(nx, ny, 0); u.push(c[0], c[1]); } }); }
    const g = new THREE.BufferGeometry(); for (const [name, v, size] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(v, size)); return g;
  };
  // things on a front: d metres in front of the line at (x, z) that faces ry, a metres along it
  const on = (x, z, ry) => (bin, g, { a = 0, y = 0, d = 0, c = WHITE } = {}) => K.put(bin, g, { x: x + Math.cos(ry) * a + Math.sin(ry) * d, y, z: z - Math.sin(ry) * a + Math.cos(ry) * d, ry, c });
  const block = (put, bin, a0, a1, y0, y1, d0, d1, c) => put(bin, K.box(a1 - a0, y1 - y0, d1 - d0), { a: (a0 + a1) / 2, y: y0, d: (d0 + d1) / 2, c });

  // --- one bay of the arcades, drawn many times: a sunk field with two arches, screens in the corners, posts with a grey stone
  yield; const px = lite ? .5 : .38, py = lite ? .4 : .3, lo = [3.1, 4.35], hi = [3.1, 7.45];
  yield; K.put('bay', pierced(rect(-2, 2, .2, 8.75), [rect(-1.62, 1.62, .25, 8.2)], .14), { c: WHITE });
  yield; K.put('bay', pierced(rect(-1.62, 1.62, .2, 8.25), [opening(0, lo[0], .25, lo[1]), ...screen(-1.52, 1.52, 2, 4.76, px, py, over(0, ...lo)), opening(0, hi[0], 5.1, hi[1]), ...screen(-1.52, 1.52, 5.2, 8.12, px, py, over(0, ...hi))], .34), { z: -.14, c: WHITE });
  yield; for (const s of [-1, 1]) { yield; K.put('bay', K.box(.4, 8.5, .42), { x: s * 1.8, y: .2, z: -.66, c: SHADE }); K.put('bay', K.box(.47, .34, .62), { x: s * 1.79, y: 2.16, z: -.24, c: GREY }); K.put('bay', K.box(.44, .25, .6), { x: s * 1.79, y: FLOOR, z: -.24, c: 0xd8d4cb }); }
  yield; K.put('bay', K.box(4, .12, .3), { y: 8.28, z: .02, c: WHITE });
  yield; const bay = K.done('bay'), all = RUNS.flat();
  yield; const LIGHT = { wall: 'vec3(1.,.72,.4)*(.2+1.*exp(-max(y-.3,0.)/3.2)+.34*exp(-abs(y-9.)/1.1))*(1.-.9*max(vUp.y,0.))', inside: 'vec3(1.,.78,.5)*(.5+.6*exp(-max(y-.5,0.)/3.))*(1.-.6*max(vUp.y,0.))' };
  yield; S.many(bay, S.mat({ side: two, roughness: .85 }, LIGHT.wall), 'arcade', all.map(q => [q.x, 0, q.z, q.k, 1, q.ry]), 1);

  // --- behind the arcades: gallery wall, floor, ceiling, windows, large pictures
  yield; const G = 2.7, ins = [X0 + G, X1 - G, Z0 + .6, Z1 - G]; yield; bx('inner', ins[0], ins[1], FLOOR, 8.6, ins[2], ins[3], SHADE); yield; bx('inner', X0 + .2, X1 - .2, 8.35, 8.7, Z0 + .2, Z1 - .2, SHADE);
  yield; const pictures = [[0, 1, 0], [0, 3, 1], [1, 2, 2], [1, 4, 3], [3, 1, 1], [2, 1, 2], [5, 1, 0], [4, 1, 3]], taken = new Set(pictures.flatMap(([r, i]) => [r * 20 + i, r * 20 + i + 1]));
  yield; RUNS.forEach((r, ri) => r.forEach((q, i) => {
    const put = on(q.x, q.z, q.ry), d = q.blind ? -.6 : -G; if (taken.has(ri * 20 + i)) return;
    if (q.blind) { if (i % 2) { put('glass', new THREE.PlaneGeometry(1.5, 1.7), { y: 2.2, d: d + .05, c: 0x50666e }); block(put, 'steel', -.03, .03, 1.35, 3.05, d, d + .1, STEEL); } return; }
    if ((i + ri) % 2) return; put('inner', pierced(opening(0, 1.9, FLOOR + .6, 6.5, 0), [rect(-.55, .55, 1.5, 3.1), opening(0, 1.1, 4, 5.9, 0)], .18), { d: d + .2, c: WHITE }); put('glass', new THREE.PlaneGeometry(1.2, 4.8), { y: 3.7, d: d + .04, c: 0x5f8288 }); block(put, 'steel', -.03, .03, 1.5, 5.9, d, d + .1, 0x4b5559); for (const y of [2.05, 2.6, 4.6]) block(put, 'steel', -.55, .55, y, y + .05, d, d + .1, 0x4b5559); }));
  yield; for (const [r, i, k] of pictures) { yield; const A = RUNS[r][i], B = RUNS[r][i + 1], g = new THREE.PlaneGeometry(6.2, 6.6), u = g.attributes.uv; for (let j = 0; j < 4; j++) u.setXY(j, (k + .01 + u.getX(j) * .98) / 4, u.getY(j)); on((A.x + B.x) / 2, (A.z + B.z) / 2, A.ry)('art', g, { y: 4.3, d: -G + .1 }); }
  // glass rails between the posts, as along the real galleries
  yield; for (const r of RUNS) for (const q of r) if (!q.blind) { const put = on(q.x, q.z, q.ry); block(put, 'steel', -1.5, 1.5, 1.42, 1.47, -.5, -.45, STEEL); for (const s of [-.5, .5]) block(put, 'steel', s * 2.1 - .02, s * 2.1 + .02, FLOOR, 1.42, -.5, -.45, STEEL); }

  // --- above the arcades: the band of pierced metal, mouldings, parapet
  const band = (put, a0, a1, y0, y1, d = 0) => { const g = new THREE.PlaneGeometry(a1 - a0, y1 - y0), u = g.attributes.uv; for (let j = 0; j < 4; j++) u.setXY(j, u.getX(j) * (a1 - a0), u.getY(j)); put('band', g, { a: (a0 + a1) / 2, y: (y0 + y1) / 2, d: d + .03 }); };
  const crown = (x, z, ry, a0, a1, y = 8.75, t = .62, top = TOP, d = 0, back = .45) => { const put = on(x, z, ry); block(put, 'wall', a0, a1, y - .04, top - .1, d - back, d, WHITE); block(put, 'wall', a0, a1, y - .1, y, d, d + .09, WHITE); block(put, 'wall', a0, a1, y + t, y + t + .1, d, d + .09, WHITE); block(put, 'wall', a0 - .08, a1 + .08, top - .12, top, d - back - .06, d + .1, WHITE); band(put, a0, a1, y, y + t, d); };
  yield; const F0 = SIDE.w + SIDE.flank, sg = [MAIN.x - MAIN.w, MAIN.x + MAIN.w], sf = [SIDE.z - SIDE.w - SIDE.flank, SIDE.z + SIDE.w + SIDE.flank];
  yield; crown(0, Z1, 0, X0, sg[0]); yield; crown(0, Z1, 0, sg[1], X1); yield; crown(0, Z0, PI, -X1, -4.9); yield; crown(0, Z0, PI, 4.5, -X0);
  yield; for (const s of [-1, 1]) { yield; const x = s < 0 ? X0 : X1, f = z => -s * z; for (const [p, q] of [[Z0, sf[0]], [sf[1], Z1]]) crown(x, 0, s * PI / 2, Math.min(f(p), f(q)), Math.max(f(p), f(q))); }
  yield; for (const [x, z] of [[X0, Z0], [X0, Z1], [X1, Z0], [X1, Z1]]) bx('wall', x - Math.sign(x) * .5, x + Math.sign(x) * .06, 0, 8.72, z - Math.sign(z) * .5, z + Math.sign(z) * .06);

  // --- a gate: sunk fields side by side, each with an arch and a screen above it. fields: [middle, width, crown]
  const gate = (put, half, top, fields, up, post, cell) => {
    put('wall', pierced(rect(-half, half, .2, top), fields.map(([c, w]) => rect(c - w / 2 - .22, c + w / 2 + .22, .25, up + .32)), .2));
    for (const [c, w, t] of fields) {
      put('wall', pierced(rect(c - w / 2 - .22, c + w / 2 + .22, .2, up + .34), [opening(c, w, .25, t, 4, 14), ...screen(c - w / 2 + .02, c + w / 2 - .02, t * .5, up, cell, cell * .82, over(c, w, t))], .42), { d: -.2 });
      for (const s of [-1, 1]) { const a = c + s * (w / 2 + .24); block(put, 'wall', a - .26, a + .26, .2, t, -1.1, -.6, SHADE); block(put, 'grey', a - .3, a + .3, post, post + .36, -.66, .05, GREY); }
    }
  };
  const doors = (put, a0, a1, y1, d, n) => { put('glass', new THREE.PlaneGeometry(a1 - a0, y1 - FLOOR), { a: (a0 + a1) / 2, y: (y1 + FLOOR) / 2, d, c: 0x3f5f63 }); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; block(put, 'steel', a - .05, a + .05, FLOOR, y1, d, d + .16, STEEL); } for (let y = 3.1; y < y1; y += 1.75) block(put, 'steel', a0, a1, y, y + .07, d, d + .1, STEEL); };
  const entrance = (put, d, n = 2) => { for (let i = -n; i < n; i++) for (const s of [-1, 1]) { const a = (i + .5) * 1.3 + s * .1; block(put, 'steel', a - .02, a + .02, 1.3, 2.3, d + .14, d + .2, 0xdfe3e3); } };
  const sign = (put, w, y, d) => put('sign', new THREE.PlaneGeometry(w, w / 2), { y, d });

  // the tall one on Avenue Moulay Hassan, open on three sides, under a roof that reaches far out
  yield; const M = MAIN, front = on(M.x, M.z, 0), deep = M.z - Z1;
  yield; gate(front, M.w, M.h, [[-6.75, 3.6, 7.9], [0, 5.8, 10.4], [6.75, 3.6, 7.9]], 13.7, 3.1, lite ? .64 : .5);
  yield; for (const s of [-1, 1]) { yield; gate(on(M.x + s * M.w, M.z - deep / 2, s * PI / 2), deep / 2, M.h, [[0, 3.6, 7.9]], 13.7, 3.1, lite ? .64 : .5);
    const side = on(M.x + s * M.w, (M.back + Z1) / 2, s * PI / 2), h = (Z1 - M.back) / 2, win = [-3.1, 0, 3.1].map(c => rect(c - 1.05, c + 1.05, 10.9, 13.7));
    side('wall', pierced(rect(-h, h, TOP - .8, M.h), win, .16)); for (const c of [-3.1, 0, 3.1]) side('wall', pierced(rect(c - 1.05, c + 1.05, 10.9, 13.7), screen(c - 1, c + 1, 10.95, 13.66, .48, .38), .25), { d: -.16 }); block(side, 'dark', -h + .3, h - .3, TOP, M.h - .2, -.9, -.6, 0x8f918f); }
  yield; bx('wall', M.x - M.w, M.x + M.w, TOP - .8, M.h, M.back, M.back + .4);
  // its roof: thin edge, underside rising towards the walls, dark band below
  yield; { const e = 2.7, x0 = M.x - M.w, x1 = M.x + M.w, z0 = M.back, z1 = M.z, y = M.h; yield; for (const s of [0, 1, 2, 3]) { const A = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], O = [[x0 - e, z1 + e], [x1 + e, z1 + e], [x1 + e, z0 - e], [x0 - e, z0 - e]], a = A[s], b = A[(s + 1) % 4], c = O[s], d = O[(s + 1) % 4], g = new THREE.BufferGeometry(), q = [[a[0], y + .02, a[1]], [d[0], y + .5, d[1]], [b[0], y + .02, b[1]], [a[0], y + .02, a[1]], [c[0], y + .5, c[1]], [d[0], y + .5, d[1]]]; g.setAttribute('position', new THREE.Float32BufferAttribute(q.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2)); g.computeVertexNormals(); K.put('soffit', g, { c: WHITE }); }
    yield; bx('wall', x0 - e, x1 + e, y + .5, y + .95, z0 - e, z1 + e); yield; bx('roof', x0 - e + .5, x1 + e - .5, y + .95, y + 1, z0 - e + .5, z1 + e - .5, 0xd4d2cb); yield; band(front, -M.w, M.w, y - .52, y - .06, .02); yield; for (const s of [-1, 1]) band(on(M.x + s * M.w, (z0 + z1) / 2, s * PI / 2), -(z1 - z0) / 2, (z1 - z0) / 2, y - .52, y - .06, .02); }
  // its porch: white walls with a blind arch, glass front with the name
  yield; const gz = Z1 + 1.6, hall = on(M.x, gz, 0); yield; bx('inner', sg[0] + .6, sg[1] - .6, M.h - .9, M.h - .6, Z1 - 1, M.z - .6, SHADE); yield; doors(hall, -6.3, 6.3, M.h - .9, 0, 10); yield; entrance(hall, 0, 3); yield; sign(hall, 5, 6.6, .2); yield; for (const s of [-1, 1]) { yield; block(hall, 'inner', s < 0 ? -M.w + .5 : 6.3, s < 0 ? -6.3 : M.w - .5, FLOOR, M.h - .8, -.4, .1, WHITE); hall('inner', pierced(opening(s * 8.1, 2.6, FLOOR, 6.2, 0), [opening(s * 8.1, 1.3, 1.4, 5.4, 0)], .2), { d: .3 }); hall('glass', new THREE.PlaneGeometry(1.4, 4.2), { a: s * 8.1, y: 3.4, d: .12, c: 0x5f8288 }); }

  // the two lower ones: the west front on Avenue Allal Ben Abdellah, and its copy
  yield; for (const s of [-1, 1]) { yield; 
    const e = s < 0 ? X0 : X1, ry = s * PI / 2, f = on(e + s * SIDE.d, SIDE.z, ry), w = on(e, SIDE.z, ry), F = SIDE.w + SIDE.flank;
    gate(f, SIDE.w, 8.98, [[-3.95, 1.65, 4.1], [0, 4.6, 7.4], [3.95, 1.65, 4.1]], 8.35, 2.1, lite ? .5 : .37); crown(e + s * SIDE.d, SIDE.z, ry, -SIDE.w, SIDE.w, 9, .88, SIDE.h, 0, SIDE.d + 5);
    for (const q of [-1, 1]) { block(f, 'wall', q * SIDE.w - (q > 0 ? .3 : 0), q * SIDE.w + (q > 0 ? 0 : .3), .2, 9.1, -SIDE.d - .3, 0, WHITE); const c = q * (SIDE.w + SIDE.flank / 2); w('wall', pierced(rect(c - SIDE.flank / 2, c + SIDE.flank / 2, .2, 8.75), [rect(c - .95, c + .95, .25, 8.2)], .14)); w('wall', pierced(rect(c - .95, c + .95, .2, 8.25), [opening(c, 1.6, .25, 4.1), ...screen(c - .8, c + .8, 3.2, 8.1, .4, .31, over(c, 1.6, 4.1))], .34), { d: -.14 }); for (const k of [-1, 1]) block(w, 'grey', c + k * .98 - .2, c + k * .98 + .2, 2.16, 2.5, -.5, .05, GREY); crown(e, SIDE.z, ry, c - SIDE.flank / 2, c + SIDE.flank / 2, 8.75, .62, 11, 0, 4); }
    bx('inner', e - s * .9, e - s * (G + 1), FLOOR, 8.6, SIDE.z - F, SIDE.z - 3.2, SHADE); bx('inner', e - s * .9, e - s * (G + 1), FLOOR, 8.6, SIDE.z + 3.2, SIDE.z + F, SHADE);
    const d = on(e - s * .6, SIDE.z, ry); doors(d, -3.2, 3.2, 8.6, 0, 6); entrance(d, 0); if (s < 0) sign(d, 4.2, 5.2, .2);
    for (let i = 0; i < 4; i++) bx('step', e + s * (SIDE.d + .5), e + s * (SIDE.d + .5 + (4 - i) * .36), -.3, FLOOR - .01 - (3 - i) * .125, SIDE.z - F - .6, SIDE.z + F + .6, i % 2 ? 0xcbb9a4 : 0xc3b09a);
  }
  // --- terrace, steps of the tall gate, roof with the glass dome over the patio
  yield; bx('step', X0 - .5, X1 + .5, -1.2, FLOOR, Z0 - .3, Z1 + .5, 0xcfc0ad); yield; bx('step', sg[0] - .5, sg[1] + .5, -1.2, FLOOR, Z1, M.z + .5, 0xcfc0ad); yield; for (const s of [-1, 1]) bx('step', (s < 0 ? X0 : X1), (s < 0 ? X0 : X1) + s * (SIDE.d + .5), -1.2, FLOOR, SIDE.z - F0, SIDE.z + F0, 0xcfc0ad); yield; for (let i = 0; i < 2; i++) bx('step', -6.6, 6, -.4, .33 - i * .17, M.z + .4, M.z + .9 + i * .38, 0xbfae99);
  yield; bx('roof', X0 + .4, X1 - .4, 9.3, 9.45, Z0 + .4, Z1 - .4, 0xd6d3cb); yield; bx('wall', -4.5, 4.9, 0, 9.3, -20.5, -20.2); yield; bx('dark', -1.4, 1.8, FLOOR, 3.2, -20.62, -20.5, 0x54606a);
  yield; { const r = 7.4, y = 11.3; yield; bx('wall', -9, 9, 9.4, y, -9, 9); yield; bx('wall', -9.15, 9.15, y - .05, y + .1, -9.15, 9.15); yield; K.put('wall', new THREE.CylinderGeometry(r + .25, r + .25, .9, 16).translate(0, .45, 0), { y, c: WHITE });
    yield; const tint = [0xa8c4c8, 0xb9c9c4, 0xafc3d0, 0xbfc8c8]; yield; for (let i = 0; i < 16; i++) { const g = new THREE.SphereGeometry(r, 1, 5, i * PI / 8, PI / 8, 0, PI / 2).scale(1, .52, 1); K.put('dome', g, { y: y + .9, c: tint[i % 4] }); if (!lite) { const t = new THREE.TorusGeometry(r, .05, 4, 10, PI / 2).scale(1, .52, 1).rotateY(i * PI / 8); K.put('steel', t, { y: y + .93, c: 0xe3e6e6 }); } } yield; K.put('steel', new THREE.SphereGeometry(.35, 8, 6), { y: y + .9 + r * .52, c: 0xe3e6e6 }); }
  yield; for (const [x, z, w, d, h] of [[-24, -14, 6, 3, 1.5], [-15, -17, 3, 3, 1.8], [22, -15, 7, 3, 1.5], [27, 8, 3, 4, 1.4], [-26, 7, 3, 4, 1.4]]) { yield; bx('grey', x - w / 2, x + w / 2, 9.45, 9.45 + h, z - d / 2, z + d / 2, 0xc2c4c2); if (near) for (let i = 0; i < w - 1; i += 1.5) K.put('dark', new THREE.CylinderGeometry(.5, .5, .1, 10), { x: x - w / 2 + 1 + i, y: 9.5 + h, z, c: 0x596064 }); }

  // --- outside: gravel bed with sculptures, agaves, lanterns, bollards, banners, flags
  yield; for (const [a, b] of [[X0, sg[0] - .5], [sg[1] + .5, X1]]) { yield; bx('lawn', a, b, -.5, .24, Z1, 28.9); for (const q of [[a - .1, b + .1, 28.85, 29.05], [a < 0 ? a - .2 : b, a < 0 ? a : b + .2, Z1 + .5, 29.05]]) bx('edge', q[0], q[1], -.4, .3, q[2], q[3], 0xcfc8ba); }
  yield; for (const q of [[-46.1, -37, 10.8, 11], [-46.1, -37, 19.5, 19.7], [-46.1, -45.9, 10.8, 19.7], [-37.2, -37, 10.8, 19.7]]) bx('edge', q[0], q[1], -.4, .3, q[2], q[3], 0xcfc8ba);
  // benches and litter bins on the forecourt: decoration, no photograph shows where they stand
  yield; for (const [x, z, t] of [[-49.5, -12.5, 1], [-49.5, -1.5, 1], [-49.5, 9.5, 1], [41.5, -6, 1], [41.5, 1, 1]]) { yield; const b = (u0, u1, y0, y1, v0, v1, c) => t ? bx('edge', x + v0, x + v1, y0, y1, z + u0, z + u1, c) : bx('edge', x + u0, x + u1, y0, y1, z + v0, z + v1, c); for (const s of [-.75, .75]) b(s - .13, s + .13, -.1, .4, -.24, .24, 0xb9b3a6); for (const v of [-.2, -.065, .07, .205]) b(-1, 1, .4, .45, v - .05, v + .05, 0x8a5f3c); }
  yield; for (const [x, z] of [[-49.5, -7], [-49.5, 4], [-16.5, 30.2], [16.5, 30.2], [41.5, -2.5]]) { yield; K.put('edge', K.lathe([[0, 0], [.24, 0], [.27, .8], [.22, .8], [.2, .6], [0, .6]], 14), { x, z, c: 0x3d4a48 }); K.put('edge', K.lathe([[.27, .8], [.29, .83], [.27, .86], [.22, .86]], 14), { x, z, c: 0x8d9596 }); }
  yield; bx('gravel', -34.5, -18, -.3, .29, 23.6, 27, 0xe9e5db); yield; bx('gravel', -45.8, -37.2, -.3, .2, 11, 19.5, 0xe9e5db);
  const disc = (x, z, r, c) => { bx('stone', x - .9, x + .9, 0, .45, z - .55, z + .55, 0xa9a59c); K.put('stone', pierced(rect(-.85, .85, 0, 1.9), [Array.from({ length: 20 }, (_, i) => [Math.cos(i * PI / 10) * .6, .97 + Math.sin(i * PI / 10) * .6])], .5), { x, y: .45, z, ry: r, c }); K.put('stone', pierced(rect(-.85, .85, 0, 1.9), [], .5).translate(0, 0, -.5), { x, y: .45, z, ry: r, c: 0x2e3338 }); for (const s of [-1, 1]) K.put('stone', K.box(.05, 1.9, .5).translate(s * .85, 0, -.25), { x, y: .45, z, ry: r, c }); K.put('stone', K.box(1.75, .05, .5).translate(0, 1.9, -.25), { x, y: .45, z, ry: r, c }); };
  yield; disc(-22, 25.4, 0, 0x565c63); yield; disc(-27, 25.6, .7, 0x565c63); yield; { yield; const o = { x: -41.5, z: 15, c: 0x4a3a2c }; yield; K.put('stone', K.box(1.4, .5, 1.4), { ...o, c: 0xa9a59c }); yield; K.put('stone', K.lathe([[0, .5], [.5, .5], [.34, 1.3], [.52, 2.1], [.26, 2.9], [.4, 3.5], [0, 4.1]], 12), o); }
  // agave: one rosette, drawn many times
  yield; for (let i = 0; i < 15; i++) { yield; const a = i * 2.4, up = .25 + (i % 5) * .16, L = .95, g = new THREE.BufferGeometry(), c = Math.cos(a), s = Math.sin(a), P = [[-s * .09, .1, c * .09], [s * .09, .1, -c * .09], [c * L * Math.cos(up), L * Math.sin(up) + .12, s * L * Math.cos(up)]]; g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2)); g.computeVertexNormals(); K.put('agave', g, { c: i % 3 ? 0x5f7f63 : 0x86a07a }); }
  yield; const plants = []; yield; for (let i = 0; i < 44; i++) { yield; const right = i % 2; plants.push([right ? 12.5 + hash(i) * 24 : -13 - hash(i) * 21, 0, 23.2 + hash(i + 50) * 3.6]); } yield; for (let i = 0; i < 20; i++) plants.push([39.5 + hash(i + 9) * 4, 0, 8 + hash(i + 70) * 13]);
  yield; S.many(K.done('agave'), S.mat({ side: two }, 'vec3(1.,.9,.6)*.25'), 'agaves', plants.map(([x, y, z], i) => { const k = .9 + hash(i + 3) * .7; return [x, y, z, k, k, hash(i) * 6.3]; }), 1);
  // lanterns: a slim post and a glass head, as on the forecourt
  yield; K.put('post', K.lathe([[0, 0], [.13, 0], [.1, .5], [.055, .6], [.05, 3.7], [.1, 3.8], [0, 3.8]], 8), { c: 0x3d4a48 }); yield; K.put('post', K.lathe([[.3, 4.45], [.33, 4.5], [0, 4.62]], 4), { c: 0x3d4a48 }); yield; S.many(K.done('post'), S.mat({ roughness: .5 }, 'vec3(.1)'), 'posts', LAMPS.map(([x, z]) => [x, 0, z, 1, 1, PI / 4]), 1);
  yield; { yield; const g = K.lathe([[.1, 3.8], [.29, 4.45]], 4), b = new THREE.MeshBasicMaterial({ color: 0xfff1d6, side: two }); yield; K.put('head', g); yield; const h = S.many(K.done('head'), b, 'heads', LAMPS.map(([x, z]) => [x, 0, z, 1, 1, PI / 4])); yield; S.heads = b; yield; h.userData.cast = false; }
  yield; const bollards = []; yield; for (let i = 0; i < 9; i++) bollards.push([-13 + i * 3.2, 0, 31.1]); yield; K.put('pin', K.lathe([[.11, 0], [.11, .85], [.09, .92], [0, .92]], 10), { c: 0xb9bdbd }); yield; S.many(K.done('pin'), S.mat({ roughness: .35, metalness: .5 }, 'vec3(.15)'), 'bollards', bollards.map(p => [...p, 1, 1, 0]), 1);
  yield; const flag = (x, y, z, h, w) => { K.put('steel', new THREE.CylinderGeometry(.045, .06, h, 6).translate(0, h / 2, 0), { x, y, z, c: 0xe6e6e6 }); poles.push([x, y + h, z, w, y + 1, .045]); }, poles = [];
  yield; flag(X0 - 1, SIDE.h, SIDE.z, 4.6, 2.4); yield; for (const x of [-30, -17, 17, 30]) flag(x, 0, 27.2, 7, 1.8); yield; flags(THREE, S, poles, { lite });
  yield; for (const [x, z] of [[-12.6, 30], [11.9, 30], [-44.5, -6.5], [-44.5, 3.5]]) { yield; bx('dark', x - .04, x + .04, 0, 4.4, z - .04, z + .04, 0x22282b); K.put('art', (() => { const g = new THREE.PlaneGeometry(.8, 2.3).translate(.48, 3, 0), u = g.attributes.uv; for (let j = 0; j < 4; j++) u.setXY(j, (.3 + u.getX(j) * .35) / 4, u.getY(j)); return g; })(), { x, z, ry: x < -20 ? -PI / 2 : 0 }); }

  // --- pictures: pattern of the metal band, invented exhibition pictures, lettering, flag
  yield; const pattern = canvas(THREE, 256, 256, (g, w) => { g.fillStyle = '#5d666e'; g.fillRect(0, 0, w, w); g.strokeStyle = '#d3d6d4'; g.lineWidth = 9; const c = w / 2; for (const [X, Y] of [[c, c], [0, 0], [w, 0], [0, w], [w, w]]) { for (const t of [0, PI / 4]) { g.save(); g.translate(X, Y); g.rotate(t); g.strokeRect(-46, -46, 92, 92); g.restore(); } g.beginPath(); g.arc(X, Y, 17, 0, 7); g.stroke(); } g.lineWidth = 7; for (const t of [0, c, w]) { g.beginPath(); g.moveTo(t, 0); g.lineTo(t, w); g.moveTo(0, t); g.lineTo(w, t); g.stroke(); } }, [.7, 1]);
  yield; const art = canvas(THREE, 2048, 512, g => {
    const at = (i, f) => { g.save(); g.translate(i * 512, 0); g.beginPath(); g.rect(0, 0, 512, 512); g.clip(); f(); g.restore(); };
    at(0, () => { g.fillStyle = '#16295c'; g.fillRect(0, 0, 512, 512); ['#2f57a8', '#4b86c9', '#e0b33a', '#16295c', '#c8502f'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(250 + i * 14, 290 - i * 10, 215 - i * 42, 0, 7); g.fill(); }); });
    at(1, () => { g.fillStyle = '#efbf1f'; g.fillRect(0, 0, 512, 512); for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { g.fillStyle = ['#20407a', '#d3482b', '#1c1c22', '#f4e6c0'][(i * 3 + j * 2) % 4]; if ((i + j) % 2) { g.beginPath(); g.moveTo(56 + i * 80, 56 + j * 80); g.lineTo(136 + i * 80, 56 + j * 80); g.lineTo(56 + i * 80, 136 + j * 80); g.fill(); } } });
    at(2, () => { g.fillStyle = '#a92f26'; g.fillRect(0, 0, 512, 512); g.lineWidth = 34; ['#f0d9a8', '#e58a2c', '#3c1b2e', '#f0d9a8', '#2b6f72'].forEach((c, i) => { g.strokeStyle = c; g.beginPath(); for (let x = -20; x < 540; x += 10) g.lineTo(x, 90 + i * 84 + Math.sin(x / 62 + i * .7) * 34); g.stroke(); }); });
    at(3, () => { g.fillStyle = '#ece4d4'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#23262b'; g.fillRect(60, 70, 150, 370); g.fillStyle = '#2b7a78'; g.beginPath(); g.arc(330, 190, 110, 0, 7); g.fill(); g.fillStyle = '#d98b28'; g.fillRect(250, 320, 200, 120); });
  });
  yield; const name = canvas(THREE, 1024, 512, (g, w) => { g.clearRect(0, 0, w, 512); g.fillStyle = '#e9f0ee'; g.textAlign = 'center'; g.font = '300 250px "Helvetica Neue",Arial,sans-serif'; g.fillText('MMVI', w / 2, 215, 980); g.font = '400 66px "Helvetica Neue",Arial,sans-serif'; g.fillText('MUSÉE MOHAMMED VI', w / 2, 300, 980); g.font = '400 50px "Helvetica Neue",Arial,sans-serif'; g.fillText('ART MODERNE & CONTEMPORAIN', w / 2, 366, 980); g.direction = 'rtl'; g.font = '400 58px "Noto Sans Arabic","Geeza Pro",Tahoma,Arial,sans-serif'; g.fillText('متحف محمد السادس للفن الحديث والمعاصر', w / 2, 452, 980); });
  // streets.js draws its paving a little closer to the eye than it lies: kerbs and low edges must come along, or they would vanish from above
  const along = (o, f) => { const m = S.mat(o, f), was = m.onBeforeCompile; if (site) { m.onBeforeCompile = s => { was(s); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec3 e=eye-mvPosition.xyz; gl_Position=projectionMatrix*vec4(mvPosition.xyz+normalize(e)*min(3.,.02*length(e)+.04),1.); }'); }; m.customProgramCacheKey = () => 'along' + f; } return m; };
  yield; S.add(K.done('edge'), along({ roughness: .8 }, 'vec3(1.,.85,.62)*.28'), 'edge');
  yield; const grass = canvas(THREE, 256, 256, (g, w) => { g.fillStyle = '#5f8a35'; g.fillRect(0, 0, w, w); for (let i = 0; i < 5200; i++) { const k = hash(i + 11); g.fillStyle = `rgba(${60 + k * 70},${104 + k * 62},${30 + k * 36},.55)`; g.fillRect(hash(i) * w, hash(i + 4000) * w, 2, 3 + k * 5); } }, [2.4, 2.4]);
  yield; const felt = canvas(THREE, 256, 256, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); for (let i = 0; i < 500; i++) { g.fillStyle = i % 2 ? 'rgba(120,112,98,.05)' : 'rgba(255,255,255,.25)'; g.beginPath(); g.ellipse(hash(i) * w, hash(i + 900) * w, 4 + hash(i + 70) * 22, 3 + hash(i + 20) * 10, hash(i) * 3, 0, 7); g.fill(); } g.fillStyle = 'rgba(95,90,80,.3)'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 2, w); }, [6, 2]);
  const lit = (bin, o, f, cast = 1) => S.add(K.done(bin), S.mat(o, f), bin, cast);
  yield; lit('wall', { side: two, roughness: .85 }, LIGHT.wall); yield; lit('soffit', { side: two, emissive: 0x45433f }, 'vec3(1.,.86,.62)*.75', 0); yield; lit('inner', { side: two }, LIGHT.inside, 0); yield; lit('grey', { roughness: .7 }, LIGHT.wall, 0); yield; lit('dark', {}, 'vec3(.12)', 0); yield; lit('steel', { roughness: .4, metalness: .3 }, 'vec3(1.,.9,.7)*.2', 0); yield; lit('step', { roughness: .8 }, 'vec3(1.,.86,.62)*.35', 0); yield; lit('lawn', { map: grass, roughness: 1 }, 'vec3(1.,.9,.6)*.12', 0); yield; lit('roof', { map: felt }, '', 0); yield; lit('gravel', { roughness: 1 }, 'vec3(1.,.86,.62)*.2', 0); yield; lit('stone', { side: two, roughness: .6 }, 'vec3(1.,.88,.7)*.4');
  yield; lit('glass', { roughness: .12, metalness: .25, side: two }, 'vec3(3.4,2.7,1.7)*(.55+.45*exp(-max(y-.5,0.)/4.))', 0); yield; lit('dome', { roughness: .18, metalness: .1, side: two }, 'vec3(1.5,1.35,1.1)*.8'); yield; lit('band', { map: pattern, roughness: .5 }, 'vec3(1.,.9,.72)*.5', 0);
  yield; lit('art', { map: art, vertexColors: false, side: two }, 'vec3(1.,.93,.82)*.9', 0); yield; lit('sign', { map: name, vertexColors: false, alphaTest: .35, side: two, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }, 'vec3(.9)', 0);
  yield; const day = new THREE.Color(0xcfd2cb), night = new THREE.Color(0xfff0cf).multiplyScalar(1.7), update = q => { S.update(q); S.heads.color.copy(day).lerp(night, q.night || 0); }; yield; update({});
  return { group: S.g, update };
}
