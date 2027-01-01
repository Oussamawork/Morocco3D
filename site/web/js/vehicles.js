// Detailed trams and trains, drawn when you come close: shaped cars, painted sides, lights at night.
// Further away scene.js draws the simple blocks. Positions come from transit.js and are computed, not live.
import { send } from './prepare.js';
import * as THREE from 'three';
import { U, LIGHT, flatShadow } from './city.js';
import { CARS, H, W, paint } from './liveries.js';

const V = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1), Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0);

// --- shapes. Every car points along +x, centred, wheels on z = 0
const DARK = [.13, .14, .15], STEEL = [.42, .44, .46];
export class Shape {
  constructor() { this.p = []; this.n = []; this.t = []; }
  tri(a, b, c, na, nb, nc, t) { this.p.push(...a, ...b, ...c); this.n.push(...na, ...nb, ...nc); for (let i = 0; i < 3; i++) this.t.push(...(t || [0, 0, 0]), t ? 1 : 0); }
  add(g, x, y, z, t) { const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position.array, n = q.attributes.normal.array; for (let i = 0; i < p.length; i += 3) { this.p.push(p[i] + x, p[i + 1] + y, p[i + 2] + z); this.n.push(n[i], n[i + 1], n[i + 2]); this.t.push(...t, 1); } }
  box(l, w, h, x, y, z, t = DARK) { this.add(new THREE.BoxGeometry(l, w, h), x, y, z, t); }
  bar(a, b, r, t = DARK) { const d = V.subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a)), l = d.length(), g = new THREE.BoxGeometry(l, r, r); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.clone().normalize())); this.add(g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, t); }
  // skin through cross-sections: rows of [x, half width, bottom, top]; ring: outline in [-1..1, 0..1]
  skin(rows, ring) {
    const P = rows.map(([x, w, lo, hi]) => ring.map(([a, b]) => [x, -a * w, lo + (hi - lo) * b])), n = ring.length, N = P.map(r => r.map(() => [0, 0, 0]));
    const face = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; }, sum = (o, f) => { for (let i = 0; i < 3; i++) o[i] += f[i]; };
    const quads = []; for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j + 1 < n; j++) { quads.push([i, j]); const f = face(P[i][j], P[i + 1][j], P[i + 1][j + 1]), g = face(P[i][j], P[i + 1][j + 1], P[i][j + 1]); for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]) { sum(N[a][b], f); sum(N[a][b], g); } }
    for (const r of N) for (const v of r) { const l = Math.hypot(...v) || 1; for (let i = 0; i < 3; i++) v[i] /= l; }
    for (const [i, j] of quads) { this.tri(P[i][j], P[i + 1][j], P[i + 1][j + 1], N[i][j], N[i + 1][j], N[i + 1][j + 1]); this.tri(P[i][j], P[i + 1][j + 1], P[i][j + 1], N[i][j], N[i + 1][j + 1], N[i][j + 1]); }
    for (const [i, s] of [[0, -1], [P.length - 1, 1]]) { const c = [P[i][0][0], 0, (P[i][0][2] + P[i][n >> 1][2]) / 2], k = [s, 0, 0]; for (let j = 0; j < n; j++) { const a = P[i][j], b = P[i][(j + 1) % n]; s < 0 ? this.tri(c, a, b, k, k, k) : this.tri(c, b, a, k, k, k); } }
  }
  bogie(x, w = 2.1, r = .46) { this.box(r * 6.4, w, r * .9, x, 0, r * 1.15); for (const d of [-r * 2.4, r * 2.4]) for (const y of [-.75, .75]) { const g = new THREE.CylinderGeometry(r, r, .14, 14); this.add(g, x + d, y, r, STEEL); } }
  arm(x, z, top, c = STEEL) { const k = x + .75, m = (z + top) / 2; this.box(1.2, 1.1, .14, x, 0, z + .07); this.bar([x - .4, 0, z + .1], [k, 0, m], .09, c); for (const s of [-1, 1]) this.bar([k, s * .1, m], [x - .1, s * .4, top - .04], .055, c); for (const d of [-.18, .18]) this.box(.07, 1.5, .06, x - .1 + d, 0, top, DARK); }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('tint', new THREE.Float32BufferAttribute(this.t, 4)); return g; }
}
const both = r => [...r, ...r.slice(0, -1).reverse().map(([a, b]) => [-a, b])];
// outlines run from the lower right, over the roof, to the lower left (a counts to the right)
const RING = {
  tram: both([[.55, 0], [.9, .01], [.97, .05], [1, .14], [1, .5], [.985, .7], [.95, .8], [.88, .9], [.74, .96], [.5, .985], [0, 1]]),
  z2m: both([[.7, 0], [.94, 0], [.98, .06], [1, .16], [1, .62], [.975, .76], [.9, .88], [.75, .96], [.45, .993], [0, 1]]),
  loco: both([[.8, 0], [.97, 0], [1, .04], [1, .5], [.99, .78], [.95, .86], [.82, .95], [.6, .985], [0, 1]]),
  coach: both([[.75, 0], [.95, 0], [1, .05], [1, .62], [.98, .74], [.88, .87], [.66, .96], [.35, .993], [0, 1]]),
  boraq: both([[.62, 0], [.9, .01], [.98, .08], [1, .2], [1, .52], [.965, .74], [.88, .88], [.7, .965], [.4, .995], [0, 1]]),
};
const curve = (pts, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n * (pts.length - 1), k = Math.min(pts.length - 2, t | 0), f = t - k, P = j => pts[Math.max(0, Math.min(pts.length - 1, j))]; o.push(pts[0].map((_, d) => { const [a, b, c, e] = [P(k - 1)[d], P(k)[d], P(k + 1)[d], P(k + 2)[d]]; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - e + f * (3 * (b - c) + e - a))); })); } return o; };
const SHAPES = {
  tramCab: s => { const h = 3.85; s.skin([[-h + .25, 1.3, .28, 3.3], [1.2, 1.325, .28, 3.3], ...curve([[1.6, 1.325, .28, 3.3], [2.2, 1.3, .28, 3.24], [2.75, 1.22, .3, 2.98], [3.2, 1.08, .32, 2.45], [3.55, .9, .36, 1.8], [3.8, .68, .42, 1.25], [3.9, .42, .52, .95]], 18)], RING.tram); s.box(.3, 2.3, 2.6, -h + .12, 0, 1.75, [.2, .2, .21]); s.box(3, 1.7, .26, -1.4, 0, 3.36, [.6, .57, .52]); s.bogie(-.6, 2, .3); },
  tramDoors: s => { s.skin([[-3.1, 1.325, .28, 3.3], [3.1, 1.325, .28, 3.3]], RING.tram); for (const x of [-3.22, 3.22]) s.box(.3, 2.3, 2.6, x, 0, 1.75, [.2, .2, .21]); s.box(4.6, 1.8, .3, 0, 0, 3.38, [.6, .57, .52]); },
  tramMid: s => { s.skin([[-1.45, 1.325, .28, 3.3], [1.45, 1.325, .28, 3.3]], RING.tram); for (const x of [-1.58, 1.58]) s.box(.3, 2.3, 2.6, x, 0, 1.75, [.2, .2, .21]); s.bogie(0, 2, .3); s.arm(0, 3.3, 5.6); },
  z2mCab: s => { s.skin([[-12.75, 1.4, .5, 4.3], [11.2, 1.41, .5, 4.3], ...curve([[11.6, 1.41, .5, 4.3], [12.2, 1.38, .5, 4.24], [12.62, 1.28, .5, 4.08], [12.85, 1.12, .52, 3.86], [12.93, .9, .56, 3.6]], 10)], RING.z2m); s.box(.4, 2.4, 3, -12.9, 0, 2.3); s.bogie(-9.3); s.bogie(9.3); s.box(11, 2.5, .5, 0, 0, .62); s.arm(8.2, 4.28, 5.9); s.box(4, 1.7, .22, 4.6, 0, 4.32, [.45, .47, .49]); for (const y of [-.8, .8]) s.box(.4, .3, .3, 13.05, y, 1.0); },
  z2mMid: s => { s.skin([[-12.75, 1.41, .5, 4.3], [12.75, 1.41, .5, 4.3]], RING.z2m); for (const x of [-12.9, 12.9]) s.box(.4, 2.4, 3, x, 0, 2.3); s.bogie(-9.5); s.bogie(9.5); s.box(12, 2.5, .5, 0, 0, .62); },
  loco: s => { const e = [[7.9, 1.48, .75, 3.9], [8.5, 1.46, .75, 3.86], [9.0, 1.4, .75, 3.6], [9.35, 1.3, .75, 2.7], [9.52, 1.18, .78, 1.9], [9.56, 1.05, .85, 1.5]]; s.skin([...e.map(([x, ...r]) => [-x, ...r]).reverse(), ...e], RING.loco); for (const x of [-5.2, 5.2]) s.bogie(x, 2.5, .56); s.box(4.6, 2.5, .8, 0, 0, .85); for (const x of [-9.75, 9.75]) for (const y of [-.88, .88]) s.box(.5, .36, .36, x, y, 1.05); s.arm(-5.6, 3.9, 5.9); s.box(1.6, 1.1, .3, 5.6, 0, 4.02); for (const x of [-2.6, 0, 2.6]) s.box(1.7, 1.6, .24, x, 0, 3.98, [.3, .29, .29]); },
  coach: s => { s.skin([[-13, 1.42, .72, 4.05], [13, 1.42, .72, 4.05]], RING.coach); for (const x of [-13.1, 13.1]) s.box(.35, 1.7, 2.6, x, 0, 2.3); for (const x of [-9.2, 9.2]) s.bogie(x, 2.3); s.box(6, 2.2, .6, 0, 0, .75); },
  bPower: s => { s.skin([[-10.95, 1.44, .45, 4.1], [3.2, 1.44, .45, 4.1], ...curve([[3.8, 1.44, .45, 4.1], [5.2, 1.42, .45, 4.0], [6.6, 1.36, .45, 3.68], [7.9, 1.26, .43, 3.05], [9.1, 1.12, .4, 2.35], [10.1, .94, .4, 1.8], [10.8, .7, .44, 1.38], [11.08, .42, .56, 1.08]], 24)], RING.boraq); s.box(.3, 2.2, 3, -11, 0, 2.2); s.bogie(-7.4); s.bogie(5.6); s.box(8, 2.4, .4, -.8, 0, .6); s.arm(-8.4, 4.08, 5.9); },
  bCoach: s => { s.skin([[-9.55, 1.44, .42, 4.3], [9.55, 1.44, .42, 4.3]], RING.boraq); for (const x of [-9.62, 9.62]) s.box(.3, 2.2, 3, x, 0, 2.2); s.bogie(9.5); s.bogie(-9.5); },
};
// Which part of the end is painted on the front sheet: normal x above this value
const FRONT = { tramCab: .5, z2mCab: .55, loco: .5, bPower: .3 };   // blind (below): the back of a cab car is a plain wall

