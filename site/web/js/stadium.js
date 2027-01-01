// Prince Moulay Abdellah Stadium, Rabat. Procedural model, metres, y up, long axis on x, "Kop" on -x.
// Facade: folded aluminium triangles that leave open triangles between them. 26 rows, sized so the lattice reads like the photographs (the real one has about 19,200 pieces).
// Overall size, height and roof opening are estimates from published photographs.
const TAU = Math.PI * 2;
export const SPEC = { a: 142, b: 121, h: 50, rows: 26, bays: 100, openA: 52, openB: 38 };

const radius = (phi, a, b, n) => Math.pow(Math.pow(Math.abs(Math.cos(phi)) / a, n) + Math.pow(Math.abs(Math.sin(phi)) / b, n), -1 / n);
const ring = (phi, a, b, n, y) => { const r = radius(phi, a, b, n); return [Math.cos(phi) * r, y, Math.sin(phi) * r]; };
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };

// evenly spaced angles along the outline so every bay has a similar width
function evenAngles(count, a, b, n) {
  const N = 4096, len = [0]; let p = ring(0, a, b, n, 0);
  for (let i = 1; i <= N; i++) { const q = ring(i / N * TAU, a, b, n, 0); len.push(len[i - 1] + Math.hypot(q[0] - p[0], q[2] - p[2])); p = q; }
  const out = []; let k = 0;
  for (let i = 0; i <= count; i++) { const L = len[N] * i / count; while (k < N - 1 && len[k + 1] < L) k++; out.push((k + (L - len[k]) / (len[k + 1] - len[k])) / N * TAU); }
  return out;
}

class Mesher {
  constructor() { this.p = []; this.c = []; this.u = []; }
  tri(a, b, c, col, ua = [0, 0], ub = [0, 0], uc = [0, 0]) { this.p.push(...a, ...b, ...c); this.c.push(...col, ...col, ...col); this.u.push(...ua, ...ub, ...uc); }
  quad(a, b, c, d, col, u) { u = u || [[0, 0], [1, 0], [1, 1], [0, 1]]; this.tri(a, b, c, col, u[0], u[1], u[2]); this.tri(a, c, d, col, u[0], u[2], u[3]); }
  // square bar between two points
  bar(a, b, w, col) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1; d.forEach((v, i) => d[i] = v / L);
    const up = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
    const s = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]], sl = Math.hypot(...s); s.forEach((v, i) => s[i] = v / sl * w / 2);
    const t = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]];
    const o = (p, i, j) => [p[0] + s[0] * i + t[0] * j, p[1] + s[1] * i + t[1] * j, p[2] + s[2] * i + t[2] * j];
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let k = 0; k < 4; k++) { const [i, j] = q[k], [m, n] = q[(k + 1) % 4]; this.quad(o(a, i, j), o(b, i, j), o(b, m, n), o(a, m, n), col); }
  }
  geo(THREE) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.computeVertexNormals(); return g;
  }
}

// shell profile from the foot (t=0), out over the belly, onto the roof edge (t=1): [inset, height]
const PROFILE = [[25, 7], [15.5, 13], [7, 20], [1.8, 27], [0, 33], [1.6, 39], [7, 44.5], [16, 48], [27, 49.6], [38, 50]];
function profile(t) {
  const n = PROFILE.length - 1, x = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(x), f = x - i;
  const P = k => PROFILE[Math.min(n, Math.max(0, k))], c = d => { const a = P(i - 1)[d], b = P(i)[d], e = P(i + 1)[d], g = P(i + 2)[d]; return .5 * (2 * b + (e - a) * f + (2 * a - 5 * b + 4 * e - g) * f * f + (3 * b - a - 3 * e + g) * f * f * f); };
  return [c(0), c(1)];
}
const N_OUT = 2.45;
function shell(phi, t, push = 0) { // push = metres outward along the profile normal
  const [i, y] = profile(t), [i2, y2] = profile(Math.min(1, t + .01)), [i0, y0] = profile(Math.max(0, t - .01));
  const di = i2 - i0, dy = y2 - y0, L = Math.hypot(di, dy) || 1; const ins = i - push * dy / L, h = y + push * di / L;
  return ring(phi, SPEC.a - ins, SPEC.b - ins, N_OUT, h);
}

function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
function texture(THREE, c, rx, ry) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); } return t; }

