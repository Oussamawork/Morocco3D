// Streets close up: road, pavement, kerbs, crossings, parked cars, shop fronts of the medina. Fetched only when someone comes near the ground.
// The squares in web/streets come from build/streets.py (OpenStreetMap, ODbL). Parked cars, shop fronts, paving patterns and lane lines are drawn in, not mapped.
import * as THREE from 'three';
import { U, LIGHT, flatShadow } from './city.js';
import { state, show } from './scene.js';
import { ORIGIN, SHRINK, clamp, toLocal } from './geo.js';
import { AT, TURN } from './parliament-far.js';
import { inMosque, saleSteps } from './sale-far.js';
import { gareSite, inGare } from './gare-far.js';
import { kamraSite, inKamra, within } from './kamra-far.js';
import { avenueSite, inAvenue } from './salesights-far.js';
import { plant } from './trees.js';
import { zooSite } from './zoo-far.js';
import { nouzhatSite } from './nouzhat-far.js';
import { telecomSite } from './telecom-far.js';
import { librarySite, inLibrary } from './library-far.js';
import { essaisSites, inEssais } from './essais-far.js';
import { SITE as beachSite } from './plages-far.js';
import { marinaSite, moleSite, clubSite, inMarina, marinaCars } from './marina-far.js';
import { kasbahSites, stand, walled } from './kasbah.js';
import { PAVED } from './assounna-far.js';
import { archeoSite } from './archeo-far.js';
import { mmviSites } from './mmvi-far.js';
import { kasrSite } from './kasralbahr-far.js';
import { squareSite } from './coast-far.js';
import { onMechouar, palaisSite, DRAWN } from './palais-far.js';
import { onWay, waySite, wayHole } from './mechouar-far.js';
import { parkSite, inPark } from './park-far.js';
import { grab, need, net, heights, hasTile } from './packs.js';
import { Shape } from './vehicles.js';
import { send } from './prepare.js';
const SITES = [zooSite(), nouzhatSite(), telecomSite(), palaisSite(), waySite()];

const R = 6378137 * Math.PI, OX = ORIGIN[0] / 180 * R, OY = Math.log(Math.tan(Math.PI / 4 + ORIGIN[1] * Math.PI / 360)) * 6378137, IA = THREE.InstancedBufferAttribute, F32 = THREE.Float32BufferAttribute;
// the made-up medina houses in the squares were also laid over the new quarters of Salé, up to the aqueduct: only those inside the old walls stay. Not needed any more once build/streets.py has run again
const newSale = (x, y) => x > 200 && y > 1300 && [[1222, 1726, 846, 2199], [846, 2199, 218, 2666]].some(([a, b, c, d]) => ((c - a) * (y - b) - (d - b) * (x - a)) / Math.hypot(c - a, d - b) < -25);
const LEVEL = [.05, .05, .19, .19, .19, .05, .1, .08, .08, .08, .08];   // road, tram bed, pavement, lawn, park path, medina lane, basin, empty plot, open country (earth to grass), its rim, shore (sand to rock): metres above the ground
const bell = new MessageChannel(), calls = []; bell.port1.onmessage = () => calls.shift()?.();
export const wait = () => new Promise(r => { calls.push(r); bell.port2.postMessage(0); }),   // a short break; timers would take a second each in a window that is not in front
  hash = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };

// --- the ground exactly as the map draws it
const relief = new Map();
export const relief12 = (x, y) => [(x / SHRINK + OX + R) / (2 * R) * 4096, (R - (y / SHRINK + OY)) / (2 * R) * 4096];
async function loadRelief(level, x, y) {
  const id = `12/${x}/${y}`; if (relief.has(id)) return relief.get(id);
  const p = (async () => { if (!hasTile('dem', id)) return null; const d = level(`pack://dem/${id}`, await heights(id)), o = new Float32Array(65536); for (let i = 0; i < 65536; i++) o[i] = d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768; return o; })();
  relief.set(id, p); p.then(o => relief.set(id, o), () => relief.delete(id)); return p;
}
let lastKey = -1, last = null;   // one tile answers thousands of questions in a row
const px = (i, j) => { const k = (i >> 8) * 4096 + (j >> 8); if (k !== lastKey) { const t = relief.get(`12/${i >> 8}/${j >> 8}`); if (!t?.length) return 0; lastKey = k; last = t; } return last[(j & 255) * 256 + (i & 255)]; };
export function earth(x, y) { const [a, b] = relief12(x, y), u = a * 256, v = b * 256, i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j; return (px(i, j) * (1 - p) + px(i + 1, j) * p) * (1 - q) + (px(i, j + 1) * (1 - p) + px(i + 1, j + 1) * p) * q; }

// for other models that lie on the real ground: fetch the heights between two corners (metres), then read earth()
export async function readEarth(level, x0, y0, x1, y1) { const a = relief12(x0, y1), b = relief12(x1, y0), L = []; for (let i = Math.floor(a[0] - .01); i <= b[0] + .01; i++) for (let j = Math.floor(a[1] - .01); j <= b[1] + .01; j++) L.push(loadRelief(level, i, j)); return (await Promise.all(L)).every(Boolean); }

// --- materials. Everything on the ground is pulled a little towards the eye, so that it wins against the photo below it
const GARDEN = toLocal(...AT), PULL = 'vec4 pull(vec3 w,float k){ float d=length(w-eye); return projectionMatrix*vec4(w+normalize(eye-w)*min(3.,(.02*d+.03)*k),1.); }', // the Parliament brings its own garden (parliament.js): no paving, kerbs or paint inside it
  // the same for outlines of other sites that bring their own ground
  hole = (P, r = 460) => { const f = v => v.toFixed(2), [x, y] = P[0]; return `distance(p,vec2(${f(x)},${f(y)}))<${r}.&&(${P.map(([ax, ay], i) => { const [bx, by] = P[(i + 1) % P.length]; return `((p.y<${f(ay)})!=(p.y<${f(by)})&&p.x<${f(ax)}+(p.y-(${f(ay)}))*(${((bx - ax) / (by - ay || 1e-3)).toFixed(5)}))`; }).join('^^')})`; },
  FADE = `uniform vec2 fade,drawn; bool garden(vec2 p){ if(${hole(gareSite())}||${hole(kamraSite())}||${hole(beachSite)}||${hole(zooSite(), 760)}||${[avenueSite(), nouzhatSite(), telecomSite(), marinaSite(), moleSite(), clubSite(), ...archeoSite(), ...mmviSites(), librarySite(), ...essaisSites(), ...kasbahSites(), saleSteps(), kasrSite(), squareSite()].map(p => hole(p)).join('||')}||drawn.x>.5&&${hole(palaisSite())}||drawn.y>.5&&${hole(wayHole(), 1100)}||${hole(parkSite(), 1700)}) return true; ${PAVED()}p-=vec2(${GARDEN[0].toFixed(2)},${GARDEN[1].toFixed(2)}); vec2 c=vec2(${Math.cos(TURN).toFixed(5)},${Math.sin(TURN).toFixed(5)}); float z=p.x*c.y-p.y*c.x; return abs(dot(p,c))<51.&&z>0.&&z<37.; } float gone(vec3 w){ return garden(w.xy)?0.:1.-smoothstep(fade.x,fade.y,length(w-eye)); }`;
export const NOISE = `float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h3(vec3(i,1.)),h3(vec3(i+vec2(1.,0.),1.)),f.x),mix(h3(vec3(i+vec2(0.,1.),1.)),h3(vec3(i+1.,1.)),f.x),f.y); }
  float ln(float x,float r,float f){ return clamp((r-abs(x))/f+.5,0.,1.)*min(1.,2.*r/f+.15); }
  // slabs in rows: gives the joint (x) and a number per slab (y)
  vec2 slabs(vec2 p,vec2 s,float gap){ float row=floor(p.y/s.y); p.x+=mod(row,2.)*s.x*.5; vec2 c=floor(p/s),q=(p-(c+.5)*s),f=max(fwidth(p),vec2(.001)); vec2 e=s*.5-abs(q); float j=max(ln(e.x,gap,f.x*1.2),ln(e.y,gap,f.y*1.2)); return vec2(j,h3(vec3(c,7.))); }`;
