// People on the busiest places, near the visitor only. Fetched when someone comes close to one of them.
// Everyone here is made up: nobody was counted, filmed or measured, and nobody looks like a real person. Keep them under Illustration in the About text.
// They stay on mapped pavements, lanes and the two open grounds below, and keep clear of houses, parked cars, shop fronts and trees.
import * as THREE from 'three';
import { U, LIGHT, flatShadow } from './city.js';
import { state } from './scene.js';
import { clamp, secOfDay, toLocal } from './geo.js';
import { earth } from './streets.js';
import { columnField } from './hassan.js';
import { AT, TURN } from './parliament-far.js';
import { PLACES, DECKS, KEEP, inPlace } from './people-far.js';
import { world, marinaSite, moleSite, marinaTop } from './marina-far.js';

const TAU = Math.PI * 2, rnd = Math.random, pick = l => l[rnd() * l.length | 0], calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// --- the grounds that the street data leaves open. Hassan: the floor of the model, in its own frame (x to the side, z to the south)
const [HX, HY] = toLocal(-6.82279, 34.02414), HC = Math.cos(.45), HS = Math.sin(.45), HZ = 32.6;
const fromHassan = (x, z) => [HX + x * HC + z * HS, HY + x * HS - z * HC], onHassan = (x, y) => { const u = x - HX, v = y - HY, a = u * HC + v * HS, b = u * HS - v * HC; return a > -70 && a < 70 && b > -12 && b < 232; };
const SAND = [[-868, 1262], [-800, 1254], [-700, 1262], [-640, 1284], [-625, 1312], [-700, 1319], [-868, 1319]];
const [PX, PY] = toLocal(...AT), PC = Math.cos(TURN), PS = Math.sin(TURN);

// --- where one can walk: a picture of half a metre per dot for every street square
const DOT = .5, BUSY = {  // share of the crowd for every second hour of the day
  sight: [0, 0, 0, 0, .1, .7, .8, .9, 1, .3, 0, 0], market: [.02, 0, 0, .04, .25, .7, .9, .9, 1, .8, .25, .06], avenue: [.08, .03, .02, .12, .45, .7, .85, .8, 1, .9, .5, .2], beach: [0, 0, 0, .04, .2, .5, .7, .9, 1, .25, .05, 0], marina: [.08, .02, 0, .04, .2, .45, .7, .7, .9, 1, .7, .3] };
export const busy = (kind, ms) => { const h = secOfDay(ms) / 7200, l = BUSY[kind], i = Math.floor(h) % 12, f = h % 1; return l[i] * (1 - f) + l[(i + 1) % 12] * f; };