function pitchCanvas() {
  return canvas(1680, 1088, (g, W, H) => { // 105 x 68 m at 16 px/m
    const s = 16; for (let i = 0; i < 20; i++) { g.fillStyle = i % 2 ? '#3f8f34' : '#357e2c'; g.fillRect(i * W / 20, 0, W / 20 + 1, H); }
    g.strokeStyle = '#f4f7ef'; g.fillStyle = '#f4f7ef'; g.lineWidth = 3; const R = (x, y, w, h) => g.strokeRect(x * s, y * s, w * s, h * s), C = (x, y, r, a = 0, b = TAU) => { g.beginPath(); g.arc(x * s, y * s, r * s, a, b); g.stroke(); };
    R(.1, .1, 104.8, 67.8); g.beginPath(); g.moveTo(52.5 * s, 0); g.lineTo(52.5 * s, H); g.stroke(); C(52.5, 34, 9.15);
    for (const m of [0, 1]) { const X = (x, w) => m ? 105 - x - w : x; R(X(0, 16.5), 13.84, 16.5, 40.32); R(X(0, 5.5), 24.84, 5.5, 18.32); const px = m ? 94 : 11; C(px, 34, 9.15, m ? Math.PI - .925 + 0 : -.925, m ? Math.PI + .925 : .925); g.beginPath(); g.arc(px * s, 34 * s, 4, 0, TAU); g.fill(); }
  });
}
const seatCanvas = () => canvas(64, 64, (g) => { g.fillStyle = '#8d8a86'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 4; i++) { g.fillStyle = '#fff'; g.fillRect(i * 16 + 2, 8, 12, 44); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(i * 16 + 2, 38, 12, 14); } });

function* facade(THREE, near) {
  const { rows, bays } = SPEC, ang = evenAngles(bays, SPEC.a, SPEC.b, N_OUT), m = new Mesher(), led = new Mesher();
  for (let j = 0; j < rows; j++) for (let i = 0; i < bays; i++) { if (!i) yield;
    // one folded triangle per bay, mirrored in the next bay and in the next row, so they join into lozenges; the gaps are the open triangles
    const flip = (i + j) % 2, k = 1, p0 = ang[i], p1 = ang[i + 1], pa = flip ? p1 : p0, pb = flip ? p0 : p1;
    const tc = (j + .5) / rows, open = .8 + .1 * Math.sin(p0 * 3 + tc * 9) + .08 * (hash(i, j * 2 + k) - .5) + .2 * smooth(.76, .95, tc);
    const hw = Math.min(1.1, open) / rows * .5, fold = .95 + .3 * Math.sin(p0 * 2 - tc * 6);
    const apex = shell(pa, tc, .15), up = shell(pb, Math.min(1, tc + hw), .1), dn = shell(pb, Math.max(0, tc - hw), .1), mid = shell(pb, tc, fold);
    const v = .92 + .12 * hash(i + 7, j * 3 + k), col = [.8 * v, .735 * v, .62 * v];
    const uv = [i / bays, tc];
    if (flip) { m.tri(apex, mid, up, col, uv, uv, uv); m.tri(apex, dn, mid, col, uv, uv, uv); } else { m.tri(apex, up, mid, col, uv, uv, uv); m.tri(apex, mid, dn, col, uv, uv, uv); }
    if (near) { // the slim frame across each open triangle
      const a3 = shell(pb, tc + .5 / rows, .12), b3 = shell(pa, tc + .5 / rows, .12), c3 = shell(mix(pa, pb, .5), tc + .3 / rows, .12); m.bar(a3, b3, .16, [.62, .57, .48]); m.bar(b3, c3, .12, [.55, .5, .43]);
    }
    { // LED pixel bar along each fold line
      const e = (near ? .16 : .2) / rows, a2 = shell(pa, tc + e, .3), a1 = shell(pa, tc - e, .3), b2 = shell(pb, tc + e, fold + .14), b1 = shell(pb, tc - e, fold + .14);
      const ua = [(i + flip) / bays, tc], ub = [(i + 1 - flip) / bays, tc]; led.quad(a1, b1, b2, a2, [1, 1, 1], [ua, ub, ub, ua]);
    }
  }
  yield; const panels = m.geo(THREE); yield; return { panels, led: led.geo(THREE) };
}

