// What stands on the flat roofs: a rim on top of the wall, its shadow, water tanks, dishes, washing lines, cooling units and the open courtyards of the medina.
// Fetched only when someone comes near. All of it is invented, placed by a fixed rule so that every visit shows the same roofs.
import * as THREE from 'three';
import { U, LIGHT } from './city.js';

const CELL = 250, FADE = `float near(vec3 p){ return 1.-smoothstep(reach*.8,reach,length(p-eye)); }`;
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// --- shapes, one metre in size; colour 1 takes the colour of the object, others stay as they are
function shape(add) { const P = [], N = [], C = [], face = (p, c = [1, 1, 1]) => { const a = new THREE.Vector3(...p[0]), n = new THREE.Vector3(...p[1]).sub(a).cross(new THREE.Vector3(...p[2]).sub(a)).normalize(); for (let i = 1; i + 1 < p.length; i++) for (const q of [p[0], p[i], p[i + 1]]) { P.push(...q); N.push(n.x, n.y, n.z); C.push(...c); } }; add(face); const g = new THREE.InstancedBufferGeometry(); for (const [k, a] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return g; }
const block = (f, x0, y0, z0, x1, y1, z1, c) => { f([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], c); f([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], c); f([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], c); f([[x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]], c); f([[x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]], c); };
const ring = (n, r, z, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r, z]; });
const SHAPES = {
  box: shape(f => block(f, -.5, -.5, 0, .5, .5, 1)),
  tank: shape(f => { const a = ring(8, .5, 0), b = ring(8, .5, .86), c = ring(8, .2, 1); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; f([a[i], a[j], b[j], b[i]]); f([b[i], b[j], c[j], c[i]]); } f(c); }),
  // x is the way the dish looks
  dish: shape(f => { const S = Math.sin(.72), K = Math.cos(.72), at = (u, v, w) => [w * K - v * S * 1 + .1, u, .62 + w * S + v * K], e = Array.from({ length: 9 }, (_, i) => at(Math.cos(i * Math.PI / 4) * .45, Math.sin(i * Math.PI / 4) * .45, .12)), m = at(0, 0, 0); for (let i = 0; i < 8; i++) { f([m, e[i], e[i + 1]]); f([m, e[i + 1], e[i]], [.62, .62, .62]); } block(f, -.04, -.04, 0, .04, .04, .62, [.4, .4, .4]); f([at(-.03, -.42, .1), at(.03, -.42, .1), at(0, 0, .5)], [.3, .3, .3]); f([at(.03, -.42, .1), at(-.03, -.42, .1), at(0, 0, .5)], [.3, .3, .3]); }),
  // a solar water heater, looking along x
  solar: shape(f => { const d = [.10, .14, .22]; f([[.95, -.95, .15], [.95, .95, .15], [-.35, .95, 1.1], [-.35, -.95, 1.1]], d); f([[-.35, -.95, 1.1], [-.35, .95, 1.1], [.95, .95, .15], [.95, -.95, .15]], [.5, .5, .5]); const a = ring(6, .27, 0), p = (q, y) => [q[0] - .55, y, q[1] + 1.22]; for (let i = 0; i < 6; i++) f([p(a[i], 1), p(a[(i + 1) % 6], 1), p(a[(i + 1) % 6], -1), p(a[i], -1)]); f(a.map(q => p(q, -1))); f(a.map(q => p(q, 1)).reverse()); block(f, -.6, -.8, 0, -.5, -.7, 1, [.4, .4, .4]); block(f, -.6, .7, 0, -.5, .8, 1, [.4, .4, .4]); }),
};
const CLOTH = [[.93, .93, .92], [.92, .91, .88], [.35, .50, .70], [.72, .28, .26], [.86, .72, .42], [.40, .55, .46], [.80, .62, .66], [.26, .28, .36]];
const TURN = 'attribute vec4 at,dim; attribute vec3 hue; vec3 put(vec3 p){ float c=cos(at.w),s=sin(at.w); p*=dim.xyz*near(at.xyz); return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z)+at.xyz; }';
const THINGV = `attribute vec3 color; uniform vec3 eye; uniform float reach; varying vec3 w,n,c; ${FADE} ${TURN} void main(){ w=put(position); vec3 m=normal/max(dim.xyz,vec3(.01)); float k=cos(at.w),s=sin(at.w); n=normalize(vec3(k*m.x-s*m.y,s*m.x+k*m.y,m.z)); c=color.r>.99?hue:color; gl_Position=projectionMatrix*vec4(w,1.); }`;
const THINGF = LIGHT + 'varying vec3 w,n,c; void main(){ gl_FragColor=vec4(air(shadeit(c,normalize(n),.95),w),1.); }';
// shadows and dirt fall only where the stencil says that a roof is seen: 64
const PULL = 'vec4 pull(vec3 w){ w+=normalize(eye-w)*min(.9,.0025*length(eye-w)); return projectionMatrix*vec4(w,1.); }';
const DARK = 'uniform float shade; varying float d; void main(){ gl_FragColor=vec4(.03,.05,.10,shade*d); }';
const THINGS = `uniform vec3 eye; uniform vec2 slope; uniform float reach; varying float d; ${FADE} ${PULL} ${TURN} void main(){ vec3 p=put(position); p=vec3(p.xy+slope*(p.z-at.z),at.z+.03); d=1.; gl_Position=pull(p); }`;
// one strip per roof edge: top of the wall, dirt along the foot, shadow of the wall. rim: x, y of both ends; tall: roof, top of the wall, colour, hidden
const EDGE = 'attribute vec4 rim,tall; uniform vec3 eye; uniform float reach;' + FADE;
const COPEV = `${EDGE} varying vec3 w,c; void main(){ vec2 e=normalize(rim.zw-rim.xy),i=vec2(-e.y,e.x),p=mix(rim.xy,rim.zw,position.x)+i*(position.y*.24-.04); w=vec3(p,tall.y+.02); c=vec3(floor(tall.z/65536.),floor(mod(tall.z,65536.)/256.),mod(tall.z,256.))/255.; c=mix(c,vec3(.93,.91,.87),.35); w.z-=(1.-near(w))*.3; gl_Position=projectionMatrix*vec4(w,1.); }`;
const COPEF = LIGHT + 'varying vec3 w,c; void main(){ gl_FragColor=vec4(air(shadeit(c,vec3(0.,0.,1.),1.),w),1.); }';
const DIRTV = `${EDGE} ${PULL} varying float d; void main(){ vec2 e=normalize(rim.zw-rim.xy),i=vec2(-e.y,e.x),p=mix(rim.xy,rim.zw,position.x)+i*position.y*1.5; vec3 w=vec3(p,tall.x+.02); d=(1.-position.y)*near(w); gl_Position=pull(w); }`;
const DIRTF = 'varying float d; void main(){ gl_FragColor=vec4(.16,.13,.10,d*d*.42); }';
const CASTV = `${EDGE} ${PULL} uniform vec2 slope; varying float d; void main(){ vec2 e=normalize(rim.zw-rim.xy),i=vec2(-e.y,e.x),s=slope*(tall.y-tall.x); float on=step(0.,dot(s,i)); vec3 w=vec3(mix(rim.xy,rim.zw,position.x)+s*position.y*on,tall.x+.03); d=near(w); gl_Position=pull(w); }`;
// an open courtyard, seen into without any extra geometry: the view ray is followed down to its walls and floor
const YARDV = `uniform vec3 eye; uniform float reach; varying vec3 w,p,v; varying vec4 k; ${FADE} ${PULL} ${TURN} void main(){ float s=near(at.xyz); p=vec3(position.xy*dim.xy*s,0.); float c=cos(at.w),n=sin(at.w); w=vec3(c*p.x-n*p.y,n*p.x+c*p.y,.04)+at.xyz; vec3 e=w-eye; v=vec3(c*e.x+n*e.y,-n*e.x+c*e.y,e.z); k=vec4(dim.xy*.5*s,dim.z,at.w+hue.x*7.); gl_Position=pull(w); }`;
const YARDF = LIGHT + `varying vec3 w,p,v; varying vec4 k; void main(){ vec3 d=normalize(v); vec2 rim=k.xy-abs(p.xy); if(min(rim.x,rim.y)<.22){ gl_FragColor=vec4(air(shadeit(vec3(.90,.88,.83),vec3(0.,0.,1.),1.),w),1.); return; }
  vec2 h=k.xy-.22,t=(sign(d.xy)*h-p.xy)/(d.xy+vec2(1e-5)); float f=k.z/max(-d.z,1e-4),m=min(min(t.x,t.y),f); vec3 q=p+d*m; float deep=-q.z/k.z,s=fract(sin(k.w*91.7)*437.5),px=length(fwidth(q)); vec3 c; float ao=mix(.95,.34,deep);
  if(m==f){ vec2 g=abs(fract(q.xy*1.6)-.5); float z=mod(floor(q.x*1.6)+floor(q.y*1.6),2.); c=mix(vec3(.80,.74,.62),s>.5?vec3(.22,.42,.40):vec3(.62,.36,.26),z*.55*(1.-smoothstep(.2,.7,px))); float o=length(q.xy); c=mix(c,vec3(.86,.85,.80),smoothstep(.75,.7,o)*step(.5,s)); c=mix(c,vec3(.20,.42,.48),smoothstep(.55,.5,o)*step(.5,s)); c=mix(c,vec3(.16,.28,.10),smoothstep(1.,.7,o)*step(s,.3)); }
  else { float u=m==t.x?q.y:q.x,L=m==t.x?h.y:h.x,z=-q.z,fl=k.z-z; c=vec3(.93,.90,.84); float n=max(1.,floor(L*2./2.2)),a=abs(fract((u+L)/(2.*L)*n)-.5)*2.*L*2./n*.5,y=mod(fl,3.2),top=1.9+sqrt(max(0.,.56-a*a*1.))*.7; float open=smoothstep(.80,.72,a)*smoothstep(top+.05,top-.05,y)*step(z,k.z)*step(.45,z); c=mix(c,vec3(.20,.13,.09),open*.85); if(fl<1.2) c=mix(c,s>.5?vec3(.24,.45,.46):vec3(.55,.33,.24),.6*(1.-open)); c*=1.-.25*smoothstep(.12,0.,abs(y-3.1)); }
  gl_FragColor=vec4(air(shadeit(c,vec3(0.,0.,1.),ao)*mix(1.,.5,deep),w),1.); }`;

