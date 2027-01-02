// The Three.js layer that lives inside the MapLibre view: sea, landmarks, vehicles, lights.
import { cull } from './cull.js';
import { Prepare, send, oneDepth, sameGround } from './prepare.js';
import * as THREE from 'three';
import { ORIGIN, SHRINK, Path, toLocal, ground, clamp, mix, smooth, secOfDay, weekday } from './geo.js';
import { LANDMARKS, geoms, glow } from './models.js';
import { MONUMENTS, NAMED, ramparts, minarets, cableBridge } from './monuments.js';
import { City, U, flatShadow } from './city.js';
import { grab } from './packs.js';
import { LINES } from './transit.js';
import { Fleet, setOf } from './vehicles.js';
import { Rails } from './rails.js';
import { valley } from './valley.js';
import { safely } from './fault.js';

const V = new THREE.Vector3(), Q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), M4 = new THREE.Matrix4(), S = new THREE.Vector3(), D = new THREE.Vector3(), COL = new THREE.Color(), Z = new THREE.Vector3(0, 0, 1);
export const show = { trees: true, tram: true, train: true, cars: true, flights: true, sea: true, boats: true, people: true };
export const state = { night: 0, sun: { alt: 30, az: 180 }, wave: 1.2, period: 10, wind: 4, windDir: 320, ms: Date.now(), cloud: .2, mpp: 10 };
export const live = { trams: [], trains: [], planes: [] };   // refreshed by main.js

const place = (im, i, x, y, z, dx, dy, dz, sx, sy = sx, sz = sx) => {        // orient +x along d without roll
  const h = Math.hypot(dx, dy) || 1e-6, yaw = Math.atan2(dy, dx), pitch = -Math.atan2(dz, h);
  Q.setFromAxisAngle(Z, yaw).multiply(D2.setFromAxisAngle(Y, pitch)); im.setMatrixAt(i, M4.compose(V.set(x, y, z), Q, S.set(sx, sy, sz)));
};
const D2 = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);

// one mesh per material: a gate with 80 battlements costs one draw call, not 80
export function bake(g) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map(), keep = [];
  g.traverse(o => { if (o === g) return; if (o.isInstancedMesh || o.isLine) { keep.push([o, inv.clone().multiply(o.matrixWorld)]); return; } if (o.isMesh) { if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(o); } });
  const out = new THREE.Group(); out.position.copy(g.position); out.rotation.copy(g.rotation);
  for (const [m, list] of by) { const P = [], N = [], T = [], C = []; for (const o of list) { const q = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(inv.clone().multiply(o.matrixWorld)), n = q.attributes.position.count; for (let i = 0; i < n * 3; i++) { P.push(q.attributes.position.array[i]); N.push(q.attributes.normal.array[i]); } for (let i = 0; i < n * 2; i++) T.push(q.attributes.uv ? q.attributes.uv.array[i] : 0); if (m.vertexColors) for (let i = 0; i < n * 3; i++) C.push(q.attributes.color.array[i]); }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); if (m.vertexColors) b.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); out.add(new THREE.Mesh(b, m)); }
  for (const [o, m] of keep) { m.decompose(o.position, o.quaternion, o.scale); out.add(o); } out.updateMatrixWorld(true); return out;
}

