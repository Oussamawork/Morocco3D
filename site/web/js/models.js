// Simple hand-made models. Units are metres; x = east, y = north, z = up.
import * as THREE from 'three';
const M = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
export const glow = [];                                         // materials that light up at night
export const lit = (c, e, k = 1, o = {}) => { const m = M(c, { emissive: e, ...o }); m.userData.k = k; m.emissiveIntensity = 0; glow.push(m); return m; };
const mesh = (g, m, x = 0, y = 0, z = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.z = rz; return o; };
const box = (w, d, h, m, x, y, z = 0, rz) => mesh(new THREE.BoxGeometry(w, d, h), m, x, y, z + h / 2, rz);
const cyl = (r1, r2, h, m, x, y, z = 0, n = 20) => { const g = new THREE.CylinderGeometry(r2, r1, h, n); g.rotateX(Math.PI / 2); return mesh(g, m, x, y, z + h / 2); };

function hassan() {                                             // unfinished minaret, 44 m, with the field of columns
  const g = new THREE.Group(), stone = lit(0xc9a07c, 0xff9a4a, .55), dark = M(0x94694a), pale = lit(0xf0e4cd, 0xffb066, .2), a = .42;
  const t = new THREE.Group(); t.add(box(16.2, 16.2, 44, stone, 0, 0));
  for (const r of [0, 1, 2, 3]) {                               // blind arches on each face
    const f = new THREE.Group(); f.rotation.z = r * Math.PI / 2;
    for (const [z, h, n] of [[8, 9, 3], [21, 8, 3], [32, 9, 5]]) for (let i = 0; i < n; i++) f.add(box(9.6 / n, .5, h, dark, (i - (n - 1) / 2) * 11.5 / n, -8.2, z));
    t.add(f);
  }
  t.add(box(17, 17, .8, stone, 0, 0, 43.5)); t.rotation.z = a; g.add(t);
  const cols = [], c = Math.cos(a), s = Math.sin(a);
  for (let i = -9; i <= 9; i++) for (let j = 0; j < 15; j++) { if (Math.abs(i) < 1 && j < 2) continue; const x = i * 6.6, y = -22 - j * 7.6; cols.push([x * c - y * s, x * s + y * c, (i * 7 + j * 13) % 5 ? 3.4 : 1.7]); }
  const geo = new THREE.CylinderGeometry(.75, .8, 1, 9); geo.rotateX(Math.PI / 2);
  const im = new THREE.InstancedMesh(geo, pale, cols.length), m = new THREE.Matrix4();
  cols.forEach(([x, y, h], i) => { m.makeScale(1, 1, h).setPosition(x, y, h / 2); im.setMatrixAt(i, m); }); g.add(im);
  return g;
}
function mausoleum() {
  const g = new THREE.Group(), white = lit(0xf6f3ea, 0xfff0cc, .45), green = M(0x1d7a50), gold = lit(0xd8b04a, 0xffc040, .6);
  g.add(box(30, 30, 3.4, white, 0, 0)); g.add(box(21, 21, 11, white, 0, 0, 3.4));
  for (let r = 0; r < 4; r++) { const f = new THREE.Group(); f.rotation.z = r * Math.PI / 2; for (const x of [-6, 0, 6]) f.add(box(3.4, .4, 7, M(0x7a6a52), x, -10.6, 4)); g.add(f); }
  const roof = mesh(new THREE.ConeGeometry(13.6, 8, 4), green, 0, 0, 18.4); roof.rotation.set(Math.PI / 2, Math.PI / 4, 0); g.add(roof);
  g.add(cyl(.5, .1, 4, gold, 0, 0, 22, 8)); g.rotation.z = .42; return g;
}
function towerM6() {                                            // 250 m, 55 floors, a rocket on its launch pad
  const g = new THREE.Group(), n = 40, N = 56, pos = [], uv = [], idx = [];
  const prof = t => t < .06 ? mix(24, 20.5, t / .06) : t < .55 ? 20.5 + Math.sin((t - .06) / .49 * Math.PI) * 1.8 : 20.5 * Math.pow(1 - ((t - .55) / .45) ** 2.3 * .93, .62);
  const mix = (a, b, t) => a + (b - a) * t;
  for (let i = 0; i <= N; i++) for (let j = 0; j <= n; j++) { const t = i / N, a = j / n * Math.PI * 2, r = prof(t); pos.push(Math.cos(a) * r, Math.sin(a) * r * .72, t * 250); uv.push(j / n, t); }
  for (let i = 0; i < N; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const tex = (night) => { const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d'); x.fillStyle = night ? '#05070c' : '#8fa9bd'; x.fillRect(0, 0, 256, 512);
    for (let r = 0; r < 55; r++) for (let q = 0; q < 32; q++) { const h = Math.sin(r * 91.7 + q * 47.3) * 43758.5, f = h - Math.floor(h); const y = 512 - (r + 1) * 9.3; if (night) { if (f > .45) { x.fillStyle = f > .8 ? '#ffe2a8' : f > .6 ? '#b98a4c' : '#39485e'; x.fillRect(q * 8 + 1, y + 2, 6, 5); } } else { x.fillStyle = f > .5 ? '#a9c3d4' : '#7793a9'; x.fillRect(q * 8 + 1, y + 1, 6, 6); } }
    if (!night) { x.fillStyle = '#e4e8ea'; for (const q of [0, 8, 16, 24]) x.fillRect(q * 8, 0, 9, 512); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const mat = new THREE.MeshPhongMaterial({ map: tex(0), emissiveMap: tex(1), emissive: 0xffffff, shininess: 90, specular: 0x99aabb, side: THREE.DoubleSide }); mat.userData.k = 1.1; mat.emissiveIntensity = 0; glow.push(mat);
  g.add(new THREE.Mesh(geo, mat)); g.add(box(92, 70, 14, lit(0xd9dcdc, 0xffd9a0, .35), 0, 0)); g.add(box(70, 96, 8, lit(0xc9cdce, 0xffd9a0, .25), 0, 0));
  g.add(cyl(.8, .15, 16, lit(0xffffff, 0xff3020, 1.5), 0, 0, 248, 8)); g.rotation.z = 1.12; return g;
}
function theatre() {                                            // flowing white shells
  const g = new THREE.Group(), w = lit(0xf4f3ef, 0xffe6c0, .5), glass = lit(0x6f8798, 0xffc878, .8);
  const shell = (rx, ry, h, x, y, r) => { const s = new THREE.SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2); s.rotateX(Math.PI / 2); const p = s.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); p.setXYZ(i, X * rx * (1 + .18 * Y), Y * ry * (1 - .22 * X * X), Math.pow(Z, .75) * h * (1 + .35 * X)); } s.computeVertexNormals(); const m = mesh(s, w, x, y, 0, r); return m; };
  g.add(shell(88, 40, 24, 0, 0, .35)); g.add(shell(58, 30, 33, 18, 12, .1)); g.add(shell(46, 22, 20, -46, -20, .7)); g.add(shell(34, 18, 17, 52, -22, -.4));
  g.add(cyl(38, 36, 9, glass, 34, -14, 0, 32)); return g;
}
function stadium() {                                            // Prince Moulay Abdellah: wrapped bowl with a ring roof
  const g = new THREE.Group(), skin = lit(0xeceae4, 0xffffff, .5, { side: THREE.DoubleSide }), seat = lit(0x9a2f2c, 0xb03a34, .75, { side: THREE.DoubleSide }), roof = lit(0xf7f6f2, 0xfff2d8, .35, { side: THREE.DoubleSide });
  const ring = (r1, z1, r2, z2, m) => { const n = 72, p = [], ix = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, q = r => { const c = Math.cos(a), s = Math.sin(a), e = 2.5; return [Math.sign(c) * Math.abs(c) ** (2 / e) * r[0], Math.sign(s) * Math.abs(s) ** (2 / e) * r[1]]; }; p.push(...q(r1), z1, ...q(r2), z2); if (i < n) ix.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.setIndex(ix); b.computeVertexNormals(); return new THREE.Mesh(b, m); };
  g.add(ring([116, 126], 0, [128, 138], 26, skin)); g.add(ring([128, 138], 26, [122, 132], 40, skin)); g.add(ring([122, 132], 40, [66, 78], 36, roof));
  g.add(ring([46, 63], 1.5, [84, 100], 17, seat)); g.add(ring([86, 102], 19, [118, 128], 35, seat));
  g.add(box(105, 128, .6, M(0x4a9a3a), 0, 0)); g.add(box(68, 105, .9, lit(0x3f9438, 0x3f9438, .8), 0, 0));
  const ln = M(0xffffff); g.add(box(68, .5, 1, ln, 0, 0)); for (const y of [-52, 52]) g.add(box(68, .5, 1, ln, 0, y)); for (const x of [-34, 34]) g.add(box(.5, 104, 1, ln, x, 0));
  g.rotation.z = .24; return g;
}
export const LANDMARKS = [
  { id: 'hassan', at: [-6.82279, 34.02414], fixed: 1, build: hassan, z: 28.6, h: 44 }, { id: 'mausoleum', at: [-6.82143, 34.02266], build: mausoleum, z: 29.4, h: 26 },
  { id: 'tower', at: [-6.80501, 34.01909], build: towerM6, z: 2, h: 250 }, { id: 'theatre', at: [-6.81505, 34.02553], build: theatre, z: 1.4, h: 34, also: ['Grand Théâtre de Rabat', 'Grand Theatre', 'المسرح الكبير بالرباط'] },
  { id: 'stadium', at: [-6.88907, 33.95979], build: stadium, z: 23.3, h: 40 }, { id: 'lighthouse', at: [-6.8444047, 34.0314721], h: 33, also: ['Borj Sirat', 'Phare'] }, { id: 'rottembourg', at: [-6.850878, 34.024909], h: 16, also: ['Fort Hervé', 'Borj El Kebir'] }, { id: 'kasralbahr', at: [-6.8545618, 34.0206634], h: 18, also: ['Kasr Al Bahr', 'Marie Feuillet', 'Palais de la Mer'] },
  { id: 'udayas', at: [-6.8362, 34.0316], h: 22 }, { id: 'marina', at: [-6.8219, 34.02946], h: 12 },
  { id: 'medina', at: [-6.8362, 34.0258], h: 16 }, { id: 'rabatville', at: [-6.8362, 34.0162], h: 18 }, { id: 'agdal', at: [-6.857393, 34.001202], h: 23 },
  { id: 'police', at: [-6.85089, 33.95143], h: 39 }, { id: 'ibnsina', at: [-6.85147, 33.98295], h: 150 }, { id: 'hm6', at: [-6.856562, 33.980444], h: 120 },
  { id: 'zaid', at: [-6.869488, 33.977362], h: 15 }, { id: 'enfants', at: [-6.854621, 33.9865], h: 15 }, { id: 'maternite', at: [-6.855813, 33.987174], h: 20 }, { id: 'specialites', at: [-6.858008, 33.982025], h: 15 }, { id: 'moulayyoussef', at: [-6.862883, 34.011274], h: 19 },
  { id: 'assounna', at: [-6.833036, 34.013393], h: 56 },
  { id: 'parlement', at: [-6.836568, 34.017737], h: 22 },
  { id: 'marche', at: [-6.838759, 34.022445], h: 8 }, { id: 'slimane', at: [-6.83728, 34.0235], h: 28 }, { id: 'mosqueerabat', at: [-6.83357, 34.02585], h: 33 }, { id: 'gare', at: [-6.88211, 33.96833], h: 22, also: ['Coach station'] }, { id: 'kamra', at: [-6.867042, 33.991025], h: 17, also: ['9amra', 'Qamra', 'Gamra'] },
  { id: 'telecom', at: [-6.8712, 33.958], h: 92, also: ['IAM', 'Ittissalat Al-Maghrib'] }, { id: 'zoo', at: [-6.8954, 33.9535], h: 12 }, { id: 'nouzhat', at: [-6.83535, 34.02236], h: 8, also: ['Triangle de Vue', 'Nouzhat Hassane'] },
  { id: 'beach', at: [-6.83760, 34.03305], h: 13 }, { id: 'plagesale', at: [-6.83195, 34.03500], h: 9 },
  { id: 'airport', at: [-6.74818, 34.03644], h: 16 },
  { id: 'medersa', at: [-6.827233, 34.039942], h: 13 }, { id: 'mosqueesale', at: [-6.82715, 34.04049], h: 40 },
  { id: 'cathedral', at: [-6.831336, 34.017864], h: 42 },
  // malls and large hotels: malls.js builds them when someone comes near
  { id: 'carrousel', at: [-6.89402, 33.98105], z: 20, h: 12, land: 17.5, face: 62, also: ['Carrousel', 'Le Carrousel', 'Mall'] }, { id: 'story', at: [-6.89635, 33.98070], z: 13.8, h: 19, land: 17.8, face: 300, also: ['Story Rabat'] }, { id: 'megamall', at: [-6.83014, 33.96774], z: 92.5, h: 12, land: 17.5, face: 72, also: ['Mall'] },
  { id: 'sofitel', at: [-6.8373, 33.99035], z: 69.5, h: 43, land: 17.1, face: 340, also: ['Jardin des Roses', 'Hilton'] }, { id: 'ritz', at: [-6.84155, 33.91985], z: 117.2, h: 10, land: 17.2, face: 318, also: ['Ritz Carlton', 'Dar Es Salam'] },
  { id: 'benachir', at: [-6.831489, 34.042673], h: 11 }, { id: 'aqueducsale', at: [-6.816202, 34.047688], h: 12, also: ['Sour El Kouas', 'Sour El Akouas', 'Sour Laqwas'] }, { id: 'horloge', at: [-6.8181, 34.034698], h: 13 },
  { id: 'theatremv', at: [-6.833078, 34.020038], h: 24 },
  { id: 'bankmaroc', at: [-6.836388, 34.019371], h: 19 }, { id: 'poste', at: [-6.836906, 34.019515], h: 15 },
  { id: 'ahlfas', at: [-6.832655913, 34.007405952], h: 34, also: ['Ahl Fès', 'Ahl Fass', 'Mosquée Ahl Fès', 'Jamaa Ahl Fas'] },
  { id: 'palais', at: [-6.8341294, 34.0049796], h: 24, also: ['Dar al-Makhzen', 'Palais royal', 'Méchouar', 'Royal Palace'] },
  { id: 'parc', at: [-6.83071, 34.00146], h: 8, land: 17.2, face: 222, also: ['Hassan II Park', 'Parc Hassan 2'] },
  { id: 'mmvi', at: [-6.83288, 34.01523], h: 17 }, { id: 'bnrm', at: [-6.8420605, 34.0085193], h: 37 }, { id: 'essais', at: [-6.8489835, 34.0093598], h: 12 }, { id: 'archeo', at: [-6.831595, 34.013806], h: 12 },
  { id: 'moulayhassan', at: [-6.823835, 33.975845], h: 27 }, { id: 'almedina', at: [-6.84501, 34.005263], h: 22 },
  { id: 'arribat', at: [-6.8452, 34.0038], h: 23, also: ['Marriott', 'Arribat Mall'] },
];

