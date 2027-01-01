// Rabat and Salé's monuments. Positions, footprints and angles come from the map; shapes are simplified by hand.
import * as THREE from 'three';
import { toLocal } from './geo.js';
import { lit, glow } from './models.js';
const V2 = THREE.Vector2;

// rammed earth and cut stone, drawn once
function stone(base, dark, holes, seed = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 256, 256); let s = seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 1500; i++) { g.fillStyle = r() < .5 ? `rgba(0,0,0,${r() * .07})` : `rgba(255,235,205,${r() * .09})`; const w = 4 + r() * 26; g.fillRect(r() * 256, r() * 256, w, 2 + r() * 7); }
  g.fillStyle = dark; if (holes) for (let y = 16; y < 256; y += 42) for (let x = 12; x < 256; x += 40) g.fillRect(x + (y / 42 | 0) % 2 * 20, y, 4, 4); else { g.globalAlpha = .35; for (let y = 0; y < 256; y += 21) { g.fillRect(0, y, 256, 1.5); for (let x = (y / 21 | 0) % 2 * 20; x < 256; x += 40) g.fillRect(x, y, 1.5, 21); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const TEX = {}, tex = k => TEX[k] ||= { tabia: () => stone('#c2a07e', '#7b5c40', 1, 3), ochre: () => stone('#b48f6c', '#6d4f35', 1, 9), cut: () => stone('#d0b08a', '#6b5238', 0, 5), pale: () => stone('#dcc7a6', '#8a7355', 0, 11) }[k]();
// Floodlights at night: bright at the foot, fading upwards, in fans; tops stay dark. tall: metres in one step of the texture, reach: how high the light climbs, raise: for the merlons, which sit on top.
const flood = (m, tall, reach, raise = 0) => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFlood;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvFlood=vec3(uv.x,uv.y*${tall.toFixed(1)},normal.z);\n#ifdef USE_INSTANCING\nvFlood.y+=${raise.toFixed(1)};\n#endif`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFlood;').replace('#include <emissivemap_fragment>', `{ float h=max(vFlood.y,0.)/${reach.toFixed(1)}, fan=mix(.45+.55*pow(.5+.5*cos(vFlood.x*6.2832),1.4),1.,min(1.,h*1.3)); totalEmissiveRadiance*=diffuseColor.rgb*(.44+1.6*exp(-h*1.7)*fan)*(1.-.75*abs(vFlood.z)); }`); }; m.customProgramCacheKey = () => `flood${tall}_${reach}_${raise}`; return m; };
const MATS = {}, mat = (k, glowK = .3) => MATS[k] ||= flood(Object.assign(lit(0xffffff, 0xff9c50, glowK), { map: tex(k) }), 8, 7, 8.6);
const plain = {}, col = (c, k = .15, e = 0xffd9a0) => plain[c + '_' + k] ||= lit(c, e, k);
const add = (g, geo, m, x = 0, y = 0, z = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.z = rz; g.add(o); return o; };
// box whose texture repeats every 8 m
const boxG = (w, d, h) => { const g = new THREE.BoxGeometry(w, d, h), u = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position; for (let i = 0; i < u.count; i++) { const a = Math.abs(n.getX(i)) > .5 ? p.getY(i) : p.getX(i), b = Math.abs(n.getZ(i)) > .5 ? p.getY(i) : p.getZ(i) + h / 2; u.setXY(i, a / 8, b / 8); } return g; };
const box = (g, w, d, h, m, x, y, z = 0, rz = 0) => add(g, boxG(w, d, h), m, x, y, z + h / 2, rz);
const cyl = (g, r1, r2, h, m, x, y, z = 0, n = 16) => { const q = new THREE.CylinderGeometry(r2, r1, h, n); q.rotateX(Math.PI / 2); return add(g, q, m, x, y, z + h / 2); };
const merlons = (g, w, d, z, m, s = 1.1) => { const at = (L, f) => { const n = Math.max(2, Math.round(L / (s * 1.9))); for (let i = 0; i < n; i++) f((i + .5) / n * L - L / 2); }; const q = boxG(s, .7, s * 1.15), r = boxG(.7, s, s * 1.15), P = []; at(w, x => { P.push([q, x, d / 2 - .4], [q, x, -d / 2 + .4]); }); at(d, y => { P.push([r, w / 2 - .4, y], [r, -w / 2 + .4, y]); }); for (const [k, x, y] of P) add(g, k, m, x, y, z + s * .57); };

// pointed horseshoe arch, the signature of every Almohad gate
function arch(w, h, up = 0) { const s = new THREE.Path(), r = w / 2, cy = h - r * 1.12; s.moveTo(-r * .84, up); s.lineTo(-r * .84, cy - r * .42); s.absarc(0, cy, r, Math.PI * 1.16, Math.PI * .56, true); s.lineTo(0, h); s.absarc(0, cy, r, Math.PI * .44, -Math.PI * .16, true); s.lineTo(r * .84, up); s.closePath(); return s; }
function face(W, H, w, h, t) { const s = new THREE.Shape([new V2(-W / 2, 0), new V2(W / 2, 0), new V2(W / 2, H), new V2(-W / 2, H)]); s.holes.push(arch(w, h)); const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 14 }); g.rotateX(Math.PI / 2); g.translate(0, t / 2, 0); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 8, u.getY(i) / 8); return g; }
function halo(w, h, k, t = .5) { const s = new THREE.Shape(arch(w * k, h + w * (k - 1) * .56).getPoints(16)); s.holes.push(arch(w, h)); const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 14 }); g.rotateX(Math.PI / 2); g.translate(0, t / 2, 0); return g; }

