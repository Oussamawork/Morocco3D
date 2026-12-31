// Buildings: walls are GPU-expanded from edges, windows are drawn in the shader, roofs carry the photo.
import * as THREE from 'three';
import { tileData, tileBitmap, hasTile } from './packs.js';
import { ORIGIN, SHRINK, clamp } from './geo.js';

const Z = 14, WORLD = 6378137 * Math.PI * 2, SIDE = WORLD / 2 ** Z * SHRINK;
const mx = ORIGIN[0] / 360 + .5, my = (1 - Math.asinh(Math.tan(ORIGIN[1] * Math.PI / 180)) / Math.PI) / 2;
// shared by every tile
export const U = { sun: { value: new THREE.Vector3(0, 0, 1) }, sunc: { value: new THREE.Color() }, skyc: { value: new THREE.Color() }, gnd: { value: new THREE.Color() }, haze: { value: new THREE.Color() }, eye: { value: new THREE.Vector3() }, far: { value: 9000 }, night: { value: 0 }, lit: { value: .4 }, shade: { value: .4 }, slope: { value: new THREE.Vector2() }, lampNear: { value: null }, lampWide: { value: null }, lampN: { value: new THREE.Vector4() }, lampW: { value: new THREE.Vector4() }, shops: { value: 0 } };
export const LIGHT = `uniform vec3 sun,sunc,skyc,gnd,haze,eye; uniform float far,night,lit;
  vec3 shadeit(vec3 c,vec3 n,float ao){ float d=max(dot(n,sun),0.); return c*(sunc*d+mix(gnd,skyc,n.z*.5+.5)*ao); }
  vec3 air(vec3 c,vec3 w){ float d=length(w-eye); return mix(c,haze,1.-exp(-pow(d/far,1.6))); }
  float h1(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
  float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
  uniform sampler2D lampNear,lampWide; uniform vec4 lampN,lampW; uniform float shops;
  vec3 lamps(vec2 p){ vec2 a=(p-lampN.xy)*lampN.z, b=(p-lampW.xy)*lampW.z+.5; float k=smoothstep(.5,.42,max(abs(a.x),abs(a.y)))*lampN.w; return mix(textureLod(lampWide,b,0.).rgb,textureLod(lampNear,a+.5,0.).rgb,k)*lampW.w; }
  // night.js draws the lamps into those maps: their light at a point in the world, on a surface that faces n. Nothing by day.
  vec3 street(vec3 w,vec3 n){ if(night<.05||lampW.w<.5) return vec3(0.);
    float side=1.-abs(n.z); vec3 a=lamps(w.xy+n.xy*2.5); float s=a.r+a.g, z=w.z-a.b*100./max(s,.004), v=z<0.?1.:1./(1.+z*z*.06);
    if(side>.5){ vec3 b=lamps(w.xy-n.xy*5.); float t=b.r+b.g; v*=clamp(.42+1.7*(s-t)/(s+t+.02),.06,1.15); } else v*=n.z<0.?.3:1.;
    vec2 g=textureLod(lampWide,(w.xy-lampW.xy)*lampW.z+.5,3.5).rg; vec3 glow=vec3(.050,.055,.066)+vec3(.62,.46,.30)*min(.27,(g.r+g.g)*.9);
    return ((a.r*vec3(1.,.63,.32)+a.g*vec3(1.,.83,.61))*v*1.5+glow*(.65+.35*n.z))*smoothstep(.3,.75,night); }
  // one window after dark: dark rooms, lamps of different warmth, a few television sets; shops close in the evening
  vec3 windowlight(float room,float flr,float seed,float kind,bool shop){ seed=floor(seed*255.+.5)/255.; float r=h3(vec3(room*3.+1.,flr*5.+2.,seed*131.)), q=h3(vec3(room*7.+3.,flr*11.+5.,seed*57.)), home=.45+1.1*h1(seed*613.); if(shop) return step(1.-shops*(.25+.75*h1(seed*19.)),h1(room*3.+seed*71.))*mix(vec3(1.,.74,.44),vec3(.86,.90,.90),step(.7,h1(room*5.+seed*37.)))*night*(.42+.42*q);
    if(kind==1.) home=mix(.25,1.5,h1(flr*3.+seed*211.)); float on=step(1.-min(.9,lit*home),r); vec3 c=q<.52?vec3(1.,.70,.38):q<.74?vec3(1.,.80,.56):q<.88?vec3(.93,.91,.82):q<.95?vec3(1.,.52,.26):vec3(.44,.54,.78); return c*on*(.34+.62*fract(q*13.7))*night; }
  vec3 windowmean(float kind){ return vec3(1.,.74,.45)*lit*.60*night; }`;

