// Rabat beach and Salé beach, seen from near: moving surf, sand, the promenade building at Rabat, the jetties of the river mouth, parasols.
// Mapped (OpenStreetMap, ODbL): the outline of the building and of its roof walks, promenade, steps, jetties, beacons, the edges of both beaches.
// Known from the press: a building of 2023 and 2024 by Orange Atelier, about 220 m long, concrete tinted beige, cafés, restaurants and surf clubs below a walkable roof.
// Assumed: its bays, doors, railings, planting and heights, the lamps, and everything that is for hire (parasols, loungers, boards, goals). The waves follow the size in the wave model, not the real sets.
// Frame: x east, z south, y up from the sea; zero is the landmark's point.
import * as THREE from 'three';
import { kit, stage } from './hassan.js';
import { sheet, beam, palms } from './shapes.js';
import { U, LIGHT } from './city.js';
import { state } from './scene.js';
import { level } from './closeups.js';
import { readEarth, earth } from './streets.js';
import { DECKS, KEEP } from './people-far.js';
import { TOP, within, origin, FRONT, BACK, EDGE, DECK, ROOF, LAMPS, along, shore, spots, pier } from './plages-far.js';

const PI = Math.PI, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + 5.9) * 43758.5453; return s - Math.floor(s); }, row = (n, f) => Array.from({ length: n }, (_, i) => f(i)), mix = (a, b, t) => a + (b - a) * t, two = THREE.DoubleSide;
const BEIGE = 0xdccaa8, PALE = 0xe9dec6, DARK = 0xb9a582;
export async function ready(id) { const [x, y] = origin(id); if (!await readEarth(level, x - 400, y - 560, x + 400, y + 640)) throw new Error('no ground'); return id === 'beach' ? buildRabat : buildSale; }

// points every `step` metres along a line: [x, y, direction, distance]
function pace(P, step, from = 0) { const out = []; let s = from, d = 0; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, e] = P[i], l = Math.hypot(c - a, e - b); for (; s <= d + l; s += step) out.push([a + (c - a) * (s - d) / l, b + (e - b) * (s - d) / l, Math.atan2(e - b, c - a), s]); d += l; } return out; }
// a line moved sideways, positive to the left of its direction
const aside = (P, w) => P.map(([x, y], i) => { const a = P[i - 1] || P[i], b = P[i + 1] || P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x - (b[1] - a[1]) / l * w, y + (b[0] - a[0]) / l * w]; });

