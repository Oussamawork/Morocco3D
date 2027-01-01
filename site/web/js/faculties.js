// Rabat's faculties and engineering schools in detail: outsides only, fetched when someone comes near one of them. Until then the map's plain boxes stand there.
// Frame: x = east, y up, z = -north, zero at the campus's own point (see faculties-plan.js). Outlines: OpenStreetMap.
// Photographs looked at, not copied (Wikimedia Commons): Faculty of Medicine, 20 May 2014, Yacine Er; INPT, 31 July 2018, Anass Sedrati;
// ENSIAS, 8 October 2011, Nbl, and 4 April 2018, Lucyexams; Mohammadia School of Engineers, 19 August 2004, Aannaque; Scientific Institute, 4 August 2010, Tettawni.
// Floor counts and heights are read from these pictures, good to a storey. Assumed because no picture shows them: the medical faculty's low pavilions and lecture halls
// (only their roofs are known, from the air), that its tower is the long building in the west, INPT's teaching blocks, where exactly the porch of the Scientific Institute and the entrance of ENSIAS sit in their fronts,
// the student houses, everything of the faculties marked plain below, every back side, and all that stands on the roofs.
import { kit, stage, canvas } from './hassan.js';
import { sheet } from './shapes.js';
import { toLocal } from './geo.js';
import { PLAN } from './faculties-plan.js';

const PI = Math.PI, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const WHITE = 0xf1eee6, CREAM = 0xe6dfd0, GREY = 0xb0aca4, GLASS = 0x33424d, ROOF = 0xcfcac0, ROOFS = [0xe6e1d6, 0xd6d0c4, 0xc3c1bc, 0xdcc9b4, 0xd2a78c, 0xefece4, 0xcbbfa9];
// roof covering, 24 m a side: strips of felt with their seams, patches, and the stains of standing water
let feltT, sootT, cellT;
const felt = T => feltT ||= canvas(T, 512, 512, (g, W) => { g.fillStyle = '#f3f3f3'; g.fillRect(0, 0, W, W); for (let i = 0; i < 24; i++) { const k = 232 + hash(i, 1) * 23 | 0; g.fillStyle = `rgb(${k},${k},${k - 3})`; g.fillRect(i * W / 24, 0, W / 24, W); g.fillStyle = 'rgba(70,64,56,.28)'; g.fillRect(i * W / 24, 0, 1.3, W); g.fillRect(i * W / 24, hash(i, 2) * W, W / 24, 1.3); }
  for (let i = 0; i < 34; i++) { const x = 40 + hash(i, 3) * (W - 80), y = 40 + hash(i, 4) * (W - 80), r = 9 + hash(i, 5) * 30, q = g.createRadialGradient(x, y, r * .2, x, y, r); q.addColorStop(0, 'rgba(96,84,66,.07)'); q.addColorStop(.8, 'rgba(96,84,66,.11)'); q.addColorStop(1, 'rgba(96,84,66,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.55)' : 'rgba(84,80,74,.22)'; g.fillRect(hash(i, 6) * (W - 70), hash(i, 7) * (W - 50), 20 + hash(i, 8) * 46, 14 + hash(i, 9) * 30); }
  for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? 'rgba(60,54,44,.10)' : 'rgba(255,255,255,.18)'; g.fillRect(hash(i, 10) * W, hash(i, 11) * W, 2, 2); } }, [24, 24]);