const WALLV = `attribute vec4 edge; attribute vec2 lift; attribute vec4 tone; attribute vec2 info; uniform vec2 org;
  varying vec3 w,n,col; varying vec4 q; varying vec2 k;
  void main(){ vec2 a=edge.xy*.1,b=edge.zw*.1; float H=lift.y*.1,base=lift.x*.1,l=length(b-a); vec2 d=(b-a)/max(l,.01);
    vec2 p=mix(a,b,position.x); float z=position.y>.5?H:-(info.x==6.?0.:3.); w=vec3(p+org,base+z); n=vec3(d.y,-d.x,0.); col=tone.rgb; q=vec4(position.x*l,z,l,H); k=vec2(info.x,tone.a);
    gl_Position=projectionMatrix*vec4(w,1.); }`;
const WALLF = LIGHT + `varying vec3 w,n,col; varying vec4 q; varying vec2 k;
  float box(vec2 p,vec2 lo,vec2 hi,vec2 f){ vec2 a=smoothstep(lo-f,lo+f,p)*(1.-smoothstep(hi-f,hi+f,p)); return a.x*a.y; }
  void main(){
    float kind=floor(k.x+.5),s=k.y,U=q.x,V=q.y,L=q.z,H=q.w; vec3 c=col,N=normalize(n),em=vec3(0.); bool inside=!gl_FrontFacing; if(inside) N=-N;
    float fh=kind==1.?3.5:3.15, nf=max(1.,floor((H-.9)/fh)), f=V/fh, fi=floor(f); float bay=kind==1.?2.4:kind==4.?3.6:2.7+s*1.2, nb=floor(L/bay), wn=L/max(nb,1.), ci=floor(U/wn); vec2 g=vec2(fract(U/wn),fract(f)), fw=vec2(fwidth(U/wn),fwidth(f)); float blur=smoothstep(.22,.7,max(fw.x,fw.y));
    float r=h3(vec3(ci,fi,s*255.)), ao=mix(.55,1.,smoothstep(-.5,5.,V));
    if(kind==3.) c=mix(vec3(.16,.43,.78),vec3(.97,.97,.95),smoothstep(1.45,1.6,V+sin(U*.7+s*40.)*.12));           // Oudayas: blue below, white above
    c*=.965+.07*h1(floor(U*1.3)+floor(V*1.1)*57.+s*99.)*(1.-blur);                                                // plaster
    c*=1.-.10*smoothstep(.94,1.,1.-abs(fract(f)-.0)*8.)*step(1.,fi)*(1.-blur);                                    // floor line
    float has=step(1.,nb)*step(0.,V)*step(V,nf*fh)*(inside?0.:1.); if(kind==5.||kind==6.) has=0.;
    if(kind==5.) c*=.93+.07*sin(U*5.)*(1.-blur);
    if(has>0.){
      vec2 lo=vec2(.27,.30),hi=vec2(.73,.80); float keep=1.; bool shop=fi<.5&&kind<2.&&h1(s*91.)>.35;
      if(kind==1.){ lo=vec2(.08,.22); hi=vec2(.92,.88); } if(kind==4.||kind==3.){ lo=vec2(.38,.42); hi=vec2(.62,.78); keep=step(.62,r); if(fi<.5){ lo=vec2(.34,.0); hi=vec2(.66,.70); keep=step(.72,r);} } if(kind==2.){ lo=vec2(.36,.25); hi=vec2(.64,.86); keep=step(.35,r); }
      if(shop){ lo=vec2(.10,.0); hi=vec2(.90,.78); }
      if(kind==0.) keep=step(.10,r);
      vec2 a=fw*.75; float win=box(g,lo,hi,a)*keep, fr=box(g,lo-vec2(.035,.03),hi+vec2(.035,.03),a)*keep-win;
      if(kind==2.){ win*=smoothstep(.0,.02,.16-length(vec2((g.x-.5)*1.15,max(0.,g.y-.70)))); }
      float avg=(hi.x-lo.x)*(hi.y-lo.y)*(kind==0.?.9:kind==1.?1.:.3); win=mix(win,avg,blur); fr*=1.-blur;
      vec3 R=reflect(normalize(w-eye),N); vec3 glass=mix(vec3(.07,.10,.13),skyc*.75,.25+.45*pow(1.-abs(R.z),2.)); if(shop) glass=mix(vec3(.16,.13,.10),vec3(.36,.2,.12),h1(ci+s*77.)); if(kind==3.) glass=vec3(.10,.28,.55); if(kind==4.&&fi<.5) glass=vec3(.30,.17,.09);
      c=mix(c,c*.72+.18*(kind<2.?1.:.4),fr); c=mix(c,glass,win*.92);
      if(kind==0.&&s>.45&&fi>.5){ float bl=box(g,vec2(.12,.02),vec2(.88,.26),a)*step(.35,h1(ci*7.+s*31.)); c=mix(c,c*.62,bl*(1.-blur)*.75); }   // balconies
      em=mix(windowlight(ci,fi,s,kind,shop)*(.72+.42*g.y),windowmean(kind)*1.6,blur)*win;
    }
    if(V>H-.75&&kind!=6.) c*=1.05;
    vec3 o=shadeit(c,N,inside?.55:ao)+c*street(w,N)*(inside?.4:mix(.8,1.,ao))+em; gl_FragColor=vec4(air(o,w),1.); }`;