export class Roofs {
  constructor(city) {
    this.city = city; this.root = new THREE.Group(); this.tiles = new WeakMap(); this.sign = ''; this.uni = { ...U, reach: { value: 600 } }; city.root.add(this.root);
    const mk = (g, n, attrs, list) => { const o = { max: n, attrs: {}, n: 0, mesh: [] }; for (const [k, s] of attrs) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); o.attrs[k] = a; } for (const [v, f, order, more] of list) { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.uni, vertexShader: v, fragmentShader: f, ...more })); m.frustumCulled = false; m.renderOrder = order; m.matrixAutoUpdate = false; m.userData.sun = more?.sun; delete m.material.sun; this.root.add(m); o.mesh.push(m); } o.g = g; return o; };
    const q0 = city.q.lod, k = q0 < 1 ? .45 : 1, sten = (o = {}) => ({ blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 64, stencilFunc: THREE.EqualStencilFunc, ...o }), solid = { stencilWrite: true, stencilRef: 0, stencilZPass: THREE.ReplaceStencilOp }, once = sten({ stencilZPass: THREE.IncrementStencilOp }), item = [['at', 4], ['dim', 4], ['hue', 3]];
    const flat = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); return g; }, yard = flat(); yard.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, -.5, .5, 0, .5, .5, 0], 3));
    this.pools = { edge: mk(flat(), 26000 * k | 0, [['rim', 4], ['tall', 4]], [[COPEV, COPEF, 1.1, solid], [DIRTV, DIRTF, 1.15, sten()], [CASTV, DARK, 1.2, once]]), yard: mk(yard, 1500, item, [[YARDV, YARDF, 1.1, solid]]) };
    for (const s in SHAPES) this.pools[s] = mk(SHAPES[s], ({ box: 14000, tank: 2600, dish: 3600, solar: 700 })[s] * k | 0, item, [[THINGV, THINGF, 1.3, {}], [THINGS, DARK, 1.2, once]]);
    for (const p in this.pools) for (const m of this.pools[p].mesh) if (m.material.vertexShader === THINGS && p !== 'box' && q0 < 1) m.visible = false; else if (m.material.vertexShader === CASTV || m.material.vertexShader === THINGS) m.userData.sun = true;
  }
  // buildings by square, once per map tile
  sort(t) { const c = new Map(), { V, offs } = t.pick; for (let b = 0; b < t.n; b++) { const i = offs[b] * 2, k = Math.floor((V[i] / 10 + t.org[0]) / CELL) + ',' + Math.floor((V[i + 1] / 10 + t.org[1]) / CELL); (c.get(k) || c.set(k, { list: [] }).get(k)).list.push(b); }
    for (const [k, v] of c) { const [i, j] = k.split(',').map(Number); let z = 0; for (const b of v.list) z = Math.max(z, (t.pick.B[b * 5 + 2] + Math.max(0, t.pick.B[b * 5 + 3])) / 10); v.x = (i + .5) * CELL; v.y = (j + .5) * CELL; v.ball = new THREE.Sphere(new THREE.Vector3(v.x, v.y, z - 10), CELL * .82); v.id = k; } return c; }
  update(eye, frustum) {
    const q = this.city.q, reach = 780 * q.lod, marks = this.city.marks?.() || 0; this.uni.reach.value = reach; if (marks !== this.seen) { this.seen = marks; this.tiles = new WeakMap(); this.sign = ''; }
    const want = []; for (const t of this.city.tiles.values()) { if (!t.g?.visible || t.d > reach) continue; let c = this.tiles.get(t); if (!c) { if (t.old = (t.old || 0) + 1, t.old < 4) continue; this.tiles.set(t, c = this.sort(t)); } for (const v of c.values()) { const d = Math.hypot(Math.max(0, Math.abs(v.x - eye.x) - CELL / 2), Math.max(0, Math.abs(v.y - eye.y) - CELL / 2), Math.max(0, eye.z - v.ball.center.z)); if (d < reach && frustum.intersectsSphere(v.ball)) want.push([d, v, t]); } }
    want.sort((a, b) => a[0] - b[0]); const clock = performance.now(); for (const [, v, t] of want) if (!v.out) { if (performance.now() - clock > 5) break; v.out = this.fill(t, v); }
    const near = q.lod < 1 ? .42 : .6, sun = this.city.shadows && U.shade.value > .03, sign = want.map(w => (w[1].out ? '' : '-') + (w[0] > reach * near ? '~' : '') + w[1].id).sort().join(); this.root.visible = want.length > 0;
    for (const p in this.pools) for (const m of this.pools[p].mesh) if (m.userData.sun) m.visible = sun; if (sign === this.sign) return; this.sign = sign;
    for (const p in this.pools) { const o = this.pools[p]; let n = 0; for (const [d, { out }] of want) { if (!out) continue; const far = d > reach * near; const k = Math.min(far && out[p].big != null ? out[p].big : out[p].n, o.max - n); if (k <= 0) continue; for (const a in o.attrs) { const s = o.attrs[a].itemSize; o.attrs[a].array.set(out[p][a].subarray(0, k * s), n * s); } n += k; } o.g.instanceCount = n; for (const a in o.attrs) { o.attrs[a].clearUpdateRanges(); o.attrs[a].addUpdateRange(0, n * o.attrs[a].itemSize); o.attrs[a].needsUpdate = true; } }
  }
  fill(t, cell) {
    const { B, V, Rr, offs } = t.pick, [X, Y] = t.org, li = t.wall.geometry.attributes.lift.array, tone = t.wall.geometry.attributes.tone.array, spot = t.roof.geometry.attributes.spot.array, mid = t.roof.geometry.attributes.mid.array, L = {}; for (const p in this.pools) { L[p] = {}; for (const a in this.pools[p].attrs) L[p][a] = []; }
    if (!t.rings) { t.rings = new Uint32Array(t.n); let q = 0; for (let b = 0; b < t.n; b++) { t.rings[b] = q; q += B[b * 5]; } }
    if (!t.lofts) { t.lofts = []; const s = t.box.children[1].geometry.attributes.spot; for (let i = 0; i < s.count; i += 4) { const x = (s.getX(i) + s.getX(i + 2)) / 20 + X, y = (s.getY(i) + s.getY(i + 2)) / 20 + Y; if (s.getZ(i)) t.lofts.push([x, y, s.getZ(i) / 10, Math.atan2(s.getY(i + 1) - s.getY(i), s.getX(i + 1) - s.getX(i)), Math.hypot(s.getX(i + 1) - s.getX(i), s.getY(i + 1) - s.getY(i)) / 10, Math.hypot(s.getX(i + 2) - s.getX(i + 1), s.getY(i + 2) - s.getY(i + 1)) / 10]); } }
    const add = (p, x, y, z, a, sx, sy, sz, c) => { L[p].at.push(x, y, z, a); L[p].dim.push(sx, sy, sz, 0); L[p].hue.push(...c); };
    for (const b of cell.list) {
      const kind = B[b * 5 + 1], z = B[b * 5 + 2] / 10, h = B[b * 5 + 3] / 10, e0 = t.cw[b]; if (h < 0 || !li[e0 * 2 + 1] || kind === 3) continue; const roof = spot[offs[b] * 4 + 2] / 10, top = z + li[e0 * 2 + 1] / 10, P = []; let v = offs[b], area = 0;
      for (let r = 0; r < B[b * 5]; r++) { const n = Rr[t.rings[b] + r], q = []; for (let i = 0; i < n; i++, v++) q.push([V[v * 2] / 10 + X, V[v * 2 + 1] / 10 + Y]); P.push(q); }
      const o = P[0], c = [tone[e0 * 4], tone[e0 * 4 + 1], tone[e0 * 4 + 2]], S = Math.round(Math.abs(o[0][0] * 7 + o[0][1] * 13)) % 9973; let k = 0; const R = () => hash(S + ++k * 17.3), C = c.map(q => q / 255);
      let ang = 0, best = 0; for (let i = 0; i < o.length; i++) { const p = o[i], q = o[(i + 1) % o.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); area += (p[0] * q[1] - q[0] * p[1]) / 2; if (l > best) { best = l; ang = Math.atan2(q[1] - p[1], q[0] - p[0]); } }
      if (top - roof > .2 && kind !== 5) for (const q of P) for (let i = 0; i < q.length; i++) { const p = q[i], s = q[(i + 1) % q.length]; if (Math.hypot(p[0] - s[0], p[1] - s[1]) < .4) continue; L.edge.rim.push(...p, ...s); L.edge.tall.push(roof, top, c[0] * 65536 + c[1] * 256 + c[2], 0); }
      if (area < 28 || kind === 2 && area < 120) continue;
      // free spots on the roof, away from the edge and from each other
      const co = Math.cos(ang), si = Math.sin(ang), u0 = o.map(p => p[0] * co + p[1] * si), w0 = o.map(p => p[1] * co - p[0] * si), x0 = Math.min(...u0), x1 = Math.max(...u0), y0 = Math.min(...w0), y1 = Math.max(...w0), taken = t.lofts.filter(l => Math.abs(l[0] - o[0][0]) < 60 && Math.abs(l[1] - o[0][1]) < 60).map(l => [l[0], l[1], Math.max(l[4], l[5]) * .62]);
      const gap = (x, y) => { let inn = false, d = 1e9; for (const q of P) for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const [ax, ay] = q[i], [bx, by] = q[j]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) inn = !inn; const dx = bx - ax, dy = by - ay, k = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - ax - dx * k, y - ay - dy * k)); } return inn ? d : -1; };
      const free = (r, tries = 7, keep = 0) => { for (let i = 0; i < tries; i++) { const u = x0 + (x1 - x0) * R(), w = y0 + (y1 - y0) * R(), x = u * co - w * si, y = u * si + w * co; if (gap(x, y) < r + .35 || taken.some(q => Math.hypot(q[0] - x, q[1] - y) < q[2] + r)) continue; taken.push([x, y, r + keep]); return [x, y]; } };
      const white = [.93, .89, .81], grey = [.62, .62, .60], dark = [.34, .34, .35], south = -Math.PI / 2, d = (n, f) => { for (let i = 0; i < n; i++) f(i); };
      const loft = t.lofts.find(l => gap(l[0], l[1]) > 1), floors = Math.max(1, Math.round(h / 3.1)), sheets = (p, l, a) => { const ca = Math.cos(a), sa = Math.sin(a); for (const s of [-1, 1]) add('box', p[0] + ca * l / 2 * s, p[1] + sa * l / 2 * s, roof, a, .07, .07, 1.9, dark); add('box', ...p, roof + 1.83, a, l, .03, .03, dark); let s = -l / 2 + .3; while (s < l / 2 - .5) { const w = .45 + R() * 1.1, hh = .6 + R() * .8, x = Math.min(w, l / 2 - .2 - s); if (R() < .82) add('box', p[0] + ca * (s + x / 2), p[1] + sa * (s + x / 2), roof + 1.85 - hh, a, x, .04, hh, CLOTH[R() * 8 | 0]); s += w + .12; } };
      const yard = (m, w, l, a) => { if (kind === 4 && R() < .28) { add('box', ...m, roof, a, w, l, .55, white); add('box', ...m, roof + .55, a, w * .86, l * .86, .25, [.62, .68, .66]); } else add('yard', ...m, roof, a, w, l, Math.max(3, Math.min(h - .8, 9)), [R(), 0, 0]); };
      // a big block of the medina is many houses, each with its courtyard, stairs and low walls around the terrace (the same grid colours the roof in city.js)
      if (kind === 4 && area > 330) {
        const m = offs[b] * 4, E = 10 + spot[m + 3] * .03, A = mid[m + 3] * .001, ca = Math.cos(A), sa = Math.sin(A), ox = mid[m] / 10 + X, oy = mid[m + 1] / 10 + Y, at = (i, j) => [ox + (i * ca - j * sa) * E, oy + (i * sa + j * ca) * E], N = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / E) + 1, wall = (p, a) => { if (gap(...p) > .5) add('box', ...p, roof, a, E / 4 + .02, .2, 1 + hash(S + Math.round(p[0] + p[1])) * .1, C); };
        for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
          for (let s = 0; s < 4; s++) { if (hash(S + i * 31 + j * 7) > .2) wall(at(i, j + (s + .5) / 4), A + Math.PI / 2); if (hash(S + i * 13 + j * 57) > .2) wall(at(i + (s + .5) / 4, j), A); }
          const c0 = at(i + .5, j + .5), g = gap(...c0); if (g < 2.4) continue; const w = E * (.34 + R() * .14), l = E * (.34 + R() * .14), k = R();
          if (k < .72 && g > w * .72 && !taken.some(q => Math.hypot(q[0] - c0[0], q[1] - c0[1]) < q[2] + w * .7)) { yard(c0, w, l, A); taken.push([...c0, w * .6]); }
          const sx = R() < .5 ? -1 : 1, sy = R() < .5 ? -1 : 1, st = at(i + .5 + sx * .36, j + .5 + sy * .33); if (gap(...st) > 1.6 && k < .85) { const hh = 2.2 + R() * .5; add('box', ...st, roof, A, 2.2, 2.8, hh, C); add('box', ...st, roof + hh, A, 2.4, 3, .1, white); taken.push([...st, 1.8]); if (R() < .3) add('tank', ...st, roof + hh, 0, 1.1, 1.1, 1.2, R() < .3 ? [.24, .43, .64] : white); }
          const di = at(i + .5 - sx * .38, j + .5 + sy * .36), ds = .85 + R() * .4; if (gap(...di) > .8 && R() < .75) { add('dish', ...di, roof, south + (R() < .4 ? .55 : 0), ds, ds, ds, white); taken.push([...di, .5]); }
          const wa = at(i + .5 + sx * .05, j + .5 - sy * .38); if (R() < .38 && gap(...wa) > 2.2) { sheets(wa, 3 + R() * 1.6, A); taken.push([...wa, 1.6]); }
        } d(Math.min(12, area / 220), () => { const p = free(.7, 4); if (p) add(R() < .4 ? 'tank' : 'box', ...p, roof, ang, .9, .9, .6 + R() * .6, R() < .5 ? grey : white); }); continue;
      }
      // courtyards first: they need the middle
      if (kind === 4 && area > 70 && R() < .72 || kind === 2 && area > 420 && R() < .7) { let m = null, g = 0; for (let i = 1; i < 8; i++) for (let j = 1; j < 8; j++) { const u = x0 + (x1 - x0) * i / 8, w = y0 + (y1 - y0) * j / 8, x = u * co - w * si, y = u * si + w * co, a = gap(x, y); if (a > g && !taken.some(q => Math.hypot(q[0] - x, q[1] - y) < q[2] + Math.min(a * .5, 2))) { g = a; m = [x, y]; } }
        if (g > 2.3) { const s = Math.min(g * (kind === 2 ? 1 : .8), 9), w = s * (.8 + R() * .4), l = s * (.8 + R() * .4), a = ang; taken.push([...m, Math.max(w, l) * .72]); yard(m, w, l, a); } }
      if (loft && kind !== 5) { const [x, y, zz, a, lx, ly] = loft, ca = Math.cos(a), sa = Math.sin(a), at = (i, j) => [x + i * ca - j * sa, y + i * sa + j * ca]; add('box', ...at(0, -ly / 2 - .02), roof, a, .95, .1, 2, R() < .5 ? [.36, .24, .16] : [.40, .52, .58]); add('box', x, y, zz, a, lx + .3, ly + .3, .14, white); if (R() < .45) add('tank', ...at((R() - .5) * lx * .4, 0), zz + .14, 0, 1.25, 1.25, 1.35, R() < .35 ? [.24, .43, .64] : white); else if (R() < .6) add('dish', ...at(lx * .3, ly * .2), zz + .1, south, 1.15, 1.15, 1.15, white); }
      if (kind === 5) { d(Math.min(8, area / 500), () => { const p = free(1.2); if (p) add('box', ...p, roof, ang, 1.6, 1.6, .9, [.72, .73, .74]); }); continue; }
      if (kind === 1 || area > 900) { // offices and big blocks: machine rooms and rows of cooling units
        if (area > 260) { const p = free(3.4, 9); if (p) { add('box', ...p, roof, ang, 6.2, 4.2, 2.9, C); add('box', ...p, roof + 2.9, ang, 6.6, 4.6, .16, white); } }
        d(Math.min(5, 1 + area / 420), () => { const p = free(3, 6); if (!p) return; const n = 2 + (R() * 3 | 0); for (let i = 0; i < n; i++) { const s = (i - (n - 1) / 2) * 1.7, x = p[0] + s * co, y = p[1] + s * si; add('box', x, y, roof + .15, ang, 1.3, 1, 1.25, [.80, .81, .80]); add('tank', x, y, roof + 1.4, 0, .8, .8, .12, dark); } });
        d(Math.min(6, area / 300), () => { const p = free(.7); if (p) add(R() < .5 ? 'tank' : 'box', ...p, roof, ang, .7, .7, .5 + R() * .7, grey); }); if (kind === 1) continue;
      }
      const flats = Math.max(1, Math.min(14, area * floors / 170)), small = kind === 4;
      d(Math.min(9, flats * (small ? .8 : .75) + R()), () => { const p = free(.6, 5); if (p) { const s = .85 + R() * .55; add('dish', ...p, roof, south + (R() < .4 ? .55 : 0) + (R() - .5) * .16, s, s, s, R() < .8 ? [.86, .86, .84] : [.55, .53, .50]); } });
      d(Math.min(5, flats * .4 + R() * .9), () => { const p = free(.95, 5); if (!p) return; const f = R(); if (f < .3) add('box', ...p, roof, ang, 1.5, 1.2, 1.1, [.80, .77, .71]); else { add('box', ...p, roof, ang, 1.1, 1.1, .5, grey); add('tank', ...p, roof + .5, 0, 1.15, 1.15, 1.3, f < .48 ? [.24, .43, .64] : f < .62 ? [.15, .16, .18] : [.84, .85, .84]); } });
      if (R() < (small ? .1 : .3)) { const p = free(1.4, 6); if (p) add('solar', ...p, roof, south, 1, 1, 1, [.80, .82, .84]); }
      // washing: two posts, a line, and sheets that differ
      if (area > 55 && R() < (small ? .5 : .42)) { const l = Math.min(6.5, 2.6 + R() * 4), p = free(l * .42, 7), a = ang + (R() < .5 ? Math.PI / 2 : 0); if (p) sheets(p, l, a); }
      // cooling units, vents, a low wall between two terraces, and things kept up there
      d(Math.min(5, flats * .3 + R()), () => { const p = free(.7, 4); if (p) add('box', ...p, roof, ang, .9, .38, .7, [.88, .88, .86]); });
      d(Math.min(5, area / 90 + R()), () => { const p = free(.35, 4); if (p) add('box', ...p, roof, ang, .45, .45, .7 + R() * .5, C); });
      if (!small && area > 160 && R() < .5) { const p = free(2, 6); if (p) { const a = ang + (R() < .5 ? Math.PI / 2 : 0), l = Math.min(7, gap(...p) * 1.7); add('box', ...p, roof, a, l, .16, 1.1, C); } }
      if (R() < .3) { const p = free(1, 4); if (p) add('box', ...p, roof, ang + R(), 1 + R(), .7 + R() * .6, .3 + R() * .4, [[.45, .34, .25], [.62, .60, .55], [.55, .30, .22]][R() * 3 | 0]); }
    }
    const out = {}; for (const p in L) { if (L[p].dim) { const big = [], small = []; for (let i = 0; i < L[p].dim.length / 4; i++) (Math.max(L[p].dim[i * 4], L[p].dim[i * 4 + 1], L[p].dim[i * 4 + 2]) > 1.7 && L[p].dim[i * 4] > .2 && L[p].dim[i * 4 + 1] > .09 ? big : small).push(i); const all = big.concat(small); for (const a in L[p]) { const s = this.pools[p].attrs[a].itemSize; L[p][a] = all.flatMap(i => L[p][a].slice(i * s, i * s + s)); } L[p].big = big.length; }
      const big = L[p].big; delete L[p].big; out[p] = { n: 0, big }; for (const a in L[p]) { out[p][a] = new Float32Array(L[p][a]); out[p].n = out[p][a].length / this.pools[p].attrs[a].itemSize; } } return out;
  }
}
