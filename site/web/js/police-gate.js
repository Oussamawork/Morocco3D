// The entrance at the street corner and the emblem fountain of the police headquarters, read from the Le360 film of the opening (May 2026).
// Sizes are measured against the people in the film. Cameras and equipment are left out on purpose.
import { canvas } from './hassan.js';

const PI = Math.PI, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const WHITE = 0xf7f7f6, BROWN = 0x8a3f2c, GOLD = 0xbfa67f, LEAF = 0xd6cbb6;
// half the outline of the shield, from the tip up the side to the flared corner and along the hollow top; in units of half its width
export const HALF = [[0, -1.38], [.2, -1.22], [.44, -.92], [.66, -.52], [.82, -.08], [.91, .34], [.94, .7], [1, 1], [.76, .87], [.5, .78], [.25, .73], [0, .72]];
export const SHIELD = [...HALF, ...HALF.slice(1, -1).reverse().map(([x, y]) => [-x, y])];

// the emblem as a solid body: u = half its width, D = its depth; it faces +z before it is turned by ry
export function shield(THREE, K, { x, y, z, ry = 0 }, u, D, back = false, fine = true) {
  const V = (k, e = 0) => SHIELD.map(([a, b]) => new THREE.Vector2(a * u * k, (b + .1) * u * k - .1 * u + e)), put = (bin, g, c) => K.put(bin, g, { x, y, z, ry, c }), ext = (s, d, b) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: !!b, bevelThickness: b, bevelSize: b, bevelSegments: 2 });
  const b = u * .035, rim = (k0, k1) => { const s = new THREE.Shape(V(k0)); s.holes = [new THREE.Path(V(k1))]; return s; };
  put('bronze', ext(new THREE.Shape(V(.97)), D - 4 * b, b).translate(0, 0, -D / 2 + 2 * b), GOLD);
  for (const f of back ? [0, PI] : [0]) {
    const face = (bin, g, c) => put(bin, g.rotateY(f), c), q = D / 2 - b;
    face('bronze', ext(rim(.97, .86), u * .06, b).translate(0, 0, q), GOLD); face('bronze', ext(rim(.85, .8), u * .025, b * .6).translate(0, 0, q), 0xd2bb92);
    const g = new THREE.ShapeGeometry(new THREE.Shape(V(.82))), p = g.attributes.position, t = g.attributes.uv; for (let i = 0; i < p.count; i++) t.setXY(i, p.getX(i) / u / 2 + .5, (p.getY(i) / u + 1.4) / 2.6); face('field', g.translate(0, 0, q + u * .012));
    // olive branches, star and its five crossing bars
    const S = q + u * .03; for (const s of [-1, 1]) {
      const at = a => [s * (.05 + .56 * Math.pow(a, .72)) * u, (-1.02 + 1.5 * a) * u]; for (let i = 0; i < 9; i++) { const A = at(i / 9), B = at((i + 1) / 9), L = Math.hypot(B[0] - A[0], B[1] - A[1]); face('bronze', new THREE.BoxGeometry(u * .045, L * 1.1, u * .05).rotateZ(-Math.atan2(B[0] - A[0], B[1] - A[1])).translate((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, S), LEAF); }
      for (let i = 0; i < 9; i++) { const a = (i + .55) / 9, [lx, ly] = at(a), n = at(Math.min(1, a + .05)), dir = Math.atan2(n[0] - lx, n[1] - ly), k = .78 + .3 * Math.sin(a * 2.6); for (const d of i === 8 ? [0] : [-1, 1]) { const r = dir + d * .5, h = u * .15 * k; face('bronze', new THREE.SphereGeometry(1, fine ? 8 : 6, fine ? 6 : 4).scale(u * .046 * k, h, u * .03).rotateZ(-r).translate(lx + Math.sin(r) * h * 1.05, ly + Math.cos(r) * h * 1.05, S), LEAF); } }
    }
    const P = Array.from({ length: 5 }, (_, i) => { const a = PI / 2 + i * PI * 4 / 5; return [Math.cos(a) * u * .37, u * .2 + Math.sin(a) * u * .37]; }); P.forEach((A, i) => { const B = P[(i + 1) % 5]; face('bronze', new THREE.BoxGeometry(u * .062, Math.hypot(B[0] - A[0], B[1] - A[1]) * .97, u * .055).rotateZ(-Math.atan2(B[0] - A[0], B[1] - A[1])).translate((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, S), LEAF); });
  }
  // crown: a curved band, red cushions between strings of beads that run from front to back, and the star
  const W = u * .48, cy = u * .7, d = D * .86, band = new THREE.Shape(); band.moveTo(-W * .86, 0); band.quadraticCurveTo(0, -u * .1, W * .86, 0); band.lineTo(W, u * .2); band.quadraticCurveTo(0, u * .1, -W, u * .2); band.closePath();
  put('bronze', ext(band, d, u * .03).translate(0, cy, -d / 2), GOLD); for (const [a, h] of [[-.58, .36], [0, .42], [.58, .36]]) put('bronze', new THREE.SphereGeometry(1, 14, 10).scale(W * .36, u * .17, d * .5).translate(a * W, cy + u * h * .86, 0), 0x94182c);
  const bead = (a, h, r) => { put('bronze', new THREE.CylinderGeometry(r, r, d * .94, 8).rotateX(PI / 2).translate(a, cy + h, 0), GOLD); for (const s of [-1, 1]) put('bronze', new THREE.SphereGeometry(r * 1.06, 8, 6).translate(a, cy + h, s * d * .48), 0xd2bb92); };
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) { const t = i / 4; bead(s * W * (1.04 - .5 * t * t), u * (.24 + .34 * Math.sin(t * 1.4)), u * .05); } for (let i = 0; i < 3; i++) bead(s * W * .29, u * (.24 + i * .1), u * .042); } bead(0, u * .56, u * .055);
  const star = new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + i * PI / 5, r = u * (i % 2 ? .085 : .19); return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); })); put('bronze', ext(star, d * .8, u * .015).translate(0, cy + u * .74, -d * .4), GOLD);
}

