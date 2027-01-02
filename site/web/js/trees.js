// Trees. Where they stand comes from build/trees.py: single crowns seen in an open 1 m satellite picture, mapped trees, and an estimate where that picture has a gap.
// Kinds are partly guessed. Data: 3 km files, each holding 500 m cells. Close trees get leaves, further ones simple shapes.
import * as THREE from 'three';
import { U, LIGHT, flatShadow } from './city.js';
import { show } from './scene.js';
import { grab } from './packs.js';
import { clamp } from './geo.js';
import { inStation } from './station-far.js';
import { inAgdal } from './agdal-far.js';
import { inHospital } from './hospitals-far.js';
import { inMosque } from './sale-far.js';
import { inGare } from './gare-far.js';
import { inKamra } from './kamra-far.js';
import { busTrees } from './bus-trees.js';
import { inMarina, inClub } from './marina-far.js';
import { inPolice, garden } from './police-far.js';
import { inAirport, avenue } from './airport-far.js';
import { inParliament } from './parliament-far.js';
import { inFort } from './rottembourg-far.js';
import { coastPalms, coastTrees } from './coast-far.js';
import { inKasr } from './kasralbahr-far.js';
import { inMmvi, mmviGarden } from './mmvi-far.js';
import { inLibrary } from './library-far.js';
import { inEssais } from './essais-far.js';
import { inArcheo } from './archeo-far.js';
import { inCathedral } from './cathedral-far.js';
import { inAssounna, mosqueTrees } from './assounna-far.js';
import { inSights } from './salesights-far.js';
import { inTheatre } from './theatremv-far.js';
import { inBank } from './bankmaroc-far.js';
import { inPoste } from './poste-far.js';
import { inChellah, chellahTrees } from './chellah-far.js';
import { parkTrees } from './theatre-park.js';
import { inStade } from './stades-far.js';
import { inArribat } from './arribat-far.js';
import { CUT, inAvenue, avenueTrees } from './avenue.js';

const FILES = '-4_-4 -4_-3 -3_-5 -3_-4 -3_-3 -3_-2 -2_-5 -2_-4 -2_-3 -2_-2 -2_-1 -1_-5 -1_-4 -1_-3 -1_-2 -1_-1 -1_0 0_-5 0_-4 0_-3 0_-2 0_-1 0_0 0_1 1_-5 1_-4 1_-3 1_-2 1_-1 1_0 1_1 2_-5 2_-4 2_-3 2_-2 2_-1 2_0 2_1 3_-4 3_-3 3_-2 3_-1 3_0 3_1'.split(' ');
const TAU = Math.PI * 2, CELL = 500, hash = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };

