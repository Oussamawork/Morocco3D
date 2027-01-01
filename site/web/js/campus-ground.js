// The grounds of the campuses: lawns, courts, paths, pitches and car parks, laid on the real relief. Fetched by faculties.js when someone comes near one.
// From OpenStreetMap: campus outlines, drives, paths, lawns, pitches, car parks. From the map's own photo: where the rest is green, paved or bare (squares of 4 m).
// Drawn in, not mapped: the paved strip along the houses, lines and bays, the edge along the campus, parked cars.
import * as THREE from 'three';
import { U, LIGHT } from './city.js';
import { earth, readEarth } from './streets.js';
import { level } from './closeups.js';
import { Slices } from './slices.js';
import { GROUND } from './campus-plan.js';
import { PLAN } from './faculties-plan.js';

const hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const pairs = (l, k = .5) => Array.from({ length: l.length / 2 }, (_, i) => [l[i * 2] * k, l[i * 2 + 1] * k]);
const inside = (p, x, y) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
// plain numbers as in the GROUND shader of streets.js, so that both look alike where they meet
const C = { bare: [172, 148, 114], green: [98, 112, 56], paved: [172, 163, 147], wood: [76, 86, 46], lawn: [92, 114, 52], road: [84, 84, 86], path: [190, 176, 152], square: [184, 170, 147], kerb: '#c2bbad', line: 'rgba(240,240,234,.9)' }, css = c => `rgb(${c})`;
// the smallest turned rectangle round a pitch: middle, direction of the long side, length, width
function fit(p) { let best = null; p.forEach((a, i) => { const b = p[(i + 1) % p.length], t = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(t), s = Math.sin(t), u = p.map(q => q[0] * c + q[1] * s), v = p.map(q => q[1] * c - q[0] * s), x0 = Math.min(...u), x1 = Math.max(...u), y0 = Math.min(...v), y1 = Math.max(...v), A = (x1 - x0) * (y1 - y0); if (!best || A < best.A) { const m = (x0 + x1) / 2, n = (y0 + y1) / 2, turn = x1 - x0 < y1 - y0; best = { A, x: m * c - n * s, y: m * s + n * c, a: t + (turn ? Math.PI / 2 : 0), L: Math.max(x1 - x0, y1 - y0), W: Math.min(x1 - x0, y1 - y0) }; } }); return best; }