// drawn in small steps, a few milliseconds per frame
function* drawMask(city, c, T) {
  const N = T / DOT, can = drawMask.can ||= Object.assign(document.createElement('canvas'), { width: N, height: N }), g = can.getContext('2d', { willReadFrequently: true }), X0 = c.x - T / 2, Y0 = c.y - T / 2, near = (x, y, r) => x > X0 - r && x < X0 + T + r && y > Y0 - r && y < Y0 + T + r;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.setTransform(1 / DOT, 0, 0, 1 / DOT, -X0 / DOT, -Y0 / DOT); g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = .3; g.lineJoin = 'round';
  const { P, K, I } = c.tri; g.beginPath(); for (let i = 0; i < I.length; i += 3) { if (i % 4500 === 4497) { g.fill(); yield; g.beginPath(); } const a = I[i] * 3, b = I[i + 1] * 3, d = I[i + 2] * 3, k = K[I[i] * 2]; if (k !== 2 && k !== 4 && k !== 5 || P[a + 2] < .9) continue; g.moveTo(P[a], P[a + 1]); g.lineTo(P[b], P[b + 1]); g.lineTo(P[d], P[d + 1]); g.closePath(); } g.fill(); yield;
  const poly = p => { g.beginPath(); p.forEach(q => g.lineTo(...q)); g.closePath(); g.fill(); };
  if (near(HX + 40, HY - 90, 160)) { poly([[-66, 15], [66, 15], [66, 172], [-66, 172]].map(p => fromHassan(...p))); g.fillStyle = '#000'; const dot = (x, z, r) => { g.beginPath(); g.arc(...fromHassan(x, z), r, 0, TAU); g.fill(); }; for (const l of columnField()) for (const q of l) dot(q[0], q[2], 1.35); for (const x of [-21, 21]) dot(x, 160, 6.4); for (const x of [-61.1, -34.1, 39.9, 66.9]) for (let z = 19; z < 160; z += 28) dot(x, z + .1, .6); g.fillStyle = '#fff'; }
  if (near(690, 850, 330)) { g.fillStyle = '#000'; poly(marinaSite()); poly(moleSite()); g.fillStyle = '#fff'; poly([[-118, -11], [180, -11], [180, -1.9], [-118, -1.9]].map(world)); }   // the marina's own floor: people keep to the promenade
  if (near(-740, 1290, 140)) poly(SAND); for (const d of DECKS) if (near(...d.poly[0], 300)) poly(d.poly);
  g.fillStyle = g.strokeStyle = '#000'; g.lineWidth = .9;
  for (const t of city.city.tiles.values()) { if (!t.g || Math.hypot(t.org[0] - c.x, t.org[1] - c.y) > 2200) continue; const { B, V, Rr } = t.pick, [ox, oy] = t.org; let q = 0, v = 0; g.beginPath(); for (let b = 0; b < t.n; b++) { if (b % 900 === 899) { g.fill('evenodd'); g.stroke(); yield; g.beginPath(); } for (let r = B[b * 5]; r--; q++) { const n = Rr[q]; if (near(V[v * 2] / 10 + ox, V[v * 2 + 1] / 10 + oy, 90)) { for (let i = 0; i < n; i++) { const x = V[(v + i) * 2] / 10 + ox, y = V[(v + i) * 2 + 1] / 10 + oy; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); } v += n; } } g.fill('evenodd'); g.stroke(); yield; }
  yield; const box = (x, y, a, l, w) => { const C = Math.cos(a), S = Math.sin(a); poly([[-l, -w], [l, -w], [l, w], [-l, w]].map(([u, v]) => [x + u * C - v * S, y + u * S + v * C])); };
  for (const q of c.cars) box(q[0], q[1], q[3], 2.5, 1.25); if (c.fronts) { const [a, s] = c.fronts; for (let i = 0; i < a.length; i += 4) box(a[i], a[i + 1], a[i + 3], s[i] / 2 + .4, s[i + 1] / 2 + .4); }
  for (const w of city.woods?.cells || []) if (near(w.x, w.y, 400)) for (let i = 0; i < w.n; i++) { const k = i * 4; if (near(w.at[k], w.at[k + 1], 1)) { g.beginPath(); g.arc(w.at[k], w.at[k + 1], .7, 0, TAU); g.fill(); } }
  g.lineWidth = 3.4; for (const l of city.wallData?.w || []) if (near(l[0][0], l[0][1], 700)) { g.beginPath(); l.forEach(p => g.lineTo(p[0], p[1])); g.stroke(); }
  if (near(PX, PY, 60)) poly([[-52, -1], [52, -1], [52, 38], [-52, 38]].map(([u, v]) => [PX + u * PC + v * PS, PY + u * PS - v * PC]));   // the Parliament's garden stays empty
  for (const [x, y, r] of [...KEEP, ...(city.keepClear || [])]) if (near(x, y, r)) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  yield; const o = new Uint8Array(N * N); for (let y = 0; y < N; y += 80) { const d = g.getImageData(0, y, N, 80).data, f = y * N; for (let i = 0; i < N * 80; i++) o[f + i] = d[i * 4] > 150 ? 1 : 0; yield; } return o;
}

