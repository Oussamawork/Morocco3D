// Police officers as figures, for the police headquarters and the Parliament. Fetched only with those models.
// Uniforms are read from published pictures of the force: the service dress of 2017 (navy shirt and tie, white belt, gloves and cord, cap with a silver band) and the field jacket of 2026 with its reflecting bands.
// Every face is made up and resembles nobody. Where they stand is chosen for the picture; nothing here says how a place is guarded.
// crew(THREE, S, [{ x, y, z, a, dress, pose, woman, go }, ...], { lite }): a turns the figure, 0 looks along x. pose: ease, side, front, radio, talk, walk. go: metres to walk ahead and back. Returns tick(seconds).
import { flatShadow } from './city.js';
import { finish } from './slices.js';
const PI = Math.PI, TAU = PI * 2, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, mix = (a, b, t) => a + (b - a) * t, ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, bell = (v, s) => Math.exp(-v * v / (s * s));
const NAVY = 0x1d2740, TROUSER = 0x192236, FIELD = 0x1b2130, BLACK = 0x0e1013, WHITE = 0xf1f1ec, SILVER = 0xc3c8cc, SHINE = 0xdfe3df;
export const SKIN = [0xc99873, 0xb98560, 0xd3a683, 0xa8744e], HAIR = [0x17120f, 0x1f1713, 0x2a1f18];
// parts that move: 0 stands still, 1 chest and what hangs on it, 2 head, 3 4 legs, 5 6 arms, 7 the forearm of someone talking
const FEET = 0, CHEST = 1, HEAD = 2, TALK = 7;