// --- trains as they run: [car, place of its middle behind the front, turned round?]
function make(list) { let s = 0; const o = []; for (const [car, back] of list) { const l = CARS[car].len; o.push([car, s + l / 2, back]); s += l; } return { cars: o.map(([c, d, b]) => [c, s / 2 - d, b]), length: s }; }
const TRAM = ['tramCab', 'tramDoors', 'tramMid', 'tramDoors', 'tramCab'].map((c, i) => [c, i === 4]);
export const SETS = {
  tram: make([...TRAM, ...TRAM]),
  TNR: make([['z2mCab'], ['z2mMid'], ['z2mMid'], ['z2mCab', true]]),
  'Al Atlas': make([['loco'], ...Array(7).fill(['coach'])]),
  'Al Boraq': make([['bPower'], ...Array(8).fill(['bCoach']), ['bPower', true]]),
};
export const setOf = v => SETS[v.kind === 'tram' ? 'tram' : v.line] || SETS.TNR;

const VERT = `attribute vec4 tint; attribute vec4 tag; varying vec3 w,n,p,m; varying vec4 k,g;
  void main(){ p=position; m=normal; k=tint; g=tag; vec4 q=instanceMatrix*vec4(position,1.); w=q.xyz; n=mat3(instanceMatrix)*normal; gl_Position=projectionMatrix*q; }`;