// roofs: one clean colour each, taken from the photo at the middle of the roof, with the joints and stains of the usual Rabat coverings drawn on top
const ROOFV = `attribute vec4 spot,mid; uniform vec2 org; uniform float side,has; uniform sampler2D photo; varying vec3 w; varying vec2 g; flat varying vec3 tint; flat varying vec3 sort; flat varying float plot;
  float r1(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
  void main(){ vec3 p=spot.xyz*.1; w=vec3(p.xy+org,p.z); vec2 o=p.xy-mid.xy*.1; float a=mid.w*.001,k=mid.z,s=spot.w*.01,r=r1(s*71.3+mid.x*.37+mid.y*.11); g=vec2(cos(a)*o.x+sin(a)*o.y,cos(a)*o.y-sin(a)*o.x);
    vec3 f=vec3(.74,.70,.64); if(has>.5) f=textureLod(photo,mid.xy*.1/side+.5,max(0.,log2(float(textureSize(photo,0).x)/256.))).rgb; float l=dot(f,vec3(.3,.55,.15)),red=f.r-f.b,t;
    if(k==5.) t=5.; else if(k==2.) t=r<.6?0.:1.; else if(k==1.) t=r<.45?4.:r<.8?1.:0.; else if(k==4.||k==3.) t=r<.56?0.:r<.72?3.:r<.88?1.:2.; else t=r+clamp(red*.8,-.1,.16)>.90?2.:r<.34?0.:r<.52?1.:r<.73?3.:4.;
    vec3 c=t==0.?vec3(.95,.92,.85):t==1.?vec3(.77,.73,.66):t==2.?vec3(.78,.59,.48):t==3.?vec3(.89,.79,.65):t==4.?vec3(.82,.81,.79):r<.5?vec3(.80,.81,.81):r<.75?vec3(.62,.66,.70):vec3(.70,.58,.50);
    c*=mix(.80,1.08,smoothstep(.15,.85,l))*(.95+.1*r1(r*91.)); tint=mix(c,mix(vec3(l),f,.5),.16)*vec3(1.03,1.,.94); sort=vec3(t,r,s); plot=k==4.?10.+floor(s*100.+.5)*.03:0.; gl_Position=projectionMatrix*vec4(w,1.); }`;