const soot = T => sootT ||= canvas(T, 4, 64, (g, W, H) => { const q = g.createLinearGradient(0, H, 0, 0); q.addColorStop(0, 'rgba(52,44,34,.62)'); q.addColorStop(.4, 'rgba(60,52,42,.28)'); q.addColorStop(1, 'rgba(60,52,42,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); });
const cells = T => cellT ||= canvas(T, 128, 192, (g, W, H) => { g.fillStyle = '#c9ced2'; g.fillRect(0, 0, W, H); g.fillStyle = '#16243d'; g.fillRect(4, 4, W - 8, H - 8); g.fillStyle = 'rgba(160,180,205,.35)'; for (let i = 1; i < 6; i++) g.fillRect(4 + i * 20, 4, 1, H - 8); for (let i = 1; i < 9; i++) g.fillRect(4, 4 + i * 20, W - 8, 1); }, [1, 1]);
export const pairs = ([z, ...v]) => ({ z, p: Array.from({ length: v.length / 2 }, (_, i) => [v[i * 2], v[i * 2 + 1]]) });
export const within = (p, x, y) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
// the outline moved outwards by d
export const grow = (p, d) => p.map((b, i) => { const a = p.at(i - 1), c = p[(i + 1) % p.length], n = (q, r) => { const L = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [(r[1] - q[1]) / L, (q[0] - r[0]) / L]; }, u = n(a, b), v = n(b, c), k = d / Math.max(.35, 1 + u[0] * v[0] + u[1] * v[1]); return [b[0] + (u[0] + v[0]) * k, b[1] + (u[1] + v[1]) * k]; });

// everything a campus is built from; all: its blocks, so that no window is made where two of them touch
export function tools(THREE, S, near) {
  const K = kit(THREE), all = [], V = p => new THREE.Vector2(p[0], p[1]);
  const walls = (bin, p, y0, y1, c) => p.forEach((a, i) => { const b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); K.put(bin, sheet(THREE, [y0, y1].map(y => [[a[0], y, -a[1], 0, y], [b[0], y, -b[1], L, y]])), { c }); });
  const cap = (bin, p, y, c, hole) => { const s = new THREE.Shape(p.map(V)); if (hole) s.holes = [new THREE.Path(hole.map(V))]; K.put(bin === 'roof' ? 'top' : bin, new THREE.ShapeGeometry(s).rotateX(-PI / 2), { y, c }); };   // its texture counts in metres
  const slab = (bin, p, y0, y1, c) => { walls(bin, p, y0, y1, c); cap(bin, p, y1, c); };
  // a piece of glass on the wall from a to b, between the distances s and e, now and then lit at night
  const pane = (a, b, s, e, y0, y1, off, seed, share = .35) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], q = t => [a[0] + u[0] * t + u[1] * off, a[1] + u[1] * t - u[0] * off], A = q(s), B = q(e); K.put(hash(seed, 3) < share ? 'lit' : 'win', sheet(THREE, [y0, y1].map(y => [[A[0], y, -A[1]], [B[0], y, -B[1]]])), { c: GLASS }); };
  // what stands on a roof, invented but the same on every visit: dirt along the parapet, a stair house, cooling units in rows, vents, tanks, solar panels that look south
  const dress = (p, y, c, rim) => {
    const inn = grow(p, -1.3), e = p.reduce((m, q, i) => { const r = p[(i + 1) % p.length], l = Math.hypot(r[0] - q[0], r[1] - q[1]); return l > m[0] ? [l, Math.atan2(r[1] - q[1], r[0] - q[0])] : m; }, [0, 0])[1], ca = Math.cos(e), sa = Math.sin(e), xs = p.map(q => q[0]), vs = p.map(q => q[1]), x0 = Math.min(...xs), v0 = Math.min(...vs), dx = Math.max(...xs) - x0, dv = Math.max(...vs) - v0, s = Math.round(p[0][0] * 13 + p[0][1] * 7), taken = []; let n = 0; const R = () => hash(s, ++n);
    p.forEach((a, i) => { const j = (i + 1) % p.length, b = p[j], A = inn[i], B = inn[j]; if ((b[0] - a[0]) * (B[0] - A[0]) + (b[1] - a[1]) * (B[1] - A[1]) > 0) K.put('soot', sheet(THREE, [[[a[0], y + .03, -a[1], 0, 0], [b[0], y + .03, -b[1], 0, 0]], [[A[0], y + .03, -A[1], 0, 1], [B[0], y + .03, -B[1], 0, 1]]])); });
    const edge = (x, v) => within(p, x, v) ? p.reduce((m, a, i) => { const b = p[(i + 1) % p.length], ux = b[0] - a[0], uy = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * ux + (v - a[1]) * uy) / (ux * ux + uy * uy || 1))); return Math.min(m, Math.hypot(a[0] + ux * t - x, a[1] + uy * t - v)); }, 1e9) : -1;
    const area = Math.abs(p.reduce((m, a, i) => { const b = p[(i + 1) % p.length]; return m + (a[0] * b[1] - b[0] * a[1]) / 2; }, 0)), free = (r, tries = 9) => { for (let i = 0; i < tries; i++) { const x = x0 + R() * dx, v = v0 + R() * dv; if (edge(x, v) < r + .7 || taken.some(q => Math.hypot(q[0] - x, q[1] - v) < q[2] + r)) continue; taken.push([x, v, r]); return frame(x, v, e, y); } };
    const can = (F, x, v, r, h, col, b = 0) => { const [e0, n0] = F.at(x, v); K.put('wall', K.lathe([[r, 0], [r, h * .86], [r * .5, h], [0, h]], 9), { x: e0, y: y + b, z: -n0, c: col }); };
    if (area > 150) { const F = free(3.1, 14); if (F) { F.box('wall', -2.4, 2.4, -1.7, 1.7, 0, 2.6, c); F.box('wall', -2.6, 2.6, -1.9, 1.9, 2.6, 2.78, 0xf2efe7); F.box('dark', -.5, .5, -1.76, -1.68, 0, 2.05, 0x5b6a70); if (R() < .6) can(F, 1.1, .2, .7, 1.4, R() < .35 ? 0x3d6ea5 : 0xf4f3ee, 2.78); } }
    if (area > 260 && R() < .55) for (let g = 0, m = area > 900 ? 2 : 1; g < m; g++) { const F = free(4.6, 16); if (!F) continue; const S0 = frame(...F.at(0, 0), 0, y), q = (x, v, h) => { const [a, b] = S0.at(x, v); return [a, y + h, -b]; }; for (const d of [-2.4, 0, 2.4]) { K.put('panel', sheet(THREE, [[[...q(-4, d - .75, .25), 0, 0], [...q(4, d - .75, .25), 8, 0]], [[...q(-4, d + .75, 1.05), 0, 1], [...q(4, d + .75, 1.05), 8, 1]]])); S0.box('dark', -4, 4, d + .72, d + .76, 0, 1.03, 0x8d9294); } }
    for (let g = 0, m = Math.min(5, area / 320); g < m; g++) { const F = free(2.2); if (!F) continue; const k = 2 + Math.floor(R() * 3); for (let i = 0; i < k; i++) { const x = (i - (k - 1) / 2) * 1.35; F.box('wall', x - .5, x + .5, -.22, .22, .12, .92, 0xe4e4df); F.box('dark', x - .34, x + .2, -.25, -.22, .22, .82, 0x4b5154); } F.box('dark', -k * .7, k * .7, .3, .42, .05, .17, 0x9a9d9c); }
    for (let g = 0, m = Math.min(12, 1 + area / 110); g < m; g++) { const F = free(.5, 5), t = R(); if (!F) continue; if (t < .5) { can(F, 0, 0, .16, .8, 0xa9adac); can(F, 0, 0, .3, .2, 0x8b9090, .72); } else if (t < .8) F.box('wall', -.45, .45, -.45, .45, 0, .55 + R() * .5, 0xdedad0); else can(F, 0, 0, .55, 1.15, R() < .3 ? 0x3d6ea5 : 0xf1f0ea); }
    if (area > 420) for (let g = 0; g < area / 700; g++) { const F = free(1.9); if (F) { F.box('wall', -1.6, 1.6, -.9, .9, 0, .4, 0xe9e6dc); F.box('win', -1.45, 1.45, -.75, .75, .4, .62, 0x93a9b0); } }
  };
  // a way in: on the longest free wall, or the one that faces x, v
  const entrance = (o, col, seed = 0) => { const { p } = o; let w = null; p.forEach((a, i) => { const b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 8) return; const nx = (b[1] - a[1]) / L, ny = (a[0] - b[0]) / L, ok = [.3, .5, .7].every(t => !all.some(q => q !== o && within(q.p, a[0] + (b[0] - a[0]) * t + nx * 4, a[1] + (b[1] - a[1]) * t + ny * 4))); if (ok && (!w || L > w.L)) w = { a, b, L }; }); if (!w) return;
    const { a, b, L } = w, F = frame((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]), o.z), k = Math.min(3.2, L * .3), tall = seed % 2 ? o.top - o.z + 1.1 : 4.1;
    F.box('wall', -k - .5, k + .5, -.55, .1, -1, tall, col); F.box('dark', -k + .2, k - .2, -.62, -.5, .1, 2.9, 0x26333a); if (near) for (let i = 0; i <= 4; i++) { const x = (-k + .2) + (2 * k - .4) * i / 4; F.box('wall', x - .05, x + .05, -.68, -.6, .1, 2.9, 0xe8e8e3); } F.box('wall', -k - .9, k + .9, -3, -.1, 3.05, 3.35, 0xf3f0e8); for (const x of [-k - .5, k + .5]) F.box('wall', x - .16, x + .16, -2.8, -2.5, -1, 3.05, 0xdad5c9); for (let i = 0; i < 3; i++) F.box('wall', -k - .6 - i * .4, k + .6 + i * .4, -3 - i * .4, -.1, -1.2, .1 - i * .15, 0xa9a498);
    if (tall > 6) F.box('win', -k * .55, k * .55, -.62, -.5, 4.2, tall - 1.6, GLASS); };
  // a block on its outline. n floors of f metres; win: 'ribbon', 'holes', 'tall' or none
  const block = (o, { n = 3, f = 3.7, c = WHITE, win = 'ribbon', bay = 3.3, w = 1.7, sill = 1, head = .75, roof = ROOF, rim = .8, brow = .16, bc, base = 0, share, sides, fins, foot } = {}) => {
    if (roof === ROOF) roof = ROOFS[Math.floor(hash(o.p[0][0], o.p[0][1]) * ROOFS.length)];
    const { p } = o, y = o.z + base, top = y + n * f; o.top = top; all.push(o);
    walls('wall', p, base ? y : y - 3, top, c); cap('roof', p, top, roof);
    o.glaze = () => { let id = Math.round(p[0][0] * 7 + p[0][1] * 13);
      p.forEach((a, i) => { const b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 2.6 || win === 'none' || sides && !sides(a, b)) return; const nx = (b[1] - a[1]) / L, ny = (a[0] - b[0]) / L, m = Math.max(1, Math.round((L - .8) / bay)), step = (L - .8) / m;
        const free = k => { const t = (.4 + (k + .5) * step) / L, x = a[0] + (b[0] - a[0]) * t + nx * .7, v = a[1] + (b[1] - a[1]) * t + ny * .7; return !all.some(q => q !== o && q.top > top - 1 && within(q.p, x, v)); };
        const open = Array.from({ length: m }, (_, k) => free(k));
        for (let j = 0; j < n; j++) { const y0 = y + j * f + sill, y1 = y + (j + 1) * f - head;
          if (win === 'ribbon' && !near) { for (let k = 0, s = -1; k <= m; k++) { if (open[k] && s < 0) s = k; if (!open[k] && s >= 0) { pane(a, b, .4 + s * step, .4 + k * step, y0, y1, .07, ++id, .3); s = -1; } } continue; }
          if (near && fins && !j) for (let k = 0; k <= m; k++) if (open[Math.min(k, m - 1)]) { const t = .4 + k * step, ca = (b[0] - a[0]) / L, sa = (b[1] - a[1]) / L; K.put('wall', K.box(.3, n * f + .2, .34), { x: a[0] + ca * t + nx * .1, y, z: -(a[1] + sa * t + ny * .1), ry: Math.atan2(sa, ca), c: fins }); }
          for (let k = 0; k < m; k++) if (open[k]) { const s = .4 + k * step, g = win === 'ribbon' ? .06 : (step - w) / 2; pane(a, b, s + g, s + step - g, win === 'tall' ? y0 - .6 : y0, y1, .07, ++id, share); } } }); };
    if (brow && win === 'ribbon') for (let j = near ? 0 : n; j <= n; j++) { const q = grow(p, brow); walls('wall', q, y + j * f - (j ? head : 0), y + j * f + (j === n ? rim : sill * .55), bc ?? c); if (j < n) cap('wall', q, y + j * f + sill * .55, bc ?? c); }
    if (near) { const q = grow(p, brow && win === 'ribbon' ? brow : .1), r = grow(p, -.3); walls('wall', q, top - .25, top + rim, bc ?? c); walls('wall', [...r].reverse(), top, top + rim, c); cap('wall', q, top + rim, bc ?? c, r); } else walls('wall', grow(p, .05), top, top + rim, c);
    if (foot) { const q = grow(p, .07); walls('wall', q, y - 2, y + .9, foot); cap('wall', q, y + .9, foot, p); }
    if (near && win !== 'none') dress(p, top, c, rim);
    return o;
  };
  // a turned frame: boxes given along (x) and across (v) a direction
  const frame = (cx, cy, ang, y = 0) => { const co = Math.cos(ang), si = Math.sin(ang), at = (x, v) => [cx + x * co - v * si, cy + x * si + v * co]; return { at, ang, box: (bin, x0, x1, v0, v1, y0, y1, c) => { const [e, n] = at((x0 + x1) / 2, (v0 + v1) / 2); K.put(bin, K.box(x1 - x0, y1 - y0, v1 - v0), { x: e, y: y + y0, z: -n, ry: ang, c }); }, poly: l => l.map(q => at(...q)) }; };
  const finish = () => {
    for (const o of all) o.glaze(); const two = THREE.DoubleSide, over = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 };
    const skin = { wall: [S.mat({}, 'vec3(1.,.8,.55)*(.025+.1*exp(-max(y,0.)/3.))'), 1], roof: [S.mat({}, '.02')], top: [S.mat({ map: felt(THREE) }, '.02')], soot: [S.mat({ map: soot(THREE), transparent: true, depthWrite: false, ...over }, '0.')], panel: [S.mat({ map: cells(THREE), roughness: .25, metalness: .3, side: two }, '.02')], dark: [S.mat({ roughness: .5, side: two }, 'vec3(1.,.9,.7)*.12'), 1], win: [S.mat({ roughness: .18, metalness: .25, ...over }, 'vec3(.7,.85,1.)*.25')], lit: [S.mat({ roughness: .2, metalness: .2, ...over }, 'vec3(18.,7.6,2.9)')], pave: [S.mat({ ...over }, 'vec3(1.,.85,.62)*.14')] };
    for (const k of Object.keys(K.bins)) if (skin[k]) S.add(K.done(k), skin[k][0], k, skin[k][1]); S.update({});
  };
  return { K, all, walls, cap, slab, pane, block, entrance, frame, finish };
}
const round = (w, d, r, n = 5) => [[1, -1], [1, 1], [-1, 1], [-1, -1]].flatMap(([a, b], q) => Array.from({ length: n + 1 }, (_, i) => { const t = (q - 1 + i / n) * PI / 2; return [a * (w / 2 - r) + Math.cos(t) * r, b * (d / 2 - r) + Math.sin(t) * r]; }));
export const sign = (THREE, S, F, x, v, y, w, h, face, lines, { bg, ink = '#fff' } = {}) => {   // face: 1 looks along +v, -1 along -v
  const t = canvas(THREE, 1024, Math.round(1024 * h / w), (g, W, H) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, H); } else g.clearRect(0, 0, W, H); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach(([s, y, k, ar]) => { g.font = `700 ${H * k}px ${ar ? '"Noto Sans Arabic","Geeza Pro",Tahoma,' : ''}Arial,"Liberation Sans",sans-serif`; g.direction = ar ? 'rtl' : 'ltr'; g.fillText(s, W / 2, H * y, W * .96); }); });
  const m = S.add(new THREE.PlaneGeometry(w, h), S.mat({ map: t, vertexColors: false, color: 0xffffff, alphaTest: bg ? 0 : .4, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }, 'vec3(1.,.95,.85)*.7'), 'sign'), [e, n] = F.at(x, v); m.position.set(e, y + h / 2, -n); m.rotation.y = F.ang + (face > 0 ? PI : 0); return m;
};