const FLAT = { depthWrite: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const uni = { fade: { value: new THREE.Vector2(500, 700) }, drawn: { value: DRAWN } };
const mat = (vertexShader, fragmentShader, o = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, ...uni }, vertexShader, fragmentShader, ...o });
// the marina basin (as in scene.js, without the quay in the south): the pontoons there come from boats.js, so the paths mapped on them get no paving
const BASIN = 'bool basin(vec2 m){ return min(min(dot(m-vec2(763.7,1029.5),vec2(.893,-.450)),dot(m-vec2(826.4,999.9),vec2(-.997,.072))),min(dot(m-vec2(763.7,1029.5),vec2(-.427,-.904)),m.y+.47*m.x-1060.))>1.; } ';
const GROUND = () => mat(`attribute vec2 kind; uniform vec3 eye; varying vec3 w; varying vec2 k; ${PULL} void main(){ w=position; k=kind; gl_Position=pull(w,1.); }`,
  LIGHT + NOISE + FADE + BASIN + `varying vec3 w; varying vec2 k; void main(){ float a=gone(w); if(a<.01||basin(w.xy)) discard; float kd=floor(k.x+.5),t=k.y*.0174533,d=length(w-eye); vec2 p=w.xy,q=mat2(cos(t),-sin(t),sin(t),cos(t))*p; vec2 fw=fwidth(p); float f=max(fw.x,fw.y),fine=1.-smoothstep(.006,.03,f),mid=1.-smoothstep(.05,.35,f);
    float big=vn(p*.07)*.6+vn(p*.31)*.4,grit=mix(.5,h3(vec3(floor(p*70.),2.)),fine),spot=mix(.5,vn(p*4.3),mid); vec3 c,n=vec3(0.,0.,1.);
    if(kd<.5){ c=vec3(.305,.305,.31)*(.84+.24*big+.10*(spot-.5)+.30*(grit-.5)); float tar=smoothstep(.035,.0,abs(vn(p*.55+9.)-.5))*smoothstep(.55,.75,vn(p*.09+30.)); c*=1.-.28*tar*mid; }
    else if(kd<1.5){ vec2 s=slabs(q,vec2(2.4,1.2),.012); c=vec3(.60,.585,.555)*(.88+.14*big+.07*(s.y-.5)+.14*(grit-.5)); c*=1.-.35*s.x*mid; }
    else if(kd<2.5){ vec2 s=slabs(q,vec2(.6,.4),.006),b=slabs(q,vec2(4.8,4.8),.10); float sm=1.-smoothstep(.05,.16,f); c=mix(vec3(.735,.69,.615),vec3(.665,.63,.575),mix(.38,step(.62,s.y),sm)); c*=.88+.16*big+.13*(s.y-.5)*sm+mid*.07*(spot-.5)+.13*(grit-.5); c=mix(c,vec3(.55,.50,.45),b.x*.55*mid); c*=1.-mix(.07,.42*s.x,sm)*mid; }
    else if(kd<3.5){ float g=vn(p*vec2(9.,9.))*.5+h3(vec3(floor(p*vec2(38.,38.)),4.))*.5; g=mix(.5,g,mid*(.45+.55*fine)); c=mix(vec3(.235,.345,.125),vec3(.40,.47,.20),smoothstep(.25,.85,big*.75+g*.35)); c*=.72+.56*g; }
    else if(kd<4.5){ c=vec3(.76,.655,.505)*(.86+.18*big+.10*(spot-.5)+.36*(grit-.5)); }
    else if(kd<5.5){ vec2 s=slabs(q,vec2(.22,.11),.004); c=mix(vec3(.60,.565,.51),vec3(.50,.475,.44),s.y); c=mix(vec3(.55,.52,.475),c,mid)*(.86+.2*big+.16*(grit-.5)); c*=1.-.5*s.x*(1.-smoothstep(.01,.06,f)); }
    else if(kd>7.5){ float e=(vn(p*.45)*.45+vn(p*1.6)*.33+vn(p*5.3)*.22-.5),v=clamp(k.y*.01,0.,1.),peb=mix(.5,vn(p*13.),1.-smoothstep(.02,.09,f)),dry=smoothstep(.3,.75,vn(p*.06+7.)*.6+vn(p*.31+2.)*.4);
      if(kd>9.5){ float m=smoothstep(.34,.74,v+e*.9),lay=vn(q*vec2(.5,2.6)+3.); c=vec3(.91,.80,.615)*(.92+.14*big); c=mix(c,mix(vec3(.60,.53,.435),vec3(.37,.335,.29),smoothstep(.3,.7,lay*.6+vn(p*1.3)*.4)),m); c*=.9+.2*(spot-.5)*(1.+m)+.16*(peb-.5)+.16*(grit-.5); }
      else { if(kd>8.5){ a*=smoothstep(.2,.8,v+e*.9); if(a<.01) discard; v=.62; } float m=smoothstep(.34,.66,v+e*1.05),g=mix(.5,vn(p*vec2(7.,7.))*.5+h3(vec3(floor(p*30.),4.))*.5,mid*(.4+.6*fine)),clump=mix(.5,vn(p*1.15+20.),1.-smoothstep(.15,.9,f));
        vec3 soil=mix(vec3(.755,.635,.475),vec3(.64,.52,.375),smoothstep(.25,.8,big)),grass=mix(vec3(.31,.385,.155),vec3(.56,.525,.285),clamp(dry*.75+(1.-v)*.5,0.,1.)); grass*=(.74+.52*g)*(.80+.40*clump); soil*=.90+.18*(spot-.5)+.16*(peb-.5)+.2*(grit-.5); c=mix(soil,grass,m); } }
    else if(kd>6.5){ a*=smoothstep(.15,.75,1.25-k.y/90.*1.3+(vn(p*.45)*.6+vn(p*1.6)*.4-.5)*.9); if(a<.01) discard; float dry=smoothstep(.42,.72,vn(p*.045+3.)*.55+vn(p*.19)*.45),tuft=smoothstep(.56,.74,vn(p*.8+11.)*.6+vn(p*3.1)*.4)*dry,peb=mix(.5,vn(p*13.),1.-smoothstep(.02,.09,f)); c=mix(vec3(.80,.685,.525),vec3(.68,.555,.405),smoothstep(.25,.8,big)); c=mix(c,vec3(.70,.645,.43),dry*.5); c=mix(c,mix(vec3(.37,.40,.19),vec3(.62,.56,.33),vn(p*1.7+5.)),tuft*.85*mid+tuft*.35*(1.-mid)); c*=.90+.18*(spot-.5)+.16*(peb-.5)+.22*(grit-.5); }
    else { vec2 v=vec2(vn(p*2.1),vn(p*2.1+7.))-.5; n=normalize(vec3(v*.25,1.)); vec3 r=reflect(normalize(w-eye),n); c=mix(vec3(.10,.30,.36),skyc*1.1,.25+.6*pow(1.-max(r.z,0.),3.)); }
    vec3 o=shadeit(c,n,1.)+c*street(w,n)*(kd<.5||kd>4.5?.30:.10); gl_FragColor=vec4(air(o,w),a); }`, FLAT);   // night.js brightens the ground too, but dark asphalt needs more
// ground that nobody mapped keeps its photo, sharpened with grain, joints and patches (the picture below times 0 to 2)
const GRAIN = () => mat(`uniform vec3 eye; varying vec3 w; ${PULL} void main(){ w=position; gl_Position=pull(w,.45); }`,
  LIGHT + NOISE + FADE + `varying vec3 w; void main(){ float d=length(w-eye),a=garden(w.xy)?0.:(1.-smoothstep(70.,190.,d))*smoothstep(.5,1.1,w.z); if(a<.01) discard; vec2 p=w.xy,fw=fwidth(p); float f=max(fw.x,fw.y),fine=1.-smoothstep(.006,.03,f),mid=1.-smoothstep(.05,.35,f);
    float grit=mix(.5,h3(vec3(floor(p*64.),2.)),fine),peb=mix(.5,vn(p*17.),1.-smoothstep(.02,.09,f)),spot=mix(.5,vn(p*3.1),mid),big=vn(p*.23)*.5+vn(p*.9+4.)*.5; vec2 s=slabs(p,vec2(1.6,1.6),.008); float m=.46+.10*(big-.5)+.13*(spot-.5)+.12*(peb-.5)+.17*(grit-.5)-.07*s.x*mid*smoothstep(.4,.6,vn(p*.05+3.)); gl_FragColor=vec4(vec3(mix(.5,m,a)),1.); }`, { ...FLAT, depthWrite: false, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor });
const KERB = () => mat(`attribute vec3 way; uniform vec3 eye; varying vec3 w,s; ${PULL} void main(){ w=position; s=way; gl_Position=pull(w,1.); }`,
  LIGHT + NOISE + FADE + BASIN + `varying vec3 w,s; void main(){ float a=gone(w)*(1.-smoothstep(160.,260.,length(w-eye))); if(a<.01||basin(w.xy)) discard; float top=step(.5,s.y),f=fwidth(s.x); vec3 n=top>.5?vec3(0.,0.,1.):normalize(vec3(normalize(cross(dFdx(w),dFdy(w))).xy+1e-4,.12)); if(top<.5&&dot(n.xy,eye.xy-w.xy)<0.) n.xy=-n.xy;
    vec3 c=vec3(.71,.695,.655)*(.88+.14*h3(vec3(floor(s.x),s.z,3.))+.12*(vn(w.xy*23.)-.5)); c*=1.-.45*ln(fract(s.x+.5)-.5,.008,max(f,.001)); if(top<.5) c*=.62; vec3 o=shadeit(c,n,top>.5?1.:.8)+c*street(w,n)*.10; gl_FragColor=vec4(air(o,w),a); }`, FLAT);
const PAINT = () => mat(`attribute vec4 a4; attribute vec4 h4; attribute vec3 t3; uniform vec3 eye; varying vec3 w; varying vec4 q; ${PULL} void main(){ vec2 a=a4.xy,b=a4.zw,d=b-a; float l=length(d); d/=max(l,.01); vec2 n=vec2(-d.y,d.x); vec2 p=mix(a,b,position.x)+n*t3.y*position.y; float z=mix(mix(h4.x,h4.y,position.x),mix(h4.z,h4.w,position.x),position.y+.5); w=vec3(p,z); q=vec4(t3.z+position.x*l,position.y*t3.y,t3.x,t3.y); gl_Position=pull(w,1.25); }`,
  LIGHT + NOISE + FADE + `varying vec3 w; varying vec4 q; void main(){ float fu=max(fwidth(q.x),.002),fv=max(fwidth(q.y),.002),a=gone(w)*clamp((q.w*.5-abs(q.y))/fv+.5,0.,1.)*min(1.,q.w/fv);
    if(q.z>.5&&q.z<1.5) a*=mix(clamp((1.5-abs(mod(q.x,7.5)-3.75))/fu+.5,0.,1.),.4,smoothstep(2.,5.,fu)); if(q.z>1.5) a*=mix(clamp((.25-abs(mod(q.x,1.)-.5))/fu+.5,0.,1.),.5,smoothstep(.4,1.,fu));
    a*=.93-.5*smoothstep(.52,.85,vn(w.xy*1.7)*.6+vn(w.xy*11.)*.4); if(a<.01) discard; vec3 o=shadeit(vec3(.88,.88,.85),vec3(0.,0.,1.),1.)+vec3(.12)*street(w,vec3(0.,0.,1.)); gl_FragColor=vec4(air(o,w),a); }`, { ...FLAT, depthWrite: false });

