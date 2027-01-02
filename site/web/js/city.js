// Buildings: walls are GPU-expanded from edges, windows are drawn in the shader, roofs carry the photo.
import * as THREE from 'three';
import { tileData, tileBitmap, hasTile, grab, need, retry } from './packs.js';
import { ORIGIN, SHRINK, clamp } from './geo.js';

const GRID = 4, Z = 14, WORLD = 6378137 * Math.PI * 2, SIDE = WORLD / 2 ** Z * SHRINK;
const mx = ORIGIN[0] / 360 + .5, my = (1 - Math.asinh(Math.tan(ORIGIN[1] * Math.PI / 180)) / Math.PI) / 2;
// soft random spots for plaster and roofs, read from a small repeating picture because that is quicker than computing them
const grain = () => { const d = new Uint8Array(64 * 64 * 4); let k = 9; for (let i = 0; i < d.length; i += 4) { k = k * 16807 % 2147483647; d[i] = d[i + 1] = d[i + 2] = k / 2147483647 * 256; d[i + 3] = 255; } const t = new THREE.DataTexture(d, 64, 64); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
// shared by every tile
export const U = { sun: { value: new THREE.Vector3(0, 0, 1) }, sunc: { value: new THREE.Color() }, skyc: { value: new THREE.Color() }, gnd: { value: new THREE.Color() }, haze: { value: new THREE.Color() }, eye: { value: new THREE.Vector3() }, far: { value: 9000 }, night: { value: 0 }, lit: { value: .4 }, fronts: { value: 0 }, grain: { value: grain() }, shade: { value: .4 }, slope: { value: new THREE.Vector2() }, lampNear: { value: null }, lampWide: { value: null }, lampN: { value: new THREE.Vector4() }, lampW: { value: new THREE.Vector4() }, shops: { value: 0 } };
export const LIGHT = `uniform vec3 sun,sunc,skyc,gnd,haze,eye; uniform float far,night,lit;
  vec3 shadeit(vec3 c,vec3 n,float ao){ float d=max(dot(n,sun),0.); return c*(sunc*d+mix(gnd,skyc,n.z*.5+.5)*ao); }
  vec3 air(vec3 c,vec3 w){ float d=length(w-eye); return mix(c,haze,1.-exp(-pow(d/far,1.6))); }
  float h1(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
  float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
  uniform sampler2D lampNear,lampWide; uniform vec4 lampN,lampW; uniform float shops;
  vec3 lamps(vec2 p){ vec2 a=(p-lampN.xy)*lampN.z; float m=max(abs(a.x),abs(a.y)),k=smoothstep(.5,.42,m)*lampN.w; if(k>.999) return textureLod(lampNear,a+.5,0.).rgb; vec3 l=textureLod(lampWide,(p-lampW.xy)*lampW.z+.5,0.).rgb; return k>0.?mix(l,textureLod(lampNear,a+.5,0.).rgb,k):l; }
  // night.js draws the lamps into those maps: their light at a point in the world, on a surface that faces n. Nothing by day.
  vec3 street(vec3 w,vec3 n){ if(night<.05||lampW.w<.5) return vec3(0.);
    float side=1.-abs(n.z); vec3 a=lamps(w.xy+n.xy*2.5); float s=a.r+a.g, z=w.z-a.b*100./max(s,.004), v=z<0.?1.:1./(1.+z*z*.06);
    if(side>.5&&length(w-eye)>lampW.w) v*=.75; else if(side>.5){ vec3 b=lamps(w.xy-n.xy*5.); float t=b.r+b.g; v*=clamp(.42+1.7*(s-t)/(s+t+.02),.06,1.15); } else v*=n.z<0.?.3:1.;
    vec2 g=textureLod(lampWide,(w.xy-lampW.xy)*lampW.z+.5,4.).rg; vec3 glow=vec3(.050,.055,.066)+vec3(.62,.46,.30)*min(.27,(g.r+g.g)*.9);
    return ((a.r*vec3(1.,.63,.32)+a.g*vec3(1.,.83,.61))*v*1.5+glow*(.65+.35*n.z))*smoothstep(.3,.75,night); }
  // one window after dark: dark rooms, lamps of different warmth, a few television sets; shops close in the evening
  vec3 windowlight(float room,float flr,float seed,float kind,bool shop){ seed=floor(seed*255.+.5)/255.; float r=h3(vec3(room*3.+1.,flr*5.+2.,seed*131.)), q=h3(vec3(room*7.+3.,flr*11.+5.,seed*57.)), home=.45+1.1*h1(seed*613.); if(shop) return step(1.-shops*(.25+.75*h1(seed*19.)),h1(room*3.+seed*71.))*mix(vec3(1.,.74,.44),vec3(.86,.90,.90),step(.7,h1(room*5.+seed*37.)))*night*(.42+.42*q);
    if(kind==1.) home=mix(.25,1.5,h1(flr*3.+seed*211.)); float on=step(1.-min(.9,lit*home),r); vec3 c=q<.52?vec3(1.,.70,.38):q<.74?vec3(1.,.80,.56):q<.88?vec3(.93,.91,.82):q<.95?vec3(1.,.52,.26):vec3(.44,.54,.78); return c*on*(.34+.62*fract(q*13.7))*night; }
  vec3 windowmean(float kind){ return vec3(1.,.74,.45)*lit*.60*night; }`;

// Walls. Every building has a style by district (see styleOf), and its bays, floors, windows, shutters, shops and doors follow from that and from its own number.
// fronts.js puts real balconies and awnings on the same bays, so plan() below repeats the first lines of the shader: change them together.
const WALLV = `attribute vec4 edge; attribute vec2 lift; attribute vec4 tone; attribute vec2 info; attribute float foot; uniform vec2 org;   // foot: how far the street in front lies above the lowest corner (streets.js)
  varying vec3 w,n,col; varying vec4 q; flat varying vec3 k;
  void main(){ vec2 a=edge.xy*.1,b=edge.zw*.1; float H=lift.y*.1,base=lift.x*.1,l=length(b-a); vec2 d=(b-a)/max(l,.01);
    vec2 p=mix(a,b,position.x); float z=position.y>.5?H:-(info.x==6.?0.:3.); w=vec3(p+org,base+z); n=vec3(d.y,-d.x,0.); col=tone.rgb; q=vec4(position.x*l,z-foot,l,H-foot); k=vec3(info.x,tone.a,info.y);
    gl_Position=projectionMatrix*vec4(w,1.); }`;
const NOISE = `uniform sampler2D grain; float n2(vec2 p){ return texture2D(grain,(p+.5)/64.).r; }`;
const WALLF = LIGHT + NOISE + `uniform float fronts; varying vec3 w,n,col; varying vec4 q; flat varying vec3 k;
  float span(float x,float a,float b,float f){ return smoothstep(a-f,a+f,x)*(1.-smoothstep(b-f,b+f,x)); }
  void main(){
    float kind=floor(k.x+.5),sb=floor(k.y*255.+.5),code=floor(k.z+.5),st=mod(code,8.),U=q.x,V=q.y,L=q.z,H=q.w; bool yard=code>7.5; vec3 c=col,N=normalize(n),em=vec3(0.); bool inside=!gl_FrontFacing; if(inside) N=-N;
    float seam=9.; if(st==4.||st==2.){ float m=floor(L/(st==4.?8.5:9.5)+.3); if(m>1.){ float hw=L/m,hi=floor(U/hw); U-=hi*hw; L=hw; sb=mod(sb+hi*37.,256.); c*=mix(vec3(1.),st==4.?vec3(1.03,.97,.88):vec3(1.04,.94,.84),h1(sb*.71)*.9)*(.93+.1*h1(sb*.37)); seam=min(U,L-U); } }
    float s=sb/255.,v=h1(sb*.61+3.), fh=st==1.?3.7:st==5.?3.5:3.15, bay=st==0.?3.1+s*1.3:st==1.?2.4+s*1.3:st==2.?3.+s*.7:st==3.?3.5+s:st==5.?(v<.5?1.5:3.):3.4;
    float nf=max(1.,floor((H-.9)/fh+.45)); fh=(H-.9)/nf; float nb=floor(L/bay+.001),wn=L/max(nb,1.),ci=clamp(floor(U/wn),0.,max(nb-1.,0.)),fi=floor(V/fh),X=(fract(U/wn)-.5)*wn,Y=V-fi*fh,cl=min(ci,nb-1.-ci); vec2 px=vec2(fwidth(q.x),fwidth(q.y))*.8+.002; float P=max(px.x,px.y),blur=smoothstep(.30,1.1,P),fine=1.-smoothstep(.03,.10,P);
    float r=h3(vec3(ci,fi,sb)),r2=h3(vec3(ci+31.,fi+7.,sb)),ao=mix(.55,1.,smoothstep(-.5,5.,V));
    if(kind==3.) c=mix(vec3(.16,.43,.78),vec3(.97,.97,.95),smoothstep(1.45,1.6,V+sin(U*.7+s*40.)*.12));           // Oudayas: blue below, white above
    if(kind<5.&&blur<1.){ float g=n2(vec2(U,V)*.45+s*50.)*.6+n2(vec2(U*2.6,V*1.7)+s*9.)*.4; c*=1.+(g-.5)*.13*(1.-blur); c*=1.-.10*smoothstep(.35,.95,n2(vec2(U*2.2+s*70.,V*.22)))*smoothstep(H-4.5,H,V)*(1.-blur); c=mix(c,c*vec3(.80,.76,.70),smoothstep(1.1,0.,V+n2(vec2(U*.8,s*30.))*.6)*.55); }   // plaster, streaks under the edge, dirt at the foot
    vec3 accent=v<.25?vec3(.70,.42,.30):v<.45?vec3(.78,.62,.42):v<.62?vec3(.52,.55,.57):v<.8?vec3(.93,.92,.88):vec3(.60,.33,.27); float open=step(1.,nb)*step(1.5,L)*step(0.,V)*step(V,nf*fh)*(inside?0.:1.); if(kind==5.||kind==6.) open=0.;
    float balc=(st==0.||st==1.)&&fi>.5&&!yard&&nb>.5?step(h1(cl*7.+sb*.37),st==0.?.55:.42):0., above=(st==0.||st==1.)&&!yard&&fi<nf-1.5&&nb>.5?step(h1(cl*7.+sb*.37),st==0.?.55:.42):0.;
    if(kind==5.) c*=.93+.07*sin(U*5.)*(1.-blur);
    else if(kind<2.&&!inside){                                                                                      // bands, corner stones and painted bays
      if(st==0.){ if(v>.3&&v<.75&&fi>.5) c=mix(c,accent,balc*.8*step(abs(X),wn*.5)); if(s>.4) c=mix(c,mix(c,vec3(.95,.94,.90),.7),span(Y,0.,.28,px.y)*step(.5,fi)); }
      if(st==1.){ c=mix(c,vec3(.98,.97,.93),max(span(Y,0.,.20,px.y)*step(.5,fi)*step(fi,1.5),span(V,H-1.25,H-.95,px.y))*.8); c*=1.-.22*(span(V,H-1.33,H-1.25,px.y)+span(Y,fh-.10,fh,px.y)*step(fi,.5)); c*=1.-.10*step(V,fh)*(1.-smoothstep(.02,.02+px.y,abs(fract(V/.55)-.5)*.55))*(1.-blur); }
      if(st==2.&&fi<.5&&v>.4) c=mix(c,accent,.45*step(V,1.1)); if(st==3.&&v>.5) c=mix(c,vec3(.66,.56,.44)*(.85+.3*h3(vec3(floor(U*1.8+floor(V*2.8)*.5),floor(V*2.8),s))),.75*step(V,.95)*(1.-blur)); }
    if(st==4.&&kind==4.&&v>.45) c=mix(c,v<.62?vec3(.42,.60,.76):v<.8?vec3(.80,.66,.44):vec3(.62,.44,.34),.75*(1.-smoothstep(1.15,1.2+px.y,V)));
    c*=1.-.35*(1.-smoothstep(.03,.05+px.x,seam))*(1.-blur);
    if(open>0.){
      float hx=.62,y0=.95,y1=2.3,keep=1.,arch=0.; float job=0.;                                                    // job: 0 window, 1 French window, 2 shop, 3 door, 4 garage, 5 loggia, 6 glass wall
      bool low=fi<.5; float street=yard?0.:1.;
      if(st==0.){ hx=v>.66?wn*.36:v>.33?.8:.62; if(balc>.5){ job=v<.33?5.:1.; hx=job==5.?wn*.43:.95; y0=.12; y1=2.45; } keep=step(.06,r); if(low&&!yard){ if(H>9.&&h1(sb*.91)>.25){ job=2.; hx=wn*.42; y0=0.; y1=2.45; keep=1.; } else if(cl==floor((nb-1.)*.5)&&ci==cl){ job=3.; hx=.8; y0=0.; y1=2.4; keep=1.; } } }
      else if(st==1.){ hx=h1(sb*1.3)<.3?.72:.52; y0=balc>.5||v>.6?.15:.75; y1=2.75; job=y0<.5?1.:0.; keep=1.; if(low&&!yard){ if(H>11.&&v>.45){ job=2.; arch=v>.7?1.:0.; hx=wn*.38; y0=0.; y1=3.1; } else if(ci==floor(nb*.5)){ job=3.; arch=1.; hx=.75; y0=0.; y1=2.9; } } }
      else if(st==2.){ hx=.5+.2*s; y0=1.; y1=2.2; keep=step(.22,r); if(low){ float d=h1(ci*3.+sb*.53); if(!yard&&d<.38){ job=4.; hx=min(1.3,wn*.42); y0=0.; y1=2.4; keep=1.; } else if(!yard&&(d<.62||nb<1.5)){ job=3.; hx=.5; y0=0.; y1=2.15; keep=1.; } } }
      else if(st==3.){ hx=min(1.05,wn*.33); y0=.85; y1=2.3; keep=step(.18,r); if(low&&!yard){ float d=h1(ci*3.+sb*.53); if(d<.22){ job=1.; hx=1.3; y0=.1; y1=2.4; keep=1.; } else if(d<.36){ job=3.; hx=.6; y0=0.; y1=2.3; keep=1.; } } else if(r2<.3){ job=1.; y0=.1; } }
      else if(st==5.){ job=6.; hx=wn*.5-(v<.5?.05:.22); y0=v<.5?.55:.85; y1=v<.5?3.35:2.75; if(low&&!yard){ y0=.1; y1=3.1; } }
      else { hx=.38; y0=1.35; y1=2.3; keep=step(.46,r); if(low){ keep=step(.84,r); y0=1.6; if(ci==floor(h1(sb*1.7)*nb)&&!yard){ job=3.; hx=.55; y0=0.; y1=2.2; arch=step(.5,v); keep=1.; } } if(low&&!yard&&kind==4.&&h1(sb*2.9)<.3&&ci!=floor(h1(sb*1.7)*nb)){ job=2.; hx=min(1.15,wn*.4); y0=.25; y1=2.3; keep=1.; arch=0.; } if(yard){ hx=.7; y0=.1; arch=1.; keep=1.; } if(kind==2.){ hx=.48; y0=.8; y1=2.7; arch=1.; job=0.; keep=step(.35,r); } }
      hx=min(hx,wn*.46); y1=min(y1,fh-.22); float top=y1-(arch>.5?hx-sqrt(max(0.,hx*hx-X*X)):0.),win=span(X,-hx,hx,px.x)*span(Y,y0,top,px.y)*keep, m=.13,rim=span(X,-hx-m,hx+m,px.x)*span(Y,y0-(y0>.3?m:0.),top+m,px.y)*keep-win, mean=2.*hx*(y1-y0)/(wn*fh)*(st==2.?.75:st==4.||kind==3.?.32:kind==2.?.6:.92); vec2 z=vec2(X/hx,(Y-y0)/(y1-y0)); bool shop=job==2.;
      // frame, sill with its dirt, folding shutters
      vec3 wood=v<.3?vec3(.18,.38,.30):v<.5?vec3(.42,.26,.16):v<.7?vec3(.30,.47,.64):vec3(.55,.52,.47), trim=st==1.?vec3(.97,.96,.92):st==2.?mix(c,accent,.6):st==3.?vec3(.95,.93,.88):mix(c*.86,vec3(.95),.35);
      c=mix(c,trim,max(rim,0.)*(st==0.&&s<.5?.35:.85)*(1.-blur)); if(y0>.3) c*=1.-.20*span(X,-hx,hx,.1)*span(Y,y0-.75,y0-m,.12)*keep*(1.-blur)*step(kind,1.5);
      if(st==1.&&job<1.5&&hx<.6&&h1(sb*2.3)>.25){ float f=span(abs(X),hx+.03,hx*1.9,px.x)*span(Y,y0,y1,px.y); vec3 lv=wood*(.82+.3*step(.5,fract(Y*9.))*fine); c=mix(c,lv,f*(1.-blur)); mean+=.0; }
      // what is seen in the opening
      vec3 R=reflect(normalize(w-eye),N); vec3 glass=mix(vec3(.07,.09,.11),skyc*.80,.18+.55*pow(1.-abs(R.z),2.)*(.6+.8*h1(ci*3.+fi*11.+sb))); vec3 pane=glass; float lit1=1.;
      if(job<1.5||job==5.){ float cur=step(r2,.42)*step(abs(abs(z.x)-.75),.27); pane=mix(pane,vec3(.62,.60,.56),cur*.55); float bars=max(1.-smoothstep(.03,.03+px.x,abs(X)),max(1.-smoothstep(.05,.05+px.x,hx-abs(X)),1.-smoothstep(.05,.05+px.y,min(top-Y,Y-y0)))); if(job==5.) bars=max(bars,1.-smoothstep(.04,.04+px.x,abs(abs(X)-hx*.5))); pane=mix(pane,st==1.?vec3(.90,.89,.85):s>.55?vec3(.86,.86,.84):vec3(.30,.24,.20),bars*(1.-blur));
        if(st==0.||st==3.){ float d=h3(vec3(ci,fi+3.,sb+9.)); float drop=d<.22?1.:d<.5?.25+d:0.; float cov=step(1.-drop,z.y); pane=mix(pane,(s<.6?vec3(.80,.78,.72):vec3(.58,.50,.42))*(.88+.14*step(.5,fract(Y*11.))*fine+.07*(1.-fine)),cov); lit1=1.-cov*.85; }
        if(st==2.||st==4.&&kind==4.){ float g=max(1.-smoothstep(.018,.018+px.x,abs(fract(X*6.5)-.5)/6.5),1.-smoothstep(.018,.018+px.y,abs(fract(Y*2.6)-.5)/2.6)); pane=mix(pane,vec3(.13,.12,.11),g*fine*.9); } if(kind==3.) pane=mix(vec3(.10,.28,.55),pane,.25); }
      else if(job==6.){ pane=mix(glass*vec3(.85,1.,1.08),skyc*.9,.15*h1(ci*5.+fi*3.+sb)); pane=mix(pane,vec3(.66,.66,.64),(r2<.3?.5:.0)*step(1.-r2*2.,z.y)); }
      else if(shop){ float shut=step(h1(ci*5.+sb*.77),st<4.?.16:.34); pane=mix(vec3(.13,.11,.10)+vec3(.26,.22,.17)*h3(vec3(floor(X*2.4),floor(Y*2.2),ci+sb))*step(Y,1.9),glass,.35); if(st<4.){                       // a shop window: light walls, shelves of goods, a low wall under the glass and a door in the middle
          float sk=h1(ci*9.+sb*.43),door=step(abs(X),hx*.34); vec2 g=vec2(X*(2.6+2.*sk),Y*2.3),gi=floor(g),gf=fract(g); float hh=h3(vec3(gi,ci+sb)); vec3 inside_=mix(vec3(1.05,.92,.74),vec3(1.15,1.10,1.0),sk)*mix(.55,1.05,smoothstep(0.,2.3,Y)), good=mix(vec3(.55)+.40*cos(6.283*(hh*.55+sk+vec3(0.,.12,.25))),vec3(.80,.74,.64),.35);
          float there=step(.22,hh)*step(.10,gf.x)*step(gf.x,.90)*step(.10,gf.y)*step(gf.y,.45+.45*h1(hh*91.))*step(.5,Y)*step(Y,2.2)*(1.-door*.75); inside_=mix(inside_,good,there*fine); inside_*=1.-.45*(1.-smoothstep(.02,.05,abs(gf.y-.05)))*fine*(1.-door); pane=mix(inside_*1.35,glass,.16); pane=mix(pane,c*.62,(1.-door)*(1.-smoothstep(.42,.42+px.y,Y))); }
        if(st==4.){ float t=h3(vec3(floor(X*2.2),floor(Y*1.3+h1(floor(X*2.2)+sb)),ci+sb)); pane=mix(vec3(.10,.07,.05),t<.25?vec3(.58,.16,.12):t<.42?vec3(.80,.55,.20):t<.56?vec3(.16,.30,.48):t<.7?vec3(.70,.60,.44):t<.8?vec3(.22,.40,.28):vec3(.14,.10,.08),.8); } pane=mix(pane,vec3(.16,.16,.16),1.-smoothstep(.04,.04+px.x,abs(abs(X)-hx*.34))); pane=mix(pane,mix(vec3(.55,.56,.57),vec3(.30,.42,.55),step(.6,r2))*(.86+.16*step(.5,fract(Y*7.))*fine),shut); lit1=1.-shut*.9; }
      else { vec3 d=job==4.?mix(vec3(.45,.47,.48),vec3(.34,.42,.48),step(.5,r2)):kind==4.||st==4.?(v<.4?vec3(.38,.24,.14):v<.7?vec3(.20,.38,.34):vec3(.22,.40,.62)):wood*.9; float p=job==4.?.85+.18*step(.5,fract(Y*5.))*fine:1.-.25*fine*(1.-smoothstep(.03,.05,min(abs(abs(z.x)-.5),abs(fract(z.y*3.)-.5)*.35))); pane=d*p; pane=mix(pane,d*.4,(1.-smoothstep(.02,.02+px.x,abs(X)))*(1.-blur)); lit1=.12; if(kind==3.) pane=vec3(.12,.34,.60); }
      // depth of the opening: the lintel and the side throw a shadow into it
      float lean=clamp(-dot(sun.xy,vec2(-N.y,N.x))*3.,-1.,1.),dp=job==5.?.9:.22; float sh=max(1.-smoothstep(dp*.7,dp,top-Y),1.-smoothstep(dp*.4,dp*.6,lean>0.?hx+X:hx-X)*1.); pane*=1.-.5*sh*(job==6.?.3:1.)*(1.-blur); if(job==5.) pane*=.72;
      vec3 far=mix(c,job==6.?pane:glass*.7+.08,min(1.,mean)); c=mix(mix(c,pane,win),far,blur);
      if(shop&&arch<.5&&st<4.){ float g=span(Y,2.55,3.05,px.y)*span(X,-wn*.47,wn*.47,px.x); float sr=h1(ci*3.+sb); vec3 sg=sr<.16?vec3(.70,.16,.14):sr<.32?vec3(.12,.36,.26):sr<.48?vec3(.14,.28,.52):sr<.58?vec3(.88,.66,.20):sr<.68?vec3(.34,.22,.16):vec3(.92,.91,.87); float wr=step(.45,h3(vec3(floor(X*4.),ci,sb)))*span(Y,2.68,2.92,px.y)*step(abs(X),wn*.3); sg=mix(sg,dot(sg,vec3(.33))>.6?vec3(.15,.2,.4):vec3(.96),wr*fine); c=mix(c,sg,g*(1.-blur)*.95); }
      if(balc>.5&&length(w-eye)>fronts){ float g=span(X,-hx-.35,hx+.35,px.x)*span(Y,-.1,1.,px.y); vec3 bc=st==1.?mix(c,vec3(.14,.14,.15),.55):mix(c,vec3(.93,.91,.86),.8); c=mix(c,bc*(.92),g*(1.-blur)*.96); }                                      // balconies, seen from far
      if(above>.5&&fi>-.5) c*=1.-.32*span(X,-hx-.4,hx+.4,.15)*smoothstep(fh-.9,fh,Y)*(1.-blur);
      float work=st==5.?1.:0.; em=mix(windowlight(ci,fi,s,work,shop)*(.72+.42*clamp(z.y,0.,1.))*win*lit1,windowmean(work)*1.6*mean,blur);
    }
    if(V>H-.75&&kind!=6.) c*=1.05;
    vec3 o=shadeit(c,N,inside?.55:ao)+c*street(w,N)*(inside?.4:mix(.8,1.,ao))+em; gl_FragColor=vec4(air(o,w),1.); }`;
// the same bays and floors for fronts.js: houses along a wall, and in each the bays that carry a balcony
const r1 = p => { p = p * .1031 % 1; p *= p + 33.33; p *= p + p; return p % 1; };
export function plan(st, sb, L, H) {
  const out = [], m = st === 4 || st === 2 ? Math.max(1, Math.floor(L / (st === 4 ? 8.5 : 9.5) + .3)) : 1, l = L / m;
  for (let i = 0; i < m; i++) { const b = (sb + i * 37 * (m > 1)) % 256, s = b / 255, v = r1(b * .61 + 3), fh = st === 1 ? 3.7 : st === 5 ? 3.5 : 3.15, bay = st === 0 ? 3.1 + s * 1.3 : st === 1 ? 2.4 + s * 1.3 : st === 2 ? 3 + s * .7 : st === 3 ? 3.5 + s : st === 5 ? (v < .5 ? 1.5 : 3) : 3.4, nb = Math.floor(l / bay + .001), nf = Math.max(1, Math.floor((H - .9) / fh + .45)); out.push({ at: i * l, l, s, v, sb: b, fh: (H - .9) / nf, nb, wn: l / Math.max(nb, 1), nf, shops: st === 0 && H > 9 && r1(b * .91) > .25 || st === 1 && H > 11 && v > .45 || st === 4 && r1(b * 2.9) < .3, bal: c => (st === 0 || st === 1) && r1(Math.min(c, nb - 1 - c) * 7 + b * .37) <= (st === 0 ? .55 : .42) }); }
  return out;
}

// roofs: one clean colour each, taken from the photo at the middle of the roof, with the joints and stains of the usual Rabat coverings drawn on top
const ROOFV = `attribute vec4 spot,mid; uniform vec2 org; uniform float side,has; uniform sampler2D photo; varying vec3 w; varying vec2 g; flat varying vec3 tint; flat varying vec3 sort; flat varying float plot;
  float r1(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
  void main(){ vec3 p=spot.xyz*.1; w=vec3(p.xy+org,p.z); vec2 o=p.xy-mid.xy*.1; float a=mid.w*.001,many=step(7.5,mid.z),k=mid.z-8.*many,s=spot.w*.01,r=r1(s*71.3+mid.x*.37+mid.y*.11); g=vec2(cos(a)*o.x+sin(a)*o.y,cos(a)*o.y-sin(a)*o.x);
    vec3 f=vec3(.74,.70,.64); if(has>.5) f=textureLod(photo,mid.xy*.1/side+.5,max(0.,log2(float(textureSize(photo,0).x)/256.))).rgb; float l=dot(f,vec3(.3,.55,.15)),red=f.r-f.b,t;
    if(k==5.) t=5.; else if(k==2.) t=r<.6?0.:1.; else if(k==1.) t=r<.25?4.:r<.45?1.:r<.8?0.:3.; else if(k==4.||k==3.) t=r<.56?0.:r<.72?3.:r<.88?1.:2.; else t=r+clamp(red*.8,-.1,.16)>.90?2.:r<.42?0.:r<.55?1.:r<.76?3.:4.;
    vec3 c=t==0.?vec3(.95,.92,.85):t==1.?vec3(.77,.73,.66):t==2.?vec3(.78,.59,.48):t==3.?vec3(.89,.79,.65):t==4.?vec3(.82,.81,.79):r<.5?vec3(.80,.81,.81):r<.75?vec3(.62,.66,.70):vec3(.70,.58,.50);
    c*=mix(.80,1.08,smoothstep(.15,.85,l))*(.95+.1*r1(r*91.)); tint=mix(c,mix(vec3(l),f,.5),.16)*vec3(1.03,1.,.94); sort=vec3(t,r,s); plot=many>.5?10.+floor(s*100.+.5)*.03:0.; gl_Position=projectionMatrix*vec4(w,1.); }`;
const ROOFF = LIGHT + NOISE + `varying vec3 w; varying vec2 g; flat varying vec3 tint; flat varying vec3 sort; flat varying float plot;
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

// The sun throws every wall and roof flat onto the ground; the stencil keeps overlaps from getting darker. Seen from below (on foot, next to higher ground) such a sheet would hang in the sky, so it is left out.
const LIFT = `vec4 nearer(vec3 w){ if(w.z>eye.z) return vec4(0.,0.,2.,1.); w+=normalize(eye-w)*min(2.4,.02*length(eye-w)+.5); return projectionMatrix*vec4(w,1.); }`;
const SHW = `attribute vec4 edge; attribute vec2 lift; uniform vec2 org,slope; uniform vec3 eye; varying float d; ${LIFT} void main(){ vec2 p=mix(edge.xy,edge.zw,position.x)*.1+org; float H=lift.y*.1*position.y; vec3 w=vec3(p+slope*H,lift.x*.1+.25); d=length(w-eye); gl_Position=nearer(w); }`;
const SHR = `attribute vec4 spot; attribute vec2 low; uniform vec2 org,slope; uniform vec3 eye; varying float d; ${LIFT} void main(){ vec3 p=vec3(spot.xyz)*.1; vec3 w=vec3(p.xy+org+slope*(p.z-low.x*.1),low.x*.1+.25); d=length(w-eye); gl_Position=nearer(w); }`;
const SHF = `uniform float shade; varying float d; void main(){ gl_FragColor=vec4(.03,.05,.10,shade*(1.-smoothstep(1500.,3200.,d))); }`;
const sten = { transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 0, stencilFunc: THREE.EqualStencilFunc, stencilZPass: THREE.IncrementWrapStencilOp };
export const flatShadow = () => new THREE.ShaderMaterial({ ...sten, uniforms: { ...U, base: { value: 0 } }, vertexShader: `uniform vec2 slope; uniform vec3 eye; uniform float base; varying float d; ${LIFT}
  #ifdef FALL
  uniform vec2 at; uniform float fall[6]; float land(vec2 w){ float u=dot(w-at,vec2(fall[0],fall[1]))+5.,l=max(-u,0.),r=max(u,0.); return l*fall[2]+l*l*fall[3]-min(r,55.)*fall[4]-max(r-55.,0.)*fall[5]+.35; }
  #else
  float land(vec2 w){ return 0.; }
  #endif
  void main(){ vec4 p=vec4(position,1.);
  #ifdef USE_INSTANCING
  p=instanceMatrix*p;
  #endif
  p=modelMatrix*p; float h=max(0.,p.z-base-land(p.xy)); h=max(0.,p.z-base-land(p.xy+slope*h)); vec3 w=vec3(p.xy+slope*h,0.); w.z=base+.3+land(w.xy); d=length(w-eye); gl_Position=nearer(w); }`, fragmentShader: SHF });

// wall colours: Rabat is mostly white, cream and pale ochre
const TOWER = [[224, 226, 226], [206, 198, 184], [236, 232, 222], [188, 196, 202]], PAINTS = [
  [[244, 240, 230], [238, 231, 215], [249, 247, 241], [236, 222, 196], [240, 226, 205], [236, 236, 232], [226, 204, 178], [247, 243, 232], [231, 214, 190], [222, 190, 164]],   // newer flats
  [[250, 249, 245], [247, 244, 235], [244, 240, 228], [251, 250, 247], [238, 226, 200], [246, 240, 226], [234, 214, 184], [249, 246, 238]],                                                                         // white town centre
  [[240, 226, 200], [246, 240, 226], [232, 206, 166], [226, 188, 158], [248, 246, 240], [238, 214, 178], [220, 176, 146], [244, 232, 206], [214, 196, 170]],                       // narrow family houses
  [[248, 246, 240], [244, 238, 226], [250, 250, 248], [238, 226, 206], [232, 214, 194]],                                                                                            // villas
  [[250, 249, 245], [246, 241, 229], [240, 230, 208], [249, 246, 238]]];                                                                                                               // medina
// Districts, as longitude and latitude. They choose the style of the ordinary houses; the houses themselves are invented.
// 0 newer flats (Agdal, and tall houses anywhere), 1 white town centre of the 1920s to 1950s, 2 narrow family houses, 3 villas, 4 medina, 5 offices
const AREAS = [[1, [[-6.8445, 34.0225], [-6.8420, 34.0215], [-6.8268, 34.0262], [-6.8215, 34.0262], [-6.8130, 34.0165], [-6.8205, 34.0085], [-6.8330, 34.0110], [-6.8430, 34.0125], [-6.8480, 34.0180]]], [2, [[-6.8443, 34.0285], [-6.8480, 34.0180], [-6.8560, 34.0070], [-6.8640, 33.9950], [-6.8830, 33.9720], [-6.9150, 33.9750], [-6.8900, 34.0050], [-6.8560, 34.0300]]], [0, [[-6.8430, 34.0125], [-6.8380, 33.9990], [-6.8480, 33.9860], [-6.8640, 33.9950], [-6.8560, 34.0070]]], [2, [[-6.8205, 34.0050], [-6.8150, 34.0010], [-6.8170, 33.9860], [-6.8020, 33.9760], [-6.7900, 33.9950], [-6.8080, 34.0080]]], [2, [[-6.8330, 34.0560], [-6.8250, 34.0310], [-6.8060, 34.0230], [-6.7900, 34.0050], [-6.7300, 34.0100], [-6.7300, 34.0900], [-6.8000, 34.0900]]]].map(([s, p]) => [s, p.map(([a, b]) => [(a - ORIGIN[0]) * 111320 * SHRINK, (b - ORIGIN[1]) * 110940])]);
// Long low buildings (kind 5) get ribbed metal only where OpenStreetMap maps industrial land (ODbL, December 2026): their middles in metres. All others are plastered, with windows and a flat roof.
// The ones in the palace quarter stay plain volumes (kind 6): nothing about them is invented.
const WORKS = '-15047,-15213 -14971,-14427 -14966,-15134 -14953,-15381 -14910,-15338 -14905,-15471 -14815,-15375 -14755,-14741 -14705,-15519 -14688,-15056 -14673,-15413 -14636,-15472 -14572,-15724 -14542,-15053 -14498,-15560 -14483,-15666 -14447,-15629 -14304,-15594 -14289,-15415 -14233,-15695 -14198,-15550 -14088,-15541 -12165,-13472 -12014,-14077 -11747,-15693 -10474,-13411 -10453,-13598 -10421,-13365 -10362,-14083 -10350,-13716 -10191,-13392 -10023,-13311 -10018,-13764 -10004,-13595 -9116,-11615 -8994,-11719 1966,3795 2043,3423 2128,-3795 2181,-3809 2186,-3322 2246,3826 2291,3794 2381,3949 2404,-3810 2487,-3571 2552,-3542 2614,269 2672,312 2746,248 2749,320 2898,-407 2982,-147 3006,-309 3051,-211 3148,-273 3202,-74 3248,3763 3251,3946 3269,-355 3307,3222 3368,-310 3375,4116 3431,4013 3475,4074 3511,4106 3580,4174 3606,-1173 3614,4135 3674,4307 3703,894 3736,4395 3772,4536 4343,1131 4802,-9575 5140,1439 5306,1620 5456,1485 5475,1566 5550,1596 5672,1392 5683,1584 6536,699 6630,909 6745,5516 7224,6159 7469,6006 8137,10818 8226,10939 9509,989 9553,932 9596,893 9694,820 10069,-3327 10267,-3817 10343,-3741 10621,-3459'.split(' ').map(p => p.split(',').map(Number)), QUIET = [-800, -2000, 60, -930];
const large = (x, y) => WORKS.some(p => Math.hypot(p[0] - x, p[1] - y) < 12) ? 5 : x > QUIET[0] && x < QUIET[2] && y > QUIET[1] && y < QUIET[3] ? 6 : 1;
const styleOf = (kind, x, y, h, area, seed) => {
  if (kind === 4 || kind === 3 || kind === 2) return 4; let st = -1;
  for (const [s, p] of AREAS) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; if (c) { st = s; break; } }
  if (kind === 1 && h < 11 && area > 2000) return st === 1 ? 1 : 0; if (kind === 1) return st === 1 && h < 34 && seed < .8 ? 1 : area < 2600 && seed < .6 ? 0 : 5;
  if (st === 0) return h < 8 ? 3 : 0; if (st === 1) return h < 6.5 ? 3 : 1; if (st === 2) return h > 14 ? 0 : 2; return h > 11 ? 0 : 3;
};
const QUAD = new THREE.BufferGeometry(); QUAD.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0], 3)); QUAD.setIndex([0, 1, 2, 2, 1, 3]);

// middle of an outline and the direction of its longest side
const heart = (V, v, n) => { let A = 0, x = 0, y = 0, l = 0, d = 0; const ox = V[v * 2], oy = V[v * 2 + 1]; for (let i = 0; i < n; i++) { const a = (v + i) * 2, b = (v + (i + 1) % n) * 2, px = V[a] - ox, py = V[a + 1] - oy, qx = V[b] - ox, qy = V[b + 1] - oy, c = px * qy - qx * py, m = Math.hypot(qx - px, qy - py); A += c; x += c * (px + qx) / 3; y += c * (py + qy) / 3; if (m > l) { l = m; d = Math.atan2(qy - py, qx - px); } } return A ? [ox + x / A, oy + y / A, d * 1000, A / 200] : [ox, oy, 0, 0]; };

// houses for the gaps in the medinas of Rabat and Salé, made by build/medina.py and build/sale.py from the photo: [kind, ground, height] and one ring each
const MORE = { '14/7880/6543': 'medina', '14/7881/6543': 'medina', '14/7881/6542': 'sale' }, more = {};
async function infill(id, city) {
  const f = MORE[id]; more[f] ||= grab(`guide/${f}.txt`).then(r => r.text()).then(s => { const [ids, data] = s.trim().split('\n'), b = Uint8Array.from(atob(data), c => c.charCodeAt(0)), out = {}; let i = 0; const get = () => { let n = 0, s = 0, v; do { v = b[i++]; n |= (v & 127) << s; s += 7; } while (v > 127); return n & 1 ? -(n + 1) / 2 : n / 2; };
    for (const k of ids.split(' ')) { const B = [], R = [], V = []; for (let n = get(); n--;) { B.push(1, 4, get(), get(), 4); const m = get(); R.push(m); let x = 0, y = 0; for (let j = 0; j < m; j++) V.push(x += get(), y += get()); } out[k] = { B, R, V }; } return out; }).catch(() => { more[f] = null; const url = `guide/${f}.txt`; retry(url, () => need(url, () => { for (const [k, t] of city.tiles) if (MORE[k] === f && t.g) { city.drop(t); city.tiles.delete(k); } })); return {}; });   // without them the quarter stands with gaps; asked for again, its houses are built anew
  return (await more[f])[id];
}
export class City {
  constructor(quality) {
    this.q = quality; this.root = new THREE.Group(); this.tiles = new Map(); this.busy = 0; this.visible = true; this.shadows = true;
    const m = (vertexShader, fragmentShader, o = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: {}, ...o });
    this.mats = o => { const uni = { ...U, org: { value: new THREE.Vector2(...o) }, side: { value: SIDE }, photo: { value: null }, has: { value: 0 } }; return { wall: m(WALLV, WALLF, { uniforms: uni, side: THREE.DoubleSide, ...MARK(0) }), roof: m(ROOFV, ROOFF, { uniforms: uni, ...MARK(64) }), sw: m(SHW, SHF, { uniforms: uni, ...sten }), sr: m(SHR, SHF, { uniforms: uni, ...sten }), uni }; };
  }
  // are the houses within r metres of a spot there? Walk mode asks before it looks for free ground
  ready(x, y, r = 90) { if (!this.visible) return true; for (const i of [-r, r]) for (const j of [-r, r]) { const id = `${Z}/${Math.floor((x + i) / SIDE + mx * 2 ** Z)}/${Math.floor(my * 2 ** Z - (y + j) / SIDE)}`; if (hasTile('b3', id) && !this.tiles.get(id)?.g) return false; } return true; }
  // which tiles are wanted, nearest first
  update(eye, frustum) {
    this.root.visible = this.visible; if (!this.visible) return; const want = [], R = this.q.reach, cx = Math.floor((eye.x / (SIDE / SHRINK) / SHRINK + mx * 2 ** Z)), cy = Math.floor(my * 2 ** Z - eye.y / SIDE), n = Math.ceil(R / SIDE);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const x = cx + i, y = cy + j, id = `${Z}/${x}/${y}`; if (!hasTile('b3', id)) continue; const ox = (x + .5 - mx * 2 ** Z) * SIDE, oy = (my * 2 ** Z - y - .5) * SIDE, d = Math.hypot(Math.max(0, Math.abs(ox - eye.x) - SIDE / 2), Math.max(0, Math.abs(oy - eye.y) - SIDE / 2), Math.max(0, eye.z - 60)); if (d < R) want.push([d, id, x, y]); }
    want.sort((a, b) => a[0] - b[0]);
    for (const t of this.tiles.values()) t.d = 1e9;
    for (const [d, id, x, y] of want) { const t = this.tiles.get(id); if (t) t.d = d; else if (this.busy < 3) { this.busy++; const e = { d }; this.tiles.set(id, e); this.build(e, id, x, y).catch(() => this.tiles.delete(id)).finally(() => { this.busy--; }); } }
    for (const [id, t] of this.tiles) {
      if (!t.g) continue; const inn = t.d < R && frustum.intersectsSphere(t.sphere); t.g.visible = inn; if (t.d > R * 1.6) { this.drop(t); this.tiles.delete(id); continue; } if (!inn) continue;
      // squares next to each other in the lists are drawn as one: run is the first square of houses, lofts the first of stair houses, that the following ones join
      const k = this.q.lod, far = k < .5 ? .6 : Math.max(.85, k), sun = this.shadows && U.shade.value > .03; let run = null, end = -1, lofts = null, last = -1;
      for (const e of t.parts) {
        const d = Math.hypot(Math.max(0, Math.abs(e.x - eye.x) - SIDE / GRID / 2), Math.max(0, Math.abs(e.y - eye.y) - SIDE / GRID / 2), Math.max(0, eye.z - 60)), on = d < R && frustum.intersectsSphere(e.ball), dark = on && sun && d < 2600 * k, up = on && e.loft && d < 1300 * k;
        e.wall.visible = e.roof.visible = e.sw.visible = e.sr.visible = e.bw.visible = e.br.visible = false;
        if (on) {
          const f = d < 2600 * far ? 1 : d < 4000 * far ? .7 : d < 6000 * far ? .4 : .18, b = e.a + Math.max(1, Math.floor((e.b - e.a) * f));
          if (!run || end !== e.a || run.sw.visible !== dark) { run = e; e.wall.visible = e.roof.visible = true; e.sw.visible = e.sr.visible = dark; } end = b;
          run.wall.geometry.instanceCount = t.cw[b] - t.cw[run.a]; for (const q of [run.roof, run.sr]) q.geometry.setDrawRange(t.cr[run.a], t.cr[b] - t.cr[run.a]);
        }
        if (up) { if (!lofts || last !== e.x0) { lofts = e; e.bw.visible = e.br.visible = true; } last = e.x1; lofts.bw.geometry.instanceCount = (last - lofts.x0) * 4; lofts.br.geometry.setDrawRange(lofts.x0 * 6, (last - lofts.x0) * 6); }
      }
      const lv = 15; if ((t.lv || 0) < lv && !t.loading && this.busy < 4) { t.loading = true; this.photo(t, id, lv).finally(() => { t.loading = false; }); }
    }
    if (this.roofs?.update) this.roofs.update(eye, frustum); else if (!this.roofs && want[0]?.[0] < 900 * this.q.lod && Date.now() > (this.roofsNext || 0)) { this.roofs = 1; import('./roofs.js').then(m => { this.roofs = new m.Roofs(this); }).catch(() => { this.roofs = 0; this.roofsNext = Date.now() + 15000; }); }
  }
  async photo(t, id, z) {                                       // the same picture as the ground, stitched per tile
    const [, x, y] = id.split('/').map(Number), k = 2 ** (z - Z), c = document.createElement('canvas'); c.width = c.height = 256 * k; const g = c.getContext('2d'), jobs = [];
    for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) jobs.push(tileBitmap('sat', z, x * k + i, y * k + j).then(b => b && g.drawImage(b, i * 256, j * 256, 256, 256)));
    await Promise.all(jobs); if (!t.g) return; const old = t.uni.photo.value, tx = new THREE.CanvasTexture(c); tx.anisotropy = 4; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.colorSpace = THREE.NoColorSpace; t.uni.photo.value = tx; t.uni.has.value = 1; t.lv = z; old?.dispose();
  }
  drop(t) { this.root.remove(t.g); for (const e of t.parts) for (const k of ['wall', 'roof', 'sr', 'bw', 'br']) e[k].geometry.dispose(); for (const k of ['wall', 'roof', 'sw', 'sr']) t.mat[k].dispose(); t.uni.photo.value?.dispose(); t.g = null; }

  async build(t, id, tx, ty) {
    const [buf, extra] = await Promise.all([tileData('b3', id), MORE[id] ? infill(id, this) : null]); if (!buf) throw 0; const D = new DataView(buf); let [nB, nQ, nV, nJ] = [0, 4, 8, 12].map(i => D.getUint32(i, true)); const org = [D.getFloat32(20, true), D.getFloat32(24, true)];
    let p = 28, B = new Int16Array(buf, p, nB * 5); p += nB * 10; let Rr = new Uint16Array(buf, p, nQ); p += nQ * 2; let V = new Int16Array(buf, p, nV * 2); p += nV * 4; let names = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, p, nJ)));
    if (extra) { const join = (a, b) => { const r = new a.constructor(a.length + b.length); r.set(a); r.set(b, a.length); return r; }; B = join(B, extra.B); Rr = join(Rr, extra.R); V = join(V, extra.V); nB += extra.R.length; nQ += extra.R.length; nV += extra.V.length / 2; }
    // buildings in order of a grid of squares, largest first in each, so that only the squares in the picture are drawn
    const starts = new Uint32Array(GRID * GRID + 1); { const at = i => clamp(Math.floor((i * .1 / SIDE + .5) * GRID), 0, GRID - 1), list = []; let q = 0, v = 0; for (let b = 0; b < nB; b++) { const n = B[b * 5]; let m = 0; for (let r = 0; r < n; r++) m += Rr[q + r]; list.push([at(V[v * 2 + 1]) * GRID + at(V[v * 2]), b, q, n, v, m]); q += n; v += m; } list.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const B2 = new Int16Array(nB * 5), R2 = new Uint16Array(nQ), V2 = new Int16Array(nV * 2), N2 = {}; q = v = 0; list.forEach(([c, b, q0, n, v0, m], i) => { starts[c + 1]++; B2.set(B.subarray(b * 5, b * 5 + 5), i * 5); R2.set(Rr.subarray(q0, q0 + n), q); V2.set(V.subarray(v0 * 2, (v0 + m) * 2), v * 2); if (names[b]) N2[i] = names[b]; q += n; v += m; }); for (let i = 0; i < GRID * GRID; i++) starts[i + 1] += starts[i]; B = B2; Rr = R2; V = V2; names = N2; }
    const edge = new Int16Array(nV * 4), lift = new Int16Array(nV * 2), tone = new Uint8Array(nV * 4), info = new Uint8Array(nV * 2), foot = new Float32Array(nV), spot = [], low = [], mid = [], idx = [], cw = new Uint32Array(nB + 1), cr = new Uint32Array(nB + 1), bx = [], offs = new Uint32Array(nB + 1); let q = 0, v = 0, e = 0, clock = performance.now();
    for (let b = 0; b < nB; b++) {
      if (B[b * 5 + 1] === 2 && B[b * 5 + 3] > 220 && Rr[q] < 7) { const r = Array.from({ length: Rr[q] }, (_, i) => [V[(v + i) * 2], V[(v + i) * 2 + 1]]); if (Math.abs(r.reduce((s, p, i) => { const n = r[(i + 1) % r.length]; return s + p[0] * n[1] - n[0] * p[1]; }, 0)) < 24000) B[b * 5 + 3] = 0; }   // a minaret: the one from monuments.js stands here
      if (B[b * 5 + 1] === 5) { const m = heart(V, v, Rr[q]); B[b * 5 + 1] = large(m[0] / 10 + org[0], m[1] / 10 + org[1]); }
      const [rings, kind, z, h, src] = B.subarray(b * 5, b * 5 + 5), seed = (Math.sin((V[v * 2] + org[0]) * 12.9898 + (V[v * 2 + 1] + org[1]) * 78.233) * 43758.5453 % 1 + 1) % 1, M4 = heart(V, v, Rr[q]), st = styleOf(kind, V[v * 2] / 10 + org[0], V[v * 2 + 1] / 10 + org[1], h / 10, M4[3], seed), pal = st === 5 ? TOWER : PAINTS[st], c = kind === 5 ? [205, 205, 200] : kind === 6 ? [240, 231, 214] : kind === 2 ? [246, 243, 234] : pal[(seed * 7.3 % 1) * pal.length | 0]; offs[b] = v;
      const all = []; for (let r = 0; r < rings; r++) { const n = Rr[q++], ring = []; for (let i = 0; i < n; i++) { const a = (v + i) * 2, d = (v + (i + 1) % n) * 2; edge.set([V[a], V[a + 1], V[d], V[d + 1]], e * 4); lift[e * 2] = z; lift[e * 2 + 1] = h; tone.set([c[0], c[1], c[2], seed * 255], e * 4); info[e * 2] = kind; info[e * 2 + 1] = st + (r ? 8 : 0); e++; ring.push(new THREE.Vector2(V[a], V[a + 1])); } all.push(ring); v += n; }
      const s0 = spot.length / 4, top = z + h - (h > 40 ? 8 : 0); for (const r of all) for (const a of r) { spot.push(a.x, a.y, top, seed * 100); low.push(z, 0); mid.push(M4[0], M4[1], kind === 4 && M4[3] > 330 ? 12 : kind, M4[2]); } const tri = THREE.ShapeUtils.triangulateShape(all[0], all.slice(1)); for (const f of tri) idx.push(s0 + f[0], s0 + f[1], s0 + f[2]); cw[b + 1] = e; cr[b + 1] = idx.length;
      // stair houses on the flat roofs
      if (tri.length && (kind === 0 || kind === 4 || kind === 3) && h > 45 && seed > .28) { let best = null, ba = 0; const P = all.flat(); for (const f of tri) { const [A, C, E] = f.map(i => P[i]), a = Math.abs((C.x - A.x) * (E.y - A.y) - (E.x - A.x) * (C.y - A.y)); if (a > ba) { ba = a; best = [A, C, E]; } } if (ba > 3600) { const mx2 = (best[0].x + best[1].x + best[2].x) / 3, my2 = (best[0].y + best[1].y + best[2].y) / 3, r0 = all[0], a = Math.atan2(r0[1].y - r0[0].y, r0[1].x - r0[0].x), w = 13 + seed * 7, l = 11 + seed * 5, co = Math.cos(a), si = Math.sin(a), pt = (i, j) => [mx2 + i * w * co - j * l * si, my2 + i * w * si + j * l * co], k = [pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1)]; bx.push([k, top, 22 + seed * 8, c, seed, b]); } }
      if (performance.now() - clock > (this.q.lod < 1 ? 5 : 9)) { await new Promise(r => setTimeout(r)); clock = performance.now(); }
    }
    const M = this.mats(org), wg = (ed, li, to, inf, fo) => { const g = new THREE.InstancedBufferGeometry(); g.index = QUAD.index; g.setAttribute('position', QUAD.attributes.position); for (const [k, a, n] of [['edge', ed, 4], ['lift', li, 2], ['tone', to, 4], ['info', inf, 2], ...(fo ? [['foot', fo, 1]] : [])]) g.setAttribute(k, new THREE.InterleavedBufferAttribute(new THREE.InstancedInterleavedBuffer(a, n), n, 0, k === 'tone')); return g; };
    const from = (g, i) => { const k = new THREE.InstancedBufferGeometry(); k.index = g.index; for (const n in g.attributes) { const a = g.attributes[n]; k.setAttribute(n, a.data ? new THREE.InterleavedBufferAttribute(a.data, a.itemSize, i * a.itemSize, a.normalized) : a); } return k; }, share = g => { const k = new THREE.BufferGeometry(); for (const n in g.attributes) k.setAttribute(n, g.attributes[n]); k.setIndex(g.index); return k; };   // the same data, started further on
    const mesh = (g, m, o) => { const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.renderOrder = o; x.matrixAutoUpdate = false; return x; };
    t.wall = mesh(wg(edge, lift, tone, info, foot), M.wall, 1); t.sw = mesh(t.wall.geometry, M.sw, -.5);
    const rg = new THREE.BufferGeometry(); rg.setAttribute('spot', new THREE.BufferAttribute(new Int16Array(spot), 4)); rg.setAttribute('low', new THREE.BufferAttribute(new Int16Array(low), 2)); rg.setAttribute('position', rg.attributes.spot); rg.setIndex(idx.length && spot.length / 4 > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1));
    const rg2 = rg.clone(); rg.setAttribute('mid', new THREE.BufferAttribute(new Int16Array(mid), 4)); t.roof = mesh(rg, M.roof, 1); t.sr = mesh(rg2, M.sr, -.5);
    const n = bx.length, E2 = new Int16Array(n * 16), L2 = new Int16Array(n * 8), T2 = new Uint8Array(n * 16), I2 = new Uint8Array(n * 8), rp = [], ri = [], rm = []; bx.forEach(([k, z, h, c, s], i) => { for (let j = 0; j < 4; j++) { const a = k[j], b = k[(j + 1) % 4], w = i * 4 + j; E2.set([a[0], a[1], b[0], b[1]], w * 4); L2[w * 2] = z; L2[w * 2 + 1] = h; T2.set([c[0], c[1], c[2], s * 255], w * 4); I2[w * 2] = 6; rp.push(a[0], a[1], z + h, s * 100); rm.push((k[0][0] + k[2][0]) / 2, (k[0][1] + k[2][1]) / 2, 4, 0); } ri.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
    t.box = new THREE.Group(); const bw = mesh(wg(E2, L2, T2, I2), M.wall, 1), bg = new THREE.BufferGeometry(); bg.setAttribute('spot', new THREE.BufferAttribute(new Int16Array(rp), 4)); bg.setAttribute('position', bg.attributes.spot); bg.setAttribute('mid', new THREE.BufferAttribute(new Int16Array(rm), 4)); bg.setIndex(ri); const br = mesh(bg, M.roof, 1); t.box.add(bw, br);
    // wall, roof, sw, sr and box hold a tile's data and are not drawn themselves; the parts, one per square, are
    t.parts = []; const g = new THREE.Group(); let x0 = 0; for (let i = 0; i < GRID * GRID; i++) { const a = starts[i], b = starts[i + 1]; if (a === b) continue; let x1 = x0; while (x1 < n && bx[x1][5] < b) x1++; const e = { a, b, x0, x1, x: org[0] + ((i % GRID + .5) / GRID - .5) * SIDE, y: org[1] + ((Math.floor(i / GRID) + .5) / GRID - .5) * SIDE, wall: mesh(from(t.wall.geometry, cw[a]), M.wall, 1), roof: mesh(share(rg), M.roof, 1), sr: mesh(share(rg2), M.sr, -.5), bw: mesh(from(bw.geometry, x0 * 4), M.wall, 1), br: mesh(share(bg), M.roof, 1) }; e.sw = mesh(e.wall.geometry, M.sw, -.5); e.bw.geometry.instanceCount = (x1 - x0) * 4; e.br.geometry.setDrawRange(x0 * 6, (x1 - x0) * 6); e.loft = x1 > x0; e.ball = new THREE.Sphere(new THREE.Vector3(e.x, e.y, 50), SIDE / GRID * .71 + 130); g.add(e.sw, e.sr, e.wall, e.roof, e.bw, e.br); t.parts.push(e); x0 = x1; }
    Object.assign(t, { n: nB, cw, cr, uni: M.uni, org, pick: { B, V, Rr, offs, names }, sphere: new THREE.Sphere(new THREE.Vector3(org[0], org[1], 40), SIDE * .78), g, mat: M }); this.root.add(g);
  }
  panels(E, L) { const e = new Float32Array(E.map(v => v * 10)), l = new Float32Array(L.map(v => v * 10)), g = new THREE.InstancedBufferGeometry(); g.index = QUAD.index; g.setAttribute('position', QUAD.attributes.position); g.setAttribute('edge', new THREE.InstancedBufferAttribute(e, 4)); g.setAttribute('lift', new THREE.InstancedBufferAttribute(l, 2)); g.instanceCount = l.length / 2; const x = new THREE.Mesh(g, this.mats([0, 0]).sw); x.frustumCulled = false; x.renderOrder = -.5; return x; }
  // first building hit by a ray, walked in short steps through its last kilometres
  hit(o, d) {
    let best = null; if (d.z >= -.01) return null; const t1 = Math.min(9000, (o.z + 5) / -d.z), t0 = Math.max(0, (o.z - 260) / -d.z); const list = [...this.tiles.values()].filter(t => t.g?.visible);
    for (const t of list) { const { B, V, Rr, offs, names } = t.pick; let q = 0; for (let b = 0; b < t.n; b++) { const [rings, kind, z, h, src] = B.subarray(b * 5, b * 5 + 5), q0 = q; q += rings; const n = Rr[q0], v = offs[b], top = (z + h) / 10, bot = z / 10, ta = clamp((o.z - top) / -d.z, t0, t1), tb = clamp((o.z - bot) / -d.z, t0, t1); if (best && ta > best.t) continue; const x0 = V[v * 2] / 10 + t.org[0], y0 = V[v * 2 + 1] / 10 + t.org[1]; if (Math.abs(o.x + d.x * ta - x0) > 260 + (tb - ta) || Math.abs(o.y + d.y * ta - y0) > 260 + (tb - ta)) continue;
        for (let s = ta; s <= tb + .5; s += 1.2) { const x = (o.x + d.x * s - t.org[0]) * 10, y = (o.y + d.y * s - t.org[1]) * 10; let c = false; for (let i = 0, j = n - 1; i < n; j = i++) { const xi = V[(v + i) * 2], yi = V[(v + i) * 2 + 1], xj = V[(v + j) * 2], yj = V[(v + j) * 2 + 1]; if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } if (c) { if (!best || s < best.t) best = { t: s, h: h / 10, src: 'ogeom'[src], name: names[b], kind }; break; } } } }
    return best;
  }
}