const FRAG = LIGHT + `uniform sampler2D map,mask; uniform float len,front,blind; varying vec3 w,n,p,m; varying vec4 k,g;
  void main(){ vec3 N=normalize(n),a=normalize(m),c=k.rgb,E=vec3(0.); vec3 q=vec3(0.);
    if(k.a<.5){ vec2 uv,s; float row; bool end=a.x>front||a.x<-.9;
      if(front<0.&&abs(a.x)>.5) end=true;
      if(end){ float u=p.y/${W.toFixed(1)}*(a.x>0.?1.:-1.)+.5; uv=vec2(u,p.z/${H.toFixed(1)}); s=vec2(.25/${W.toFixed(1)},.25/${H.toFixed(1)}); vec2 dx=dFdx(p.yz)*s,dy=dFdy(p.yz)*s; uv=clamp(uv,.01,.99); uv=vec2((uv.x+g.y)*.25,uv.y*.25); c=texture2DGradEXT(map,uv,dx,dy).rgb; q=texture2DGradEXT(mask,uv,dx,dy).rgb; if(blind>.5&&a.x<0.){ c=vec3(.13,.14,.15); q=vec3(0.); } }
      else if(a.z>.8){ s=vec2(1./len,.25/${W.toFixed(1)}); vec2 dx=dFdx(p.xy)*s,dy=dFdy(p.xy)*s; uv=vec2(clamp(p.x/len+.5,.002,.998),(1.+clamp(p.y/${W.toFixed(1)}+.5,.01,.99))*.25); c=texture2DGradEXT(map,uv,dx,dy).rgb; q=texture2DGradEXT(mask,uv,dx,dy).rgb; }
      else { float left=step(0.,p.y); s=vec2(1./len,.25/${H.toFixed(1)}); vec2 dx=dFdx(p.xz)*s,dy=dFdy(p.xz)*s; uv=vec2(clamp(mix(p.x/len+.5,.5-p.x/len,left),.002,.998),(2.+left+clamp(p.z/${H.toFixed(1)},.01,.99))*.25); c=texture2DGradEXT(map,uv,dx,dy).rgb; q=texture2DGradEXT(mask,uv,dx,dy).rgb; } }
    vec3 R=reflect(normalize(w-eye),N); float F=pow(1.-max(dot(-normalize(w-eye),N),0.),3.),up=smoothstep(-.15,.55,R.z); vec3 env=mix(gnd*.8,skyc*1.35,up);
    float paintwork=k.a<.5?1.:0.,ao=mix(.55,1.,smoothstep(.2,1.5,p.z));
    vec3 o=shadeit(c,N,ao); o=mix(o,env,q.r*(.30+.55*F)+paintwork*(1.-q.r)*(.07+.25*F)); o+=sunc*paintwork*(pow(max(dot(R,sun),0.),60.)*.55+q.r*pow(max(dot(R,sun),0.),400.)*1.5);
    vec3 lamp=g.x>.5?vec3(1.,.97,.88):vec3(1.,.10,.06); float dark=.45+.55*night; E+=mix(c*1.25,vec3(1.,.90,.70)*.82,q.r)*q.b*mix(q.r>.5?0.:.8,1.,night); o=mix(o,lamp*(g.x>.5?1.:.85),q.g*dark); o=mix(o,E,q.b*mix(q.r>.5?0.:.9,q.r>.5?.8:1.,night));
    o+=c*night*paintwork*(1.-q.r)*vec3(.17,.16,.15);   // street light, so the shape still reads at night
    gl_FragColor=vec4(air(o,w),1.); }`;