// the sign wall, the canopy with its opening, the window box under it, the gate leaves and the bollards. f = height of the ground there
export function corner(THREE, K, { at, panel, tiled, bx }) {
  const f = Math.max(0, at(153, 200)), b = (bin, x0, x1, v0, v1, y0, y1, c) => bx(bin, x0, x1, v0, v1, y0 < 0 ? y0 : y0 + f, y1 + f, c), H = 11, W = (v0, v1, y0, y1, x0 = 151.6, x1 = 153.4) => b('bricks', x0, x1, v0, v1, y0, y1, BROWN);
  W(187.6, 187.9, -1, H); W(187.9, 188.55, -1, 8.2); W(187.9, 188.55, 9.1, H); W(188.55, 190.4, -1, 8.2, 151.7, 153.25); W(188.55, 190.4, 9.1, 10.35, 151.7, 153.25); W(190.4, 192.2, -1, 8.2); W(190.4, 192.2, 9.1, H); W(192.2, 200.4, -1, H);
  for (const [y, h] of [[0, 8.2], [9.1, 1.25]]) tiled('mosaic', 153.29, 189.475, y + f, 1.85, h, -PI / 2);
  b('dark', 152.1, 155.3, 187.85, 191.1, 8, 9.65, 0x14161c); K.put('pole', K.lathe([[0, 0], [.13, 0], [.13, 3], [.075, 13.4], [0, 13.5]], 10), { x: 154.55, y: 7.1 + f, z: -189.475 });
  panel('street', 153.44, 194.3, .4 + f, 8, 7.6, -PI / 2); shield(THREE, K, { x: 153.55, y: 9 + f, z: -194.3, ry: PI / 2 }, 1.12, .36);
  // canopy: a white frame, open in the middle, with a row of slats across the opening
  const y0 = 6.7, y1 = 8.4; b('clad', 155.1, 157, 198.2, 217, y0, y1, WHITE); b('clad', 153.4, 155.1, 198.2, 200.4, y0, y1, WHITE); b('clad', 147, 155.1, 200.4, 203, y0, y1, WHITE); b('clad', 147, 149, 203, 217, y0, y1, WHITE); b('clad', 149, 155.1, 213, 217, y0, y1, WHITE); for (let i = 0; i < 7; i++) b('white', 149, 155.1, 204.2 + i * 1.3, 204.45 + i * 1.3, y0 + .5, y1 - .1, WHITE);
  b('clad', 146.6, 156.9, 215, 217, -1, y0, WHITE); shield(THREE, K, { x: 151.7, y: 4.4 + f, z: -217.1, ry: PI }, 1.5, .34);
  for (const x of [150, 156]) K.put('strip', K.box(.1, .05, 13), { x, y: y0 - .03 + f, z: -208.2 });
  // the window box
  b('grey', 151.4, 155.4, 199.2, 202.5, .5, 5.1, 0xa9acb1); b('dark', 151.8, 154.6, 199.5, 202.2, -1, .5, 0x3a3d42); const F = (x0, x1, v0, v1, a, c) => b('clad', x0, x1, v0, v1, a, c, WHITE);
  F(155.3, 156, 199.8, 203.1, 1.3, 1.52); F(155.3, 156, 199.8, 203.1, 4.3, 4.52); F(155.3, 156, 199.8, 200.05, 1.3, 4.5); F(152.3, 156, 202.45, 203.1, 1.3, 1.52); F(152.3, 156, 202.45, 203.1, 4.3, 4.52); F(152.3, 152.55, 202.45, 203.1, 1.3, 4.5);
  panel('pane', 155.5, 201.35, 1.5 + f, 2.5, 2.8, -PI / 2); panel('pane', 154.1, 202.6, 1.5 + f, 2.9, 2.8, 0);
  // two pairs of green gate leaves with a cream pillar between them
  for (const v of [204.15, 206.75, 210.35, 213.35]) panel('leaves', 149.6, v, .12 + f, v < 208 ? 2.55 : 2.95, 3.5, -PI / 2); b('white', 149.2, 150, 208.05, 208.85, -1, 3.7, 0xe9dfc8); b('dark', 149.55, 149.65, 202.9, 214.9, .02, .1, 0x1c2a22);
  for (const [x, v] of [...Array.from({ length: 8 }, (_, i) => [156.5, 187.4 + i * 1.75]), [156.6, 202.6], [157.2, 214.2], [157.9, 216.4], [157.9, 218.4]]) { const y = at(x, v); K.put('steel', K.lathe([[0, 0], [.13, 0], [.13, 1], [0, 1]], 12), { x, y, z: -v, c: 0xb9babb }); K.put('steel', K.lathe([[0, .9], [.137, .9], [.137, 1.02], [0, 1.04]], 12), { x, y, z: -v, c: 0xb5252e }); }
  return [154.55, 189.475, 20.3 + f];
}