function sculptor(THREE, lite) {
  const P = [], N = [], C = [], A = [], W = [], M = [], I = [], col = new THREE.Color(), n3 = v => Math.max(4, Math.round(v * (lite ? .55 : .85))); let root = [0, 0, 0, 0], mood = [0, 0, 0, 0];
  const add = (g, part, c) => {
    if (!g.attributes.normal) g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, k = g.attributes.color, ix = g.index?.array || Array.from({ length: p.count }, (_, i) => i); if (c !== undefined) col.set(c);
    const from = A.length; for (const i of ix) I.push(from + i); for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); k ? C.push(k.getX(i), k.getY(i), k.getZ(i)) : C.push(col.r, col.g, col.b); A.push(typeof part === 'function' ? part(i) : part); W.push(...root); M.push(...mood); }
  };
  const mesh = (rows, flip) => { const g = new THREE.BufferGeometry(), p = [], ix = [], m = rows[0].length; rows.forEach(r => r.forEach(q => p.push(...q))); for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < m; i++) { const a = j * m + i, b = j * m + (i + 1) % m, c = a + m, d = b + m; flip ? ix.push(a, b, c, b, d, c) : ix.push(a, c, b, b, c, d); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; };
  // a body of rings, from the foot up: [y, half depth, half width, x, z]; sq makes it squarer
  const rings = (rows, part, c, n = 18, sq = 1) => { n = n3(n); const q = v => Math.sign(v) * Math.abs(v) ** sq, f = [rows[0].map((v, i) => i === 1 || i === 2 ? .0005 : v), ...rows, rows.at(-1).map((v, i) => i === 1 || i === 2 ? .0005 : v)]; add(mesh(f.map(([y, a, b, x = 0, z = 0]) => Array.from({ length: n }, (_, i) => { const t = i / n * TAU; return [x + q(Math.cos(t)) * a, y, z + q(Math.sin(t)) * b]; }))), part, c); };
  // a limb along points, with a radius at each: [[x, y, z, r, flat], ...]
  const limb = (pts, part, c, n = 11) => { n = n3(n); const V = pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), up = new THREE.Vector3(1, 0, .01), rows = []; pts.forEach((p, i) => { const d = V[Math.min(i + 1, V.length - 1)].clone().sub(V[Math.max(0, i - 1)]).normalize(), u = up.clone().sub(d.clone().multiplyScalar(up.dot(d))).normalize(), w = d.clone().cross(u), ring = r => Array.from({ length: n }, (_, k) => { const t = k / n * TAU, a = Math.cos(t) * r, b = Math.sin(t) * r * (p[4] || 1); return [p[0] + u.x * a + w.x * b, p[1] + u.y * a + w.y * b, p[2] + u.z * a + w.z * b]; }); if (!i) rows.push(ring(.0005)); rows.push(ring(p[3])); if (i === pts.length - 1) rows.push(ring(.0005)); }); add(mesh(rows, true), i => pts[Math.min(pts.length - 1, Math.max(0, Math.floor(i / n) - 1))][5] ?? part, c); };
  const ball = (x, y, z, a, b, d, part, c, n = 10, tilt = 0) => { const g = new THREE.SphereGeometry(1, n3(n), n3(n * .7)); g.scale(a, b, d); if (tilt) g.rotateZ(tilt); g.translate(x, y, z); add(g, part, c); };
  const box = (x, y, z, w, h, d, part, c, ry = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); add(g, part, c); };
  return { add, mesh, rings, limb, ball, box, place: (r, m) => { root = r; mood = m; }, done: () => { const g = new THREE.BufferGeometry(); g.setAttribute('color', new THREE.BufferAttribute(Uint16Array.from(C, v => Math.round(v * 65535)), 3, true)); for (const [k, v, s] of [['position', P, 3], ['normal', N, 3], ['part', A, 1], ['root', W, 4], ['mood', M, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); g.setIndex(I); return g; } };
}

// the head: a grid that is finest at the face; brow, sockets, nose, lips, chin and jaw are pressed into it
const EY = 1.642;
export function head(THREE, B, { seed, woman, lite }) {
  const r = k => hash(seed, k), skin = new THREE.Color(SKIN[seed % SKIN.length]), hair = new THREE.Color(HAIR[seed % 3]), lip = skin.clone().multiply(new THREE.Color(woman ? 0xc98a88 : 0xc9a29c)), stubble = skin.clone().multiplyScalar(.76).lerp(new THREE.Color(0x4b4a4c), .1), tash = !woman && r(1) < .5, nose = .021 + r(2) * .006, jaw = woman ? .36 : .25 + r(3) * .07, n = lite ? 24 : 42, m = lite ? 22 : 40, warp = t => t - .119 * Math.sin(TAU * (t - .54)), p = [], k = [], ix = [], c = new THREE.Color(), face = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) {
    const t = i / n * 2 - 1, u = PI * Math.sign(t) * Math.abs(t) ** 1.7, v = PI * (.02 + .96 * (warp(j / m) - warp(0))), y = Math.cos(v) * .12, low = ramp(-.01, -.115, y), sr = Math.sin(v) ** mix(.86, .6, low), f = Math.max(0, Math.cos(u));
    let z = sr * Math.sin(u) * .0775 * (1 - jaw * low * (f > 0 ? 1 : .7)), x = sr * Math.cos(u) * (Math.cos(u) > 0 ? .094 : .1) * (Math.cos(u) > 0 ? 1 - .03 * low : 1 - .34 * low); const a = Math.abs(z), g = ramp(.15, .6, f);
    x += g * (.0055 * bell(y - .034, .012) * bell(a - .026, .03) - .0115 * bell(y - .012, .013) * bell(a - .031, .017) + .0045 * bell(y + .022, .02) * bell(a - .043, .016) + nose * bell(z, .0085 + .006 * ramp(.01, -.034, y)) * ramp(.03, -.03, y) * (1 - ramp(-.032, -.045, y)) + .005 * bell(a - .0115, .006) * bell(y + .035, .007) + .0065 * (bell(y + .057, .0055) + 1.1 * bell(y + .069, .0065)) * bell(z, .021) - .003 * bell(y + .063, .0026) * bell(z, .022) + .007 * bell(y + .101, .014) * bell(z, .02));
    c.copy(skin); const ear = Math.abs(u) > 1.5, crop = y > -.052 + (ear ? 0 : .07) && (ear && x < .004 || y > .05); if (!woman && y < -.03 && g > 0 || !woman && ear && y < -.03 && x > -.03) c.lerp(stubble, .4 * ramp(-.03, -.07, y) * (1 - .7 * bell(z, .012) * bell(y + .063, .012))); if (crop) { c.copy(hair); x += Math.cos(u) * .004; z += Math.sin(u) * .004; }
    c.multiplyScalar(1 - .16 * g * bell(y - .012, .012) * bell(a - .031, .018) - .1 * g * bell(y + .041, .004) * bell(z, .014));
    p.push(x, y + EY, z); k.push(c.r, c.g, c.b); if (g > .5) face.push([x, y, z]);
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; ix.push(a, b, a + n, b, b + n, a + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(k, 3)); g.setIndex(ix); B.add(g, HEAD);
  const at = (y, z) => { let w = 0, x = 0; for (const q of face) { const d = (q[1] - y) ** 2 + (q[2] - z) ** 2; if (d < 2.5e-4) { const k = 1 / (d * d + 1e-11); w += k; x += q[0] * k; } } return w ? x / w : .07; };
  const line = (P, c, k = 7) => B.limb(P.map(([y, z, r, o]) => [at(y, z) + o, EY + y, z, r, .8]), HEAD, c, k), across = (y, h, r, o) => [-1, -.72, -.4, -.14, 0, .14, .4, .72, 1].map(t => [y - h * t * t + (Math.abs(t) === .14 ? .0008 : 0), t * .0235, r * Math.sqrt(1.04 - t * t), o]);
  line(across(-.0592, .0035, .0036, -.0008), lip); line(across(-.0672, -.0042, .0046, -.0012), lip.clone().lerp(skin, .25)); line(across(-.0632, .0002, .0015, .0016), lip.clone().multiplyScalar(.32), 5);
  if (tash) for (const s of [-1, 1]) line([[-.0465, s * .002, .0026, .001], [-.0478, s * .008, .0044, .0012], [-.0492, s * .016, .0046, .001], [-.0522, s * .024, .0036, .0006], [-.0565, s * .0305, .0016, .0002]], hair, 8);
  for (const s of [-1, 1]) {
    const x = at(.012, s * .031); B.ball(x - .008, EY + .0125, s * .031, .0118, .0098, .0142, HEAD, 0xe6e0d8, 11); B.ball(x + .0022, EY + .0125, s * .0322, .0022, .0061, .0061, HEAD, 0x2b1a10, 9); B.ball(x - .0075, EY + .0205, s * .0312, .0128, .0054, .0162, HEAD, skin.clone().multiplyScalar(.86), 9);
    const q = [.013, .022, .032, .042, .05].map((z, i) => [at(.031, s * z) + .0012, EY + .0285 + [0, .003, .0045, .003, -.001][i], s * z, [.0018, .003, .0029, .0022, .001][i]]); B.limb(q, HEAD, hair, 6);
    B.ball(-.004, EY - .004, s * .078, .0165, .029, .0075, HEAD, skin, 10, -.16); B.ball(0, EY - .004, s * .083, .0085, .018, .004, HEAD, skin.clone().multiplyScalar(.72), 8, -.16);
  }
  if (woman) { B.ball(-.1, EY - .005, 0, .036, .036, .042, HEAD, hair, 12); B.ball(-.035, EY + .012, 0, .078, .075, .079, HEAD, hair, 16); }
}

// shoulder, elbow, wrist and the way the hand points, for s = -1 (left) and 1 (right)
export const ARMS = {
  side: s => [[.0, 1.16, s * .25], [.045, .93, s * .255], [.06, -1, -s * .05]], walk: s => [[-.005, 1.165, s * .258], [.05, .94, s * .262], [.12, -1, 0]],
  ease: s => [[-.1, 1.185, s * .268], [-.172, 1.015, s * .075], [-.05, -.5, -s]], front: s => [[.02, 1.165, s * .268], [s > 0 ? .19 : .168, 1.02, s * .075], [.1, -.62, -s * .85]],
  radio: s => s < 0 ? [[.07, 1.165, -.262], [.185, 1.3, -.125], [-.12, .62, .6]] : ARMS.side(1), talk: s => s > 0 ? [[.02, 1.17, .268], [.225, 1.16, .2], [.9, .25, -.2]] : ARMS.side(-1),
};
function officer(THREE, B, o) {
  const { dress, pose, woman, lite, seed } = o, coat = dress ? NAVY : FIELD, leg = dress ? TROUSER : FIELD, walk = pose === 'walk', w = woman ? .93 : 1, fat = dress ? 1 : 1.04, { rings, limb, ball, box } = B, wide = pose === 'ease' ? .135 : walk ? .088 : .112, skin = SKIN[seed % SKIN.length];
  for (const s of [-1, 1]) {
    const L = walk ? s < 0 ? 3 : 4 : FEET, z = s * wide, k = dress ? 1 : 1.06, toe = walk ? 0 : s * .035;
    // shoes: sole, upper, heel; boots reach higher under the field trousers
    rings([[.0, .142, .047, .045, z + toe], [.018, .145, .05, .045, z + toe]], L, 0x08090a, 16, .8); rings([[.018, .14, .047, .045, z + toe], [.045, .134, .046, .042, z + toe], [.068, .1, .043, .02, z + toe * .6], [.09, .062, .042, -.012, z], [.15, .055, .046, -.02, z]], L, 0x121316, 16, .85); ball(.118, .046, z + toe * 1.6, .058, .034, .044, L, 0x17181b, 12);
    const hip = s * .088, at = (t, a) => mix(z, hip, t) + a; rings([[.055, .068 * k, .06 * k, -.012, z], [.1, .067 * k, .061 * k, -.01, z], [.2, .066 * k, .061 * k, -.014, at(.1, 0)], [.34, .073 * k, .066 * k, -.018, at(.25, 0)], [.45, .069 * k, .065 * k, 0, at(.4, 0)], [.5, .072 * k, .067 * k, .006, at(.5, 0)], [.56, .073 * k, .07 * k, .004, at(.6, 0)], [.7, .086 * k, .08 * k, 0, at(.8, 0)], [.84, .1 * k, .09 * k * w, -.004, hip], [.93, .106, .088, -.006, hip * .9]], L, leg, 18, .92);
    if (!dress) { box(-.005, .66, at(.75, s * .083), .12, .16, .018, L, 0x171d2a); box(-.005, .735, at(.8, s * .086), .126, .04, .02, L, 0x131824); } else limb([[.0, .1, z + s * .061, .0035], [.0, .5, at(.5, s * .068), .0035], [-.002, .9, hip + s * .088, .0035]], L, 0x10172a, 5);
  }
  rings([[.82, .03, .04, -.004], [.86, .06, .08, -.006], [.91, .1, .14, -.008], [.95, .116, .16 * (woman ? 1.03 : 1), -.006], [.98, .117, .158, -.004], [1.035, .11, .15 * w, 0]], CHEST, leg, 22, .88);
  // shirt or jacket, full above the belt, flat at the back, sloping shoulders
  rings([[1.0, .114 * fat, .153 * w * fat, 0], [1.05, .121 * fat, .163 * w * fat, 0], [1.1, .12 * fat, .162 * w * fat, .002], [1.18, .121 * fat, .166 * w * fat, .006], [1.28, woman ? .136 : .129 * fat, .181 * w * fat, woman ? .016 : .009], [1.36, .123 * fat, .19 * w * fat, .002], [1.42, .106 * fat, .186 * w * fat, -.006], [1.455, .088 * fat, .155 * w, -.012], [1.485, .069, .1, -.014], [1.505, .058, .064, -.012]], CHEST, coat, 32, .86);
  { const k = woman ? .9 : 1.08; rings([[1.45, .062 * k, .06 * k, -.01], [1.52, .055 * k, .054 * k, -.006], [1.575, .056 * k, .052 * k, -.002]], HEAD, skin, 16); }
  // collar with its two points, tie with a clip, or the jacket's closed collar with a zip
  const front = (y, z = 0) => { const R = [[1.05, .121, .163], [1.18, .127, .166], [1.28, .138, .181], [1.36, .125, .19], [1.42, .1, .186], [1.47, .066, .14]], i = Math.max(0, Math.min(R.length - 2, R.findIndex(q => q[0] > y) - 1)), [a, b] = [R[i], R[i + 1]], t = (y - a[0]) / (b[0] - a[0]), d = mix(a[1], b[1], t) * fat, e = mix(a[2], b[2], t) * w * fat; return (d + (woman && y > 1.2 && y < 1.34 ? .012 : 0) + (dress ? 0 : .011)) * Math.max(.1, 1 - Math.abs(z / e) ** 2.35) ** (1 / 2.35); };
  const pin = (y, z, h, d, c, out = .003, t = .006) => { const x = front(y, z), q = front(y, z + .01) - front(y, z - .01), v = front(y + .012, z) - front(y - .012, z); box(x + out, y, z, t, h, d, CHEST, c, Math.atan2(-q, .02) * -1, Math.atan2(-v, .024)); };
  const patch = (y0, y1, half, z, c, out) => { const rows = []; for (let j = 0; j <= 8; j++) { const y = mix(y0, y1, j / 8), h = typeof half === 'function' ? half(j / 8) : half, row = []; for (let i = 0; i <= 4; i++) { const q = z + (i / 2 - 1) * h; row.push([front(y, q) + out, y, q]); } for (let i = 4; i >= 0; i--) row.push([row[i][0] - .012, row[i][1], row[i][2]]); rows.push(row); } const end = (r, k) => r.map(() => [r[2][0] - .004, r[2][1] + k, r[2][2]]); B.add(B.mesh([end(rows[0], 0), ...rows, end(rows[8], 0)]), CHEST, c); };
  rings([[1.465, .073, .077, -.01], [1.5, .07, .071, -.005], [1.524, .068, .067, -.003], [1.528, .06, .06, -.003]], CHEST, dress ? 0x202b47 : 0x1d2433, 22);
  if (dress) {
    patch(1.04, 1.462, t => mix(.03, .016, t), 0, 0x0c0e13, .007); ball(front(1.462) + .008, 1.476, 0, .012, .018, .016, CHEST, 0x0c0e13, 12); pin(1.235, 0, .007, .044, SILVER, .009); for (const s of [-1, 1]) { const q = Array.from({ length: 6 }, (_, j) => { const t = j / 5, e = [[mix(.008, .037, t), mix(1.5, 1.44, t)], [mix(.052, .046, t), mix(1.522, 1.446, t)]].map(([z, y]) => [mix(.067 - z * .25, front(1.44, s * .04) + .008, t ** .8), y, s * z]), h = e.map(v => [v[0] - .006, v[1], v[2]]); return s > 0 ? [e[0], e[1], h[1], h[0]] : [e[1], e[0], h[0], h[1]]; }); B.add(B.mesh([q[0].map(() => q[0][2]), ...q, q[5].map(() => q[5][2])]), CHEST, 0x26314f); ball(front(1.44, s * .04) + .011, 1.455, s * .04, .005, .005, .005, CHEST, SILVER, 6); }
    for (const s of [-1, 1]) { patch(1.19, 1.3, .044, s * .086, 0x222d4a, .003); patch(1.278, 1.312, t => .046 * (t < .2 ? .7 : 1), s * .086, 0x18213a, .006); }
  } else { for (let i = 0; i < 10; i++) pin(1.07 + i * .042, 0, .044, .012, 0x0d1015, .001, .005); }
  // name, badge and the clip microphone with its curled lead
  patch(1.327, 1.343, .034, .083, WHITE, dress ? .005 : .012); { const y = 1.35, z = -.088, x = front(y, z); ball(x + .002, y, z, .006, .027, .021, CHEST, SILVER, 12); ball(x + .006, y, z, .004, .013, .011, CHEST, 0x8f9498, 8); } box(front(1.37, -.045) + .012, 1.375, -.045, .022, .058, .036, CHEST, BLACK); box(front(1.37, -.045) + .024, 1.385, -.045, .003, .02, .024, CHEST, 0x2b2f34); limb([[.125, 1.345, -.05, .0038], [front(1.25, -.09) + .012, 1.25, -.095, .0038], [.1, 1.12, -.148, .0038], [.045, 1.04, -.172 * w, .0038]], CHEST, BLACK, 5);
  for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(.046, .007, .115); g.rotateX(s * .5); g.translate(-.008, 1.472, s * .137 * w); B.add(g, CHEST, dress ? 0x151d33 : 0x11151e); for (const q of dress ? [.158, .172] : [.165]) { const h = new THREE.BoxGeometry(.04, .004, .007); h.rotateX(s * .5); h.translate(-.008, 1.472 - (q - .137) * .54 + .005, s * q * w); B.add(h, CHEST, SILVER); } }
  if (!dress) { // dark waistcoat over the jacket with silver bands edged in green
    rings([[1.03, .129 * fat, .17 * w * fat, 0], [1.1, .129 * fat, .171 * w * fat, .002], [1.2, .131 * fat, .174 * w * fat, .006], [1.3, .139 * fat, .186 * w * fat, .008], [1.37, .132 * fat, .176 * w * fat, .002], [1.43, .11 * fat, .135 * w, -.008], [1.47, .078, .1, -.012]], CHEST, 0x12161f, 32, .84);
    for (const [y, h] of [[1.085, .05], [1.245, .05]]) { const q = y > 1.2 ? 1.075 : 1.012; rings([[y - h / 2 - .006, .1325 * fat * q, .1745 * w * fat * q, .004], [y + h / 2 + .006, .1335 * fat * q, .1755 * w * fat * q, .005]], CHEST, 0x3f8f45, 24, .84); rings([[y - h / 2, .1335 * fat * q, .1755 * w * fat * q, .004], [y + h / 2, .1345 * fat * q, .1765 * w * fat * q, .005]], CHEST, SHINE, 24, .84); }
    box(.139, 1.345, .083, .004, .03, .085, CHEST, SHINE, 0, .1); box(-.143, 1.36, 0, .004, .05, .19, CHEST, SHINE, 0, -.1);
  }
  // belt with its buckle and pouches, the cord at the left shoulder
  const belt = dress ? WHITE : 0x0d0f12; rings([[.985, .126 * fat, .167 * w * fat, 0], [1.032, .127 * fat, .168 * w * fat, 0]], CHEST, belt, 24, .88); box(.131 * fat, 1.008, 0, .008, .04, .055, CHEST, dress ? SILVER : 0x23262b); box(.002, .955, .183 * w * fat, .085, .13, .036, CHEST, dress ? WHITE : 0x101215, 0, .06); box(.0, 1.006, .186 * w * fat, .06, .05, .044, CHEST, dress ? 0xe4e4de : 0x16181c); box(.0, .99, -.184 * w * fat, .058, .1, .036, CHEST, dress ? 0x15171b : 0x101215); box(-.01, 1.075, -.19 * w * fat, .012, .085, .012, CHEST, BLACK); box(.085, 1.0, -.15 * w * fat, .04, .055, .045, CHEST, dress ? WHITE : 0x101215, .8);
  if (dress) { for (const k of [0, .02]) { const q = []; for (let i = 0; i <= 12; i++) { const t = i / 12, y = 1.44 - .2 * Math.sin(t * PI * .7) + k * (1 - t), z = -mix(.15, .075, t ** 1.4) * w; q.push([front(y, z) + .007, y, z, .0042]); } limb(q, CHEST, WHITE, 6); } }

  for (const s of [-1, 1]) {
    const [el, wr, d] = ARMS[pose](s), sh = [-.006, 1.405, s * .178 * w], part = walk ? s < 0 ? 5 : 6 : CHEST, fore = pose === 'talk' && s > 0 ? TALK : part, f = fat * (woman ? .9 : 1), E = [el[0], el[1], el[2] * w], R = wr, lerp = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), bump = [.004 * s, 0, .008 * s];
    { const bend = t => lerp(lerp(lerp(sh, E, .84), E, t), lerp(E, lerp(E, R, .18), t), t), low = (t, k) => [...lerp(E, R, t), k * f, 1, fore];
      limb([[-.01, 1.415, s * .1 * w, .046 * f], [-.008, 1.415, s * .142 * w, .056 * f], [-.006, 1.398, s * .17 * w, .061 * f], [...lerp(sh, E, .12), .061 * f], [...lerp(sh, E, .25), .06 * f], [...lerp(sh, E, .45), .056 * f], [...lerp(sh, E, .7), .052 * f], [...bend(0), .051 * f], [...bend(.3), .052 * f], [...bend(.5), .052 * f], [...bend(.7), .052 * f, 1, fore], low(.18, .05), low(.4, .046), low(.7, .041), low(.9, .0385), low(.96, .0395), low(1, .037)], part, coat, 16); }
    // patch on the sleeve: round, red with a gold edge and a green star, white with the field jacket
    { const q = new THREE.Vector3(...lerp(sh, E, .3)), up = new THREE.Vector3(...sh).sub(new THREE.Vector3(...E)).normalize(), out = new THREE.Vector3(0, 0, s).addScaledVector(up, -s * up.z).normalize(), side = up.clone().cross(out), R = .06 * f, put = (g, c, o) => { const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); v.copy(q).addScaledVector(side, x).addScaledVector(up, y).addScaledVector(out, Math.sqrt(R * R - x * x) + o); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); B.add(g, part, c); };
      put(new THREE.RingGeometry(0, .036, lite ? 10 : 18, 2), dress ? GOLD : 0xe8ebe8, .002); put(new THREE.RingGeometry(0, .031, lite ? 10 : 18, 2), dress ? 0xb3202a : 0x1d2433, .0035); const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, r = i % 2 ? .0085 : .021; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } put(new THREE.ShapeGeometry(st), dress ? 0x1c6b43 : 0xe8ebe8, .0055); }
    // hand: wrist, palm, four fingers that curl, thumb
    const glove = dress ? WHITE : hash(seed, 8) < .4 ? 0x15171b : skin, D = new THREE.Vector3(...d).normalize(), side = new THREE.Vector3(1, 0, 0), cross = D.clone().cross(side.lengthSq() && Math.abs(D.x) > .8 ? new THREE.Vector3(0, 0, 1) : side).normalize(), X = cross.clone().cross(D).normalize(), p = (a, b, c) => [R[0] + D.x * a + X.x * b + cross.x * c, R[1] + D.y * a + X.y * b + cross.y * c, R[2] + D.z * a + X.z * b + cross.z * c], curl = -s * (D.y < -.9 ? 1 : .6);
    limb([[...p(-.02, 0, 0), .026], [...p(.02, 0, 0), .027], [...p(.045, .002, 0), .036, .5], [...p(.085, .002, 0), .039, .42], [...p(.1, .002, 0), .036, .4]], fore, glove, 12); if (dress) limb([[...p(-.03, 0, 0), .04 * f], [...p(-.005, 0, 0), .041 * f]], fore, glove, 12);
    for (let i = 0; i < 4; i++) { const b = .028 - i * .0185, l = [.066, .074, .069, .054][i], h = pose === 'talk' && s > 0 ? .25 : 1; limb([[...p(.088, b, 0), .0098], [...p(.088 + l * .5, b, curl * .008 * h), .0092], [...p(.088 + l * .86, b, curl * .024 * h), .0084], [...p(.088 + l, b, curl * .034 * h), .006]], fore, glove, 7); }
    limb([[...p(.02, .022, curl * .008), .0125], [...p(.055, .043, curl * .018), .0115], [...p(.088, .046, curl * .026), .0085]], fore, glove, 7);
  }

  head(THREE, B, { seed, woman, lite });
  // cap: crown with a seam and a button, band, badge, a bent peak
  const cy = EY + .056, n = lite ? 10 : 20, CAP = dress ? 0x18213a : 0x151a26; rings([[cy, .104, .0845, -.004], [cy + .03, .1055, .086, -.004], [cy + .058, .1, .083, -.006], [cy + .078, .083, .071, -.01], [cy + .089, .05, .044, -.012], [cy + .092, .012, .012, -.012]], HEAD, CAP, 26); if (dress) rings([[cy + .002, .1055, .086, -.004], [cy + .018, .1065, .087, -.004]], HEAD, SILVER, 26); ball(-.012, cy + .093, 0, .008, .004, .008, HEAD, CAP, 8);
  { const top = [], low = []; for (const [t, dy] of [[0, 0], [.5, -.012], [1, -.03]]) { const e = h => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n - .5) * 2.15, q = Math.cos(a / 2.15 * PI), k = .101 + t * (.064 * Math.max(0, q) ** .55); return [Math.cos(a) * k - .003, cy + .006 + dy * (.35 + .65 * q) - .018 * Math.sin(a) ** 2 * t + h, Math.sin(a) * (.084 + t * .012 * q)]; }); top.push(e(0)); low.push(e(-.0045)); } const open = (rows, flip) => { const g = new THREE.BufferGeometry(), p = [], ix = [], m = n + 1; rows.forEach(r => r.forEach(q => p.push(...q))); for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < n; i++) { const a = j * m + i; flip ? ix.push(a, a + 1, a + m, a + 1, a + m + 1, a + m) : ix.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; }; B.add(open(top, true), HEAD, dress ? 0x0f1422 : CAP); B.add(open(low), HEAD, 0x0b0e16); B.add(open([top[2], low[2]], true), HEAD, 0x0b0e16); }
  ball(.1, cy + .042, 0, .005, .015, .0125, HEAD, SILVER, 16); ball(.1045, cy + .042, 0, .003, .0075, .006, HEAD, 0x9a7a35, 10);
}
const GOLD = 0xd6b765;

