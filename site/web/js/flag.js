// The flag of Morocco, one for every pole on the map: sewn cloth that moves in the wind measured for Rabat.
// flags(THREE, S, [[x, top, z, w, foot, r], ...], { lite }): S is the stage of the model, top the height of the pole's tip, w the length of the cloth in metres (the height is always two thirds),
// foot where the rope ends (top: no rope), r how thick the pole is at the top. The model draws the pole itself. All flags of a model are one draw call, and the cloth is bent on the graphics card.
// Proportions and colours follow the official drawing. The folds are invented; direction and strength of the wind come from the weather data, but a flag never hangs still: below FLOOR it moves as if the wind were FLOOR.
import { kit, canvas } from './hassan.js';
import { state } from './scene.js';
const TAU = Math.PI * 2, RED = '#c1272d', GREEN = '#006233', FLOOR = 4.5, CEIL = 14;

// --- the cloth: three sewn lengths, a white band at the pole, double hems, and the star stitched on with its bands passing over and under each other
function paint(g, w, h) {
  const line = (c, k, dash, P) => { g.strokeStyle = c; g.lineWidth = k * h / 600; g.setLineDash(dash.map(d => d * h / 600)); g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.stroke(); g.setLineDash([]); }, u = h / 600;
  g.fillStyle = RED; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const a = Math.sin(i * 91.7) * 43758.5, r = a - Math.floor(a); g.fillStyle = i % 2 ? `rgba(60,0,6,${r * .05})` : `rgba(255,150,140,${r * .05})`; g.fillRect(0, i / 260 * h, w, h / 260 + 1); }   // threads
  for (const y of [200, 400]) { line('rgba(70,0,8,.2)', 4, [], [[0, y * u], [w, y * u]]); line('rgba(255,170,160,.3)', 1.3, [5, 4], [[0, (y - 5) * u], [w, (y - 5) * u]]); line('rgba(255,170,160,.3)', 1.3, [5, 4], [[0, (y + 5) * u], [w, (y + 5) * u]]); }
  for (const [d, c, k, s] of [[4, 'rgba(90,0,10,.3)', 8, []], [14, 'rgba(70,0,8,.4)', 2, []], [11, 'rgba(255,170,160,.38)', 1.3, [5, 4]]]) line(c, k, s, [[0, d * u], [w - d * u, d * u], [w - d * u, h - d * u], [0, h - d * u]]);
  const C = [w / 2, h / 2], R = 126.92 * u, tip = i => [C[0] + Math.sin(i * TAU / 5) * R, C[1] - Math.cos(i * TAU / 5) * R], at = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const band = (a, b) => { line('rgba(40,0,4,.36)', 19, [], [a, b]); line(GREEN, 15.4, [], [a, b]); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L * 5.4 * u, (b[0] - a[0]) / L * 5.4 * u]; for (const s of [-1, 1]) line('rgba(150,215,170,.5)', 1.2, [5, 4], [a, b].map(p => [p[0] + n[0] * s, p[1] + n[1] * s])); };
  g.lineJoin = 'miter'; line('rgba(40,0,4,.36)', 19, [], [0, 2, 4, 1, 3, 0, 2].map(tip)); line(GREEN, 15.4, [], [0, 2, 4, 1, 3, 0, 2].map(tip));
  for (let i = 0; i < 5; i++) band(at(tip(i * 2), tip(i * 2 + 2), .1), at(tip(i * 2), tip(i * 2 + 2), .9)); for (let i = 0; i < 5; i++) band(at(tip(i * 2), tip(i * 2 + 2), .27), at(tip(i * 2), tip(i * 2 + 2), .5));   // each band is on top at one crossing and below at the next
  g.fillStyle = '#ece7db'; g.fillRect(0, 0, 22 * u, h); line('rgba(90,70,60,.5)', 1.6, [5, 4], [[18 * u, 0], [18 * u, h]]);
  for (const y of [20, 580]) { g.fillStyle = '#a98a45'; g.beginPath(); g.arc(10 * u, y * u, 8 * u, 0, TAU); g.fill(); g.fillStyle = '#3a2f1c'; g.beginPath(); g.arc(10 * u, y * u, 4 * u, 0, TAU); g.fill(); }
}
let map = null; export const cloth = THREE => map ||= canvas(THREE, 1152, 768, paint);

