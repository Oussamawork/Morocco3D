// Moulay El Hassan Stadium and Al Medina Stadium from near: a white skin folded into lozenges of see-through mesh, two tiers of seats under a ring roof, grass open to the sky.
// Frame as in stades-far.js. Outlines and openings: OpenStreetMap.
// Assumed for both: the number of rows, the boxes, the steel under the roof, the back rooms, the square around. No advertising and no club badges are drawn.
import { kit, stage, canvas } from './hassan.js';
import { beam, sheet } from './shapes.js';
import { ring, evenAngles, Mesher, pitchCanvas, seatCanvas } from './stadium.js';
import { HASSAN, MEDINA, skin, edge, shell } from './stades-far.js';
const PI = Math.PI, TAU = PI * 2, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + 8.1) * 43758.5453; return s - Math.floor(s); }, mix = (a, b, t) => a + (b - a) * t;
export const buildMoulayHassan = (THREE, o) => build(THREE, HASSAN, { seats: [[.62, .05, .07], [.5, .03, .05], [.03, .33, .15]], name: ['ملعب مولاي الحسن', 'MOULAY EL HASSAN STADIUM'], glow: 'vec3(1.,.9,.72)*(.34+.3*exp(-y/9.))', ...o });
// coloured light runs round the shell at night, as its lighting maker describes; the colours here are ours
export const buildAlMedina = (THREE, o) => build(THREE, MEDINA, { seats: [[.62, .05, .07], [.5, .03, .05], [.03, .33, .15]], name: ['ملعب المدينة', 'AL MEDINA STADIUM'], glow: 'mix(vec3(1.,.95,.9),mix(vec3(1.,.12,.16),vec3(.1,.9,.4),smoothstep(-.35,.35,sin(atan(vLoc.z,vLoc.x)*3.-uTime*.25))),.75)*(.4+.35*exp(-y/10.))', ...o });