function backing(THREE) { // the dark inner wall and floor edges that show through the gaps
  const m = new Mesher(), S = 120, K = 26;
  for (let j = 0; j < K; j++) for (let i = 0; i < S; i++) { const p = i / S * TAU, q = (i + 1) / S * TAU, t = j / K, u = (j + 1) / K, U = [[i / S, t], [(i + 1) / S, t], [(i + 1) / S, u], [i / S, u]]; const c = j % 5 === 0 ? [.42, .4, .37] : [.13, .125, .12]; m.quad(shell(p, t, -2.6), shell(p, u, -2.6), shell(q, u, -2.6), shell(q, t, -2.6), c, [U[0], U[3], U[2], U[1]]); }
  return m.geo(THREE);
}

function roof(THREE, near) {
  const mem = new Mesher(), rim = new Mesher(), st = new Mesher(), S = 144;
  const R = f => { const n = mix(N_OUT, 4.2, f); return p => ring(p, mix(SPEC.a - 38, SPEC.openA, f), mix(SPEC.b - 38, SPEC.openB, f), n, 50 - 2.2 * f - 1.0 * Math.sin(f * Math.PI)); };
  const rings = [0, .2, .4, .6, .72].map(R), glass = [.72, .81, .9, 1].map(R);
  const strip = (m, A, B, col, y = 0) => { for (let i = 0; i < S; i++) { const p = i / S * TAU, q = (i + 1) / S * TAU, L = v => [v[0], v[1] + y, v[2]]; m.quad(L(A(p)), L(B(p)), L(B(q)), L(A(q)), typeof col === 'function' ? col(i) : col); } };
  for (let k = 0; k < 4; k++) strip(mem, rings[k], rings[k + 1], i => { const s = i % 3 === 0 ? .86 : .93; return [s, s * .975, s * .94]; });
  for (let k = 0; k < 3; k++) strip(rim, glass[k], glass[k + 1], i => i % 2 ? [.45, .47, .5] : [.53, .55, .58]);
  strip(mem, p => ring(p, SPEC.a - 31, SPEC.b - 31, N_OUT, 48.3), R(0), [.2, .19, .18]);   // closes the seam under the last facade row
  // gutter curb, opening edge, ribs over the translucent ring
  const lo = R(1), hi = p => { const v = R(1)(p); return [v[0], v[1] + 1.4, v[2]]; }, lo2 = p => { const v = lo(p); return [v[0], v[1] - 3.2, v[2]]; };
  strip(st, hi, lo2, [.7, .71, .72]); strip(st, lo2, hi, [.62, .63, .65]);
  const ribs = near ? 72 : 36; for (let i = 0; i < ribs; i++) { const p = i / ribs * TAU, a = R(.72)(p), b = R(1)(p); a[1] += .35; b[1] += .35; st.bar(a, b, .7, [.8, .8, .8]); }
  if (near) for (let i = 0; i < 48; i++) { // steel trusses seen from inside the bowl
    const p = i / 48 * TAU, a = R(0)(p), b = R(.97)(p), A = [a[0], a[1] - 6.5, a[2]], B = [b[0], b[1] - 2.6, b[2]], g = [.55, .56, .58]; const a1 = [a[0], a[1] - 1, a[2]], b1 = [b[0], b[1] - .8, b[2]]; st.bar(a1, b1, .55, g); st.bar(A, B, .7, g);
    const at = (P, Q, f) => P.map((v, k) => mix(v, Q[k], f)); for (let k = 0; k < 8; k++) st.bar(at(k % 2 ? a1 : A, k % 2 ? b1 : B, k / 8), at(k % 2 ? A : a1, k % 2 ? B : b1, (k + 1) / 8), .32, g);
    for (const f of [.45, .97]) { const q = (i + 1) / 48 * TAU, v = R(f)(p), w = R(f)(q); v[1] -= 4.4 - f * 1.8; w[1] -= 4.4 - f * 1.8; st.bar(v, w, .5, g); }
  }
  return { mem: mem.geo(THREE), rim: rim.geo(THREE), steel: st.geo(THREE) };
}