const ROOFF = LIGHT + `varying vec3 w; varying vec2 g; flat varying vec3 tint; flat varying vec3 sort; flat varying float plot;
  float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h3(vec3(i,1.)),h3(vec3(i+vec2(1.,0.),1.)),f.x),mix(h3(vec3(i+vec2(0.,1.),1.)),h3(vec3(i+vec2(1.,1.),1.)),f.x),f.y); }
  float joint(float x,float every,float wide,float px){ float d=abs(fract(x/every-.5)-.5)*every; return (1.-smoothstep(wide,wide+px,d))*min(1.,wide*2./px+.25); }
  void main(){ vec3 c=tint; float t=sort.x,s=sort.y*97.,px=length(fwidth(g))*.7+.001,mid=1.-smoothstep(.5,2.2,px),fine=1.-smoothstep(.07,.26,px); vec2 q=g+s;
    float big=n2(q*.21),st=n2(q*.8+7.)*.6+n2(q*2.7)*.4*mid+.2*(1.-mid);
    c*=1.+(big-.5)*.13; c=mix(c,c*vec3(.74,.70,.65),smoothstep(.50,.92,st*.65+big*.42)*(t==2.?.4:.5));                    // weather stains
    if(plot>0.){ float k=h3(vec3(floor(g/plot),s+3.)); c*=k<.45?vec3(1.05,1.03,1.):k<.7?vec3(.93,.86,.76):k<.88?vec3(.84,.82,.79):vec3(.90,.70,.58); }      // a big block of the medina is many houses
    if(t<2.||t==3.){ float e=2.7+sort.y*2.; vec2 k=floor(q/e); c*=1.+(h3(vec3(k,s))-.5)*.08*mid; c*=1.-.11*max(joint(q.x,e,.03,px),joint(q.y,e*1.2,.03,px))*mid; c*=1.+(n2(q*9.)-.5)*.10*fine; }  // cement fields
    else if(t==2.){ vec2 k=floor(q/.34); c*=1.+(h3(vec3(k,s))-.5)*.20*fine; c*=1.-.28*max(joint(q.x,.34,.012,px),joint(q.y,.34,.012,px))*fine; c*=1.-.14*max(joint(q.x,4.1,.05,px),joint(q.y,4.1,.05,px))*mid; }   // red terrace tiles
    else if(t==4.){ float k=floor(q.y); c*=1.+(h1(k+s*9.)-.5)*.10*mid; c*=1.-.25*joint(q.y,1.,.025,px)*mid; c*=1.-.2*joint(q.x+h1(k)*7.,8.,.03,px)*mid; }                      // bitumen sheets
    else { float rib=1.-smoothstep(.12,.5,px); c*=1.+.13*sin(q.x*6.2832/.9)*rib; c*=1.-.16*joint(q.y,7.,.06,px)*mid; float k=floor(q.x/5.4); if(fract(q.x/5.4)<.19&&h1(k+s)>.35&&fract(q.y/9.)<.6) c=mix(c,vec3(.80,.86,.86),.6*mid); }   // ribbed metal with light strips
    vec3 o=shadeit(c,vec3(0.,0.,1.),1.)+c*street(w,vec3(0.,0.,1.)); gl_FragColor=vec4(air(o,w),1.); }`;
const MARK = n => ({ stencilWrite: true, stencilRef: n, stencilZPass: THREE.ReplaceStencilOp });   // roofs leave a mark, so that shadows on them stay on them (roofs.js)

