// What Hassan II Park and the river promenade share: ground and furniture shaders, lamp and bench. The lamp and the bench follow photographs of the park (see park.js).
import * as THREE from 'three';
import { U, LIGHT, flatShadow } from './city.js';
import { Shape } from './vehicles.js';

const PI = Math.PI;

// --- shaders. Everything is pulled a little towards the eye, as in streets.js, so that it wins against the photo below it
const PULL = 'vec4 pull(vec3 w,float k){ float d=length(w-eye); return projectionMatrix*vec4(w+normalize(eye-w)*min(3.,(.02*d+.03)*k),1.); }';
const NOISE = `float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h3(vec3(i,1.)),h3(vec3(i+vec2(1.,0.),1.)),f.x),mix(h3(vec3(i+vec2(0.,1.),1.)),h3(vec3(i+1.,1.)),f.x),f.y); }
  float ln(float x,float r,float f){ return clamp((r-abs(x))/f+.5,0.,1.)*min(1.,2.*r/f+.15); } `;
// kind: 0 paving, 1 lawn, 2 football turf, 3 basketball, 4 asphalt, 5 sand, 6 smooth concrete, 7 stone edge, 8 golf
export const GROUND = () => new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: `attribute vec2 kind; attribute vec4 field; uniform vec3 eye; varying vec3 w; varying vec4 q; flat varying float k; ${PULL} void main(){ w=position; q=field; k=kind.x; gl_Position=pull(w,kind.y); }`,
  fragmentShader: LIGHT + NOISE + `varying vec3 w; varying vec4 q; flat varying float k;
  void main(){ vec2 p=w.xy,fw=fwidth(p); float f=max(fw.x,fw.y),fine=1.-smoothstep(.006,.03,f),mid=1.-smoothstep(.05,.35,f),big=vn(p*.07)*.6+vn(p*.31)*.4,grit=mix(.5,h3(vec3(floor(p*70.),2.)),fine),spot=mix(.5,vn(p*4.3),mid); vec3 c;
    vec2 r=mat2(.70,-.714,.714,.70)*p;
    if(k<.5){ vec2 s=vec2(.62,.42),g=floor(r/s); r.x+=mod(g.y,3.)*.21; g=floor(r/s); vec2 e=s*.5-abs(r-(g+.5)*s); float j=max(ln(e.x,.012,fw.x*1.4),ln(e.y,.012,fw.y*1.4)),n=mix(.5,h3(vec3(g,7.)),1.-smoothstep(.08,.3,f)); vec2 b=abs(fract(r/6.)-.5)*6.-3.; float J=max(ln(b.x,.03,fw.x*1.4),ln(b.y,.03,fw.y*1.4)); c=mix(vec3(.72,.625,.475),vec3(.80,.72,.585),n)*(.90+.14*big+.10*(spot-.5)+.12*(grit-.5)); c*=1.-.34*j*mid-.30*J*(1.-smoothstep(.15,.5,f)); }
    else if(k<1.5){ float g=vn(p*9.)*.5+h3(vec3(floor(p*38.),4.))*.5; g=mix(.5,g,mid*(.45+.55*fine)); float y=vn(p*.018+7.),s=vn(p*.045+31.); c=mix(vec3(.205,.315,.105),vec3(.345,.425,.165),smoothstep(.2,.9,big*.8+g*.3)); c=mix(c,vec3(.455,.450,.205),smoothstep(.48,.85,y*.65+big*.35)*.62); c=mix(c,vec3(.235,.400,.125),smoothstep(.55,.8,s)*.55); c*=(.74+.52*g)*(.92+.2*s); }
    else if(k<2.5){ vec2 a=abs(q.xy),h=q.zw-1.2; float l=0.,e=max(fwidth(q.x),fwidth(q.y))*1.2; float in_=step(a.x,h.x+.06)*step(a.y,h.y+.06); l=max(ln(a.x-h.x,.05,e),ln(a.y-h.y,.05,e))*in_; l=max(l,ln(q.x,.05,e)*step(a.y,h.y)); l=max(l,ln(length(q.xy)-min(3.,h.y*.3),.05,e)); float box=h.y*.42; l=max(l,max(ln(a.x-(h.x-box*.7),.05,e)*step(a.y,box),ln(a.y-box,.05,e)*step(h.x-box*.7,a.x)*step(a.x,h.x))); c=mix(vec3(.10,.31,.12),vec3(.135,.37,.15),mix(.5,step(.5,fract(q.x/5.)),1.-smoothstep(.5,2.,f)))*(.9+.2*(grit-.5)+.1*big); c=mix(c,vec3(.88),l*.9); }
    else if(k<3.5){ vec2 a=abs(q.xy),h=q.zw-1.; float e=max(fwidth(q.x),fwidth(q.y))*1.2,l=max(ln(a.x-h.x,.04,e)*step(a.y,h.y),ln(a.y-h.y,.04,e)*step(a.x,h.x)); l=max(l,ln(q.x,.04,e)*step(a.y,h.y)); l=max(l,ln(length(q.xy)-1.8,.04,e)); float kx=h.x-5.8; l=max(l,max(ln(a.x-kx,.04,e)*step(a.y,2.45),ln(a.y-2.45,.04,e)*step(kx,a.x)*step(a.x,h.x))); l=max(l,ln(length(vec2(a.x-h.x+1.5,a.y))-6.75,.04,e)*step(a.x,h.x)*step(a.y,h.y)); float key=step(kx,a.x)*step(a.x,h.x)*step(a.y,2.45); c=mix(vec3(.52,.235,.165),vec3(.20,.33,.42),key)*(.9+.2*big+.16*(grit-.5)); c=mix(c,vec3(.88),l*.9); }
    else if(k<4.5) c=vec3(.305,.305,.31)*(.84+.24*big+.10*(spot-.5)+.30*(grit-.5));
    else if(k<5.5) c=vec3(.78,.68,.50)*(.86+.18*big+.14*(spot-.5)+.30*(grit-.5));
    else if(k<6.5){ vec2 b=abs(fract(r/4.)-.5)*4.-2.; c=vec3(.64,.63,.60)*(.86+.2*big+.08*(spot-.5)+.12*(grit-.5)); c*=1.-.25*max(ln(b.x,.015,fw.x*1.4),ln(b.y,.015,fw.y*1.4))*mid; }
    else if(k<7.5) c=vec3(.83,.79,.70)*(.92+.1*big+.1*(grit-.5));
    else { c=mix(vec3(.70,.62,.47),vec3(.12,.40,.17),step(.16,abs(fract(q.x/4.2)-.5)*-1.+.5)*step(abs(q.y),q.w-1.)); c*=.9+.16*(grit-.5); }
    vec3 o=shadeit(c,vec3(0.,0.,1.),1.)+c*street(w,vec3(0.,0.,1.))*(k>.5&&k<1.5?.10:.30); gl_FragColor=vec4(air(o,w),1.); }` });