function* bowl(THREE, near) {
  const seats = new Mesher(), conc = new Mesher(), glow = new Mesher(), S = near ? 168 : 84;
  // tiers: [distance from pitch edge, height]
  const at = (p, d, y) => { const f = Math.min(1, d / 62); return ring(p, 59 + d * 1.0, 40.5 + d * 1.0, mix(7, 2.6, Math.sqrt(f)), y); };
  const kop = p => smooth(.55, .85, -Math.cos(p) * (radius(p, 1, .85, 4) > 0 ? 1 : 1));
  const tier = function* (rows, d0, y0, depth, rise0, rise1, id) {
    const step = near ? 1 : 3; let y = y0;
    for (let r = 0; r < rows; r += step) { yield;
      const d = d0 + r * depth, dd = depth * step, rise = mix(rise0, rise1, r / rows) * step;
      for (let i = 0; i < S; i++) {
        const p = i / S * TAU, q = (i + 1) / S * TAU, aisle = i % 7 === 0, pm = (p + q) / 2, h = hash(i, r + id * 99);
        let col = [.62, .045, .055]; if (h > .82) col = [.42, .03, .045]; else if (h > .7) col = [.74, .09, .08];
        if (id === 1 && Math.abs(Math.sin(pm)) > .93 && r > 8 && r < 20) col = [.16, .16, .18]; // VIP seats on the west and east sides
        if (id === 2 && Math.cos(pm) < -.86 && r > 9 && r < 24) { const s = (r - 9) / 15; col = (Math.floor(s * 4 + Math.abs(Math.sin(pm)) * 9) % 2) ? [.05, .32, .16] : col; }
        if (aisle) col = [.72, .7, .67];
        const y1 = y + rise, n = aisle ? 0 : 3, U = [[0, 0], [0, 1], [n, 1], [n, 0]];
        (aisle ? conc : seats).quad(at(p, d, y1), at(p, d + dd, y1), at(q, d + dd, y1), at(q, d, y1), col, U);
        conc.quad(at(p, d, y), at(p, d, y1), at(q, d, y1), at(q, d, y), aisle ? [.6, .58, .55] : col.map(v => v * .8));
      } y += rise;
    } return [d0 + rows * depth, y];
  };
  const wall = (m, d, y0, d2, y1, col) => { for (let i = 0; i < S; i++) { const p = i / S * TAU, q = (i + 1) / S * TAU; m.quad(at(p, d, y0), at(p, d2, y1), at(q, d2, y1), at(q, d, y0), typeof col === 'function' ? col(i) : col, [[i / S, 0], [i / S, 1], [(i + 1) / S, 1], [(i + 1) / S, 0]]); } };
  wall(conc, 0, -1, 0, 1.2, [.75, .74, .72]);
  let [d, y] = yield* tier(27, .6, 1.2, .82, .3, .44, 1);
  // two levels of skyboxes, lit from inside; the Kop end keeps an open concourse
  const box = i => { const p = (i + .5) / S * TAU; return Math.cos(p) < -.8 ? [.10, .09, .085] : i % 2 ? [1, .72, .4] : [.85, .6, .34]; };
  wall(conc, d, y, d + 3, y, [.55, .54, .52]); wall(glow, d + 3, y + .4, d + 3, y + 3.1, box); wall(conc, d + 3, y + 3.1, d + 1.8, y + 3.3, [.8, .79, .77]); wall(conc, d + 1.8, y + 3.3, d + 1.8, y + 4, [.8, .79, .77]);
  wall(glow, d + 3, y + 4.2, d + 3, y + 6.6, box); wall(conc, d + 3, y + 6.6, d - 3, y + 7.2, [.4, .4, .4]);
  const ribbon = y + 7.2; wall(glow, d - 3, ribbon, d - 3, ribbon + 1.1, [.9, .08, .1]);
  [d, y] = yield* tier(32, d - 2.8, ribbon + 1.1, .84, .46, .6, 2);
  wall(conc, d, y, d + .1, y + 2.5, [.35, .34, .33]);
  yield; const a = seats.geo(THREE); yield; const b = conc.geo(THREE); yield; return { seats: a, conc: b, glow: glow.geo(THREE) };
}

function base(THREE, near) {
  const m = new Mesher(), glow = new Mesher(), S = 120, o = (p, ins, y) => ring(p, SPEC.a - ins, SPEC.b - ins, N_OUT, y);
  const band = (M, i0, y0, i1, y1, col, from = 0, to = S) => { for (let i = from; i < to; i++) { const p = i / S * TAU, q = (i + 1) / S * TAU; M.quad(o(p, i0, y0), o(p, i1, y1), o(q, i1, y1), o(q, i0, y0), typeof col === 'function' ? col(i) : col); } };
  const warm = [.66, .61, .53];
  band(m, -16, 0, -12, 2.4, [.48, .43, .36]); band(m, -12, 2.4, 36, 2.4, i => i % 2 ? [.50, .45, .375] : [.47, .425, .35]); // podium
  band(m, 34, 2.4, 34, 12, [.24, .23, .22]); band(m, 24, 7.1, 36, 7.1, warm); band(m, 36, 7, 24, 7, [.4, .38, .34]);
  for (const c of [0, 30, 60, 90]) band(glow, 33.6, 2.6, 33.6, 6.8, i => i % 2 ? [1, .74, .36] : [.9, .62, .28], (c - 5 + S) % S, (c - 5 + S) % S + 10); // glazed gates
  const cols = near ? 100 : 50; for (let i = 0; i < cols; i++) { const p = i / cols * TAU; m.bar(o(p, 30, 2.4), o(p, 24.6, 8.2), .9, warm); if (near) m.bar(o(p, 30, 2.4), o(p + TAU / cols * .5, 25, 8.2), .45, [.5, .47, .41]); }
  return { m: m.geo(THREE), glow: glow.geo(THREE) };
}