// --- shapes: x and y in crown widths, z in tree heights. tone: 0 bark, 1 leaves in full light, in between shaded leaves; uv below 0 means solid
class Shape {
  P = []; N = []; A = [];
  tri(p, n, a) { for (let i = 0; i < 3; i++) { this.P.push(...p[i]); this.N.push(...n[i]); this.A.push(...a[i]); } }
  quad(p, n, a) { this.tri([p[0], p[1], p[2]], [n[0], n[1], n[2]], [a[0], a[1], a[2]]); this.tri([p[0], p[2], p[3]], [n[0], n[2], n[3]], [a[0], a[2], a[3]]); }
  stem(a, b, r0, r1, k = 5) { const at = (c, r, i) => [c[0] + Math.cos(i / k * TAU) * r, c[1] + Math.sin(i / k * TAU) * r, c[2]], up = i => [Math.cos(i / k * TAU), Math.sin(i / k * TAU), 0], t = [0, -1, -1]; for (let i = 0; i < k; i++) this.quad([at(a, r0, i), at(a, r0, i + 1), at(b, r1, i + 1), at(b, r1, i)], [up(i), up(i + 1), up(i + 1), up(i)], [t, t, t, t]); return this; }
  // a lumpy solid crown
  lump(c, rx, rz, detail, tone, seed) { const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position; for (let i = 0; i < p.count; i += 3) { const q = [], n = [], a = []; for (let j = i; j < i + 3; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j), k = 1 + .17 * Math.sin(x * 5 + seed) * Math.cos(y * 4 + z * 5 + seed * 2); q.push([c[0] + x * rx * k, c[1] + y * rx * k, c[2] + z * rz * k]); n.push([x, y, z]); a.push([tone * (.66 + .34 * (z * .5 + .5)), -1, -1]); } this.tri(q, n, a); } return this; }
  // a card with a spray of leaves
  card(c, r, rz, out, turn, tone) { const f = new THREE.Vector3(...out).normalize(), s = new THREE.Vector3(0, 0, 1).cross(f); if (s.lengthSq() < .01) s.set(1, 0, 0); s.normalize().applyAxisAngle(f, turn); const u = f.clone().cross(s), at = (a, b) => [c[0] + (s.x * a + u.x * b) * r, c[1] + (s.y * a + u.y * b) * r, c[2] + (s.z * a + u.z * b) * rz], n = [0, 1, 2, 3].map(() => out); this.quad([at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], n, [[tone, 0, 0], [tone, .5, 0], [tone, .5, 1], [tone, 0, 1]]); return this; }
  done() { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('leaf', new THREE.Float32BufferAttribute(this.A, 3)); return g; }
}
const lobes = { 0: [[.04, .02, .77, .27, .19], [.25, .1, .57, .23, .17], [-.2, .2, .62, .23, .18], [-.12, -.24, .55, .24, .17], [.2, -.2, .66, .2, .15]], 2: [[.05, 0, .84, .25, .13], [-.2, .12, .66, .24, .12], [.2, -.14, .58, .25, .11], [.02, .16, .47, .22, .09]], 3: [[0, 0, .5, .42, .44]] };
function leafy(kind, n, solid) {                                                    // 0 round, 2 tall and open, 3 slim
  const s = new Shape(), L = lobes[kind], top = kind === 3 ? .2 : .5; s.stem([0, 0, -.06], [0, 0, top], kind === 3 ? .1 : .055, .03);
  if (kind !== 3) for (const l of L.slice(1)) s.stem([0, 0, kind ? .34 : .26], [l[0] * .8, l[1] * .8, l[2]], .03, .012, 3);
  L.forEach((l, i) => { s.lump(l, l[3] * solid, l[4] * solid, 1, .56, i * 2.1); const m = Math.round(n / L.length); for (let j = 0; j < m; j++) { const z = 1 - 2 * (j + .5) / m, a = j * 2.399 + i, r = Math.sqrt(1 - z * z), d = [Math.cos(a) * r, Math.sin(a) * r, z], k = .8 + .2 * hash(j + i * 31), taper = kind === 3 ? 1 - .75 * Math.max(0, z) : 1; if (z < -.75) continue; s.card([l[0] + d[0] * l[3] * k * taper, l[1] + d[1] * l[3] * k * taper, l[2] + d[2] * l[4] * k], kind === 3 ? .24 : l[3] * (.55 + .3 * hash(j * 3 + i)), kind === 3 ? .13 : l[4] * (.55 + .3 * hash(j * 3 + i)), [d[0], d[1], d[2] * .8 + .25], hash(j * 7 + i) * TAU, .72 + .28 * (d[2] * .5 + .5)); } });
  return s.done();
}
function simple(mid) { const s = new Shape(); if (mid) { s.stem([0, 0, -.05], [0, 0, .45], .055, .035, 4); s.lump([0, 0, .66], .43, .31, 1, 1, 1); s.lump([.24, .14, .52], .27, .19, 0, .9, 3); s.lump([-.22, -.12, .56], .28, .2, 0, .95, 5); } else { s.stem([0, 0, -.05], [0, 0, .4], .06, .05, 3); s.lump([0, 0, .62], .48, .36, 0, .97, 2); } return s.done(); }
// a fig tree cut flat and square, along x: pale trunk that forks early, leaves above it like a wall
function cut(level) {
  const s = new Shape(), X = .51, Y = .37, Z0 = .47, Z1 = 1, fork = [0, 0, .23], arms = level === 2 ? 7 : level ? 4 : 0, near = level === 2, bend = (x, y, z, k) => k * (Math.sin(x * 23 + z * 17) * Math.cos(y * 29 + z * 11) + .6 * Math.sin(x * 47 + y * 41)); s.stem([0, 0, -.06], [0, 0, .03], .062, .046, near ? 8 : 4); s.stem([0, 0, .03], fork, .046, .038, near ? 8 : 4);
  for (let i = 0; i < arms; i++) { const a = i / arms * TAU + .4, r = .15 + .07 * hash(i), m = [Math.cos(a) * r, Math.sin(a) * r * .8, .36 + .05 * hash(i + 9)], e = [Math.cos(a + .25) * r * 2.1, Math.sin(a + .25) * r * 1.5, .53]; s.stem(fork, m, .027, .018, near ? 5 : 3); s.stem(m, e, .018, .009, near ? 4 : 3); if (near) s.stem(m, [Math.cos(a - .5) * r * 1.9, Math.sin(a - .5) * r * 1.3, .53], .014, .008, 3); }
  // the clipped block: every face a grid, a little uneven, darker below
  const face = (at, n, nu, nv, tone) => { const P = (i, j) => { const p = at(i / nu * 2 - 1, j / nv * 2 - 1), b = near ? bend(...p, .012) : 0; return [p[0] + n[0] * b - p[0] * .05 * Math.max(0, Math.abs(p[2] - .74) * 4 - .75), p[1] + n[1] * b - p[1] * .08 * Math.max(0, Math.abs(p[2] - .74) * 4 - .75), p[2] + n[2] * b]; }, t = (p, i) => [tone * (.6 + .4 * clamp((p[2] - Z0) / (Z1 - Z0) * 1.4, 0, 1)) * (near ? .78 + .36 * hash(Math.round(p[0] * 50) * 7 + Math.round(p[1] * 50) * 3 + Math.round(p[2] * 50)) : 1), -1, -1]; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; s.quad(q, [n, n, n, n], q.map(t)); } };
  const u = near ? 7 : 1, v = near ? 5 : 1, w = near ? 4 : 1, zz = b => (Z0 + Z1) / 2 + b * (Z1 - Z0) / 2; for (const k of [-1, 1]) { face((a, b) => [a * k * -X, k * Y, zz(b)], [0, k, .25], u, w, .9); face((a, b) => [k * X, a * k * Y, zz(b)], [k, 0, .25], v, w, .86); } face((a, b) => [a * X, b * Y, Z1], [0, 0, 1], u, v, 1); face((a, b) => [a * X, -b * Y, Z0], [0, 0, -1], u, v, .95);
  if (near) for (let i = 0; i < 280; i++) { const k = i % 13, a = hash(i) * 2 - 1, b = hash(i + 400) * 2 - 1, out = k === 12 ? [0, 0, -1] : k < 3 ? [0, 0, 1] : k < 6 ? [0, 1, .2] : k < 9 ? [0, -1, .2] : [a > 0 ? 1 : -1, 0, .2], p = k === 12 ? [a * X, b * Y, Z0] : k < 3 ? [a * X, b * Y, Z1] : k < 9 ? [a * X, (k < 6 ? 1 : -1) * Y, zz(b)] : [(a > 0 ? 1 : -1) * X, b * Y, zz(hash(i + 800) * 2 - 1)]; s.card(p, .075, .08, [out[0] + (hash(i + 7) - .5) * .7, out[1] + (hash(i + 8) - .5) * .7, out[2] + (hash(i + 9) - .5) * .5], hash(i + 60) * TAU, .8 + .2 * hash(i + 5)); }
  return s.done();
}
function palm(level) {                                                              // 2 feather leaves, 1 bent strips, 0 a star
  const s = new Shape(), n = [7, 11, 26][level], k = [1, 2, 4][level], tip = .88; s.stem([0, 0, -.05], [0, 0, tip], .062, .045, [3, 4, 7][level]);
  if (level === 2) s.lump([0, 0, tip - .035], .075, .05, 0, .45, 1);
  for (let i = 0; i < n; i++) {
    const a = i * 2.399, ring = i / n, up = .13 - .2 * ring, c = Math.cos(a), d = Math.sin(a), len = .5 * (.86 + .14 * hash(i)), w = level === 2 ? .12 : .06, pts = [];
    for (let j = 0; j <= k; j++) { const t = j / k; pts.push([len * (t * (1 - .1 * t)), tip + up * Math.sin(Math.min(1, t * 1.25) * 2) - (.1 + .13 * ring) * t * t]); }
    for (let j = 0; j < k; j++) for (const e of [-1, 1]) { const at = (q, b, v) => [c * q[0] - d * w * e * b * (level === 2 ? 1 : v ? .35 : 1), d * q[0] + c * w * e * b * (level === 2 ? 1 : v ? .35 : 1), q[1] - b * (level === 2 ? .022 : .012)], nn = [c * .35 - d * e * .3, d * .35 + c * e * .3, .85], t0 = j / k, t1 = (j + 1) / k, tone = 1 - .35 * ring, uv = (b, t) => level === 2 ? [tone, .75 + .25 * b * e, t] : [tone, -1, -1]; s.quad([at(pts[j], 0, 0), at(pts[j], 1, 0), at(pts[j + 1], 1, 1), at(pts[j + 1], 0, 1)], [nn, nn, nn, nn], [uv(0, t0), uv(1, t0), uv(1, t1), uv(0, t1)]); }
  }
  return s.done();
}
// left half: a spray of leaves; right half: a palm leaf along v
function leaves() {
  const c = document.createElement('canvas'), S = 256; c.width = S * 2; c.height = S; const g = c.getContext('2d');
  for (let i = 0; i < 190; i++) { const a = hash(i) * TAU, r = Math.sqrt(hash(i + 500)) * S * .41, l = 13 + 9 * hash(i + 900), v = 150 + 105 * hash(i + 77) | 0; g.save(); g.translate(S / 2 + Math.cos(a) * r, S / 2 + Math.sin(a) * r); g.rotate(a + (hash(i + 40) - .5) * 2.4); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(0, 0, l, l * .4, 0, 0, TAU); g.fill(); g.restore(); }
  for (let i = 0; i < 46; i++) { const y = S - 6 - i / 46 * (S - 14), t = i / 46, l = S * .47 * Math.sin(Math.PI * Math.min(1, .16 + t * .86)) + 5; for (const e of [-1, 1]) { const v = 170 + 80 * hash(i + e * 9) | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 4.2; g.beginPath(); g.moveTo(S * 1.5, y); g.quadraticCurveTo(S * 1.5 + e * l * .6, y - 8, S * 1.5 + e * l, y - 20); g.stroke(); } }
  g.fillStyle = '#b9b08a'; g.fillRect(S * 1.5 - 2.5, 0, 5, S);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}