export class Fleet {
  constructor(scene, quality) {
    this.scene = scene; this.q = quality; this.kinds = {}; this.size = quality.lod < .7 ? 512 : 1024; this.reach = 1500 * Math.max(.6, quality.lod);
    this.shade = flatShadow(); this.shade.vertexShader = `uniform vec2 slope; uniform vec3 eye; varying float d; void main(){ vec4 q=instanceMatrix*vec4(position,1.); float h=position.z; vec3 w=vec3(q.xy+slope*h,instanceMatrix[3].z+.12); d=length(w-eye); if(w.z>eye.z){ gl_Position=vec4(0.,0.,2.,1.); return; } w+=normalize(eye-w)*min(2.4,.02*d+.35); gl_Position=projectionMatrix*vec4(w,1.); }`;
  }
  kind(name) {                                                  // painted when the first one comes near
    if (this.kinds[name]) return this.kinds[name]; const s = new Shape(); SHAPES[name](s); const n = 160, geo = s.done(), tag = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('tag', tag);
    const tex = c => { const t = new THREE.CanvasTexture(c); t.anisotropy = this.size > 600 ? 8 : 2; t.colorSpace = THREE.NoColorSpace; return t; }, [a, b] = paint(name, this.size).map(tex);
    const m = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({ uniforms: { ...U, map: { value: a }, mask: { value: b }, len: { value: CARS[name].len }, front: { value: FRONT[name] ?? 2 }, blind: { value: name in FRONT && name !== 'loco' ? 1 : 0 } }, vertexShader: VERT, fragmentShader: FRAG }), n);
    const l = CARS[name].len, w = 2.8, h = name.startsWith('tram') ? 3.3 : 4.1, box = new THREE.BoxGeometry(l - .3, w, h - .3); box.translate(0, 0, h / 2 + .1);
    const sh = new THREE.InstancedMesh(box, this.shade, n); sh.instanceMatrix = m.instanceMatrix; sh.renderOrder = -.5; m.renderOrder = 1;   // after the tracks on bridges
   
