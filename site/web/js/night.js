// The city after dark: where every street lamp stands, the light it throws on ground, walls and roofs, and its glow.
// Fetched when it gets dark. The lamps are drawn into two light maps seen from above, a sharp one around the visitor and a wide one;
// street() in city.js reads them. r: warm lamps, g: white lamps, b: brightness times lamp height / 100.
// Lamp places are made up from the mapped streets: along each road, at the edge, on alternating sides. Colours are an assumption.
import * as THREE from 'three';
import { U, LIGHT } from './city.js';
import { grab, net } from './packs.js';
import { policeLamps } from './police-far.js';
import { mmviLamps } from './mmvi-far.js';
import { libraryLamps } from './library-far.js';
import { essaisLamps } from './essais-far.js';
import { parkLamps } from './theatre-park.js';
import { coastLamps } from './coast-far.js';
import { mosqueLamps } from './assounna-far.js';
import { chellahLamps } from './chellah-far.js';
import { agdalLamps } from './agdal-far.js';
import { airportLamps } from './airport-far.js';
import { gareLamps, gareTop } from './gare-far.js';
import { SPOT, avenueSite } from './salesights-far.js';
import { kamraLamps } from './kamra-far.js';
import { beachLamps, deckTop } from './plages-far.js';
import { marinaLamps, marinaTop } from './marina-far.js';
import { kasbahLamps } from './kasbah.js';
import { avenueLamps } from './avenue.js';
import { ground, toLngLat, clamp, smooth } from './geo.js';

const N = 7;                                                         // numbers per lamp: x, y, z of the head, direction from the pole to the road, kind, white or warm
export const KIND = { street: 0, avenue: 1, lane: 2, model: 3, lantern: 1.3, spot: 4, wash: 5 };     // lane: a low lantern; model: the post belongs to a detailed bridge; lantern: an avenue's tall post with a bowed arm and a glass lantern; spot: a small light in the ground; wash: light only, nothing to see
const ROAD = { motorway: [36, 8.5, 10, 1, 1], trunk: [34, 7.5, 9.5, 1, 1], primary: [32, 6.5, 9, 1, 1], secondary: [32, 5.5, 8.5, 1, 0], tertiary: [32, 4.6, 7.5, 0, 0] };   // spacing, distance from the middle, height, kind, white
// the avenue at the aqueduct of Salé: its lamps stand on the strips between the carriageways, not in the road
const aqueductLamps = () => { const [X, Y, t] = SPOT[2], C = Math.cos(t), N = Math.sin(t), at = (x, z) => [X + x * C + z * N, Y + x * N - z * C]; return { outline: avenueSite(), rows: [[-2.9, 97], [-2.9, 69], [-2.65, 41], [-2.9, 15], [-3.1, -19], [-3.8, -47], [-4.4, -75], [-4.9, -102], [-5.4, -128]].flatMap(([x, z], i) => { const k = i % 2 ? 1 : -1; return [...at(x, z), 29.1 - .0165 * z, k * C, k * N, 1, 0]; }) }; };
const rnd = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };
const inside = (p, x, y) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
const able = gl => gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');