// --- Faculty of Medicine and Pharmacy: a carpet of pavilions and bars round courtyards, five lecture halls with flat square roofs round a low hall, and the tower on its frame of posts
function medicine(THREE, S, near) {
  const T = tools(THREE, S, near), { K } = T, B = Object.fromEntries(Object.entries(PLAN.med.b).map(([k, v]) => [k, pairs(v)])), skip = new Set(['2731521', '2731498', '2731489', '2731495', '2731507', '2731486', '2731490']);
  for (const [k, o] of Object.entries(B)) if (!skip.has(k)) { const e = o.p.map((a, i) => { const b = o.p[(i + 1) % o.p.length]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }), bar = Math.max(...e) > 24; T.block(o, { n: 3, f: 3.6, c: bar ? 0xe9e4d9 : 0xded6c6, rim: bar ? .6 : 1.1, roof: bar ? 0xd9d4c8 : 0xc4bcae, bay: 3.2 }); }
  // the low hall with its ribbed grey roof, and the lecture halls standing in it
  const hall = B['2731498']; T.block(hall, { n: 1, f: 6.2, c: 0xd8d0c0, roof: 0x8d8880, rim: .5, sill: 1.1, head: 2.2, bay: 3.2 }); const G = T.frame(72, 24, .927, hall.z);
  if (near) for (let i = -9; i <= 9; i++) { const q = [-38, 38].map(x => G.at(x, i * 3.1)); for (let j = 0; j < 19; j++) { const at = t => [q[0][0] + (q[1][0] - q[0][0]) * t, q[0][1] + (q[1][1] - q[0][1]) * t], [a, b] = [at(j / 19), at((j + 1) / 19)]; if ([a, b].every(s => within(grow(hall.p, -.6), ...s))) { const F = T.frame((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, .927, hall.z); F.box('roof', -2.02, 2.02, -.35, .35, 6.2, 6.75, 0xa7a299); } } }
  for (const [x, v, w] of [[89.7, 71.6, 20], [63.7, 45.9, 18], [43, 18.6, 18], [105, 42.4, 21], [90, 4, 25]]) { const F = T.frame(x, v, .927, 0), o = { z: hall.z, p: F.poly(round(w, w, 2.4, near ? 4 : 1)) }; T.block(o, { n: 1, f: 10.4, c: WHITE, win: 'none', rim: .9, roof: 0xf4f1e8 }); if (near) { for (const y of [6.6, 8.3]) { const q = grow(o.p, .05); T.walls('dark', q, o.z + y, o.z + y + .22, 0x8f897e); } F.box('wall', -1.6, 1.6, -1.6, 1.6, o.top, o.top + 1.2, 0xd8d3c8); } }
  T.block(B['2731507'], { n: 2, f: 4.2, c: 0xe3d9c6, roof: 0xb5573f, bay: 3.4 }); T.block(B['2731486'], { n: 1, f: 4.2, c: WHITE, bay: 2.4, roof: 0xe9e5da }); T.block(B['2731490'], { n: 2, f: 3.8, c: WHITE, bay: 2.4 });
  // the tower: eight floors of white bands with round corners, hung in a frame of grey posts whose brackets reach out at every floor
  const y0 = B['2731521'].z, F = T.frame(-91.8, 30, Math.atan2(.8, .6), y0), N = 8, f = 3.45, H = N * f, body = F.poly(round(45, 20.6, 4.6, near ? 6 : 3));
  T.slab('dark', F.poly(round(44, 19.6, 4.2, near ? 5 : 2)), y0 - 3, y0 + H, 0x3a4046);
  for (let j = 0; j <= N; j++) { const a = j * f - (j ? .75 : 3), b = j === N ? H + 1.25 : j * f + .95; T.slab('wall', body, y0 + a, y0 + b, 0xe8e3d8); if (j < N && near) for (let i = 0; i < body.length; i++) { const p = body[i], q = body[(i + 1) % body.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.round(L / 2.9)); for (let k = 0; k < m; k++) T.pane(p, q, L * k / m + .05, L * (k + 1) / m - .05, y0 + j * f + .95, y0 + (j + 1) * f - .75, -.28, i * 31 + j * 7 + k); } }
  T.cap('roof', grow(body, -.3), y0 + H + 1.27, 0xc9c4ba); for (const s of [1, -1]) { F.box('wall', s > 0 ? 21 : -26.6, s > 0 ? 26.6 : -21, -4.4 + s * .6, 4.4 + s * .6, -3, H + 3.4, 0xd5cfc3); }
  const posts = []; for (const s of [1, -1]) for (let i = 0; i < 7; i++) posts.push([-18.9 + i * 6.3, s * 11.7, 0, s]); for (const s of [1, -1]) for (const v of [-7.4, 7.4]) posts.push([s * 24, v, s, 0]);
  for (const [x, v, dx, dv] of posts) { const w = dv ? .5 : .75, d = dv ? .75 : .5; F.box('wall', x - w, x + w, v - d, v + d, -3, H + 3.1, GREY); for (let j = 1; j <= N; j++) { const y = j * f - .55, r = (a, k) => a > 0 ? [k * .2, 2.1] : a < 0 ? [-2.1, -k * .2] : [-.48, .48], [x0, x1] = r(dx, 1), [v0, v1] = r(dv, 1); F.box('wall', x + x0, x + x1, v + v0, v + v1, y, y + .95, 0xbab6ae); if (near) F.box('wall', x - (dv ? .45 : dx > 0 ? 1.9 : 0), x + (dv ? .45 : dx < 0 ? 1.9 : 0), v - (dx ? .45 : dv > 0 ? 1.9 : 0), v + (dx ? .45 : dv < 0 ? 1.9 : 0), y, y + .8, GREY); } }
  F.box('wall', -3, 4, -3, 3, H + 1.2, H + 4.4, 0xd9d4c9); for (const [x, v, h] of [[-15, 10.6, 8], [17, -10.2, 6]]) F.box('dark', x - .09, x + .09, v - .09, v + .09, H + 1, H + 3 + h, 0x9a9c9c);
  if (near) for (let i = 0; i < 9; i++) F.box('roof', -18 + i * 4.3, -16.4 + i * 4.3, 4 + (i % 2) * 2, 5.4 + (i % 2) * 2, H + 1.25, H + 2.3, 0xbcbab4);
  T.finish();
}

// --- INPT, the school of posts and telecommunications: the white bowl on dark ribs, its gallery, and the long white block with green fins
function inpt(THREE, S, near) {
  const T = tools(THREE, S, near), { K } = T, B = Object.fromEntries(Object.entries(PLAN.inpt.b).map(([k, v]) => [k, pairs(v)])), FIN = 0x23483f, two = near ? 48 : 20;
  for (const k of ['2727417', '2727445', '2727437', '2727453', '2727502', '2727539', '2727569', '2727623', '2727543', '2727549']) if (B[k]) T.block(B[k], { n: k === '2727453' ? 1 : k === '2727543' ? 2 : 3, f: 3.6, c: 0xefece4, bay: 3.3 });
  // the long block: seven floors; dark green fins with two rows of windows between them, glazed ground floor
  const L = B['2727651'], n = 7, f = 3.35; L.z = Math.min(L.z, 0); L.top = L.z + n * f; T.all.push(Object.assign(L, { glaze() {} })); T.walls('wall', L.p, L.z - 3, L.top + 1, WHITE); T.cap('roof', L.p, L.top, ROOF); T.cap('wall', grow(L.p, .12), L.top + 1, WHITE, grow(L.p, -.3)); if (near) T.walls('wall', [...grow(L.p, -.3)].reverse(), L.top, L.top + 1, WHITE);
  L.p.forEach((a, i) => { const b = L.p[(i + 1) % L.p.length], W = Math.hypot(b[0] - a[0], b[1] - a[1]); if (W < 9) return; const m = Math.round(W / 6.4), s = W / m, F = T.frame(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]), L.z);
    F.box('dark', .2, W - .2, -.45, .05, f - .55, f + .35, FIN); for (let k = 0; k <= m; k++) F.box('dark', k * s - (k ? .75 : 0), k * s + (k < m ? .75 : 0), -.95, .05, -.5, L.top - L.z + .3, FIN);
    for (let k = 0; k < m; k++) { T.pane(a, b, k * s + .8, (k + 1) * s - .8, L.z + .3, L.z + f - .6, .06, k * 5 + i, .6); for (let j = 1; j < n; j++) { const y = L.z + j * f + 1.05; if (!near) { T.pane(a, b, k * s + 1, (k + 1) * s - 1, y + .1, y + 1.2, .06, j * 9 + k, .25); continue; } for (const q of [0, 1]) { const x = k * s + 1 + q * (s - 2) / 2; T.pane(a, b, x + .1, x + (s - 2) / 2 - .75, y, y + 1.55, .06, k * 17 + j * 5 + q, .3); } } } });
  T.frame(-70, -84, -.672, L.top).box('wall', -6, 2, -4, 3, 0, 3.4, WHITE); { const M = T.frame(-78, -79, 0, L.top); M.box('dark', -.12, .12, -.12, .12, 0, 15, 0xa9adad); M.box('dark', 8, 8.3, -9, -8.7, 0, 9, 0xb5b8b8); }
  // the bowl: round, narrow at the foot, its rim higher on the side away from the gallery
  const C = [-32.9, -51.4], R = 12.6, foot = 5.6, z = B['2727478'].z, away = Math.atan2(-29, -24), rim = a => 10.6 + 1.5 * Math.cos(a - away), prof = t => foot + (R - foot) * Math.sin(t * PI / 2) ** .86, pt = (a, t, d = 0) => { const r = prof(t) + d; return [C[0] + Math.cos(a) * r, z + rim(a) * (t ** 1.25), -(C[1] + Math.sin(a) * r)]; };
  const rows = Array.from({ length: near ? 15 : 7 }, (_, j, m = near ? 14 : 6) => Array.from({ length: two + 1 }, (_, i) => { const a = i / two * PI * 2; return [...pt(a, j / m), a * 6, j]; })); K.put('bowl', sheet(THREE, rows), { c: 0xf7f5ef }); K.put('bowl', sheet(THREE, [0, 1].map(j => Array.from({ length: two + 1 }, (_, i) => { const a = i / two * PI * 2, [x, y, q] = pt(a, 1, -j * .45); return [x, y, q]; }))), { c: 0xffffff });
  for (let i = 0; i < 9; i++) { const a = away + .1 + (i - 4) * .62, q = [-.045, .045]; const side = (d, s) => Array.from({ length: 9 }, (_, j) => pt(a + s, j / 8 * .74, d * (1 - j / 11))); for (const s of q) K.put('dark', sheet(THREE, [side(-.3, s), side(1.15, s)]), { c: 0x4b473b }); K.put('dark', sheet(THREE, [side(1.15, q[0]), side(1.15, q[1])]), { c: 0x58533f }); }
  { const m = 24, P = Array.from({ length: m * 2 + 1 }, (_, i) => { const a = i / m / 2 * PI * 2, [x, y, q] = pt(a, 1, -.9); return [x, y + (i % 2 ? 1.15 : -.15), q]; }); K.put('fold', sheet(THREE, [P, P.map(([, y]) => [C[0], z + 13.4, -C[1]])]).toNonIndexed(), { c: 0xb9ac95 }); }
  if (near) for (let i = 0; i < 32; i++) { const a = i / 32 * PI * 2, b = (i + 1) / 32 * PI * 2, p = pt(a, 1, -.25), q = pt(b, 1, -.25); K.put('dark', K.box(.06, .95, .06), { x: p[0], y: p[1], z: p[2], c: 0x8c9294 }); K.put('dark', sheet(THREE, [0, .07].map(h => [[p[0], p[1] + .9 + h, p[2]], [q[0], q[1] + .9 + h, q[2]]])), { c: 0x8c9294 }); }
  // the gallery: hall below behind a canopy, offices above with blue banners
  const o = { z, p: [[-20.9, -43.9], [-17.6, -46.1], [-4.4, -31.6], [-4.4, -28.4], [-2.2, -25.4], [2, -24.9], [9.2, -17.3], [-.5, -7.6], [-7.2, -5.2], [-13.4, -13.1], [-11.9, -15.8], [-14.9, -19.5], [-18.8, -18.3], [-27.5, -32.3], [-25, -37]] }; T.block(o, { n: 2, f: 4.2, c: WHITE, bay: 3.2, win: 'holes', w: 2.4, sill: 1.3, rim: 1 });
  const A = [-17.6, -46.1], D = [-4.4, -31.6], W = Math.hypot(D[0] - A[0], D[1] - A[1]), F = T.frame(A[0], A[1], Math.atan2(D[1] - A[1], D[0] - A[0]), z); F.box('wall', -1, W + 10, -5.4, 0, 3.7, 4.5, WHITE); F.box('wall', -1.6, -.6, -5.2, 0, -.5, 3.8, WHITE); F.box('wall', W + 8.6, W + 9.6, -5.2, 0, -.5, 3.8, WHITE); F.box('pave', -1.5, W + 10, -6.4, 0, -.3, .25, 0xb4694e);
  for (let i = 0; i < 5; i++) F.box('wall', i * 4.2 + 1.4, i * 4.2 + 1.7, -5, -4.7, 0, 3.8, 0xd9d6cd);
  ['INNOVATION', 'OUVERTURE', 'EXCELLENCE', 'ENGAGEMENT'].forEach((w, i) => { const x = 2.2 + i * 4.9; if (!near) { F.box('dark', x - .8, x + .8, -.2, -.05, 4.8, 8.9, 0x25358f); return; } const t = canvas(THREE, 128, 360, (g, X, Y) => { g.fillStyle = '#232f8c'; g.fillRect(0, 0, X, Y); g.fillStyle = '#fff'; g.translate(X / 2, Y / 2); g.rotate(-PI / 2); g.font = '700 46px Arial,"Liberation Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(w, 0, 4, 320); }); const m = S.add(new THREE.PlaneGeometry(1.6, 4.3), S.mat({ map: t, vertexColors: false, color: 0xffffff }, 'vec3(.5)'), 'sign'), [e, q] = F.at(x, -.22); m.position.set(e, z + 6.9, -q); m.rotation.y = F.ang; });
  if (near) { sign(THREE, S, T.frame(-15.5, -62.5, F.ang, 0), 0, 0, z + .5, 5.4, 1.9, -1, [['INPT', .52, .95]], { ink: '#f4f2ec' }); sign(THREE, S, T.frame(-15.5, -62.5, F.ang, 0), 0, .25, z + .5, 5.4, 1.9, 1, [['INPT', .52, .95]], { ink: '#f4f2ec' }); }
  const bowl = S.mat({ side: THREE.DoubleSide }, 'vec3(1.,.9,.72)*(.16+.5*exp(-max(y,0.)/6.))'), fold = S.mat({ side: THREE.DoubleSide, flatShading: true }, 'vec3(1.,.9,.72)*.05'); S.add(K.done('bowl'), bowl, 'bowl', 1); S.add(K.done('fold'), fold, 'fold', 1);
  T.finish();
}

const blocks = id => Object.fromEntries(Object.entries(PLAN[id].b).map(([k, v]) => [k, pairs(v)]));
const arched = (w, h, r = w / 2, n = 7) => [[-w / 2, 0], [w / 2, 0], ...Array.from({ length: n + 1 }, (_, i) => { const a = i / n * PI; return [Math.cos(a) * w / 2, h - r + Math.sin(a) * r]; })];

// --- ENSIAS, the computer science school: plain white blocks with pairs of tall arched niches, windows in threes, barrel vaults on the roofs, and the entrance with its two brick arches
function ensias(THREE, S, near) {
  const T = tools(THREE, S, near), { K, pane } = T, B = blocks('ens'), BROWN = 0x8d7f6c, GREEN = 0x8fa694;
  const front = (o, a, b, n, f) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 4.6) return; const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), F = T.frame(a[0], a[1], ang, 0), m = Math.max(1, Math.round(L / 6.6)), s = L / m, top = o.z + n * f;
    for (let i = 0; i < m; i++) { const x = (i + .5) * s, [e, v] = F.at(x, -.8); if (T.all.some(q => q !== o && q.top > top - 1 && within(q.p, e, v))) continue; const q = Math.round(a[0] * 3 + a[1] * 5) + i;
      if (L > 6 && (q % 3 + 3) % 3 === 1) for (const d of [-.85, .85]) { const h = n * f - 1.9, [x0, v0] = F.at(x + d, -.16), at = { x: x0, y: o.z + .2, z: -v0, ry: ang }; if (!near) { F.box('dark', x + d - .5, x + d + .5, -.1, 0, o.z + .2, o.z + h, 0x5d564c); continue; }
        K.put('wall', K.plate(arched(1.5, h), [arched(.86, h - .32).map(([u, y]) => [u, y + .02])], .3, 3), { ...at, c: BROWN }); pane(a, b, x + d - .44, x + d + .44, o.z + .3, o.z + h - .5, .05, q * 7 + d, .25); F.box('wall', x + d - .3, x + d + .3, -.1, 0, o.z + f * .95, o.z + f * 1.32, WHITE); }
      else for (let j = 0; j < n; j++) for (const [x0, x1] of near ? [[-1.95, -1.45], [-1.2, 1.2], [1.45, 1.95]] : [[-1.9, 1.9]]) pane(a, b, x + x0, x + x1, o.z + j * f + 1, o.z + j * f + 3, .05, q * 13 + j * 5 + x0, .35); } };
  const vault = (x, v, ang, len, r, y) => { const F = T.frame(x, v, ang, 0), n = near ? 10 : 5, row = d => Array.from({ length: n + 1 }, (_, i) => { const t = i / n * PI, [e, q] = F.at(Math.cos(t) * r, d); return [e, y + Math.sin(t) * r, -q]; }); K.put('dark', sheet(THREE, [row(-len / 2), row(len / 2)]), { c: GREEN }); for (const s of [-1, 1]) { const [e, q] = F.at(0, s * len / 2); K.put('wall', K.plate(arched(2 * r + .5, r + .25, r + .25, n), [], .25, 3), { x: e, y, z: -q, ry: ang + (s > 0 ? PI : 0), c: WHITE }); } };
  const floors = { 4461744: 4, 5092568: 4, 6424884: 4, 6427370: 4, 6430420: 3, 6430419: 2, 6437677: 1, 6437678: 1, 6438837: 1, 6431855: 1, 6447540: 1, 6449678: 1 };
  for (const [k, o] of Object.entries(B)) { const n = floors[k] || 2, dorm = n > 2, f = dorm ? 3.2 : 4.1, amphi = ['6431856', '6431857', '6428112'].includes(k); T.block(o, { n: amphi ? 1 : n, f: amphi ? 6.4 : f, c: 0xf6f4ee, win: dorm ? 'holes' : 'none', bay: 3.6, w: 1.7, sill: 1.05, rim: .7, roof: 0xd2cdc2 }); if (!dorm && !amphi && n > 1) { const g = o.glaze; o.glaze = () => { g(); o.p.forEach((a, i) => front(o, a, o.p[(i + 1) % o.p.length], n, f)); }; } }
  for (const [x, v, l, y] of [[-46, -27, 7, 8.6], [-76, -72, 8, 9.3], [-112, -80, 9, 9.3], [-94, -45, 7, 9.3], [14, 10, 7, 9.3], [-27, 27, 7, 7.7], [22, 64, 8, 7.8], [43, 47, 8, 9], [-36, -62, 8, 10]]) vault(x, v, .927, l, 1.5, y);
  // the entrance: a wall with a tall window, and two brick arches over the doors
  const E = T.frame(-62.2, -13.2, Math.atan2(-.8, -.6), .4); E.box('wall', -6.4, 6.4, -.9, 4, -3, 9.1, 0xf7f5ef); E.box('dark', -2, 2, -1, -.9, 0, 7.6, 0x6f8189); if (near) { for (const x of [-2, -.67, .67, 2]) E.box('wall', x - .05, x + .05, -1.06, -.9, 0, 7.6, 0xdfe2e0); for (const y of [3.6, 4.9, 6.2, 7.5]) E.box('wall', -2, 2, -1.06, -.9, y, y + .08, 0xdfe2e0); }
  for (const d of [-1, 1]) { const [x, v] = E.at(d * .98, -1.5); K.put('brick', K.plate(arched(2, 3.7, 1), [arched(1.3, 3.25, .65)], .5, near ? 6 : 2), { x, y: .4, z: -v, ry: E.ang, c: 0xa9603f }); E.box('dark', d * .98 - .66, d * .98 + .66, -1.2, -1.05, 0, 2.7, 0x2c363b); }
  E.box('wall', -6.4, 6.4, -1, -.9, -.6, .55, 0x77736b); for (let i = 0; i < 4; i++) E.box('wall', -3.4 - i * .35, 3.4 + i * .35, -2.1 - i * .4, -.9, -.9, .05 - i * .16, 0x8b857a);
  if (near) { sign(THREE, S, E, -4.2, -.95, 8, 4, .95, -1, [['المدرسة الوطنية العليا', .3, .34, 1], ['للمعلوميات وتحليل النظم', .72, .34, 1]], { ink: '#b5312c' }); sign(THREE, S, E, 4.2, -.95, 8, 4, .95, -1, [['ECOLE NATIONALE SUPERIEURE', .3, .25], ["D'INFORMATIQUE ET D'ANALYSE DES SYSTEMES", .7, .18]], { ink: '#b5312c' }); }
  S.add(K.done('brick'), S.mat({}, 'vec3(1.,.8,.55)*.1'), 'brick', 1);
  T.finish();
}