// a gate: arch between two towers, facing ±y
function gate({ w, d, h, tw, th = h + 2, td = d, aw, ah, m = 'cut', top = true, deep = true }) {
  return () => { const g = new THREE.Group(), s = mat(m), dk = col(0x3b2a1c, .3, 0xff8a3c), trim = mat('pale'), mid = w - tw * 2;
    for (const y of [d / 2 - 1.1, -d / 2 + 1.1]) { add(g, face(mid + 1, h, aw, ah, 2.2), s, 0, y); add(g, halo(aw, ah, 1.32), trim, 0, y + Math.sign(y) * 1.1); add(g, halo(aw * 1.42, ah + aw * .24, 1.1), s, 0, y + Math.sign(y) * 1.25); box(g, mid * .92, .6, .8, trim, 0, y + Math.sign(y) * 1.2, h - 2.2); }
    if (deep) { box(g, mid, d - 4, h - ah - .6, s, 0, 0, ah + .6); for (const x of [1, -1]) box(g, (mid - aw) / 2, d - 4, ah + .6, s, x * (aw / 2 + (mid - aw) / 4), 0); add(g, new THREE.PlaneGeometry(aw, d - 4), dk, 0, 0, .15); }
    for (const x of [1, -1]) { box(g, tw, td, th, s, x * (w / 2 - tw / 2), 0); if (top) { const q = new THREE.Group(); q.position.set(x * (w / 2 - tw / 2), 0, th); merlons(q, tw, td, 0, s); g.add(q); } }
    if (top) { const q = new THREE.Group(); q.position.z = h; merlons(q, mid, d, 0, s); g.add(q); } return g; };
}
function cathedral() { const g = new THREE.Group(), w = col(0xf5f2ea, .5), dk = col(0x57646d, .7, 0xffc878), roof = col(0xe9e4d8, .2); box(g, 40, 15, 15, w, -3, 0); box(g, 13, 34, 14, w, -9, 0); cyl(g, 9, 9, 14, w, -24, 0); const r = add(g, new THREE.CylinderGeometry(7.4, 7.4, 40, 24, 1, false, 0, Math.PI), roof, -3, 0, 13.5); r.rotation.set(0, 0, Math.PI / 2);
  for (const y of [9.6, -9.6]) { box(g, 8.4, 8.4, 29, w, 21, y); box(g, 6.6, 6.6, 6, w, 21, y, 29); box(g, 4.8, 4.8, 5, w, 21, y, 35); box(g, .5, .5, 4, dk, 21, y, 40); for (const z of [9, 17, 24]) for (const a of [-1, 0, 1]) box(g, .5, 1, 5, dk, 25.1, y + a * 2.1, z); }
  box(g, 5, 11, 20, w, 20, 0); for (const y of [-3, 0, 3]) box(g, .5, 1.8, 11, dk, 22.6, y, 6); for (let i = 0; i < 9; i++) for (const y of [7.7, -7.7]) box(g, 1.3, .4, 7, dk, -20 + i * 4.2, y, 5); return g; }
