// The ground round the hospitals. From afar: the squares of web/streets painted into one picture over the satellite photo, which still shows a building site there.
// Up close: lamps, benches, trees, shrubs, railings, barriers, bus shelters and ambulances from hospitals-things.js, standing on the real slope. streets.js draws the road surface itself.
import * as THREE from 'three';
import { U, LIGHT, flatShadow } from './city.js';
import { state } from './scene.js';
import { ORIGIN, SHRINK } from './geo.js';
import { grab } from './packs.js';
import { Shape } from './vehicles.js';
import { readEarth, earth } from './streets.js';
import { SITES, LAWN, IBNSINA } from './hospitals-far.js';
import { THINGS } from './hospitals-things.js';

const PI = Math.PI, M0 = 6378137, hash = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
const lonlat = (x, y) => { const X = x / SHRINK + ORIGIN[0] / 180 * PI * M0, Y = y / SHRINK + Math.log(Math.tan(PI / 4 + ORIGIN[1] * PI / 360)) * M0; return [X / M0 * 180 / PI, (2 * Math.atan(Math.exp(Y / M0)) - PI / 2) * 180 / PI]; };

// --- from afar. squares: x0, y0, x1, y1 of web/streets
const PICTURES = [{ id: 'univ', sq: [-9, -16, -6, -13] }, { id: 'zaid', sq: [-13, -17, -11, -15] }, { id: 'moulay', sq: [-11, -5, -9, -3] }];
const KIND = ['#5c6064', '#8f8c84', '#a9a399', '#5f7a3a', '#b7a37f', '#8a8378', '#3f7484', '#a98d66'];
async function picture(map, { id, sq: [x0, y0, x1, y1] }, light) {
  const ix = await (await grab('streets/index.json')).json(), has = new Set(ix.has.map(h => h.join('_'))), T = ix.tile, k = light ? 1.1 : 1.9, W = (x1 - x0 + 1) * T, H = (y1 - y0 + 1) * T, want = []; for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) if (has.has(i + '_' + j)) want.push([i, j]); if (!want.length) return;
  const c = document.createElement('canvas'); c.width = W * k; c.height = H * k; const g = c.getContext('2d'), P = KIND.map(() => new Path2D()), px = (x, y) => [(x - x0 * T) * k, (H - y + y0 * T) * k], zebra = [], cars = [], files = await Promise.all(want.map(async ([i, j]) => (await grab(`streets/${i}_${j}.json?e=${ix.v || 0}`)).json()));
  for (const [n_, [i, j]] of want.entries()) {
    const D = files[n_], at = (x, y) => px(x * ix.unit + i * T, y * ix.unit + j * T);
    for (const [kind, , dx, dy, di] of D.g) { let x = 0, y = 0, q = 0; const V = dx.map((v, n) => at(x += v, y += dy[n])), p = P[kind]; for (let n = 0; n < di.length; n += 3) { const a = V[q += di[n]], b = V[q += di[n + 1]], d = V[q += di[n + 2]]; p.moveTo(...a); p.lineTo(...b); p.lineTo(...d); p.closePath(); } }
    for (const m of D.m) zebra.push([m[0], at(m[1], m[2]), at(m[3], m[4]), m[5] / 100]); for (const [x, y, a] of D.c) cars.push([...at(x, y), a]); if (n_ % 4 === 3) await new Promise(r => setTimeout(r));
  }
  // the hospital models bring their own ground when you are near: until then, lawn and paving stand in for it
  const base = (poly, at, col) => { g.globalCompositeOperation = 'source-over'; const p = new Path2D(), [X, Y] = local(at); poly.forEach((q, n) => { const v = px(X + q[0], Y + q[1]); n ? p.lineTo(...v) : p.moveTo(...v); }); p.closePath(); g.fillStyle = g.strokeStyle = col; g.fill(p); g.lineWidth = 3 * k; g.stroke(p); }, C = Math.cos(IBNSINA.turn), S = Math.sin(IBNSINA.turn);
  if (id === 'univ') base(LAWN.map(([x, v]) => [x * C - v * S, x * S + v * C]), SITES[0].at, KIND[3]);
  const fill = L => { g.globalCompositeOperation = 'source-over'; for (const n of L) { g.fillStyle = KIND[n]; g.fill(P[n]); } g.globalCompositeOperation = 'source-atop'; };
  fill([7, 3]);
  for (let n = 0; n < W * H / 2600; n++) { const x = hash(n + .11) * c.width, y = hash(n + .37) * c.height, r = (9 + 22 * hash(n + .53)) * k, q = g.createRadialGradient(x, y, 0, x, y, r), a = n % 2 ? '150,140,70' : '40,70,20'; q.addColorStop(0, `rgba(${a},.17)`); q.addColorStop(1, `rgba(${a},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  if (id === 'univ') base(SITES[1].poly, SITES[1].at, KIND[2]); fill([4, 2, 5, 1, 0, 6]);
  for (let n = 0; n < W * H / 90; n++) { const r = hash(n), s = (1 + 5 * hash(n + .3)) * k; g.fillStyle = n % 2 ? `rgba(20,24,10,${.03 + r * .05})` : `rgba(255,250,225,${.02 + r * .05})`; g.beginPath(); g.arc(hash(n + .7) * c.width, hash(n + .9) * c.height, s, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(236,236,230,.75)'; for (const [t, a, b, w] of zebra) { g.lineWidth = Math.max(.7, w * k * (t === 2 ? .55 : 1)); g.setLineDash(t === 1 ? [3 * k, 4.5 * k] : t === 2 ? [] : []); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }
  cars.forEach(([x, y, a], n) => { g.save(); g.translate(x, y); g.rotate(-a * PI / 180); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(-2 * k, -.7 * k, 4.6 * k, 2.1 * k); g.fillStyle = ['#e9e9e4', '#b9bdc0', '#3b4147', '#7c2222', '#f0f0ec', '#2d4a72'][n * 7 % 6]; g.fillRect(-2.1 * k, -.9 * k, 4.2 * k, 1.8 * k); g.fillStyle = '#20262b'; g.fillRect(-1.1 * k, -.7 * k, 2 * k, 1.4 * k); g.restore(); });
  // its outer edge melts into the photo
  g.globalCompositeOperation = 'destination-out'; const e = 26 * k; for (const [a, b, d, f] of [[0, 0, e, 0], [c.width, 0, c.width - e, 0], [0, 0, 0, e], [0, c.height, 0, c.height - e]]) { const q = g.createLinearGradient(a, b, d, f); q.addColorStop(0, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, c.width, c.height); }
  const B = [x0 * T, y0 * T, x0 * T + W, y0 * T + H], name = 'ground-' + id; map.addSource(name, { type: 'canvas', canvas: c, animate: false, coordinates: [lonlat(B[0], B[3]), lonlat(B[2], B[3]), lonlat(B[2], B[1]), lonlat(B[0], B[1])] });
  const L = map.getStyle().layers, next = L[L.findLastIndex(l => l.type === 'raster') + 1]?.id; map.addLayer({ id: name, type: 'raster', source: name, minzoom: 14, layout: { visibility: map.getLayoutProperty('sat', 'visibility') || 'visible' }, paint: { 'raster-fade-duration': 0, 'raster-opacity': ['interpolate', ['linear'], ['zoom'], 14, 0, 14.5, 1] } }, next);
  for (const p of ['raster-brightness-max', 'raster-saturation', 'raster-contrast']) { const v = map.getPaintProperty('sat', p); if (v !== undefined) map.setPaintProperty(name, p, v); }
  for (const f of ['setPaintProperty', 'setLayoutProperty']) { const set = map[f].bind(map); map[f] = (l, q, v, ...o) => { if (l === 'sat' && q !== 'raster-opacity') set(name, q, v, ...o); return set(l, q, v, ...o); }; }
}
const local = ([lo, la]) => [(lo - ORIGIN[0]) / 180 * PI * M0 * SHRINK, (Math.log(Math.tan(PI / 4 + la * PI / 360)) - Math.log(Math.tan(PI / 4 + ORIGIN[1] * PI / 360))) * M0 * SHRINK];

// --- up close. x along the thing, z up; a tint's fourth number: 1 plain, 2 takes the colour of each piece, 3 shines at night, 4 blue light
const c = (h, a = 1) => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255].slice(0, 3).concat(a), tinted = (s, n, a) => { for (let i = n + 3; i < s.t.length; i += 4) s.t[i] = a; };
const box = (s, l, w, h, x, y, z, col, a = 1) => { const n = s.t.length; s.box(l, w, h, x, y, z + h / 2, c(col).slice(0, 3)); tinted(s, n, a); }, tube = (s, r0, r1, h, x, y, z, col, k = 8, a = 1) => { const n = s.t.length, g = new THREE.CylinderGeometry(r1, r0, h, k); g.rotateX(PI / 2); s.add(g, x, y, z + h / 2, c(col).slice(0, 3)); tinted(s, n, a); };
const MAKE = {
  lamp: s => { tube(s, .13, .13, .5, 0, 0, -.3, 0x3d4448); tube(s, .07, .045, 4.9, 0, 0, .1, 0x4a5257); box(s, 1.1, .07, .07, .45, 0, 4.9, 0x4a5257); box(s, .62, .26, .09, .85, 0, 4.84, 0x3d4448); box(s, .5, .2, .03, .85, 0, 4.81, 0xffe3b4, 3); },
  bench: s => { for (const y of [-.72, .72]) { box(s, .46, .08, .42, 0, y, 0, 0xb9b3a7); box(s, .07, .07, .46, -.2, y, .42, 0x4a5257); } for (const x of [-.15, .01, .17]) box(s, .13, 1.8, .045, x, 0, .42, 0x8a5f3c); for (const z of [.58, .74]) box(s, .04, 1.8, .11, -.23, 0, z, 0x8a5f3c); },
  shrub: s => { for (const [x, y, z, r] of [[0, 0, .5, .62], [.34, .2, .36, .44], [-.3, -.22, .38, .46]]) { const n = s.t.length; s.add(new THREE.IcosahedronGeometry(r, 1).scale(1, 1, .85), x, y, z, [.3, .42, .18]); tinted(s, n, 2); } },
  rail: s => { box(s, 1, .24, .55, 0, 0, -.1, 0xe7e1d3); box(s, 1, .3, .06, 0, 0, .45, 0xf2eee4); for (const z of [.62, 1.62]) box(s, 1, .045, .045, 0, 0, z, 0x38423f); for (let i = 0; i < 16; i++) box(s, .0095, .022, 1.2, (i + .5) / 16 - .5, 0, .5, 0x38423f); },
  post: s => { box(s, .34, .34, 1.95, 0, 0, -.2, 0xefe9dc); box(s, .44, .44, .09, 0, 0, 1.75, 0xf6f3ea); },
  barrier: s => { box(s, .34, .34, 1.05, 0, -2.9, 0, 0xd9dcdc); for (let i = 0; i < 8; i++) box(s, .07, .68, .1, 0, -2.6 + i * .68 + .34, .95, i % 2 ? 0xc8322b : 0xf4f4f0); box(s, .1, .1, .95, 0, 2.95, 0, 0x8d9599); box(s, 1.7, 1.7, .16, 0, -4.6, 0, 0xc9c4b8); box(s, 1.5, 1.5, .95, 0, -4.6, .16, 0xf1eee6); box(s, 1.46, 1.46, 1.1, 0, -4.6, 1.1, 0x35505f, 3); box(s, 2, 2, .14, 0, -4.6, 2.2, 0xe7e2d6); for (const x of [-.72, .72]) for (const y of [-5.32, -3.88]) box(s, .09, .09, 1.15, x, y, 1.08, 0xf1eee6); },
  gate: s => { for (const y of [-3.4, 3.4]) { box(s, .5, .5, 2.5, 0, y, -.1, 0xefe9dc); box(s, .62, .62, .1, 0, y, 2.4, 0xf6f3ea); box(s, 3, .05, .06, 1.6, y, .25, 0x38423f); box(s, 3, .05, .06, 1.6, y, 1.95, 0x38423f); for (let i = 0; i < 14; i++) box(s, .025, .03, 1.7, .25 + i * .21, y, .25, 0x38423f); } },
  shelter: s => { box(s, 4.4, 1.7, .08, 0, 0, 2.45, 0x2f5d8c); for (const x of [-2, 0, 2]) box(s, .08, .08, 2.45, x, -.7, 0, 0x59636a); for (const x of [-1, 1]) box(s, 1.86, .03, 1.75, x, -.7, .45, 0x9fb9c4); box(s, .05, 1.2, 1.9, 2.05, -.1, .35, 0xe9edee, 3); box(s, 3.4, .4, .06, -.2, -.35, .46, 0x8a5f3c); for (const x of [-1.5, 1.1]) box(s, .08, .3, .46, x, -.35, 0, 0x59636a); tube(s, .04, .04, 2.9, -2.9, .5, 0, 0x8d9599); box(s, .5, .04, .5, -2.9, .5, 2.55, 0x1d5fa8); },
  ambulance: s => { const w = .98, y = [[1, 0], [1.02, .4], [1, .8], [.9, 1]], ring = [...y, ...y.slice().reverse().map(([a, b]) => [-a, b])]; const n = s.t.length; s.skin([[-2.75, w * .97, .36, 2.5], [-2.65, w, .3, 2.56], [1, w, .3, 2.56], [1.75, w * .97, .3, 2.0], [2.05, w * .95, .3, 1.32], [2.7, w * .9, .36, 1.08]], ring); for (let i = n; i < s.t.length; i += 4) { s.t[i] = s.t[i + 1] = .95; s.t[i + 2] = .94; s.t[i + 3] = 1; }
    for (const q of [-1, 1]) { box(s, 4.6, .02, .26, -.3, q * 1.0, 1.02, 0xc92a22); box(s, 1, .02, .62, 1, q * 1.0, 1.42, 0x1b2226); box(s, 1.1, .02, .6, -1.6, q * .995, 1.5, 0x59646b); box(s, .5, .022, .14, -.35, q * 1.0, 1.75, 0xc92a22); box(s, .14, .022, .5, -.35, q * 1.0, 1.57, 0xc92a22); for (const x of [-1.75, 1.7]) { const g = new THREE.CylinderGeometry(.35, .35, .24, 16); s.add(g, x, q * .86, .35, [.07, .07, .075]); s.add(new THREE.CylinderGeometry(.2, .2, .25, 12), x, q * .865, .35, [.6, .61, .62]); } }
    const r = s.t.length; s.bar([1.72, 0, 2.02], [2.02, 0, 1.4], 1.5, [.1, .13, .15]); s.t.length = r; s.p.length = s.n.length = r / 4 * 3; box(s, .34, 1.5, .16, .6, 0, 2.55, 0x2b62d8, 4); box(s, .04, 1.5, .16, 2.69, 0, .78, 0x20262a); for (const q of [-.66, .66]) box(s, .05, .34, .16, 2.69, q, .84, 0xf3f3ec, 3); box(s, .03, .9, .5, -2.76, 0, 1.5, 0x39454c); },
};
const MAT = () => new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: `attribute vec4 tint; varying vec3 w,n; varying vec4 k; varying vec3 paint; void main(){ k=tint; paint=vec3(1.);
  #ifdef USE_INSTANCING_COLOR
  paint=instanceColor;
  #endif
  vec4 p=instanceMatrix*vec4(position,1.); n=mat3(instanceMatrix)*normal; w=p.xyz; gl_Position=projectionMatrix*p; }`, fragmentShader: LIGHT + `varying vec3 w,n; varying vec4 k; varying vec3 paint; void main(){ vec3 N=normalize(n),V=normalize(w-eye); if(dot(N,V)>0.) N=-N; vec3 c=k.a>1.5&&k.a<2.5?paint:k.rgb; if(k.a>1.5&&k.a<2.5) c*=.72+.5*h3(floor(w*9.)); vec3 o=shadeit(c,N,.9)+c*street(w,N); if(k.a>2.5) o+=(k.a>3.5?vec3(.15,.3,1.):c*vec3(1.25,1.05,.8))*night*(k.a>3.5?.5:1.); gl_FragColor=vec4(air(o,w),1.); }` });
const CAST = () => { const m = flatShadow(); m.vertexShader = 'uniform vec2 slope; uniform vec3 eye; varying float d; void main(){ vec4 p=instanceMatrix*vec4(position,1.); float b=instanceMatrix[3].z,h=max(0.,p.z-b); vec3 w=vec3(p.xy+slope*h,b+.03); d=length(w-eye); if(w.z>eye.z){ gl_Position=vec4(0.,0.,2.,1.); return; } w+=normalize(eye-w)*min(2.4,.03*d+.12); gl_Position=projectionMatrix*vec4(w,1.); }'; return m; };
const POOL = () => new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'uniform vec3 eye; varying vec2 q; varying vec3 w; void main(){ q=position.xy; w=(instanceMatrix*vec4(position,1.)).xyz; vec3 p=w+normalize(eye-w)*min(3.,.03*length(w-eye)+.1); gl_Position=projectionMatrix*vec4(p,1.); }', fragmentShader: LIGHT + 'varying vec2 q; varying vec3 w; void main(){ float r=dot(q,q); if(r>1.||night<.05) discard; gl_FragColor=vec4(vec3(1.,.78,.48)*.34*pow(1.-r,2.)*night*exp(-pow(length(w-eye)/far,1.6)),1.); }' });
const LEAF = [[.33, .45, .18], [.24, .37, .15], [.46, .52, .24], [.55, .30, .42]];

export function start(city, level) {
  const map = city.map, mats = {}, sets = [], light = city.q.light; let shapes = null, asked = {};
  const geo = () => shapes ||= Object.fromEntries(Object.entries(MAKE).map(([k, f]) => { const s = new Shape(); f(s); return [k, s.done()]; }));
  async function furnish(id) {
    const D = THINGS[id], all = [...D.lamps.filter((_, i) => i % 3 < 2)], X = [], Y = []; for (let i = 0; i < D.trees.length; i += 4) { X.push(D.trees[i]); Y.push(D.trees[i + 1]); } for (const r of D.rails) for (let i = 0; i < r.length; i += 2) { X.push(r[i]); Y.push(r[i + 1]); } for (let i = 0; i < D.lamps.length; i += 3) { X.push(D.lamps[i]); Y.push(D.lamps[i + 1]); }
    const lo = L => L.reduce((a, b) => Math.min(a, b)) / 10, hi = L => L.reduce((a, b) => Math.max(a, b)) / 10, b = [lo(X) - 30, lo(Y) - 30, hi(X) + 30, hi(Y) + 30]; if (!await readEarth(level, ...b)) throw new Error('no relief');
    const S = geo(), g = new THREE.Group(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), O = new THREE.Vector3(), M = new THREE.Matrix4(), rows = (L, n) => { const o = []; for (let i = 0; i < L.length; i += n) o.push(L.slice(i, i + n)); return o; };
    const put = (kind, list, cast, paint) => { if (!list.length) return; const m = new THREE.InstancedMesh(S[kind], mats.solid ||= MAT(), list.length); list.forEach(([x, y, a, sx = 1, sz = sx, tilt = 0, up = .19], i) => { m.setMatrixAt(i, M.compose(V.set(x, y, earth(x, y) + up), Q.setFromEuler(E.set(0, tilt, a, 'ZYX')), O.set(sx, sz === sx ? sx : 1, sz))); if (paint) m.setColorAt(i, paint(i)); }); m.frustumCulled = false; m.matrixAutoUpdate = false; m.userData.kind = kind; g.add(m); if (cast) { const s = new THREE.InstancedMesh(S[kind], mats.cast ||= CAST(), list.length); s.instanceMatrix = m.instanceMatrix; s.frustumCulled = false; s.matrixAutoUpdate = false; s.renderOrder = -.5; s.userData.shadow = true; g.add(s); } return m; };
    const at3 = L => rows(L, 3).map(([x, y, a]) => [x / 10, y / 10, a / 100]), lamps = at3(D.lamps), C = new THREE.Color();
    put('lamp', lamps, true); put('bench', at3(D.benches), true); put('ambulance', at3(D.cars).map(r => [...r, 1, 1, 0, .06]), true); put('shelter', at3(D.stops), true); const bars = rows(D.bars, 4).map(([x, y, a, k]) => [x / 10, y / 10, a / 100, 1, 1, 0, .06, k]); put('barrier', bars.filter(r => !r[7]), true); put('gate', bars.filter(r => r[7]), true);
    const sh = rows(D.shrubs, 4); put('shrub', (light ? sh.filter((_, i) => i % 2) : sh).map(([x, y, s, k], i) => [x / 10, y / 10, hash(i) * 6, s / 100 * (k === 3 ? .8 : 1.25)]), false, i => C.setRGB(...LEAF[sh[light ? i * 2 + 1 : i][3]]));
    const panels = [], posts = []; for (const r of D.rails) for (let i = 0; i + 3 < r.length; i += 2) { const [x, y, u, v] = r.slice(i, i + 4).map(q => q / 10), L = Math.hypot(u - x, v - y), n = Math.max(1, Math.round(L / 3)), a = Math.atan2(v - y, u - x); posts.push([x, y, a]); for (let j = 0; j < n; j++) { const t = (j + .5) / n, px = x + (u - x) * t, py = y + (v - y) * t, h = L / n / 2, dx = Math.cos(a) * h, dy = Math.sin(a) * h; panels.push([px, py, a, L / n, 1, -Math.atan2(earth(px + dx, py + dy) - earth(px - dx, py - dy), 2 * h)]); if (j % 3 === 2) posts.push([x + (u - x) * (j + 1) / n, y + (v - y) * (j + 1) / n, a]); } if (i + 5 > r.length) posts.push([u, v, a]); }
    put('rail', panels, !light); put('post', posts, false);
    const pool = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 24), mats.pool ||= POOL(), lamps.length); lamps.forEach(([x, y, a], i) => { const X = x + Math.cos(a) * .9, Y = y + Math.sin(a) * .9; pool.setMatrixAt(i, M.compose(V.set(X, Y, earth(X, Y) + .3), Q.identity(), O.set(7.5, 7.5, 1))); }); pool.frustumCulled = false; pool.userData.pool = true; pool.renderOrder = 2; g.add(pool);
    // the map's own trees, at new places
    const T = [...rows(D.trees, 4), ...rows(D.high, 4).map(r => [...r, IBNSINA.z])].sort((p, q) => (p[3] === 1) - (q[3] === 1)), n = T.length, leafy = T.filter(t => t[3] !== 1).length, A = new Float32Array(n * 4), K = new Float32Array(n * 2); let low = 1e9, top = 0; T.forEach(([x, y, h, k, flat], i) => { x /= 10; y /= 10; h /= 100; const z = flat || earth(x, y); A.set([x, y, z, k === 2 ? h * 1.35 : k === 1 ? h * 1.15 : h], i * 4); K.set([k === 3 ? h * .28 : k === 2 ? h * .8 : k === 1 ? 5.2 : h * .85, k], i * 2); low = Math.min(low, z); top = Math.max(top, z + 14); });
    if (n) { const grow = () => city.woods ? city.woods.grow((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, low, top, A, K, leafy, n, Math.hypot(b[2] - b[0], b[3] - b[1]) / 2) || (city.woods.dirty = true) : setTimeout(grow, 2000); grow(); }
    g.visible = false; city.scene.add(g); const r = Math.hypot(b[2] - b[0], b[3] - b[1]) / 2; sets.push({ g, x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, r, ball: new THREE.Sphere(new THREE.Vector3((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, (low + top) / 2 || 40), r) }); map.triggerRepaint();
  }
  const once = (k, f) => { if (asked[k] > Date.now()) return; asked[k] = Infinity; f().catch(x => { console.warn('grounds', k, x); asked[k] = Date.now() + 15000; }); };
  const spots = Object.entries(THINGS).map(([id, D]) => [id, D.lamps[0] / 10, D.lamps[1] / 10]);
  return { update() {
    const e = city.eye, z = map.getZoom(), shade = city.city.shadows && U.shade.value > .03; if (z < 13.8) { for (const s of sets) s.g.visible = false; return; }
    for (const p of PICTURES) { const [a, b, c_, d] = p.sq; if (Math.hypot(Math.max(0, a * 320 - e.x, e.x - c_ * 320 - 320), Math.max(0, b * 320 - e.y, e.y - d * 320 - 320)) < 1500) once('p' + p.id, () => picture(map, p, light)); }
    for (const [id, x, y] of spots) if (Math.hypot(x - e.x, y - e.y) < 1300) once(id, () => furnish(id));
    for (const s of sets) { const d = Math.max(0, Math.hypot(s.x - e.x, s.y - e.y, e.z - s.ball.center.z) - s.r), on = d < (light ? 420 : 900) && city.frustum.intersectsSphere(s.ball); s.g.visible = on; if (on) for (const o of s.g.children) o.visible = o.userData.shadow ? shade && d < 350 : o.userData.pool ? state.night > .05 : d < ({ bench: 350, shrub: 450, post: 600, rail: 600 }[o.userData.kind] || 900); }
  } };
}