// basin, tiled blocks, shield and the places of its jets
export function fountain(THREE, K, [x, v], { bx }) {
  const R = 8.6, wall = (x0, x1, v0, v1, y0, y1, c = 0xffffff) => bx('blacktile', x + x0, x + x1, v + v0, v + v1, y0, y1, c), jets = [];
  for (const s of [-1, 1]) { wall(-R, R, s * (R - .7), s * R, -.3, 1.05); wall(s * (R - .7), s * R, -R + .7, R - .7, -.3, 1.05); bx('rimtile', x - R - .06, x + R + .06, v + s * (R - .78), v + s * (R + .06), 1.05, 1.16); bx('rimtile', x + s * (R - .78), x + s * (R + .06), v - R + .78, v + R - .78, 1.05, 1.16); }
  bx('blue', x - R + .7, x + R - .7, v - R + .7, v + R - .7, .5, .86, 0x3f6f9c); wall(-3, 3, -3, 3, .4, 2.5); wall(-1.15, 1.15, -1.1, 1.1, 2.5, 5);
  shield(THREE, K, { x, y: 8.2, z: -v, ry: PI / 2 }, 3.1, 2.1, true);
  for (let i = 0; i < 32; i++) { const q = i % 8 / 8 * 2 - .875, s = [[q, -1], [1, q], [-q, 1], [-1, -q]][i >> 3]; jets.push([x + s[0] * 6.4, .86, -v + s[1] * 6.4, .62, .36 + hash(i, 3) * .28, hash(i) * 6.3]); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; jets.push([x + Math.cos(a) * 4.7, .86, -v + Math.sin(a) * 4.7, .6, .5 + hash(i, 8) * .25, -a]); }
  return jets;
}