// things that stand on it. at: foot and direction; size: three scales and the slope along the thing. tint.a: 1 plain, 2 shines at night, 3 leaves, 4 wire mesh, 5 mosaic, 6 water, 7 jets, 8 star tiles under water
const MOVE = `attribute vec4 at,size; uniform vec3 eye; vec3 put(vec3 p){ p*=size.xyz; float c=cos(at.w),s=sin(at.w); return vec3(at.xy+vec2(c*p.x-s*p.y,s*p.x+c*p.y),at.z+p.z+p.x*size.w); } `;
export const THING = o => new THREE.ShaderMaterial({ uniforms: { ...U, t: TIME }, side: THREE.DoubleSide, ...o, vertexShader: `attribute vec4 tint; varying vec3 w,n,l; varying vec4 k; ${MOVE}${PULL} void main(){ k=tint; l=position*size.xyz; w=put(position); vec3 m=normal/size.xyz; float c=cos(at.w),s=sin(at.w); n=normalize(vec3(c*m.x-s*m.y,s*m.x+c*m.y,m.z)); gl_Position=pull(w,1.3); }`,
  fragmentShader: LIGHT + NOISE + `uniform float t; varying vec3 w,n,l; varying vec4 k; void main(){ vec3 N=normalize(n),V=normalize(w-eye); if(dot(N,V)>0.) N=-N; vec3 c=k.rgb,em=vec3(0.); float a=1.,d=length(w-eye),f=max(length(fwidth(w)),.001),mid=1.-smoothstep(.04,.25,f),kd=floor(k.a+.5),ao=mix(.72,1.,smoothstep(0.,.7,l.z));
    if(kd<1.5) c*=.94+.12*vn(w.xy*3.+w.z*2.)*mid;
    else if(kd<2.5) em=vec3(1.,.90,.74)*night*1.25;
    else if(kd<3.5){ float g=vn(w.xy*11.+w.z*13.)*.6+h3(vec3(floor(w*42.)))*.4; c*=mix(1.,.55+.9*g,mid); ao=mix(.55,1.05,smoothstep(0.,.6,l.z)); }
    else if(kd<4.5){ vec2 g=abs(fract(vec2(l.x/.055,l.z/.2))-.5)*vec2(.055,.2); float m=max(1.-smoothstep(.004,.004+f,g.x),1.-smoothstep(.005,.005+f,g.y)); a=mix(m,.22,smoothstep(.02,.07,f)); }
    else if(kd<5.5){ vec2 p=vec2(l.x+l.y*.7,l.z+l.y*.5)*17.; float h=h3(vec3(floor(p),3.)); vec3 m=h<.5?vec3(.90,.91,.88):h<.72?vec3(.45,.66,.68):h<.9?vec3(.27,.42,.46):vec3(.76,.80,.72); c=mix(vec3(.76,.81,.79),m,1.-smoothstep(.02,.07,f)); }
    else if(kd>7.5||kd<6.5){ vec2 v=vec2(vn(w.xy*2.3+t*.5),vn(w.xy*2.3+9.-t*.4))-.5; vec3 b=vec3(.10,.30,.34);
      if(kd>7.5){ vec2 g=abs(fract(l.xy/1.5+v*.05)-.5),u=vec2(g.x+g.y,abs(g.x-g.y))*.7071; float s=min(max(g.x,g.y),max(u.x,u.y)),q=fwidth(l.x)/1.5+.004; float star=1.-smoothstep(.17-q,.17+q,s),rim=smoothstep(.25-q,.25+q,s)*(1.-smoothstep(.29-q,.29+q,s)); b=mix(mix(vec3(.74,.62,.34),vec3(.16,.27,.25),rim),vec3(.13,.24,.24),star)*.9; }
      N=normalize(vec3(v*.18,1.)); vec3 r=reflect(V,N); float F=.04+.6*pow(1.-max(r.z,0.),4.); c=b; em=skyc*F*1.1+sunc*pow(max(dot(r,sun),0.),160.)*.8+b*vec3(1.,.8,.5)*night*.35; }
    else { float s=vn(vec2(l.x*9.+l.y*7.,l.z*5.-t*-6.)); a=clamp((.25+.6*s)*(1.-.35*clamp(l.z/5.,0.,1.)),0.,.85); c=vec3(.93,.96,.98); em=c*vec3(1.,.86,.62)*night*.5; }
    vec3 o=shadeit(c,N,ao)+c*street(w,N)+em; if(a<.02) discard; gl_FragColor=vec4(air(o,w),a); }` });
