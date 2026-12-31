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
