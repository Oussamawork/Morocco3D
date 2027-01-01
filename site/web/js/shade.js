// The land and sea around Rabat and Salé get slowly darker with the distance, so that the city stands out in the overview. The photo stays visible and there is no edge.
// One sheet over the finished ground, drawn before everything that stands on it. Close up it is not drawn at all.
import * as THREE from 'three';
import { CityLayer, state } from './scene.js';
import { toLocal, mix, smooth } from './geo.js';
import { TOWN } from './outline.js';

const SIZE = 128, SPAN = 80000, REACH = 7000, GONE = 14, FULL = 12.5;   // the picture of distances is 80 km wide; the shade is complete 7 km from the city
function distances() {
  const P = TOWN.map(p => toLocal(...p)), o = new Uint8Array(SIZE * SIZE).fill(255), xs = P.map(p => p[0]), ys = P.map(p => p[1]), x0 = Math.min(...xs) - REACH, x1 = Math.max(...xs) + REACH, y0 = Math.min(...ys) - REACH, y1 = Math.max(...ys) + REACH;
  for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) {
    const x = ((i + .5) / SIZE - .5) * SPAN, y = ((j + .5) / SIZE - .5) * SPAN; if (x < x0 || x > x1 || y < y0 || y > y1) continue; let d = 1e12, c = false;   // most of the picture is farther away than that
    for (let k = 0, l = P.length - 1; k < P.length; l = k++) { const [u, v] = P[l], [s, w] = P[k], q = s - u, r = w - v, f = Math.max(0, Math.min(1, ((x - u) * q + (y - v) * r) / (q * q + r * r || 1))); d = Math.min(d, (u + q * f - x) ** 2 + (v + r * f - y) ** 2); if (v > y !== w > y && x < (u - s) * (y - w) / (v - w) + s) c = !c; }
    o[j * SIZE + i] = c ? 0 : Math.min(255, Math.sqrt(d) / REACH * 255);
  }
  const t = new THREE.DataTexture(o, SIZE, SIZE, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
function sheet() {
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { far: { value: distances() }, tone: { value: new THREE.Color() }, k: { value: 0 }, eye: { value: new THREE.Vector3() } },
    vertexShader: 'varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D far; uniform vec3 tone,eye; uniform float k; varying vec3 w;
      void main(){ float d=smoothstep(0.,1.,texture2D(far,w.xy/${SPAN}.+.5).r), low=normalize(eye-w).z; gl_FragColor=vec4(tone,d*k*smoothstep(.02,.16,low)); }` });   // not in the haze at the horizon
  const s = new THREE.Mesh(new THREE.PlaneGeometry(400000, 400000, 8, 8), m); s.frustumCulled = false; s.renderOrder = -5; return s;
}
const { near } = CityLayer.prototype;
CityLayer.prototype.near = function () {
  near.call(this); const z = this.map.getZoom(), on = 1 - smooth(FULL, GONE, z); if (this.shade) this.shade.visible = on > 0; if (!on) return;
  if (!this.shade) this.scene.add(this.shade = sheet());
  const u = this.shade.material.uniforms, n = state.night, drawn = this.map.getLayoutProperty('sat', 'visibility') === 'none'; u.eye.value.copy(this.eye);
  if (drawn) u.tone.value.setRGB(mix(.36, .02, n), mix(.38, .04, n), mix(.38, .08, n)); else u.tone.value.setRGB(mix(.03, .024, n), mix(.08, .04, n), mix(.125, .08, n));
  u.k.value = on * mix(drawn ? .34 : .52, .62, n);
};