// --- vehicles: one merged geometry each, pointing along +x
function merged(parts) {
  const P = [], N = [], C = [], c = new THREE.Color();
  for (const [g0, color, m] of parts) { const g = g0.index ? g0.toNonIndexed() : g0; if (m) g.applyMatrix4(m); g.computeVertexNormals(); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); c.set(color); for (let i = 0; i < g.attributes.position.count; i++) C.push(c.r, c.g, c.b); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return o;
}
const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), B = (l, w, h) => new THREE.BoxGeometry(l, w, h);
export const geoms = {
  tram: () => merged([[B(6.5, 2.65, 1.1), 0xffffff, T(0, 0, .95)], [B(6.52, 2.68, 1.15), 0x1d2b38, T(0, 0, 2.05)], [B(6.5, 2.65, .75), 0xffffff, T(0, 0, 3)]]),
  train: () => merged([[B(24.4, 2.9, 1.5), 0xffffff, T(0, 0, 1.5)], [B(24.45, 2.94, .8), 0x24313c, T(0, 0, 2.65)], [B(24.4, 2.9, .9), 0xffffff, T(0, 0, 3.5)]]),
  car: () => merged([[B(4.3, 1.8, .75), 0xffffff, T(0, 0, .75)], [B(2.3, 1.6, .6), 0x26323c, T(-.2, 0, 1.4)]]),
  plane: () => {
    const f = new THREE.CapsuleGeometry(2, 30, 5, 12); f.rotateZ(Math.PI / 2);
    const wing = (span, root, tip, sweep, th) => { const g = new THREE.BufferGeometry(), v = [], q = (a, b, c, d) => v.push(...a, ...b, ...c, ...a, ...c, ...d); for (const s of [1, -1]) { const a = [root / 2, 0, th], b = [-root / 2, 0, th], c = [-root / 2 - sweep - tip * .2, s * span, th * .4], d = [-sweep + tip * .5, s * span, th * .4]; const lo = p => [p[0], p[1], -p[2]]; if (s > 0) { q(a, d, c, b); q(lo(b), lo(c), lo(d), lo(a)); } else { q(b, c, d, a); q(lo(a), lo(d), lo(c), lo(b)); } } g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return g; };
    const fin = new THREE.BufferGeometry(); fin.setAttribute('position', new THREE.Float32BufferAttribute([-12, 0, 1, -18.5, 0, 9, -16, 0, 9, -12, 0, 1, -18, 0, 1, -18.5, 0, 9, -16, 0, 9, -18.5, 0, 9, -12, 0, 1, -18.5, 0, 9, -18, 0, 1, -12, 0, 1], 3));
    const e = () => { const g = new THREE.CylinderGeometry(1.1, .9, 4, 10); g.rotateZ(Math.PI / 2); return g; };
    return merged([[f, 0xffffff], [wing(17, 7, 2, 6, .35), 0xd5dbe0, T(1, 0, -.8)], [wing(6.5, 4, 1.6, 3, .22), 0xd5dbe0, T(-15, 0, .8)], [fin, 0xffffff], [e(), 0x6b7680, T(2.6, 5.6, -2)], [e(), 0x6b7680, T(2.6, -5.6, -2)]]);
  },
};