// --- Ecole Mohammadia d'Ingenieurs: the long curved white block with thin ribbons and small diamonds, its round brick stair tower, and the hall with a flaring white rim on brick walls
function emi(THREE, S, near) {
  const T = tools(THREE, S, near), { K, pane } = T, B = blocks('emi'), BRICK = 0xb98a68;
  const n = { 1706220: 1, 1706221: 2, 1706240: 3, 1706232: 3, 1706231: 3, 1706230: 3, 1706229: 3, 1706228: 3, 1706227: 2, 782478: 3, 1706239: 2, 3158282: 1 }, own = new Set(['9382574', '4716388', '4716396', '4716400', '4716401']);
  for (const [k, o] of Object.entries(B)) if (!own.has(k)) T.block(o, { n: n[k] || 2, f: 3.7, c: k === '782478' ? CREAM : 0xf0ede5, bay: 3.3, rim: .9, sill: 1.2, head: .9 });
  const C = B['9382574']; C.z = 1; const f = 3.5, N = 5, bare = T.block(C, { n: N, f, c: 0xf4f2ec, win: 'none', rim: .9 }); bare.glaze = () => C.p.forEach((a, i) => { const b = C.p[(i + 1) % C.p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 5) return; const F = T.frame(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]), C.z), m = Math.round(L / 3.4), s = L / m, [e, v] = F.at(L / 2, -1), low = T.all.some(q => q !== C && within(q.p, e, v));
    for (let j = low ? 2 : 0; j < N; j++) { const y = j * f + 2.35; if (!near) { pane(a, b, 0, L, C.z + y, C.z + y + .75, .05, i * 7 + j, .2); continue; } for (let k = 0; k < m; k++) { pane(a, b, k * s + .12, (k + 1) * s - .12, C.z + y, C.z + y + .75, .05, i * 31 + j * 7 + k, .3); if (k % 2 === 0) { const q = (x, h) => { const [e, v] = F.at((k + .5) * s + x, -.05); return [e, C.z + y - 1.15 + h, -v]; }; K.put('win', sheet(THREE, [[q(0, -.34), q(.34, 0)], [q(-.34, 0), q(0, .34)]]), { c: GLASS }); } } } });
  for (const [x, v, r, h] of [[14.5, -46, 2.7, 20.2]]) { K.put('brick', K.lathe([[r, -2], [r, h], [0, h]], near ? 28 : 12), { x, y: 1, z: -v, c: BRICK }); const F = T.frame(x, v, 1.25, 1); F.box('wall', -3, 3.4, .8, 4, h - 2.2, h - 1.9, WHITE); F.box('wall', 3, 9, -3.4, 2, 2.9, 3.3, 0xe7e3d8); F.box('dark', 3.2, 8.8, -1.2, -1, 0, 2.9, 0x2d373c); }
  // the hall: brick below, glass at the corner, a white rim that leans out, a second white wall behind it, and a grey hipped roof
  const H = B['4716388'], z = H.z, p = H.p; H.top = z + 9; T.all.push(Object.assign(H, { glaze() {} })); T.walls('brick', p, z - 3, z + 3.4, BRICK); const lean = (q, d0, d1, y0, y1, c) => { const a = grow(q, d0), b = grow(q, d1); a.forEach((u, i) => { const j = (i + 1) % a.length; K.put('wall', sheet(THREE, [[[a[i][0], y0, -a[i][1]], [a[j][0], y0, -a[j][1]]], [[b[i][0], y1, -b[i][1]], [b[j][0], y1, -b[j][1]]]]), { c }); }); };
  T.cap('wall', grow(p, .5), z + 3.41, 0xe7e3d8); lean(p, .5, 1.25, z + 3.4, z + 6.3, 0xf3f1ea); T.cap('roof', grow(p, 1.25), z + 6.3, 0xbdb8ad); lean(p, -1.6, -2.5, z + 6.3, z + 8.9, 0xf3f1ea); { const e = grow(p, -2.4), m = e.reduce((s, q) => [s[0] + q[0] / e.length, s[1] + q[1] / e.length], [0, 0]), i = e.map(q => [m[0] + (q[0] - m[0]) * .45, m[1] + (q[1] - m[1]) * .45]); e.forEach((u, j) => { const k = (j + 1) % e.length; K.put('roof', sheet(THREE, [[u, e[k]].map(q => [q[0], z + 8.9, -q[1]]), [i[j], i[k]].map(q => [q[0], z + 10.5, -q[1]])]), { c: 0x8c877d }); }); T.cap('roof', i, z + 10.5, 0x98938a); }
  T.walls('wall', grow(p, .5), z + 3.25, z + 3.42, 0xe7e3d8); p.forEach((a, i) => { const b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 12) for (let k = 0; k < 4; k++) pane(a, b, L * .28 + k * 2.3, L * .28 + k * 2.3 + 2.15, z + .8, z + 3.1, .06, i * 7 + k, .6); });
  // the round hall in the garden, with a shallow cone and a lantern; the other lecture halls beside it
  const R = B['4716396']; T.block(R, { n: 2, f: 3.5, c: 0xf0ede5, bay: 2.3, rim: .5 }); K.put('roof', K.lathe([[16.6, 0], [4.2, 3.4], [4.2, 4.6], [0, 5.6]], near ? 36 : 14), { x: 67.3, y: R.top + .2, z: 28.95, c: 0xa9a59c });
  T.block(B['4716400'], { n: 1, f: 6, c: 0xe9dccb, roof: 0xb4533c, win: 'holes', bay: 4, w: 1.4, head: 2.6, rim: .5 }); T.block(B['4716401'], { n: 2, f: 3.5, c: 0xf0ede5 });
  S.add(K.done('brick'), S.mat({}, 'vec3(1.,.8,.55)*(.04+.14*exp(-max(y,0.)/5.))'), 'brick', 1);
  T.finish();
}