export class Night {
  constructor(city) {
    this.c = city; this.own = new Map([['police', policeLamps()], ['agdal', agdalLamps()], ['airport', airportLamps()], ['gare', gareLamps()], ['kamra', kamraLamps()], ['aqueducsale', aqueductLamps()], ['beach', beachLamps()], ['marina', marinaLamps()], ['mmvi', mmviLamps()], ['bnrm', libraryLamps()], ['essais', essaisLamps()], ['assounna', mosqueLamps()], ...kasbahLamps().map((l, i) => ['kasbah' + i, l]), ['chellah', chellahLamps()], ['park', parkLamps()], ['coast', coastLamps()], ['nasr', avenueLamps(KIND.lantern, KIND.spot)]]); this.lanes = null; this.heard = []; this.at = null; this.dirty = true;
    this.weak = city.q.light || city.q.lod < .5; this.able = !!able(city.r.getContext());
    this.heads(); this.poles(); this.maps(); this.floor(); this.build(); this.small();
  }
  // --- where the lamps are
  // other modules: own lamps for an area (outline in metres), rows of the seven numbers above; the usual ones there give way
  setLamps(id, outline, rows) { this.own.set(id, { outline, rows }); return this.calmly(); }
  onLamps(f) { this.heard.push(f); f(this.list); }
  build() { const g = this.gather(); while (!g.next().done); }
  // with the small streets there are some 60,000 lamps: place them in slices, so that the map keeps moving
  async calmly() { const g = this.job = this.gather(); await new Promise(r => setTimeout(r)); if (this.job !== g) return;   // several areas often report in one go: count once
    for (let t = performance.now(); !g.next().done;) if (performance.now() - t > 6) { await new Promise(r => setTimeout(r)); if (this.job !== g) return; t = performance.now(); } }
  *gather() {
    const out = [], o = {}, seen = new Map(), G = 16, cell = (x, y) => Math.floor(x / G) * 1e5 + Math.floor(y / G), owned = [...this.own.values()], edge = (p, m = 0) => { const x = p.map(q => q[0]), y = p.map(q => q[1]); return [Math.min(...x) - m, Math.min(...y) - m, Math.max(...x) + m, Math.max(...y) + m]; }, lit = (this.c.lit || []).map(d => [d, edge(d, 13)]), outlines = owned.filter(p => p.outline).map(p => [p.outline, edge(p.outline)]), far = (b, x, y) => x < b[0] || y < b[1] || x > b[2] || y > b[3];
    const close = (x, y, r) => { const k = cell(x, y); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const l = seen.get(k + a * 1e5 + b); if (l) for (let i = 0; i < l.length; i += 2) { const u = l[i] - x, v = l[i + 1] - y; if (u * u + v * v < r * r) return true; } } return false; };
    const deck = (x, y) => lit.some(([d, b]) => !far(b, x, y) && d.some((a, i) => { const b = d[i + 1]; if (!b) return false; const u = b[0] - a[0], v = b[1] - a[1], t = clamp(((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1), 0, 1); return Math.hypot(a[0] + u * t - x, a[1] + v * t - y) < 13; }));
    const put = (x, y, z, dx, dy, kind, white, r) => { if (r && close(x, y, r)) return; const k = cell(x, y); let l = seen.get(k); if (!l) seen.set(k, l = []); l.push(x, y); out.push(x, y, z, dx, dy, kind, white); };
    for (const { rows } of owned) for (let i = 0; i < rows.length; i += N) put(...rows.slice(i, i + N), 0);
    for (const h of this.c.heads || []) put(...h, 0, 0, KIND.model, 1, 0);
    const free = (x, y) => !outlines.some(([p, b]) => !far(b, x, y) && inside(p, x, y));
    for (const r of this.c.roads) { yield; const [step, side, high, kind, white] = ROAD[r.c]; for (let s = 10, i = 0; s < r.path.length; s += step, i++) { r.path.at(s, o); const l = Math.hypot(o.dx, o.dy) || 1, k = i % 2 ? 1 : -1, nx = -o.dy / l * k, ny = o.dx / l * k, x = o.x + nx * side, y = o.y + ny * side; if (free(x, y) && !deck(o.x, o.y)) put(x, y, o.z + high, -nx, -ny, kind, white, 13); } }
    if (this.lanes) for (const { kind, p } of this.lanes) { yield; let s = 12, i = 0; for (let j = 1; j < p.length; j++) { const [ax, ay] = p[j - 1], [bx, by] = p[j], l = Math.hypot(bx - ax, by - ay) || 1; for (; s < l; s += kind ? 22 : 30, i++) { const t = s / l, k = i % 2 ? 1 : -1, nx = -(by - ay) / l * k, ny = (bx - ax) / l * k, side = kind ? 1.6 : 3.4, x = ax + (bx - ax) * t + nx * side, y = ay + (by - ay) * t + ny * side; if (free(x, y)) put(x, y, ground(...toLngLat(x, y)) + (kind ? 4.2 : 6.5), -nx, -ny, kind, 0, kind ? 15 : 19); } s -= l; } }
    this.list = new Float32Array(out); this.c.lampAt = this.list; this.n = out.length / N; out.length = 0; seen.clear(); this.dirty = true;
    const g = this.glow.geometry, b = new THREE.InterleavedBuffer(this.list, N); g.setAttribute('position', new THREE.InterleavedBufferAttribute(b, 3, 0)); g.setAttribute('aim', new THREE.InterleavedBufferAttribute(b, 4, 3)); g.setDrawRange(0, this.n);
    for (const f of this.heard) f(this.list);
  }
  async small() {                                                    // the small streets come after the first view
    while (net.pending || !window.rabat?.ready) await new Promise(r => setTimeout(r, 1500));
    let b; try { b = Uint8Array.from(atob(await (await grab('guide/lanes.txt')).text()), c => c.charCodeAt(0)); } catch { net.failed.delete('guide/lanes.txt'); return; }
    let i = 0; const get = () => { let n = 0, s = 0, v; do { v = b[i++]; n |= (v & 127) << s; s += 7; } while (v > 127); return n & 1 ? -(n + 1) / 2 : n / 2; }, L = [];
    while (i < b.length) { const kind = get(), n = get(), p = []; let x = 0, y = 0; for (let k = 0; k < n; k++) p.push([x += get(), y += get()]); L.push({ kind, p }); }
    await new Promise(r => setTimeout(r, 30)); this.lanes = L; await this.calmly();
  }