// --- figures: x ahead, feet on z = 0. part: 0 body, 1 2 legs, 3 4 arms, 5 long skirt. tone: 0 top, 1 below, 2 skin, 3 hair or scarf, 4 shoes, 5 bag
class Figure {
  constructor(q = 1) { this.q = q; this.p = []; this.k = []; this.i = []; }
  // skin through rings: [z, half depth, half width, x, y]
  tube(rows, part, tone, n = 8, a0 = 0, a1 = TAU) {
    if (n > 4) n = Math.max(4, Math.round(n * this.q)); const b = this.p.length / 3, full = a1 - a0 > 6.2, m = full ? n : n + 1; for (const [z, rx, ry, x = 0, y = 0] of rows) for (let i = 0; i < m; i++) { const a = a0 + (a1 - a0) * i / n; this.p.push(x + Math.cos(a) * rx, y + Math.sin(a) * ry, z); this.k.push(part, tone); }
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < n; i++) { const c = (i + 1) % m, q = b + j * m, r = q + m; this.i.push(q + i, q + c, r + i, r + i, q + c, r + c); }
  }
  ball(x, y, z, rx, ry, rz, part, tone, n = 8, h = 5, t0 = 0) { h = Math.max(3, Math.round(h * this.q)); const rows = []; for (let j = 0; j <= h; j++) { const a = -Math.PI / 2 + t0 + (Math.PI - t0) * j / h; rows.push([z + Math.sin(a) * rz, Math.cos(a) * rx + .0005, Math.cos(a) * ry + .0005, x, y]); } this.tube(rows, part, tone, n); }
  box(x, y, z, l, w, h, part, tone) { const r = Math.SQRT1_2; this.tube([[z, .001, .001, x, y], [z, l * r, w * r, x, y], [z + h, l * r, w * r, x, y], [z + h, .001, .001, x, y]], part, tone, 4, Math.PI / 4, Math.PI / 4 + TAU); }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('part', new THREE.Float32BufferAttribute(this.k, 2)); g.setIndex(this.i); g.computeVertexNormals(); return g; }
}
function figure({ robe, scarf, hood, hair, bag, pack, skirt, sit }, q) {
  const f = new Figure(q), d = sit ? -.78 : 0, lean = sit ? -.1 : 0;
  if (sit) { for (const s of [-1, 1]) { f.tube([[.1, .07, .08, -.02, s * .09], [.13, .09, .085, .12, s * .1], [.42, .07, .07, .42, s * .12], [.45, .05, .06, .5, s * .12], [.36, .05, .05, .58, s * .12], [.08, .045, .045, .74, s * .12]], 0, 1, 7); f.ball(.79, s * .12, .05, .12, .045, .05, 0, 4, 7, 4); } f.box(.25, 0, .005, 1.75, .8, .02, 0, 5); }
  else for (const s of [-1, 1]) { const q = s < 0 ? 1 : 2; if (!robe && !skirt) f.tube([[.07, .05, .046, 0, s * .095], [.3, .062, .056, 0, s * .095], [.47, .066, .06, .005, s * .095], [.48, .068, .062, .005, s * .095], [.7, .084, .078, 0, s * .092], [.93, .095, .09, 0, s * .085]], q, 1); else f.tube([[.06, .038, .038, 0, s * .09], [.44, .05, .05, 0, s * .09]], q, skirt ? 4 : 1, 6); f.ball(.055, s * .095, .045, .135, .05, .05, q, 4, 8, 4); }
  if (robe) f.tube([[.09, .2, .225, .01], [.14, .195, .22, .01], [.5, .16, .195, .005], [.92, .135, .18, 0]], 5, 0, 12); if (skirt) f.tube([[.3, .19, .22], [.5, .17, .2], [.92, .125, .165]], 5, 1, 12);
  f.tube([[.86 + d, .118, .165, lean * .1], [1 + d, robe ? .132 : .112, robe ? .18 : .15, lean * .3], [1.2 + d, .125, .178, lean * .6], [1.36 + d, .112, .19, lean * .8], [1.43 + d, .085, .135, lean * .9], [1.475 + d, .055, .062, lean]], 0, 0, 12);
  if (sit) for (const s of [-1, 1]) f.tube([[.06, .03, .03, -.34, s * .27], [.32, .042, .042, -.22, s * .25], [.6, .055, .05, -.08, s * .2], [.645, .02, .02, -.08, s * .18]], 0, 0, 6);
  else for (const s of [-1, 1]) { const q = s < 0 ? 3 : 4, w = robe ? 1.45 : 1; f.tube([[.87, .03 * w * w, .032 * w * w, .03, s * .245], [1.1, .042 * w, .042 * w, 0, s * .232], [1.11, .043 * w, .043 * w, 0, s * .232], [1.3, .05, .048, 0, s * .205], [1.385, .05, .046, 0, s * .172], [1.42, .02, .02, 0, s * .14]], q, 0, 7); f.ball(.035, s * .245, .825, .032, .022, .055, q, 2, 6, 4); }
  const h = 1.6 + d, x = .012 + lean; f.tube([[1.43 + d, .052, .055, lean], [1.55 + d, .05, .052, x - .01]], 0, 2, 7); f.ball(x, 0, h, .092, .074, .118, 0, 2, 12, 7); f.ball(x + .09, 0, h - .012, .018, .012, .022, 0, 2, 5, 3);
  if (scarf) { f.ball(x - .018, 0, h + .004, .101, .091, .134, 0, 3, 12, 7); f.tube([[1.34 + d, .135, .165, lean], [1.43 + d, .1, .125, lean], [1.52 + d, .082, .08, lean], [1.57 + d, .07, .078, x - .012]], 0, 3, 10); f.ball(x + .028, 0, h, .077, .058, .088, 0, 2, 10, 6); }
  else if (hair) { f.ball(x - .018, 0, h + .018, .097, .086, .124, 0, 3, 10, 6, .9); f.tube([[1.4 + d, .03, .075, x - .09], [1.5 + d, .05, .09, x - .06], [1.64 + d, .06, .09, x - .04]], 0, 3, 8); }
  else f.ball(x - .014, 0, h + .02, .095, .08, .114, 0, 3, 10, 5, 1.25);
  if (hood) { f.ball(-.12, 0, 1.38, .075, .12, .1, 0, 0, 8, 5); f.tube([[1.12, .01, .01, -.17], [1.3, .05, .07, -.14]], 0, 0, 6); }
  if (bag) { f.box(.03, .255, .5, .3, .11, .27, 4, 5); f.tube([[.77, .07, .01, .03, .255], [.83, .03, .01, .03, .255]], 4, 5, 6); }
  if (pack) { f.ball(-.185, 0, 1.19, .1, .15, .21, 0, 5, 8, 5); }
  return f.done();
}
const KINDS = { man: {}, hiker: { pack: 1 }, woman: { hair: 1, bag: 1 }, scarf: { scarf: 1, skirt: 1 }, trousers: { scarf: 1, bag: 1 }, djellaba: { robe: 1, hood: 1 }, lady: { robe: 1, scarf: 1, hood: 1 }, sitter: { sit: 1, hair: 1 } };
const SKIN = ['#d9ad88', '#c99873', '#b57f5a', '#a06c48', '#7d5236'], HAIR = ['#1b1512', '#241a15', '#35241b', '#4a3a30', '#7c7670'], DARK = ['#1f242c', '#2b3442', '#3a3f46', '#39495f', '#4b5a70', '#6b6355', '#8a7d68'], TOP = ['#1f2630', '#f0eee8', '#8c2f2f', '#31465f', '#5a6b4a', '#c7b594', '#7d8790', '#2f5d62', '#b5532f', '#3d3a38'], COAT = ['#e5dccb', '#8b7a66', '#6d7466', '#4d4f55', '#a99b86', '#5d4a3a', '#d7d2c6', '#6f8294'], LADY = ['#8a3b4a', '#2f6a6b', '#c08a3e', '#6b4a73', '#3f5479', '#b78b86', '#7a8c6a', '#2c2c33', '#d3c3ad'], SCARF = ['#f0eae0', '#1f2024', '#c9a6a0', '#8d9aa8', '#b79a6a', '#5d3a44', '#4e6b62'], BAG = ['#7a4a2b', '#22242a', '#b33f35', '#cfc6b4', '#3c6b57', '#d79a3a'];
const look = k => [pick(k === 'djellaba' ? COAT : k === 'lady' || k === 'scarf' ? LADY : TOP), k === 'djellaba' ? '#e8e2d4' : pick(DARK), pick(SKIN), KINDS[k].scarf ? pick(SCARF) : pick(HAIR), k === 'djellaba' ? pick(['#d9b23c', '#efe7d6', '#3a2a20']) : pick(['#1a1a1c', '#e9e7e2', '#4a3426']), pick(BAG)];
const MIX = { sight: 'man man hiker hiker woman woman woman scarf trousers djellaba lady', market: 'man man hiker woman trousers scarf scarf djellaba djellaba lady lady lady', avenue: 'man man man hiker woman woman woman scarf trousers trousers djellaba lady', beach: 'man man woman woman trousers scarf djellaba sitter sitter', marina: 'man man woman woman woman hiker trousers scarf lady' };
for (const k in MIX) MIX[k] = MIX[k].split(' ');

