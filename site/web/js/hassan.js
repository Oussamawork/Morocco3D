// Hassan Tower with its esplanade, and the Mausoleum of Mohammed V. Procedural models, metres, y up, x = east side, z = towards the qibla (south).
// Known sizes: minaret 16 m square and 44 m high, mosque 183 x 139 m. The other sizes and the position of small parts are read from photographs.
import { toLocal } from './geo.js';
const TAU = Math.PI * 2, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };

// a shape without its slivers: pieces that are thinner than t metres in two directions, such as studs and bars. From afar they are smaller than a pixel
export function withoutSlivers(THREE, geo, t) {
  const p = geo.attributes.position, n = p.count, up = Array.from({ length: n }, (_, i) => i), at = new Map(), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, box = new Map();
  for (let i = 0; i < n; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 1e4)).join(); if (at.has(k)) up[root(i)] = root(at.get(k)); else at.set(k, i); if (i % 3) up[root(i)] = root(i - 1); }
  for (let i = 0; i < n; i++) { const r = root(i); let b = box.get(r); if (!b) box.set(r, b = new THREE.Box3()); b.expandByPoint(new THREE.Vector3().fromBufferAttribute(p, i)); }
  const thick = new Map([...box].map(([r, b]) => [r, b.getSize(new THREE.Vector3()).toArray().sort((a, b) => a - b)[1] >= t])), g = new THREE.BufferGeometry();
  for (const k in geo.attributes) { const a = geo.attributes[k], s = a.itemSize, o = []; for (let i = 0; i < n; i++) if (thick.get(root(i))) for (let j = 0; j < s; j++) o.push(a.array[i * s + j]); g.setAttribute(k, new THREE.Float32BufferAttribute(o, s)); }
  return g;
}
// the number lists of the kits made since the last call: once a model stands, its shapes hold the same numbers in a tighter form, so the lists go
export const KITS = [];
export const clearKits = () => { for (const b of KITS) for (const k in b) b[k] = { p: [], n: [], u: [], c: [], gone: true }; KITS.length = 0; };
export function kit(THREE) {
  const V = (x, y) => new THREE.Vector2(x, y), bins = {}, M = new THREE.Matrix4(), C = new THREE.Color(); KITS.push(bins);
  // collect pieces per material and merge them, so each monument needs only a few draw calls
  const put = (bin, g0, { x = 0, y = 0, z = 0, ry = 0, c = 0xffffff } = {}) => {
    const g = g0.index ? g0.toNonIndexed() : g0; g.applyMatrix4(M.makeRotationY(ry).setPosition(x, y, z)); const b = bins[bin] ??= { p: [], n: [], u: [], c: [] }, a = g.attributes; b.gone = false; C.set(c);
    for (let i = 0; i < a.position.count; i++) { b.p.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); b.n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); b.u.push(a.uv.getX(i), a.uv.getY(i)); b.c.push(C.r, C.g, C.b); }
  };
  const done = bin => { const b = bins[bin]; if (b.gone) console.warn('kit used after the build', bin); const g = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', b.p, 3], ['normal', b.n, 3], ['uv', b.u, 2], ['color', b.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); return g; };
  // box whose texture coordinates are metres; origin at the middle of its foot
  const box = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i) + h / 2, Z = p.getZ(i); p.setY(i, Y); if (Math.abs(n.getY(i)) > .5) u.setXY(i, X, Z); else u.setXY(i, Math.abs(n.getX(i)) > .5 ? Z : X, Y); } return g; };
  const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map(p => V(...p)), seg);
  const plate = (outline, holes, depth, seg = 4) => { const s = new THREE.Shape(outline.map(p => V(...p))); s.holes = holes.map(h => new THREE.Path(h.map(p => V(...p)))); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: seg }); g.translate(0, 0, -depth); return g; };   // front at z = 0, goes inwards
  return { put, done, box, lathe, plate, bins };
}
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// height of a pointed arch above its springing line, at distance x from the axis; k = pointedness
const curve = (w, k) => { const R = w * k, c = R - w / 2; return x => Math.sqrt(Math.max(0, R * R - (Math.abs(x) + c) ** 2)); };
// outline of an opening: straight sides, then an arch cut into `n` lobes per side (0 = plain)
function arch(cx, w, y0, spring, k = .62, n = 0, lobe = 1, turn = .12) {
  const R = w * k, c = R - w / 2, end = Math.acos(c / R), half = [], N = n || 9, a0 = n ? 0 : -turn * 1.6, P = a => [-(R * Math.cos(a) - c), R * Math.sin(a)];
  for (let i = 0; i < N; i++) {
    const a = P(a0 + (end - a0) * i / N), b = P(a0 + (end - a0) * (i + 1) / N); half.push(a); if (!n) continue;
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1];
    for (const t of [.6, 1.57, 2.54]) { const u = -Math.cos(t) / 2 * 1.04, v = Math.sin(t) * .5 * lobe; half.push([mx + dx * u - dy * v, my + dy * u + dx * v]); }
  }
  const top = P(end), L = half.map(p => [cx + Math.min(p[0], -.01), spring + p[1]]), S = half.map(p => [cx - Math.min(p[0], -.01), spring + p[1]]).reverse();
  return [[cx - w / 2, y0], ...L, [cx, spring + top[1]], ...S, [cx + w / 2, y0]].reverse();
}
// a panel whose lower edge follows a row of arches
const over = (x0, y0, x1, y1, arches) => [[x0, y0], ...arches.flatMap(a => [...a].reverse()), [x1, y0], [x1, y1], [x0, y1]];
const LOZ = [[0, .5], [.17, .3], [.2, .2], [.43, .14], [.5, 0], [.36, -.1], [.33, -.22], [.14, -.32], [0, -.5]];
// sebka: the interlaced net of the Almohads, as holes in a plate
function sebka(x0, x1, y0, y1, px, py, clear = () => -1e9) {
  const out = [], n = Math.round((x1 - x0) / px); px = (x1 - x0) / n; const w = px * .74, h = py * 1.62;
  for (let j = 0; y1 - .1 - h / 2 - j * py > y0; j++) for (let i = 0; i <= n; i++) {
    const cx = x0 + (i + (j % 2 ? 0 : .5)) * px, cy = y1 - .1 - h / 2 - j * py; if (cx - w / 2 < x0 || cx + w / 2 > x1 || cy - h / 2 < y0 + .05) continue;
    if ([-.5, 0, .5].some(t => cy - h * (t ? .1 : .5) < clear(cx + t * w) + .16)) continue;
    out.push([...LOZ.map(p => [cx + p[0] * w, cy + p[1] * h]), ...LOZ.slice(1, -1).reverse().map(p => [cx - p[0] * w, cy + p[1] * h])]);
  } return out;
}