  // --- the light maps
  maps() {
    const rt = (n, mips) => new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: mips ? THREE.LinearMipmapNearestFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: mips, depthBuffer: false });
    this.near = rt(this.weak ? 512 : 1024, false); this.wide = rt(1024, true); this.cam = new THREE.Camera(); this.draw = new THREE.Scene();
    this.splat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { box: { value: new THREE.Vector4() }, px: { value: 1024 } },
      vertexShader: `attribute vec4 aim; uniform vec4 box; uniform float px; varying vec4 v; void main(){ float lane=step(1.5,aim.z)*step(aim.z,2.5), big=step(.5,aim.z)*step(aim.z,1.5), wash=step(3.5,aim.z), R=lane>.5?20.:wash>.5?17.:big>.5?48.:36.; vec2 p=position.xy+aim.xy*(lane>.5?.3:1.8); gl_Position=vec4((p-box.xy)/box.z*2.,0.,1.); gl_PointSize=2.*R/box.z*px; v=vec4(aim.w,position.z,lane>.5?.6:aim.z>4.5?.66:wash>.5?.34:big>.5?1.15:.85,R/(lane>.5?4.5:wash>.5?6.:big>.5?9.:7.)); }`,
      fragmentShader: 'varying vec4 v; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; float w=1.-d*d, q=d*v.w, e=v.z*w*w/pow(1.+q*q,1.25); gl_FragColor=vec4(e*(1.-v.x),e*v.x,e*v.y*.01,1.); }' });
    const p = new THREE.Points(this.glow.geometry, this.splat); p.frustumCulled = false; this.draw.add(p);
    // the floodlights of the old walls and the minarets also reach the ground in front of them
    const W = []; for (const l of this.c.wallData?.w || []) for (let i = 0; i + 1 < l.length; i++) { const [x0, y0, z0] = l[i], [x1, y1, z1] = l[i + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 9); for (let k = 0; k < n; k++) { const t = (k + .5) / n; W.push(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t + 5, 0, 0, 4, 0); } }
    for (const [x, y, z] of this.c.minData || []) W.push(x, y, z + 7, 0, 0, 4, 0);
    const g = new THREE.BufferGeometry(), b = new THREE.InterleavedBuffer(new Float32Array(W), N); g.setAttribute('position', new THREE.InterleavedBufferAttribute(b, 3, 0)); g.setAttribute('aim', new THREE.InterleavedBufferAttribute(b, 4, 3)); const q = new THREE.Points(g, this.splat); q.frustumCulled = false; this.draw.add(q);
  }
  bake(t, x, y, size) { const r = this.c.r; this.splat.uniforms.box.value.set(x, y, size, 0); this.splat.uniforms.px.value = t.width; r.setRenderTarget(t); r.setClearColor(0, 0); r.clear(true, false, false); r.render(this.draw, this.cam); r.setRenderTarget(null); return new THREE.Vector4(x, y, 1 / size, 1); }

  // --- light on the ground: a sheet over the land that brightens what is drawn below it
  floor() {
    const phone = this.c.q.lod < 1, n = phone ? 100 : 150, P = new Float32Array(n * n * 3), I = []; this.span = Array.from({ length: n }, (_, i) => { const t = i / (n - 1) * 2 - 1; return Math.sinh(t * 4.2) / Math.sinh(4.2) * 9000; });
    for (let j = 0; j + 1 < n; j++) for (let i = 0; i + 1 < n; i++) { const a = j * n + i; I.push(a, a + 1, a + n, a + n, a + 1, a + n + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I);
    const mk = (dst, out) => new THREE.ShaderMaterial({ uniforms: { ...U }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: dst, blendDst: THREE.OneFactor,
      vertexShader: LIGHT + 'varying vec3 w; void main(){ w=position; vec3 p=w; p+=normalize(eye-p)*min(4.,.02*length(eye-p)+.5); gl_Position=projectionMatrix*vec4(p,1.); }',
      fragmentShader: LIGHT + `varying vec3 w; void main(){ vec3 e=street(w,vec3(0.,0.,1.))*exp(-pow(length(w-eye)/far,1.6)); ${out} gl_FragColor=vec4(e,1.); }` });
    // the first pass shows more of the photo, the second adds light, because the photo is nearly black in places
    const passes = [mk(THREE.DstColorFactor, 'e/=1.+.35*max(e.r,max(e.g,e.b));'), mk(THREE.OneFactor, `e=(e-.05)*${phone ? '.58' : '.42'}/(1.+.7*max(e.r,max(e.g,e.b)));`)].slice(phone ? 1 : 0);   // phones draw only the second one, stronger
    this.sheet = passes.map((m, i) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = -.45 + i * .01; o.visible = false; this.c.scene.add(o); return o; });
  }
  // the streets know the ground more exactly (soil, from streets.js): the light must not sink below their paving
  drape(cx, cy) { const g = this.heights(cx, cy); let r; while (!(r = g.next()).done); this.lay(r.value); }
  lay(p) { const a = this.sheet[0].geometry.attributes.position; a.array.set(p); a.needsUpdate = true; }
  // the heights under the sheet, a few rows at a time: all of them at once stop the map for a tenth of a second
  *heights(cx, cy) { const s = this.span, n = s.length, p = new Float32Array(n * n * 3); for (let j = 0, k = 0; j < n; j++) { for (let i = 0; i < n; i++) { const x = cx + s[i], y = cy + s[j]; p[k++] = x; p[k++] = y; p[k++] = Math.max(ground(...toLngLat(x, y)), this.c.soil?.(x, y) || 0, gareTop(x, y), marinaTop(x, y), deckTop(x, y, 14)) + .5; } yield; } return p; }

  // --- the lamps themselves: a small bright head with a soft halo
  heads() {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { night: U.night, eye: U.eye, scale: { value: 1000 }, dpr: { value: 1 } },
      vertexShader: `attribute vec4 aim; uniform vec3 eye; uniform float night,scale,dpr; varying vec3 c; varying float soft; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
        void main(){ float r=h(position.xy), lane=step(1.5,aim.z)*step(aim.z,2.5), on=smoothstep(.34+.26*r,.40+.26*r,night); vec3 p=position; p.xy+=aim.xy*(lane>.5?.3:1.8); float d=length(p-eye), s=scale/d*(aim.z>3.5?.8:lane>.5?2.2:3.4); p+=normalize(eye-p)*.5; gl_Position=projectionMatrix*vec4(p,1.);
          float lo=1.8*dpr, a=clamp(s/lo,.0,1.); a=mix(a*a,1.,.16); soft=smoothstep(4.*dpr,14.*dpr,s); gl_PointSize=clamp(s,lo,34.*dpr); c=mix(vec3(1.,.66,.34),vec3(1.,.88,.70),aim.w)*(.86+.28*h(position.yx))*a*on*(lane>.5?.7:1.); if(on<=0.||aim.z>4.5) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: 'varying vec3 c; varying float soft; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; float halo=exp(-d*d*4.5)*(1.-d), core=smoothstep(mix(.9,.26,soft),mix(.2,.12,soft),d); gl_FragColor=vec4(c*(halo*mix(.8,.38,soft)+core*mix(.7,1.,soft)),1.); }' });
    this.glow = new THREE.Points(new THREE.BufferGeometry(), m); this.glow.frustumCulled = false; this.c.scene.add(this.glow);
  }

  // the posts near the visitor: a pole at the kerb with an arm over the road; in lanes a low lantern on a thinner pole
  poles() {
    const P = [], K = [], box = (x0, x1, y, z0, z1, k) => { const g = new THREE.BoxGeometry(x1 - x0, y, z1 - z0).toNonIndexed(), a = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < a.count; i++) { P.push(a.getX(i) + (x0 + x1) / 2, a.getY(i), a.getZ(i) + (z0 + z1) / 2); K.push(n.getX(i), n.getY(i), n.getZ(i), k); } };
    box(-.09, .09, .18, 0, 1, 0); box(0, 1.5, .1, 0, .1, 1); box(1.4, 2.2, .3, -.02, .12, 2);
    // the lantern: a stepped foot, a ring, the bow, a hook and the glass with its cap. Fourth number: 4 iron, 5 glass
    const turned = (R, k, x = 0, n = 8) => { const g = new THREE.LatheGeometry(R.map(q => new THREE.Vector2(q[0], q[1])), n).rotateX(Math.PI / 2).toNonIndexed(), a = g.attributes.position, m = g.attributes.normal; for (let i = 0; i < a.count; i++) { P.push(a.getX(i) + x, a.getY(i), a.getZ(i)); K.push(m.getX(i), m.getY(i), m.getZ(i), k); } };
    turned([[.3, -8.7], [.3, -8.2], [.2, -7.9], [.17, -7.1], [.24, -7], [.11, -6.8], [.085, -1.5], [.14, -1.4], [.07, -1.25], [.055, 1.05], [.1, 1.15], [0, 1.4]], 4);
    for (let i = 0; i < 9; i++) { const q = t => [1.75 * (1 - Math.cos(t * 2.2)) / 1.589, -.25 + 1.05 * Math.sin(t * 2.2)], [a, b] = q(i / 9), [c, d] = q((i + 1) / 9), l = Math.hypot(c - a, d - b) + .03, g = new THREE.BoxGeometry(l, .06, .06).rotateY(-Math.atan2(d - b, c - a)).toNonIndexed(), e = g.attributes.position, n = g.attributes.normal; for (let j = 0; j < e.count; j++) { P.push(e.getX(j) + (a + c) / 2, e.getY(j), e.getZ(j) + (b + d) / 2); K.push(n.getX(j), n.getY(j), n.getZ(j), 4); } }
    turned([[.05, .6], [.05, .46], [.27, .3], [.3, .26]], 4, 1.75, 6); turned([[.27, .27], [.15, -.3], [0, -.36]], 5, 1.75, 6);
    const g = this.pole = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('part', new THREE.Float32BufferAttribute(K, 4)); g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: `attribute vec4 part,aim; attribute vec3 head; varying vec3 w,n; varying float k;
      void main(){ vec3 p=position; k=part.w; vec2 d=length(aim.xy)>.1?aim.xy:vec2(1.,0.); bool lane=aim.z>1.5; if(k<.5) p=vec3(p.xy*(lane?.6:1.),mix(lane?-5.5:aim.z>.5?-11.:-9.,.05,p.z)); if(lane&&k>.5){ p.x*=k>1.5?.25:.1; p.z*=k>1.5?3.:1.; } if(aim.z>2.5) p*=0.; bool tall=aim.z>1.2&&aim.z<1.5; if(tall!=(k>3.5)) p*=0.; w=head+vec3(d*p.x+vec2(-d.y,d.x)*p.y,p.z); n=vec3(d*part.x+vec2(-d.y,d.x)*part.y,part.z); gl_Position=projectionMatrix*vec4(w,1.); }`,
      fragmentShader: LIGHT + 'varying vec3 w,n; varying float k; void main(){ vec3 N=normalize(n), c=k>3.5?vec3(.07,.17,.14):vec3(.30,.32,.33); vec3 o=shadeit(c,N,1.)+c*street(w,N)*.6; if(k>4.5) o=mix(vec3(.62,.66,.64),vec3(1.25,1.1,.85),night); else if(k>3.5) o+=c*night*.25; else if(k>1.5&&(N.z<-.5||w.z<0.)) o=mix(vec3(.75,.75,.70),vec3(1.,.90,.70),night); else if(k>1.5) o+=vec3(.5,.36,.2)*night; gl_FragColor=vec4(air(o,w),1.); }' });
    this.post = new THREE.Mesh(g, m); this.post.frustumCulled = false; this.post.renderOrder = 1; this.c.scene.add(this.post);
  }
  plant(x, y) {                                                      // only the posts close by
    const R = 520 * Math.max(.5, this.c.q.lod), L = this.list, A = [], B = []; for (let i = 0; i < L.length; i += N) if (Math.abs(L[i] - x) < R && Math.abs(L[i + 1] - y) < R && L[i + 5] < 3) { A.push(L[i], L[i + 1], L[i + 2]); B.push(L[i + 3], L[i + 4], L[i + 5], L[i + 6]); }
    this.pole.dispose(); this.pole.setAttribute('head', new THREE.InstancedBufferAttribute(new Float32Array(A), 3)); this.pole.setAttribute('aim', new THREE.InstancedBufferAttribute(new Float32Array(B), 4)); this.pole.instanceCount = A.length / 3; this.stood = [x, y, this.list];
  }

  // every frame, before the scene is drawn
  update(night) {
    const c = this.c, on = night > .12, z = c.map.getZoom(); this.glow.visible = on; if (c.lamps) c.lamps.visible = false; for (const s of this.sheet) s.visible = on && this.able && z > 12.6;
    const e = c.eye; this.post.visible = z > 16.2 && e.z < 900; if (this.post.visible && (this.stood?.[2] !== this.list || Math.hypot(e.x - this.stood[0], e.y - this.stood[1]) > 90)) this.plant(e.x, e.y);
    if (!on || !this.able) return;
    const h = c.map.transform.height * c.map.getPixelRatio(); this.glow.material.uniforms.scale.value = h * 1.5; this.glow.material.uniforms.dpr.value = c.map.getPixelRatio();
    const [mx, my] = c.middle(), d = Math.hypot(mx - e.x, my - e.y) || 1, k = Math.min(1, 750 / d), x = e.x + (mx - e.x) * k, y = e.y + (my - e.y) * k;
    const px = 2600 / this.near.width, to = [x, y].map(v => Math.round(v / px) * px), off = this.at ? Math.hypot(x - this.at[0], y - this.at[1]) : 1e9, far = off > 1200;
    if (this.dirty || far) { c.r.resetState(); if (this.dirty) U.lampW.value.copy(this.bake(this.wide, 0, 0, 16000)).setW(c.q.lod < 1 ? 300 : 1100);   // w: how far from the eye walls still tell their lit side from the dark one
      if (far) { this.at = to; this.move = null; this.sunk = false; this.drape(...to); } this.dirty = false; return this.light(); }   // new lamps alone do not change the ground below them
    if (!this.move && (this.sunk || off > 260)) { const at = this.sunk ? this.at : to; this.sunk = false; this.move = { at, g: this.heights(...at) }; }
    if (!this.move) return; const t = performance.now(); let r; while (!(r = this.move.g.next()).done && performance.now() - t < 1.5); c.map.triggerRepaint(); if (!r.done) return;
    this.lay(r.value); const { at } = this.move; this.move = null; if (at !== this.at) { this.at = at; c.r.resetState(); this.light(); }
  }
  light() { U.lampN.value.copy(this.bake(this.near, ...this.at, 2600)); U.lampNear.value = this.near.texture; U.lampWide.value = this.wide.texture; }
}