// one pose for the figure and for its shadow. at: x y z turn. gait: step, how wide, arms raised, how visible
const POSE = `attribute vec2 part; attribute vec4 at,gait; attribute float size; vec3 N_;
  void hinge(inout vec3 p,float h,float a){ float c=cos(a),s=sin(a),z=p.z-h; p=vec3(p.x*c-z*s,p.y,h+p.x*s+z*c); N_=vec3(N_.x*c-N_.z*s,N_.y,N_.x*s+N_.z*c); }
  vec3 pose(){ vec3 p=position; N_=normal; float b=part.x,w=gait.y,side=mod(b,2.)>.5?0.:3.14159,ph=gait.x+side;
    if(b>.5&&b<2.5){ if(p.z<.475) hinge(p,.475,-w*1.5*max(0.,cos(ph))); hinge(p,.9,w*sin(ph)); }
    else if(b>2.5&&b<4.5){ if(p.z<1.105) hinge(p,1.105,w*.45+gait.z*1.25); hinge(p,1.4,-w*.75*sin(ph)+gait.z*1.05); }
    else if(b>4.5) p.x+=sin(gait.x)*(p.y<0.?1.:-1.)*w*.5*(1.-p.z/.95)*min(1.,abs(p.y)*9.);
    p.z+=abs(cos(gait.x))*w*.06; p*=size; float c=cos(at.w),s=sin(at.w); N_=vec3(N_.x*c-N_.y*s,N_.x*s+N_.y*c,N_.z); return vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z)+at.xyz; } `;