// The sun throws every wall and roof flat onto the ground; the stencil keeps overlaps from getting darker.
const LIFT = `vec4 nearer(vec3 w){ w+=normalize(eye-w)*min(2.4,.02*length(eye-w)+.5); return projectionMatrix*vec4(w,1.); }`;
const SHW = `attribute vec4 edge; attribute vec2 lift; uniform vec2 org,slope; uniform vec3 eye; varying float d; ${LIFT} void main(){ vec2 p=mix(edge.xy,edge.zw,position.x)*.1+org; float H=lift.y*.1*position.y; vec3 w=vec3(p+slope*H,lift.x*.1+.25); d=length(w-eye); gl_Position=nearer(w); }`;
const SHR = `attribute vec4 spot; attribute vec2 low; uniform vec2 org,slope; uniform vec3 eye; varying float d; ${LIFT} void main(){ vec3 p=vec3(spot.xyz)*.1; vec3 w=vec3(p.xy+org+slope*(p.z-low.x*.1),low.x*.1+.25); d=length(w-eye); gl_Position=nearer(w); }`;
const SHF = `uniform float shade; varying float d; void main(){ gl_FragColor=vec4(.03,.05,.10,shade*(1.-smoothstep(1500.,3200.,d))); }`;
const sten = { transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 0, stencilFunc: THREE.EqualStencilFunc, stencilZPass: THREE.IncrementWrapStencilOp };
export const flatShadow = () => new THREE.ShaderMaterial({ ...sten, uniforms: { ...U, base: { value: 0 } }, vertexShader: `uniform vec2 slope; uniform vec3 eye; uniform float base; varying float d; ${LIFT} void main(){ vec4 p=vec4(position,1.);
  #ifdef USE_INSTANCING
  p=instanceMatrix*p;
  #endif
  p=modelMatrix*p; float h=max(0.,p.z-base); vec3 w=vec3(p.xy+slope*h,base+.3); d=length(w-eye); gl_Position=nearer(w); }`, fragmentShader: SHF });

// wall colours: Rabat is mostly white, cream and pale ochre
const PAINT = [[244, 240, 230], [238, 231, 215], [249, 247, 241], [232, 217, 190], [226, 204, 170], [240, 226, 205], [221, 190, 158], [236, 236, 232], [214, 174, 140], [245, 235, 214]], TOWER = [[224, 226, 226], [206, 198, 184], [236, 232, 222], [188, 196, 202]];
const QUAD = new THREE.BufferGeometry(); QUAD.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0], 3)); QUAD.setIndex([0, 1, 2, 2, 1, 3]);

// middle of an outline and the direction of its longest side
const heart = r => { let A = 0, x = 0, y = 0, l = 0, d = 0; const o = r[0]; r.forEach((p, i) => { const q = r[(i + 1) % r.length], c = (p.x - o.x) * (q.y - o.y) - (q.x - o.x) * (p.y - o.y), m = Math.hypot(q.x - p.x, q.y - p.y); A += c; x += c * (p.x + q.x - 2 * o.x) / 3; y += c * (p.y + q.y - 2 * o.y) / 3; if (m > l) { l = m; d = Math.atan2(q.y - p.y, q.x - p.x); } }); return A ? [o.x + x / A, o.y + y / A, d * 1000] : [o.x, o.y, 0]; };