    for (const o of [m, sh]) { o.frustumCulled = false; o.count = 0; this.scene.add(o); } m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return this.kinds[name] = { m, sh, tag, n: 0 };
  }
  begin() { for (const k of Object.values(this.kinds)) k.n = 0; }
  // Draws the vehicle and answers true when it is close enough
  put(v, scale, eye) {
    if (scale > 1.02) return false; const a = {}, b = {}; v.path.at(v.s, a); if (Math.hypot(a.x - eye.x, a.y - eye.y, a.z - eye.z) > this.reach) return false;
    const set = setOf(v), cell = v.kind === 'tram' ? (v.line === 'L2' ? 2 : 0) + (v.dir || 0) : 0;
    set.cars.forEach(([name, d, back], i) => {
      const K = this.kind(name); if (K.n >= 160) return; const half = CARS[name].len * .36; v.path.at(v.s + d + half, a); v.path.at(v.s + d - half, b); const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z, h = Math.hypot(dx, dy); if (h < .5) return;
      Q.setFromAxisAngle(Z, Math.atan2(dy, dx) + (back ? Math.PI : 0)).multiply(Q2.setFromAxisAngle(Y, -Math.atan2(dz, h) * (back ? -1 : 1)));
      K.m.setMatrixAt(K.n, M.compose(V.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2 + .22), Q, ONE)); K.tag.setXYZW(K.n, back ? 0 : 1, cell, i, 0); K.n++;
    });
    return true;
  }
  end(shadows) { for (const { m, sh, tag, n } of Object.values(this.kinds)) { m.count = sh.count = n; sh.visible = shadows && n > 0; m.visible = n > 0; send(m.instanceMatrix, n); send(tag, n); } }
}
