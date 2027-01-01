// Shapes and painted surfaces shared by the two detailed monuments of old Salé, medersa.js and mosque-sale.js. Every ornament is drawn here; nothing is copied from a photograph.
import { canvas } from './hassan.js';
export const TAU = Math.PI * 2, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// pointed horseshoe opening from its right foot over the tip to the left: widest w at height s, throat t, k = pointedness, n lobes a side (0 = smooth), feet at y0
export function arch(cx, w, y0, s, { k = .62, n = 0, t = w * .86, lobe = 1, fine = 8 } = {}) {
  const R = w * k, c = R - w / 2, end = Math.acos(c / R), low = -Math.acos(clamp((t / 2 + c) / R, -1, 1)), N = n || fine, half = [], P = a => [R * Math.cos(a) - c, R * Math.sin(a)];
  for (let i = 0; i < N; i++) { const a = P(low + (end - low) * i / N), b = P(low + (end - low) * (i + 1) / N); half.push(a); if (n) { const dx = b[0] - a[0], dy = b[1] - a[1]; for (const q of [.7, 1.57, 2.44]) { const u = -Math.cos(q) / 2, v = Math.sin(q) * .5 * lobe; half.push([(a[0] + b[0]) / 2 + dx * u + dy * v, (a[1] + b[1]) / 2 + dy * u - dx * v]); } } }
  return [[cx + t / 2, y0], ...half.map(p => [cx + Math.max(p[0], .01), s + p[1]]), [cx, s + P(end)[1]], ...half.map(p => [cx - Math.max(p[0], .01), s + p[1]]).reverse(), [cx - t / 2, y0]];
}
export const ring = (a, b) => [...a, ...[...b].reverse()];   // what lies between two openings
export const over = (x0, y0, x1, y1, arches) => [[x0, y0], ...arches.flatMap(a => [...a].reverse()), [x1, y0], [x1, y1], [x0, y1]];   // a wall whose lower edge follows a row of arches, left to right
// flat piece through four corners; texture in metres, u along the first edge
export function quad(THREE, a, b, c, d) {
  const g = new THREE.BufferGeometry(), v = q => new THREE.Vector3(...q), A = v(a), U = v(b).sub(A), L = U.length(); U.normalize(); const N = new THREE.Vector3().crossVectors(U, v(d).sub(A)).normalize(), V = new THREE.Vector3().crossVectors(N, U), p = [], n = [], u = [];
  for (const q of [a, b, c, a, c, d]) { const w = v(q).sub(A); p.push(...q); n.push(N.x, N.y, N.z); u.push(w.dot(U), w.dot(V)); } void L;
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return g;
}
// tiled roof with four slopes over x0..x1, z0..z1, its top cut to half-widths tx, tz (0 = a point or a ridge)
export function hip(THREE, K, bin, x0, x1, z0, z1, y, up, tx = 0, tz = 0, c = 0xffffff) {
  const X = (x0 + x1) / 2, Z = (z0 + z1) / 2, h = y + up, q = (...p) => K.put(bin, quad(THREE, ...p), { c }); tx = Math.max(tx, .01); tz = Math.max(tz, .01);
  q([x0, y, z1], [x1, y, z1], [X + tx, h, Z + tz], [X - tx, h, Z + tz]); q([x1, y, z1], [x1, y, z0], [X + tx, h, Z - tz], [X + tx, h, Z + tz]); q([x1, y, z0], [x0, y, z0], [X - tx, h, Z - tz], [X + tx, h, Z - tz]); q([x0, y, z0], [x0, y, z1], [X - tx, h, Z + tz], [X - tx, h, Z - tz]);
}
// the rounded ends of roof tiles along an eave from a to b (x, y, z), pointing outwards
export function eave(out, a, b, step = .24, r = 1) { const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(L / step), ry = Math.atan2(a[2] - b[2], b[0] - a[0]); for (let i = 0; i < n; i++) { const t = (i + .5) / n; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, r, r, ry]); } }
export const tileEnd = THREE => { const g = new THREE.CylinderGeometry(.115, .115, .5, 6, 1, false, -Math.PI / 2, Math.PI); g.rotateX(Math.PI / 2 - .38); return g; };