const VERT = LIGHT + `attribute vec4 at; attribute vec2 kind; attribute vec3 leaf; uniform float t,near; uniform vec3 stand; varying vec3 n,c,w,glow; varying vec2 uv2; varying float s;
  void main(){ float r=fract(sin(dot(at.xy,vec2(12.9898,78.233)))*43758.5453),r2=fract(r*57.31),a=kind.y>=4.?fract(kind.y)*3.14159:r*6.283; mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a)); vec3 p=position; if(kind.y!=1.&&kind.y<4.) p.xy*=vec2(.92+.2*r2,1.12-.2*r2);
    p.xy=m*p.xy*kind.x; float sway=sin(t*1.3+r*20.+at.x*.02+p.x*.6)*.014*at.w*max(position.z-.2,0.)*(leaf.y<0.?.6:1.)*(kind.y<4.?1.:.25); w=at.xyz+vec3(p.xy+sway,p.z*at.w); n=normal; n.xy=m*n.xy; uv2=leaf.yz; s=leaf.x;
    vec3 g=kind.y>=4.?mix(vec3(.10,.17,.06),vec3(.15,.23,.08),r):kind.y==1.?mix(vec3(.20,.27,.11),vec3(.33,.38,.17),r):kind.y==2.?mix(vec3(.21,.27,.16),vec3(.33,.38,.23),r):kind.y==3.?mix(vec3(.09,.16,.08),vec3(.15,.22,.10),r):mix(vec3(.13,.20,.08),mix(vec3(.29,.35,.16),vec3(.21,.30,.12),r2),r);
    c=leaf.x>0.?g*leaf.x*(.72+.34*smoothstep(.2,1.,position.z)):(kind.y>=4.?vec3(.66,.63,.56):kind.y==2.?vec3(.52,.47,.40):vec3(.33,.26,.19));
    glow=street(w,vec3(0.,0.,1.)); glow=mix(glow,vec3(glow.g),s>0.?.45:.3)*(s>0.?1.05:.62)/(1.+.9*glow.r); if(kind.y>=4.) glow+=vec3(1.,.90,.74)*night*(s>0.?(normal.z<-.4?.75:.36*smoothstep(.75,.47,position.z)):(.30*smoothstep(.7,.1,position.z)+.13)*(.55+.75*abs(n.x)));      // spots in the pavement light the trunks and the leaves above them
    gl_Position=projectionMatrix*vec4(w,1.); if(near>0.&&distance(at.xyz,stand)<near) gl_Position=vec4(2.,2.,2.,1.); }`;