export const TIME = { value: 0 };
export const cast = () => { const m = flatShadow(); m.vertexShader = `uniform vec2 slope; varying float d; ${MOVE} void main(){ vec3 p=put(position); float b=at.z+position.x*size.x*size.w,h=max(0.,p.z-b); vec3 w=vec3(p.xy+slope*h,b+.03); d=length(w-eye); if(w.z>eye.z){ gl_Position=vec4(0.,0.,2.,1.); return; } w+=normalize(eye-w)*min(2.4,.03*d+.12); gl_Position=projectionMatrix*vec4(w,1.); }`; return m; };

// --- shapes, z up
export const sh = f => { const s = new Shape(); s.k = (i, v) => { for (let j = i * 4 + 3; j < s.t.length; j += 4) s.t[j] = v; return s; }; s.mark = (v, g) => { const i = s.p.length / 3; g(); return s.k(i, v); };
  s.turn = (pts, c, x = 0, y = 0, z = 0, seg = 14) => s.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg).rotateX(PI / 2), x, y, z, c); s.slab = (a, b, c, d, t) => { const u = b.map((v, i) => v - a[i]), v = d.map((q, i) => q - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, m = n.map(q => q / l); s.tri(a, b, c, m, m, m, t); s.tri(a, c, d, m, m, m, t); }; f(s); return s.done(); };
