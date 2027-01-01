// Rabat lighthouse on its fort, Borj Sirat, from far away: plain volumes. The detailed one is phare.js, fetched when someone comes near.
// Frame: x runs along the fort's landward wall (to the right for someone coming from the land, roughly east), y up, z towards the land. Zero is the middle of the tower, at the height of the square in front.
// Outline: OpenStreetMap. Known: the tower is 24 m high (one list says 20) and its light stands 31 m above the sea. All other sizes are measured in photographs against those two.
import { kit, stage } from './hassan.js';
import { quad } from './sale-kit.js';
const TURN = .3497, C = Math.cos(TURN), N = Math.sin(TURN), into = ([e, n]) => [e * C + n * N, e * N - n * C], out = ([x, z]) => [x * C + z * N, x * N - z * C];
// corners of the fort in metres east and north of the tower, from the land's right end round by the sea; WEST: the wall that runs from it to the road
export const FORT = [[39.4, 2.1], [40, 5.6], [21.3, 17], [-23.5, 1.7], [-30.5, -19.3], [-28.2, -21.6]].map(into), WEST = [[-28.1, -22.4], [1.9, -71.1], [.6, -75.5], [2.5, -79.4], [6.9, -80.4], [8.9, -79.5]].map(into);
// Y: height of the platform, TOP of the landward wall, HEAD of the gate house, DOOR its middle
export const P = { Y: 5, TOP: 6.4, HEAD: 8.7, DOOR: 1.2, FOOT: -5.5 };
export const TOWER = [[3.25, 0], [3.25, .55], [2.95, .75], [2.62, 2.2], [2.34, 4], [2.1, 6.6], [1.92, 10.8], [1.76, 18], [2.42, 18.75], [2.56, 18.95], [2.56, 19.35], [0, 19.35]];
export const OLDWALL = l => { const [x, y] = l[0]; return Math.hypot(x + 1329, y - 1054.5) < 60; };   // the plain city wall the map draws round this fort
export const PHARE = { turn: TURN, z: 4, h: 33, ball: [85, 12], reach: 620, long: 20, sink: .5, land: 17.5, face: 335, load: () => import('./phare.js').then(m => m.buildPhare), pad: [{ z: 3.9, soft: 9, poly: [[-31, 13], [37, 14], [36, 36], [-22, 34]].map(out) }], clear: [[[-38, 14], [-38, -13], [42, -13], [42, 14]].map(out)] };
// the light: white, twice dark every six seconds (1 s light, 1 s dark, 3 s light, 1 s dark)
export function beacon(THREE, S, site) {
  const on = { value: 0 }, eye = site?.eye || { value: new THREE.Vector3() }, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, P.Y + 21.2, 0], 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 26, 0), 1);
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { on, eye }, vertexShader: 'uniform vec3 eye; void main(){ vec4 w=modelMatrix*vec4(position,1.); float d=length(eye-w.xyz); w.xyz+=normalize(eye-w.xyz)*min(3.,d*.5); gl_Position=projectionMatrix*viewMatrix*w; gl_PointSize=clamp(26000./d,22.,190.); }',
    fragmentShader: 'uniform float on; void main(){ vec2 q=gl_PointCoord-.5; float d=length(q)*2., a=atan(q.y,q.x), ray=pow(abs(cos(a*3.+.4)),60.)*.35+pow(abs(cos(a*2.-.7)),90.)*.25; gl_FragColor=vec4(vec3(1.,.95,.80)*on*max(0.,exp(-d*d*34.)*1.6+exp(-d*d*6.)*.34+ray*exp(-d*4.)-.012*d),1.); }' })); m.name = 'beacon'; S.g.add(m);
  return ({ night = 0, time = 0 }) => { const t = time % 6, lit = t < 1 || (t > 2 && t < 5) ? 1 : 0; on.value = Math.min(1, night * 1.15 + .1) * lit; m.visible = on.value > .02; return lit; };
}
export function farPhare(THREE, { site = null } = {}) {
  const K = kit(THREE), S = stage(THREE, site), wall = (a, b, top, low, c) => K.put('wall', quad(THREE, [a[0], low, a[1]], [b[0], low, b[1]], [b[0], top, b[1]], [a[0], top, a[1]]), { c }), PINK = 0xc8866a, STONE = 0x93704c;
  FORT.forEach((a, i) => wall(a, FORT[(i + 1) % 6], P.TOP, P.FOOT, i && i < 4 ? STONE : PINK)); K.put('wall', K.plate(FORT.map(([x, z]) => [x, -z]), [], .2).rotateX(-Math.PI / 2), { y: P.Y, c: 0xb5a389 });
  for (let i = 0; i + 1 < WEST.length; i++) { wall(WEST[i], WEST[i + 1], P.TOP, -3, PINK); wall(WEST[i + 1], WEST[i], P.TOP, -3, PINK); }
  K.put('wall', K.box(5, P.HEAD + 1, 4.8), { x: P.DOOR, y: -1, z: 9.1, c: PINK }); K.put('wall', K.box(4, 2.6, 16), { x: P.DOOR, y: -1, z: 19, c: PINK }); K.put('dark', K.box(2.4, 3.2, .1), { x: P.DOOR, y: P.Y, z: 11.6, c: 0x2a201a });
  K.put('white', K.lathe(TOWER, 20), { y: P.Y, c: 0xefe7d2 }); K.put('white', K.lathe([[2.1, 19.3], [2.1, 20.5], [1.15, 20.5], [1.15, 20.6]], 16), { y: P.Y, c: 0xe6dec8 }); K.put('white', K.lathe([[1.35, 21.9], [1.15, 22.5], [.6, 23.1], [.3, 23.6], [0, 24]], 14), { y: P.Y, c: 0xf4f1e8 }); K.put('dark', K.lathe([[1.1, 20.4], [1.1, 22]], 12), { y: P.Y, c: 0x51626a });
  const add = (k, o, f, cast) => S.add(K.done(k), S.mat(o, f), k, cast); add('wall', { side: THREE.DoubleSide }, 'vec3(1.,.72,.45)*.3', 1); add('white', { side: THREE.DoubleSide }, 'vec3(1.,.88,.66)*.42', 1); add('dark', {}, 'vec3(.1)');
  const blink = beacon(THREE, S, site); return { group: S.g, update: o => { S.update(o); blink(o); } };
}