// --- sand and surf: one sheet. sur: metres beyond the mean waterline, metres along it, strength at the edges
const WAVES = `uniform float t,amp; float crest(float s,float u,out float f,out float id){ float j=sin(u*.013+1.)*.30+sin(u*.041+t*.03)*.10+sin(u*.11+2.)*.035, p=s/27.+t/7.5+j; f=fract(p); id=floor(p); return smoothstep(98.,62.,s)*smoothstep(2.,16.,s)*(exp(-f*5.5)+smoothstep(.90,1.,f)); }`;
function shoreSheet(rows, tint) {
  const g = new THREE.BufferGeometry(), P = [], A = [], I = [], n = rows[0].length; for (const r of rows) for (const q of r) { P.push(q[0], q[1], q[2]); A.push(q[3], q[4], q[5]); } for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < n; i++) { const a = j * n + i; I.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('sur', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: two, uniforms: { ...U, t: { value: 0 }, amp: { value: 1 }, tint: { value: new THREE.Color(tint) } },
    vertexShader: `attribute vec3 sur; uniform vec3 eye; varying vec3 w,s; ${WAVES} void main(){ s=sur; w=(modelMatrix*vec4(position,1.)).xyz; float f,id; w.z+=crest(s.x,s.y,f,id)*.55*amp*s.z; float d=length(w-eye); gl_Position=projectionMatrix*vec4(w+normalize(eye-w)*min(2.,.012*d+.03),1.); }`,
    fragmentShader: LIGHT + WAVES + `uniform vec3 tint; varying vec3 w,s;
      float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h3(vec3(i,1.)),h3(vec3(i+vec2(1.,0.),1.)),f.x),mix(h3(vec3(i+vec2(0.,1.),1.)),h3(vec3(i+1.,1.)),f.x),f.y); }
      void main(){ vec2 p=w.xy; float d=length(w-eye),px=max(length(fwidth(p)),.001),fine=1.-smoothstep(.03,.25,px),mid=1.-smoothstep(.3,2.,px); vec3 E=normalize(eye-w);
        // dry sand: wind ripples, footprints, patches
        float big=vn(p*.045)*.6+vn(p*.17+9.)*.4, foot=vn(p*2.3)*vn(p*3.1+4.), rip=sin(dot(p,vec2(.5,.87))*5.+vn(p*.6)*9.), grit=h3(vec3(floor(p*40.),2.)), trod=(1.-smoothstep(.0,.018,abs(vn(p*.026+3.)-.5)))*.6+(1.-smoothstep(.0,.014,abs(vn(p*.018+17.)-.47)))*.6;
        vec3 sand=tint*(.86+.24*big-.085*trod*(.5+foot)+mid*.13*(foot-.25)+fine*(.035*rip+.14*(grit-.5))); vec3 n=normalize(vec3(mid*(vn(p*1.7)-.5)*.2,mid*(vn(p*1.7+5.)-.5)*.2,1.));
        float f,id,c=crest(s.x,s.y,f,id), jit=sin(s.y*.013+1.)*.30+sin(s.y*.041+t*.03)*.10;
        // the tongue of water that runs up the sand and slides back
        float go=.5+.5*sin(6.2832*(t/7.5+jit)+.6), run=-(1.5+7.5*pow(go,1.4)*(.55+.9*vn(vec2(s.y*.06,t*.05)))*min(1.2,.6+.4*amp)), q=s.x-run+(vn(p*.5)-.5)*1.6;
        float wet=smoothstep(-13.,-8.,s.x+(vn(p*.12)-.5)*3.), film=smoothstep(0.,.35,q);
        vec3 r=reflect(-E,vec3(0.,0.,1.)); float F=.04+.96*pow(1.-max(E.z,0.),5.);
        vec3 damp=mix(sand*.55,skyc*1.25,wet*(.10+.55*F)); vec3 ground=shadeit(mix(sand,sand*.56,wet),n,1.)*mix(mix(1.3,1.,smoothstep(.15,.75,sun.z)),1.,night); ground=mix(ground,skyc*1.2,wet*(.07+.6*F)*(1.-.4*night));
        // water, from a sandy green at the edge to the colour of the sea
        vec3 N=normalize(vec3((vn(p*.45+t*.5)-.5)*.35*mid+.10*c,(vn(p*.45+7.-t*.4)-.5)*.35*mid,1.)); float G=.03+.97*pow(1.-max(dot(E,N),0.),5.), deep=smoothstep(0.,70.,s.x);
        vec3 sea=mix(tint*vec3(.62,.78,.72),vec3(.10,.30,.31),smoothstep(0.,30.,s.x)); sea=mix(sea,vec3(.035,.20,.25),deep); sea=shadeit(sea,N,1.)*.85; sea=mix(sea,skyc*1.15,G*.8); sea+=sunc*pow(max(dot(N,normalize(E+sun)),0.),160.)*step(0.,sun.z)*.8; sea+=vec3(.03,.11,.09)*smoothstep(.86,1.,f)*smoothstep(85.,50.,s.x)*(1.-night);
        vec3 o=mix(ground,mix(ground*.72,sea,smoothstep(0.,7.,q)*.95),film);
        // foam: the breaking crest, the lace it leaves behind, the rim of the tongue
        float set=smoothstep(.22,.62,vn(vec2(s.y*.021+id*3.1,id*1.7))*.75+.35*vn(vec2(s.y*.09,id*5.3+t*.05)))*(.6+.4*h1(id*3.7)), zone=smoothstep(74.,46.,s.x)*smoothstep(-2.,5.,s.x)*film, lace=vn(p*.42+vec2(0.,t*.1))*.42+vn(p*1.3-vec2(t*.08,0.))*.33+vn(p*3.7+t*.1)*.25, holes=mix(.5,lace,mix(.4,1.,mid));
        float foam=zone*clamp(set,0.,1.)*max(smoothstep(.965,1.,f),exp(-f*9.))*(.75+.5*holes)+zone*(.35+.65*clamp(set,0.,1.))*smoothstep(.46,.70,holes+.2*exp(-f*4.))*exp(-f*2.8)*.7;
        foam=max(foam,film*(1.-smoothstep(.1,.9+.8*holes,q))*.9); foam=max(foam,film*smoothstep(.56,.74,holes)*(1.-smoothstep(2.,16.,q))*.55);
        vec3 white=vec3(.97,.98,.97)*(sunc*max(sun.z,0.)*.55+mix(gnd,skyc,.9)*.85+.03); o=mix(o,white,clamp(foam,0.,.95));
        o+=sand*street(w,vec3(0.,0.,1.))*.25*(1.-film*.7);
        float a=s.z*mix(mix(.9,.35,smoothstep(150.,800.,d)),1.,max(wet,film))*smoothstep(104.,66.,s.x); if(a<.01) discard; gl_FragColor=vec4(air(o,w),a); }` });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'shore'; mesh.renderOrder = -.48; return mesh;
}
// dry turf and stony earth, for the ground next to the beach. kind: 0 turf, 1 earth; strength at the edges
function groundSheet(rows, kind) {
  const g = sheet(THREE, rows.map(r => r.map(q => [q[0], q[1], q[2]]))), n = rows.flat(), A = []; if (g.attributes.position.count === n.length) for (const q of n) A.push(q[3]); else throw new Error('sheet'); g.setAttribute('edge', new THREE.Float32BufferAttribute(A, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: two, uniforms: U, vertexShader: 'attribute float edge; uniform vec3 eye; varying vec3 w; varying float e; void main(){ e=edge; w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*vec4(w+normalize(eye-w)*min(2.,.012*length(w-eye)+.03),1.); }',
    fragmentShader: LIGHT + `varying vec3 w; varying float e; float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h3(vec3(i,1.)),h3(vec3(i+vec2(1.,0.),1.)),f.x),mix(h3(vec3(i+vec2(0.,1.),1.)),h3(vec3(i+1.,1.)),f.x),f.y); }
      void main(){ vec2 p=w.xy; float px=max(length(fwidth(p)),.001),fine=1.-smoothstep(.03,.25,px),mid=1.-smoothstep(.3,2.,px),b=vn(p*.07)*.6+vn(p*.23+4.)*.4,c=vn(p*1.1)*.6+vn(p*3.3)*.4,g=h3(vec3(floor(p*vec2(38.,17.)),3.));
        float turf=${kind ? 'smoothstep(.62,.78,b+.25*(c-.5))*.7' : 'smoothstep(.28,.50,b+.35*(c-.5))'}; vec3 earth=mix(vec3(.46,.36,.23),vec3(.60,.50,.35),c*mid+.5*(1.-mid)), grass=mix(vec3(.19,.21,.085),vec3(.42,.38,.20),smoothstep(.35,.75,vn(p*.16+8.)*.7+c*.3));
        vec3 o=mix(earth,grass*(.8+.4*c),turf)*(1.+fine*.45*(g-.5)); vec3 n=normalize(vec3((vn(p*2.1)-.5)*.5*mid,(vn(p*2.1+5.)-.5)*.5*mid,1.)); o=shadeit(o,n,1.)+o*street(w,vec3(0.,0.,1.))*.25; float a=smoothstep(.0,.75,e+(vn(p*.45)-.5)*.5*step(.01,e)*step(e,.99)); a*=mix(1.,.55,smoothstep(200.,650.,length(w-eye))); if(a<.01) discard; gl_FragColor=vec4(air(o,w),a); }` });
  const q = new THREE.Mesh(g, m); q.name = 'soil'; q.renderOrder = -.62; return q;
}
const ticking = (S, sheets, extra) => s => { S.update(s); for (const m of sheets) { m.material.uniforms.t.value = performance.now() / 1000 % 7200; m.material.uniforms.amp.value = Math.min(1.8, Math.max(.35, state.wave)); } extra?.(s); };