// Light the way the map does: `site` holds shared uniforms in map space (z up) plus the model's own sunL (y up).
// The map camera has no position of its own, so highlights need the real eye; and the sun reaches the bowl only through the roof opening.
const HEAD = 'varying vec3 vLoc; uniform vec3 eye,sunL,skyc,gnd,sunc;';
function siteLight(s, site, kind) {
  Object.assign(s.uniforms, site);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc; uniform vec3 eye;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc=position;').replace('vViewPosition = - mvPosition.xyz;', 'vViewPosition = eye - mvPosition.xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD);
  if (kind === 'bowl') s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    { vec2 e=pow(abs(vLoc.xz)/vec2(${(SPEC.a - 24).toFixed(1)},${(SPEC.b - 24).toFixed(1)}),vec2(2.45)); if(e.x+e.y<1.){ vec3 h=vLoc+sunL*max(0.,46.-vLoc.y)/max(sunL.y,.03); vec2 o=pow(abs(h.xz)/vec2(${SPEC.openA.toFixed(1)},${SPEC.openB.toFixed(1)}),vec2(4.)); float q=1.-smoothstep(.93,1.07,o.x+o.y); reflectedLight.directDiffuse*=.1+.9*q; reflectedLight.directSpecular*=q; reflectedLight.indirectDiffuse*=.86; }
      else if(vLoc.y<9.){ float q=1.; for(int i=0;i<4;i++){ float y=i==0?14.:i==1?22.:i==2?33.:44., k=i==0?14.:i==1?5.:i==2?0.:6.; vec3 h=vLoc+sunL*(y-vLoc.y)/max(sunL.y,.05); vec2 o=pow(abs(h.xz)/vec2(${SPEC.a.toFixed(1)}-k,${SPEC.b.toFixed(1)}-k),vec2(2.45)); q=min(q,smoothstep(.985,1.015,o.x+o.y)); } reflectedLight.directDiffuse*=.12+.88*q; reflectedLight.directSpecular*=q; } }`);
  if (kind === 'metal') s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    { vec3 R=reflect(-geometryViewDir,normal); float f=.2+.5*pow(1.-saturate(dot(geometryViewDir,normal)),4.); reflectedLight.indirectSpecular+=diffuseColor.rgb*vec3(1.06,.97,.84)*mix(gnd,skyc,smoothstep(-.35,.35,R.z))*f; reflectedLight.indirectDiffuse*=.8; }`);
}