// a foaming jet that rises, tips over and falls back: drops painted on three upright sheets; about 3 m high before scaling
export function jet(THREE) {
  const P = [], N = [], U = [], w = .9; for (let i = 0; i < 3; i++) { const a = i * PI / 3, c = Math.cos(a) * w, s = Math.sin(a) * w, k = i ? .55 : 1; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const q = (u * 2 - 1) * k + (i ? 0 : .35); P.push(q * c, v * 3.2, q * s); N.push(0, 1, 0); U.push((u + (i ? 1 : 0)) / 2, v); } }
  const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); return g;
}
// left half: the arc from the side; right half: the same seen along its fall
const foam = (g, w, h) => {
  g.clearRect(0, 0, w, h); const q = w / 2, C = [[.3, 0], [.31, .3], [.33, .6], [.38, .82], [.48, .92], [.6, .82], [.69, .55], [.75, .25], [.78, 0]], at = t => { const k = Math.min(7.999, t * 8), i = k | 0, f = k - i; return [C[i][0] + (C[i + 1][0] - C[i][0]) * f, C[i][1] + (C[i + 1][1] - C[i][1]) * f]; }, n = (i, k) => (hash(i, k) + hash(i, k + 1) + hash(i, k + 2)) / 1.5 - 1;
  for (const side of [0, 1]) for (let i = 0; i < 2600; i++) { const t = hash(i, 20 + side), [x, y] = at(t), r = .018 + .075 * Math.exp(-(((t - .45) / .2) ** 2)) + .05 * t, X = side ? q * 1.5 + n(i, 3) * r * q * 1.5 : (x + n(i, 3) * r) * q, Y = h - (y + n(i, 7) * (.01 + t * .03)) * h * .97 - 2, k = 222 + hash(i, 5) * 33 | 0; g.fillStyle = `rgba(${k},${k + 2 > 255 ? 255 : k + 2},255,${.35 + hash(i, 6) * .5})`; g.beginPath(); g.ellipse(X, Y, .8 + hash(i, 8) * 2, 1.2 + hash(i, 9) * 4, 0, 0, 7); g.fill(); }
};