// --- the wind, the same for the whole city. `run` counts how far the waves have travelled, so that a change of wind never makes a flag jump
const W = { run: { value: 0 }, blow: { value: new Float32Array([1, 0]) }, force: { value: .4 } }; let last = 0;
function breathe() {
  const now = performance.now() / 1000, dt = Math.min(.1, now - last); if (dt < .002) return; last = now; const v = Math.min(CEIL, Math.max(FLOOR, state.wind)), to = (state.windDir + 180) * Math.PI / 180, b = W.blow.value, k = 1 - Math.exp(-dt), f = (v - FLOOR) / (CEIL - FLOOR);
  b[0] += (Math.sin(to) - b[0]) * k; b[1] += (Math.cos(to) - b[1]) * k; W.force.value += (f - W.force.value) * k; W.run.value += dt * (4.6 + 5.4 * f);
}
// The cloth keeps its length: the shader adds up short straight steps whose directions swing like a travelling wave, small at the pole and large at the free end.
const MOVE = `attribute vec4 mast; attribute vec3 size; uniform float run,force; uniform vec2 blow; varying vec3 vCloth,vSide; varying vec2 vAt; varying float vDim;
vec3 sway(float s,float v,vec3 D,vec3 P,float t,float gust){ vec3 p=vec3(0.); float q=s/10.;
  for(int i=0;i<10;i++){ float a=q*(float(i)+.5), e=smoothstep(-.12,.62,a)*(1.+.3*a*abs(v*2.-1.));
    float h=e*(.84*sin(6.3*a-t+v*.9)+.42*sin(11.*a-1.73*t-v*2.1+size.z)+.13*sin(19.*a-2.9*t+v*4.3))*(.82+.3*gust)+.16*sin(t*.21+size.z)*(1.-force*.5);
    float d=(.34-.24*force-.1*gust)*(.35+a)+.09*e*sin(5.*a-t*.8+v*2.6+size.z); float c=cos(d); p+=vec3(0.,-sin(d),0.)+c*(cos(h)*D+sin(h)*P); }
  return p*q; }`;
const PLACE = `vec3 wD=transpose(mat3(modelMatrix))*vec3(normalize(blow+vec2(1e-4,0.)),0.), wP=cross(vec3(0.,1.,0.),wD); float wT=run*inversesqrt(size.x/2.4)+size.z*3.-dot(mast.xyz,wD)*.12;
  float wG=sin(run*.13-dot(mast.xyz,wD)*.05)*.6+sin(run*.31+size.z)*.4, wS=max(position.x,0.), wV=position.y;
  vec3 c0=sway(wS,wV,wD,wP,wT,wG), c1=sway(wS+.02,wV,wD,wP,wT,wG), c2=sway(wS,wV+.03,wD,wP,wT,wG); float gap=mast.w+.05+.012*size.x*sin(3.1416*clamp(wV,0.,1.));
  vec3 flagP=mast.xyz+wD*(gap+min(position.x,0.)*gap)+c0*size.x-vec3(0.,wV*size.y,0.); vec3 tU=(c1-c0)*size.x, tV=(c2-c0)*size.x-vec3(0.,.03*size.y,0.);
  vec3 objectNormal=normalize(cross(tV,tU)); vCloth=objectNormal; vSide=normalize(tU); vAt=vec2(wS,wV)*size.xy; vDim=dot(normalize(c1-c0),wD);`;