function fort(w, d, h, m = 'pale', guns = 0) { return () => { const g = new THREE.Group(), s = mat(m); box(g, w, d, h, s, 0, 0); const q = new THREE.Group(); q.position.z = h; merlons(q, w, d, 0, s, 1.5); g.add(q); if (guns) { const c = col(0x4a5257, .05); for (const x of [-w / 5, w / 5]) { cyl(g, 4, 3.6, 3, c, x, 0, h); const b = new THREE.CylinderGeometry(.5, .8, 14, 10); const o = add(g, b, c, x, d / 3, h + 3); o.rotation.x = .12; } } return g; }; }
function chellahMinaret() { const g = new THREE.Group(), s = mat('cut'); box(g, 4.2, 4.2, 13, s, 0, 0); box(g, 2.6, 2.6, 3.6, s, 0, 0, 13); const zel = col(0x2f8f86, .2); for (let r = 0; r < 4; r++) { const f = new THREE.Group(); f.rotation.z = r * Math.PI / 2; box(f, 3.2, .2, 3.6, zel, 0, -2.15, 8); g.add(f); } const n = new THREE.CylinderGeometry(1.7, 1, .9, 12); n.rotateX(Math.PI / 2); add(g, n, col(0x6d5a41, 0), 0, 0, 17); cyl(g, .25, .15, 1.1, col(0xffffff, 0), .2, 0, 17.4, 6); return g; }
function ruins() { const g = new THREE.Group(), s = mat('pale'); let k = 5; const r = () => (k = k * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 70; i++) { const a = r() < .5; box(g, a ? 5 + r() * 14 : .8, a ? .8 : 5 + r() * 12, .8 + r() * 2.2, s, (r() - .5) * 105, (r() - .5) * 62); } for (let i = 0; i < 16; i++) cyl(g, .55, .5, 2.5 + r() * 3.6, s, -40 + i % 8 * 6, 34 + (i / 8 | 0) * 9, 0, 9); return g; }
function telecom() { const g = new THREE.Group(), n = document.createElement('canvas'); n.width = 64; n.height = 256; const x = n.getContext('2d'); const draw = night => { x.fillStyle = night ? '#04070c' : '#5f7f97'; x.fillRect(0, 0, 64, 256); for (let r = 0; r < 32; r++) for (let c = 0; c < 16; c++) { const f = Math.abs(Math.sin(r * 71.3 + c * 33.7) * 43758.5) % 1; x.fillStyle = night ? f > .5 ? '#ffdfa6' : '#0b1220' : f > .5 ? '#86a7bd' : '#6f91a9'; x.fillRect(c * 4 + .5, r * 8 + 1.5, 3, 5); } const t = new THREE.CanvasTexture(n); t.image = Object.assign(document.createElement('canvas'), { width: 64, height: 256 }); t.image.getContext('2d').drawImage(n, 0, 0); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; };
  const m = new THREE.MeshPhongMaterial({ map: draw(0), emissiveMap: draw(1), emissive: 0xffffff, emissiveIntensity: 0, shininess: 80, specular: 0x667788 }); m.userData.k = 1; glow.push(m); const w = col(0xe9ebea, .4); for (const s of [1, -1]) { box(g, 15, 26, 76, m, s * 17, 0); box(g, 3, 27, 82, w, s * 26, 0); } box(g, 50, 26, 13, m, 0, 0, 74); box(g, 55, 27, 2.4, w, 0, 0, 87); box(g, 56, 42, 8, w, 0, 0); return g; }