// seen from above into one picture; east is right, north is up
function* paint(id, size) {
  yield; const G = GROUND[id], rings = G.a.map(r => pairs(r)), all = rings.flat(), M = 5, x0 = Math.min(...all.map(p => p[0])) - M, x1 = Math.max(...all.map(p => p[0])) + M, y0 = Math.min(...all.map(p => p[1])) - M, y1 = Math.max(...all.map(p => p[1])) + M, k = Math.min(size / (x1 - x0), size / (y1 - y0), 6);
  yield; const c = document.createElement('canvas'); yield; c.width = Math.ceil((x1 - x0) * k); yield; c.height = Math.ceil((y1 - y0) * k); yield; const g = c.getContext('2d'), cars = [], path = (p, shut = true) => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); if (shut) g.closePath(); }, fill = (p, col) => { path(p); g.fillStyle = col; g.fill(); }, line = (p, w, col, shut = false) => { path(p, shut); g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
  const field = () => { g.setTransform(k, 0, 0, -k, -x0 * k, y1 * k); g.lineJoin = g.lineCap = 'round'; }; yield; field();
  // only the campus, half a metre over its edge
  yield; g.fillStyle = css(C.paved); yield; g.strokeStyle = css(C.paved); yield; g.lineWidth = 1; yield; for (const r of rings) { yield; path(r); g.fill(); g.stroke(); } yield; g.globalCompositeOperation = 'source-atop';
  // green, paved and bare ground from the squares, with soft borders: twice a metre, the strongest of the four squares around
  yield; { yield; const [mx, my, w, h, s] = G.m, V = new Uint8Array(w * h); let n = 0; yield; for (const [, ch, r] of s.matchAll(/([.gp])(\d*)/g)) { V.fill('.gp'.indexOf(ch), n, n + (+r || 1)); n += +r || 1; }
    yield; const f = 2, W = Math.ceil((x1 - x0) * f), H = Math.ceil((y1 - y0) * f), im = new ImageData(W, H), T = [C.bare, C.green, C.paved], S = [0, 0, 0], at = (i, j) => V[Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))]; yield; for (let j = 0; j < H; j++) { if (!(j % 24)) yield; for (let i = 0; i < W; i++) { const x = x0 + i / f, y = y1 - j / f, q = .9 * Math.sin(x * .7 + y * .23) + .7 * Math.sin(y * .9 - x * .31), u = (x + q - mx / 2) / 4 - .5, v = (y - q - my / 2) / 4 - .5, a = Math.floor(u), b = Math.floor(v), p = u - a, r = v - b; S[0] = S[1] = S[2] = 0; S[at(a, b)] += (1 - p) * (1 - r); S[at(a + 1, b)] += p * (1 - r); S[at(a, b + 1)] += (1 - p) * r; S[at(a + 1, b + 1)] += p * r; const t = T[S[1] > S[0] && S[1] >= S[2] ? 1 : S[2] > S[0] ? 2 : 0], o = (j * W + i) * 4; im.data[o] = t[0]; im.data[o + 1] = t[1]; im.data[o + 2] = t[2]; im.data[o + 3] = 255; } }
    yield; const d = document.createElement('canvas'); yield; d.width = W; yield; d.height = H; yield; d.getContext('2d').putImageData(im, 0, 0); yield; g.setTransform(k / f, 0, 0, k / f, 0, 0); yield; g.imageSmoothingQuality = 'high'; yield; g.drawImage(d, 0, 0); yield; field(); }
  yield; const houses = Object.values(PLAN[id].b).map(v => pairs(v.slice(1), 1));
  yield; for (const h of houses) { yield; line(h, 7.4, C.kerb, true); line(h, 7, css(C.paved), true); }
  yield; for (const p of (G.f || []).map(p => pairs(p))) fill(p, css(C.wood));
  yield; for (const p of (G.g || []).map(p => pairs(p))) { yield; fill(p, css(C.lawn)); line(p, .3, C.kerb, true); }
  yield; for (const p of (G.s || []).map(p => pairs(p))) { yield; fill(p, css(C.square)); line(p, .25, C.kerb, true); }
  yield; const L = s => (G[s] || []).map(([w, ...l]) => [w / 2, pairs(l)]), R = L('r'), P = L('w'); yield; for (const [w, p] of P) line(p, w + .4, C.kerb); yield; for (const [w, p] of P) line(p, w, css(C.path)); yield; const K = (G.k || []).map(p => pairs(p));
  yield; for (const p of K) line(p, .5, C.kerb, true); yield; for (const [w, p] of R) line(p, w + .6, C.kerb); yield; for (const p of K) fill(p, css(C.road)); yield; for (const [w, p] of R) line(p, w, css(C.road));
  // bays along the sides of each car park, and some cars in them
  const near = (x, y, d) => R.some(([w, p]) => p.some((a, i) => { const b = p[i + 1]; if (!b) return false; const u = b[0] - a[0], v = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1))); return Math.hypot(a[0] + u * t - x, a[1] + v * t - y) < w / 2 + d; })), built = (x, y) => houses.some(h => inside(h, x, y));
  yield; for (const [n, p] of K.entries()) { yield; const area = p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + (a[0] * b[1] - b[0] * a[1]) / 2; }, 0), o = area > 0 ? 1 : -1; p.forEach((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, nx = -uy * o, ny = ux * o, m = Math.floor((l - 5) / 2.5); for (let j = 0; j < m; j++) { const s = (l - m * 2.5) / 2 + j * 2.5, X = a[0] + ux * (s + 1.25) + nx * 2.7, Y = a[1] + uy * (s + 1.25) + ny * 2.7; if (!inside(p, X + nx * 2.4, Y + ny * 2.4) || near(X, Y, 1) || built(X, Y)) continue; for (const q of [0, 2.5]) line([[a[0] + ux * (s + q) + nx * .3, a[1] + uy * (s + q) + ny * .3], [a[0] + ux * (s + q) + nx * 5, a[1] + uy * (s + q) + ny * 5]], .12, C.line); if (hash(j + n * 31, i) < .58) cars.push([X, Y, Math.atan2(ny, nx) + (hash(j, i + 7) < .5 ? Math.PI : 0), hash(j * 3 + n, i)]); } }); }
  // drives with parking on both sides, as in the long car parks that are mapped only as lanes
  yield; if (!K.length || id === 'med') for (const [w, p] of R.filter(r => r[0] === 5)) p.forEach((a, i) => { const b = p[i + 1]; if (!b) return; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 20) return; const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l; for (const s of [-1, 1]) for (let d = 5; d < l - 5; d += 2.5) { const X = a[0] + ux * d - uy * s * 5.1, Y = a[1] + uy * d + ux * s * 5.1; if (near(X, Y, 1.5) || built(X, Y)) continue; line([[X - ux * 1.25 + uy * s * 2.5, Y - uy * 1.25 - ux * s * 2.5], [X - ux * 1.25 - uy * s * 2.4, Y - uy * 1.25 + ux * s * 2.4]], .12, C.line); if (hash(d, i + s) < .55) cars.push([X, Y, Math.atan2(ux * s, -uy * s), hash(d * 1.7, i)]); } });
  // pitches: sport, surface, outline
  yield; for (const [sport, top, ...l] of G.p || []) { yield; const p = pairs(l), F = fit(p), col = [[[92, 132, 58], [140, 140, 138], [202, 170, 122]], [[92, 132, 58], [150, 92, 76], [202, 170, 122]], [[92, 132, 58], [96, 124, 140], [214, 184, 134]], [[78, 122, 78], [84, 122, 96], [176, 96, 62]], [[92, 128, 60], [134, 134, 132], [198, 168, 124]], [[92, 132, 58], [170, 140, 100], [196, 158, 108]]][sport][top];
    fill(p, css(col)); line(p, .3, C.kerb, true); g.save(); g.translate(F.x, F.y); g.rotate(F.a); g.lineCap = 'butt'; const box = (x, y, w, h) => { g.strokeRect(x - w / 2, y - h / 2, w, h); }, ring = (x, y, r, a = 0, b = Math.PI * 2) => { g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); }; let A = F.L - 3, B = F.W - 3; g.strokeStyle = C.line; g.lineWidth = .18;
    if (sport === 5) { // the big sports ground: a track of beaten earth round a field
      const r = B / 2, s = A / 2 - r; for (const d of [0, 7]) { g.beginPath(); g.arc(s, 0, r - d, -Math.PI / 2, Math.PI / 2); g.arc(-s, 0, r - d, Math.PI / 2, Math.PI * 1.5); g.closePath(); if (d) { g.fillStyle = css([196, 166, 122]); g.fill(); } else { g.fillStyle = css([172, 128, 92]); g.fill(); } g.stroke(); } A = Math.min(100, s * 2 + 6); B = B - 22; }
    if (sport === 0 || sport === 5) { if (top === 0) for (let i = 0; i < 12; i += 2) { g.fillStyle = 'rgba(40,70,20,.14)'; g.fillRect(-A / 2 + i * A / 12, -B / 2, A / 12, B); } g.lineWidth = .22; const q = A / 105; box(0, 0, A, B); g.beginPath(); g.moveTo(0, -B / 2); g.lineTo(0, B / 2); g.stroke(); ring(0, 0, 9.15 * q); for (const s of [-1, 1]) { box(s * (A / 2 - 8.25 * q), 0, 16.5 * q, 40.3 * q); box(s * (A / 2 - 2.75 * q), 0, 5.5 * q, 18.3 * q); } }
    else if (sport === 2) { const a = Math.min(A, 18), b = Math.min(B, 9); g.fillStyle = 'rgba(190,110,70,.55)'; g.fillRect(-a / 2, -b / 2, a, b); box(0, 0, a, b); for (const x of [-a / 6, 0, a / 6]) { g.beginPath(); g.moveTo(x, -b / 2); g.lineTo(x, b / 2); g.stroke(); } }
    else if (sport === 3) { const a = Math.min(A, 23.8), b = Math.min(B, 11); box(0, 0, a, b); box(0, 0, a, b * .75); box(0, 0, a * .54, b * .75); g.beginPath(); g.moveTo(-a * .27, 0); g.lineTo(a * .27, 0); g.stroke(); }
    else { const a = Math.min(A, 28), b = Math.min(B, 15); if (top) { g.fillStyle = 'rgba(60,98,120,.55)'; g.fillRect(-a / 2, -b / 2, a, b); } box(0, 0, a, b); ring(0, 0, 1.8); g.beginPath(); g.moveTo(0, -b / 2); g.lineTo(0, b / 2); g.stroke(); for (const s of [-1, 1]) { box(s * (a / 2 - 2.9), 0, 5.8, 4.9); ring(s * (a / 2 - 1.6), 0, Math.min(6.75, b * .45), s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2); } }
    g.restore(); g.lineCap = 'round'; }
  // the edge of the campus: a low wall's foot, open where a drive comes in
  yield; for (const r of rings) line(r, .5, '#b9b0a0', true); yield; for (const [w, p] of R) line(p, w, css(C.road)); yield; for (const [w, p] of P) line(p, w * .9, css(C.path));
  return { c, x0, x1, y0, y1, cars: cars.filter(q => rings.some(r => inside(r, q[0], q[1]))) };
}