// small movements, worked out on the graphics card. mood: seed, pose (1 talks, 2 walks), metres to walk, rise over that way
const MOVE = `attribute float part; attribute vec4 root,mood; uniform float uT; vec3 mN;
  void rx(inout vec3 p,float h,float a){ float c=cos(a),s=sin(a),y=p.y-h; p=vec3(p.x*c-y*s,h+p.x*s+y*c,p.z); mN=vec3(mN.x*c-mN.y*s,mN.x*s+mN.y*c,mN.z); }
  void ry(inout vec3 p,float a){ float c=cos(a),s=sin(a); p=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s); mN=vec3(mN.x*c+mN.z*s,mN.y,mN.z*c-mN.x*s); }
  float hold(float t,float k){ float i=floor(t),f=smoothstep(.0,.16,fract(t)); return mix(fract(sin((i-1.)*91.7+k)*437.5),fract(sin(i*91.7+k)*437.5),f)*2.-1.; }
  vec3 alive(vec3 p,vec3 n){ mN=n; float k=mood.x*17.3,t=uT,b=part,go=0.,turn=0.,lift=0.; bool talks=mood.y>.5&&mood.y<1.5,walks=mood.y>1.5;
    if(b>1.5&&b<2.5){ float look=hold(t*.17+k,k)*(talks?.22:.62); rx(p,1.53,(hold(t*.23+k*2.,k+3.)*.07-.02)+(talks?sin(t*2.7+k)*.035*step(.2,sin(t*.5+k)):0.)); ry(p,look); }
    if(b>6.5){ float s=sin(t*2.3+k)*.5+sin(t*3.7+k)*.3; rx(p,1.17,.16*s*smoothstep(-.3,.5,sin(t*.45+k))); }
    if(b>.5&&b<7.5&&p.y<1.52){ float c=smoothstep(1.04,1.3,p.y)*smoothstep(1.52,1.36,p.y); p.x*=1.+.012*c*sin(t*1.5+k); }
    if(walks){ float L=mood.z,way=L/1.15,T=2.*(way+1.6),u=mod(t+k,T),h=step(way+1.6,u); u-=h*(way+1.6); float q=min(u,way),s=q*1.15,on=smoothstep(0.,.5,u)*(1.-smoothstep(way-.5,way,u)); go=mix(s,L-s,h); turn=3.14159*(h+smoothstep(way+.1,way+1.5,u)); lift=go/max(L,.01)*mood.w;
      float ph=s*4.25+k,sd=mod(b,2.)>.5?0.:3.14159,w=.4*on; if(b>2.5&&b<4.5){ if(p.y<.5) rx(p,.5,-w*1.45*max(0.,cos(ph+sd))); rx(p,.92,w*sin(ph+sd)); } else if(b>4.5&&b<6.5){ if(p.y<1.18) rx(p,1.18,w*.5); rx(p,1.41,-w*.8*sin(ph+sd)); } if(b>.5) p.y+=(abs(cos(ph))-1.)*.03*on; }
    else { float e=p.y*.0065; p.x+=e*sin(t*.6+k); p.z+=e*sin(t*.37+k*1.7); }
    p.x+=0.; ry(p,turn); p.x+=go; ry(p,root.w); return p+root.xyz+vec3(0.,lift,0.); } `;