function koubba() { const g = new THREE.Group(), w = col(0xf8f6ef, .4); box(g, 12, 12, 7, w, 0, 0); const s = new THREE.SphereGeometry(5.2, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2); s.rotateX(Math.PI / 2); add(g, s, col(0x2a8a58, .2), 0, 0, 7); box(g, 20, 9, 4.5, w, 13, 0); return g; }

// d: rotation in degrees from the mapped footprint
export const MONUMENTS = [
  { id: 'babrouah', at: [-6.83757, 34.01282], z: 36, d: 105, h: 13, build: gate({ w: 28.7, d: 26, h: 12, tw: 8.4, th: 12.6, aw: 6, ah: 8.2, m: 'cut' }) },
  { id: 'babelhad', at: [-6.84039, 34.02194], z: 16.4, d: 105, h: 14, build: gate({ w: 24, d: 18, h: 11.5, tw: 7.2, th: 14, aw: 4.6, ah: 6.6, m: 'tabia' }) },
  { id: 'baboudaia', at: [-6.83669, 34.03105], z: 23.6, d: 128, h: 16, build: gate({ w: 38, d: 15, h: 14.5, tw: 11, th: 13.5, td: 17, aw: 5.6, ah: 8.4, m: 'cut' }) },
  { id: 'lamrissa', at: [-6.82028, 34.03312], z: 4.8, d: 63, h: 22, build: gate({ w: 24, d: 8.5, h: 15, tw: 5, th: 20.5, td: 8.5, aw: 9, ah: 10.6, m: 'tabia' }) },
  { id: 'lakhmiss', at: [-6.81795, 34.03643], z: 15, d: 152, h: 14, build: gate({ w: 24.3, d: 20, h: 11, tw: 7, th: 13, aw: 4.4, ah: 6.4, m: 'tabia' }) },
  { id: 'maalga', at: [-6.8288, 34.03842], z: 14.6, d: 47, h: 12, build: gate({ w: 16, d: 12.3, h: 9.5, tw: 4.2, th: 11, aw: 3.8, ah: 5.8, m: 'tabia' }) },
  { id: 'chellahgate', at: [-6.82316, 34.00681], z: 54.2, d: 142, h: 14, build: gate({ w: 13.8, d: 9, h: 9.4, tw: 4.4, th: 11.6, td: 10, aw: 3.6, ah: 6, m: 'ochre' }) },
  { id: 'chellahmin', at: [-6.82032, 34.0069], z: 26.4, d: 49, h: 18, quiet: true, build: chellahMinaret }, { id: 'sala', at: [-6.82028, 34.0073], z: 27.6, d: 38, h: 6, build: ruins },
  { id: 'cathedral', at: [-6.83134, 34.01787], z: 34.4, d: 28.5, h: 44, build: cathedral }, { id: 'rottembourg', at: [-6.85098, 34.02499], z: 13, d: 48, h: 14, build: fort(44, 30, 9.5, 'pale', 1) },
  { id: 'khanzira', at: [-6.83552, 34.03332], z: 5.5, d: 45, h: 14, build: fort(70, 19, 12, 'ochre') }, { id: 'borjmellah', at: [-6.82057, 34.03259], z: 4.3, d: 15, h: 13, quiet: true, build: fort(11, 10, 11, 'tabia') },
  { id: 'benachir', at: [-6.83163, 34.04277], z: null, d: 20, h: 13, build: koubba }, { id: 'telecom', at: [-6.8712, 33.958], z: 66.6, d: 161, h: 92, build: telecom },
];
// named on the map, drawn from their real footprints
export const NAMED = [
  { id: 'bnrm', at: [-6.84268, 34.00792], h: 40 }, { id: 'mmvi', at: [-6.83288, 34.01523], h: 22 }, { id: 'parlement', at: [-6.83649, 34.01761], h: 20 }, { id: 'archeo', at: [-6.83159, 34.01376], h: 14 }, { id: 'theatremv', at: [-6.83326, 34.02033], h: 24 },
  { id: 'medersa', at: [-6.82723, 34.03988], h: 18 }, { id: 'mosqueesale', at: [-6.82715, 34.04049], h: 34 }, { id: 'mosqueerabat', at: [-6.83362, 34.02601], h: 34 }, { id: 'pontm6', at: [-6.7597, 33.93785], h: 200 }, { id: 'ponth2', at: [-6.8195, 34.0262], h: 16 }, { id: 'zoo', at: [-6.8954, 33.9535], h: 12 }, { id: 'medinasale', at: [-6.8225, 34.0415], h: 16 }, { id: 'airport', at: [-6.7515, 34.0480], h: 20 }, { id: 'chellah', at: [-6.8216, 34.0062], h: 24, land: 17 },
];