export function canvas(THREE, w, h, draw, size) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (size) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / size[0], 1 / size[1]); } return t; }
const rgb = (c, k) => `rgb(${c.map(v => Math.round(Math.min(255, v * k))).join()})`;
// courses of cut stone, each block slightly different; `gap` draws the joints
const ashlar = (THREE, base, rows, cols, size, joint, vary) => canvas(THREE, 1024, 1024, (g, W, H) => {
  const h = H / rows; for (let j = 0; j < rows; j++) { const s = hash(j, 5), n = cols + (hash(j, 9) > .5 ? 1 : 0); for (let i = 0; i < n; i++) { const w = W / n, x = (i + s) * w % W, k = 1 + (hash(i, j) - .5) * vary, t = hash(j, i + 40); g.fillStyle = rgb([base[0], base[1] * (1 + (t - .5) * vary * .45), base[2] * (1 + (t - .5) * vary * .9)], k); for (const o of [0, -W]) { g.fillRect(x + o, j * h, w, h); } g.fillStyle = joint; for (const o of [0, -W]) g.fillRect(x + o, j * h, 2, h); } g.fillStyle = joint; g.fillRect(0, j * h, W, 2); }
  for (let i = 0; i < 5200; i++) { g.fillStyle = i % 2 ? 'rgba(50,20,5,.09)' : 'rgba(255,235,205,.07)'; g.fillRect(hash(i, 1) * W, hash(i, 2) * H, 2 + hash(i, 3) * 7, 1 + hash(i, 4) * 3); }
}, size);