// --- things that stand on either beach
function kitOf(id, site) {
  const K = kit(THREE), S = stage(THREE, site), [X, Y] = origin(id), m = ([x, y], h = 0) => [x - X, h, Y - y], on = (x, y) => Math.max(.1, earth(x, y));
  const box = (bin, x, y, h, a, l, w, t, c) => K.put(bin, K.box(l, t, w), { x: x - X, y: h, z: Y - y, ry: a, c });
  const slab = (bin, P, y0, y1, c) => K.put(bin, K.plate(P.map(([x, y]) => [x - X, y - Y]), [], y1 - y0).rotateX(-PI / 2), { y: y1, c });
  const strip = (bin, A, B, ya, yb, c) => K.put(bin, sheet(THREE, [A.map((p, i) => m(p, ya.at ? ya[i] : ya)), B.map((p, i) => m(p, yb.at ? yb[i] : yb))]), { c });
  const pole = (bin, x, y, h, r, H, c, n = 6) => K.put(bin, K.lathe([[r, 0], [r * .8, H], [0, H]], n), { x: x - X, y: h, z: Y - y, c });
  return { K, S, X, Y, m, on, box, slab, strip, pole };
}
const CLOTH = [[.86, .16, .12], [.07, .33, .62], [.95, .72, .12], [.10, .52, .38], [.93, .42, .12], [.92, .92, .88], [.08, .55, .66], [.74, .10, .28]];
function parasols({ S, K, X, Y, on }, list) {
  const top = [], stick = [], bed = [], shade = [], towel = []; list.forEach(([x, y, i]) => { KEEP.push([x, y, 1.9]); const h = on(x, y), a = hash(i, 5) * .8 - .4, c = CLOTH[hash(i, 6) * CLOTH.length | 0]; top.push([x - X, h, Y - y, 1, 1, hash(i) * 3, c]); stick.push([x - X, h, Y - y, 1, 1, 0]); for (const s of [-1, 1]) (hash(i, s + 4) < .6 ? bed : towel).push([x - X + s * 1.05, h + .02, Y - y + .3, 1, 1, a, hash(i, s + 4) < .6 ? [.9, .9, .87] : CLOTH[hash(i, 9 + s) * CLOTH.length | 0]]); });
  for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2, b = (i + 1) / 16 * PI * 2, k = i & 2 ? .96 : .62; K.put('fan', sheet(THREE, [[[0, 2.55, 0], [0, 2.55, 0]], [[Math.cos(a) * .8, 2.36, Math.sin(a) * .8], [Math.cos(b) * .8, 2.36, Math.sin(b) * .8]], [[Math.cos(a) * 1.45, 1.98, Math.sin(a) * 1.45], [Math.cos(b) * 1.45, 1.98, Math.sin(b) * 1.45]]], true), { c: new THREE.Color(k, k, k) }); }
  const T = [S.many(K.done('fan'), S.mat({ side: two }, 'vec3(.1)'), 'parasols', top)];
  S.many(K.lathe([[.03, 0], [.025, 2.6], [0, 2.62]], 5), S.mat({ vertexColors: false, color: 0xe8e6e0 }), 'sticks', stick);
  for (const [l, h] of [[1.25, .3]]) { K.put('bed', K.box(.62, .06, l), { z: .35, y: h, c: 0xffffff }); const back = K.box(.62, .06, .75); back.rotateX(.65); K.put('bed', back, { z: -.55, y: h + .22, c: 0xffffff }); for (const [u, v] of [[-.27, -.2], [.27, -.2], [-.27, .9], [.27, .9]]) K.put('bed', K.box(.05, h, .05), { x: u, z: v, c: 0xdddddd }); }
  T.push(S.many(K.done('bed'), S.mat({ side: two }, 'vec3(.12)'), 'loungers', bed)); T.push(S.many(K.box(.85, .03, 1.8), S.mat({ vertexColors: false }, 'vec3(.1)'), 'towels', towel));
  // their shade wanders with the sun
  const disc = new THREE.CircleGeometry(1.45, 14).rotateX(-PI / 2), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: two, uniforms: U, vertexShader: 'uniform vec3 sun,eye; varying float k; void main(){ vec3 o=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz; float e=max(sun.z,.2); k=smoothstep(.02,.2,sun.z); o.xy-=sun.xy/e*2.1; o.z+=.07; gl_Position=projectionMatrix*vec4(o+normalize(eye-o)*min(2.1,.013*length(eye-o)+.04),1.); }', fragmentShader: 'uniform float night; varying float k; void main(){ gl_FragColor=vec4(.05,.05,.09,.42*k*(1.-night)); }' });
  const sh = S.many(disc, m, 'shade', stick); sh.renderOrder = -.44; T.push(sh); return n => { for (const o of T) o.visible = n < .55; };
}
function guard({ K, X, Y, on, pole }, x, y, a) {   // lifeguard's seat
  const h = on(x, y), p = (u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, y + Math.sin(a) * u + Math.cos(a) * v], W = 0xeae4d6; for (const [u, v] of [[-.9, -.9], [.9, -.9], [-.9, .9], [.9, .9]]) { const [q, r] = p(u, v); K.put('steel', beam(THREE, [q - X, h - .3, Y - r], [x + (q - x) * .8 - X, h + 3.9, Y - (y + (r - y) * .8)], .07, 5), { c: W }); }
  const at = { x: x - X, z: Y - y, ry: a }; K.put('steel', K.box(2, .12, 2), { ...at, y: h + 2.2, c: 0xc8402c }); K.put('steel', K.box(2.3, .1, 2.3), { ...at, y: h + 3.9, c: 0xc8402c }); K.put('steel', K.box(1.9, .7, .05), { x: p(0, 1)[0] - X, z: Y - p(0, 1)[1], ry: a, y: h + 2.4, c: 0xf2efe8 }); K.put('steel', beam(THREE, [p(-1.6, 0)[0] - X, h, Y - p(-1.6, 0)[1]], [p(-.9, 0)[0] - X, h + 2.25, Y - p(-.9, 0)[1]], .22, 4), { c: W });
  pole('steel', x, y, h + 3.9, .035, 2.6, 0xdddddd); K.put('steel', K.box(1.1, .7, .03), { x: x - X + .58, z: Y - y, y: h + 5.75, c: 0x2f9a4a });
}
// jetties: a core with sloping sides, blocks of stone on the slopes, sometimes a walk on top. line: [x, y, half width]
function jetty({ K, S, X, Y, strip }, line, top, walk, stones) {
  const P = line.map(p => [p[0], p[1]]), W = line.map(p => p[2]), H = P.map(p => top(p[1])), side = (k, f) => P.map((p, i) => { const q = aside(P, W[i] * k)[i]; return f ? f(q, i) : q; }), lim = walk ? W.map(w => (walk + .8) / w) : W.map(() => .35), at = s => P.map((p, i) => aside(P, W[i] * lim[i] * s)[i]);
  for (const s of [-1, 1]) { strip('rock', at(s), side(s * .98), H.map(h => h - .25), H.map(() => -1.2), 0x8d8577); }
  strip('rock', at(1), at(-1), H.map(h => h - .2), H.map(h => h - .2), 0x99917f); if (walk) { strip('pave', aside(P, walk), aside(P, -walk), H, H, 0xd6ccb8); for (const s of [-1, 1]) { const q = aside(P, walk * s); strip('pave', q, q, H, H.map(h => h - .5), 0xb8ad98); } }
  pace(P, 2.9).forEach(([x, y, a, s], n) => { let i = 1, d = 0; for (; i < P.length - 1; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (d + l >= s) break; d += l; } const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]), t = Math.min(1, (s - d) / l), w = mix(W[i - 1], W[i], t), h = mix(H[i - 1], H[i], t), k0 = mix(lim[i - 1], lim[i], t) * w + .6;
    for (const e of [-1, 1]) for (let q = k0, j = 0; q < w; q += 2.7, j++) { const r = q + hash(n, j * 7 + e) * 1.3, z = h - .5 - (h + 1) * ((r - k0) / Math.max(1, w - k0)), b = 1.25 + hash(n, j + 30 + e) * .95, v = .42 + hash(n + j, 17 + e) * .2; stones.push([x - Math.sin(a) * r * e + hash(n, j + 50) * 1.2 - X, z, Y - (y + Math.cos(a) * r * e), b, b * (.7 + hash(n, j + 9) * .5), hash(n * 3, j + e) * 6, [v * 1.04, v, v * .9]]); } });
}
const beacon = ({ K, S, X, Y, pole }, x, y, h, green) => { const c = green ? 0x1f8a4c : 0xc23326; K.put('steel', K.lathe([[1.1, 0], [1.1, .8], [.75, 1], [.6, 5.6], [1, 5.8], [1, 6], [0, 6]], 14), { x: x - X, y: h, z: Y - y, c }); pole('steel', x, y, h + 6, .3, .5, 0xe8e8e8); const l = S.lamp(new THREE.SphereGeometry(.34, 8, 6).translate(x - X, h + 6.8, Y - y), green ? 0x46ff90 : 0xff5038, 1.6); return t => { l.visible = (t + (green ? 0 : 1.7)) % 4 < 1.4; }; };
function ink(w, size, draw) { const c = document.createElement('canvas'); c.width = c.height = w; draw(c.getContext('2d'), w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / size, 1 / size); return t; }
const flat = (g, X = 0, Y = 0) => { const p = g.attributes.position, u = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < p.count; i++) if (Math.abs(n.getY(i)) > .6) u.setXY(i, p.getX(i) + X, p.getZ(i) - Y); return g; };
function finish({ K, S }, stones) {
  const cast = ink(512, 4, (g, w) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, w); for (let i = 0; i < 380; i++) { g.fillStyle = i % 3 ? `rgba(90,70,40,${.02 + hash(i, 1) * .04})` : 'rgba(255,255,255,.12)'; g.fillRect(hash(i, 2) * w, hash(i, 3) * w, 2 + hash(i, 4) * 14, 20 + hash(i, 5) * 120); } g.strokeStyle = 'rgba(90,72,46,.22)'; g.lineWidth = 2; g.strokeRect(0, 0, w, w / 2); g.strokeRect(0, w / 2, w, w / 2); });
  const slabs = ink(256, 3.2, (g, w) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const k = 232 + hash(i, j) * 22 | 0; g.fillStyle = `rgb(${k},${k - 2},${k - 7})`; g.fillRect(i * 64, j * 64, 64, 64); g.strokeStyle = 'rgba(96,84,62,.35)'; g.lineWidth = 1.5; g.strokeRect(i * 64, j * 64, 64, 64); } });
  const skins = { conc: [{ map: cast, side: two }, 'vec3(1.,.84,.58)*.16', 1], soffit: [{ side: two }, 'vec3(1.,.8,.52)*.8'], pave: [{ map: slabs, side: two }, 'vec3(1.,.86,.62)*.14'], rock: [{ side: two }, 'vec3(.08)'], steel: [{ side: two, roughness: .6 }, 'vec3(.16)', 1], wood: [{ side: two }, 'vec3(1.,.85,.6)*.2'], soil: [{ side: two }, 'vec3(.05)'], board: [{ side: two, roughness: .4 }, 'vec3(1.,.9,.7)*.3'], rail: [{ side: two, transparent: true, opacity: .35, depthWrite: false, roughness: .15 }, 'vec3(.1)'] };
  for (const k of Object.keys(K.bins)) if (skins[k]) { const [o, glow, shade] = skins[k], g = K.done(k); S.add(k === 'pave' || k === 'conc' ? flat(g) : g, S.mat(o, glow), k, shade); }
  if (K.bins.lampA) S.lamp(K.done('lampA'), 0xffdfae, .8); if (K.bins.lampB) S.lamp(K.done('lampB'), 0xfff0d2, .9);
  if (K.bins.glass) S.add(K.done('glass'), S.mat({ side: two, roughness: .12, metalness: .2 }, 'vec3(4.6,3.5,2.1)*.9'), 'glass');
  if (stones) S.many(new THREE.IcosahedronGeometry(1, 0), S.mat({ vertexColors: false, flatShading: true }, 'vec3(.08)'), 'stones', stones);
}

