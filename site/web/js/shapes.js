// Small shapes shared by the detailed monuments.
// a surface from rows of points; every row has the same length
export const sheet = (THREE, rows, flip) => { const g = new THREE.BufferGeometry(), p = [], u = [], ix = [], n = rows[0].length; rows.forEach((r, j) => r.forEach((q, i) => { p.push(q[0], q[1], q[2]); u.push(q[3] ?? i / (n - 1), q[4] ?? j / (rows.length - 1)); })); for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < n; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; flip ? ix.push(a, c, b, b, c, d) : ix.push(a, b, c, b, d, c); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
export const beam = (THREE, a, b, r, n = 5) => { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, n, 1); g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(...a); return g; };
const TAU = Math.PI * 2, hash = i => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
export const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// date palms: a list of [x, foot, z, size]
export function palms(THREE, K, S, list) {
  K.put('palm', K.lathe([[0, -2], [.32, -2], [.24, 1], [.2, 8.4], [0, 8.4]], 6), { c: 0x7b6549 });
  for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, up = i % 2 ? .9 : .3, q = []; for (let j = 0; j <= 4; j++) { const t = j / 4, r = 3.4 * t, y = 8.3 + up * Math.sin(t * 2.2) * 1.5 - 2.1 * t * t, w = .42 * Math.sin(Math.PI * Math.min(1, t * .85 + .14)); q.push([-1, 0, 1].map(k => [Math.cos(a) * r - Math.sin(a) * w * k, y - .12 * Math.abs(k), Math.sin(a) * r + Math.cos(a) * w * k])); } K.put('palm', sheet(THREE, q, false), { c: i % 2 ? 0x5d7a3c : 0x6b8745 }); }
  S.many(K.done('palm'), S.mat({ side: THREE.DoubleSide }, 'vec3(1.,.84,.6)*.18'), 'palms', list.map(([x, y, z, s = 1], i) => { const k = s * (.85 + hash(i) * .35); return [x, y, z, k, k, hash(i + 7) * TAU]; }), 1);
}
// The finish of the city's flat roofs for models of their own: cement fields with joints, patches and rain stains, 16 m wide, tinted by the vertex colour.
// Needs texture coordinates in metres:  S.mat({ map: roofing(THREE) })
export const roofing = THREE => {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), w = 512, E = w / 5, blot = (x, y, r, k) => { for (const a of [-w, 0, w]) for (const b of [-w, 0, w]) { if (Math.abs(x + a - w / 2) > w / 2 + r || Math.abs(y + b - w / 2) > w / 2 + r) continue; const q = g.createRadialGradient(x + a, y + b, 0, x + a, y + b, r); q.addColorStop(0, k); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x + a - r, y + b - r, r * 2, r * 2); } };
  for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const k = 232 + hash(i * 7 + j * 31 + 1) * 23 | 0; g.fillStyle = `rgb(${k},${k - 1},${k - 4})`; g.fillRect(i * E, j * E, E + 1, E + 1); }
  for (let i = 0; i < 34; i++) blot(hash(i + 60) * w, hash(i + 160) * w, 26 + hash(i + 260) * 80, `rgba(96,84,70,${.03 + hash(i + 360) * .05})`);
  for (let i = 0; i < 5200; i++) { g.fillStyle = i % 2 ? 'rgba(70,62,52,.07)' : 'rgba(255,255,255,.13)'; g.fillRect(hash(i + .3) * w, hash(i + .7) * w, 2, 2); }
  g.fillStyle = 'rgba(70,62,54,.3)'; for (let i = 0; i < 5; i++) { g.fillRect(i * E, 0, 1.6, w); g.fillRect(0, i * E, w, 1.6); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 16, 1 / 16); return t;
};