function build(THREE, D, { near = true, site = null, lite = false, seats: TINT, name, glow }) {
  const K = kit(THREE), S = stage(THREE, site), two = THREE.DoubleSide, clock = { value: 0 }, w = new Mesher(), m = new Mesher(), seat = new Mesher(), conc = new Mesher(), st = new Mesher(), lit = new Mesher();
  shell(D, w, m); const out = (p, i, y) => { const v = ring(p, D.a - i, D.b - i, D.n, y); v[2] += D.off; return v; };
  const N = lite ? 84 : 168, strip = (M, A, B, col, k = N, u = 1) => { for (let i = 0; i < k; i++) { const p = i / k * TAU, q = (i + 1) / k * TAU; M.quad(A(p), B(p), B(q), A(q), typeof col === 'function' ? col(i, (p + q) / 2) : col, [[i * u, 0], [i * u, 1], [(i + 1) * u, 1], [(i + 1) * u, 0]]); } };
  // underside of the lower edge and the lining of the roof
  strip(w, p => skin(D, p, 0), p => out(p, D.foot + 1.6, edge(D, p) + .5), [.74, .73, .7]); strip(w, p => out(p, 9, D.top - 1), p => { const v = skin(D, p, 3); v[1] -= .7; return v; }, [.8, .8, .78]); strip(w, p => skin(D, p, 3), p => { const v = skin(D, p, 3); v[1] -= 1.5; return v; }, [.9, .9, .88]);

  // --- the stands: rows run from the grass to the back wall, close to a rectangle below and following the shell above
  const at = (p, f, y) => { const a = ring(p, 55.6, 37.4, 9, y), b = out(p, 5.5, y), t = Math.min(1, f); return [mix(a[0], b[0], t), y, mix(a[2], b[2], t)]; }, HI = D.top - 6.5, sq = lite ? 2 : 1;
  const tier = (rows, f0, f1, y0, y1, id) => { for (let r = 0; r < rows; r += sq) { const g = k => [mix(f0, f1, k / rows), y0 + (y1 - y0) * (k / rows) ** 1.12], [fa, ya] = g(r), [fb, yb] = g(r + sq); for (let i = 0; i < N; i++) { const p = i / N * TAU, q = (i + 1) / N * TAU, aisle = i % 8 === 0, mid = (p + q) / 2, main = id && Math.sin(mid) < -.97 && r < 6, h = hash(i, r + id * 77), band = ((i + r * (id ? 1 : -1)) % 28 + 28) % 28 < 5; const c = main ? [.2, .2, .22] : TINT[band ? 2 : h > .7 ? 1 : 0]; (aisle ? conc : seat).quad(at(p, fa, yb), at(p, fb, yb), at(q, fb, yb), at(q, fa, yb), aisle ? [.72, .71, .68] : c, [[0, 0], [0, 1], [3, 1], [3, 0]]); conc.quad(at(p, fa, ya), at(p, fa, yb), at(q, fa, yb), at(q, fa, ya), aisle ? [.6, .59, .56] : c.map(v => v * .7)); } } };
  const wall = (M, fa, ya, fb, yb, c) => strip(M, p => at(p, fa, ya), p => at(p, fb, yb), c), mid = mix(1.5, HI, .34);
  wall(conc, 0, -1, 0, 1.3, [.78, .77, .74]); tier(12, .02, .4, 1.3, mid, 0); wall(conc, .4, mid, .47, mid, [.6, .59, .57]);
  // boxes and the press behind glass on the main side, an open passage on the others
  wall(lit, .47, mid, .47, mid + 2.9, (i, p) => Math.sin(p) < -.8 ? (i % 2 ? [1, .78, .48] : [.8, .6, .38]) : [.12, .12, .125]); wall(conc, .47, mid + 2.9, .42, mid + 3.1, [.8, .79, .76]); wall(conc, .42, mid + 3.1, .42, mid + 4.1, [.86, .85, .82]); wall(lit, .419, mid + 3.35, .419, mid + 3.85, [.55, .06, .08]);
  tier(17, .42, .97, mid + 4.1, HI, 1); wall(conc, .97, HI, .975, HI + 1.4, [.5, .5, .5]);

  // --- behind the mesh: back of the stands, floors, leaning steel
  strip(conc, p => out(p, 9.5, D.low + 5), p => out(p, 6.5, HI + 1), [.4, .39, .37]); for (const y of [D.low + 4.6, D.low + 9.2]) strip(conc, p => out(p, 11, y), p => out(p, 3.6, y), [.66, .65, .62]);
  const A = evenAngles(D.bays, D.a, D.b, D.n), pull = (v, k) => { const L = Math.hypot(v[0], v[2] - D.off); return [v[0] * (1 - k / L), v[1], (v[2] - D.off) * (1 - k / L) + D.off]; };
  for (let i = 0; i < D.bays; i++) { const p = A[i], q = A[i + 1], c = (p + q) / 2, grey = [.7, .7, .69]; const P = [.1, 1, 1.88].map(t => pull(skin(D, p, t), 1.1)), Q = [.1, 1, 1.88].map(t => pull(skin(D, c, t), 1.1)); for (const k of [0, 1]) { st.bar(P[k], P[k + 1], .34, grey); if (near) { st.bar(Q[k], Q[k + 1], .2, grey); st.bar(P[k], Q[k + 1], .16, grey); } } const n = pull(skin(D, q, 1), 1.1); st.bar(P[1], n, .24, grey);
    // trusses of the ring roof
    const a = skin(D, p, 2.02), b = skin(D, p, 2.97), a1 = [a[0], a[1] - 4.2, a[2]], b1 = [b[0], b[1] - 1.7, b[2]], g = [.78, .78, .77]; a[1] -= .9; b[1] -= .8; st.bar(a, b, .3, g); st.bar(a1, b1, .42, g); const F = (u, v, t) => u.map((x, k) => mix(x, v[k], t)); if (near) for (let k = 0; k < 6; k++) st.bar(F(k % 2 ? a : a1, k % 2 ? b : b1, k / 6), F(k % 2 ? a1 : a, k % 2 ? b1 : b, (k + 1) / 6), .16, g); }
  for (const [t, dy] of [[2.5, 2.9], [2.93, 2]]) strip(st, p => { const v = skin(D, p, t); v[1] -= dy; return v; }, p => { const v = skin(D, p, t); v[1] -= dy - .45; return v; }, [.74, .74, .73], 84);
  for (let i = 0; i < 84; i++) { if (i % 4 === 3) continue; const p = i / 84 * TAU, a = skin(D, p, 2.9), b = skin(D, p + .045, 2.9); a[1] -= 2.1; b[1] -= 2.1; K.put('flood', beam(THREE, a, b, .32, 4)); }

  // --- ground floor: glass set back behind round columns, doors under the arches, paved square
  strip(lit, p => out(p, D.foot + 7, .1), p => out(p, D.foot + 7, D.low + 5), i => i % 5 === 0 ? [.3, .3, .3] : i % 3 ? [.34, .3, .24] : [.5, .42, .3], lite ? 120 : 200); strip(conc, p => out(p, D.foot + 7.2, D.low + 4.8), p => out(p, D.foot + .4, D.low + 4.6), [.7, .68, .64]);
  for (let i = 0; i < D.bays; i++) { const v = out(A[i], D.foot + 2.8, -.4); K.put('stone', K.box(1.5, edge(D, A[i]) + 1.6, 1), { x: v[0], y: v[1], z: v[2], ry: -Math.atan2(v[2] - D.off, v[0]), c: 0xc9b79d }); }
  { const g = new THREE.Shape(Array.from({ length: 80 }, (_, i) => { const v = out(i / 80 * TAU, -7, 0); return new THREE.Vector2(v[0], -v[2]); })); g.holes = [new THREE.Path(Array.from({ length: 60 }, (_, i) => { const v = ring(i / 60 * TAU, 55, 37, 9, 0); return new THREE.Vector2(v[0], -v[2]); }))]; K.put('pave', new THREE.ShapeGeometry(g).rotateX(-PI / 2), { y: .06, c: 0xffffff }); }

  // --- the grass, goals, benches, plain boards
  const lawn = new THREE.PlaneGeometry(114, 77).rotateX(-PI / 2); K.put('run', lawn, { y: .05, c: 0x2f7a2c }); K.put('turf', new THREE.PlaneGeometry(105, 68).rotateX(-PI / 2), { y: .09 });
  for (const s of [-1, 1]) { const x = s * 52.5, W = [1, 1, 1]; for (const z of [-3.66, 3.66]) { st.bar([x, 0, z], [x, 2.44, z], .13, W); st.bar([x, 2.44, z], [x + s * 2, 0, z], .05, W); } st.bar([x, 2.44, -3.66], [x, 2.44, 3.66], .13, W); K.put('board', K.box(.2, .95, 62), { x: s * 55, y: .05, c: 0x1f6a46 }); K.put('board', K.box(9, 2.1, 1.5), { x: s * 13, y: .05, z: -36.6, c: 0xdfe3e4 }); } K.put('board', K.box(98, .95, .2), { z: 36.6, y: .05, c: 0x8d2029 });

  // --- outside: the name on a stone wall, young trees, lamps with two arms, flags over the main entrance
  const wallAt = name[1][0] === 'M' ? [-104, -58, -2.3] : [-86, -52, -2.35], [sx, sz, sr] = wallAt; K.put('stone', K.box(15, 2.6, .7), { x: sx, y: -.5, z: sz, ry: sr, c: 0xa9a295 }); K.put('stone', K.box(14.6, 2.3, .8), { x: sx, y: 2.1, z: sz, ry: sr, c: 0x3f3f3d }); K.put('name', new THREE.PlaneGeometry(13.6, 1.95).translate(0, 3.25, .43), { x: sx, z: sz, ry: sr + PI / 2 * 0 }); K.put('name', new THREE.PlaneGeometry(13.6, 1.95).translate(0, 3.25, .43), { x: sx, z: sz, ry: sr + PI });
  const trees = [], far = near ? 34 : 17; for (let i = 0; i < far; i++) { const p = (i + .5) / far * TAU, v = out(p, -5.2, 0); K.put('stone', K.lathe([[0, 0], [.1, 0], [.07, 2.2], [0, 2.2]], 5), { x: v[0], y: .05, z: v[2], c: 0x6d5a44 }); trees.push([v[0], 2.9, v[2], .95 + hash(i) * .35, 1 + hash(i, 2) * .3, i, [[.09, .17, .04], [.13, .22, .05]][i % 2]]); }
  S.many(new THREE.IcosahedronGeometry(1, 1), S.mat({ vertexColors: false }, 'vec3(1.,.9,.6)*.16'), 'trees', trees, 1);
  for (let i = 0; i < 20; i++) { const p = i / 20 * TAU + .08, v = out(p, -6.4, 0), t = -Math.atan2(v[2] - D.off, v[0]); K.put('pole', K.lathe([[0, 0], [.2, 0], [.16, .9], [.07, 1], [.05, 7], [0, 7]], 6), { x: v[0], z: v[2] }); K.put('pole', K.box(1.9, .07, .07), { x: v[0], y: 6.8, z: v[2], ry: t }); for (const s of [-.9, .9]) K.put('lamp', K.box(.3, .4, .3), { x: v[0] + Math.cos(t) * s, y: 6.3, z: v[2] - Math.sin(t) * s }); }
  for (let i = -3; i <= 3; i++) { const z = -D.b + D.off - 5.5; K.put('pole', K.lathe([[0, 0], [.07, 0], [.04, 9], [0, 9]], 6), { x: i * 5, z }); K.put('flag', sheet(THREE, Array.from({ length: 3 }, (_, j) => Array.from({ length: 7 }, (_, k) => { const t = k / 6; return [i * 5 + 2.1 * t, 8.9 - .7 * j - t * t * .3, z + Math.sin(t * 6 + i) * .14 * t, t, 1 - j / 2]; })))); }

  // --- surfaces. Under the roof the sun only comes in through the opening
  const shade = o => { if (!site) return o; const was = o.onBeforeCompile, key = o.customProgramCacheKey; o.onBeforeCompile = s => { was(s); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n { vec3 h=vLoc+sunL*max(0.,${D.lid.toFixed(1)}-vLoc.y)/max(sunL.y,.03); float e=pow(abs(h.x)/${D.A.toFixed(1)},6.)+pow(abs(h.z)/${D.B.toFixed(1)},6.),q=1.-smoothstep(.9,1.12,e); reflectedLight.directDiffuse*=.06+.94*q; reflectedLight.directSpecular*=q; reflectedLight.indirectDiffuse*=.85; }`); }; o.customProgramCacheKey = () => key() + 'shade' + D.A; return o; };
  const timed = o => { const was = o.onBeforeCompile; o.onBeforeCompile = s => { was(s); s.uniforms.uTime = clock; s.fragmentShader = 'uniform float uTime;\n' + s.fragmentShader; }; return o; };
  const dots = canvas(THREE, 64, 64, (g, k) => { g.fillStyle = '#fff'; g.fillRect(0, 0, k, k); g.globalCompositeOperation = 'destination-out'; for (const [x, y] of [[16, 16], [48, 48]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } }, [.5, .5]);
  const slab = canvas(THREE, 256, 256, (g, k) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const c = 190 + hash(i, j) * 26 | 0; g.fillStyle = `rgb(${c},${c - 5},${c - 13})`; g.fillRect(i * 32, j * 32, 31, 31); } }, [6.4, 6.4]);
  const pc = pitchCanvas(), grass = new THREE.CanvasTexture(pc); grass.colorSpace = THREE.SRGBColorSpace; grass.anisotropy = 8; const chairs = new THREE.CanvasTexture(seatCanvas()); chairs.colorSpace = THREE.SRGBColorSpace; chairs.wrapS = chairs.wrapT = THREE.RepeatWrapping; chairs.anisotropy = 8;
  const board = canvas(THREE, 1024, 148, (g, W, h) => { g.fillStyle = '#3b3b39'; g.fillRect(0, 0, W, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.font = '700 58px "Noto Kufi Arabic","Geeza Pro",Tahoma,sans-serif'; g.fillText(name[0], W / 2, 44, W - 60); g.direction = 'ltr'; g.font = '700 52px Arial,"Liberation Sans",sans-serif'; g.fillText(name[1], W / 2, 110, W - 60); }, null);
  const flag = canvas(THREE, 96, 64, (g, W, h) => { g.fillStyle = '#c1272d'; g.fillRect(0, 0, W, h); g.strokeStyle = '#006233'; g.lineWidth = 3.4; g.beginPath(); for (let i = 0; i < 5; i++) { const a = -PI / 2 + i * PI * 4 / 5; g[i ? 'lineTo' : 'moveTo'](W / 2 + Math.cos(a) * 16, h / 2 + 1 + Math.sin(a) * 16); } g.closePath(); g.stroke(); }, null);
  const uvs = (g, f) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, ...f(p.getX(i), p.getY(i), p.getZ(i))); return g; };
  S.add(w.geo(THREE), timed(S.mat({ side: two, roughness: .62 }, glow)), 'shell', 1);
  S.add(conc.geo(THREE), shade(S.mat({ side: two }, 'vec3(1.,.93,.8)*.5')), 'concrete'); S.add(seat.geo(THREE), shade(S.mat({ side: two, map: chairs }, 'vec3(1.,.95,.86)*.85')), 'seats'); S.add(st.geo(THREE), S.mat({ side: two, roughness: .5, metalness: .2 }, 'vec3(1.,.93,.8)*.55'), 'steel'); S.add(lit.geo(THREE), S.mat({ side: two, roughness: .2, metalness: .2 }, 'vec3(2.6,2.1,1.5)*.8'), 'rooms');
  const skins = { stone: [{}, 'vec3(1.,.86,.62)*.4', 1], pave: [{ map: slab, side: two }, 'vec3(1.,.9,.75)*.4'], run: [{}, 'vec3(1.,1.,.9)*.8'], board: [{}, 'vec3(.9)'], name: [{ map: board }, 'vec3(1.2)'], flag: [{ map: flag, side: two }, 'vec3(.7)'], pole: [{ color: 0x2f3532, roughness: .5 }, 'vec3(.3)'] };
  for (const [k, [o, f, c]] of Object.entries(skins)) { const q = S.mat(o, f); S.add(k === 'pave' ? uvs(K.done(k), (x, y, z) => [x, z]) : K.done(k), k === 'run' || k === 'board' ? shade(q) : q, k, c); }
  S.add(K.done('turf'), shade(S.mat({ map: grass, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }, 'vec3(1.,1.,.94)*1.05')), 'pitch');
  S.lamp(K.done('flood'), 0xf4f8ff, 2.6); S.lamp(K.done('lamp'), 0xffe0ac, 1.4);
  S.add(uvs(m.geo(THREE), (x, y, z) => [x + z * .7, y]), timed(S.mat({ map: dots, transparent: true, opacity: .9, side: two, roughness: .8 }, glow + '*.9')), 'mesh', 1).renderOrder = 2;
  const update = o => { clock.value = o.time || 0; S.update(o); }; update({}); return { group: S.g, update };
}