// ---------------------------------------------------------------- Rabat
const WEST = [[-869, 1196, 9], [-873, 1215, 11], [-875, 1262, 12], [-874, 1300, 12], [-870, 1350, 15], [-870, 1400, 17], [-867, 1460, 18], [-866, 1520, 19], [-867, 1562, 18], [-873, 1605, 18], [-889, 1652, 20], [-913, 1700, 22], [-927, 1736, 22], [-932, 1756, 14]];
const EAST = [[-560, 1268, 7], [-548, 1288, 8], [-534, 1315, 10], [-527, 1350, 10], [-523, 1380, 10], [-521, 1410, 10], [-522, 1438, 10], [-526, 1465, 9], [-535, 1487, 8], [-552, 1510, 7], [-578, 1540, 7], [-601, 1564, 5]];
const RAMP = [[-640, 1219], [-613, 1225.5], [-580, 1237], [-567, 1251], [-556, 1272]];
const LOW = y => Math.max(3, Math.min(DECK, DECK - (y - 1216) * .05));
function* buildRabat(_, { site = null, lite = false } = {}) {
  const B = kitOf('beach', site), { K, S, X, Y, m, on, box, slab, strip, pole } = B, stones = [], body = [...FRONT, ...BACK];
  // --- the building. Roof with a rounded lip, hollow below it: shop windows set back behind concrete fins
  slab('conc', body, ROOF - .45, ROOF, BEIGE); const lip = aside(FRONT, .55); strip('conc', lip, lip, ROOF - 1.15, ROOF + .5, PALE); strip('conc', lip, FRONT, ROOF + .5, ROOF + .5, PALE); strip('conc', FRONT, FRONT, ROOF + .5, ROOF, BEIGE); strip('soffit', lip, aside(FRONT, -2.4), ROOF - 1.15, ROOF - 1, 0xe4d6b8);
  const wall = aside(FRONT, -2.3), base = DECK - 2.4; strip('conc', BACK.concat([FRONT[0]]), BACK.concat([FRONT[0]]), base, ROOF, DARK); strip('conc', [FRONT.at(-1), BACK[0]], [FRONT.at(-1), BACK[0]], base, ROOF, BEIGE);
  slab('conc', body, DECK - .3, DECK + .02, 0xcbbb9b);
  const bays = pace(wall, 6.4, 1.5); bays.forEach(([x, y, a, s], i) => {
    const nx = -Math.sin(a), ny = Math.cos(a); box('conc', x + nx * 1.1, y + ny * 1.1, DECK, a, .38, 2.5, ROOF - 1 - DECK, BEIGE); const q = bays[i + 1]; if (!q) return;
    const p = t => [mix(x, q[0], t), mix(y, q[1], t)], solid = hash(i, 3) < .14, g = [p(0), p(1)]; strip(solid ? 'conc' : 'glass', g, g, DECK, DECK + 2.75, solid ? PALE : 0x4f5d5c); strip('conc', g, g, DECK + 2.75, ROOF - 1, [0xcdb88f, 0x8a6a48, 0x35596a, 0xcdb88f, 0x6c7f5c][hash(i, 8) * 5 | 0]);
    if (!solid) { for (const t of [.02, .26, .5, .74, .98]) { const [u, v] = p(t); box('steel', u + nx * .04, v + ny * .04, DECK, a, .07, .08, 2.75, 0x2f3331); } const [u, v] = p(.5); box('steel', u + nx * .05, v + ny * .05, DECK + 2.1, a, 6, .07, .07, 0x2f3331); }
    const [u, v] = p(.5); box('lampA', u + nx * 1.1, v + ny * 1.1, ROOF - 1.16, a, .5, .5, .05, 0xffffff);
  });
  // --- on the roof: pale walks around planted beds (both mapped as loops), benches, a clear railing, solar panels near the back
  yield; const posts = pace(aside(FRONT, .2), 2.1); posts.forEach(([x, y]) => pole('steel', x, y, ROOF + .45, .03, .8, 0xd9d6cc, 4)); const hand = aside(FRONT, .2); strip('rail', hand, hand, ROOF + .55, ROOF + 1.15, 0xbfd6d6); strip('steel', hand, aside(FRONT, .1), ROOF + 1.24, ROOF + 1.24, 0xe3dfd4);
  const bush = [], green = [[.10, .18, .04], [.15, .24, .06], [.22, .26, .09], [.30, .22, .24], [.28, .30, .13]];
  for (const [x, y, a, b, r, n] of [[-812.5, 1171.3, 11, 6, .12, 46], [-841.3, 1158, 4.6, 4.6, 0, 20], [-773, 1177, 5.4, 3.3, 0, 18], [-749.6, 1181.9, 5.8, 2.6, .2, 16], [-698.5, 1198.4, 5.6, 4.6, .2, 24], [-675.5, 1202.6, 5, 2.6, .25, 14]]) {
    const C = Math.cos(r), N = Math.sin(r), P = k => row(24, i => { const t = i / 24 * PI * 2, u = Math.cos(t) * a * k, v = Math.sin(t) * b * k; return [x + u * C - v * N, y + u * N + v * C]; }); slab('conc', P(1), ROOF, ROOF + .45, PALE); slab('soil', P(.9), ROOF, ROOF + .5, 0x7c6a48);
    for (let i = 0; i < n; i++) { const t = hash(i, x) * PI * 2, q = Math.sqrt(hash(i, y)) * .82, u = Math.cos(t) * a * q, v = Math.sin(t) * b * q, h = .4 + hash(i, 3 + x) * .5; bush.push([x + u * C - v * N - X, ROOF + .55, Y - (y + u * N + v * C), .45 + hash(i, 7) * .45, h, t, green[hash(i, x + 1) * 5 | 0]]); }
  }
  yield; const ba = Math.atan2(BACK[0][1] - BACK[1][1], BACK[0][0] - BACK[1][0]); for (let i = 0; i < 15; i++) { const s = 66 + i * 2.5, x = BACK[0][0] - Math.cos(ba) * s - Math.sin(ba) * 2, y = BACK[0][1] - Math.sin(ba) * s + Math.cos(ba) * 2; const g = K.box(2.1, .06, 1.9); g.rotateX(.3); K.put('steel', g, { x: x - X, y: ROOF + .55, z: Y - y, ry: ba, c: 0x1c2b44 }); box('steel', x, y, ROOF, ba, 1.8, .1, .5, 0x8c9296); }
  for (const [x, y, a] of [[-828, 1172, .45], [-793, 1178.5, 0], [-783, 1178.5, 0], [-733, 1188, .5], [-714, 1199, .4], [-655, 1204, .2], [-858, 1158, 0]]) box('conc', x, y, ROOF, a, 2.6, .55, .45, 0xf1e9d6);
  // the bank behind the roof: dry grass from the terrace down to the real ground
  { const A = [FRONT.at(-1), ...row(23, i => [mix(BACK[0][0], BACK[1][0], i / 22), mix(BACK[0][1], BACK[1][1], i / 22)]), BACK[2]], R = k => A.map(([x, y]) => [x + Math.sin(ba) * k, y - Math.cos(ba) * k]), g = k => R(k).map(([x, y]) => Math.max(mix(ROOF - .15, on(x, y), Math.max(0, k - 3) / 15), on(x, y) + .12)); strip('pave', R(0), R(3), ROOF, g(3), 0xd8cdb6);
    const K2 = [3, 6, 9, 12, 15, 18.5, 24, 30, 36, 42, 48, 54, 60, 66, 72, 78, 84, 90, 96]; S.g.add(groundSheet(K2.map(k => R(k).map(([x, y], i) => [x - X, k < 18 ? g(k)[i] : on(x, y) + .1, Y - y, k > 95 ? 0 : Math.min(k > 83 ? .55 : 1, k > 9 ? Math.min(i, A.length - 1 - i) / (k > 18 ? 4 : 2) : 1)])), 0));
    for (let i = 0; i < 330; i++) { const t = hash(i, 71), k = 4 + hash(i, 72) * 50, x = mix(BACK[0][0], BACK[1][0], t) + Math.sin(ba) * k, y = mix(BACK[0][1], BACK[1][1], t) - Math.cos(ba) * k; if (k > (x < -765 ? 15 : 44)) continue; const h = Math.max(mix(ROOF - .15, on(x, y), Math.max(0, k - 3) / 15), on(x, y)), z = .18 + hash(i, 73) ** 3 * .75; bush.push([x - X, h, Y - y, z * (1 + hash(i, 74)), z, hash(i, 75) * 6, [[.13, .20, .05], [.27, .28, .10], [.38, .35, .16]][hash(i, 76) * 3 | 0]]); } }
  // the foot of the hill beside the ramp: stony earth with boulders
  yield; { const a = [[-656, 1210], [-637, 1217.5], [-612, 1223], [-580, 1234.5], [-564, 1249], [-553, 1271], [-544, 1288]], b = [[-668, 1128], [-645, 1136], [-616, 1152], [-586, 1174], [-556, 1202], [-534, 1236], [-524, 1270]], A = pace(a, 5), B2 = pace(b, 5), n = A.length - 1, f = row(15, j => A.map(([x, y], i) => { const q = B2[Math.round(i / n * (B2.length - 1))], u = mix(x, q[0], j / 14), v = mix(y, q[1], j / 14); return [u - X, on(u, v) + .08, Y - v, j > 13 || i === n ? 0 : Math.min(j > 11 ? .5 : 1, i === n - 1 ? .6 : 1, j > 3 ? i / 4 : 1)]; })); S.g.add(groundSheet(f, 1));
    for (let i = 0; i < 90; i++) { const q = A[hash(i, 81) * A.length | 0], k = hash(i, 82) ** 2 * 20, u = q[0] + hash(i, 83) * 4 + k * .35, v = q[1] - 2 - k, z = .3 + hash(i, 84) ** 2 * 1.3, c = .42 + hash(i, 85) * .2; stones.push([u - X, on(u, v) + z * .2, Y - v, z * 1.2, z * .8, hash(i, 86) * 6, [c * 1.1, c, c * .82]]); } }
  // stairs to the roof at the eastern tip and from the jetty side
  S.many(new THREE.IcosahedronGeometry(1, 1), S.mat({ vertexColors: false }, 'vec3(1.,.9,.7)*.06'), 'bushes', bush);
  const stairs = (x0, y0, x1, y1, z0, z1, w, c = 0xdccfb5) => { const n = Math.ceil(Math.abs(z1 - z0) / .17), a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0) / n; for (let i = 0; i < n; i++) { const t = (i + .5) / n, h = mix(z0, z1, (i + (z1 > z0 ? 1 : 0)) / n); box('pave', mix(x0, x1, t), mix(y0, y1, t), h - .9, a, L + .02, w, .9, c); } };
  stairs(-641, 1204.6, -655, 1204.6, Math.max(DECK, Math.min(ROOF - .5, on(-641, 1204.6) + .05)), ROOF, 2.6); stairs(-880, 1146, -867, 1151, DECK + 1.2, ROOF, 3);
  // --- the promenade: a deck with a sea wall, wide steps down to the sand where they are mapped
  yield; const edge = EDGE.slice(0, 21), run = [...FRONT.slice(1), ...[...edge].reverse(), [-874, 1206], [-880, 1180]]; slab('pave', run, DECK - .35, DECK, 0xe0d6c2); strip('conc', edge, edge, 1.8, DECK, BEIGE);
  const STEPS = [[-748, -747, 5], [-757.8, -758.6, 4], [-768, -771, 4], [-844.6, -842.4, 4], [-711, -711.5, 9], [-662, -662.5, 7], [-812, -811.5, 9]].map(([x0, x1, w]) => [x0, along(EDGE, x0) - .15, x1, along(EDGE, x0) + 7.6, w]);
  { const Q = pace(edge, .5), open = ([x, y]) => STEPS.some(q => Math.hypot(x - q[0], y - q[1]) < q[4] / 2 + .1) || x > -649.4; let k = []; const wall = () => { if (k.length > 2) { const i = aside(k, -.45); strip('conc', k, k, DECK, DECK + .92, BEIGE); strip('conc', i, i, DECK, DECK + .92, BEIGE); strip('conc', k, i, DECK + .92, DECK + .92, PALE); for (const e of [0, k.length - 1]) { const q = [k[e], i[e]]; strip('conc', q, q, DECK, DECK + .92, PALE); } } k = []; }; for (const q of Q) if (open(q)) wall(); else k.push([q[0], q[1]]); wall(); }
  { const P = pace(RAMP, 4).map(p => [p[0], p[1]]), H = P.map(([x, y], i) => Math.max(mix(DECK, LOW(1268), i / P.length), on(x, y) + .3)), e = [3, -3].map(s => aside(P, s)); H[0] = DECK;   // the way down to the eastern jetty
    strip('pave', e[0], e[1], H, H, 0xd9ceb8); for (const w of [3, -3]) { const q = aside(P, w).slice(1), o = aside(P, w * 1.12).slice(1), h = H.slice(1); strip('conc', q, q, h.map(v => v + .92), h.map(v => v - 3), BEIGE); strip('conc', o, o, h.map(v => v + .92), h.map(v => v - 3), BEIGE); strip('conc', q, o, h.map(v => v + .92), h.map(v => v + .92), PALE); } }
  yield; slab('pave', [[-656, 1209], [-638, 1206], [-630, 1214], [-634, 1223], [-640, 1231], [-658, 1224]], DECK - 2, DECK, 0xe0d6c2); { const q = [[-635.2, 1222.6], [-640, 1231], [-649.4, 1227.4]], i = aside(q, .45); strip('conc', q, q, DECK - 4.5, DECK + .92, BEIGE); strip('conc', i, i, DECK, DECK + .92, BEIGE); strip('conc', q, i, DECK + .92, DECK + .92, PALE); }
  for (const [x0, y0, x1, y1, w] of STEPS) { box('pave', x0, y0, DECK, Math.atan2(y1 - y0, x1 - x0), 2.4, w, .03, 0xd6cab2); stairs(x0, y0, x1, y1, DECK, Math.min(5.4, on(x1, y1)), w); }
  for (const [x, y, z] of LAMPS) { pole('steel', x, y, z, .09, 5, 0x3a4040, 6); box('steel', x, y, z + 5, 0, .5, .5, .12, 0x3a4040); box('lampB', x, y, z + 4.92, 0, .42, .42, .06, 0xffffff); }
  // showers, benches, a few palms on the promenade
  yield; for (const [x, y] of [[-729, 1213], [-727.6, 1214], [-832, 1196], [-671, 1224], [-669.6, 1224.5]]) { pole('steel', x, y, DECK, .06, 2.3, 0xc9ced0, 6); box('steel', x, y + .2, DECK + 2.25, 0, .22, .4, .05, 0xc9ced0); box('pave', x, y, DECK, 0, 1.2, 1.2, .05, 0xb7ad98); }
  for (const [x, y, a] of row(11, i => pace(aside(edge, -1.8), 18, 9)[i]).filter(Boolean)) { box('conc', x, y, DECK, a, 2.4, .6, .45, 0xf1e9d6); KEEP.push([x, y, 1.5]); }
  palms(THREE, K, S, [[-822, 1196], [-798, 1197.5], [-771, 1199], [-735, 1206], [-707, 1221], [-684, 1219.5], [-645, 1222]].map(([x, y]) => (KEEP.push([x, y, .7]), [x - X, DECK, Y - y, .62])));
  // --- cafés to the west: tables under canvas. Surf clubs to the east: racks of boards
  const tab = [], seat = [], tent = []; pace(aside(FRONT, 3.2), 3.6, 24).forEach(([x, y, a, s], i) => { if (s > 128 || hash(i, 2) < .2) return; for (const k of [0, 2.9]) { const u = x - Math.sin(a) * k, v = y + Math.cos(a) * k; if (along(EDGE, u) - v < 5) continue; tab.push([u - X, DECK, Y - v, 1, 1, 0]); KEEP.push([u, v, 1.3]); for (let j = 0; j < 4; j++) { const t = j * PI / 2 + hash(i, j) * .5 + .4; seat.push([u + Math.cos(t) * .75 - X, DECK, Y - v - Math.sin(t) * .75, 1, 1, t, [[.75, .58, .36], [.86, .84, .78], [.2, .34, .4]][(s / 30 | 0) % 3]]); } if (k && i % 2) tent.push([u - X, DECK, Y - v, 1, 1, 0, [[.93, .9, .82], [.93, .9, .82], [.72, .3, .2], [.16, .32, .42]][(s / 26 | 0) % 4]]); } });
  K.put('table', K.lathe([[.28, 0], [.04, .05], [.04, .72], [.42, .73], [.42, .77], [0, .77]], 10)); S.many(K.done('table'), S.mat({ vertexColors: false, color: 0xe7e1d3, side: two }, 'vec3(1.,.8,.5)*.35'), 'tables', tab);
  K.put('chair', K.box(.42, .05, .42), { y: .43 }); K.put('chair', K.box(.05, .45, .42), { x: .2, y: .45 }); for (const [u, v] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) K.put('chair', K.box(.04, .43, .04), { x: u, z: v }); S.many(K.done('chair'), S.mat({ side: two }, 'vec3(1.,.8,.5)*.35'), 'chairs', seat);
  { const q = [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5], [-1.5, -1.5]]; K.put('tent', sheet(THREE, [q.map(() => [0, 3, 0]), q.map(([a, b]) => [a, 2.45, b])])); K.put('tent', sheet(THREE, [q.map(([a, b]) => [a, 2.45, b]), q.map(([a, b]) => [a, 2.25, b])])); K.put('tent', K.lathe([[.04, 0], [.04, 3], [0, 3]], 5), { c: 0x8a7a60 }); S.many(K.done('tent'), S.mat({ side: two }, 'vec3(1.,.8,.5)*.3'), 'tents', tent); }
  const plank = [], lying = [], fin = (x, y, h, a, i, up) => (up ? plank : lying).push([x - X, h, Y - y, 1, 1, a, CLOTH[hash(i, 21) * 8 | 0]]); pace(aside(FRONT, 2.6), .62, 152).forEach(([x, y, a, s], i) => { if (s > 212 || i % 13 > 8) return; fin(x, y, DECK + .1, a + PI / 2, i, true); if (i % 2) KEEP.push([x, y, .9]); if (i % 13 === 4) { box('wood', x, y, DECK + .5, a, 5.4, .08, .08, 0x8a6746); box('wood', x, y, DECK + 1.5, a, 5.4, .08, .08, 0x8a6746); for (const k of [-2.6, 2.6]) box('wood', x + Math.cos(a) * k, y + Math.sin(a) * k, DECK, a, .1, .5, 1.7, 0x8a6746); } });
  yield; for (let i = 0; i < 17; i++) { const x = -716 + (i % 9) * 5.2 + hash(i) * 2, y = along(EDGE, x) + 7 + (i / 9 | 0) * 6 + hash(i, 4) * 3; fin(x, y, on(x, y) + .12, 1.2 + hash(i, 6) * .8, i + 60, false); }
  const surf = new THREE.SphereGeometry(1, 10, 6), up = surf.clone().scale(.27, 1.15, .045).translate(0, 1.15, 0), down = surf.clone().scale(.27, .05, 1.15), bm = () => S.mat({ vertexColors: false, roughness: .35 }, 'vec3(1.,.85,.6)*.25'); S.many(up, bm(), 'boards', plank); S.many(down, bm(), 'boards-down', lying);
  // --- for the people of people.js: the promenade is theirs; the building, its furniture, the steps, the ramp and the jetty are not
  DECKS.push({ poly: TOP, z: DECK }); for (const q of STEPS) KEEP.push([q[0], q[1] + 2, q[4] / 2 + 2.2]); for (const [x, y] of pace(RAMP, 5, 9)) KEEP.push([x, y, 4.5]); for (let y = 1203; y < 1345; y += 5) KEEP.push([-871.5, y, 5]);
  for (let x = -866; x < -650; x += 5) for (let y = 1146; y < 1210; y += 5) if (within(body, x, y) && within(body, x, y + 3.5)) KEEP.push([x, y, 3.8]); for (const [x, y] of LAMPS) KEEP.push([x, y, .6]); for (const [x, y] of pace(aside(edge, 1.9), 3)) KEEP.push([x, y, 2.4]);   // nobody walks through the sea wall
  // --- sand, parasols, seats of the lifeguards
  yield; const shade = parasols(B, spots.beach); guard(B, -800, 1283, PI / 2); guard(B, -655, 1287, PI / 2);
  yield; const nx = 44, ins = 15, sea = 46, rowsOf = []; for (let i = 0; i <= nx; i++) { const r = [], t = i / nx; for (let j = 0; j <= ins + sea; j++) { const L = -867, span = y => y < 1270 ? mix(-586, -559, Math.max(0, y - 1236) / 34) : y < 1315 ? mix(-560, -536, (y - 1270) / 45) : mix(-536, -526, Math.min(1, (y - 1315) / 60)), x0 = mix(L, -588, t), w = shore(x0), f = x0 > -649 ? along([[-649, 1224], [-613, 1226.5], [-586, 1235]], x0) : along(EDGE, x0) - 3, y = j < ins ? mix(f, w - 14, j / ins) : w - 14 + (j - ins) * 2.7, x = mix(y > 1300 ? -860 : L, Math.max(-600, span(y)), t), s = y - shore(x), h = s < 0 ? on(x, y) + .06 : Math.max(.24, on(x, y) + .06); r.push([x - X, h, Y - y, s, x, j === 0 ? .6 : 1]); } rowsOf.push(r); }
  const sheets = [shoreSheet(rowsOf, 0xdfcfb5)];
  yield; jetty(B, WEST, y => pier(y), 2.7, stones); jetty(B, EAST, LOW, 2.2, stones);
  { const P = WEST.filter((_, i) => i < 13).map(p => [p[0], p[1]]); for (const s of [-2.5, 2.5]) { const q = aside(P, s); strip('pave', q, q, P.map(p => pier(p[1]) + .55), P.map(p => pier(p[1]) - .1), 0xe3dac6); } for (const y of [1298, 1332, 1378, 1509, 1526, 1560, 1576, 1638]) box('wood', -868.5 - Math.max(0, y - 1580) * .25, y, pier(y) + .05, PI / 2, 1.8, .5, .45, 0x8a6746); }
  yield; { const P = pace(WEST.slice(3, 13).map(p => [p[0] - p[2] + 1, p[1]]), 6).filter(p => p[1] > 1300), n = P.length - 1, side = P.map((p, i) => aside(P, 1)[i]); sheets.push(shoreSheet(P.map(([x, y], i) => row(16, j => { const d = j * 3.4; return [x + (side[i][0] - x) * d - X, Math.max(.26, on(x - d, y) + .06), Y - y - (side[i][1] - y) * d, 2 + d * 1.9, y * .6, Math.min(1, i / 5, (n - i) / 4)]; })), 0xdfcfb5)); }
  for (const q of sheets) S.g.add(q);
  const blink = [beacon(B, -929, 1738, 3.7, true), beacon(B, -598, 1560, 3, true)];
  finish(B, lite ? stones.filter((_, i) => i % 2) : stones);
  const update = ticking(S, sheets, ({ night = 0, time = 0 }) => { shade(night); for (const b of blink) b(time); }); update({}); return { group: S.g, update };
}