export function* buildStadium(THREE, { near = true, site = null } = {}) {
  const g = new THREE.Group(), U = { time: { value: 0 }, night: { value: 0 } }, add = (geo, mat, name, kind) => { if (site && mat.isMeshStandardMaterial && !mat.userData.site) { mat.userData.site = 1; const was = mat.onBeforeCompile; mat.onBeforeCompile = (s, r) => { was.call(mat, s, r); siteLight(s, site, kind); }; mat.customProgramCacheKey = () => 'stadium-' + name; } const x = new THREE.Mesh(geo, mat); x.name = name; x.castShadow = x.receiveShadow = true; g.add(x); return x; };
  const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, ...o });
  const metal = std({ metalness: .3, roughness: .46, side: THREE.DoubleSide }), f = yield* facade(THREE, near);
  yield; metal.onBeforeCompile = s => { s.uniforms.uNight = U.night; s.uniforms.uTime = U.time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vBay;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvBay=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vBay; uniform float uNight,uTime;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float up=smoothstep(.62,.0,vBay.y); float sh=.5+.5*sin(vBay.x*75.4+vBay.y*22.-uTime*.6); totalEmissiveRadiance+=uNight*vec3(1.,.66,.27)*(.03+.26*up+.05*sh);`); };
  add(f.panels, metal, 'facade', 'metal');
  if (f.led) add(f.led, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v; uniform float time,night; void main(){ float a=v.x*6.28318;
      float gold=.55+.45*sin(a*10.+v.y*26.-time*.9); vec3 c=vec3(1.,.72,.34)*gold;
      float w=smoothstep(.25,.9,sin(a*2.+v.y*5.-time*.22)); vec3 flag=mix(vec3(.95,.06,.08),vec3(.02,.72,.28),step(.0,sin(a*8.+v.y*12.)));
      c=mix(c,flag,w*.85); float px=.6+.4*step(.35,fract(v.x*600.)); gl_FragColor=vec4(c*px*night*1.35,1.); }` }), 'led').castShadow = false;
  const back = std({ side: THREE.DoubleSide }); back.emissive = new THREE.Color(1, .55, .2); back.emissiveIntensity = 0; add(backing(THREE), back, 'inner-wall');
  yield; const r = roof(THREE, near), mem = std({ side: THREE.DoubleSide, roughness: .7 }); mem.emissive = new THREE.Color(.8, .78, .7); mem.emissiveIntensity = 0;
  yield; add(r.mem, mem, 'membrane'); const rim = std({ side: THREE.DoubleSide, transparent: true, opacity: .78, roughness: .3 }); add(r.rim, rim, 'translucent-ring'); add(r.steel, std({ metalness: .3, roughness: .5, side: THREE.DoubleSide }), 'steel');
  const b = yield* bowl(THREE, near), seat = std({ map: near ? texture(THREE, seatCanvas(), 2, 1) : null, side: THREE.DoubleSide }), conc = std({ side: THREE.DoubleSide }), glass = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  yield; add(b.seats, seat, 'seats', 'bowl'); add(b.conc, conc, 'concrete', 'bowl'); add(b.glow, glass, 'skyboxes');
  const c = base(THREE, near); add(c.m, conc, 'podium'); add(c.glow, glass, 'gates');
  const run = add(new THREE.PlaneGeometry(122, 85).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2f6e2a, roughness: 1 }), 'run-off', 'bowl'); run.position.y = -.08; // clipped by the bowl wall
  const turf = new THREE.MeshStandardMaterial({ map: texture(THREE, pitchCanvas()), roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), pitch = add(new THREE.PlaneGeometry(105, 68).rotateX(-Math.PI / 2), turf, 'pitch', 'bowl'); pitch.position.y = .02;
  yield; if (near) { const q = new Mesher(); for (const s of [-1, 1]) { const x = s * 52.5, k = x + s * 2, w = [1, 1, 1]; for (const z of [-3.66, 3.66]) { q.bar([x, 0, z], [x, 2.44, z], .14, w); q.bar([x, 2.44, z], [k, 0, z], .06, w); } q.bar([x, 2.44, -3.66], [x, 2.44, 3.66], .14, w); } add(q.geo(THREE), conc, 'goals'); }
  // floodlights on the inner roof ring
  const L = new Mesher(); for (let i = 0; i < 96; i++) { const p = i / 96 * TAU, a = ring(p, 60, 46, 4, 44.2), e = ring(p + .03, 60, 46, 4, 44.2); L.bar(a, e, .8, [1, 1, 1]); } const flood = new THREE.MeshBasicMaterial({ color: 0x888888 }); add(L.geo(THREE), flood, 'floodlights').castShadow = false;
  const update = ({ night = 0, time = 0 }) => { U.night.value = night; U.time.value = time; back.emissiveIntensity = .16 * night; mem.emissiveIntensity = .1 * night; flood.color.setScalar(.5 + 2.5 * night); glass.color.setScalar(.32 + .6 * night);
    conc.emissive.setRGB(.5, .4, .28); conc.emissiveIntensity = .13 * night; run.material.emissive.setRGB(.1, .3, .08); run.material.emissiveIntensity = .6 * night; turf.emissive.setRGB(.8, .9, .7); turf.emissiveMap = turf.map; turf.emissiveIntensity = 1.0 * night; seat.emissive.setRGB(.5, .05, .05); seat.emissiveIntensity = .55 * night; };
  update({}); return { group: g, update };
}
export { ring, evenAngles, Mesher, pitchCanvas, seatCanvas };   // stades.js uses them too
export const triangles = g => { let n = 0; g.traverse(o => { if (o.geometry) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; };