export const crew = (...a) => finish(slowCrew(...a));
export function* slowCrew(THREE, S, list, { lite, own } = {}) {   // own: they stand on paving of the model, which the shadows of the city do not reach; their own shadow then needs no gap in those
  const B = sculptor(THREE, lite), T = { value: 0 }, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  for (const [i, o] of list.entries()) { yield; const seed = o.seed ?? i * 7 + 3, k = { dress: 1, pose: 'side', ...o, seed, lite }; B.place([o.x, o.y, o.z, o.a || 0], [hash(seed, 4), k.pose === 'talk' ? 1 : k.pose === 'walk' ? 2 : 0, o.go || 0, o.rise || 0]); (k.figure || officer)(THREE, B, k); } yield;   // figure: another way to dress someone, such as the guards of palais-guards.js
  const g = B.done(), m = S.mat({ roughness: .82, side: THREE.DoubleSide }, 'vec3(1.,.85,.6)*.3'), was = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = s => { was(s); s.uniforms.uT = T; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + MOVE).replace('#include <beginnormal_vertex>', 'vec3 mP=alive(position,normal); vec3 objectNormal=mN;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=mP;'); }; m.customProgramCacheKey = () => key + 'crew'; S.add(g, m, 'officers');
  // their shadows on the ground, moving with them
  const q = flatShadow(); if (own) Object.assign(q, { stencilRef: 32, stencilFuncMask: 32, stencilWriteMask: 32, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp }); q.uniforms.uT = T; q.vertexShader = MOVE + `uniform vec2 slope; uniform vec3 eye; varying float d; void main(){ vec3 a=alive(position,normal); float f=root.y+(mood.y>1.5?mood.w*.5:0.); vec4 b=modelMatrix*vec4(a.x,f,a.z,1.); vec3 w=vec3(b.xy+slope*max(0.,a.y-f),b.z+.03); d=length(w-eye); w+=normalize(eye-w)*min(2.4,.03*d+.08); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`; S.add(g, q, 'officers-shade').renderOrder = .5;   // after the paving, which would cover them
  // and the soft dark spot where they touch the ground, also where no sun falls
  const k = sculptor(THREE, lite); list.forEach((o, i) => { k.place([o.x, o.y, o.z, o.a || 0], [hash(o.seed ?? i * 7 + 3, 4), o.pose === 'walk' ? 2 : 0, o.go || 0, o.rise || 0]); k.add(new THREE.PlaneGeometry(.95, .95).rotateX(-PI / 2), FEET, 0); });
  S.add(k.done(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: T, eye: q.uniforms.eye }, vertexShader: MOVE + 'uniform vec3 eye; varying vec2 v; void main(){ v=position.xz/.475; vec3 a=alive(position,normal),w=(modelMatrix*vec4(a,1.)).xyz+vec3(0.,0.,.02); w+=normalize(eye-w)*min(2.4,.03*length(eye-w)+.06); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }', fragmentShader: 'varying vec2 v; void main(){ float r=max(0.,1.-dot(v,v)); gl_FragColor=vec4(.03,.03,.05,.5*r*r); }' }), 'officers-contact').renderOrder = .6;
  return t => { if (!calm) T.value = t % 7200; };
}
