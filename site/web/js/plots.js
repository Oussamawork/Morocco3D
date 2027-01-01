// Tools for places drawn from mapped outlines on sloping ground (zoo.js, nouzhat.js). Points are [metres east, metres north]; up(x, n) is the height of the ground.
import { sheet, mix, clamp } from './shapes.js';
const TAU = Math.PI * 2; export const hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + 4.2) * 43758.5453; return s - Math.floor(s); };
export const un = a => { const P = []; let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) P.push([(x += a[i]) / 10, (y += a[i + 1]) / 10]); return P; };
export const area = P => P.reduce((s, [a, b], i) => { const [c, d] = P[(i + 1) % P.length]; return s + (a * d - c * b) / 2; }, 0), ccw = P => area(P) < 0 ? [...P].reverse() : P, mid = P => [0, 1].map(k => P.reduce((s, p) => s + p[k], 0) / P.length);
export const within = (P, x, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; };
export const toLine = (P, x, y, loop) => { let m = 1e9; for (let i = 0; i + (loop ? 0 : 1) < P.length; i++) { const [a, b] = P[i], [c, d] = P[(i + 1) % P.length], u = c - a, v = d - b, t = clamp(((x - a) * u + (y - b) * v) / (u * u + v * v || 1), 0, 1); m = Math.min(m, Math.hypot(a + u * t - x, b + v * t - y)); } return m; };
export const box = P => { const X = P.map(p => p[0]), Y = P.map(p => p[1]); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; }, boxed = P => ({ P, b: box(P) }), hit = (L, x, y, r = 0) => L.some(({ P, b }) => x > b[0] - r && x < b[2] + r && y > b[1] - r && y < b[3] + r && (within(P, x, y) || r && toLine(P, x, y, 1) < r));
export const near = (L, x, y, r) => L.some(({ P, b }) => x > b[0] - r && x < b[2] + r && y > b[1] - r && y < b[3] + r && toLine(P, x, y) < r);   // on one of these lines
export function laying(THREE, K, up) {
  const V2 = (x, y) => new THREE.Vector2(x, y);
  // a flat outline laid over the slope: triangles are halved until no side is longer than L
  const drape = (bin, P, lift, c, { holes = [], L = 9, tint } = {}) => {
    const all = [P, ...holes].flat(), out = [], cut = (a, b, d) => { const q = [[a, b, d], [b, d, a], [d, a, b]].map(t => [Math.hypot(t[0][0] - t[1][0], t[0][1] - t[1][1]), t]).sort((x, y) => y[0] - x[0])[0]; if (q[0] < L) return out.push(a, b, d); const [u, v, w] = q[1], m = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]; cut(u, m, w); cut(m, v, w); };
    for (const t of THREE.ShapeUtils.triangulateShape(P.map(p => V2(...p)), holes.map(h => h.map(p => V2(...p))))) cut(...t.map(i => all[i]));
    const g = new THREE.BufferGeometry(), y = typeof lift === 'function' ? lift : (x, n) => up(x, n) + lift; g.setAttribute('position', new THREE.Float32BufferAttribute(out.flatMap(([x, n]) => [x, y(x, n), -n]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(out.flat(), 2)); g.computeVertexNormals(); K.put(bin, g, { c });
  };
  const strip = (bin, P, w, lift, c) => { let Q = []; P.forEach((a, i) => { const b = P[i + 1]; if (!b) return Q.push(a); const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 7)); for (let k = 0; k < n; k++) Q.push([mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]); }); let d = 0; const R = Q.map((p, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = -(b[1] - a[1]) / l * w / 2, v = (b[0] - a[0]) / l * w / 2; d += i ? Math.hypot(p[0] - Q[i - 1][0], p[1] - Q[i - 1][1]) : 0; const y = Math.max(up(p[0] - u, p[1] - v), up(p[0] + u, p[1] + v)) + lift; return [[p[0] - u, y, -p[1] - -v, 0, d], [p[0] + u, y, -p[1] - v, w, d]]; }); K.put(bin, sheet(THREE, R), { c }); };
  return { drape, strip };
}
// pull: ground layers that lie on each other, higher numbers win
export const pull = k => ({ polygonOffset: true, polygonOffsetFactor: -k * .25, polygonOffsetUnits: -k * 24 });
export const speck = (base, list, n, s) => (g, w) => { g.fillStyle = base; g.fillRect(0, 0, w, w); for (let i = 0; i < n; i++) { g.fillStyle = list[i % list.length]; const q = hash(i, 5) * s + 1; g.beginPath(); g.ellipse(hash(i, 3) * w, hash(i, 4) * w, q * 1.6, q, hash(i) * 3, 0, 7); g.fill(); } };
// benches and lamps along the paths, where ok(x, n) allows it
export function furnish(THREE, K, S, up, PATHS, ok, step = 30) {
  const seats = [], bulbs = []; PATHS.forEach(({ P }, k) => { let d = 9 + hash(k) * 12; for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(b[1] - a[1], b[0] - a[0]); while (d < l) { const s = hash(k, d) > .5 ? 1 : -1, x = mix(a[0], b[0], d / l) - Math.sin(t) * 2.1 * s, n = mix(a[1], b[1], d / l) + Math.cos(t) * 2.1 * s; if (ok(x, n)) { if (bulbs.length * 2.2 < seats.length + 1) bulbs.push([x, n]); else seats.push([x, up(x, n), -n, 1, 1, t]); } d += step; } d -= l; } });
  K.put('seat', K.box(1.8, .09, .5).translate(0, .42, 0), { c: 0x9a7350 }); K.put('seat', K.box(1.8, .4, .07).translate(0, .6, -.24), { c: 0x9a7350 }); for (const s of [-.7, .7]) K.put('seat', K.box(.1, .42, .44), { x: s, c: 0x4a4038 }); S.many(K.done('seat'), S.mat({}, 'vec3(.15)'), 'seats', seats, 0);
  for (const [x, n] of bulbs) { const y = up(x, n); K.put('mast', K.lathe([[0, 0], [.07, 0], [.05, 3.1], [0, 3.1]], 6), { x, y, z: -n, c: 0x4b4a44 }); S.lamp(new THREE.SphereGeometry(.16, 8, 6).translate(x, y + 3.2, -n), 0xffe2b0, 1.3); }
  return bulbs.map(([x, n]) => [x, n, up(x, n) + 3.2]);
}
// hands the lamps of a place to night.js, so that they light the ground: outline and lamps [x, n, height] from the point X, Y, Z
export const light = (id, outline, lamps, X, Y, Z) => window.rabat?.city?.nightly?.setLamps(id, outline.map(p => [p[0] + X, p[1] + Y]), lamps.flatMap(([x, n, h]) => [x + X, n + Y, h + Z, 0, 0, 3, 0]));
// The map draws its slopes with a coarser net than the real heights. As in streets.js everything here is pulled a little towards the eye, so that no ground of ours sinks below the photo; all parts move alike and keep their order.
export function lean(group, site) {
  if (site) group.traverse(o => { const m = o.material; if (!m?.isMeshStandardMaterial || m.userData.lean) return; m.userData.lean = true; const before = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = s => { before.call(m, s); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec3 q=eye-mvPosition.xyz; float d=length(q); gl_Position=projectionMatrix*vec4(mvPosition.xyz+q/d*min(3.,.02*d+.05),1.); }'); }; m.customProgramCacheKey = () => key.call(m) + 'lean'; });
}