const PULL = 'vec4 pull(vec3 w){ float d=length(w-eye); return projectionMatrix*vec4(w+normalize(eye-w)*min(3.5,(.02*d+.03)*1.2),1.); }';   // a little more than the streets: inside a campus its own ground wins, outside it ends
const surface = map => new THREE.ShaderMaterial({ uniforms: { ...U, map: { value: map } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: `uniform vec3 eye; attribute vec2 at; varying vec2 t; varying vec3 w; ${PULL} void main(){ w=position; t=at; gl_Position=pull(w); }`,
  fragmentShader: LIGHT + `uniform sampler2D map; varying vec2 t; varying vec3 w; float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h3(vec3(i,1.)),h3(vec3(i+vec2(1.,0.),1.)),f.x),mix(h3(vec3(i+vec2(0.,1.),1.)),h3(vec3(i+1.,1.)),f.x),f.y); }
  void main(){ vec4 m=texture2D(map,t); if(m.a<.02) discard; vec3 c=m.rgb; vec2 p=w.xy; float f=max(fwidth(p.x),fwidth(p.y)),fine=1.-smoothstep(.01,.05,f),mid=1.-smoothstep(.08,.5,f),big=vn(p*.05)*.5+vn(p*.19)*.5,spot=mix(.5,vn(p*2.7),mid),grit=mix(.5,h3(vec3(floor(p*50.),2.)),fine);
    float green=smoothstep(.01,.05,c.g-c.r),pale=(1.-green)*smoothstep(.50,.56,c.b); c*=mix(.86+.22*big+.10*(spot-.5)+.16*(grit-.5),.66+.50*big+.34*(spot-.5)+.30*(grit-.5),green); c=mix(c,c*vec3(1.16,1.02,.80),green*smoothstep(.45,.8,vn(p*.08+9.))*.7);
    vec2 q=abs(fract(p/1.2)-.5)*1.2; c*=1.-.10*pale*mid*smoothstep(.57-f,.59,max(q.x,q.y)); vec3 n=vec3(0.,0.,1.); gl_FragColor=vec4(air(shadeit(c,n,1.)+c*street(w,n)*.16,w),m.a); }` });

// the cars come forward with the ground, or the pulled street surface would hide them
const CARV = `uniform vec3 eye; attribute vec3 hue; varying vec3 w,n,k; ${PULL} void main(){ vec4 p=instanceMatrix*vec4(position,1.); w=p.xyz; n=mat3(instanceMatrix)*normal; k=hue.r>1.5?instanceColor:hue; gl_Position=pull(w); }`, CARF = LIGHT + 'varying vec3 w,n,k; void main(){ vec3 N=normalize(n); gl_FragColor=vec4(air(shadeit(k,N,.9)+k*street(w,N),w),1.); }';
const carBody = () => { const P = [], N = [], H = [], add = (g, h) => { g = g.toNonIndexed(); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) H.push(...h); }, cab = new THREE.BoxGeometry(2.3, 1.5, .52); { const a = cab.attributes.position; for (let i = 0; i < a.count; i++) if (a.getZ(i) > 0) a.setXY(i, a.getX(i) * .72, a.getY(i) * .84); cab.computeVertexNormals(); } add(new THREE.BoxGeometry(4.2, 1.74, .56).translate(0, 0, .6), [2, 2, 2]); add(cab.translate(-.2, 0, 1.12), [.10, .12, .14]); add(new THREE.BoxGeometry(1.6, 1.24, .05).translate(-.2, 0, 1.4), [2, 2, 2]); for (const x of [-1.3, 1.3]) add(new THREE.CylinderGeometry(.32, .32, 1.78, 10).translate(x, 0, .32), [.07, .07, .07]); const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', P], ['normal', N], ['hue', H]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); return g; };
const PAINTS = [0xeeeeea, 0xe5e6e4, 0xeeeeea, 0xb9bdc0, 0xa4aaae, 0x6d7377, 0x3b4147, 0x24282c, 0x1f2a3c, 0x7c2222, 0xc9bfa8, 0x2d4a72];
let car = null, carMat = null;

// lays one campus on the ground; x, y: its point on the map in metres
export async function lay(city, id, x, y) {
  const light = city.q.lod < 1, slices = city.slices ||= new Slices(city), D = await slices.whole(paint(id, light ? 1024 : 2048)); if (!await readEarth(level, x + D.x0, y + D.y0, x + D.x1, y + D.y1)) throw new Error('no heights');
  return slices.whole(spread(city, D, x, y, light));
}
function* spread(city, D, x, y, light) {
  const t = new THREE.CanvasTexture(D.c); t.anisotropy = 8;
  const S = 5, nx = Math.ceil((D.x1 - D.x0) / S), ny = Math.ceil((D.y1 - D.y0) / S), P = [], A = [], I = []; for (let j = 0; j <= ny; j++) { if (!(j % 8)) yield; for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, a = x + D.x0 + (D.x1 - D.x0) * u, b = y + D.y0 + (D.y1 - D.y0) * v; P.push(a, b, earth(a, b) + .2); A.push(u, v); if (i && j) { const q = j * (nx + 1) + i; I.push(q, q - 1, q - nx - 2, q, q - nx - 2, q - nx - 1); } } }
  yield; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('at', new THREE.Float32BufferAttribute(A, 2)); g.setIndex(I); const G = new THREE.Group(), m = new THREE.Mesh(g, surface(t)); m.renderOrder = -4; G.add(m);
  yield; const L = D.cars.filter((_, i) => !light || i % 2 === 0); let cars = null; if (L.length) { car ||= carBody(); carMat ||= new THREE.ShaderMaterial({ uniforms: U, vertexShader: CARV, fragmentShader: CARF }); cars = new THREE.InstancedMesh(car, carMat, L.length); const M = new THREE.Matrix4(), c = new THREE.Color(); L.forEach(([a, b, r, s], i) => { M.makeRotationZ(r).setPosition(x + a, y + b, earth(x + a, y + b) + .2); cars.setMatrixAt(i, M); cars.setColorAt(i, c.set(PAINTS[Math.floor(s * 997) % PAINTS.length])); }); G.add(cars); }
  G.traverse(o => { o.frustumCulled = false; o.matrixAutoUpdate = false; }); city.scene.add(G); return { G, cars };
}