// The places of all objects, once per frame as Three.js does it, but without the hidden ones (most of some 2,000): they are brought up to date when they show again.
const plain = THREE.Object3D.prototype.updateMatrixWorld; let prep = null;
function place3(o, force) {
  o._at = prep.now; if (o.material && (o._ready !== prep.round || o._mask)) prep.gate(o);
  if (o.matrixAutoUpdate) o.updateMatrix();
  if (o.matrixWorldNeedsUpdate || force) { if (o.matrixWorldAutoUpdate) { if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); else o.matrixWorld.copy(o.matrix); } o.matrixWorldNeedsUpdate = false; force = true; }
  for (const c of o.children) if (!c.visible) { if (force) c.matrixWorldNeedsUpdate = true; } else if (c.updateMatrixWorld !== plain) c.updateMatrixWorld(force); else place3(c, force);
}
// Metres from the shore for every 40 m of sea and river within 6 km, up to 510 m: the water near land lets the ground photo through, the water further out covers it.
function shoreDistance(p, ix) {
  const N = 300, C = 40, d = new Float32Array(N * N), at = i => [(p[i * 3] + 6000) / C - .5, (p[i * 3 + 1] + 6000) / C - .5];
  for (let i = 0; i < ix.length; i += 3) {
    const a = at(ix[i]), b = at(ix[i + 1]), c = at(ix[i + 2]), y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))), y1 = Math.min(N - 1, Math.floor(Math.max(a[1], b[1], c[1])));
    for (let y = y0; y <= y1; y++) { let l = 1e9, r = -1e9; for (const [q, s] of [[a, b], [b, c], [c, a]]) if ((q[1] <= y) !== (s[1] <= y)) { const x = q[0] + (s[0] - q[0]) * (y - q[1]) / (s[1] - q[1]); l = Math.min(l, x); r = Math.max(r, x); } for (let x = Math.max(0, Math.ceil(l)), e = Math.min(N - 1, r); x <= e; x++) d[y * N + x] = 1e6; }
  }
  const near = (i, x, y, e) => { for (const [a, b, l] of [[-1, 0, C], [0, -1, C], [-1, -1, C * 1.414], [1, -1, C * 1.414]]) { const X = x + a * e, Y = y + b * e; if (X >= 0 && Y >= 0 && X < N && Y < N) d[i] = Math.min(d[i], d[Y * N + X] + l); } };
  for (let i = 0; i < N * N; i++) near(i, i % N, i / N | 0, 1); for (let i = N * N - 1; i >= 0; i--) near(i, i % N, i / N | 0, -1);
  const t = new THREE.DataTexture(Uint8Array.from(d, v => Math.min(255, v / 2)), N, N, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

const BALL = new THREE.Sphere(), around = p => { const b = new THREE.Box3(); for (const q of p) b.expandByPoint(V.fromArray(q)); const s = b.getBoundingSphere(new THREE.Sphere()); s.radius += 40; return s; };
export class CityLayer {
  id = 'city3d'; type = 'custom'; renderingMode = '3d';
  constructor(quality) { this.q = quality; this.ready = false; }
  onAdd(map, gl) {
    this.map = map;
    const o = window.maplibregl.MercatorCoordinate.fromLngLat(ORIGIN, 0), s = o.meterInMercatorCoordinateUnits(), flat = 1 / (2 * Math.PI * 6378137 * SHRINK);   // our metres come from the earth's radius of the map projection, MapLibre's from a smaller one: with its scale the city lay 7 m off the photo and the street names in Hay Riad
    this.model = new THREE.Matrix4().makeTranslation(o.x, o.y, 0).scale(new THREE.Vector3(flat, -flat, s));
    this.camera = new THREE.Camera(); this.scene = new THREE.Scene(); this.scene.updateMatrixWorld = function () { place3(this, false); };
    this.r = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true }); this.r.autoClear = false;
    this.r.debug.checkShaderErrors = /[?&]shaders/.test(location.search);   // reading the error texts makes the processor wait for the graphics card: open the map with ?shaders when you write one
    this.key = new THREE.DirectionalLight(0xffffff, 2); this.sky = new THREE.HemisphereLight(0xcfe4ff, 0x8a7a60, 1.2); this.sky.position.set(0, 0, 1);
    this.scene.add(this.key, this.key.target, this.sky); this.prep = prep = new Prepare(this);
    this.city = new City(this.q); this.city.prep = this.prep; this.city.warm = o => this.r.compileAsync(o, this.camera, this.scene); this.city.marks = () => this.closeups?.length + (this.nightly?.lanes ? .5 : 0); this.city.ways = () => this.nightly?.lanes && [...this.nightly.lanes.map(l => [l.p, 2.4]), ...(this.roads || []).map(r => [r.path.p, 6])]; this.scene.add(this.city.root); this.eye = new THREE.Vector3(0, 0, 3000); this.frustum = new THREE.Frustum();
    this.vehicles();
    this.landmarks();
    this.sunDisc();
  }
  async load() {
    const bin = async f => (await grab('data/' + f)).arrayBuffer(), js = async f => (await grab('data/' + f)).json();
    const [w, decks, roads, walls, mins] = await Promise.all([bin('water.bin'), js('decks.json'), js('roads.json'), js('walls.json'), js('minarets.json')]);
    this.onRails(decks); this.sea(w); this.bridges(decks); this.cars(roads); this.lights(roads); this.heritage(walls, mins, decks); this.ready = true; this.map.triggerRepaint();
  }
  // rail bridges at the height the trains use
  onRails(decks) { this.rails = new Rails(this.scene, this.q); for (const d of decks) if (d.k === 'rail') d.p = d.p.map(q => { const z = Rails.level(...toLocal(q[0], q[1])); return z == null ? q : [q[0], q[1], z + .2]; }); this.rails.onDecks(decks); }

  // --- sea and river
  sea(buf) {
    const [nv, ni] = new Uint32Array(buf, 0, 2), v = new Float32Array(buf, 8, nv * 2), ix = new Uint32Array(buf, 8 + nv * 8, ni), p = new Float32Array(nv * 3);
    for (let i = 0; i < nv; i++) { p[i * 3] = v[i * 2]; p[i * 3 + 1] = v[i * 2 + 1]; p[i * 3 + 2] = .15; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1));
    const shore = shoreDistance(p, ix);
    this.water = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6,
      uniforms: { t: { value: 0 }, eye: { value: new THREE.Vector3() }, sun: { value: new THREE.Vector3(0, 0, 1) }, tint: { value: new THREE.Color() }, skyc: { value: new THREE.Color() }, sunc: { value: new THREE.Color() }, amp: { value: 1 }, len: { value: 90 }, night: { value: 0 }, shore: { value: shore }, lampNear: U.lampNear, lampWide: U.lampWide, lampN: U.lampN, lampW: U.lampW },
      vertexShader: 'varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `precision highp float; varying vec3 w; uniform float t,amp,len,night; uniform vec3 eye,sun,tint,skyc,sunc; uniform sampler2D shore,lampNear,lampWide; uniform vec4 lampN,lampW;
        vec2 lamps(vec2 p){ vec2 a=(p-lampN.xy)*lampN.z; return lampN.w>.5&&max(abs(a.x),abs(a.y))<.47?textureLod(lampNear,a+.5,0.).rg:textureLod(lampWide,(p-lampW.xy)*lampW.z+.5,0.).rg; }      // r warm, g white, see night.js
        float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        vec2 wave(vec2 p,vec2 d,float l,float a,float s){ float k=6.2832/l; return d*cos(dot(p,d)*k - t*s*sqrt(9.8*k))*a*k; }
        void main(){
          vec2 p=w.xy; float mpp=length(fwidth(p))*.7; float river=smoothstep(-900.,300.,p.x+p.y*.55+250.);              // calm water inside the river mouth
          float A=amp*mix(1.,.12,river), fade=pow(clamp(1.-mpp/(len*.16),0.,1.),1.5), fine=clamp(1.-mpp/2.2,0.,1.);
          float wob=n(p/260.)*2.2; vec2 q=p+vec2(wob*34.,-wob*20.);
          vec2 g=(wave(q,normalize(vec2(.80,-.60)),len,A*.55,1.)+wave(q,normalize(vec2(.62,-.78)),len*.57,A*.28,1.)+wave(q,normalize(vec2(.95,-.3)),len*.31,A*.13,1.))*fade;
          vec2 r=mat2(.80,.60,-.60,.80)*p*.21+t*vec2(.35,-.2),r2=mat2(.28,.96,-.96,.28)*p*.53-t*vec2(.4,.3),r3=mat2(-.6,.8,-.8,-.6)*p*1.37+t*.7; float tiny=clamp(1.-mpp/.5,0.,1.);              // ripples on three turned grids, so that no squares show
          g+=((vec2(n(r),n(r+17.))-.5)*.15+(vec2(n(r2),n(r2+31.))-.5)*.13)*fine+(vec2(n(r3),n(r3+11.))-.5)*.10*tiny+(vec2(n(p*.045-t*.05),n(p*.045+9.+t*.04))-.5)*.10*fade;
          vec3 N=normalize(vec3(-g,1.)),E=normalize(eye-w),H=normalize(E+sun);
          float off=texture2D(shore,(w.xy+vec2(6000.))/12000.).r*510.; if(any(greaterThan(abs(w.xy),vec2(5990.)))) off=510.;       // metres from the shore
          float deep=smoothstep(12.,140.,off+(n(p/55.)-.5)*46.)*(1.-river*.55);                                                 // out there the photo is covered: it is put together from pictures of different blues
          float F=.03+.97*pow(1.-max(dot(E,N),0.),5.); vec3 body=mix(tint*1.25+vec3(.0,.05,.03)*(1.-night),tint*.72,smoothstep(60.,510.,off)),c=mix(body,skyc,clamp(F*1.1+.05,0.,1.));
          float sp=pow(max(dot(N,H),0.),mix(70.,210.,fine))*step(0.,sun.z)*1.1; sp=sp/(1.+sp*.9); c+=sunc*sp*.62;
          float crest=smoothstep(.10,.24,length(g))*A*.22*fade*(.4+.6*n(p*.18+t*.2)); c=mix(c,vec3(1.)*mix(.95,.25,night),clamp(crest,0.,.55));
          // after dark the lights on the bank stand in the water as broken streaks towards the visitor
          float shine=0.; if(night>.3&&lampW.w>.5){ vec2 d=normalize(w.xy-eye.xy),x=vec2(-d.y,d.x); vec2 l=vec2(0.); for(int i=0;i<6;i++){ float k=float(i)+.5; vec2 o=lamps(p+d*(k*k*5.+6.)+x*(n(p*.11+t*.15)-.5)*5.); l=max(l,min(o,1.3)*(1.-k*.13)); }
            float broken=.35+.9*smoothstep(.35,.75,n(vec2(dot(p,x)*.10,dot(p,d)*.55-t*.5)))*fine+.35*(1.-fine); vec3 lit=(l.r*vec3(1.,.60,.28)+l.g*vec3(1.,.82,.60))*broken*(.42+.5*F)*smoothstep(.3,.8,night); c+=lit; shine=max(lit.r,lit.g); }
          float far=1.-smoothstep(9000.,26000.,length(p)); float a=mix(mix(mix(.62,.46,river),.96,deep),mix(.9,.97,deep),night)*far + (sp+crest+F*.5+shine)*.5*far;
          // marina basin: hide the boats of the ground photo, drawn ones lie there
          vec2 m=w.xy; float s=min(min(dot(m-vec2(763.7,1029.5),vec2(-.893,.450))*-1.,dot(m-vec2(826.4,999.9),vec2(.997,-.072))*-1.),min(dot(m-vec2(763.7,1029.5),vec2(.427,.904))*-1.,(m.y-722.)*.25)),b=smoothstep(-6.,2.,s);
          c=mix(c,c*.5+vec3(.075,.195,.18)*(1.-night),b); a=mix(a,1.,b);
          gl_FragColor=vec4(c,clamp(a,0.,mix(.97,1.,b))); }`,
    });
    this.seaMesh = new THREE.Mesh(g, this.water); this.seaMesh.frustumCulled = false; this.seaMesh.renderOrder = -1; this.scene.add(this.seaMesh);
  }

  sunDisc() {                                                    // pinned to the far plane, so hills and buildings cover it
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { dir: { value: new THREE.Vector3() }, eye: { value: new THREE.Vector3() }, col: { value: new THREE.Color() }, px: { value: 200 }, k: { value: 1 } },
      vertexShader: 'uniform vec3 dir,eye; uniform float px; void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(eye+dir*9000.,1.); gl_Position.z=gl_Position.w*.99999; gl_PointSize=px; }',
      fragmentShader: 'uniform vec3 col; uniform float k; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(.17,.145,d)+.5*exp(-d*d*9.)*(1.-smoothstep(.75,1.,d)); gl_FragColor=vec4(mix(col,vec3(1.),smoothstep(.2,.0,d)*.6),clamp(a*k,0.,1.)); }' });
    this.disc = new THREE.Points(g, m); this.disc.frustumCulled = false; this.disc.renderOrder = -2; this.scene.add(this.disc);
  }

  bridges(decks) {
    const P = [], I = [], pil = [];
    for (const d of decks) {
      const path = new Path(d.p), n = d.p.length, o = {}, base = P.length / 3;
      for (let i = 0; i < n; i++) { path.at(path.d[i], o); const l = Math.hypot(o.dx, o.dy) || 1, nx = -o.dy / l * d.w / 2, ny = o.dx / l * d.w / 2, z = o.z - .25; P.push(o.x + nx, o.y + ny, z, o.x - nx, o.y - ny, z, o.x + nx, o.y + ny, z - 1.6, o.x - nx, o.y - ny, z - 1.6);
        if (i < n - 1) { const a = base + i * 4, b = a + 4; I.push(a, a + 1, b, b, a + 1, b + 1, a, b, a + 2, a + 2, b, b + 2, a + 1, a + 3, b + 1, b + 1, a + 3, b + 3); } }
      const big = Math.abs(d.p[0][0] + 6.7597) < 4e-4 && d.p[0][1] > 33.93 && d.p[0][1] < 33.945;
      for (let s = 24; s < path.length - 20; s += 42) { if (big && s > 40) continue; path.at(s, o); if (o.z > 4) pil.push([o.x, o.y, o.z - 1.8, d.w]); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.MeshLambertMaterial({ color: 0xa39d94, side: THREE.DoubleSide }); this.scene.add(Object.assign(new THREE.Mesh(g, m), { frustumCulled: false }));
    const c = new THREE.CylinderGeometry(1.1, 1.3, 1, 10); c.rotateX(Math.PI / 2); const im = new THREE.InstancedMesh(c, m, pil.length);
    pil.forEach(([x, y, z], i) => im.setMatrixAt(i, M4.makeScale(1, 1, z).setPosition(x, y, z / 2))); im.frustumCulled = false; this.scene.add(im);
  }

  landmarks() {
    this.marks = [];
    for (const l of [...LANDMARKS, ...MONUMENTS, ...NAMED]) {
      const [x, y] = toLocal(...l.at), z = l.z ?? ground(...l.at); l.x = x; l.y = y; l.gz = z; if (!l.build) continue;
      let g = l.build(); if (l.d != null) { const q = new THREE.Group(); q.add(g); g.rotation.z = l.d * Math.PI / 180; g = q; } else { const q = new THREE.Group(); q.add(g); g = q; } g.position.set(x, y, z); g = bake(g); const sh = flatShadow(), list = []; sh.uniforms.base.value = z;
      g.traverse(o => { o.frustumCulled = false; o.matrixAutoUpdate = false; if (o.isMesh) list.push(o); }); cull(g);
      l.shadow = new THREE.Group(); l.shadow.matrixAutoUpdate = false; for (const o of list) { let m; if (o.isInstancedMesh) { m = new THREE.InstancedMesh(o.geometry, sh, o.count); m.instanceMatrix = o.instanceMatrix; } else m = new THREE.Mesh(o.geometry, sh); m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); m.frustumCulled = false; m.renderOrder = -.5; l.shadow.add(m); } this.scene.add(g, l.shadow); l.body = g; this.marks.push(l);
    }
  }
  heritage(walls, mins, decks) {
    // Badr mosque in Agdal: one minaret, on its own outline (city.js leaves that block out)
    { const i = mins.findIndex(m => Math.hypot(m[0] + 1889, m[1] + 2348) < 3); if (i >= 0) mins.splice(i, 1); const m = mins.find(m => Math.hypot(m[0] + 1893, m[1] + 2397) < 3); if (m) m.splice(0, 6, -1894.1, -2402.1, 33.7, 36, 7.4, -.39); }
    this.wallData = walls; this.minData = mins;
    const still = g0 => { const g = bake(g0); g.traverse(o => { o.frustumCulled = false; o.updateMatrix(); o.matrixAutoUpdate = false; }); cull(g); this.scene.add(g); return g; }; this.old = [still(ramparts(walls, true)), still(minarets(mins))];
    const m6 = decks.filter(d => d.k === 'motorway' && Math.abs(d.p[0][0] + 6.7597) < 4e-4 && d.p[0][1] > 33.93 && d.p[0][1] < 33.945); const prof = m6[0] ? [...m6[0].p].sort((a, b) => a[1] - b[1]) : null;
    still(cableBridge(t => { if (!prof) return 90; const la = 33.93354 + t * .00862; let i = 0; while (i < prof.length - 2 && prof[i + 1][1] < la) i++; const a = prof[i], b = prof[i + 1]; return mix(a[2], b[2], clamp((la - a[1]) / (b[1] - a[1] || 1), 0, 1)); }));
    this.scene.add(valley());
    // shadows of ramparts and minarets, as plain upright panels
    const E = [], L = []; for (const l of walls.w) for (let i = 0; i + 1 < l.length; i++) { E.push(l[i][0], l[i][1], l[i + 1][0], l[i + 1][1]); L.push(l[i][2], 9); }
    for (const [x, y, z, h, w, a] of mins) { const c = Math.cos(a) * w / 2, s = Math.sin(a) * w / 2, P = [[-c + s, -s - c], [c + s, s - c], [c - s, s + c], [-c - s, -s + c]]; for (let i = 0; i < 4; i++) { const p = P[i], q = P[(i + 1) % 4]; E.push(x + p[0], y + p[1], x + q[0], y + q[1]); L.push(z, h + 5); } }
    this.wallShade = this.city.panels(E, L); this.scene.add(this.wallShade);
  }

  vehicles() {
    const mk = (geo, n, o = {}) => { const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0, ...o }), n); im.count = 0; im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.setColorAt(0, COL.set(0xffffff)); this.scene.add(im); return im; };
    this.fleet = new Fleet(this.scene, this.q);
    this.tram = mk(geoms.tram(), 400); this.train = mk(geoms.train(), 200); this.tram.renderOrder = this.train.renderOrder = 1; this.plane = mk(geoms.plane(), 90); this.car = mk(geoms.car(), this.q.cars);
    // aircraft: line to the ground plus the track flown since the page opened
    this.lineGeo = new THREE.BufferGeometry(); this.lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(90 * 2 * 3 * 130), 3).setUsage(THREE.DynamicDrawUsage)); this.lineGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(90 * 2 * 3 * 130), 3).setUsage(THREE.DynamicDrawUsage)); this.lineGeo.setDrawRange(0, 0);
    this.lines = new THREE.LineSegments(this.lineGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .85 })); this.lines.frustumCulled = false; this.scene.add(this.lines);
  }

  lighter() { this.q.lod *= .72; this.q.trees *= .7; this.q.photo = 16; if (this.q.lod < .5) this.city.shadows = false; (this.spare ||= []).push(this.carList ? this.carList.splice(this.carList.length * .6 | 0) : []); }
  heavier() { this.q.lod /= .72; this.q.trees /= .7; this.carList?.push(...(this.spare?.pop() || [])); }

  // --- cars: an illustration, busier at rush hour
  cars(roads) {
    const speed = { motorway: 27, trunk: 17, primary: 12.5, secondary: 10.5, tertiary: 8.5 }, dens = { motorway: 1.5, trunk: 1.6, primary: 1.7, secondary: 1.3, tertiary: .7 };
    this.roads = roads.map(r => ({ ...r, path: new Path(r.p) })); let tot = 0; for (const r of this.roads) { r.weight = r.path.length * dens[r.c]; tot += r.weight; }
    const paint = [0xf2f2ee, 0xf2f2ee, 0xc9ccce, 0x8d9499, 0x3a4046, 0x23272b, 0x8e2323, 0xd8cdb4], list = []; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (const r of this.roads) { const n = r.weight / tot * this.q.cars; for (let i = 0; i < Math.floor(n + rnd()); i++) { const u = rnd(), taxi = u < .17; list.push({ r: r.path, s0: rnd() * r.path.length, v: speed[r.c] * (.78 + rnd() * .4), back: !r.o && rnd() < .5, off: r.o ? (rnd() - .5) * 3.4 : 1.7 + rnd() * 1.4, rank: rnd(), c: taxi ? 0x2b6fd0 : paint[rnd() * paint.length | 0] }); } }
    this.carList = list.slice(0, this.q.cars).sort((a, b) => a.rank - b.rank); 
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.q.cars * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.q.cars * 6), 3).setUsage(THREE.DynamicDrawUsage));
    this.beams = new THREE.Points(g, this.pointMat(3.2, 2.2, 7)); this.beams.frustumCulled = false; this.scene.add(this.beams);
  }

  pointMat(size, min, max) {
    return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, size: { value: size }, mpp: { value: 5 }, lo: { value: min }, hi: { value: max } }, vertexColors: true,
      vertexShader: 'uniform float size,mpp,lo,hi; varying vec3 c; varying float a; void main(){ c=color; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); float s=size/mpp; a=clamp(s/lo,.12,1.); gl_PointSize=clamp(s,lo,hi); }',
      fragmentShader: 'uniform float k; varying vec3 c; varying float a; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(c*k*a*(exp(-d*d*3.5)-.03),1.); }' });
  }
  lights(roads) {
    const mk = (p, c, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const o = new THREE.Points(g, m); o.frustumCulled = false; this.scene.add(o); return o; };
    const o = {};
    const L = [], K = []; for (const r of this.roads) { const step = r.c === 'tertiary' ? 46 : 36; for (let s = 10, i = 0; s < r.path.length; s += step, i++) { r.path.at(s, o); const l = Math.hypot(o.dx, o.dy) || 1, k = (i % 2 ? 1 : -1) * 5.5; L.push(o.x - o.dy / l * k, o.y + o.dx / l * k, o.z + 8); COL.set(r.c === 'motorway' || r.c === 'trunk' ? 0xffd7a0 : 0xffa64d); K.push(COL.r, COL.g, COL.b); } }
    this.lamps = mk(L, K, this.pointMat(9, 2, 24));
  }

  update(ms) {
    const mpp = state.mpp, o = {};
    // trams and trains: detailed when close, simple blocks further away, enlarged when zoomed out
    const k0 = clamp(mpp * .55, 1, 26); this.fleet.begin();
    const fill = (im, list, on, size, per, color) => {
      let n = 0; if (on) for (const v of list) {
        if (this.fleet.put(v, k0, this.eye)) continue; const N = per(v), len = setOf(v).length / N;
        for (let i = 0; i < N && n < im.instanceMatrix.count; i++) { v.path.at(v.s - (i - (N - 1) / 2) * len * k0 * (k0 > 3 ? .55 : 1), o); place(im, n, o.x, o.y, o.z + .3, o.dx, o.dy, o.dz, k0 * len / size, k0 * 1.12, k0); im.setColorAt(n, COL.set(color(v, i, N))); n++; }
      }
      im.count = n; send(im.instanceMatrix, n); send(im.instanceColor, n);
    };
    fill(this.tram, live.trams, show.tram, 6.6, () => 10, (v, i, N) => i === 0 || i === N - 1 ? LINES[v.line].color : 0xcabfae);
    fill(this.train, live.trains, show.train, 24.6, v => v.line === 'Al Boraq' ? 10 : v.line === 'TNR' ? 4 : 8, (v, i, N) => v.line === 'Al Boraq' ? (i % (N - 1) ? 0xe6e9eb : 0xc8102e) : v.line === 'TNR' ? (i % (N - 1) ? 0xe9e6e0 : 0xee6420) : i ? 0xefd9bd : 0xee6420);
    this.fleet.end(this.city.shadows && U.shade.value > .03);

    // aircraft
    let n = 0, li = 0; const lp = this.lineGeo.attributes.position, lc = this.lineGeo.attributes.color, seg = (a, b, c) => { if (li + 2 > lp.count) return; lp.setXYZ(li, ...a); lp.setXYZ(li + 1, ...b); lc.setXYZ(li, c.r, c.g, c.b); lc.setXYZ(li + 1, c.r, c.g, c.b); li += 2; };
    if (live.planes.length && !this.jetsAsked && window.rabat?.ready) { this.jetsAsked = true; import('./jets.js').then(m => { this.jets = new m.Hangar(this); }).catch(() => setTimeout(() => { this.jetsAsked = false; }, 15000)); }
    const J = this.jets; J?.begin(this.eye, this.map, state.night);
    if (show.flights) for (const p of live.planes) {
      if (n >= 90) break; const k = clamp(mpp * 1.1, p.big ? 1.5 : 1, 70), a = (90 - p.hdg) * Math.PI / 180, h = Math.hypot(p.v, 1);
      if (!J?.put(p, clamp(mpp * 1.1, 1, 70))) { place(this.plane, n, p.x, p.y, p.z + 2.4 * k, Math.cos(a), Math.sin(a), clamp(p.vz / h, -.3, .3), k); this.plane.setColorAt(n, COL.set(p.sel ? 0xff8a66 : 0xf7f8f9)); n++; }
      COL.setHSL(mix(.04, .62, clamp(p.z / 12000, 0, 1)), .85, .6); const c = COL.clone(); if (J) { J.trail(p, c); continue; } if (p.z > 60) seg([p.x, p.y, p.z], [p.x, p.y, p.gz || 0], c.clone().multiplyScalar(.45));
      let q = [p.x, p.y, p.z]; for (let i = p.trail.length - 1; i >= 0; i--) { seg(p.trail[i], q, c); q = p.trail[i]; }
    }
    J?.end(); this.plane.count = n; send(this.plane.instanceMatrix, n); send(this.plane.instanceColor, n); this.lineGeo.setDrawRange(0, li); send(lp, li); send(lc, li); this.lines.visible = li > 0;

    // cars
    if (this.carList) {
      const hr = secOfDay(ms) / 3600, we = weekday(ms) > 4 ? .75 : 1, busy = clamp(.07 + .55 * smooth(5.5, 8, hr) * (1 - smooth(20, 24, hr)) + .3 * Math.exp(-(((hr - 8.4) / .9) ** 2)) + .38 * Math.exp(-(((hr - 18.2) / 1.3) ** 2)), 0, 1) * we;
      const on = show.cars && mpp < 6.5, N = on ? Math.floor(this.carList.length * busy) : 0, t = ms / 1000, bp = this.beams.geometry.attributes.position, bc = this.beams.geometry.attributes.color, k = clamp(mpp * .75, 1, 3.4), dark = state.night > .15;
      // only the cars in the picture, 40 m of room around each for its shadow; whole roads outside it are skipped at once. carAt: which car stands at each place in the list
      const F = this.frustum, at = this.carAt ||= new Uint16Array(this.q.cars), tint = this.car.instanceColor; let n = 0, other = false; BALL.radius = 40;
      if (N) for (const r of this.roads) { const b = r.path.ball ||= around(r.path.p); r.path.seen = F.intersectsSphere(b); }
      for (let i = 0; i < N; i++) { const c = this.carList[i]; if (!c.r.seen) continue; const L = c.r.length; let s = (c.s0 + t * c.v * (1.15 - busy * .4)) % L; if (c.back) s = L - s; c.r.at(s, o); BALL.center.set(o.x, o.y, o.z); if (!F.intersectsSphere(BALL)) continue;
        const l = Math.hypot(o.dx, o.dy) || 1, g = c.back ? -1 : 1, dx = o.dx / l * g, dy = o.dy / l * g, x = o.x + dy * c.off, y = o.y - dx * c.off; place(this.car, n, x, y, o.z + .3, dx, dy, o.dz * g, k);
        if (at[n] !== i || n >= (this.carMax || 0)) { at[n] = i; this.car.setColorAt(n, COL.set(c.c)); other = true; }
        if (dark) { bp.setXYZ(n * 2, x + dx * 2.6 * k, y + dy * 2.6 * k, o.z + 1.4); bp.setXYZ(n * 2 + 1, x - dx * 2.6 * k, y - dy * 2.6 * k, o.z + 1.4); bc.setXYZ(n * 2, .95, .9, .72); bc.setXYZ(n * 2 + 1, .9, .08, .04); } n++; }
      this.carMax = Math.max(this.carMax || 0, n); this.car.count = n; send(this.car.instanceMatrix, n); if (other) send(tint, n); this.beams.visible = dark && n > 0; this.beams.geometry.setDrawRange(0, n * 2); if (dark) { send(bp, n * 2); send(bc, n * 2); }
    }
  }

  // what is close enough to draw, and the light it stands in
  near() {
    const T = this.map.transform; try { const c = T.getCameraLngLat(), [x, y] = toLocal(c.lng, c.lat); this.eye.set(x, y, T.getCameraAltitude() * SHRINK / Math.cos(this.map.getCenter().lat * Math.PI / 180)); } catch { this.eye.copy(this.nearPoint); }
    this.frustum.setFromProjectionMatrix(this.camera.projectionMatrix); U.eye.value.copy(this.eye); const on = this.map.getZoom() > 12.3; this.city.root.visible = on && this.city.visible; if (on) this.city.update(this.eye, this.frustum);
    const e = this.eye;
    for (const l of this.marks) l.shadow.visible = this.city.shadows && U.shade.value > .03 && Math.hypot(l.x - e.x, l.y - e.y) < 3200; if (this.old) for (const g of this.old) g.visible = on && Math.hypot(e.x, e.y) < 7000;
    this.rails?.update(e);
    if (this.wallShade) this.wallShade.visible = this.city.shadows && U.shade.value > .03 && on;
  }
  light() {
    const { sun, night, cloud } = state, a0 = sun.az * Math.PI / 180, a = a0, e = Math.max(sun.alt, 4) * Math.PI / 180, day = 1 - night, low = 1 - smooth(2, 24, sun.alt);
    D.set(Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), Math.sin(e)); this.key.position.copy(D).multiplyScalar(1000);
    this.key.color.setRGB(1, mix(.96, .62, low), mix(.9, .36, low)); this.key.intensity = mix(2.7, .12, night) * mix(1, .5, cloud); this.sky.intensity = mix(1.55, .28, night); this.sky.color.setRGB(mix(mix(.86, 1, low), .35, night), mix(mix(.92, .78, low), .45, night), mix(mix(1, .62, low), .85, night)); this.sky.groundColor.setRGB(mix(.62, .1, night), mix(.54, .1, night), mix(.42, .16, night));
    { const hr = secOfDay(state.ms) / 3600, late = hr < 5.5 ? .07 : hr < 7.5 ? .3 : hr > 23 ? .22 : hr > 21.5 ? .4 : .52; U.sun.value.copy(D); if (sun.alt < 0) U.sun.value.set(.3, -.4, .866); const k = this.key.color, a = mix(mix(.86, .62, cloud) * mix(1, .92, low), .05, night); U.sunc.value.setRGB(k.r * a, k.g * a, k.b * a); U.skyc.value.setRGB(mix(mix(.50, .52, low), .10, night), mix(mix(.58, .47, low), .13, night), mix(mix(.70, .52, low), .24, night)); U.gnd.value.setRGB(mix(.44, .085, night), mix(.40, .085, night), mix(.35, .13, night)); if (cloud > .5) for (const c of [U.skyc.value, U.gnd.value]) c.multiplyScalar(1 + (cloud - .5) * .3 * day);
      U.haze.value.setRGB(mix(mix(mix(.80, .80, cloud), .95, low), .055, night), mix(mix(mix(.88, .83, cloud), .72, low), .10, night), mix(mix(mix(.94, .86, cloud), .56, low), .20, night)); U.far.value = mix(15000, 11000, cloud); U.night.value = night; U.lit.value = late; U.shops.value = hr < 6.5 ? .04 : hr < 21 ? .85 : hr < 23 ? .85 - (hr - 21) * .36 : .08;
      U.shade.value = .50 * smooth(1.5, 8, sun.alt) * (1 - cloud * .72); const t = 1 / Math.tan(Math.max(sun.alt, 7) * Math.PI / 180); U.slope.value.set(-Math.sin(a0) * t, -Math.cos(a0) * t); }
    for (const m of glow) m.emissiveIntensity = night * m.userData.k;
    for (const m of [this.tram, this.train, this.plane]) m.material.emissiveIntensity = mix(.12, .32, night); this.car.material.emissiveIntensity = mix(.05, .06, night);
    if (this.water) { const u = this.water.uniforms; u.sun.value.copy(D); if (sun.alt < -1) u.sun.value.z = -1; u.tint.value.setRGB(mix(.03, .008, night), mix(.22, .03, night), mix(.33, .075, night)); u.skyc.value.setRGB(mix(mix(.55, .95, low), .03, night), mix(mix(.72, .62, low), .07, night), mix(mix(.86, .5, low), .16, night)); u.sunc.value.copy(this.key.color).multiplyScalar(mix(1, .3, cloud) * day); u.night.value = night; u.amp.value = clamp(state.wave, .2, 5); u.len.value = clamp(1.56 * state.period ** 2 * .55, 25, 220); }
    for (const [p, k] of [[this.lamps, .85], [this.beams, 1]]) if (p) { p.material.uniforms.k.value = smooth(.12, .8, night) * k; p.visible = night > .12; }
  }

  render(gl, args) {
    const m = args.defaultProjectionData ? args.defaultProjectionData.mainMatrix : args; this.camera.projectionMatrix.fromArray(m).multiply(this.model); this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
    // eye position: where all view rays meet (used for reflections)
    const inv = this.camera.projectionMatrixInverse, near = new THREE.Vector4(0, 0, -1, 1).applyMatrix4(inv), far = new THREE.Vector4(0, 0, 1, 1).applyMatrix4(inv); near.divideScalar(near.w); far.divideScalar(far.w); this.nearPoint = new THREE.Vector3(near.x, near.y, near.z);
    state.mpp = 156543.03 * Math.cos(this.map.getCenter().lat * Math.PI / 180) / 2 ** (this.map.getZoom() + 1);
    this.light();
    if (this.water) { const u = this.water.uniforms; u.t.value = performance.now() / 1000; u.eye.value.set(near.x, near.y, near.z); this.seaMesh.visible = show.sea; }
    { const u = this.disc.material.uniforms, a = state.sun.az * Math.PI / 180, e = state.sun.alt * Math.PI / 180; u.dir.value.set(Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), Math.sin(e)); u.eye.value.set(near.x, near.y, near.z); u.px.value = 300 * this.map.getPixelRatio(); u.col.value.copy(this.key.color); u.k.value = 1 - state.cloud * .7; this.disc.visible = state.sun.alt > -1.2; }
    for (const p of [this.lamps, this.beams]) if (p) p.material.uniforms.mpp.value = state.mpp / this.map.getPixelRatio();
    safely('surroundings', () => this.near()); safely('traffic', () => this.update(state.ms));   // fault.js: the picture is drawn even if one of them breaks
    if (this.ready && !this.nights && (state.night > .05 || this.map.getZoom() > 16.4 && window.rabat?.ready)) { this.nights = true; import('./night.js').then(m => { this.nightly = new m.Night(this); }).catch(e => { console.warn('night', e.message); setTimeout(() => { this.nights = false; }, 15000); }); }
    safely('night', () => this.nightly?.update(state.night)); safely('memory', () => { this.prep.look(); this.prep.work(); this.prep.sweep(this.parts()); this.prep.pack(); }); oneDepth(this.map); sameGround(this.map);
    this.r.resetState(); gl.clearStencil(0); gl.stencilMask(255); gl.clear(gl.STENCIL_BUFFER_BIT); this.r.render(this.scene, this.camera); this.r.resetState();
  }
  // everything that may leave the graphics memory while it is out of sight: what hangs in the scene, and both versions of each monument
  *parts() { const own = new Set(this.marks.map(l => l.body)); for (const g of this.scene.children) if (g !== this.city.root) { if (own.has(g) && g.visible) yield* g.children; else yield g; } }
  middle() { const c = this.map.getCenter(); return toLocal(c.lng, c.lat); }
  ray(px, py) { const c = this.map.getCanvas(), inv = this.camera.projectionMatrixInverse, f = z => { const v = new THREE.Vector4(px / c.clientWidth * 2 - 1, 1 - py / c.clientHeight * 2, z, 1).applyMatrix4(inv); return new THREE.Vector3(v.x / v.w, v.y / v.w, v.z / v.w); }; const a = f(-1), b = f(1); return [a, b.sub(a).normalize()]; }
  project(x, y, z, out) {                                       // local metres -> css pixels
    const c = this.map.getCanvas(), v = new THREE.Vector4(x, y, z, 1).applyMatrix4(this.camera.projectionMatrix); if (v.w <= 0) return null;
    out.x = (v.x / v.w * .5 + .5) * c.clientWidth; out.y = (-v.y / v.w * .5 + .5) * c.clientHeight; out.w = v.w; return out;
  }
}