const FRAG = LIGHT + `uniform sampler2D map; varying vec3 n,c,w,glow; varying vec2 uv2; varying float s;
  void main(){ vec3 q=c; if(s>0.){ float d=length(w-eye); if(d<4.2&&d<2.8+1.4*h3(vec3(gl_FragCoord.xy,1.))) discard; } if(uv2.x>=0.){ vec4 x=texture2D(map,uv2); if(x.a<.42) discard; q*=.55+.62*x.r/max(x.a,.5); }
    vec3 N=normalize(n); float d=max(dot(N,sun)*.62+.38,0.); vec3 V=normalize(w-eye); float thru=s>0.?pow(max(dot(V,sun),0.),4.)*.35:0.;
    vec3 o=q*(sunc*(d*1.2+thru)+mix(gnd,skyc,N.z*.5+.5)*1.05)+q*glow*(1.9-.5*N.z); gl_FragColor=vec4(air(o,w),1.); }`;

const PHONE = 1300;
// A detailed place clears the trees in its way: off(x, y) says where, and plant holds its own ones as [x, y, z, height, radius, kind] (0 leafy, 1 palm, 2 and 3 other leaves).
const CLEARED = [], PLANTS = []; let woods = null;
export function replant(off, plant = []) { if (off) CLEARED.push(off); if (plant.length) PLANTS.push(plant); woods?.redo(off, plant); }
const waiting = [];
export const plant = (...a) => { if (!woods) return waiting.push(a); woods.grow(...a); woods.dirty = true; woods.layer.map.triggerRepaint(); };   // trees of a model that comes later