const HEAD = 'uniform vec3 eye,skyc,gnd,sunc,sunL;';
// the map camera has no position of its own, so shading needs the real eye; warm floodlights rise from the ground at night
function surface(THREE, site, night, o = {}, flood) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, ...o });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, site || {}, { uNight: night });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc,vUp;' + (site ? 'uniform vec3 eye;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc=position;vUp=normal;\n#ifdef USE_INSTANCING\nvLoc=(instanceMatrix*vec4(position,1.)).xyz;\n#endif');
    if (site) s.vertexShader = s.vertexShader.replace('vViewPosition = - mvPosition.xyz;', 'vViewPosition = eye - mvPosition.xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc,vUp; uniform float uNight;' + (site ? HEAD : ''));
    if (flood) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n { float y=max(vLoc.y,0.); totalEmissiveRadiance+=uNight*diffuseColor.rgb*(${flood}); }`);
  };
  m.userData.own = /uv/i.test(flood || '') ? null : m.onBeforeCompile;   // as long as nobody changes it, this surface needs no picture coordinates without a picture (prepare.js, slim)
  m.customProgramCacheKey = () => 'hassan' + (flood || '') + !!site; return m;
}
export function stage(THREE, site) {
  const g = new THREE.Group(), night = { value: 0 }, lamps = [];
  const add = (geo, mat, name, cast) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.userData.cast = !!cast; g.add(m); return m; };
  const many = (geo, mat, name, list, cast) => { const m = new THREE.InstancedMesh(geo, mat, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(); list.forEach(([x, y, z, sx, sy, r, col], i) => { m.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, r || 0), new THREE.Vector3(sx, sy, sx))); if (col) m.setColorAt(i, c.setRGB(...col)); }); m.name = name; m.userData.cast = !!cast; g.add(m); return m; };
  // a simpler shape for small things that are many, drawn while the eye is farther than r metres from the middle of the model
  const plain = []; const afar = (m, geo, r) => { if (m) { plain.push({ m, near: m.geometry, far: geo, r }); m.userData.shapes = [m.geometry, geo]; } return m; }, middle = new THREE.Vector3();
  const simpler = eye => { const d = eye ? middle.setFromMatrixPosition(g.matrixWorld).distanceTo(eye) : 0; for (const q of plain) q.m.geometry = d > q.r * (q.m.geometry === q.far ? .95 : 1) ? q.far : q.near; };
  const lamp = (geo, c, k = 1) => { const m = new THREE.MeshBasicMaterial({ color: c }); m.userData = { c: new THREE.Color(c), k }; lamps.push(m); return add(geo, m, 'lamp'); };
  const update = ({ night: n = 0 }) => { night.value = n; for (const m of lamps) m.color.copy(m.userData.c).multiplyScalar(.62 + m.userData.k * n); };
  return { g, night, add, many, lamp, update, afar, simpler, plain, mat: (o, f) => surface(THREE, site, night, o, f) };
}

const H = 44, W = 16.2;
// openings and reliefs of the four faces, shared by the carved version and the painted far version
function towerFace(side) {
  const kind = side % 2, v = side >> 1;   // every side has its own arch and net
  const u0 = 28.2, u1 = 43.5, l0 = 14.7, l1 = 24.9, wide = 5.2, a = [-3.47, 0, 3.47].map(x => [x, v ? 2.7 : 2.95]), top = curve(a[0][1], .72), clear = x => { for (const [c, w] of a) if (Math.abs(x - c) < w / 2 + .22) return 32 + top(Math.min(Math.abs(x - c), w / 2 - .02)) + .42; return 32; };
  const upper = { rect: rect(-wide, u0, wide, u1), arches: a.map(([c, w]) => arch(c, w, u0 + .03, 32, .72, v ? 4 : 5, v ? .72 : 1.05)), net: sebka(-wide + .05, wide - .05, 32, u1, [1.3, 1.16, 1.04, 1.48][side], [1.02, .92, .86, 1.14][side], clear) };
  const lower = { rect: rect(-5.1, l0, 5.1, l1) };
  if (!kind) { // north and south: horseshoe arch inside a lobed halo
    lower.outer = arch(0, v ? 7.2 : 8.1, l0 + .03, v ? 19.6 : 18.9, v ? .6 : .56, v ? 6 : 8, 1); lower.inner = arch(0, 4.9, l0 + .03, 18.6, .6, 0, 1, .2);
    lower.small = [-1.02, 0, 1.02].map(c => arch(c, .74, l0 + .05, 17.6, .7, 3, .9)); lower.net = sebka(-1.62, 1.62, 18.4, 21.1, .82, .62); lower.panel = rect(-1.7, l0 + .02, 1.7, 21.3);
  } else { // east and west: one tall lambrequin arch
    lower.outer = v ? arch(0, 7.4, l0 + .03, 18.6, .78, 9, 1) : arch(0, 6, l0 + .03, 19, 1.02, 11, .95); lower.inner = null; lower.small = [-.98, .98].map(c => arch(c, 1.5, l0 + .05, 17.4, .8, 4, .95)); lower.net = sebka(-1.85, 1.85, 19.2, 22, .93, .68); lower.panel = rect(-1.95, l0 + .02, 1.95, 22.2);
  }
  const slits = kind ? [[-3.4, 9.2, .3, 1.3], [2.9, 11.6, .3, 1.5]] : [[0, 13, .28, 1.2]];
  return { upper, lower, slits, window: arch(0, 1.05, u0 + .05, 30, .56), door: kind ? null : arch(0, 1.7, .05, 1.75, .56, 0, 1, .15) };
}
function* towerNear(THREE, K) {
  const stone = 0xffffff, deep = 0xa98d7c, faces = [0, 1, 2, 3].map(towerFace);
  for (let f = 0; f < 4; f++) { yield;
    const F = faces[f], ry = f * Math.PI / 2, at = d => ({ x: Math.sin(ry) * (W / 2 - d), z: Math.cos(ry) * (W / 2 - d), ry }), put = (g, d, c = stone, bin = 'stone') => K.put(bin, g, { ...at(d), c });
    const slit = F.slits.map(([x, y, w, h]) => rect(x - w / 2, y, x + w / 2, y + h));
    put(K.plate(rect(-W / 2, 0, W / 2, H - .3), [F.upper.rect, F.lower.rect, ...slit, ...(F.door ? [F.door] : [])], .42), 0);
    yield;   // upper field: net above three lobed arches standing on marble shafts
    put(K.plate(F.upper.rect, [...F.upper.arches, ...F.upper.net], .5), .16); put(K.plate(F.upper.rect, [F.window], .3), .68, deep); put(K.plate(rect(-1, 28, 1, 31.6), [], .1), 1.1, 0x2a1c14);
    for (const x of [-5.02, -1.73, 1.73, 5.02]) K.put('marble', K.lathe([[.0, 0], [.26, 0], [.26, .18], [.17, .26], [.155, 2.75], [.17, 2.8], [.3, 3.25], [.3, 3.45], [0, 3.45]], 10).translate(x, 28.25, 0), { ...at(.18), c: 0xf0ebe2 });
    yield;   // lower field
    put(K.plate(F.lower.rect, [F.lower.outer], .3), .3, 0xf2e6de); if (F.lower.inner) put(K.plate(F.lower.rect, [F.lower.inner], .34), .56, 0xcdb8aa);
    const d2 = F.lower.inner ? .84 : .56; put(K.plate(F.lower.panel, [...F.lower.small, ...F.lower.net], .26), d2 - .12, 0xe6d5ca); put(K.plate(F.lower.rect, [rect(-.16, 18.9, .16, 20)], .1), d2 + .14, deep); put(K.plate(rect(-1, 13, 1, 24.9), [], .1), d2 + .5, 0x2a1c14);
    for (const x of F.lower.inner ? [-.51, .51] : [0, -1.85, 1.85]) put(K.lathe([[0, 0], [.13, 0], [.1, .1], [.1, 2.3], [.2, 2.7], [0, 2.7]], 8).translate(x, 14.75, 0), d2 - .1);
    if (F.lower.inner) { // voussoir ring
      put(K.plate(arch(0, 6.2, 14.75, 18.7, .58, 0, 1, .15), [arch(0, 4.95, 14.8, 18.6, .6, 0, 1, .2)], .1), .5, 0xf6e6d8);
    }
    for (const y of [14.45, 27.95]) { put(K.box(10.6, .26, .5).translate(0, y, 0), .12, 0xf3ece0, 'marble'); }
    for (const s of slit) put(K.plate(s, [], .05), .5, 0x1d120c); if (F.door) { put(K.plate(F.door, [], .05), .5, 0x4a2c1a); }
    // worn rim, some blocks missing
    for (let i = 0; i < 22; i++) { const h = .18 + hash(i, f + 3) * .5; K.put('stone', K.box(W / 22, h, .8).translate(-W / 2 + (i + .5) * W / 22, H - .3, -.4), { ...at(0) }); }
  }
  K.put('stone', K.box(W - .2, .2, W - .2), { y: H - 1.1, c: 0xd8c6b4 }); K.put('stone', K.box(5, 1.6, 5), { y: H - 1, c: 0xe8d8c8 }); K.put('iron', K.box(.08, 4.2, .08), { y: H, c: 0x333333 });
}
function towerFar(THREE, K, S) {
  for (let f = 0; f < 2; f++) {
    const F = towerFace(f), tex = canvas(THREE, 512, 1024, (g, w, h) => {
      const X = x => (x + W / 2) / W * w, Y = y => h - y / H * h, fill = (p, c) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.fill(); };
      for (let j = 0; j < 110; j++) for (let i = 0; i < 18; i++) { g.fillStyle = rgb([200, 163, 119], .92 + hash(i, j) * .16); g.fillRect(i * w / 18, j * h / 110, w / 18 + 1, h / 110 + 1); }
      const d = '#7a5a3a', m = '#ab8457'; fill(F.upper.rect, '#bd9465'); F.upper.arches.forEach(p => fill(p, m)); F.upper.net.forEach(p => fill(p, d)); fill(F.window, '#2a1a12'); fill(F.lower.rect, '#b98f61'); fill(F.lower.outer, m); if (F.lower.inner) fill(F.lower.inner, '#97714a'); F.lower.small.forEach(p => fill(p, d)); F.lower.net.forEach(p => fill(p, d)); if (F.door) fill(F.door, '#3a2417');
      g.fillStyle = '#e9e0d2'; for (const y of [14.6, 28.1]) g.fillRect(X(-5.3), Y(y), X(5.3) - X(-5.3), 4);
    });
    const k = 'far' + f; for (const r of [0, 2]) { const ry = (f + r) * Math.PI / 2, q = new THREE.PlaneGeometry(W, H).translate(0, H / 2, 0); K.put(k, q, { x: Math.sin(ry) * W / 2, z: Math.cos(ry) * W / 2, ry }); }
    S.add(K.done(k), S.mat({ map: tex }, GLOW.tower), k, 1);
  }
  K.put('stone', K.box(W, .2, W), { y: H - .3 });
}
const GLOW = { tower: 'vec3(1.,.66,.36)*(.95*exp(-y/26.)+.34)', field: 'vec3(1.,.8,.55)*.42', white: 'vec3(1.,.84,.60)*(.46*exp(-y/20.)+.15)*(vUp.y>.6?.42:.80+.28*abs(vUp.x))', wall: 'vec3(1.,.68,.38)*.45', floor: 'vec3(1.,.78,.52)*.2' };

export function columnField() {
  const out = [[], [], []], add = (x, z, s) => { for (const f of [-21, 21]) if (Math.hypot(x - f, z - 160) < 6.5) return; const r = hash(x, z), r2 = hash(z, x + 3); if (r > .965) return; const k = r < .4 ? 0 : r < .74 ? 1 : 2, h = [1.4 + r2 * 1.1, 2.7 + r2 * 1.2, 4.4 + r2 * 1.9][k], v = .86 + r2 * .2, p = hash(x + 9, z); out[k].push([x, 0, z, (s || 1) * (.94 + r2 * .12), h, r * TAU, [v, v * (.94 - p * .07), v * (.88 - p * .1)]]); };
  for (let i = 0; i < 11; i++) for (const s of [-1, 1]) { const x = s * (4.6 + i * 6.05); for (let j = 0; j < 16; j++) add(x, 72 + j * 6.35); if (i > 4) for (let j = 0; j < 8; j++) add(x, 21 + j * 6.35); }
  for (const s of [-1, 1]) for (let j = 0; j < 13; j++) add(s * 4.6, 16 + j * 4.3);   // the nave in front of the tower
  return out;
}
// The esplanade for walkers (walk.js): a level floor of 142 x 246 m. On and off only by the steps, west and north of the tower; elsewhere it ends in a wall.
const [HX, HY] = toLocal(-6.82279, 34.02414), HC = Math.cos(.45), HS = Math.sin(.45), EDGE = [-71, 71, -14, 232];
export const FLOOR = { z: 32.6, tower: [HX, HY], name: ['Esplanade de la Tour Hassan', 'ساحة صومعة حسان'],
  to: (x, y) => { const u = x - HX, v = y - HY; return [u * HC + v * HS, u * HS - v * HC]; }, from: (a, b) => [HX + a * HC + b * HS, HY + a * HS - b * HC],
  on(x, y) { const [a, b] = this.to(x, y); return a > EDGE[0] && a < EDGE[1] && b > EDGE[2] && b < EDGE[3]; },
  gate(x, y) { const [a, b] = this.to(x, y); return a < -69 && b > 72.5 && b < 83.5 || b < -12 && Math.abs(a) < 5.6; },
  keep(x, y) { const [a, b] = this.to(x, y); return this.from(Math.min(EDGE[1] - .4, Math.max(EDGE[0] + .4, a)), Math.min(EDGE[3] - .4, Math.max(EDGE[2] + .4, b))); },
  // room to arrive: not in the tower, the fountains, the Mausoleum, the pavilion or the mosque
  room(x, y) { const [a, b] = this.to(x, y); return b > -9 && Math.abs(a) < 67 && b < 228 && !(Math.hypot(a, b) < 15) && ![-21, 21].some(f => Math.hypot(a - f, b - 160) < 8) && !(b > 176); },
  columns: () => columnField().flat().map(c => FLOOR.from(c[0], c[2])) };
export function* buildHassan(THREE, { near = true, site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), brick = ashlar(THREE, [208, 172, 128], 20, 8, [8, 8], 'rgba(104,74,46,.42)', .16), pale = ashlar(THREE, [226, 212, 194], 10, 5, [8, 8], 'rgba(120,100,80,.3)', .12);
  yield; if (near) yield* towerNear(THREE, K); else towerFar(THREE, K, S);
  yield; S.add(K.done('stone'), S.mat({ map: brick }, GLOW.tower), 'tower', near);
  if (K.bins.marble) S.add(K.done('marble'), S.mat({ roughness: .6 }, GLOW.tower), 'shafts'); delete K.bins.marble; if (K.bins.iron) S.add(K.done('iron'), S.mat(), 'rod');
  // columns: drums of different heights, some with a capital
  // the columns stand up to 180 m from the tower: beyond 480 m they are drawn with half as many sides and simpler joints
  const drum = (n, cap, seg) => { const p = [[0, 0], [.84, 0], [.84, .03]]; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n * (cap ? .9 : 1), r = .74 + .025 * hash(i, n); if (seg > 7) { p.push([r - .05, a * (cap ? .9 : 1)], [r, a * (cap ? .9 : 1) + .012], [r, b - .012]); if (seg > 9 || i === n - 1) p.push([r - .05, b]); } else p.push([r, b]); } if (cap) p.push([.76, .905], [.98, .965], [.98, 1]); p.push([0, 1]); return K.lathe(p.map(([x, y]) => [x, y]), seg); };
  const rock = canvas(THREE, 256, 256, (g, w, h) => { g.fillStyle = '#e8dccd'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = ['rgba(120,90,70,.16)', 'rgba(255,250,240,.3)', 'rgba(170,110,90,.14)'][i % 3]; g.fillRect(hash(i, 1) * w, hash(i, 2) * h, 1 + hash(i, 3) * 6, 1 + hash(i, 4) * 3); } }, [1, 1]), cm = S.mat({ map: rock, vertexColors: false }, GLOW.field);
  yield; columnField().forEach((l, i) => { const m = S.many(drum([2, 3, 6][i], i === 2, near ? 18 : 7), cm, 'columns' + i, l, 1); if (near) S.afar(m, drum([2, 3, 6][i], i === 2, 9), 480); });
  // paved esplanade with a pale nave, on its retaining walls
  const pave = canvas(THREE, 512, 512, (g, w) => { const n = 8, s = w / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = .94 + hash(i, j) * .1; g.fillStyle = rgb([205, 193, 174], k); g.fillRect(i * s, j * s, s, s); g.strokeStyle = 'rgba(90,78,64,.4)'; g.strokeRect(i * s, j * s, s, s); } g.fillStyle = 'rgba(120,122,120,.45)'; g.fillRect(0, 0, w, 12); g.fillRect(0, 0, 12, w); }, [6.35, 6.35]);
  K.put('floor', K.box(142, 11, 190), { y: -11, z: 81 }); K.put('floor', K.box(142, 11, 56), { y: -11, z: 204 }); for (let k = 0; k < 4; k++) K.put('floor', K.box(12, 2, .42 * (k + 1)), { y: -2.29 - .29 * k, z: -14 - .21 * (k + 1) }); K.put('floor', K.box(.6, 1, 12), { x: -71.3, y: -1.25, z: 78 });   // steps at the openings
  yield* southSide(THREE, K, near); yield; S.add(K.done('floor'), S.mat({ map: pave }, GLOW.floor), 'esplanade').renderOrder = -2;
  yield; const nave = S.mat({ map: pale, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }, GLOW.floor); K.put('nave', K.box(7, .04, 162), { z: 95 }); K.put('nave', K.box(6, .04, 60), { x: 34.9, z: 146 }); S.add(K.done('nave'), nave, 'nave').renderOrder = -1.9;
  S.add(K.done('marble'), S.mat({ map: MARBLE(THREE), roughness: .62, color: new THREE.Color(1.3, 1.3, 1.28) }, GLOW.white), 'pavilion', 1); S.add(K.done('sand'), S.mat({ map: OCHRE(THREE) }, GLOW.wall), 'mosque', 1); S.add(K.done('roof'), S.mat({ map: TILES(THREE), roughness: .38 }, GLOW.floor), 'mosque-roof', 1); if (near) S.add(K.done('band'), BAND(THREE, S), 'carved-band');
  // what is left of the mosque's earth walls
  yield; const earth = canvas(THREE, 512, 512, (g, w) => { g.fillStyle = '#c29b6d'; g.fillRect(0, 0, w, w); for (let i = 0; i < 3000; i++) { g.fillStyle = i % 2 ? 'rgba(90,50,25,.13)' : 'rgba(240,200,150,.12)'; g.fillRect(hash(i, 1) * w, hash(i, 2) * w, 3 + hash(i, 3) * 16, 2 + hash(i, 4) * 5); } g.fillStyle = 'rgba(60,32,16,.75)'; for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) g.fillRect(20 + x * 85 + y % 2 * 40, 30 + y * 102, 11, 11); }, [6, 6]);
  yield; const wall = (x0, z0, x1, z1, lo, hi, seed, t = 1.7) => { const L = Math.hypot(x1 - x0, z1 - z0), st = near ? 1.6 : 6, n = Math.round(L / st), ry = Math.atan2(-(z1 - z0), x1 - x0); for (let i = 0; i < n; i++) { const f = (i + .5) / n, s = f * L, q = .5 + .28 * Math.sin(s * .13 + seed) + .22 * Math.sin(s * .41 + seed * 3) + (hash(i, seed) - .5) * .16; const h = lo + (hi - lo) * Math.max(0, q); if (h < .35) continue; K.put('earth', K.box(L / n + .02, h, t), { x: x0 + (x1 - x0) * f, z: z0 + (z1 - z0) * f, ry }); } };
  wall(-70, -13, -13, -13, .6, 5, 1); wall(13, -13, 43, -13, .4, 3.2, 2); wall(47, -13, 55, -13, 5, 11.5, 7, 2.4); wall(56, -13, 70, -13, .3, 2.6, 5); wall(-70, -12, -70, 72, .8, 5.4, 3); wall(-70, 84, -70, 174, .8, 4.6, 4); wall(70, -12, 70, 96, .5, 3.4, 6); wall(70, 108, 70, 172, .6, 4.4, 8);
  yield; S.add(K.done('earth'), S.mat({ map: earth }, GLOW.wall), 'ruined-walls', 1);
  if (near) {
    // white balustrade in front of the tower, lamp posts, and the two fountains with their green railings
    const rail = []; for (let x = -24; x <= 24; x += .42) if (Math.abs(x) > 1.6) rail.push([x, 0, 11.6, 1, 1]); S.many(K.lathe([[0, 0], [.09, 0], [.05, .12], [.1, .42], [.05, .7], [.08, .86], [0, .86]], 6), S.mat({ vertexColors: false, color: 0xf4efe6 }, GLOW.field), 'balusters', rail); for (const s of [-1, 1]) K.put('white', K.box(22.4, .14, .28), { x: s * 12.8, y: .86, z: 11.6, c: 0xf4efe6 });
    const posts = []; for (const x of [-64, -37, 37, 64]) for (const z of [16, 44, 72, 100, 128, 156]) posts.push([x + 2.9, 0, z + 3.1, 1, 1]); S.many(K.lathe([[0, 0], [.2, 0], [.14, .5], [.07, .7], [.05, 4.6], [0, 4.6]], 7), S.mat({ vertexColors: false, color: 0x39423f }), 'lamp-posts', posts); for (const p of posts) K.put('bulb', new THREE.SphereGeometry(.3, 10, 7), { x: p[0], y: 4.85, z: p[2] }); S.lamp(K.done('bulb'), 0xfff0d2, 2);
    for (const x of [-21, 21]) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, b = a + TAU / 12, r = 4.6; K.put('white', K.box(2.9, .55, .5), { x: x + Math.sin(b) * 2.5, z: 160 + Math.cos(b) * 2.5, ry: b, c: 0xf1ece2 }); for (const y of [.1, 1.05]) K.put('teal', K.box(5.3, .07, .07), { x: x + Math.sin(b) * r, y, z: 160 + Math.cos(b) * r, ry: b }); for (let k = 0; k < 14; k++) { const g = K.box(.045, 1, .045); g.translate(-2.6 + k * .4, .1, 0); K.put('teal', g, { x: x + Math.sin(b) * r, z: 160 + Math.cos(b) * r, ry: b }); } }
    for (const x of [-21, 21]) K.put('pool', new THREE.CylinderGeometry(2.7, 2.7, .05, 6), { x, y: .42, z: 160, ry: 0 }); S.add(K.done('pool'), S.mat({ color: 0x3f8f98, roughness: .15 }), 'water'); S.add(K.done('white'), S.mat({}, GLOW.field), 'white-stone'); S.add(K.done('teal'), S.mat({ color: 0x3f8f83, roughness: .6 }), 'railings');
  }
  S.update({}); return { group: S.g, update: o => { S.update(o); S.simpler(site?.eye?.value); } };
}

const SX = 10, SZ = 13.2, WALL = 14.2, P = 3.5;   // half width, half length, wall height, podium height
const merlon = K => K.plate([[-.42, 0], [.42, 0], [.42, .3], [.3, .3], [.3, .6], [.18, .6], [.18, .9], [.07, .9], [0, 1.2], [-.07, .9], [-.18, .9], [-.18, .6], [-.3, .6], [-.3, .3], [-.42, .3]], [], .32).translate(0, 0, .16);
// one side: a wall with a recessed panel, the net, and lobed arches on paired shafts
function* facade(THREE, K, near, ry, dist, bays, len, { cx = 0, cz = 0, wall: WALL = 14.2 } = {}) {
    const at = d => ({ x: cx + Math.sin(ry) * (dist - d), z: cz + Math.cos(ry) * (dist - d), ry, y: P }), rects = bays.map(b => rect(b.x0, .02, b.x1, b.top)); K.put('marble', K.plate(rect(-len, 0, len, WALL), rects, 1.1), { ...at(0) });
    for (const b of bays) { yield;
      const holes = b.arches.map(([c, w, sp]) => arch(c, w, .05, sp, .6, near ? 7 : 0, .95)), clear = x => { let m = 4.2; for (const [c, w, sp] of b.arches) if (Math.abs(x - c) < w / 2 + .3) m = Math.max(m, sp + curve(w, .6)(Math.min(Math.abs(x - c), w / 2 - .02)) + .5); return m; };
      K.put('marble', K.plate(rect(b.x0, .02, b.x1, b.top), holes, .8), { ...at(.3), c: near ? 0xd3cabb : 0xe8e1d4 });
      yield; if (near) K.put('marble', K.plate(over(b.x0, 4, b.x1, b.top, b.arches.map(([c, w, sp]) => arch(c, w + .3, 4, sp + .02, .6, 7, .95))), sebka(b.x0 + .1, b.x1 - .1, 4.2, b.top - .1, .86, .8, clear), .16), { ...at(.12), c: 0xfffdf8 });
      yield; const xs = new Set(); for (const [c, w] of b.arches) for (const s of [-1, 1]) xs.add((c + s * (w / 2 + .28)).toFixed(2)); for (const x of xs) for (const d of near ? [.45, 1] : [.7]) K.put('marble', K.lathe([[0, 0], [.26, 0], [.26, .22], [.17, .32], [.16, 2.9], [.2, 2.95], [.34, 3.5], [.34, 3.75], [0, 3.75]], near ? 10 : 5).translate(+x, 0, 0), { ...at(d) });
    }
    // carved band, inscription, cornice and stepped merlons
    yield; K.put('marble', K.box(len * 2 + .3, .16, .3).translate(0, WALL - .95, 0), { ...at(0), c: 0xe9e0cf }); K.put('marble', K.box(len * 2 + .3, .14, .3).translate(0, WALL - .1, 0), { ...at(0) }); if (near) { K.put('band', new THREE.PlaneGeometry(len * 2, .68).translate(0, WALL - .45, .03), at(0)); if (WALL > 13) K.put('dark', K.box(2.1, 1, .1).translate(0, WALL - 2.2, 0), { ...at(-.02), c: 0xb9b3a8 }); }
    const n = Math.round(len * 2 / 1.02); for (let i = 0; i < n; i++) K.put('marble', near ? merlon(K).translate(-len + (i + .5) * len * 2 / n, WALL, 0) : K.box(.6, 1.1, .3).translate(-len + (i + .5) * len * 2 / n, WALL, 0), at(.2));
  }
const BAND = (THREE, S) => S.mat({ map: canvas(THREE, 256, 64, (g, w, h) => { g.fillStyle = '#efe7d6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b3a283'; g.lineWidth = 4; for (let k = 0; k < 2; k++) { g.beginPath(); for (let x = 0; x <= w; x += 4) g.lineTo(x, h / 2 + Math.sin(x / w * TAU * 2 + k * Math.PI) * h * .32); g.stroke(); } }, [.12, 1]) }, GLOW.white);
const TILES = THREE => canvas(THREE, 128, 256, (g, w, h) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { g.fillStyle = rgb([22, 104, 68], .85 + hash(i, j) * .35); g.fillRect(i * 32, j * 32, 32, 32); g.fillStyle = 'rgba(0,20,10,.55)'; g.fillRect(i * 32, j * 32, 7, 32); g.fillStyle = 'rgba(190,240,210,.25)'; g.fillRect(i * 32 + 15, j * 32, 6, 32); g.fillStyle = 'rgba(0,20,10,.35)'; g.fillRect(i * 32, j * 32 + 28, 32, 4); } }, [1.6, 3.2]);
const MARBLE = THREE => ashlar(THREE, [253, 251, 246], 14, 4, [8, 8], 'rgba(160,155,145,.24)', .03), OCHRE = THREE => ashlar(THREE, [205, 160, 104], 14, 6, [8, 8], 'rgba(110,75,40,.45)', .14);
const balustrade = (K, y0, x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0), x = (x0 + x1) / 2, z = (z0 + z1) / 2; for (const y of [.12, .95]) K.put('marble', K.box(L, .09, .12).translate(0, y, 0), { x, z, ry, y: y0 }); for (let i = 0; i <= L / .3; i++) K.put('marble', K.box(.07, .9, .07).translate(-L / 2 + i * .3, .1, 0), { x, z, ry, y: y0 }); };
// South edge of the esplanade: the open pavilion facing the Mausoleum, and between them the lower mosque with its green roofs
function* southSide(THREE, K, near) {
  const cx = -42, cz = 203, o = { cx, cz, wall: 9.6 }, px = 15.5, pz = 19, short = [{ x0: -7.6, x1: 7.6, top: 8.2, arches: [[-5, 3.7, 4.1], [0, 4.2, 4.1], [5, 3.7, 4.1]] }], long = [{ x0: -11.6, x1: 11.6, top: 8.2, arches: [-9.6, -4.8, 0, 4.8, 9.6].map(c => [c, 3.7, 4.1]) }];
  for (const r of [0, 2]) { yield; yield* facade(THREE, K, near, r * Math.PI / 2, SZ, short, SX, o); yield; yield* facade(THREE, K, near, (r + 1) * Math.PI / 2, SX, long, SZ, o); }
  K.put('sand', K.box(px * 2, P - .2, pz * 2), { x: cx, z: cz }); K.put('marble', K.box(px * 2 + .5, .22, pz * 2 + .5), { x: cx, z: cz, y: P - .2, c: 0xf4efe6 });
  for (let i = 0; i < 12; i++) K.put('marble', K.box(.5, P - (i + 1) * P / 13, 16), { x: cx + px + .5 + i * .3, z: cz, c: i % 2 ? 0xf2eee6 : 0xffffff });
  if (near) { balustrade(K, P, cx - px, cz - pz, cx + px, cz - pz); balustrade(K, P, cx - px, cz + pz, cx + px, cz + pz); balustrade(K, P, cx - px, cz - pz, cx - px, cz + pz); for (const s of [-1, 1]) balustrade(K, P, cx + px, cz + s * 8.4, cx + px, cz + s * pz); }
  const mx = 0, z0 = 181, z1 = 226, w = 19, h = 4.4, gable = (x, z, L, D, up, ry = 0) => { const sl = Math.hypot(D / 2, up), g = new THREE.BufferGeometry(), a = [-L / 2, 0, D / 2], b = [L / 2, 0, D / 2], c = [L / 2, up, 0], d = [-L / 2, up, 0], e = [L / 2, 0, -D / 2], f = [-L / 2, 0, -D / 2], n = up / sl, m = D / 2 / sl; g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, a, c, d, e, f, d, e, d, c, b, e, c, f, a, d].flat(), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([...Array(6).fill([0, m, n]), ...Array(6).fill([0, m, -n]), ...Array(3).fill([1, 0, 0]), ...Array(3).fill([-1, 0, 0])].flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, L, 0, L, sl, 0, 0, L, sl, 0, sl, 0, 0, L, 0, L, sl, 0, 0, L, sl, 0, sl, ...Array(12).fill(0)], 2)); K.put('roof', g, { x, y: h + .15, z, ry }); };
  for (const [x, z, a, b] of [[mx, z0, w * 2, 1], [mx, z1, w * 2, 1], [mx - w + .5, (z0 + z1) / 2, 1, z1 - z0], [mx + w - .5, (z0 + z1) / 2, 1, z1 - z0]]) K.put('sand', K.box(a, h + .9, b), { x, z });
  K.put('marble', K.box(w * 2 - 2, .12, z1 - z0 - 1), { x: mx, z: (z0 + z1) / 2, c: 0xf0ebe0 }); for (let i = 0; i < 4; i++) { const z = z1 - 4 - i * 6.4; K.put('sand', K.box(w * 2 - 2, h, 6), { x: mx, z }); gable(mx, z, w * 2 - 2, 6.3, 2); }
  for (const s of [-1, 1]) { K.put('sand', K.box(6, h, 17), { x: mx + s * 15, z: 190.4 }); gable(mx + s * 15, 190.4, 17, 6.3, 2, Math.PI / 2); }
  K.put('sand', K.plate(rect(-4, 0, 4, 7.4), [arch(0, 3, .05, 3, .6, near ? 7 : 0, .95)], 2.4), { x: mx, z: z0 - .9, ry: Math.PI }); K.put('sand', K.box(8, .3, 2.6), { x: mx, y: 7.4, z: z0 + .3 });
  if (near) { for (let i = 0; i < 7; i++) K.put('sand', merlon(K).translate(-3.6 + i * 1.2, 7.7, 0), { x: mx, z: z0 - .7, ry: Math.PI }); for (let i = 0; i < 38; i++) if (Math.abs(i - 18.5) > 4) K.put('sand', merlon(K).scale(.85, .7, 1).translate(-w + .5 + i, h + .9, 0), { x: mx, z: z0 - .3 }); }
}
export function* buildMausoleum(THREE, { near = true, site = null } = {}) {
  yield; const K = kit(THREE), S = stage(THREE, site);
  yield; const marble = MARBLE(THREE), ochre = OCHRE(THREE), side = (ry, dist, bays, len) => facade(THREE, K, near, ry, dist, bays, len);
  yield; const short = [{ x0: -7.6, x1: 7.6, top: 12.2, arches: [[-5, 3.7, 4.1], [0, 4.7, 4.5], [5, 3.7, 4.1]] }], long = [{ x0: -5.7, x1: 5.7, top: 12.2, arches: [[-3.95, 2.7, 4], [0, 3.8, 4.4], [3.95, 2.7, 4]] }, { x0: -11.6, x1: -7.9, top: 12.2, arches: [[-9.75, 2.7, 4]] }, { x0: 7.9, x1: 11.6, top: 12.2, arches: [[9.75, 2.7, 4]] }];
  yield; yield* side(0, SZ, short, SX); yield; yield* side(Math.PI, SZ, short, SX); yield; yield* side(Math.PI / 2, SX, long, SZ); yield; yield* side(-Math.PI / 2, SX, long, SZ);
  // inner chamber with its bronze doors, floor and ceiling
  yield; K.put('marble', K.box(12.6, WALL - .3, 18.6), { y: P, c: 0xe2d8c6 }); yield; K.put('marble', K.box(SX * 2 - .4, .5, SZ * 2 - .4), { y: P + WALL - .55, c: 0xeee7da });
  yield; for (const [x, z, ry] of [[0, 9.32, 0], [0, -9.32, Math.PI], [6.32, 0, Math.PI / 2], [-6.32, 0, -Math.PI / 2]]) { yield; K.put('dark', K.plate(arch(0, 4.1, 0, 4, .58, 0, 1, .1), [], .06), { x, z, ry, y: P, c: 0x6f97a8 }); K.put('gold', K.plate(arch(0, 2.8, 0, 3.3, .58, 0, 1, .15), [], .12), { x: x * 1.012, z: z * 1.008, ry, y: P }); }
  yield; for (const s of [-1, 1]) { yield; K.put('dark', K.box(12.7, 1.3, .06), { z: s * 9.31, y: P, c: 0x4c5358 }); K.put('dark', K.box(.06, 1.3, 18.7), { x: s * 6.31, y: P, c: 0x4c5358 }); }
  // stepped drum with small windows, its own merlons, green glazed roof and gilded balls
  const y1 = P + WALL; yield; K.put('marble', K.box(15.4, 1.5, 20), { y: y1 }); yield; K.put('marble', K.box(12.8, 2.6, 16.4), { y: y1 + 1.5 });
  yield; for (const [ry, d, len] of [[0, 8.2, 6.4], [Math.PI, 8.2, 6.4], [Math.PI / 2, 6.4, 8.2], [-Math.PI / 2, 6.4, 8.2]]) { yield; const at = e => ({ x: Math.sin(ry) * (d + e), z: Math.cos(ry) * (d + e), ry }), n = Math.round(len * 2 / .95); for (let i = 0; i < n; i++) K.put('marble', near ? merlon(K).scale(.88, .8, 1).translate(-len + (i + .5) * len * 2 / n, y1 + 4.1, 0) : K.box(.55, .9, .3).translate(-len + (i + .5) * len * 2 / n, y1 + 4.1, 0), at(-.2)); const m = Math.round(len * 1.25); for (let i = 0; i < m; i++) K.put('glow', K.box(.55, .55, .08).translate(-len + 1.3 + (i + .5) * (len * 2 - 2.6) / m, y1 + 2.7, 0), at(.02)); }
  yield; { yield; const a = 6, b = 7.6, h = 8, y = y1 + 4, p = [], n = [], u = [], q = [[-a, b], [a, b], [a, -b], [-a, -b]]; yield; for (let i = 0; i < 4; i++) { const A = q[i], B = q[(i + 1) % 4], L = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = (A[0] + B[0]) / 2, nz = (A[1] + B[1]) / 2, l = Math.hypot(nx, nz), sl = Math.hypot(l, h), N = [nx / l * h / sl, l / sl, nz / l * h / sl]; p.push(A[0], y, A[1], B[0], y, B[1], 0, y + h, 0); n.push(...N, ...N, ...N); u.push(0, 0, L, 0, L / 2, sl); } yield; const g = new THREE.BufferGeometry(); yield; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); yield; g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); yield; g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); yield; K.put('roof', g); yield; if (near) for (const [x, z] of q) { const L = Math.hypot(x, h, z), bar = new THREE.CylinderGeometry(.16, .2, L, 6); bar.rotateX(-Math.PI / 2); bar.lookAt(new THREE.Vector3(-x, h, -z)); bar.translate(x / 2, y + h / 2, z / 2); K.put('roof', bar, { c: 0xbfd8c8 }); }
    yield; K.put('gold', K.lathe([[0, 0], [.42, 0], [.2, .3], [.12, .5], ...[[1.0, .52], [1.95, .38], [2.7, .26]].flatMap(([c, r]) => [-.9, -.5, 0, .5, .9].map(t => [r * Math.sqrt(1 - t * t), c + r * t])), [.06, 3.1], [0, 4.1]], near ? 14 : 6), { y: y + h - .2 }); }
  // podium of ochre stone, marble floor, steps on the south and east sides, balcony with a fountain below on the north
  const px = 15.5, pz = 19; yield; K.put('sand', K.box(px * 2, P - .2, pz * 2), {}); yield; K.put('marble', K.box(px * 2 + .5, .22, pz * 2 + .5), { y: P - .2, c: 0xf4efe6 });
  yield; for (let i = 0; i < 12; i++) { yield; const h = P - (i + 1) * P / 13; K.put('marble', K.box(14, h, .5), { z: pz + .5 + i * .45, c: i % 2 ? 0xf2eee6 : 0xffffff }); K.put('marble', K.box(.5, h, 27), { x: px + .5 + i * .45, c: i % 2 ? 0xf2eee6 : 0xffffff }); }
  yield; for (const s of [-1, 1]) { yield; K.put('sand', K.box(1.2, P - 1, 6), { x: s * 7.7, z: pz + 2.8 }); K.put('sand', K.box(6, P - 1, 1.2), { x: px + 2.8, z: s * 14.2 }); }
  yield; if (near) {
    const rail = (...a) => balustrade(K, P, ...a);
    yield; rail(-px, -pz, px, -pz); yield; rail(-px, -pz, -px, pz); yield; rail(-px, pz, -8.4, pz); yield; rail(8.4, pz, px, pz); yield; rail(px, -pz, px, -14.9); yield; rail(px, 14.9, px, pz);
    yield; const zel = canvas(THREE, 512, 512, (g, w) => { g.fillStyle = '#e9ecec'; g.fillRect(0, 0, w, w); const s = w / 8; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.save(); g.translate((i + .5) * s, (j + .5) * s); for (const [r, c] of [[.5, '#1f4f8f'], [.38, '#e9ecec'], [.3, (i + j) % 2 ? '#c58b2c' : '#2d7f6d'], [.14, '#1b2f55']]) { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 16; k++) { const R = s * r * (k % 2 ? .72 : 1), a = k / 16 * TAU; g.lineTo(Math.cos(a) * R, Math.sin(a) * R); } g.fill(); } g.restore(); } }, [2.4, 2.4]);
    yield; for (const x of [-9.5, 0, 9.5]) { K.put('marble', K.plate(rect(-1.9, 0, 1.9, 3.1), [arch(0, 2.3, .8, 1.5, .6, 6, .9)], .25), { x, z: -pz - .28, ry: Math.PI, c: 0xe3c79b }); K.put('zellij', new THREE.PlaneGeometry(3, 2.8).translate(0, 1.5, 0), { x, z: -pz - .06, ry: Math.PI }); K.put('zellij', K.box(3.2, .8, .9), { x, z: -pz - .75 }); }
    yield; S.add(K.done('zellij'), S.mat({ map: zel, roughness: .35 }, GLOW.field), 'zellij');
    yield; const lamps = [[-7.7, pz + 1], [7.7, pz + 1], [px + 1, -14.2], [px + 1, 14.2], [-px + .7, -pz + .7], [px - .7, -pz + .7]]; yield; for (const [x, z] of lamps) { K.put('iron', K.lathe([[0, 0], [.3, 0], [.22, .7], [.09, .9], [.07, 4.3], [0, 4.3]], 8), { x, z, y: P - .9, c: 0x2c2a28 }); K.put('iron', K.box(1.7, .07, .07), { x, z, y: P + 2.7, c: 0x2c2a28 }); for (const [dx, dy] of [[-.8, 2.8], [.8, 2.8], [0, 3.4]]) { K.put('bulb', K.lathe([[0, 0], [.14, 0], [.24, .5], [0, .5]], 6), { x: x + dx, z, y: P + dy }); K.put('iron', K.lathe([[0, .85], [.05, .7], [.3, .5], [0, .5]].reverse(), 6), { x: x + dx, z, y: P + dy, c: 0x7a2a1c }); } }
    yield; S.lamp(K.done('bulb'), 0xffe3b0, 2.2);
    // gilded braziers with their spikes, on marble pedestals
    yield; for (const [x, z] of [[-10.4, pz + 5], [10.4, pz + 5], [px + 5, -17], [px + 5, 17]]) { K.put('marble', K.box(2.2, 1.9, 2.2), { x, z }); K.put('gold', K.lathe([[0, 0], [.9, 0], [.75, .2], [1.35, .8], [1.5, 1.15], [1.1, 1.6], [.8, 1.75], [.95, 1.85], [0, 1.85]], 16), { x, z, y: 1.95 }); for (let i = 0; i < 7; i++) { const a = i / 6 * TAU, r = i < 6 ? .6 : 0; K.put('gold', K.lathe([[0, 0], [.05, 0], [.04, .5], [.12, .65], [.04, .8], [.035, 1.3], [.1, 1.42], [.03, 1.55], [0, i < 6 ? 2.1 : 2.9]], 5), { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, y: 3.7 }); } }
    // royal guard: red tunic, white cape, green-topped cap
    yield; for (const [x, z, ry] of [[-2.7, 12.2, 0], [2.7, 12.2, 0], [9.1, -2.3, 1.57], [9.1, 2.3, 1.57], [-2.7, -12.2, 3.14], [2.7, -12.2, 3.14]]) { const o = { x, z, y: P, ry }; K.put('dark', K.lathe([[0, 0], [.17, 0], [.2, .7], [.24, 1.05], [.22, 1.42], [.08, 1.5], [0, 1.5]], 8), { ...o, c: 0xc41420 }); K.put('dark', K.box(.5, 1.15, .06).translate(0, .35, -.24), { ...o, c: 0xf6f3ec }); K.put('dark', new THREE.SphereGeometry(.115, 8, 6).translate(0, 1.62, 0), { ...o, c: 0x9a6a4a }); K.put('dark', new THREE.CylinderGeometry(.11, .12, .13, 8).translate(0, 1.75, 0), { ...o, c: 0x1c6b45 }); }
    yield; S.add(K.done('band'), BAND(THREE, S), 'carved-band'); yield; S.add(K.done('iron'), S.mat({ roughness: .6 }), 'lamp-posts');
  }
  yield; const tiles = TILES(THREE);
  yield; S.add(K.done('marble'), S.mat({ map: marble, roughness: .62 }, GLOW.white), 'marble', 1); yield; S.add(K.done('roof'), S.mat({ map: tiles, roughness: .38 }, GLOW.floor), 'roof', 1); yield; S.add(K.done('sand'), S.mat({ map: ochre }, GLOW.wall), 'podium', 1);
  yield; S.add(K.done('gold'), S.mat({ color: 0xd9a63a, roughness: .35, metalness: .35 }, GLOW.field), 'gilding'); yield; S.add(K.done('dark'), S.mat({ roughness: .5 }, GLOW.field), 'details'); yield; const wd = new THREE.MeshBasicMaterial({ color: 0x3a3128 }); yield; S.add(K.done('glow'), wd, 'drum-windows');
  const update = s => { S.update(s); wd.color.setRGB(.06 + .9 * s.night, .05 + .6 * s.night, .04 + .28 * s.night); }; yield; update({ night: 0 }); return { group: S.g, update };
}
export { arch, sebka, rect };
