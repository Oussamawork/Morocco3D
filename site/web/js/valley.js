// The slopes below the Mohammed VI Bridge. The ground photo holds the real bridge and its shadow, so a flat second one lay in the valley under the model: this sheet of dry earth, grass and shrubs covers it.
// Invented from the colours beside it. West and east of the bridge's line in metres, soft at its edges.
import * as THREE from 'three';
import { U, LIGHT } from './city.js';
import { ground, toLocal, toLngLat } from './geo.js';

const WEST = -80, EAST = 52;
export function valley() {
  const [X, Y0] = toLocal(-6.7597, 33.93354), [, Y1] = toLocal(-6.7597, 33.94216), a = Y0 - 120, n = 13, m = Math.ceil((Y1 - Y0 + 240) / 10), P = [], E = [], I = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const x = X + WEST + (EAST - WEST) * i / n, y = a + j * 10; P.push(x, y, ground(...toLngLat(x, y))); E.push(Math.min(i, n - i) / 2.6, Math.min(j, m - j) / 9); if (i < n && j < m) { const k = j * (n + 1) + i; I.push(k, k + 1, k + n + 1, k + n + 1, k + 1, k + n + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('rim', new THREE.Float32BufferAttribute(E, 2)); g.setIndex(I); g.computeVertexNormals();
  const river = toLocal(-6.7597, 33.9407), s = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, river: { value: new THREE.Vector2(...river) } }, transparent: true, depthWrite: false,
    vertexShader: 'attribute vec2 rim; uniform vec3 eye; varying vec3 w,n; varying vec2 e; void main(){ e=rim; w=position; n=normal; vec3 p=w+normalize(eye-w)*min(15.,.035*length(eye-w)+1.); gl_Position=projectionMatrix*vec4(p,1.); }',
    fragmentShader: LIGHT + `uniform vec2 river; uniform sampler2D grain; varying vec3 w,n; varying vec2 e; float g(vec2 p){ return texture2D(grain,(p+.5)/64.).r; } float f(vec2 p){ return g(p)*.5+g(p*2.1+7.)*.3+g(p*4.3+19.)*.2; }
      void main(){ float big=f(w.xy*.021),mid=f(w.xy*.09+3.),fine=f(w.xy*.55+11.),wet=smoothstep(150.,40.,abs(dot(w.xy-river,normalize(vec2(-.45,.9)))+big*50.-25.));
        vec3 c=mix(vec3(.42,.39,.23),vec3(.60,.51,.31),smoothstep(.35,.65,big*.6+mid*.4)); c=mix(c,vec3(.29,.33,.17),smoothstep(.5,.62,mid*.55+big*.45)*.75); c=mix(c,vec3(.17,.25,.13),wet*.8);
        float shrub=smoothstep(.56,.70,g(w.xy*.21+40.)*.5+f(w.xy*.6)*.5+wet*.08); c=mix(c,vec3(.19,.22,.11),shrub*.7); c*=.80+.4*fine;
        vec3 N=normalize(n); float a=smoothstep(0.,1.,min(e.x,e.y)*1.15+(mid-.5)*.8+(big-.5)*.9); gl_FragColor=vec4(air(shadeit(c,N,1.)*.9,w),a); }` }));
  s.frustumCulled = true; s.renderOrder = -1.01; return s;
}