export function skins(THREE) {
  const pic = (w, h, f, size) => canvas(THREE, w, h, f, size), noise = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { const k = hash(i, 3) > .5 ? 255 : 0; g.fillStyle = `rgba(${k},${k},${k},${a})`; g.fillRect(hash(i) * w, hash(i, 2) * h, 2, 2); } };
  const tiles = (tone, joint) => pic(256, 256, (g, w) => { g.fillStyle = joint; g.fillRect(0, 0, w, w); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const k = tone + hash(i, j) * 26 | 0; g.fillStyle = `rgb(${k},${k},${k + 4})`; g.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); } }, [1.6, 1.6]);
  return {
    bricks: pic(256, 256, (g, w) => { g.fillStyle = '#d9d2cf'; g.fillRect(0, 0, w, w); for (let j = 0; j < 16; j++) for (let i = 0; i < 9; i++) { const k = 212 + hash(i % 8, j) * 43 | 0; g.fillStyle = `rgb(${k},${k},${k})`; g.fillRect(i * 32 - (j % 2) * 16 + 1, j * 16 + 1, 30, 14); } noise(g, w, w, 2200, .07); }, [1.9, 1.25]),
    clad: pic(256, 256, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); g.fillStyle = 'rgba(88,92,98,.55)'; g.fillRect(0, 0, 2, w); g.fillRect(0, 0, w, 2); }, [2.05, 2.2]),
    // navy stars of six bars, white straps round them, light blue and a little yellow between
    mosaic: pic(256, 444, (g, w, h) => { g.fillStyle = '#9db3d3'; g.fillRect(0, 0, w, h); const r = w / 2; for (const [x, y] of [[w / 2, 0], [w / 2, h], [0, h / 2], [w, h / 2], [w / 2, h / 2 * 0], [0, -h / 2], [w, h * 1.5]].concat([[w / 2, h]])) { g.save(); g.translate(x, y); g.strokeStyle = '#f4f2ea'; g.lineWidth = 21; for (const R of [r * .62, r * 1.02]) { g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * PI / 3 + (R > r ? 0 : PI / 6); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); } g.closePath(); g.stroke(); } g.lineWidth = 17; for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * PI / 3 + PI / 6); g.fillStyle = '#2b2f6b'; g.fillRect(5, -7, r * .5, 14); g.beginPath(); g.moveTo(r * .74, -15); g.lineTo(r * .9, 0); g.lineTo(r * .74, 15); g.closePath(); g.fill(); g.fillStyle = '#d3b763'; g.fillRect(r * .98, -5, 10, 10); g.restore(); } g.fillStyle = '#f4f2ea'; g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#2b2f6b'; }, [1.15, 2]),
    pane: pic(256, 256, (g, w) => { const q = g.createLinearGradient(0, 0, w, w); q.addColorStop(0, '#9dbfe2'); q.addColorStop(.5, '#5f87ad'); q.addColorStop(1, '#2d4660'); g.fillStyle = q; g.fillRect(0, 0, w, w); g.fillStyle = '#15191f'; for (const x of [0, .33, .66, .975]) g.fillRect(x * w, 0, 6, w); for (const y of [0, .42, .975]) g.fillRect(0, y * w, w, 6); }),
    leaves: pic(256, 300, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#16382b'; for (let i = 0; i < 16; i++) { g.fillRect(i * 16 + 4, 12, 7, h - 20); g.beginPath(); g.moveTo(i * 16 + 2, 16); g.lineTo(i * 16 + 7.5, 0); g.lineTo(i * 16 + 13, 16); g.fill(); } for (const y of [26, h - 26]) g.fillRect(0, y, w, 9); g.fillRect(0, 12, 8, h); g.fillRect(w - 8, 12, 8, h); for (const [x, y] of [[190, 82], [66, 160], [190, 226]]) { for (let i = 0; i < 8; i++) { g.save(); g.translate(x, y); g.rotate(i * PI / 4); g.beginPath(); g.ellipse(19, 0, 13, 7, 0, 0, 7); g.fill(); g.restore(); } g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); } }),
    field: pic(256, 333, (g, w, h) => { const X = x => (x / 2 + .5) * w, Y = y => h - (y + 1.4) / 2.6 * h; g.fillStyle = '#9c1d33'; g.fillRect(0, 0, w, h); g.fillStyle = '#17684a'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(s * .05), Y(-1.02)); for (let i = 1; i <= 10; i++) { const a = i / 10; g.lineTo(X(s * (.05 + .56 * a ** .72)), Y(-1.02 + 1.5 * a)); } g.lineTo(X(s * .74), Y(.9)); g.lineTo(X(s), Y(.9)); g.lineTo(X(s), Y(-1.4)); g.lineTo(X(0), Y(-1.4)); g.closePath(); g.fill(); } g.beginPath(); for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, r = i % 2 ? .15 : .36; g[i ? 'lineTo' : 'moveTo'](X(Math.cos(a) * r), Y(.2 + Math.sin(a) * r)); } g.fill(); g.fillStyle = '#d6cbb6'; g.textAlign = 'center'; g.font = `700 ${w * .2}px "Geeza Pro","Noto Sans Arabic",Tahoma,sans-serif`; g.fillText('ش', X(0), Y(-.44)); }),
    foam: pic(256, 256, foam), black: tiles(24, '#57595c'), rim: tiles(140, '#d2cfc8'),
  };
}