// --- the old campus of Agdal: the Scientific Institute with its granite porch, the Faculty of Sciences round its courtyards and the Faculty of Letters, white walls with rows of single windows
function agdal(THREE, S, near) {
  const T = tools(THREE, S, near), { K } = T, B = blocks('sci');
  for (const [k, o] of Object.entries(B)) { const v = o.p.reduce((s, q) => s + q[1], 0) / o.p.length, letters = v > 185, inst = v < -75; T.block(o, { n: inst ? 2 : 3, f: inst ? 4.6 : 3.7, c: letters ? 0xf2eee2 : 0xf3f1ea, win: 'holes', bay: inst ? 4.2 : 3.4, w: inst ? 2.3 : 1.9, sill: 1, head: inst ? 1.5 : .9, rim: .9, roof: 0xd3cec2 }); }
  // the porch, in the middle of the long front on Avenue Ibn Battouta
  const a = [-22.4, -99.2], b = [-53.2, -151.8], F = T.frame((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]), -.1), G = 0x9a9c9b;
  F.box('wall', -11, 11, -.5, 2, -3, 10.6, 0xf6f4ee); F.box('wall', -11.3, 11.3, -.75, 2, 10, 10.35, 0xe2dfd6); F.box('dark', -5.6, 5.6, -.62, -.4, 5.6, 8.6, 0xcac6bc); for (let i = 0; i < 5; i++) F.box('win', -4.3 + i * 1.9, -3.3 + i * 1.9, -.68, -.6, 5.9, 7.3, GLASS); for (const x of [-9, 9]) { F.box('wall', x - 1.5, x + 1.5, -.62, -.5, 5.7, 8.3, 0xc9b59a); F.box('win', x - 1.3, x + 1.3, -.7, -.6, 5.9, 8.1, GLASS); }
  for (const [x0, x1] of [[-7.6, -4.4], [4.4, 7.6]]) F.box('wall', x0, x1, -3.2, -.4, -1, 5.4, G); F.box('wall', -7.6, 7.6, -3.2, -.4, 3.9, 5.4, G); F.box('dark', -4.4, 4.4, -1.6, -1.4, 0, 3.9, 0x232c31); for (const x of near ? [-4.3, -2.2, 0, 2.2, 4.3] : []) F.box('dark', x - .06, x + .06, -1.75, -1.55, 0, 3.9, 0x0f1315); F.box('wall', -5.2, 5.2, -4.5, -3.1, 3.85, 4.15, 0xf0eee8); for (let i = 0; i < 4; i++) F.box('wall', -5 - i * .5, 5 + i * .5, -3.9 - i * .42, -1.5, -1, .02 - i * .15, 0xa9a9a5);
  if (near) sign(THREE, S, F, 0, -.56, 8.72, 11, 1.25, -1, [['UNIVERSITÉ MOHAMMED V   جامعة محمد الخامس', .5, .62]], { ink: '#33373a' }), sign(THREE, S, F, 0, -.66, 7.4, 10, 1.1, -1, [['INSTITUT SCIENTIFIQUE   المعهد العلمي', .5, .7]], { ink: '#1d2022' });
  T.finish();
}
// campuses without a free photograph: their real outlines, with plain fronts in four manners so that neighbours differ; storeys, colours and entrances are invented
const MANNERS = [{ c: 0xf0ede4, bc: 0xe2d3b8, win: 'ribbon', f: 3.6, door: 0xc9ab7c }, { c: 0xf4f0e6, win: 'holes', bay: 3.3, w: 1.9, f: 3.6, foot: 0xa8664a, door: 0xa8664a }, { c: 0xe9d9bd, win: 'tall', bay: 3.2, w: 1.5, f: 3.7, fins: 0xf6f2e8, door: 0xf6f2e8 }, { c: 0xe7e6e1, win: 'holes', bay: 4.2, w: 2.9, f: 3.5, fins: 0x8d9a94, foot: 0x9a9890, door: 0x5f7c74 }];
const plain = (id, list, most = 3) => (THREE, S, near) => { const T = tools(THREE, S, near), E = []; Object.values(blocks(id)).forEach((q, i) => { const A = Math.abs(q.p.reduce((m, a, j) => { const b = q.p[(j + 1) % q.p.length]; return m + (a[0] * b[1] - b[0] * a[1]) / 2; }, 0)), { door, ...o } = MANNERS[list[i % list.length]], n = A < 140 ? 1 : Math.max(1, most - (A > 1400 ? 1 : Math.floor(hash(i, 5) * 2))); T.block(q, { n, rim: .9, ...o }); if (A > 170) E.push([q, door, i]); }); for (const e of E) T.entrance(...e); T.finish(); };