export function ramparts(d) {
  const g = new THREE.Group(), P = [], U = [], I = [], M = [], H = 8.6, T = 1.15;
  for (const l of d.w) for (let i = 0; i + 1 < l.length; i++) { const [x0, y0, z0] = l[i], [x1, y1, z1] = l[i + 1], L = Math.hypot(x1 - x0, y1 - y0); if (L < .4) continue; const nx = -(y1 - y0) / L * T, ny = (x1 - x0) / L * T, b = P.length / 3; for (const [x, y, z, u] of [[x0, y0, z0, 0], [x1, y1, z1, L / 8]]) for (const s of [1, -1]) for (const v of [-2, H]) { P.push(x + nx * s, y + ny * s, z + v); U.push(u, v / 8); }
    I.push(b, b + 1, b + 4, b + 4, b + 1, b + 5, b + 2, b + 6, b + 3, b + 6, b + 7, b + 3, b + 1, b + 3, b + 5, b + 5, b + 3, b + 7); const n = Math.floor(L / 2.1), a = Math.atan2(y1 - y0, x1 - x0); for (let k = 0; k < n; k++) { const t = (k + .5) / n; M.push([x0 + (x1 - x0) * t + nx * .6, y0 + (y1 - y0) * t + ny * .6, z0 + (z1 - z0) * t + H + .55, a]); } }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); const f = q.toNonIndexed(); f.computeVertexNormals(); const m = mat('tabia', .22); m.side = THREE.DoubleSide; g.add(new THREE.Mesh(f, m));
  const im = new THREE.InstancedMesh(boxG(1.1, .8, 1.1), m, M.length), o = new THREE.Object3D(); M.forEach(([x, y, z, a], i) => { o.position.set(x, y, z); o.rotation.z = a; o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); g.add(im);
  for (const [x, y, z, w, dd, a] of d.t) { const t = new THREE.Group(); box(t, w, dd, 13, m, 0, 0, -2); const c = new THREE.Group(); c.position.z = 11; merlons(c, w, dd, 0, m); t.add(c); t.position.set(x, y, z); t.rotation.z = a; g.add(t); } return g;
}
export function minarets(list) {
  const g = new THREE.Group(), n = list.length, o = new THREE.Object3D(), c = new THREE.Color(), S = [0xf4efe2, 0xe6cfa9, 0xd9b48a, 0xf7f4ea], cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 256); x.fillStyle = '#b9a284'; for (const [y, h] of [[34, 40], [98, 40], [170, 30]]) for (const i of [0, 1]) { x.fillRect(12 + i * 23, y + 8, 17, h); x.beginPath(); x.arc(20.5 + i * 23, y + 9, 8.5, Math.PI, 0); x.fill(); } x.fillStyle = '#2f8a6c'; x.fillRect(4, 10, 56, 12); x.fillStyle = '#e9e1cf'; for (let i = 0; i < 9; i++) x.fillRect(5 + i * 6.2, 12, 3, 8); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const m = flood(lit(0xffffff, 0xffc070, .42), 25, 15); m.map = t; const w = lit(0xffffff, 0xffb868, .26), gold = lit(0xd9b24a, 0xffc040, .6), mk = (q, k) => { const i = new THREE.InstancedMesh(q, k, n); g.add(i); return i; };
  const u = new THREE.BoxGeometry(1, 1, 1), cap = new THREE.SphereGeometry(.5, 10, 7), sh = mk(u, m), rim = mk(u, w), lan = mk(u, w), dome = mk(cap, w), ball = mk(new THREE.SphereGeometry(.5, 7, 5), gold);
  list.forEach(([X, Y, z, H, W, a], i) => { const r = a, set = (im, sx, sy, sz, zz) => { o.position.set(X, Y, z + zz); o.rotation.z = r; o.scale.set(sx, sy, sz); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }; const l = W * .52, lh = W * .95; set(sh, W, W, H + 3, H / 2 - 1.5); set(rim, W * 1.1, W * 1.1, .9, H + .3); set(lan, l, l, lh, H + .6 + lh / 2); set(dome, l * 1.02, l * 1.02, l * 1.1, H + .6 + lh); set(ball, .7, .7, 2.4, H + .6 + lh + l * .5 + 1.1); c.set(S[i * 7 % 4]); sh.setColorAt(i, c); rim.setColorAt(i, c); lan.setColorAt(i, c); }); return g;
}
// Pont Mohammed VI: 954 m, main span 376 m, pylons of 197 and 186 m shaped like a pointed eye
export function cableBridge(deckZ) {
  const g = new THREE.Group(), con = col(0xe9e6de, .55), [x0, y0] = toLocal(-6.7597, 33.93354), [x1, y1] = toLocal(-6.7597, 33.94216), L = Math.hypot(x1 - x0, y1 - y0), C = [];
  const cab = new THREE.LineBasicMaterial({ color: 0xf6f4ee, transparent: true, opacity: .8 });
  for (const [s, base, top] of [[L / 2 - 188, 12, 209], [L / 2 + 188, 14, 200]]) { const y = y0 + (y1 - y0) * s / L, x = x0 + (x1 - x0) * s / L, dz = deckZ(s / L), hh = top - base;
    for (const k of [1, -1]) { const pts = []; for (let i = 0; i <= 26; i++) { const t = i / 26, w = 13 + 15 * Math.sin(Math.min(1, t / .52) * Math.PI / 2) ** 1.4 * (t < .52 ? 1 : 1) , r = t < .52 ? w : 28 * Math.cos((t - .52) / .48 * Math.PI / 2) ** .85 + .8; pts.push(new THREE.Vector3(x + k * r, y, base + t * hh)); } const q = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 3.1, 8); g.add(new THREE.Mesh(q, con)); }
    box(g, 50, 6, 5, con, x, y, dz - 7); box(g, 9, 7, 26, con, x, y, top - 27); box(g, 44, 26, 6, con, x, y, base - 4);
    for (const k of [1, -1]) for (const dir of [1, -1]) for (let i = 1; i <= 19; i++) { const a = i * 9.5 * dir; C.push(x + k * 1.5, y, top - 26 + i * 1.25, x + k * 13.5, y + a, deckZ((s + a) / L) + .6); } }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(C, 3)); g.add(new THREE.LineSegments(q, cab)); return g;
}