// ---------------------------------------------------------------- Salé
const COAST = [[-387, 1478], [-378, 1490], [-347, 1511], [-325, 1537], [-308, 1571], [-293, 1605], [-283, 1647], [-280, 1706], [-282, 1751], [-286, 1800], [-291, 1846]];
const INNER = [[-95, 1060], [-104, 1086], [-119, 1120], [-147, 1152], [-187, 1185], [-235, 1209], [-294, 1219], [-306, 1265], [-322, 1318], [-345, 1380], [-365, 1432], [-378, 1462], ...COAST.slice(1)];
const WALK = [[-72, 1095], [-77, 1120], [-81, 1148], [-82, 1177], [-79, 1207], [-71, 1250], [-58, 1310], [-45, 1368], [-35, 1412], [-28, 1441], [-24, 1471], [-20, 1516], [-16, 1546], [-11, 1606], [-10, 1626], [-15, 1650], [-28, 1690], [-38, 1740], [-62, 1790], [-96, 1822], [-140, 1856], [-200, 1878], [-262, 1893]];
function* buildSale(_, { site = null, lite = false } = {}) {
  yield; const B = kitOf('plagesale', site), { K, S, X, Y, on, box, strip, pole } = B, stones = [], n = 72, even = (P, k) => { const q = pace(P, .5), m = q.length - 1; return row(k + 1, i => q[Math.round(i / k * m)]); };
  const off = (x, y) => { let b = 1e9; for (let i = 1; i < COAST.length; i++) { const [ax, ay] = COAST[i - 1], [cx, cy] = COAST[i], u = cx - ax, v = cy - ay, t = Math.min(1, Math.max(0, ((x - ax) * u + (y - ay) * v) / (u * u + v * v))); b = Math.min(b, Math.hypot(ax + u * t - x, ay + v * t - y)); } return b; };
  // dry sand from the river jetty to the promenade
  const a = even(INNER, n), b = even(aside(WALK, -4.5), n), land = a.map(([x, y], i) => row(17, j => { const t = j / 16, u = mix(x, b[i][0], t), v = mix(y, b[i][1], t); return [u - X, Math.max(.2, on(u, v)) + .06, Y - v, -Math.max(14, off(u, v)), v, t > .95 || t < .03 ? .0 : 1]; }));
  const dry = shoreSheet(land, 0xe6dac4); S.g.add(dry);
  // the surf on the ocean side; positive is seawards, to the left of the line
  const c = even(COAST, 46), seaward = aside(c.map(p => [p[0], p[1]]), 1), surf = c.map(([x, y], i) => row(44, j => { const s = -26 + j * 3, u = x + (seaward[i][0] - x) * s, v = y + (seaward[i][1] - y) * s; return [u - X, s < 0 ? Math.max(.2, on(u, v)) + .07 : Math.max(.24, on(u, v) + .07), Y - v, s, c[i][3], Math.min(1, j / 4) * Math.min(1, i / 2, (c.length - 1 - i) / 2)]; }));
  yield; const wet = shoreSheet(surf, 0xe6dac4); wet.renderOrder = -.47; S.g.add(wet);
  const shade = parasols(B, spots.plagesale); for (const [x, y, q] of [[-272, 1590, PI], [-256, 1690, PI], [-262, 1790, PI]]) guard(B, x, y, q);
  // three football pitches on the sand with low goals, as young people lay them out
  yield; for (const [x, y, q] of [[-120, 1470, 1.35], [-112, 1590, 1.48], [-120, 1330, 1.35]]) { const C = Math.cos(q), N = Math.sin(q), at = (u, v) => [x + u * C - v * N, y + u * N + v * C];
    for (const e of [-1, 1]) { const g = [-2.6, 2.6].map(v => at(e * 27, v)), d = [-2.6, 2.6].map(v => at(e * 28.2, v)), h = on(...at(e * 27, 0)); g.forEach(p => pole('steel', ...p, h, .06, 2.1, 0xf2f2ee, 6)); K.put('steel', beam(THREE, [g[0][0] - X, h + 2.08, Y - g[0][1]], [g[1][0] - X, h + 2.08, Y - g[1][1]], .06, 5), { c: 0xf2f2ee }); strip('rail', g, d, h + 2.08, h, 0xe8ecec); }
    for (const [A, Z] of [[[-27, -16], [27, -16]], [[27, -16], [27, 16]], [[27, 16], [-27, 16]], [[-27, 16], [-27, -16]], [[0, -16], [0, 16]]]) { const k = row(9, i => at(mix(A[0], Z[0], i / 8), mix(A[1], Z[1], i / 8))), side = aside(k, .2); strip('soil', k, side, k.map(p => on(...p) + .12), side.map(p => on(...p) + .12), 0x7a6540); } }
  // rowing boats drawn up on the sand by the river
  for (const [i, [x, y, q]] of [[-150, 1172, .9], [-157, 1180, .95], [-166, 1187, 1], [-206, 1218, 1.2], [-214, 1222, 1.25], [-139, 1160, .8]].entries()) { const g = new THREE.SphereGeometry(1, 14, 6, 0, PI * 2, PI / 2, PI / 2).scale(2.7, .8, .85), c = [0x2f6fa8, 0x3b8a6e, 0xb8402f, 0xe8e4d8, 0x2f6fa8, 0xd9a13b][i], h = on(x, y); K.put('wood', g, { x: x - X, y: h + .78, z: Y - y, ry: q, c }); const d = new THREE.CircleGeometry(1, 14).rotateX(-PI / 2).scale(2.5, 1, .75); K.put('wood', d, { x: x - X, y: h + .52, z: Y - y, ry: q, c: 0x8b6a45 }); for (const s of [-1, .4]) box('wood', x + Math.cos(q) * s, y + Math.sin(q) * s, h + .62, q, .26, 1.15, .06, 0x9a7650); }
  // along the promenade: a low wall to sit on, with openings, and bins
  const wall = pace(aside(WALK.slice(3, 17), -3.6), 3); wall.forEach(([x, y, q], i) => { const p = wall[i + 1]; if (!p || i % 9 === 8) return; box('conc', (x + p[0]) / 2, (y + p[1]) / 2, on(x, y) - .2, q, 3.02, .45, .68, PALE); });
  yield; jetty(B, [[-296, 1157, 5], [-301, 1219, 7], [-315, 1285, 8], [-338, 1355, 8], [-365, 1430, 9], [-396, 1495, 9], [-443, 1560, 8], [-506, 1636, 4]], () => 2.8, 0, stones);
  jetty(B, [[-274, 1893, 5], [-290, 1867, 7], [-316, 1855, 8], [-380, 1857, 8], [-440, 1863, 8], [-527, 1872, 6]], () => 2.9, 0, stones);
  const blink = [beacon(B, -298, 1164, 2.7, false), beacon(B, -411, 1519, 2.7, false), beacon(B, -521, 1872, 2.8, true)];
  finish(B, lite ? stones.filter((_, i) => i % 2) : stones);
  const update = ticking(S, [dry, wet], ({ night = 0, time = 0 }) => { shade(night); for (const q of blink) q(time); }); update({}); return { group: S.g, update };
}