export class City {
  constructor(quality) {
    this.q = quality; this.root = new THREE.Group(); this.tiles = new Map(); this.busy = 0; this.visible = true; this.shadows = true;
    const m = (vertexShader, fragmentShader, o = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: {}, ...o });
    this.mats = o => { const uni = { ...U, org: { value: new THREE.Vector2(...o) }, side: { value: SIDE }, photo: { value: null }, has: { value: 0 } }; return { wall: m(WALLV, WALLF, { uniforms: uni, side: THREE.DoubleSide, ...MARK(0) }), roof: m(ROOFV, ROOFF, { uniforms: uni, ...MARK(64) }), sw: m(SHW, SHF, { uniforms: uni, ...sten }), sr: m(SHR, SHF, { uniforms: uni, ...sten }), uni }; };
  }
  // which tiles are wanted, nearest first
  update(eye, frustum) {
    this.root.visible = this.visible; if (!this.visible) return; const want = [], R = this.q.reach, cx = Math.floor((eye.x / (SIDE / SHRINK) / SHRINK + mx * 2 ** Z)), cy = Math.floor(my * 2 ** Z - eye.y / SIDE), n = Math.ceil(R / SIDE);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const x = cx + i, y = cy + j, id = `${Z}/${x}/${y}`; if (!hasTile('b3', id)) continue; const ox = (x + .5 - mx * 2 ** Z) * SIDE, oy = (my * 2 ** Z - y - .5) * SIDE, d = Math.hypot(Math.max(0, Math.abs(ox - eye.x) - SIDE / 2), Math.max(0, Math.abs(oy - eye.y) - SIDE / 2), Math.max(0, eye.z - 60)); if (d < R) want.push([d, id, x, y]); }
    want.sort((a, b) => a[0] - b[0]);
    for (const t of this.tiles.values()) t.d = 1e9;
    for (const [d, id, x, y] of want) { const t = this.tiles.get(id); if (t) t.d = d; else if (this.busy < 3) { this.busy++; const e = { d }; this.tiles.set(id, e); this.build(e, id, x, y).catch(() => this.tiles.delete(id)).finally(() => { this.busy--; }); } }
    for (const [id, t] of this.tiles) {
      if (!t.g) continue; const inn = t.d < R && frustum.intersectsSphere(t.sphere); t.g.visible = inn; if (t.d > R * 1.6) { this.drop(t); this.tiles.delete(id); continue; } if (!inn) continue;
      const f = t.d < 1500 * this.q.lod ? 1 : t.d < 3000 * this.q.lod ? .62 : t.d < 5000 * this.q.lod ? .3 : .13, b = Math.max(1, Math.floor(t.n * f)), near = t.d < 2600 * this.q.lod;
      t.wall.geometry.instanceCount = t.cw[b]; t.roof.geometry.setDrawRange(0, t.cr[b]); t.box.visible = t.d < 1300 * this.q.lod; t.sw.visible = t.sr.visible = this.shadows && near && U.shade.value > .03; if (near) { t.sw.geometry.instanceCount = t.cw[b]; t.sr.geometry.setDrawRange(0, t.cr[b]); }
      const lv = 15; if ((t.lv || 0) < lv && !t.loading && this.busy < 4) { t.loading = true; this.photo(t, id, lv).finally(() => { t.loading = false; }); }
    }
    if (this.roofs?.update) this.roofs.update(eye, frustum); else if (!this.roofs && want[0]?.[0] < 900 * this.q.lod && Date.now() > (this.roofsNext || 0)) { this.roofs = 1; import('./roofs.js').then(m => { this.roofs = new m.Roofs(this); }).catch(() => { this.roofs = 0; this.roofsNext = Date.now() + 15000; }); }
  }
  async photo(t, id, z) {                                       // the same picture as the ground, stitched per tile
    const [, x, y] = id.split('/').map(Number), k = 2 ** (z - Z), c = document.createElement('canvas'); c.width = c.height = 256 * k; const g = c.getContext('2d'), jobs = [];
    for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) jobs.push(tileBitmap('sat', z, x * k + i, y * k + j).then(b => b && g.drawImage(b, i * 256, j * 256, 256, 256)));
    await Promise.all(jobs); if (!t.g) return; const old = t.uni.photo.value, tx = new THREE.CanvasTexture(c); tx.anisotropy = 4; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.colorSpace = THREE.NoColorSpace; t.uni.photo.value = tx; t.uni.has.value = 1; t.lv = z; old?.dispose();
  }
  drop(t) { this.root.remove(t.g); for (const m of [t.wall, t.roof, t.sw, t.sr, t.box]) { m.geometry.dispose(); m.material.dispose(); } t.uni.photo.value?.dispose(); t.g = null; }

  async build(t, id, tx, ty) {
    const buf = await tileData('b3', id); if (!buf) throw 0; const D = new DataView(buf), [nB, nQ, nV, nJ] = [0, 4, 8, 12].map(i => D.getUint32(i, true)), org = [D.getFloat32(20, true), D.getFloat32(24, true)];
    let p = 28; const B = new Int16Array(buf, p, nB * 5); p += nB * 10; const Rr = new Uint16Array(buf, p, nQ); p += nQ * 2; const V = new Int16Array(buf, p, nV * 2); p += nV * 4; const names = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, p, nJ)));
    const edge = new Int16Array(nV * 4), lift = new Int16Array(nV * 2), tone = new Uint8Array(nV * 4), info = new Uint8Array(nV * 2), spot = [], low = [], mid = [], idx = [], cw = new Uint32Array(nB + 1), cr = new Uint32Array(nB + 1), bx = [], offs = new Uint32Array(nB + 1); let q = 0, v = 0, e = 0, clock = performance.now();
    for (let b = 0; b < nB; b++) {
      const [rings, kind, z, h, src] = B.subarray(b * 5, b * 5 + 5), seed = (Math.sin((V[v * 2] + org[0]) * 12.9898 + (V[v * 2 + 1] + org[1]) * 78.233) * 43758.5453 % 1 + 1) % 1, pal = kind === 1 ? TOWER : PAINT, c = kind === 5 ? [205, 205, 200] : kind === 2 ? [246, 243, 234] : kind === 4 ? PAINT[seed * 4 | 0] : pal[seed * pal.length | 0]; offs[b] = v;
      const all = []; for (let r = 0; r < rings; r++) { const n = Rr[q++], ring = []; for (let i = 0; i < n; i++) { const a = (v + i) * 2, d = (v + (i + 1) % n) * 2; edge.set([V[a], V[a + 1], V[d], V[d + 1]], e * 4); lift[e * 2] = z; lift[e * 2 + 1] = h; tone.set([c[0], c[1], c[2], seed * 255], e * 4); info[e * 2] = kind; e++; ring.push(new THREE.Vector2(V[a], V[a + 1])); } all.push(ring); v += n; }
      const s0 = spot.length / 4, top = z + h - (h > 40 ? 8 : 0); const M4 = heart(all[0]); for (const r of all) for (const a of r) { spot.push(a.x, a.y, top, seed * 100); low.push(z, 0); mid.push(M4[0], M4[1], kind, M4[2]); } const tri = THREE.ShapeUtils.triangulateShape(all[0], all.slice(1)); for (const f of tri) idx.push(s0 + f[0], s0 + f[1], s0 + f[2]); cw[b + 1] = e; cr[b + 1] = idx.length;
      // stair houses on the flat roofs
      if (tri.length && (kind === 0 || kind === 4 || kind === 3) && h > 45 && seed > .28) { let best = null, ba = 0; const P = all.flat(); for (const f of tri) { const [A, C, E] = f.map(i => P[i]), a = Math.abs((C.x - A.x) * (E.y - A.y) - (E.x - A.x) * (C.y - A.y)); if (a > ba) { ba = a; best = [A, C, E]; } } if (ba > 3600) { const mx2 = (best[0].x + best[1].x + best[2].x) / 3, my2 = (best[0].y + best[1].y + best[2].y) / 3, r0 = all[0], a = Math.atan2(r0[1].y - r0[0].y, r0[1].x - r0[0].x), w = 13 + seed * 7, l = 11 + seed * 5, co = Math.cos(a), si = Math.sin(a), pt = (i, j) => [mx2 + i * w * co - j * l * si, my2 + i * w * si + j * l * co], k = [pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1)]; bx.push([k, top, 22 + seed * 8, c, seed]); } }
      if (performance.now() - clock > 9) { await new Promise(r => setTimeout(r)); clock = performance.now(); }
    }
    const M = this.mats(org), IA = THREE.InstancedBufferAttribute, wg = (ed, li, to, inf) => { const g = new THREE.InstancedBufferGeometry(); g.index = QUAD.index; g.setAttribute('position', QUAD.attributes.position); g.setAttribute('edge', new IA(ed, 4)); g.setAttribute('lift', new IA(li, 2)); const a = new IA(to, 4, true); g.setAttribute('tone', a); g.setAttribute('info', new IA(inf, 2)); return g; };
    const mesh = (g, m, o) => { const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.renderOrder = o; x.matrixAutoUpdate = false; return x; };
    t.wall = mesh(wg(edge, lift, tone, info), M.wall, 1);
    const rg = new THREE.BufferGeometry(); rg.setAttribute('spot', new THREE.BufferAttribute(new Int16Array(spot), 4)); rg.setAttribute('low', new THREE.BufferAttribute(new Int16Array(low), 2)); rg.setAttribute('position', rg.attributes.spot); rg.setIndex(idx.length && spot.length / 4 > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1));
    const sg = wg(edge, lift, tone, info); t.sw = mesh(sg, M.sw, -.5); const rg2 = rg.clone(); rg.setAttribute('mid', new THREE.BufferAttribute(new Int16Array(mid), 4)); t.roof = mesh(rg, M.roof, 1); t.sr = mesh(rg2, M.sr, -.5);
    const n = bx.length, E2 = new Int16Array(n * 20), L2 = new Int16Array(n * 10), T2 = new Uint8Array(n * 20), I2 = new Uint8Array(n * 10), rp = [], ri = [], rm = []; bx.forEach(([k, z, h, c, s], i) => { for (let j = 0; j < 4; j++) { const a = k[j], b = k[(j + 1) % 4], w = i * 4 + j; E2.set([a[0], a[1], b[0], b[1]], w * 4); L2[w * 2] = z; L2[w * 2 + 1] = h; T2.set([c[0], c[1], c[2], s * 255], w * 4); I2[w * 2] = 6; rp.push(a[0], a[1], z + h, s * 100); rm.push((k[0][0] + k[2][0]) / 2, (k[0][1] + k[2][1]) / 2, 4, 0); } ri.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
    t.box = new THREE.Group(); const bw = mesh(wg(E2, L2, T2, I2), M.wall, 1); bw.geometry.instanceCount = n * 4; const bg = new THREE.BufferGeometry(); bg.setAttribute('spot', new THREE.BufferAttribute(new Int16Array(rp), 4)); bg.setAttribute('position', bg.attributes.spot); bg.setAttribute('mid', new THREE.BufferAttribute(new Int16Array(rm), 4)); bg.setIndex(ri); const br = mesh(bg, M.roof, 1); t.box.add(bw, br); t.box.geometry = { dispose() { bw.geometry.dispose(); bg.dispose(); } }; t.box.material = { dispose() {} };
    Object.assign(t, { n: nB, cw, cr, uni: M.uni, org, pick: { B, V, Rr, offs, names }, sphere: new THREE.Sphere(new THREE.Vector3(org[0], org[1], 40), SIDE * .78), g: new THREE.Group() }); t.g.add(t.sw, t.sr, t.wall, t.roof, t.box); this.root.add(t.g);
  }
  panels(E, L) { const e = new Float32Array(E.map(v => v * 10)), l = new Float32Array(L.map(v => v * 10)), g = new THREE.InstancedBufferGeometry(); g.index = QUAD.index; g.setAttribute('position', QUAD.attributes.position); g.setAttribute('edge', new THREE.InstancedBufferAttribute(e, 4)); g.setAttribute('lift', new THREE.InstancedBufferAttribute(l, 2)); g.instanceCount = l.length / 2; const x = new THREE.Mesh(g, this.mats([0, 0]).sw); x.frustumCulled = false; x.renderOrder = -.5; return x; }
  // first building hit by a ray, walked in short steps through its last kilometres
  hit(o, d) {
    let best = null; if (d.z >= -.01) return null; const t1 = Math.min(9000, (o.z + 5) / -d.z), t0 = Math.max(0, (o.z - 260) / -d.z); const list = [...this.tiles.values()].filter(t => t.g?.visible);
    for (const t of list) { const { B, V, Rr, offs, names } = t.pick; let q = 0; for (let b = 0; b < t.n; b++) { const [rings, kind, z, h, src] = B.subarray(b * 5, b * 5 + 5), q0 = q; q += rings; const n = Rr[q0], v = offs[b], top = (z + h) / 10, bot = z / 10, ta = clamp((o.z - top) / -d.z, t0, t1), tb = clamp((o.z - bot) / -d.z, t0, t1); if (best && ta > best.t) continue; const x0 = V[v * 2] / 10 + t.org[0], y0 = V[v * 2 + 1] / 10 + t.org[1]; if (Math.abs(o.x + d.x * ta - x0) > 260 + (tb - ta) || Math.abs(o.y + d.y * ta - y0) > 260 + (tb - ta)) continue;
        for (let s = ta; s <= tb + .5; s += 1.2) { const x = (o.x + d.x * s - t.org[0]) * 10, y = (o.y + d.y * s - t.org[1]) * 10; let c = false; for (let i = 0, j = n - 1; i < n; j = i++) { const xi = V[(v + i) * 2], yi = V[(v + i) * 2 + 1], xj = V[(v + j) * 2], yj = V[(v + j) * 2 + 1]; if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } if (c) { if (!best || s < best.t) best = { t: s, h: h / 10, src: 'ogeo'[src], name: names[b], kind }; break; } } } }
    return best;
  }
}