const DITHER = 'varying float seen; bool gone(){ return fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))))>=seen; } ';
const figureMat = () => new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: POSE + `attribute vec3 c0,c1,c2,c3,c4,c5; varying vec3 w,n,c; varying float seen,low; void main(){ w=pose(); n=N_; low=position.z; seen=gait.w; float t=part.y; c=t<.5?c0:t<1.5?c1:t<2.5?c2:t<3.5?c3:t<4.5?c4:c5; gl_Position=seen<=0.?vec4(0.,0.,2.,1.):projectionMatrix*vec4(w,1.); }`,
  fragmentShader: LIGHT + DITHER + `varying vec3 w,n,c; varying float low; void main(){ if(gone()) discard; vec3 N=normalize(n); if(!gl_FrontFacing) N=-N; float ao=.78+.22*smoothstep(0.,1.1,low); gl_FragColor=vec4(air(shadeit(c,N,ao)+c*street(w,N),w),1.); }` });
const shadowMat = () => { const m = flatShadow(); m.vertexShader = POSE + `uniform vec2 slope; uniform vec3 eye; varying float d; void main(){ vec3 p=pose(); vec3 w=vec3(p.xy+slope*max(0.,p.z-at.z),at.z+.03); d=length(w-eye); if(gait.w<.5||w.z>eye.z){ gl_Position=vec4(0.,0.,2.,1.); return; } w+=normalize(eye-w)*min(2.4,.03*d+.08); gl_Position=projectionMatrix*vec4(w,1.); }`; return m; };