// --- parked cars, x forward, wheels on z = 0
const BODY = [1, 1, 1], GLASS = [.09, .11, .13], TYRE = [.07, .07, .075], RIM = [.55, .56, .57], TRIM = [.12, .12, .125];
export function carShape(kind) {
  const s = new Shape(), van = kind === 1, L = van ? 2.15 : 2.1, side = [[1, 0], [1.02, .35], [1, .72], [.93, .94], [.80, 1], [0, 1.02]], ring = [...side, ...side.slice(0, -1).reverse().map(([a, b]) => [-a, b])], w = .87;
  const hood = van ? .98 : .92, tail = van ? 1.02 : .98; s.skin([[-L, w * .86, .34, tail - .16], [-L + .12, w * .97, .26, tail], [-1.2, w, .22, tail + .02], [.55, w, .22, hood + .05], [1.45, w * .98, .22, hood - .02], [L - .16, w * .93, .25, hood - .16], [L, w * .80, .32, hood - .30]], ring);
  for (let i = 0; i < s.t.length; i += 4) { s.t[i] = s.t[i + 1] = s.t[i + 2] = 1; s.t[i + 3] = 2; }       // takes the paint of each car
  const top = van ? 1.72 : 1.45, xb = van ? -2.02 : -1.72, xr = van ? -1.86 : -1.25, rf = van ? .35 : .15, xf = van ? 1.05 : .95, b = hood + .0, wb = .81, wt = van ? .70 : .60, P = [[xb, b, wb], [xf, b, wb], [rf, top, wt], [xr, top, wt]];
  const quad = (A, B, C, D, t, own) => { const u = B.map((v, i) => v - A[i]), v = D.map((q, i) => q - A[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, m = n.map(q => q / l), i0 = s.t.length; s.tri(A, B, C, m, m, m, t); s.tri(A, C, D, m, m, m, t); if (own) for (let i = i0 + 3; i < s.t.length; i += 4) s.t[i] = own; };
  const at = ([x, z, y], k) => [x, y * k, z], [a, c, d, e] = P, mixp = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
  for (const k of [-1, 1]) { const f = (...q) => k < 0 ? quad(...q) : quad(q[0], q[3], q[2], q[1], q[4], q[5]); f(at(a, k), at(c, k), at(d, k), at(e, k), BODY, 2); const o = q => [q[0], q[1] + k * .012, q[2]], lo = t => mixp(a, c, t), hi = t => mixp(e, d, t), g = (t0, t1) => { const p = [mixp(lo(t0), hi(t0), .12), mixp(lo(t1), hi(t1), .12), mixp(lo(t1), hi(t1), .86), mixp(lo(t0), hi(t0), .86)]; f(...p.map(v => o(at(v, k))), GLASS, 3); }; g(.09, .47); g(.51, .90); }
  const cross = (p, q, inset) => { const m = (y, u) => { const r = mixp(p, q, u); return [r[0], y * r[2] * inset, r[1]]; }; return [m(-1, .1), m(1, .1), m(1, .9), m(-1, .9)]; }, full = (p, q) => [[p[0], -p[2], p[1]], [p[0], p[2], p[1]], [q[0], q[2], q[1]], [q[0], -q[2], q[1]]];
  quad(...full(c, d), BODY, 2); quad(...cross(c, d, .9).map(v => [v[0] + .02, v[1], v[2] + .012]), GLASS, 3); { const q = full(a, e); quad(q[1], q[0], q[3], q[2], BODY, 2); const r = cross(a, e, .86).map(v => [v[0] - .02, v[1], v[2] + .012]); quad(r[1], r[0], r[3], r[2], GLASS, 3); } quad(...full(d, e), BODY, 2);
  for (const x of [-1.28, 1.3]) for (const y of [-1, 1]) { const arch = new THREE.CylinderGeometry(.37, .37, .05, 20); s.add(arch, x, y * (w - .012), .33, TRIM); const g = new THREE.CylinderGeometry(.31, .31, .2, 22); s.add(g, x, y * (w - .07), .31, TYRE); s.add(new THREE.CylinderGeometry(.205, .205, .012, 18), x, y * (w + .034), .31, RIM); s.add(new THREE.CylinderGeometry(.178, .178, .012, 16), x, y * (w + .037), .31, [.10, .10, .11]);
    for (let k = 0; k < 5; k++) { const q = new THREE.PlaneGeometry(.058, .19); q.translate(0, .088, 0); q.rotateZ(k * Math.PI * .4 + x); q.rotateX(y > 0 ? -Math.PI / 2 : Math.PI / 2); s.add(q, x, y * (w + .047), .31, RIM); } }
  s.box(.06, 1.5, .2, L - .02, 0, .42, TRIM); s.box(.06, 1.5, .18, -L + .02, 0, .44, TRIM); for (const y of [-.62, .62]) { s.box(.1, .3, .13, L - .1, y, .64, [.93, .94, .92]); s.box(.08, .24, .2, -L + .03, y, .72, [.62, .05, .05]); s.box(.12, .16, .12, .72, Math.sign(y) * .96, hood + .08, TRIM); } s.box(.03, .5, .11, L + .02, 0, .42, [.9, .9, .88]); s.box(.03, .5, .11, -L - .01, 0, .52, [.9, .9, .88]);
  if (kind === 2) { s.box(.9, 1.05, .05, -.55, 0, 1.52, TRIM); s.box(.22, .5, .16, -.1, 0, 1.60, [.95, .95, .92]); }        // the roof rack and sign of a petit taxi
  return s.done();
}
// cars are drawn as much nearer to the eye as the street under them, or they would seem sunk into it from afar
const CARV = `uniform vec3 eye; attribute vec4 tint; varying vec3 w,n; varying vec4 k; varying vec3 paint; ${PULL} void main(){ k=tint; paint=instanceColor; vec4 p=instanceMatrix*vec4(position,1.); n=mat3(instanceMatrix)*normal; w=p.xyz; gl_Position=pull(w,1.02); }`;
const CARF = LIGHT + `varying vec3 w,n; varying vec4 k; varying vec3 paint; void main(){ vec3 N=normalize(n),V=normalize(w-eye); if(dot(N,V)>0.) N=-N; vec3 c=k.a>1.5&&k.a<2.5?paint:k.rgb,r=reflect(V,N); float F=pow(1.-max(dot(N,-V),0.),4.); vec3 o=shadeit(c,N,.9)+c*street(w,N); float gl=k.a>1.5?1.:0.; vec3 sky=mix(gnd*.8,skyc*1.25,smoothstep(-.1,.35,r.z)); o=mix(o,sky,gl*(k.a>2.5?.30+.55*F:.07+.35*F)); o+=sunc*gl*pow(max(dot(r,sun),0.),90.)*.9; gl_FragColor=vec4(air(o,w),1.); }`;
// shadow of things that each stand on their own height
export const castShadow = () => { const m = flatShadow(); m.vertexShader = `uniform vec2 slope; uniform vec3 eye; varying float d; void main(){ vec4 p=instanceMatrix*vec4(position,1.); float b=instanceMatrix[3].z,h=max(0.,p.z-b); vec3 w=vec3(p.xy+slope*h,b+.03); d=length(w-eye); if(w.z>eye.z){ gl_Position=vec4(0.,0.,2.,1.); return; } w+=normalize(eye-w)*min(2.4,.03*d+.12); gl_Position=projectionMatrix*vec4(w,1.); }`; return m; };

// --- shop fronts of the medina, and the roofs over its covered lanes
const FRONT = () => mat(`attribute vec4 at; attribute vec4 size; varying vec3 w,n; varying vec4 q; varying vec2 k; void main(){ float c=cos(at.w),s=sin(at.w); vec3 p=vec3(position.xy*size.xy,position.z*size.z); p.z=position.z>.5?size.z:-1.5; mat2 m=mat2(c,s,-s,c); w=vec3(at.xy+m*p.xy,at.z+p.z); n=vec3(m*normal.xy,normal.z); q=vec4(p.x+size.x*.5,p.z,size.x,size.z); k=vec2(size.w,normal.y<-.5?1.:0.); gl_Position=projectionMatrix*vec4(w,1.); }`,
  LIGHT + NOISE + `varying vec3 w,n; varying vec4 q; varying vec2 k; float bx(vec2 p,vec2 a,vec2 b,vec2 f){ vec2 e=smoothstep(a-f,a+f,p)*(1.-smoothstep(b-f,b+f,p)); return e.x*e.y; }
  void main(){ float s=floor(fract(k.x)*2000.+.5)/2000.,shop=floor(k.x); vec3 N=normalize(n),em=vec3(0.),c=mix(vec3(.93,.91,.86),vec3(.90,.83,.71),step(.55,h1(s*71.))); vec2 p=q.xy,f=max(fwidth(p),vec2(.002)); float L=q.z,H=q.w,mid=1.-smoothstep(.02,.12,max(f.x,f.y)); c*=.93+.10*(vn(w.xy*1.3+w.z*1.7)-.5)*2.*mid+.03*(h3(floor(w*40.))-.5)*mid;
    if(abs(N.z)<.5) c*=mix(.80,1.,smoothstep(0.,.9,p.y));
    if(k.y>.5){ float base=step(p.y,1.05)*step(.45,h1(s*17.)); c=mix(c,mix(vec3(.24,.45,.68),vec3(.72,.52,.33),step(.5,h1(s*29.))),base*.8);
      float w0=shop>.5?.32:L*.5-.55,w1=shop>.5?L-.32:L*.5+.55,top=shop>.5?2.45:2.15,o=bx(p,vec2(w0,-.1),vec2(w1,top),f),fr=bx(p,vec2(w0-.12,-.1),vec2(w1+.12,top+.12),f)-o; vec3 wood=mix(vec3(.34,.20,.11),mix(vec3(.16,.33,.27),vec3(.18,.32,.50),step(.5,h1(s*47.))),step(.55,h1(s*13.)));
      c=mix(c,wood*.9,fr); vec3 in_; float open=shop*step(.22,h1(s*91.));
      if(open>.5){ vec2 g=vec2((p.x-w0)/(w1-w0)*floor(3.+h1(s*7.)*3.),p.y/top*3.); vec2 id=floor(g),r=fract(g); float hh=h3(vec3(id,s*300.)); vec3 good=.5+.5*cos(6.283*(hh*.35+vec3(.02,.10,.18)+h1(s*53.)*.25)); good=mix(good,vec3(.62,.16,.10),step(.6,h1(hh*97.))*.7); float band=step(.5,fract(r.y*5.+step(.5,fract(r.x*4.))*.5)); good*=mix(1.,.62+.5*band,mid); float dark=mix(.75,1.35,smoothstep(0.,.35,min(p.x-w0,w1-p.x))*.6+.4*smoothstep(top,top-1.1,p.y)); in_=mix(vec3(.10,.075,.055),good*.66,bx(r,vec2(.07,.05),vec2(.93,.92),f*2.))*dark; em=(mix(vec3(dot(in_,vec3(.4,.45,.15))),in_,.62)*vec3(1.15,.95,.66)+vec3(.10,.07,.035))*night*step(1.-lit*1.7,h1(s*33.))*o*.85; }
      else { float pl=ln(fract(p.x/.16)*.16-.08,.006,f.x)*mid,md=ln(p.x-(w0+w1)*.5,.012,f.x); in_=wood*(.9-.35*pl-.4*md)*(.92+.12*vn(p*vec2(30.,2.))); }
      c=mix(c,in_,o);
      if(shop>.5){ float aw=bx(p,vec2(w0-.15,top+.14),vec2(w1+.15,top+.52),f); vec3 ac=mix(wood*1.1,mix(vec3(.80,.78,.72),vec3(.60,.17,.13),step(.5,fract(p.x*2.2))),step(.6,h1(s*61.))); c=mix(c,ac,aw); }
      if(H>4.3){ float m=floor(max(1.,L/2.2)),u=L/m,x=mod(p.x,u)-u*.5; float wn=bx(vec2(x,p.y),vec2(-.36,3.35),vec2(.36,min(4.35,H-.4)),f),wf=bx(vec2(x,p.y),vec2(-.46,3.25),vec2(.46,min(4.45,H-.3)),f)-wn; c=mix(c,vec3(.98,.97,.94),wf*.6); float gr=max(ln(fract(x/.12+.5)*.12-.06,.008,f.x),ln(fract(p.y/.25)*.25-.125,.008,f.y))*mid; vec3 gl=mix(vec3(.12,.15,.17),vec3(.10,.10,.10),gr); c=mix(c,gl,wn); em+=vec3(1.,.70,.36)*wn*(1.-gr)*night*step(1.-lit,h1(s*19.+floor(p.x/u)*7.))*.8; } 
      c=mix(c,c*.86,step(H-.22,p.y)); }
    vec3 o=shadeit(c,N,mix(.62,1.,smoothstep(0.,3.,q.y)))+c*street(w,N)+em; gl_FragColor=vec4(air(o,w),1.); }`);
const SLAT = () => mat('attribute vec4 tint; varying vec3 w,n,c; void main(){ c=tint.rgb; n=normal; w=position; gl_Position=projectionMatrix*vec4(w,1.); }', LIGHT + 'varying vec3 w,n,c; void main(){ vec3 N=normalize(n); gl_FragColor=vec4(air(shadeit(c,N,.8)+c*street(w,N),w),1.); }');
const BOXG = (() => { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0, .5); return g; })();

// --- street-name signs at the corners: white on blue, Arabic above French, drawn into one picture per square
const SIGN = t => new THREE.ShaderMaterial({ uniforms: { ...U, pic: { value: t } }, side: THREE.DoubleSide, vertexShader: 'attribute vec3 tx; varying vec3 w,n,t; void main(){ w=position; n=normal; t=tx; gl_Position=projectionMatrix*vec4(position,1.); }', fragmentShader: LIGHT + 'uniform sampler2D pic; varying vec3 w,n,t; void main(){ vec3 N=normalize(n); if(dot(N,eye-w)<0.) N=-N; vec3 c=t.z>.5?texture2D(pic,t.xy).rgb:vec3(.33,.35,.37); gl_FragColor=vec4(air(shadeit(c,N,.95)+c*street(w,N)+c*night*.18,w),1.); }' });
function signs(list) {
  const names = [...new Set(list.map(p => p[4]))], cols = 2, W = 256, H = 112, rows = Math.ceil(names.length / cols), c = document.createElement('canvas'); c.width = cols * W; c.height = rows * H; const g = c.getContext('2d'), f = (t, px, y, dir) => { if (!t) return; g.direction = dir; do g.font = `600 ${px}px Lexend, "Noto Sans Arabic", "Segoe UI", Tahoma, sans-serif`; while (g.measureText(t).width > W - 30 && --px > 11); g.fillText(t, 0, y); };
  g.textAlign = 'center'; g.textBaseline = 'middle'; names.forEach(([fr, ar], i) => { g.save(); g.translate((i % cols + .5) * W, Math.floor(i / cols) * H); g.fillStyle = '#f4f4f0'; g.fillRect(-W / 2, 0, W, H); g.fillStyle = '#123f86'; g.fillRect(-W / 2 + 5, 5, W - 10, H - 10); g.fillStyle = '#fff'; f(ar, 34, ar && fr ? 36 : H / 2, 'rtl'); f(fr, 28, ar && fr ? 78 : H / 2, 'ltr'); g.restore(); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; const p = [], n = [], x = [], quad = (a, b, d, e, N, uv) => { for (const [q, i] of [[a, 0], [b, 1], [d, 2], [a, 0], [d, 2], [e, 3]]) { p.push(...q); n.push(...N); x.push(...(uv ? [uv[i][0], uv[i][1], 1] : [0, 0, 0])); } };
  for (const [X, Y, Z, a, name] of list) { const u = Math.cos(a), v = Math.sin(a), i = names.indexOf(name), l = i % cols / cols, b = 1 - (Math.floor(i / cols) + 1) / rows, r = l + 1 / cols, o = b + 1 / rows, q = (k, s, z) => [X + u * k - v * s, Y + v * k + u * s, Z + z];
    for (const s of [-1, 1]) quad(q(s * .46, -s * -.036, 2.2), q(-s * .46, -s * -.036, 2.2), q(-s * .46, -s * -.036, 2.6), q(s * .46, -s * -.036, 2.6), [-v * s, u * s, 0], [[l, b], [r, b], [r, o], [l, o]]);
    for (const [k, m] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const A = .03; quad(q(k * A - m * A, m * A + k * A, 0), q(k * A + m * A, m * A - k * A, 0), q(k * A + m * A, m * A - k * A, 2.66), q(k * A - m * A, m * A + k * A, 2.66), [u * k - v * m, v * k + u * m, 0]); } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new F32(p, 3)); G.setAttribute('normal', new F32(n, 3)); G.setAttribute('tx', new F32(x, 3)); const m = new THREE.Mesh(G, SIGN(t)); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 1; return m;
}

export class Streets {
  id = 'streets'; type = 'custom'; renderingMode = '3d';
  constructor(city, level) { this.city = city; this.level = level; this.cells = new Map(); this.busy = 0; this.scene = new THREE.Scene(); this.camera = new THREE.Camera(); this.shut = false; const q = city.q; this.reach = q.light ? 260 : q.lod < 1 ? 380 : 620; uni.fade.value.set(this.reach * .72, this.reach); }
  onAdd(map) {
    this.map = map; this.mats = { ground: GROUND(), grain: GRAIN(), kerb: KERB(), paint: PAINT(), front: FRONT(), slat: null };
    const c = this.city, max = this.max = c.q.light ? 60 : c.q.lod < 1 ? 160 : 420, mk = (kind, m) => { const im = new THREE.InstancedMesh(this.models[kind], m, max); im.count = 0; im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.onAfterRender = () => { im.drawn = true; }; return im; };
    this.models = [0, 1, 2].map(carShape); const m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: CARV, fragmentShader: CARF, side: THREE.DoubleSide }), sh = castShadow(); this.auto = [0, 1, 2].map(k => { const im = mk(k, m), s = mk(k, sh); im.setColorAt(0, new THREE.Color(1, 1, 1)); im.renderOrder = 1; s.renderOrder = -.5; s.instanceMatrix = im.instanceMatrix; c.scene.add(im, s); return { im, s }; });
    { const s = new Shape(); s.box(4.2, 1.74, .62, 0, 0, .58, BODY); for (let i = 3; i < s.t.length; i += 4) s.t[i] = 2; s.box(2.5, 1.5, .5, -.3, 0, 1.13, GLASS); s.box(1.7, 1.42, .06, -.35, 0, 1.4, BODY); for (let i = s.t.length - 1, k = 0; k < 24; k++, i -= 4) s.t[i] = 2; const im = this.dots = new THREE.InstancedMesh(s.done(), m, c.q.light ? 1 : c.q.lod < 1 ? 300 : 900); im.count = 0; im.frustumCulled = false; im.setColorAt(0, new THREE.Color(1, 1, 1)); im.renderOrder = 1; im.onAfterRender = () => { im.drawn = true; }; c.scene.add(im); }   // parked cars seen from higher up: two boxes
    this.listed = need('streets/index.json', async r => { const i = await r.json(); this.has = new Set(i.has.map(h => h.join('_'))); this.index = i; map.triggerRepaint(); });
  }
  // a flight is on its way to this place: the squares round it come into the browser's cache meanwhile
  async soon(lon, lat) {
    await this.listed; if (!this.index) return; const [x, y] = toLocal(lon, lat), T = this.index.tile, a = Math.round(x / T), b = Math.round(y / T);
    for (const id of [[a, b], [a - 1, b], [a, b - 1], [a - 1, b - 1]].map(q => q.join('_'))) if (this.has.has(id) && !this.cells.has(id)) grab(`streets/${id}.json?e=${this.index.v || 0}`, 0).catch(() => net.failed.delete(`streets/${id}.json?e=${this.index.v || 0}`));
  }
  near(e) {
    const s = this.sale, c = this.city; if (s?.lamps && c.nightly) { c.nightly.setLamps('sale', null, s.lamps); s.lamps = 0; } if (s?.trees && c.woods) { c.woods.grow(...s.trees); c.woods.dirty = true; s.trees = 0; }
    if (!this.index) return; const T = this.index.tile, base = this.reach, R = base * (1 + 2 * clamp((e.z - 180) / 560, 0, 1)), on = this.map.getZoom() > 14.5 && e.z < 2000 && !this.shut, want = [];
    if (on) for (let i = Math.floor((e.x - R) / T); i <= Math.floor((e.x + R) / T); i++) for (let j = Math.floor((e.y - R) / T); j <= Math.floor((e.y + R) / T); j++) { const id = i + '_' + j; if (!this.has.has(id)) continue; const c = this.cells.get(id), z = c?.z ?? Math.max(0, earth(i * T, j * T)), d = Math.hypot(Math.max(0, i * T - e.x, e.x - (i + 1) * T), Math.max(0, j * T - e.y, e.y - (j + 1) * T), Math.max(0, e.z - z - 40)); if (d < base || d < R && this.city.frustum.intersectsSphere(BALL.set(V.set((i + .5) * T, (j + .5) * T, z), T * .75))) want.push([d, id, i, j]); }   // from higher up the surfaces reach further, but only where one looks
    uni.fade.value.set(R * .72, R);
    // on foot the square you stand on comes first
    const me = this.first; if (me && !this.shut) { const i = Math.floor(me.x / T), j = Math.floor(me.y / T), id = i + '_' + j; if (this.has.has(id) && !want.some(w => w[1] === id)) want.push([0, id, i, j]); }
    if (me) for (const w of want) w[0] = Math.min(w[0], Math.hypot(Math.max(0, w[2] * T - me.x, me.x - (w[2] + 1) * T), Math.max(0, w[3] * T - me.y, me.y - (w[3] + 1) * T)) - 1);
    if (on && !this.footing) for (const t of this.city.city.tiles.values()) if (t.g?.visible && t.d < 900 && !t.feet) { this.footing = true; this.feet(t).catch(() => { t.feet = 0; }).finally(() => { this.footing = false; }); break; }
    want.sort((a, b) => a[0] - b[0]); for (const c of this.cells.values()) c.d = 1e9;
    for (const [d, id, i, j] of want) { const c = this.cells.get(id); if (c) c.d = d; else if (this.busy < (me && d < 0 ? 3 : 2) && !(this.later?.get(id) > Date.now())) { this.busy++; const n = { d, id }; this.cells.set(id, n); this.build(n, i, j).catch(x => { console.warn('street', id, x); this.cells.delete(id); (this.later ||= new Map()).set(id, Date.now() + 12000); }).finally(() => { this.busy--; this.map.triggerRepaint(); }); } }
    for (const [id, c] of this.cells) { if (!c.g) continue; if (c.d > 1e8 && Math.hypot(c.x - e.x, c.y - e.y) > R * 1.5 + T) { this.drop(c); this.cells.delete(id); continue; } const v = c.d < R && this.city.frustum.intersectsSphere(c.ball) && (c.ok ||= this.city.prep.group(c.g)); c.g.visible = v; if (c.paint) c.paint.visible = c.d < R * .75; c.kerb && (c.kerb.visible = c.d < 260); c.grain.visible = c.d < 190; if (!c.sign && c.plates.length && c.d < 70 && this.map.getZoom() > 17.5) { c.sign = signs(c.plates); this.city.scene.add(c.sign); } if (c.sign) c.sign.visible = v && c.d < 130 && this.city.city.visible; for (const o of c.up) o.visible = v && this.city.city.visible && c.d < Math.min(R, 420); }
  }
  drop(c) { this.scene.remove(c.g); c.g.traverse(o => o.geometry?.dispose()); if (c.sign) { this.city.scene.remove(c.sign); c.sign.geometry.dispose(); c.sign.material.uniforms.pic.value.dispose(); c.sign.material.dispose(); } for (const o of c.up) { this.city.scene.remove(o); o.geometry.dispose(); } }
  async build(c, i, j) {
    const T = this.index.tile, X = i * T, Y = j * T, k = this.index.unit, ax = v => v * k + X, ay = v => v * k + Y;
    const [a0, b1] = relief12(X - 40, Y - 40), [a1, b0] = relief12(X + T + 40, Y + T + 40), jobs = [grab(`streets/${c.id}.json?e=${this.index.v || 0}`).then(r => r.json())]; for (let x = Math.floor(a0); x <= Math.floor(a1); x++) for (let y = Math.floor(b0); y <= Math.floor(b1); y++) jobs.push(loadRelief(this.level, x, y));
    const [D] = await Promise.all(jobs); const own = (m, o) => { m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = o; return m; }; D.n = D.n.map(([fr, ar]) => [ar && fr?.replace(/[\u0600-\u06ff].*/, '').trim() || fr, ar && (ar.replace(/[A-Za-zÀ-ÿ].*?(?=[\u0600-\u06ff]|$)/g, '').trim() || ar)]); c.x = X + T / 2; c.y = Y + T / 2; c.z = earth(c.x, c.y); c.ball = new THREE.Sphere(new THREE.Vector3(c.x, c.y, c.z), T * .75); const g = new THREE.Group(), up = []; let t0 = performance.now(); const rest = async () => { if (performance.now() - t0 > (this.city.q.lod < 1 ? 4 : 7)) { await wait(); t0 = performance.now(); } };
    // the gaps around the Great Mosque of Salé; a failure there must not cost the street
    if (i >= 0 && i < 2 && (j === 5 || j === 6)) try { const S = await import('./sale-ground.js'), tri = q => THREE.ShapeUtils.triangulateShape(q.map(v => new THREE.Vector2(...v)), []); D.b = await S.cell(D, i, j, T, k, tri); this.sale ||= { lamps: await S.lamps(), trees: await S.trees() }; } catch (e) { console.warn('sale', e.message); }
    // open country round the aqueduct of Salé and Sidi Ben Achir
    if (i > 2 && i < 5 && (j === 8 || j === 9) || i > -2 && i < 1 && j > 5 && j < 9) try { const S = await import('./sale-ground.js'); await S.country(D, i, j, T, k, q => THREE.ShapeUtils.triangulateShape(q.map(v => new THREE.Vector2(...v)), [])); if (!this.wild) { this.wild = 1; plant(...await S.bushes()); } } catch (e) { console.warn('country', e.message); }
    // surfaces
    let nv = 0, ni = 0; for (const q of D.g) { nv += q[2].length; ni += q[4].length; } const P = new Float32Array(nv * 3), K = new Uint8Array(nv * 2), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, n = 0; c.tri = { P, K, I }; let land = 0; for (const q of D.g) if (q[0] < 8) land += q[4].length;
    for (const [kd, an, dx, dy, di, up = 0] of D.g) { let x = 0, y = 0, q = 0; const base = v; for (let l = 0; l < dx.length; l++, v++) { x += dx[l]; y += dy[l]; const wx = ax(x), wy = ay(y); P[v * 3] = wx; P[v * 3 + 1] = wy; P[v * 3 + 2] = earth(wx, wy) + LEVEL[kd] + up; K[v * 2] = kd; K[v * 2 + 1] = an[l] ?? an; } for (const s of di) { q += s; I[n++] = base + q; } await rest(); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('kind', new THREE.BufferAttribute(K, 2)); G.setIndex(new THREE.BufferAttribute(I, 1)); if (land < ni) { G.addGroup(0, land, 0); G.addGroup(land, ni - land, 1); } g.add(own(new THREE.Mesh(G, land < ni ? [this.mats.ground, this.mats.land ||= Object.assign(GROUND(), { depthWrite: false })] : this.mats.ground), 0));   // open country leaves no depth behind, so that graves and low walls show
    { const N = 32, p = new Float32Array((N + 1) ** 2 * 3), x = []; for (let a = 0, q = 0; a <= N; a++) { for (let b = 0; b <= N; b++, q += 3) { const wx = X + a / N * T, wy = Y + b / N * T; p[q] = wx; p[q + 1] = wy; p[q + 2] = earth(wx, wy) + .02; if (a && b) { const i = q / 3; x.push(i, i - 1, i - N - 2, i, i - N - 2, i - N - 1); } } }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(p, 3)); q.setIndex(x); g.add(c.grain = own(new THREE.Mesh(q, this.mats.grain), -1)); await rest(); }
    // kerbs: a face to the road and a top of 15 cm, bent at the corners
    const kp = [], kw = [], kx = []; for (const [no, l] of D.k.entries()) { let x = l[0], y = l[1]; const p = [[ax(x), ay(y)]]; for (let q = 2; q < l.length; q += 2) { x += l[q]; y += l[q + 1]; p.push([ax(x), ay(y)]); } const ring = p.length > 3 && Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < .05; let s = 0;
      for (let q = 0; q < p.length; q++) { const A = p[q - 1] || (ring ? p.at(-2) : p[q]), B = p[q], C = p[q + 1] || (ring ? p[1] : p[q]); let ux = B[0] - A[0], uy = B[1] - A[1], vx = C[0] - B[0], vy = C[1] - B[1]; const lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy); if (lu) { ux /= lu; uy /= lu; } if (lv) { vx /= lv; vy /= lv; } let nx = -(uy + vy), ny = ux + vx; const m = Math.hypot(nx, ny) || 1, len = .15 / Math.max(.4, m / (lu && lv ? 2 : 1)); nx = nx / m * len; ny = ny / m * len; if (q) s += lu; const z = earth(B[0], B[1]), b = kp.length / 3; kp.push(B[0], B[1], z - .12, B[0], B[1], z + .215, B[0], B[1], z + .215, B[0] + nx, B[1] + ny, z + .215); kw.push(s, 0, no, s, 0, no, s, 1, no, s, 1, no); if (q) kx.push(b - 4, b - 3, b, b, b - 3, b + 1, b - 2, b - 1, b + 2, b + 2, b - 1, b + 3); } if (no % 40 === 0) await rest(); }
    if (kx.length) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new F32(kp, 3)); q.setAttribute('way', new F32(kw, 3)); q.setIndex(kx); g.add(c.kerb = own(new THREE.Mesh(q, this.mats.kerb), .1)); }
    // lines and crossings
    if (D.m.length) { const N = D.m.length, a = new Float32Array(N * 4), h = new Float32Array(N * 4), t = new Float32Array(N * 3); D.m.forEach(([kd, x0, y0, x1, y1, w, s], q) => { const p = [ax(x0), ay(y0), ax(x1), ay(y1)], l = Math.hypot(p[2] - p[0], p[3] - p[1]) || 1, W = w / 200, nx = -(p[3] - p[1]) / l * W, ny = (p[2] - p[0]) / l * W, e = (x, y) => earth(x, y) + .06; a.set(p, q * 4); h.set([e(p[0] - nx, p[1] - ny), e(p[2] - nx, p[3] - ny), e(p[0] + nx, p[1] + ny), e(p[2] + nx, p[3] + ny)], q * 4); t.set([kd, w / 100, s / 100], q * 3); });
      const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new F32([0, -.5, 0, 1, -.5, 0, 0, .5, 0, 1, .5, 0], 3)); q.setIndex([0, 1, 2, 2, 1, 3]); q.setAttribute('a4', new IA(a, 4)); q.setAttribute('h4', new IA(h, 4)); q.setAttribute('t3', new IA(t, 3)); q.instanceCount = N; g.add(c.paint = own(new THREE.Mesh(q, this.mats.paint), .2)); } await rest();
    // parked cars: [x, y, height, angle, kind, colour]
    const open = SITES.filter(P => P.some(p => Math.abs(p[0] - X - T / 2) < T * 2 && Math.abs(p[1] - Y - T / 2) < T * 2)), own_ = (x, y) => open.some(P => within(P, x, y));   // places that draw their own ground
    c.cars = D.c.filter(([x, y]) => !own_(ax(x), ay(y)) && !inGare(ax(x), ay(y)) && !inKamra(ax(x), ay(y)) && !inAvenue(ax(x), ay(y)) && !inPark(ax(x), ay(y)) && !inLibrary(ax(x), ay(y)) && !inEssais(ax(x), ay(y)) && !inMarina(ax(x), ay(y)) && stand(ax(x), ay(y)) === null).map(([x, y, a], q) => { const s = hash(x * .37 + y), wx = ax(x), wy = ay(y); return [wx, wy, earth(wx, wy) + LEVEL[0], a * Math.PI / 180, s < .07 ? 2 : s < .3 ? 1 : 0, s < .07 ? TAXI : PAINTS[Math.floor(hash(x + y * .71 + q) * PAINTS.length)], (this.slope(wx, wy, a * Math.PI / 180))]; });
    for (const [x, y, t, z] of marinaCars()) if (x >= X && x < X + T && y >= Y && y < Y + T) { const p = hash(x * .37 + y); c.cars.push([x, y, z, t, p < .3 ? 1 : 0, PAINTS[Math.floor(hash(x + y * .71) * PAINTS.length)], 0]); }
   const bare = ([x, y]) => stand(ax(x), ay(y)) === null; D.f = D.f.filter(p => bare(p) && !newSale(ax(p[0]), ay(p[1])) && !inMosque(ax(p[0]), ay(p[1]))); D.r = D.r.filter(l => bare([l[1], l[2]]));   // the kasbah brings its own doors and walls
    if (D.f.length) { const N = D.f.length, at = new Float32Array(N * 4), sz = new Float32Array(N * 4); D.f.forEach(([x, y, a, l, d, h, s], q) => { const wx = ax(x), wy = ay(y); at.set([wx, wy, earth(wx, wy) + LEVEL[5], a / 1800 * Math.PI], q * 4); sz.set([l / 10, d / 10, h / 10, s + .01 + .97 * hash(x + y * 1.7)], q * 4); });
      const q = new THREE.InstancedBufferGeometry(); for (const b of ['position', 'normal']) q.setAttribute(b, BOXG.attributes[b]); q.index = BOXG.index; q.setAttribute('at', new IA(at, 4)); q.setAttribute('size', new IA(sz, 4)); q.instanceCount = N; up.push(own(new THREE.Mesh(q, this.mats.front), 1)); c.fronts = [at, sz]; }
    if (D.r.length || D.b?.length) { const s = new Shape(), WOOD = [.36, .25, .16]; for (const [x, y, a] of D.b || []) { const u = Math.cos(a), v = Math.sin(a), z = earth(x, y) + LEVEL[2], at = (l, d, h) => [x + u * l - v * d, y + v * l + u * d, z + h]; for (const d of [-.17, 0, .17]) s.bar(at(-.95, d, .45), at(.95, d, .45), .13, WOOD); for (const l of [-.7, .7]) s.bar(at(l, 0, 0), at(l, 0, .4), .3, [.68, .65, .6]); }
      for (const r of D.r) { const w = r[0] / 10 + .15; for (let q = 1; q + 3 < r.length; q += 2) { const A = [ax(r[q]), ay(r[q + 1])], B = [ax(r[q + 2]), ay(r[q + 3])], l = Math.hypot(B[0] - A[0], B[1] - A[1]); if (l < .3) continue; const d = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], N = [-d[1], d[0]], za = earth(...A) + 3.95, zb = earth(...B) + 3.95; for (const e of [-1, -.33, .33, 1]) s.bar([A[0] + N[0] * w * e, A[1] + N[1] * w * e, za], [B[0] + N[0] * w * e, B[1] + N[1] * w * e, zb], .12, WOOD); for (let u = .2; u < l; u += .42) { const x = A[0] + d[0] * u, y = A[1] + d[1] * u, z = za + (zb - za) * u / l + .1; s.bar([x - N[0] * (w + .1), y - N[1] * (w + .1), z], [x + N[0] * (w + .1), y + N[1] * (w + .1), z], .09, WOOD.map(v => v * (.8 + .5 * hash(u * 9)))); } } await rest(); }
      const m = this.mats.slat ||= SLAT(), o = own(new THREE.Mesh(s.done(), m), 1), sh = flatShadow(); sh.uniforms.base.value = c.z; up.push(o); }
    // walls round some empty plots: 4 m fields between pillars (the walls are invented)
    if (D.e) { const s = new Shape(), H = 2.1, quad = (A, B, C, E, n, t) => { s.tri(A, B, C, n, n, n, t); s.tri(A, C, E, n, n, n, t); }; c.walls = D.e.map(([x0, y0, x1, y1]) => { const a = [ax(x0), ay(y0)], b = [ax(x1), ay(y1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-u[1], u[0], 0], k = .92 + .1 * hash(x0 + y1), t = [.83 * k, .775 * k, .68 * k], top = [.72, .68, .61], za = earth(...a), zb = earth(...b), at = (p, e, z) => [p[0] + n[0] * .1 * e, p[1] + n[1] * .1 * e, z];
        for (const e of [-1, 1]) quad(at(a, e, za - .4), at(b, e, zb - .4), at(b, e, zb + H), at(a, e, za + H), n.map(v => v * e), t); quad(at(a, -1, za + H), at(b, -1, zb + H), at(b, 1, zb + H), at(a, 1, za + H), [0, 0, 1], top); for (const [p, z] of [[a, za], [b, zb]]) s.box(.34, .34, H + .65, p[0], p[1], z - .4 + (H + .65) / 2, [.78, .72, .62]); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(u[1], u[0]), l / 2]; });
      up.push(own(new THREE.Mesh(s.done(), this.mats.slat ||= SLAT()), 1)); await rest(); }
    c.names = D.w.map(l => { const p = []; for (let q = 1; q < l.length; q += 2) p.push([ax(l[q]), ay(l[q + 1])]); return [D.n[l[0]], p]; }).filter(([, p]) => !p.some(q => own_(...q))); c.plates = D.p.filter(([x, y]) => !own_(ax(x), ay(y))).map(([x, y, a, q]) => { const wx = ax(x), wy = ay(y); return [wx, wy, stand(wx, wy) ?? earth(wx, wy) + LEVEL[2], a * Math.PI / 180, D.n[q]]; });
    g.visible = false; for (const o of up) { o.visible = false; this.city.scene.add(o); } c.up = up; this.scene.add(g); c.g = g; this.moved = true; this.city.soil = earth; if (this.city.nightly) this.city.nightly.sunk = true;
  }
  // Houses stand on their lowest corner. Where the street climbs along them, doors, shops and windows are counted from the pavement in front of each wall.
  async feet(t) {
    t.feet = 1; await this.under(t.org[0] - 1000, t.org[1] - 1000); await Promise.all([[-1000, 1000], [1000, -1000], [1000, 1000], [0, 0]].map(([i, j]) => this.under(t.org[0] + i, t.org[1] + j))); const g = t.wall.geometry.attributes, E = g.edge.array, L = g.lift.array, F = g.foot.array; let t0 = performance.now();
    for (let i = 0; i < F.length; i++) { const k = i * 4, [ax, ay, bx, by] = [E[k] / 10 + t.org[0], E[k + 1] / 10 + t.org[1], E[k + 2] / 10 + t.org[0], E[k + 3] / 10 + t.org[1]], l = Math.hypot(bx - ax, by - ay), H = L[i * 2 + 1] / 10; if (l < 1.5 || H < 3.2) continue; const nx = (by - ay) / l * 1.2, ny = (ax - bx) / l * 1.2, h = s => earth(ax + (bx - ax) * s + nx, ay + (by - ay) * s + ny), a = h(.1), b = h(.5), c = h(.9); F[i] = clamp((a + b + c) / 6 + Math.max(a, b, c) / 2 + LEVEL[2] - L[i * 2] / 10, 0, H - 3); if (i % 500 === 0 && performance.now() - t0 > 6) { await wait(); if (!t.g) return; t0 = performance.now(); } }
    g.foot.data.needsUpdate = true; t.feet = 2; const r = this.city.city.roofs; if (r?.tiles?.has(t)) { r.tiles.delete(t); r.sign = ''; } this.map.triggerRepaint();
  }
  under(x, y) { const [a, b] = relief12(x, y), l = []; for (const i of [-.03, .03]) for (const j of [-.03, .03]) l.push(loadRelief(this.level, Math.floor(a + i), Math.floor(b + j))); return Promise.all(l); }   // the heights around a spot
  slope(x, y, a) { const u = Math.cos(a) * 1.3, v = Math.sin(a) * 1.3; return Math.atan2(earth(x + u, y + v) - earth(x - u, y - v), 2.6); }
  // the cars nearest to the eye
  autos(e) {
    const far = this.city.q.lod < 1 ? 170 : 330, L = [], more = e.z > 180 ? far * 3.6 : 0, D = this.dots, n = [0, 0, 0], sun = this.city.city.shadows && U.shade.value > .03; let k_ = 0;
    // the parked ones are worked out and sent to the graphics card again only when the eye has moved or other streets are shown
    let key = e.x + ' ' + e.y + ' ' + e.z + ' ' + far + show.cars; for (const [id, c] of this.cells) if (c.g?.visible) key += id + ':' + c.cars.length; const same = key === this.parked && [D, ...this.auto.map(a => a.im)].every(im => im.drawn);
    if (same) this.still.forEach((v, k) => { n[k] = v; }); else {
    if (show.cars) for (const c of this.cells.values()) if (c.g?.visible) for (const q of c.cars) { const d = Math.hypot(q[0] - e.x, q[1] - e.y, q[2] - e.z); if (d < far) L.push([d, q]); else if (d < more && k_ < D.instanceMatrix.count) { E.set(0, -q[6], q[3], 'ZYX'); D.setMatrixAt(k_, M.compose(V.set(q[0], q[1], q[2]), Q.setFromEuler(E), ONE)); D.setColorAt(k_++, C.set(q[5])); } } if (D.count || k_) { D.count = k_; send(D.instanceMatrix, k_); send(D.instanceColor, k_); } D.drawn = !k_; L.sort((a, b) => a[0] - b[0]);
    for (const [, q] of L) { const a = this.auto[q[4]], i = n[q[4]]; if (i >= this.max) continue; E.set(0, -q[6], q[3], 'ZYX'); a.im.setMatrixAt(i, M.compose(V.set(q[0], q[1], q[2]), Q.setFromEuler(E), ONE)); a.im.setColorAt(i, C.set(q[5])); n[q[4]]++; }
    this.parked = key; this.still = [...n]; } const from = same ? this.still : [0, 0, 0];
    // cars that drive past take the same shape
    const m = this.city.car.instanceMatrix.array, list = this.city.carList; if (show.cars && list && state.mpp < 1.4) for (let i = 0; i < this.city.car.count; i++) { const o = i * 16, dx = m[o + 12] - e.x, dy = m[o + 13] - e.y; if (dx * dx + dy * dy > far * far * .6) continue; if (dx * dx + dy * dy < 16 && e.z - m[o + 14] < 4) { for (let q = 0; q < 12; q++) m[o + q] = 0; continue; } const c = this.city.carAt[i], taxi = list[c].c === 0x2b6fd0, k = taxi ? 2 : c % 4 === 1 ? 1 : 0, a = this.auto[k], j = n[k]; if (j >= this.max) continue; M.fromArray(m, o); M.elements[14] -= .3; a.im.setMatrixAt(j, M); a.im.setColorAt(j, C.set(taxi ? TAXI : list[c].c)); n[k]++; for (let q = 0; q < 12; q++) m[o + q] = 0; }
    this.auto.forEach((a, k) => { a.im.count = a.s.count = n[k]; if (!same) a.im.drawn = !n[k]; for (const b of [a.im.instanceMatrix, a.im.instanceColor]) if (n[k] > from[k]) { send(b, n[k]); if (from[k]) { b.clearUpdateRanges(); b.addUpdateRange(from[k] * b.itemSize, (n[k] - from[k]) * b.itemSize); } } a.im.visible = n[k] > 0; a.s.visible = sun && n[k] > 0; });
  }
  render(gl, args) {
    const r = this.city.r; if (!r || !this.index) return; const m = args.defaultProjectionData ? args.defaultProjectionData.mainMatrix : args; this.camera.projectionMatrix.fromArray(m).multiply(this.city.model); this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
    this.near(this.city.eye); let any = false; for (const c of this.cells.values()) any ||= c.g?.visible; if (!any) return; r.resetState(); r.render(this.scene, this.camera); r.resetState();
  }
  // height of the street surface at a spot, and what it is; null where there is none
  surface(x, y) { const own = stand(x, y); if (own !== null) return { z: own, kind: walled(x, y) ? 0 : 5 }; return onMechouar(x, y) || onWay(x, y) ? { z: earth(x, y) + .12, kind: 5 } : this.paved(x, y); }   // the kasbah stands on its own ground, and so does the square of the Royal Palace
  paved(x, y) {
    const T = this.index?.tile, c = T && this.cells.get(Math.floor(x / T) + '_' + Math.floor(y / T)); if (!c?.tri) return null; const { P, K, I } = c.tri;
    if (!c.grid) { if (!c.g) return null; c.grid = new Map(); for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, d = I[i + 2] * 3; for (let u = Math.floor(Math.min(P[a], P[b], P[d]) / 8), U = Math.floor(Math.max(P[a], P[b], P[d]) / 8); u <= U; u++) for (let v = Math.floor(Math.min(P[a + 1], P[b + 1], P[d + 1]) / 8), V = Math.floor(Math.max(P[a + 1], P[b + 1], P[d + 1]) / 8); v <= V; v++) { const k = u * 1e5 + v, l = c.grid.get(k); l ? l.push(i) : c.grid.set(k, [i]); } } }
    for (const i of c.grid.get(Math.floor(x / 8) * 1e5 + Math.floor(y / 8)) || []) { const a = I[i] * 3, b = I[i + 1] * 3, d = I[i + 2] * 3, D = (P[b + 1] - P[d + 1]) * (P[a] - P[d]) + (P[d] - P[b]) * (P[a + 1] - P[d + 1]), u = ((P[b + 1] - P[d + 1]) * (x - P[d]) + (P[d] - P[b]) * (y - P[d + 1])) / D, v = ((P[d + 1] - P[a + 1]) * (x - P[d]) + (P[a] - P[d]) * (y - P[d + 1])) / D; if (u > -.001 && v > -.001 && u + v < 1.001) return { z: u * P[a + 2] + v * P[b + 2] + (1 - u - v) * P[d + 2], kind: K[I[i] * 2] }; }
    return null;
  }
}
const BALL = new THREE.Sphere(), M = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color(), ONE = new THREE.Vector3(1, 1, 1);
const TAXI = 0x2b6fd0, PAINTS = [0xf0f0ec, 0xe9eae8, 0xf0f0ec, 0xb9bdc0, 0xa9aeb2, 0x6d7377, 0x3b4147, 0x24282c, 0x1f2a3c, 0x7c2222, 0x8f1f1f, 0xc9bfa8, 0x2d4a72, 0x54606a];

let layer = null;
// level: evens out the ground under the detailed monuments, as the map itself does
export function start(city, level) {
  if (layer) return layer; layer = new Streets(city, level); city.streets = layer; city.map.addLayer(layer, 'l-road');
  const up = city.update; city.update = function (ms) { up.call(this, ms); if (layer.index) layer.autos(this.eye); }; return layer;
}