const memo = {}, paint = { };
const rgb = (c, k) => `rgb(${c.map(v => Math.round(Math.min(255, v * k))).join()})`;
const grain = (g, W, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? `rgba(70,42,20,${a})` : `rgba(255,238,210,${a})`; g.fillRect(hash(i, 1) * W, hash(i, 2) * W, 2 + hash(i, 3) * 11, 1 + hash(i, 4) * 4); } };
paint.stone = T => canvas(T, 512, 512, (g, W) => {   // Salé sandstone, uneven courses
  let y = 0; for (let j = 0; y < W; j++) { const h = 30 + hash(j, 7) * 16, o = hash(j, 5) * 90; let x = -o; for (let i = 0; x < W; i++) { const w = 46 + hash(i, j) * 62, t = hash(j, i + 40); g.fillStyle = rgb([226, 192 * (.98 + t * .04), 142 * (.94 + t * .12)], .9 + hash(i + 9, j) * .15); g.fillRect(x, y, w, h); g.fillStyle = 'rgba(104,74,44,.38)'; g.fillRect(x, y, 1.7, h); x += w; } g.fillStyle = 'rgba(104,74,44,.38)'; g.fillRect(0, y, W, 1.7); y += h; } grain(g, W, 3800, .09);
}, [4.4, 4.4]);
paint.brick = T => canvas(T, 512, 512, (g, W) => {   // the minaret: small, regular blocks
  for (let j = 0; j < 32; j++) for (let i = -1; i < 12; i++) { g.fillStyle = rgb([204, 164, 118], .9 + hash(i, j) * .17); g.fillRect(i * 42.7 + hash(j, 2) * 42, j * 16, 41.4, 14.8); } g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#9a7650'; g.fillRect(0, 0, W, W); g.globalCompositeOperation = 'source-over'; grain(g, W, 3000, .08);
}, [5.6, 5.6]);
paint.plaster = T => canvas(T, 512, 512, (g, W) => { g.fillStyle = '#f7f4ee'; g.fillRect(0, 0, W, W); grain(g, W, 2600, .035); for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(120,92,60,${.015 + hash(i, 8) * .035})`; g.fillRect(hash(i, 5) * W, hash(i, 6) * W, 3 + hash(i, 7) * 12, W * (.1 + hash(i, 9) * .3)); } }, [7, 7]);
paint.carved = T => canvas(T, 256, 256, (g, W) => {   // leaves and crossing stems in low relief, in grey so that it serves stone, stucco and cedar
  g.fillStyle = '#9d9385'; g.fillRect(0, 0, W, W); const c = 64; for (const [d, col, lw] of [[2.5, '#5a5146', 6], [0, '#fff9ee', 4]]) { g.strokeStyle = col; g.lineWidth = lw; for (let j = -1; j < 5; j++) for (let i = -1; i < 5; i++) { const x = i * c + d + 32, y = j * c + d + 32; for (let k = 0; k < 8; k++) { const a = k * TAU / 8, r = k % 2 ? 40 : 30, X = Math.cos(a), Y = Math.sin(a); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + X * r * .5 - Y * 11, y + Y * r * .5 + X * 11, x + X * r, y + Y * r); g.quadraticCurveTo(x + X * r * .5 + Y * 11, y + Y * r * .5 - X * 11, x, y); g.stroke(); } g.beginPath(); g.arc(x + 32, y + 32, 9, 0, TAU); g.stroke(); } }
}, [1.5, 1.5]);
paint.script = T => canvas(T, 512, 64, (g, W) => {   // a band that looks like writing but says nothing
  g.fillStyle = '#9d9385'; g.fillRect(0, 0, W, 64); for (const [d, col] of [[2.5, '#5a5146'], [0, '#fff9ee']]) { g.strokeStyle = col; g.lineWidth = 5; for (let i = 0; i < 26; i++) { const x = i * 20 + 6 + d, h = hash(i, 3); g.beginPath(); g.moveTo(x - 4, 47 + d); g.lineTo(x + 17, 47 + d); if (h > .3) { g.moveTo(x + 4, 47 + d); g.lineTo(x + 4, (h > .65 ? 12 : 27) + d); } if (h < .55) { g.moveTo(x + 18, 40 + d); g.arc(x + 11, 38 + d, 7, 0, 5); } g.stroke(); } g.strokeRect(-9, 4 + d, W + 20, 55); }
}, [3.2, .4]);
paint.net = T => canvas(T, 256, 256, (g, W) => {   // lozenge net over a dark ground
  g.fillStyle = '#6f6558'; g.fillRect(0, 0, W, W); const c = 64; for (const [d, col, lw] of [[3, '#40382f', 11], [0, '#fff8ec', 9]]) { g.strokeStyle = col; g.lineWidth = lw; for (let j = -1; j < 5; j++) for (let i = -1; i < 5; i++) { const x = i * c + d, y = j * c + d; g.beginPath(); g.moveTo(x, y + 32); g.quadraticCurveTo(x + 10, y + 12, x + 32, y); g.quadraticCurveTo(x + 54, y + 12, x + 64, y + 32); g.quadraticCurveTo(x + 54, y + 52, x + 32, y + 64); g.quadraticCurveTo(x + 10, y + 52, x, y + 32); g.stroke(); g.beginPath(); g.arc(x + 32, y + 32, 7, 0, TAU); g.stroke(); } }
}, [1.1, 1.3]);
paint.zellij = T => canvas(T, 256, 256, (g, W) => {   // mosaic of glazed tiles
  g.fillStyle = '#efe9d8'; g.fillRect(0, 0, W, W); const c = W / 8, col = ['#1f6f62', '#22303a', '#2b5f8f', '#c08a3a']; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const x = (i + .5) * c, y = (j + .5) * c; g.fillStyle = col[(i + j * 3) % 4 === 3 ? 3 : (i + j) % 2 ? 0 : (i % 2 ? 1 : 2)]; g.beginPath(); for (let k = 0; k < 16; k++) { const r = c * (k % 2 ? .27 : .41), a = k / 16 * TAU; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); g.fillStyle = '#efe9d8'; g.fillRect(x - 3, y - 3, 6, 6); g.fillStyle = '#1d2a30'; g.save(); g.translate(x + c / 2, y + c / 2); g.rotate(TAU / 8); g.fillRect(-4.5, -4.5, 9, 9); g.restore(); }
}, [.9, .9]);
paint.tiles = T => canvas(T, 256, 256, (g, W) => {   // half-round roof tiles, light on the back and dark in the channel; coloured by the model
  for (let i = 0; i < 8; i++) { const q = g.createLinearGradient(i * 32, 0, i * 32 + 32, 0); for (const [t, c] of [[0, '#4f4f4f'], [.18, '#9a9a9a'], [.45, '#ffffff'], [.75, '#b5b5b5'], [1, '#4f4f4f']]) q.addColorStop(t, c); g.fillStyle = q; g.fillRect(i * 32, 0, 32, W); for (let j = 0; j < 6; j++) { const y = j * W / 6 + (i % 2) * 9; g.fillStyle = `rgba(${hash(i, j) < .5 ? '0,0,0' : '255,255,255'},${hash(j, i) * .17})`; g.fillRect(i * 32, y, 32, W / 6); g.fillStyle = 'rgba(0,0,0,.38)'; g.fillRect(i * 32, y, 32, 3); } }
}, [1.92, 2.1]);
paint.lime = T => canvas(T, 256, 256, (g, W) => {   // old roofs of the prayer hall: clay tiles under many coats of lime
  g.fillStyle = '#cdb997'; g.fillRect(0, 0, W, W); for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(92,70,46,.34)'; g.fillRect(i * 32, 0, 9, W); g.fillStyle = 'rgba(255,246,226,.35)'; g.fillRect(i * 32 + 14, 0, 9, W); } for (let i = 0; i < 260; i++) { g.fillStyle = ['rgba(104,78,50,.13)', 'rgba(250,240,220,.16)', 'rgba(70,66,52,.10)'][i % 3]; g.fillRect(hash(i, 1) * W, hash(i, 2) * W, 8 + hash(i, 3) * 40, 5 + hash(i, 4) * 30); }
}, [2.6, 3.2]);
paint.door = T => canvas(T, 128, 256, (g, W, H) => { g.fillStyle = '#56291d'; g.fillRect(0, 0, W, H); for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(0,0,0,${.05 + hash(i) * .14})`; g.fillRect(i * 22, 0, 20, H); } g.fillStyle = 'rgba(20,10,8,.8)'; g.fillRect(W / 2 - 1.5, 0, 3, H); g.fillStyle = '#8b6a52'; for (let j = 0; j < 9; j++) for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(8 + i * 16, 14 + j * 28, 2.1, 0, TAU); g.fill(); } }, [1.5, 3]);
// one painted surface per name, shared by both monuments
export const tex = (THREE, name) => memo[name] ||= paint[name](THREE);