const inside = (p, x, y) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
export class People {
  constructor(city) {
    this.city = city; this.cap = city.q.lod < 1 ? 48 : 130; this.each = Math.ceil(this.cap * .3); this.parties = []; this.masks = new Map(); this.count = 0; this.last = 0; this.group = new THREE.Group(); const m = figureMat(), sh = shadowMat(); this.kinds = {};
    for (const [k, o] of Object.entries(KINDS)) {
      const at = {}, [fine, plain] = [1, .55].map(q => { const g = new THREE.InstancedBufferGeometry(), src = figure(o, q); g.index = src.index; for (const a of ['position', 'normal', 'part']) g.setAttribute(a, src.attributes[a]); return g; });   // the fine one is for walk mode
      for (const [a, n] of [['at', 4], ['gait', 4], ['size', 1], ['c0', 3], ['c1', 3], ['c2', 3], ['c3', 3], ['c4', 3], ['c5', 3]]) { at[a] = new THREE.InstancedBufferAttribute(new Float32Array(this.each * n), n); if (a === 'at' || a === 'gait') at[a].setUsage(THREE.DynamicDrawUsage); fine.setAttribute(a, at[a]); plain.setAttribute(a, at[a]); }
      const body = new THREE.Mesh(plain, m), shade = new THREE.Mesh(plain, sh); for (const q of [body, shade]) { q.frustumCulled = false; q.matrixAutoUpdate = false; } body.renderOrder = 1; shade.renderOrder = -.5; this.group.add(body, shade); this.kinds[k] = { at, shade, body, fine, plain, free: Array.from({ length: this.each }, (_, i) => i) };
    }
    city.scene.add(this.group);
  }
  get T() { return this.city.streets?.index?.tile; }
  open(x, y) { const T = this.T, m = this.masks.get(Math.floor(x / T) + '_' + Math.floor(y / T)); if (!m?.a) return 0; const N = T / DOT; return m.a[Math.min(N - 1, Math.floor((y / T - Math.floor(y / T)) * N)) * N + Math.min(N - 1, Math.floor((x / T - Math.floor(x / T)) * N))]; }
  level(x, y) { if (onHassan(x, y)) return HZ; const top = marinaTop(x, y); if (top) return top; for (const d of DECKS) if (inside(d.poly, x, y)) return d.z; return this.city.streets.surface(x, y)?.z ?? earth(x, y) + .02; }
  // keep the pictures of walkable ground up to date, one at a time
  chart(x, y, R) {
    const s = this.city.streets, T = this.T, now = performance.now(); if (!T) return;
    if (this.job) { const { it, id, c, sig } = this.job; let r; do r = it.next(); while (!r.done && performance.now() - now < 3); if (r.done) { this.job = null; if (s.cells.get(id) === c) { this.masks.set(id, { c, sig, a: r.value }); this.area = null; } } return; }
    if (now < (this.nextChart || 0)) return; let n = 0; for (const t of this.city.city.tiles.values()) if (t.g) n++; const sig = n * 1000 + (this.city.woods?.cells?.length || 0) * 10 + DECKS.length + KEEP.length + (this.city.keepClear?.length || 0); if (sig !== this.sig) { this.sig = sig; this.calm = now + 1200; }   // while the map is still loading, wait with the second drawing
    for (let i = Math.floor((x - R) / T); i <= Math.floor((x + R) / T); i++) for (let j = Math.floor((y - R) / T); j <= Math.floor((y + R) / T); j++) { const id = i + '_' + j, c = s.cells.get(id), m = this.masks.get(id); if (!c?.g || !c.tri || m && m.c === c && (m.sig === sig || now < this.calm)) continue; this.job = { it: drawMask(this.city, c, T), id, c, sig }; return; }
    this.nextChart = now + 400;
    for (const [id, m] of this.masks) if (Math.hypot(m.c.x - x, m.c.y - y) > 900) this.masks.delete(id);
  }
  // how far the way is clear, in steps of half a metre
  clear(x, y, a, far) { const u = Math.cos(a) * .5, v = Math.sin(a) * .5; let d = 0; while (d < far && this.open(x += u, y += v)) d += .5; return d; }
  aim(p) { let best = -1; for (let i = 0; i < 12; i++) { const a = p.turn + (i ? (rnd() - .5) * (i < 7 ? 2.2 : TAU) : 0), far = this.clear(p.x, p.y, a, 42), d = far - .6, s = Math.min(d, 24) * (1.15 + Math.cos(a - p.turn) + rnd() * .5); if (d > .8 && s > best && inPlace(p.place, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d)) { best = s; p.goal = a; p.left = d * (.55 + .45 * rnd()); } } p.mode = best < 0 ? 'stand' : 'walk'; if (best < 0) p.wait = 4 + rnd() * 6; }
  halt(p, s) { p.mode = 'stand'; p.wait = s ?? 4 + rnd() * 10; p.photo = p.place.look && rnd() < .45; if (p.place.look) p.goal = Math.atan2(p.place.look[1] - p.y, p.place.look[0] - p.x); else if (rnd() < .5) p.goal = p.turn + (rnd() < .5 ? 1.5 : -1.5); }
  join(place, x, y) {
    const sitter = MIX[place.kind], n = Math.min(Math.max(1, this.cap - this.count), rnd() < .42 ? 1 : rnd() < .75 ? 2 : 3), p = { place, x, y, turn: rnd() * TAU, pace: .95 + rnd() * .45, who: [], seen: 0, step: rnd() * 6 };
    for (let i = 0; i < n; i++) { let k = pick(sitter); if (i && (p.kind === 'sitter') !== (k === 'sitter')) k = p.kind === 'sitter' ? 'sitter' : 'woman'; if (k === 'sitter' && DECKS.some(d => inside(d.poly, x, y))) k = 'woman'; p.kind ||= k; const K = this.kinds[k]; if (!K.free.length) continue; const slot = Math.min(...K.free), child = i && k !== 'sitter' && k !== 'djellaba' && k !== 'lady' && rnd() < .3, size = child ? .6 + rnd() * .2 : (/man$|hiker|djellaba/.test(k) && k !== 'woman' ? 1.01 : .95) + (rnd() - .5) * .1;
      K.at.size.array[slot] = size; K.at.size.needsUpdate = true; look(k).forEach((c, q) => { const a = K.at['c' + q], v = parseInt(c.slice(1), 16), f = .92 + rnd() * .16; a.array.set([(v >> 16) / 255 * f, (v >> 8 & 255) / 255 * f, (v & 255) / 255 * f], slot * 3); a.needsUpdate = true; });
      K.free.splice(K.free.indexOf(slot), 1); p.who.push({ K, slot, size, photo: !i && !KINDS[k].bag && k !== 'sitter', side: 0, back: 0, ox: 0, oy: 0, z: null, turn: p.turn, step: rnd() * 6, seed: rnd() * 9 }); this.count++; }
    if (!p.who.length) return; const m = p.who.length; p.who.forEach((q, i) => { q.side = (i - (m - 1) / 2) * .68; q.back = -Math.abs(rnd() * .25); }); this.parties.push(p); if (p.kind === 'sitter') { p.mode = 'sit'; p.turn = p.goal = 1.45 + (rnd() - .5) * .7; p.who.forEach(q => { q.side *= 1.7; q.turn = p.turn; }); } else if (calm || rnd() < (place.rest || .28)) { this.halt(p); p.turn = p.goal ?? p.turn; } else this.aim(p); return p;
  }
  part(p) { for (const q of p.who) { q.K.at.gait.array[q.slot * 4 + 3] = 0; q.K.at.gait.needsUpdate = true; q.K.free.push(q.slot); this.count--; } this.parties.splice(this.parties.indexOf(p), 1); }
  // x, y: what the visitor looks at; on foot, where they stand
  update(x, y, far, foot) {
    const now = performance.now(), real = Math.min(.5, (now - this.last) / 1000), dt = state.ms === this.ms ? 0 : Math.min(.1, real), R = foot ? 62 : clamp(far * .42, 70, 150), e = this.city.eye, sun = this.city.city.shadows && U.shade.value > .03; this.last = now; this.ms = state.ms; this.group.visible = true; this.chart(x, y, R);
    // how many: the open ground around, how busy the place is, and the hour
    const here = PLACES.filter(p => inPlace(p, x, y, R)), cut = (this.city.q.lod < .6 ? .6 : 1) * (state.cloud > .9 ? .8 : 1);
    if (!this.area || Math.hypot(this.area.x - x, this.area.y - y) > 12 || Math.abs(this.area.ms - state.ms) > 6e5) { const a = this.area = { x, y, ms: state.ms, want: 0 }; for (let i = 0; i < 300; i++) { const r = R * Math.sqrt((i + .5) / 300), t = i * 2.39996, u = x + Math.cos(t) * r, v = y + Math.sin(t) * r; if (!this.open(u, v)) continue; const p = here.find(p => inPlace(p, u, v)); if (p) a.want += p.crowd * busy(p.kind, state.ms) * Math.PI * R * R / 300; } }
    const want = Math.min(this.cap * cut, this.area.want * cut * (foot ? 1.4 : 1));
    for (const p of [...this.parties]) { const d = Math.hypot(p.x - x, p.y - y); if (d > R * 1.2 || !this.open(p.x, p.y)) p.leave = true; if (p.leave && p.seen <= 0) this.part(p); }
    const stay = this.parties.filter(p => !p.leave); if (stay.reduce((n, p) => n + p.who.length, 0) > want + 4) stay[0].leave = true;
    if (this.parties.length < 4) this.young = true; else if (this.count > want * .85) this.young = false; const fresh = this.young;   // the first people are there at once, later ones appear farther off
    for (let i = 0; i < 50 && this.count < want; i++) { const r = R * Math.sqrt(fresh ? rnd() : .5 + .5 * rnd()), t = rnd() * TAU, u = x + Math.cos(t) * r, v = y + Math.sin(t) * r; if (!this.open(u, v) || foot && Math.hypot(u - e.x, v - e.y) < (fresh ? 5 : 30)) continue; const p = here.find(p => inPlace(p, u, v)); if (p && !this.parties.some(o => Math.hypot(o.x - u, o.y - v) < 2)) { const q = this.join(p, u, v); if (q && fresh) q.seen = 1; } }
    const all = []; for (const p of this.parties) { p.seen = clamp(p.seen + (p.leave ? -2 : 2) * real, 0, 1); this.walk(p, dt);   // they come and go on real time, also while the clock is paused
      for (const q of p.who) { q.p = p; all.push(q); } }
    // nobody walks through anybody, nor through the visitor
    for (let i = 0; i < all.length; i++) { const a = all[i]; if (a.x === undefined) continue; for (let j = i + 1; j < all.length; j++) { const b = all[j]; if (b.x === undefined) continue; const dx = a.x - b.x + .002, dy = a.y - b.y + .001; if (dx > .6 || dx < -.6 || dy > .6 || dy < -.6) continue; const d = Math.hypot(dx, dy) || .01; if (d > .6) continue; const k = (.6 - d) / d * Math.min(1, dt * 5); a.ox += dx * k; a.oy += dy * k; b.ox -= dx * k; b.oy -= dy * k; } if (foot) { const dx = a.x - e.x, dy = a.y - e.y, d = Math.hypot(dx, dy) || .01; if (d < 1.1) { const k = (1.1 - d) / d * Math.min(1, dt * 9); a.ox += dx * k; a.oy += dy * k; } } }
    for (const q of all) this.put(q, dt, foot, e); for (const k of Object.values(this.kinds)) { const on = k.free.length < this.each; k.body.visible = on; k.shade.visible = on && sun; if (!on) continue; let n = this.each; while (k.free.includes(n - 1)) n--; k.body.geometry = foot ? k.fine : k.plain; k.fine.instanceCount = k.plain.instanceCount = n;  k.at.at.needsUpdate = k.at.gait.needsUpdate = true; }
  }
  walk(p, dt) {
    p.go = 0; const turn = () => { const d = ((p.goal ?? p.turn) - p.turn + 9 * Math.PI) % TAU - Math.PI; p.turn += clamp(d, -dt * 2.6, dt * 2.6); return Math.abs(d); };
    if (p.mode === 'walk') { const off = turn(), s = p.pace * dt * (off > .9 ? .25 : 1), u = p.x + Math.cos(p.turn) * s, v = p.y + Math.sin(p.turn) * s; if (this.open(u, v)) { p.x = u; p.y = v; p.go = s; p.left -= s; if (p.left <= 0) rnd() < (p.place.rest || .28) * .6 ? this.halt(p) : this.aim(p); } else this.aim(p); }
    else if (p.mode === 'stand') { turn(); p.wait -= dt; if (p.wait < 0 && !calm) { p.photo = false; this.aim(p); } }
  }
  put(q, dt, foot, e) {
    const p = q.p, c = Math.cos(p.turn), s = Math.sin(p.turn), m = p.who.length, i = p.who.indexOf(q); let ux, uy, face = p.turn, arms = 0, slow = Math.min(1, dt * 3);
    if (p.mode === 'stand' && m > 1 && !p.photo) { const a = p.step + i / m * TAU, r = m > 2 ? .58 : .46; ux = Math.cos(a) * r; uy = Math.sin(a) * r; face = a + Math.PI; arms = Math.max(0, Math.sin(this.last / 900 + q.seed * 4) - .35) * .55; }
    else { ux = c * q.back - s * q.side; uy = s * q.back + c * q.side; if (p.photo && q.photo) arms = .95; }
    if (m > 1 && !this.open(p.x + ux, p.y + uy)) { const b = i * .85; ux = -c * b; uy = -s * b; }   // no room side by side: one behind the other
    if (q.x === undefined) { q.dx = ux; q.dy = uy; q.turn = face; q.arms = arms; q.v = p.mode === 'walk' ? p.pace : 0; } q.dx += (ux - q.dx) * slow; q.dy += (uy - q.dy) * slow; let x = p.x + q.dx + q.ox, y = p.y + q.dy + q.oy; if (!this.open(x, y)) { q.ox *= .8; q.oy *= .8; x = p.x + q.dx; y = p.y + q.dy; if (!this.open(x, y)) { x = p.x - c * i * .6; y = p.y - s * i * .6; if (!this.open(x, y)) { x = p.x; y = p.y; } } }
    if (q.x !== undefined) { const u = x - q.x, v = y - q.y, l = Math.hypot(u, v), most = 2.4 * dt; if (l > most) { x = q.x + u / l * most; y = q.y + v / l * most; } }   // nobody jumps
    q.ox *= 1 - Math.min(1, dt * .9); q.oy *= 1 - Math.min(1, dt * .9);
    const gone = q.x === undefined ? 0 : Math.min(.3, Math.hypot(x - q.x, y - q.y)); q.x = x; q.y = y; if (q.z == null || Math.hypot(x - q.hx, y - q.hy) > .35) { q.to = this.level(x, y); q.hx = x; q.hy = y; q.z ??= q.to; } q.z += (q.to - q.z) * Math.min(1, dt * 8);
    const v = dt ? gone / dt : 0; q.v = (q.v || 0) + (v - (q.v || 0)) * Math.min(1, dt * 6); q.step += gone / q.size * 4.6; const d = (face - q.turn + 9 * Math.PI) % TAU - Math.PI; q.turn += clamp(d, -dt * 4, dt * 4); q.arms = (q.arms || 0) + (arms - (q.arms || 0)) * slow; const near = foot ? clamp((Math.hypot(x - e.x, y - e.y) - .35) / .35, 0, 1) : 1;
    const o = q.slot * 4, a = q.K.at.at.array, g = q.K.at.gait.array; a[o] = x; a[o + 1] = y; a[o + 2] = q.z; a[o + 3] = q.turn; g[o] = q.step; g[o + 1] = clamp(q.v * .33, 0, .42); g[o + 2] = q.arms; g[o + 3] = p.seen * near;
  }
  hide() { this.group.visible = false; }
}