export const IRON = [.055, .07, .065], STONE = [.80, .74, .62], MARBLE = [.84, .80, .72], WHITE = [.90, .89, .85], GREEN = [.07, .20, .13], CONC = [.60, .59, .565];
export const lantern = (s, x, y, z) => { s.mark(2, () => s.turn([[.07, 0], [.15, .38], [0, .38]], [.95, .92, .82], x, y, z, 6)); s.turn([[.2, .36], [.17, .44], [.05, .58], [.02, .7], [0, .7]], IRON, x, y, z, 6); s.turn([[0, -.1], [.08, -.06], [.08, .02]], IRON, x, y, z, 6); };
export const KIT = {
  lamp: () => sh(s => { s.turn([[.24, 0], [.24, .12], [.17, .2], [.14, .7], [.09, .85], [.06, 1], [.045, 3.7], [.07, 3.75], [.04, 3.9], [.035, 4.45]], IRON, 0, 0, 0, 8); lantern(s, 0, 0, 4.5); for (const d of [-1, 1]) { s.bar([0, 0, 3.55], [d * .34, 0, 3.72], .045, IRON); s.bar([d * .34, 0, 3.72], [d * .6, 0, 3.95], .045, IRON); lantern(s, d * .6, 0, 4.0); } }),
  bench: () => sh(s => s.mark(5, () => { const n = 12, c = [.8, .84, .82], at = (i, j) => { const u = i / n * 2 - 1, a = j / 10 * PI, b = Math.sqrt(Math.max(0, 1 - u ** 4)), top = .34 + .46 * Math.exp(-(((u + .45) / .32) ** 2)) + .16 * Math.exp(-(((u - .75) / .22) ** 2)); return [u * 1.15, Math.cos(a) * .46 * b * (1 + .1 * Math.sin(u * 4)) + .1 * Math.sin(u * 3), Math.sin(a) ** .6 * top * b]; }; for (let i = 0; i < n; i++) for (let j = 0; j < 10; j++) s.slab(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), c); })),
};
// many copies of one shape: [x, y, z, angle, three scales, slope along it]
export const crowd = (fine, casts) => { const solid = THING({}), thin = THING({ transparent: true, depthWrite: false }), dark = cast(); return (g0, list, { mesh, shade = true, o = 1 } = {}) => { if (!list.length) return; const g = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'tint']) g.setAttribute(k, g0.attributes[k]); const at = new Float32Array(list.length * 4), sz = new Float32Array(list.length * 4); list.forEach((v, i) => { at.set([v[0], v[1], v[2], v[3] || 0], i * 4); sz.set([v[4] ?? 1, v[5] ?? 1, v[6] ?? 1, v[7] || 0], i * 4); }); g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('size', new THREE.InstancedBufferAttribute(sz, 4)); g.instanceCount = list.length;
    const a = new THREE.Mesh(g, mesh ? thin : solid); a.frustumCulled = false; a.renderOrder = o; fine.add(a); if (shade) { const b = new THREE.Mesh(g, dark); b.frustumCulled = false; b.renderOrder = -.5; casts.add(b); } return a; }; };
// take away the map's trees that stand where nothing may grow; each group of trees is looked at once
export const felled = (w, seen, near, bad) => { for (const c of w.cells) { if (seen.has(c)) continue; seen.add(c); if (!near(c)) continue; let hit = false; for (let i = 0; i < c.n; i++) if (c.at[i * 4 + 3] && bad(c.at[i * 4], c.at[i * 4 + 1])) { c.at[i * 4 + 3] = 0; c.kind[i * 2] = 0; hit = true; } if (hit) { for (const p of c.parts) p.mid.geometry.attributes.at.needsUpdate = p.mid.geometry.attributes.kind.needsUpdate = true; w.dirty = true; } } };
// the light of the lamps lies as high as this ground (see drape in night.js)
export const soil = (city, earth) => { city.soil ||= earth; if (city.nightly) city.nightly.sunk = true; };