const CAMPUS = { med: { build: medicine, ball: [185, 12] }, inpt: { build: inpt, ball: [165, 10] }, ens: { build: ensias, ball: [190, 8] }, emi: { build: emi, ball: [330, 10] }, sci: { build: agdal, ball: [370, 8] },
  law: { build: plain('law', [1, 2, 3, 1, 0], 4), ball: [180, 8] }, edu: { build: plain('edu', [1, 0, 2]), ball: [150, 6] }, eco: { build: plain('eco', [0, 2, 1, 3, 2]), ball: [220, 6] }, let: { build: plain('let', [2, 1, 3]), ball: [170, 6] }, den: { build: plain('den', [3, 0, 2, 1]), ball: [170, 8] } };
const make = id => (THREE, { near = true, site = null } = {}) => { const S = stage(THREE, site); CAMPUS[id].build(THREE, S, near); return { group: S.g, update: S.update }; };
export const builders = Object.fromEntries(Object.keys(CAMPUS).map(id => [id, make(id)]));

// puts the campuses on the map and folds away the plain boxes with the same outlines
export function takeOver(city, closeUp) {
  const C = city.city, spots = []; let seen = new WeakSet(), left = Object.keys(CAMPUS).map(id => [id, ...toLocal(...PLAN[id].at)]);
  // one campus per picture, and only those close by, so that nothing stalls
  let tick = 0; const near = () => left.some(([, x, y]) => Math.hypot(x - city.eye.x, y - city.eye.y) < 2400 * city.q.lod);
  const settle = () => { const e = city.eye, i = left.findIndex(([, x, y]) => Math.hypot(x - e.x, y - e.y) < 2400 * city.q.lod); if (i < 0) return; const [[id, x, y]] = left.splice(i, 1), P = PLAN[id];
    for (const v of Object.values(P.b)) { const { p } = pairs(v); spots.push([x + p.reduce((s, q) => s + q[0], 0) / p.length, y + p.reduce((s, q) => s + q[1], 0) / p.length]); } seen = new WeakSet();
    city.closeups.push(closeUp(city, { id: 'faculty-' + id, x, y, gz: P.z }, { build: make(id), turn: 0, ball: CAMPUS[id].ball, reach: 700, long: 150, sink: 0 })); city.map.triggerRepaint(); };
  const fold = t => {
    const { B, V, Rr, offs } = t.pick, [X, Y] = t.org, near = spots.filter(s => Math.hypot(s[0] - X, s[1] - Y) < 1800); if (!near.length) return; const li = t.wall.geometry.attributes.lift, ix = t.roof.geometry.index, sx = t.sr.geometry.index, hit = []; let q = 0;
    for (let b = 0; b < t.n; b++) { const m = Rr[q], P = []; q += B[b * 5]; if (B[b * 5 + 3] < 0) continue; let e = 0, n = 0; for (let i = offs[b], z = i + m; i < z; i++) { e += V[i * 2]; n += V[i * 2 + 1]; } e = e / 10 / m + X; n = n / 10 / m + Y; if (!near.some(s => Math.abs(s[0] - e) < 6.5 && Math.hypot(s[0] - e, s[1] - n) < 6.5)) continue; for (let i = 0; i < m; i++) P.push([V[(offs[b] + i) * 2] / 10 + X, V[(offs[b] + i) * 2 + 1] / 10 + Y]);
      li.array.fill(0, t.cw[b] * 2, t.cw[b + 1] * 2); for (const k of [ix, sx]) k.array.fill(0, t.cr[b], t.cr[b + 1]); B[b * 5 + 3] = -1e4; hit.push(P); }
    if (!hit.length) return; const [bw, br] = t.box.children, lb = bw.geometry.attributes.lift, p = br.geometry.attributes.spot; for (let i = 0; i < p.count; i++) if (hit.some(P => { const x = p.getX(i) / 10 + X, y = p.getY(i) / 10 + Y; return within(P, x, y) || P.some(c => Math.hypot(c[0] - x, c[1] - y) < .6); })) { lb.array.fill(0, i * 2, i * 2 + 2); p.array.fill(0, i * 4, i * 4 + 4); }
    for (const a of [li, ix, sx, lb, p]) a.needsUpdate = true;
  };
  // the grounds: their module comes when someone is near enough to see paths
  const sites = Object.keys(CAMPUS).map(id => [id, ...toLocal(...PLAN[id].at)]), laid = new Map(); let busy = false, next = 0;
  const grounds = () => { const e = city.eye, z = city.map.getZoom(), far = ([id, x, y]) => Math.max(0, Math.hypot(x - e.x, y - e.y, PLAN[id].z - e.z) - CAMPUS[id].ball[0]), reach = 1100 * city.q.lod; for (const s of sites) { const o = laid.get(s[0]); if (o) { const d = far(s); o.G.visible = z > 13.5 && d < reach * 1.5; if (o.cars) o.cars.visible = d < 520; } }
    if (busy || z < 14.5 || Date.now() < next) return; const s = sites.filter(q => !laid.has(q[0]) && far(q) < reach).sort((a, b) => far(a) - far(b))[0]; if (!s || !city.prep.may()) return; busy = true; import('./campus-ground.js').then(m => m.lay(city, ...s)).then(o => { laid.set(s[0], o); }).catch(x => { console.warn('campus', s[0], x); next = Date.now() + 12000; }).finally(() => { busy = false; city.map.triggerRepaint(); }); };
  city.closeups.push({ update: () => { grounds(); if (left.length && !(tick++ % 20) && near() && city.prep.may()) settle(); for (const t of C.tiles.values()) if (t.g && !seen.has(t)) { seen.add(t); fold(t); } } });
}