const SHINE = `{ float wv=fwidth(vAt.x)+fwidth(vAt.y), near=1.-smoothstep(.003,.009,wv); diffuseColor.rgb*=1.+near*.1*sin(vAt.x*520.)*sin(vAt.y*520.); diffuseColor.rgb*=.66+.38*smoothstep(.15,.98,vDim); }`;   // threads from very near; folds hide some of the sky
const GLOWS = `{ vec3 n=normalize(vCloth); float b=dot(gl_FrontFacing?n:-n,sunL); totalEmissiveRadiance+=diffuseColor.rgb*sunc*max(0.,-b)*.42*(1.-uNight); }`;   // the sun shines through the cloth
let shape = {}; const grid = (THREE, lite) => shape[lite] ||= (() => {
  const nx = lite ? 14 : 26, ny = lite ? 5 : 10, p = [], u = [], ix = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { p.push(i / nx, j / ny, 0); u.push(i / nx, 1 - j / ny); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, c = a + nx + 1; ix.push(a, c, a + 1, a + 1, c, c + 1); }
  for (const y of [.02, .5, .95]) { const a = p.length / 3; for (const [x, k] of [[-1, 0], [0, 0], [-1, .03], [0, .03]]) { p.push(x, y + k, 0); u.push(.012, .3); } ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }   // loops that hold it to the pole
  return { p, u, ix };
})();
export function flags(THREE, S, list, { lite = false } = {}) {
  const G = grid(THREE, lite), g = new THREE.InstancedBufferGeometry(), n = list.length, mast = new Float32Array(n * 4), size = new Float32Array(n * 3), K = kit(THREE);
  list.forEach(([x, top, z, w = 2.4, foot = top - w * 1.4, r = .06], i) => {
    const k = Math.max(.07, w * .035), h = w * 2 / 3; mast.set([x, top - .12 - k * .6, z, r], i * 4); size.set([w, h, (i * 2.399 + Math.abs(x) * .37) % TAU], i * 3);
    K.put('fit', K.lathe([[0, 0], [r * 1.5, 0], [r * 1.7, k * .35], [r * .8, k * .6], [k * .75, k * .95], [k, k * 1.6], [k * .75, k * 2.25], [k * .2, k * 2.7], [0, k * 3.1]], lite ? 6 : 10), { x, y: top - .02, z, c: 0xd2a544 });   // gilded tip
    if (foot >= top) return;
    for (const s of [-1, 1]) K.put('fit', K.box(.018, top - foot, .018), { x: x + s * .03, y: foot, z: z + r + .035, c: 0xe8e4d8 }); K.put('fit', K.box(.16, .05, .1), { x, y: foot, z: z + r + .03, c: 0x8c8f90 });   // rope and cleat
  });
  g.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(G.p.map((_, i) => +(i % 3 === 2)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(G.u, 2)); g.setIndex(G.ix); g.setAttribute('mast', new THREE.InstancedBufferAttribute(mast, 4)); g.setAttribute('size', new THREE.InstancedBufferAttribute(size, 3)); g.instanceCount = n;
  const m = S.mat({ vertexColors: false, map: cloth(THREE), side: THREE.DoubleSide, roughness: .72 }, 'vec3(1.,.86,.66)*(.2+.5*abs(dot(normalize(vCloth),vec3(.53,-.42,.74))))'), was = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = s => { was(s); Object.assign(s.uniforms, W); const lit = s.uniforms.sunL;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + MOVE).replace('#include <beginnormal_vertex>', PLACE).replace('#include <begin_vertex>', 'vec3 transformed=flagP;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCloth,vSide; varying vec2 vAt; varying float vDim;').replace('#include <map_fragment>', 'diffuseColor*=texture2D(map,vMapUv,-1.);\n' + SHINE).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (lit ? GLOWS : '')); };
  m.customProgramCacheKey = () => 'flag' + key; const o = S.add(g, m, 'flag'); o.frustumCulled = false; o.onBeforeRender = breathe;
  S.add(K.done('fit'), S.mat({ roughness: .4, metalness: .25 }, 'vec3(1.,.85,.6)*.3'), 'flag-fittings'); return o;
}