export class Trees {
  constructor(layer) {
    this.layer = layer; this.scene = layer.scene; this.q = layer.q; this.files = new Map(FILES.map(f => { const [x, y] = f.split('_').map(Number); return [f, { x: x * 3000 + 1500, y: y * 3000 + 1500, state: 0, retry: 0 }]; })); this.cells = [];
    const map = leaves(), mat = (near, side) => new THREE.ShaderMaterial({ uniforms: { ...U, t: this.t, near: near ? { value: 0 } : this.radius, stand: this.stand, map: { value: map } }, vertexShader: VERT, fragmentShader: FRAG, side });
    this.mats = [mat(false, THREE.FrontSide), mat(false, THREE.DoubleSide)]; this.nearMat = mat(true, THREE.DoubleSide); const big = this.q.trees > PHONE;
    this.shapes = { mid: [simple(true), palm(1), cut(1)], far: [simple(false), palm(0), cut(0)] }; this.casts = flatShadow();
    this.casts.vertexShader = 'attribute vec4 at; attribute vec2 kind; uniform vec2 slope; uniform vec3 eye; varying float d; void main(){ vec2 q=position.xy; if(kind.y>=4.){ float a=fract(kind.y)*3.14159; q=mat2(cos(a),sin(a),-sin(a),cos(a))*q; } vec3 w=vec3(at.xy+q*kind.x+slope*max(position.z,0.)*at.w,at.z+.25); d=length(w-eye); if(w.z>eye.z){ gl_Position=vec4(0.,0.,2.,1.); return; } w+=normalize(eye-w)*min(2.4,.02*d+.5); gl_Position=projectionMatrix*vec4(w,1.); }';
    this.max = this.q.light ? 0 : big ? 1500 : 420; this.reach = big ? 520 : 420;
    this.close = [[0, leafy(0, big ? 95 : 55, .74)], [1, palm(2)], [2, leafy(2, big ? 72 : 44, .62)], [3, leafy(3, big ? 60 : 36, .8)], [CUT, cut(2)]].map(([k, g]) => { const at = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4).setUsage(THREE.DynamicDrawUsage), kind = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 2), 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('at', at); g.setAttribute('kind', kind); g.instanceCount = 0; const m = new THREE.Mesh(g, this.nearMat); m.frustumCulled = false; this.scene.add(m); return { k, g, at, kind, m }; });
    this.grow(...chellahTrees());
    this.grow(...garden()); this.grow(...avenue()); this.grow(...mmviGarden()); import('./essais-trees.js').then(m => { for (const g of m.ownTrees()) this.grow(...g); this.dirty = true; }).catch(() => {}); this.grow(...mosqueTrees()); this.grow(...busTrees()); for (const c of parkTrees()) this.grow(...c); for (const c of avenueTrees()) this.grow(...c); this.grow(...coastPalms()); this.grow(...coastTrees()); woods = this; for (const a of waiting.splice(0)) this.grow(...a); for (const p of PLANTS) this.redo(null, p);
  }
  redo(off, plant) {
    if (off) for (const c of this.cells) { let hit = false; for (let i = 0; i < c.n; i++) if (c.at[i * 4 + 3] && off(c.at[i * 4], c.at[i * 4 + 1])) { c.at[i * 4 + 3] = c.kind[i * 2] = 0; hit = true; } if (hit) for (const p of c.parts) for (const k of ['at', 'kind']) p.mid.geometry.attributes[k].needsUpdate = true; }
    if (plant.length) { const P = [...plant].sort((a, b) => (a[5] === 1) - (b[5] === 1)), q = k => P.map(p => p[k]), lo = k => Math.min(...q(k)), hi = k => Math.max(...q(k)), x = (lo(0) + hi(0)) / 2, y = (lo(1) + hi(1)) / 2; this.grow(x, y, lo(2), hi(2) + 20, new Float32Array(P.flatMap(p => p.slice(0, 4))), new Float32Array(P.flatMap(p => [p[4], p[5]])), P.filter(p => p[5] !== 1).length, P.length, Math.hypot(hi(0) - lo(0), hi(1) - lo(1)) / 2); }
    this.dirty = true; this.layer.map.triggerRepaint();
  }
  t = { value: 0 }; radius = { value: 0 }; stand = { value: new THREE.Vector3(0, 0, 1e6) }; dir = new THREE.Vector3(); look = new THREE.Vector3(); ball = new THREE.Sphere(new THREE.Vector3(), 34); dirty = true;
  async fetch(name, f) {
    f.state = 1; let b; try { b = await (await grab(`data/trees/${name}.bin`, 1)).arrayBuffer(); if (new Uint8Array(b)[0] === 0x1f) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); } catch { f.state = 0; f.retry = Date.now() + 20000; return; }
    const n = new Uint32Array(b, 0, 1)[0], H = new Int32Array(b, 4, n * 4); let o = 4 + n * 16;
    for (let i = 0, t0 = performance.now(); i < n; i++) { if (performance.now() - t0 > 6) { await new Promise(r => setTimeout(r)); t0 = performance.now(); }
      const [cx, cy, a, p] = H.subarray(i * 4, i * 4 + 4), m = a + p, X = new Uint16Array(b, o, m), Y = new Uint16Array(b, o + m * 2, m), Z = new Uint16Array(b, o + m * 4, m), h = new Uint8Array(b, o + m * 6, m), K = new Uint8Array(b, o + m * 7, m), at = new Float32Array(m * 4), kind = new Float32Array(m * 2); o += m * 8; let top = 0, low = 1e9;
      for (let j = 0; j < m; j++) { const x = cx * CELL + X[j] / 128, y = cy * CELL + Y[j] / 128, z = Z[j] / 64, on = this.layer.rails?.near.has(x, y) || inStation(x, y) || inPolice(x, y) || inAirport(x, y) || inParliament(x, y) || inTheatre(x, y) || inSights(x, y) || inArribat(x, y) || inStade(x, y) || inFort(x, y) || inKasr(x, y) || inBank(x, y) || inPoste(x, y) || inAgdal(x, y) || inCathedral(x, y) || inHospital(x, y) || inGare(x, y) || inKamra(x, y) || inMarina(x, y) || inClub(x, y) || inMmvi(x, y) || inLibrary(x, y) || inEssais(x, y) || inMosque(x, y) || inArcheo(x, y) || inAssounna(x, y) || inChellah(x, y) || inAvenue(x, y) || CLEARED.some(f => f(x, y)); at[j * 4] = x; at[j * 4 + 1] = y; at[j * 4 + 2] = z; at[j * 4 + 3] = on ? 0 : h[j] / 10; kind[j * 2] = on ? 0 : (K[j] >> 2) / 5; kind[j * 2 + 1] = K[j] & 3; top = Math.max(top, z + 20); low = Math.min(low, z); }
      this.grow((cx + .5) * CELL, (cy + .5) * CELL, low, top, at, kind, a, m);
    }
    f.state = 2; this.dirty = true; this.layer.map.triggerRepaint();
  }
  // one group of trees around x, y: the first a are leafy, the rest palms
  grow(x, y, low, top, at, kind, a, m, r = CELL * .71, sort = 0) {
    const part = (s, e, w) => { if (e === s) return null; const A = new THREE.InstancedBufferAttribute(at.subarray(s * 4, e * 4), 4), B = new THREE.InstancedBufferAttribute(kind.subarray(s * 2, e * 2), 2), mk = (src, mt) => { const g = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'leaf']) g.setAttribute(k, src.attributes[k]); g.setAttribute('at', A); g.setAttribute('kind', B); g.instanceCount = e - s; const q = new THREE.Mesh(g, mt); q.frustumCulled = false; q.visible = false; this.scene.add(q); return q; }, c = { n: e - s, mid: mk(this.shapes.mid[w], this.mats[w]), far: mk(this.shapes.far[w], this.mats[w]), cast: mk(this.shapes.mid[w], this.casts) }; c.cast.renderOrder = -.5; return c; };
    const z = (low + top) / 2; this.cells.push({ x, y, z: low, n: m, at, kind, s: new THREE.Sphere(new THREE.Vector3(x, y, z), Math.hypot(r, (top - low) / 2) + 6), parts: [part(0, a, sort === CUT ? 2 : 0), part(a, m, 1)].filter(Boolean) });
  }
  // the closest trees in view get leaves; the simple ones step aside there
  gather(e, fr) {
    this.dirty = false; const c = [], R = this.reach;
    for (const g of this.cells) { if (Math.hypot(Math.max(0, Math.abs(g.x - e.x) - 250), Math.max(0, Math.abs(g.y - e.y) - 250)) > R || !fr.intersectsSphere(g.s)) continue; const a = g.at; for (let i = 0; i < g.n; i++) { const o = i * 4, d = Math.hypot(a[o] - e.x, a[o + 1] - e.y, a[o + 2] - e.z); if (d < R && a[o + 3]) { this.ball.center.set(a[o], a[o + 1], a[o + 2]); if (d < 40 || fr.intersectsSphere(this.ball)) c.push([d, g, i]); } } }
    let r = R; if (c.length > this.max) { c.sort((a, b) => a[0] - b[0]); r = c[this.max][0]; c.length = this.max; } this.radius.value = r; this.stand.value.copy(e);
    for (const k of this.close) { let n = 0; for (const [d, g, i] of c) if (d < r && Math.floor(g.kind[i * 2 + 1]) === k.k) { k.at.array.set(g.at.subarray(i * 4, i * 4 + 4), n * 4); k.kind.array.set(g.kind.subarray(i * 2, i * 2 + 2), n * 2); n++; } k.g.instanceCount = n; k.at.needsUpdate = k.kind.needsUpdate = true; }
  }
  update(e, fr, cam) {
    const R = this.q.trees * (this.q.trees > PHONE ? 1 : 1.4), on = show.trees && this.layer.map.getZoom() > 12.3 && e.z < R + 200; this.t.value = performance.now() / 1000 % 3600;
    if (on) for (const [k, f] of this.files) if (!f.state && Math.hypot(Math.max(0, Math.abs(f.x - e.x) - 1500), Math.max(0, Math.abs(f.y - e.y) - 1500)) < R * 1.1 && Date.now() > f.retry) this.fetch(k, f);
    const cast = this.layer.city.shadows && U.shade.value > .03;
    for (const g of this.cells) {
      const d = Math.hypot(Math.max(0, Math.abs(g.x - e.x) - 250), Math.max(0, Math.abs(g.y - e.y) - 250), Math.max(0, e.z - g.z - 20)), vis = on && d < R && fr.intersectsSphere(g.s), mid = d < R * .16;
      for (const p of g.parts) { p.mid.visible = vis && mid; p.far.visible = vis && !mid; p.cast.visible = vis && cast && d < R * .4; if (vis) p.mid.geometry.instanceCount = p.far.geometry.instanceCount = p.cast.geometry.instanceCount = Math.ceil(p.n * clamp(1.5 - d / R * 1.1, .4, 1)); }
    }
    for (const k of this.close) k.m.visible = on && k.g.instanceCount > 0; if (!on || !this.max) { if (this.radius.value) { this.radius.value = 0; this.dirty = true; } return; }
    this.look.set(0, 0, 1).applyMatrix4(cam.projectionMatrixInverse).sub(e).normalize();
    const alt = Math.max(0, e.z - 200); if (alt > this.reach) { if (this.radius.value) { this.radius.value = 0; for (const k of this.close) k.g.instanceCount = 0; this.dirty = true; } return; }
    if (this.dirty || this.stand.value.distanceTo(e) > 8 || this.look.dot(this.dir) < .9975) { this.dir.copy(this.look); this.gather(e, fr); }
  }
}
