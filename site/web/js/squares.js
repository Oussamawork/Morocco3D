// Two squares close up: Place Bab El Had before the gate of the medina, with the garden inside the wall, and Place Al Joulane before the cathedral. Fetched only when someone comes near.
// Plans: OpenStreetMap (ODbL): paths, steps, lawns, both fountains, the ways to the car park, the tram lines. Looked at, not copied: photographs on Wikimedia Commons of 2014 to 2026.
// Seen there: granite slabs, lanterns, three deep steps, jets lit in white, palms by the gate. Assumed: the depth of the four sunken parts, places of lanterns, benches, palms and beds, the planting of the garden inside the wall.
// Metres east and north of the place's zero. Everything here is pulled a little towards the eye, like the streets (streets.js), so that ground and furniture keep their order.
import * as THREE from 'three';
import { U, LIGHT } from './city.js';
import { toLocal } from './geo.js';
import { earth, readEarth, NOISE, castShadow } from './streets.js';
import { Shape } from './vehicles.js';

const PI = Math.PI, TAU = PI * 2, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + 1.3) * 43758.5453; return s - Math.floor(s); }, row = (n, f) => Array.from({ length: n }, (_, i) => f(i)), F32 = THREE.Float32BufferAttribute;
const within = (P, x, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) r = !r; } return r; };
const ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, disc = (x, y, r, n = 40, from = 0) => row(n, i => [x + Math.cos(from + i / n * TAU) * r, y + Math.sin(from + i / n * TAU) * r]);
const LAY = .24;   // the paving lies this much above the ground

// --- Place Bab El Had: four level arms cross at the round fountain; the four parts between them lie three steps lower
const HUB = [-125.9, -39.7], AX = [Math.cos(.244), Math.sin(.244)], RISE = .12, DEEP = 1.1, UP = RISE * 3, ARM = 4.2, R0 = 10, R1 = 32.5;
const turned = (u, v) => [HUB[0] + u * AX[0] - v * AX[1], HUB[1] + u * AX[1] + v * AX[0]], back = (x, y) => { const a = x - HUB[0], b = y - HUB[1]; return [a * AX[0] + b * AX[1], b * AX[0] - a * AX[1]]; };
// outline of a sunken part, k steps down
const pit = (k, su, sv) => { const a = ARM + k * DEEP, r0 = R0 + k * DEEP, r1 = R1 - k * DEEP, arc = (r, flip) => { const t0 = Math.asin(a / r), t1 = PI / 2 - t0, n = r > 20 ? 16 : 7, p = row(n + 1, i => { const t = t0 + (t1 - t0) * i / n; return [Math.cos(t) * r, Math.sin(t) * r]; }); return flip ? p.reverse() : p; }; const p = [...arc(r1), ...arc(r0, 1)].map(([u, v]) => turned(u * su, v * sv)); return su * sv < 0 ? p.reverse() : p; };
const QUARTERS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
const liftHad = (x, y) => { const [u, v] = back(x, y), r = Math.hypot(u, v); return r > 46 ? 0 : UP * (1 - ramp(33.5, 44, r)) * (1 - ramp(28, 36, u) * (Math.abs(v) < 20 ? 1 : 0)); };
const depthHad = (x, y) => { const [u, v] = back(x, y), r = Math.hypot(u, v), d = Math.min(Math.abs(u) - ARM, Math.abs(v) - ARM, r - R0, R1 - r); return d < 0 ? 0 : Math.min(3, Math.floor(d / DEEP) + 1) * RISE; };
const WALLGRASS = [[[-76.9, -38.6], [-86.3, -41.2], [-85.2, -45.5], [-82.2, -51.6], [-86.5, -56.8], [-85.1, -61.5], [-71.5, -56.8]], [[-97.3, 35.2], [-101.8, 33.8], [-105.3, 30.8], [-95.6, -5.7], [-94.4, -5.4], [-90.5, -20], [-82.6, -17.8], [-90, 4.7], [-93.2, 3.9], [-94.4, 8.3], [-91.2, 9.1]], [[-109.7, 46.7], [-110.3, 54.8], [-109.5, 80.3], [-99.7, 44.8], [-103.2, 43.7], [-102, 38.3], [-107.1, 36.6]]];
const STAR = [-66.8, 61.4], PARK = [[-94.4, 69.6], [-91.4, 58.1], [-87.7, 44.9], [-84.9, 35.2], [-71.2, 38.2], [-59.4, 39], [-43.2, 43], [-40.8, 44.5], [-39.8, 47.1], [-48.5, 83.7], [-50.8, 86.7], [-54.6, 86.8], [-76.7, 80.2], [-90.2, 76.3], [-93.3, 74.6]];
const PARKWAYS = [[PARK, 1], [[[-80.8, 60.7], [-76.6, 61.7], [-72.9, 62.8], [-70.6, 65.6], [-67.3, 66.9], [-63.8, 66.5], [-62.2, 65.6], [-53.8, 68.3], [-51.6, 67.6], [-50.4, 65.6], [-51.4, 62.3], [-53.4, 61.1], [-82.7, 52.8], [-83.7, 58.3]], 1], [[[-79.8, 72.7], [-76.6, 61.7]]], [[[-76.7, 80.2], [-71.8, 64.7]]], [[[-68.2, 82.8], [-62.2, 65.6]]], [[[-63.8, 84.1], [-58.3, 66.9]]], [[[-55.5, 56.3], [-51.5, 40.7]]], [[[-63.2, 54.1], [-59.4, 39]]], [[[-68.9, 51.9], [-65.9, 39.1]]], [[[-74.4, 50.1], [-71.2, 38.2]]], [[[-86.5, 65], [-73.2, 68.3], [-59.9, 72.1], [-51.3, 72.9]]], [[[-84.3, 47.5], [-78.6, 43.5], [-61.5, 47.2], [-47.5, 50.9], [-46.2, 53.6], [-48.8, 57.8], [-68.9, 51.9], [-84.3, 47.5]]]];
const RAMPS = [[[-134.3, 27.7], [.342, .940], 24.5, 2.1], [[-126.1, 63.95], [-.342, -.940], 37.1, 2.4]];   // the two ramps of the car park, between the mapped retaining walls: mouth, direction down, length, half width
const cross = [1, -1].flatMap(s => [turned(s * 21, 0), turned(0, s * 21)]);
const HAD = {
  at: [-6.8395, 34.0222], look: [-112, 12], box: [-176, -95, -37, 113], turn: .244, slab: [.9, .45], tone: [[.80, .715, .605], [.69, .625, .54]],
  areas: [[[-171.8, -52], [-173, -40], [-171.8, -29], [-169.5, -18], [-165, -3.8], [-159.5, 3.6], [-146.5, 38.8], [-128.5, 85], [-121, 97], [-120, 108], [-117.3, 110.6], [-109.5, 80.3], [-99.7, 44.8], [-91.2, 9.1], [-89.9, 4.7], [-82.6, -17.8], [-90.5, -20], [-93.8, -20.9], [-95.3, -23], [-95.1, -24.8], [-92.8, -26.5], [-90.1, -25.9], [-87.6, -35.7], [-90, -36.3], [-91.1, -38.4], [-90.6, -40], [-88.1, -41.7], [-76.9, -38.6], [-71.5, -56.8], [-73, -57.5], [-75.5, -59.5], [-74.2, -64.8], [-70.5, -64], [-69, -69], [-67.5, -76], [-73.5, -78], [-72.5, -80.5], [-100, -88.5], [-113, -92], [-125, -90.5], [-138, -86.3], [-150, -80.8], [-160, -73.5], [-168, -63]],
    PARK.map(([x, y]) => [x + (x - STAR[0]) * .05, y + (y - STAR[1]) * .05])],
  keep: [[...HUB, 6.3], [...STAR, 4.4], ...RAMPS.flatMap(([[x, y], [u, v], L]) => row(Math.round(L / 3), i => [x + u * (i + .5) * 3, y + v * (i + .5) * 3, 3]))], lift: liftHad, depth: depthHad, pits: k => QUARTERS.map(q => pit(k, ...q)),
  lawn: [...WALLGRASS, PARK, ...QUARTERS.flatMap(([a, b]) => [[14.5, 21], [21, 14.5]].map(([u, v]) => [[-1.7, -.5], [1.7, -.5], [1.7, .5], [-1.7, .5]].map(([p, q]) => turned(a * u + (u > v ? p : q), b * v + (u > v ? q : p)))))],
  path: PARKWAYS.map(([p, c]) => [2.6, p, c]), clear: [[6.5, STAR]],
  hole: [[5.4, [[-168.6, -3.4], [-158.8, 1.8], [-153, 6.1], [-146.4, 12.5], [-137.3, 21.5], [-135.3, 24.6], [-133.8, 27.8], [-126.5, 50.1]]], [5.4, [[-138.7, 30.5], [-125.7, 63.8], [-123.6, 69.3], [-123.7, 74.3], [-126.2, 82.6], [-130.5, 88.8], [-135.7, 92.4]]]],
  band: [[.5, disc(...HUB, 7.6), 1], [.5, disc(...HUB, R1 + 2.2, 80), 1], [.5, disc(...HUB, 9.2), 1], ...cross.map(p => [.45, disc(...p, 2.4, 8), 1]), [.35, PARK, 1], [.5, disc(...STAR, 5.2), 1]],
  lamps: [...QUARTERS.flatMap(([a, b]) => [turned(a * 11.8, b * 11.8), turned(a * 9.6, b * 25.4), turned(a * 25.4, b * 9.6)]), ...[[-157, -56], [-163, -38], [-160, -18], [-148, -3], [-138, -69], [-117, -71], [-100, -63], [-117, 8], [-112, 24], [-119, 40], [-113, 62], [-115, 84], [-142, 44], [-131, 72], [-98, -29], [-96, -37]], ...[[-89, 58], [-82, 77], [-62, 84], [-46, 70], [-44, 48], [-62, 42], [-82, 40], [-76, 56], [-57, 60]]],
  seats: [...QUARTERS.flatMap(([a, b]) => [[17.5, 17.5, a * b > 0 ? .785 : -.785], [8.6, 21, 1.57], [21, 8.6, 0]].map(([u, v, t]) => [...turned(a * u, b * v), t + .244])), ...row(10, i => { const t = i / 10 * TAU + .3; return [STAR[0] + Math.cos(t) * 7.2, STAR[1] + Math.sin(t) * 7.2, t + PI / 2]; }), [-114, 18, 1.1], [-120.6, 34, 1.2], [-115.4, 52, 1.35], [-114.6, 74, 1.65]],
  bins: [[-118, -62], [-149, -30], [-104, -21], [-114, 30], [-85, 52], [-50, 62]],
  palms: [[-92.6, -11, 13.5], [-94.6, -4, 14.5], [-97.2, 3, 13], [-98.8, 9.5, 15], [-100.6, 17, 12.5], [-103.6, 26, 11], [-106.5, 50, 12], [-107.4, 60, 13], ...QUARTERS.map(([a, b], i) => [...turned(a * 20, b * 20), 8.5 + i]), [-121.5, 21, 9], [-122.6, 46, 9.5], [-119.8, 72, 9], [-144, -62, 8], [-157, -26, 8.5], [-90.4, 72, 8], [-43.6, 53.5, 9], [-86.4, 42.4, 8.6], [-51, 83.4, 8]],
  trees: [[-73.5, 75], [-66.2, 77.4], [-58.3, 78.6], [-80.6, 69], [-56, 51.6], [-64.6, 44.2], [-70.8, 45.4], [-77.4, 47.6], [-56.4, 43.5], [-52.8, 77.2], [-79, 64], [-50.3, 54]].map(([x, y], i) => [x, y, 4.2 + hash(i) * 1.8, 3.4 + hash(i, 2)]),
};

// --- Place Al Joulane: the round island between the ring road and the cathedral, cut by both tram lines
const GREEN = [[17, -28.9], [-3.7, -24.7], [-6.2, -26.1], [-6, -28.1], [4.7, -47.4], [6.9, -49.3], [9.8, -49], [15.6, -42], [19.3, -34.7], [19.7, -32]], BEDS = [[-5.4, -34.9, 1.9, 1.3], [-4.6, -45, 1.9, 1.3], [1.6, -31.5, 2.6, 1.5], [6.2, -40.6, 2.2, 1.4], [13.6, -32.4, 2.4, 1.5]];
const PITS = [[-15.2, -55.7], [-11.6, -24.3], [-4.5, 9.4], [13, -52], [-8.7, -1.8], [8.1, -10.8], [-16.5, 7.4], [-24, 5.6]];
const JOULANE = {
  at: [-6.8308, 34.0184], look: [-5, -20], box: [-51, -71, 31, 27], turn: -.35, slab: [.26, .16], gap: .009, tone: [[.72, .62, .525], [.56, .475, .395]], wood: true,
  areas: [[[-47, 20.4], [-39.2, 23.8], [-36.4, 18.6], [-34.6, 15.8], [-32.4, 13.4], [-30, 11.5], [-27.2, 10.3], [-24.2, 9.8], [-15.9, 10.6], [-6.8, 11.2], [.7, 9.9], [7.8, 7.1], [14.1, 2.9], [18.7, -1.9], [21.5, -6.1], [24.7, -12.6], [25.8, -16.6], [26.4, -21.7], [26.6, -29], [25.5, -35.3], [22.9, -42.4], [18.5, -48.8], [12.8, -53.9], [8.9, -56.4], [-5.3, -64.7], [-9.2, -65.4], [-27.9, -27.4], [-32.4, -18]]],
  keep: BEDS.map(([x, y, a]) => [x, y, a + .3]), lawn: [GREEN], path: [], clear: [], hole: [], band: [[.3, GREEN, 1], ...PITS.map(p => [.25, disc(...p, .75, 4, .435), 1])],
  posts: [[-9.3, -20.2, 1.4], [-20, -28.6, 1.2], [2.6, -20.4, 1.9], [14.5, -7, -2.2], [-3, 3.5, -1.9], [-17.5, 2, -.9], [-29, -6, .6], [-38, 9, .3], [-13, -42, .4], [-4, -54, .5], [14.5, -51.4, 2.2], [22.6, -37, 2.9], [7.8, -37.6, 2.4]], lamps: [], seats: [[23.5, -8.7, -1.2], [15.9, 2.1, -.85], [-7.4, -29.8, 5.2], [-1, -39.9, 5.2], [3.2, -47.4, 5.2], [2, -24.4, 2.92], [9.8, -25.8, 2.92], [19.2, -38.4, 1.2], [13.9, -46.4, .87], [-22, 7, .1], [6, 5.4, -.38]], bins: [[18.9, -1.5], [-5.2, -23.3], [24.4, -16.3], [12, -25.2], [1.2, -44.4]], palms: [], trees: [],
  more: (s, { z, add, X, Y, hedge }) => { const q = new Shape();
    // clipped beds round the palms and on the lawn, as in the photographs; a low planted edge towards the trams
    for (const [x, y, a, b] of BEDS) { const k = .9 + hash(x) * .25, g = new THREE.SphereGeometry(1, 18, 7, 0, TAU, 0, PI / 2).rotateX(PI / 2), v = g.attributes.position; for (let i = 0; i < v.count; i++) { const h = v.getZ(i); v.setXYZ(i, v.getX(i) * a * (h > .05 ? 1.06 : 1), v.getY(i) * b * (h > .05 ? 1.06 : 1), Math.min(.62, h * .9) * (.94 + .1 * hash(i))); } g.rotateZ(-.9); g.computeVertexNormals(); q.add(g, X + x, Y + y, z(x, y), [.15 * k, .25 * k, .09 * k]); }
    hedge(q, [[16.6, -29.8], [7, -27.9]], z, .8, .5); hedge(q, [[4.2, -27.3], [-3.2, -25.8]], z, .8, .5); for (let i = 0; i < 46; i++) { const t = hash(i) * .97, x = t < .55 ? 16.6 - t / .55 * 9.6 : 4.2 - (t - .55) / .45 * 7.4, y = t < .55 ? -29.8 + t / .55 * 1.9 : -27.3 + (t - .55) / .45 * 1.5; q.box(.11, .11, .09, X + x, Y + y + (hash(i, 3) - .5) * .6, z(x, y) + .52, i % 3 ? [.72, .10, .16] : [.86, .62, .14]); }
    add(q.done(), THING(false), 1).userData.solid = true; },
};
// --- the ground round Bab El Had that the street data leaves open: it lies under the streets and hides the blurred photo. Grass on the cemetery and the mapped lawns beside the boulevard, plain paving elsewhere; nothing is drawn on the cemetery
const REST = [[-194.9, 108.2], [-180.8, 94.5], [-213.0, 67.8], [-191.1, 35.7], [-198.2, 29.9], [-207.2, 23.6], [-203.8, 18.9], [-197.9, 14.4], [-205.0, -13.2], [-205.9, -15.2], [-212.2, -29.1], [-279.0, 73.0], [-385.9, 210.1], [-313.7, 293.5], [-241.9, 216.1], [-297.8, 182.0], [-228.5, 72.0]];
const AROUND = {
  at: HAD.at, look: [-190, 40], box: [-390, -100, -8, 298], turn: .244, slab: [1.2, 1.2], gap: .007, tone: [[.63, .615, .585], [.585, .57, .54]], under: true, net: 6,
  areas: [REST, [[-214, -30], [-214, 70], [-196, 110], [-160, 145], [-119, 135], [-81, 150], [-20, 150], [-12, 80], [-30, -10], [-38, -58], [-66, -58], [-100, -95], [-165, -95], [-200, -50]]],
  lawn: [REST, [[-213, -30], [-203, -25], [-200, -14], [-190, 12], [-182, 31], [-176, 48], [-178, 60], [-177, 95], [-181, 103], [-195, 109], [-214, 68]]], path: [], clear: [], hole: [], band: [], lamps: [], seats: [], bins: [], palms: [], trees: [],
};
const SITES = [HAD, JOULANE, AROUND];

// --- surfaces
const PULL = 'vec4 pull(vec3 w,float k){ float d=length(w-eye); return projectionMatrix*vec4(w+normalize(eye-w)*min(3.04,.02*d+.06)*k,1.); }';
const FLOOR = s => new THREE.ShaderMaterial({ side: THREE.DoubleSide, ...(s.under && { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), uniforms: { ...U, plan: { value: s.plan }, box: { value: new THREE.Vector4(...s.box) }, zero: { value: new THREE.Vector2(...s.zero) }, one: { value: new THREE.Vector3(...s.tone[0]) }, two: { value: new THREE.Vector3(...s.tone[1]) }, size: { value: new THREE.Vector2(...s.slab) } },
  vertexShader: `attribute float top; uniform vec3 eye; varying vec3 w; varying float t; ${PULL} void main(){ w=position; t=top; gl_Position=pull(w,${s.under ? '.5' : '1.'}); }`,
  fragmentShader: LIGHT + NOISE + `uniform sampler2D plan; uniform vec4 box; uniform vec2 zero,size; uniform vec3 one,two; varying vec3 w; varying float t;
    void main(){ float seen=${s.under ? `1.-smoothstep(${(s.reach * .72).toFixed(0)}.,${s.reach.toFixed(0)}.,length(w-eye)); if(seen<.01) discard` : '1.'}; vec2 m=w.xy-zero; vec3 k=texture2D(plan,(m-box.xy)/(box.zw-box.xy)).rgb; if(t>.5&&k.b>.5) discard; float a=${s.turn.toFixed(3)}; vec2 p=mat2(cos(a),-sin(a),sin(a),cos(a))*m, fw=fwidth(m); float f=max(fw.x,fw.y),fine=1.-smoothstep(.006,.03,f),mid=1.-smoothstep(.05,.35,f);
      float big=vn(m*.11)*.6+vn(m*.43)*.4,grit=mix(.5,h3(vec3(floor(m*80.),2.)),fine),spot=mix(.5,vn(m*3.7),mid);
      if(abs(normalize(cross(dFdx(w),dFdy(w))).z)<.5){ vec3 c=one*.72*(.9+.2*(grit-.5)); vec3 n=normalize(vec3(eye.xy-w.xy,.01)); gl_FragColor=vec4(air(shadeit(c,n,.85)+c*street(w,vec3(0.,0.,1.))*.35,w),1.); return; }
      vec2 s=slabs(p,size,${(s.gap || .004).toFixed(4)}); float far=1.-smoothstep(.08,.4,f); vec3 c=mix(mix(one,two,.5),mix(one,two,s.y),far); c*=.86+.2*big+.10*(spot-.5)+.14*(grit-.5); c*=1.-.42*s.x*mid;
      c=mix(c,vec3(.43,.395,.35)*(.9+.2*(grit-.5)+.1*big),smoothstep(.35,.65,k.g)*.85);
      float l=smoothstep(.42,.58,k.r); if(l>0.){ float b=vn(m*9.)*.5+h3(vec3(floor(m*38.),4.))*.5; b=mix(.5,b,mid*(.45+.55*fine)); vec3 g=mix(vec3(.215,.335,.11),vec3(.37,.46,.18),smoothstep(.25,.85,big*.75+b*.35))*(.74+.52*b); c=mix(c,g,l); }
      float e=t<.5?1.:.0; c*=1.-.10*e; gl_FragColor=vec4(air(shadeit(c,vec3(0.,0.,1.),1.-.06*e)+c*street(w,vec3(0.,0.,1.))*mix(.20,.14,l),w),seen); }` });
// furniture: one colour per corner; 2 in the last number is a lamp glass, 3 water
const THING = (inst, water) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, t: TIME }, vertexShader: `attribute vec4 tint; uniform vec3 eye; varying vec3 w,n; varying vec4 k; ${PULL} void main(){ k=tint; ${inst ? 'w=(instanceMatrix*vec4(position,1.)).xyz; n=mat3(instanceMatrix)*normal;' : 'w=position; n=normal;'} gl_Position=pull(w,1.06); }`,
  fragmentShader: LIGHT + NOISE + 'uniform float t; varying vec3 w,n; varying vec4 k; void main(){ vec3 N=normalize(n),V=normalize(w-eye); if(dot(N,V)>0.) N=-N; vec3 c=k.rgb,o; if(k.a>2.5){ vec2 q=vec2(vn(w.xy*3.+t*.9),vn(w.xy*3.3+9.-t*.8))-.5; N=normalize(vec3(q*.5,1.)); vec3 r=reflect(V,N); o=mix(shadeit(c,N,1.),skyc*1.1,.18+.6*pow(1.-max(r.z,0.),3.))+sunc*pow(max(dot(r,sun),0.),60.)*.8+night*vec3(.30,.42,.44)*(.6+.5*q.x); } else { o=shadeit(c,N,.9)+c*street(w,N)*.8; if(k.a>1.5) o=mix(o,vec3(1.35,1.02,.58),night); } gl_FragColor=vec4(air(o,w),1.); }' });
const TIME = { value: 0 };
// what one sees through an opening: a sloping road, two walls and a dark gate at the end
const ROOM = (o, u, L, W) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, o: { value: new THREE.Vector2(...o) }, u: { value: new THREE.Vector2(...u) } }, vertexShader: `uniform vec3 eye; varying vec3 w; ${PULL} void main(){ w=position; gl_Position=pull(w,1.01); }`,
  fragmentShader: LIGHT + NOISE + `uniform vec2 o,u; varying vec3 w; void main(){ float L=${L.toFixed(2)},W=${W.toFixed(2)},D=3.3; vec2 v=vec2(-u.y,u.x); vec3 e=w-eye,r=vec3(dot(e.xy,u),dot(e.xy,v),e.z),p=vec3(dot(w.xy-o,u),dot(w.xy-o,v),0.); float s=D/L,den=r.z+s*r.x,a=den<-1e-5?-s*p.x/den:1e6,b=((r.y>0.?W:-W)-p.y)/(abs(r.y)<1e-5?1e-5:r.y),c=r.x>1e-5?(L-p.x)/r.x:1e6,k=min(a,min(b,c)); vec3 h=p+k*r,n=vec3(0.,0.,1.),q; float deep=clamp(-h.z/D,0.,1.);
      if(k==a){ q=vec3(.27,.27,.28)*(.9+.2*vn(h.xy*6.)); q=mix(q,vec3(.60,.59,.56),step(abs(abs(h.y)-W+.35),.06)); } else { bool end=k==c; n=end?vec3(-u,0.):vec3(v*(r.y>0.?-1.:1.),0.); q=vec3(.58,.56,.52)*(.92+.16*vn(h.xz*2.)); if(end&&h.z<-.85) q=vec3(.045,.042,.04); }
      q*=mix(1.,.55,deep); gl_FragColor=vec4(air(shadeit(q,n,1.-.45*deep)+q*street(w,vec3(0.,0.,1.))*.25+q*night*vec3(.9,.72,.46)*.35*deep,w),1.); }` });
// jets: a thin skin of streaks that run up and fall back
const SPRAY = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, t: TIME }, vertexShader: `attribute vec3 uvh; uniform vec3 eye; varying vec3 w,q; ${PULL} void main(){ w=position; q=uvh; gl_Position=pull(w,1.1); }`,
  fragmentShader: LIGHT + NOISE + 'uniform float t; varying vec3 w,q; void main(){ float s=vn(vec2(q.x*14.+q.z*7.,q.y*q.z*2.2-t*5.5))*.6+vn(vec2(q.x*31.,q.y*q.z*5.-t*8.))*.4,a=smoothstep(.30,.75,s)*(.85-.45*q.y)*smoothstep(1.,.82,q.y); vec3 o=vec3(.93,.96,.97)*(sunc*.55+skyc*.75)+night*vec3(.95,1.,1.)*(1.25-.8*q.y); gl_FragColor=vec4(air(o,w),a*.8); }' });

// --- the plan as a picture: red lawn, green dark bands, blue what stays open
function plan(s, small) {
  const [x0, y0, x1, y1] = s.box, W = x1 - x0, H = y1 - y0, k = (small ? 1024 : 2048) / Math.max(W, H), c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k); const g = c.getContext('2d'), P = ([x, y]) => [(x - x0) * k, (y1 - y) * k];
  const line = (p, shut) => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...P(q))); if (shut) g.closePath(); }, ink = (c, w) => { g.fillStyle = g.strokeStyle = c; g.lineWidth = (w || 1) * k; };
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.lineJoin = 'round'; g.globalCompositeOperation = 'source-over';
  for (const p of s.lawn) { line(p, 1); ink('#f00'); g.fill(); } for (const [w, p, shut] of s.path) { line(p, shut); ink('#000', w); g.stroke(); } for (const [r, p] of s.clear) { line(disc(...p, r), 1); ink('#000'); g.fill(); }
  g.globalCompositeOperation = 'lighter'; for (const [w, p, shut] of s.band) { line(p, shut); ink('#0f0', w); g.stroke(); } for (const p of s.pits?.(0) || []) { line(p, 1); ink('#0c0', .7); g.stroke(); ink('#00f'); g.fill(); } g.lineCap = 'butt'; for (const [w, p] of s.hole) { line(p); ink('#00f', w); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; return t;
}
function build(s, city) {
  const [X, Y] = s.zero, z0 = (x, y) => earth(X + x, Y + y) + (s.under ? .04 : LAY), z = (x, y) => z0(x, y) + (s.lift ? s.lift(x, y) - s.depth(x, y) : 0), G = new THREE.Group(), add = (g, m, o) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = o; G.add(q); return q; };
  s.reach = city.streets.reach; s.plan = plan(s, city.q.lod < 1 || city.q.light);
  // paving: a net of two metres, cut along the outline, on the real ground; then the sunken parts step by step
  const V = [], T = [], I = [], put = (p, h, t) => { V.push(X + p[0], Y + p[1], h); T.push(t); return V.length / 3 - 1; };
  const halfcut = (p, ax, c, side) => { const o = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length], da = (a[ax] - c) * side, db = (b[ax] - c) * side; if (da >= 0) o.push(a); if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); return o; };
  const N = s.net || 2.5; for (const A of s.areas) { const tris = THREE.ShapeUtils.triangulateShape(A.map(p => new THREE.Vector2(...p)), []); for (const t of tris) { const P = t.map(i => A[i]), x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0])); for (let x = Math.floor(x0 / N) * N; x < x1; x += N) { const C = halfcut(halfcut(P, 0, x, 1), 0, x + N, -1); if (C.length < 3) continue; const y0 = Math.min(...C.map(p => p[1])), y1 = Math.max(...C.map(p => p[1])); for (let y = Math.floor(y0 / N) * N; y < y1; y += N) { const q = halfcut(halfcut(C, 1, y, 1), 1, y + N, -1); if (q.length < 3) continue; const v = q.map(p => put(p, z0(...p) + (s.lift?.(...p) || 0), 1)); for (let i = 1; i + 1 < v.length; i++) I.push(v[0], v[i], v[i + 1]); } } } }
  if (s.pits) for (let k = 0; k < 3; k++) s.pits(k).forEach((P, q) => {
    const inner = k < 2 ? s.pits(k + 1)[q] : null, shape = [P.map(p => new THREE.Vector2(...p)), inner ? [inner.map(p => new THREE.Vector2(...p)).reverse()] : []], all = [...P, ...(inner ? [...inner].reverse() : [])], low = UP - (k + 1) * RISE, v = all.map(p => put(p, z0(...p) + low, 0));
    for (const t of THREE.ShapeUtils.triangulateShape(...shape)) I.push(...t.map(i => v[i])); P.forEach((a, i) => { const b = P[(i + 1) % P.length], [c, d] = [put(a, z0(...a) + low, 0), put(b, z0(...b) + low, 0)], [e, f] = [put(a, z0(...a) + low + RISE, 0), put(b, z0(...b) + low + RISE, 0)]; I.push(c, d, f, c, f, e); }); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new F32(V, 3)); g.setAttribute('top', new F32(T, 1)); g.setIndex(I); add(g, FLOOR(s), -.85);   // before the rails (-.8), the shadows (-.5) and the night light on the ground (-.45)

  if (s.under) { city.scene.add(G); s.group = G; s.grown = s.lit = true; return; }
  // --- lanterns, benches, bins
  const many = (shape, list) => { const m = new THREE.InstancedMesh(shape.done(), THING(true), list.length), M = new THREE.Matrix4(), c = new THREE.InstancedMesh(m.geometry, castShadow(), list.length); list.forEach(([x, y, a = 0], i) => m.setMatrixAt(i, M.makeRotationZ(a).setPosition(X + x, Y + y, z(x, y)))); c.instanceMatrix = m.instanceMatrix; m.frustumCulled = c.frustumCulled = false; m.renderOrder = 1; c.renderOrder = -.5; m.userData.solid = true; G.add(m, c); };
  if (s.lamps.length) many(lantern(city.q.lod < 1), s.lamps.map(([x, y], i) => [x, y, s.turn + hash(i) * .2 + (i % 2) * PI / 2])); { const b = new Shape(), c = [.44, .42, .385];
    if (s.wood) { const W = [.20, .125, .075], K = [.05, .05, .05]; for (let i = 0; i < 4; i++) b.box(1.8, .1, .035, 0, -.18 + i * .125, .45, W); for (let i = 0; i < 3; i++) b.box(1.8, .035, .1, 0, .27 + i * .02, .56 + i * .135, W); for (const k of [-.78, .78]) { b.box(.05, .5, .04, k, .02, .41, K); b.box(.05, .05, .42, k, -.18, .2, K); b.box(.05, .05, .9, k, .31, .44, K); b.box(.05, .5, .04, k, .04, .64, K); b.box(.05, .04, .24, k, -.19, .53, K); } }
    else { b.box(1.7, .4, .36, 0, 0, .22, c); b.box(2.1, .56, .1, 0, 0, .46, [.80, .775, .72]); } many(b, s.seats); const q = new Shape(); q.add(new THREE.CylinderGeometry(.24, .2, .8, 12).rotateX(PI / 2), 0, 0, .42, [.10, .20, .15]); q.add(new THREE.CylinderGeometry(.27, .27, .06, 12).rotateX(PI / 2), 0, 0, .84, [.62, .52, .24]); many(q, s.bins); }
  s.more?.(s, { z, add, X, Y, hedge });
  city.scene.add(G); s.group = G;
  // the walker stands on the steps, and the night light falls on the raised ground
  s.high = (x, y) => { const a = x - X, b = y - Y; return s.areas.some(p => within(p, a, b)) && !s.hole.some(([w, p]) => near(p, a, b) < w / 2) ? z(a, b) : null; };
}
const near = (p, x, y) => { let m = 1e9; for (let i = 0; i + 1 < p.length; i++) { const [ax, ay] = p[i], dx = p[i + 1][0] - ax, dy = p[i + 1][1] - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(ax + dx * t - x, ay + dy * t - y)); } return m; };
const lathe = (pts, n) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n).rotateX(PI / 2);
// dark green cast iron with two gilded lanterns, as on Place Bab El Had
function lantern(small) {
  const s = new Shape(), G = [.035, .115, .085], GOLD = [.66, .53, .20], GLASS = [.86, .84, .76], n = small ? 7 : 12;
  s.add(lathe([[0, 0], [.34, 0], [.34, .1], [.25, .16], [.22, .5], [.26, .56], [.17, .66], [.12, 1.1], [.14, 1.16], [.085, 1.24], [.065, 3.7], [.11, 3.76], [.07, 3.84], [.045, 4.5], [.09, 4.62], [.02, 4.95], [0, 4.95]], n), 0, 0, 0, G);
  for (const k of [-1, 1]) { const arc = row(small ? 5 : 9, i => { const t = i / (small ? 4 : 8); return [k * (.05 + .72 * t), 0, 3.95 - Math.sin(t * PI) * .34 + t * t * .1]; }); for (let i = 0; i + 1 < arc.length; i++) s.bar(arc[i], arc[i + 1], .05, G); if (!small) for (let i = 0; i < 7; i++) { const a = i / 6 * 5, b = (i + 1) / 6 * 5; s.bar([k * (.3 + Math.cos(a) * .13), 0, 3.98 + Math.sin(a) * .13], [k * (.3 + Math.cos(b) * .13), 0, 3.98 + Math.sin(b) * .13], .03, G); }
    const x = k * .78; s.add(lathe([[0, 3.98], [.1, 4], [.06, 4.06], [.12, 4.1]], 6), x, 0, 0, GOLD); const i0 = s.t.length; s.add(lathe([[.12, 4.1], [.23, 4.5], [0, 4.5]], 6), x, 0, 0, GLASS); for (let i = i0 + 3; i < s.t.length; i += 4) s.t[i] = 2; s.add(lathe([[.28, 4.48], [.27, 4.53], [.15, 4.66], [.12, 4.76], [.05, 4.8], [.04, 4.9], [0, 4.94]], n), x, 0, 0, GOLD); }
  return s;
}
// a low clipped hedge along a line
function hedge(s, line, z, w = .6, h = .55) { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 2)); for (let j = 0; j < n; j++) { const t = (j + .5) / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, k = .85 + hash(x, y) * .35, g = new THREE.BoxGeometry(L / n + .02, w, h * (.92 + hash(y, x) * .16)).rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0])); s.add(g, x, y, z(x, y) + h / 2, [.13 * k, .23 * k, .075 * k]); } } }
function sprays(list) { const P = [], Q = [], I = []; for (const [x, y, z, h, r0, r1, lx, ly] of list) { const n = 9, m = 6, o = P.length / 3; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const v = j / m, a = i / n * TAU, r = r0 + (r1 - r0) * v; P.push(x + Math.cos(a) * r + lx * v, y + Math.sin(a) * r + ly * v, z + h * v * (2 - v)); Q.push(i / n, v, h); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i; I.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new F32(P, 3)); g.setAttribute('uvh', new F32(Q, 3)); g.setIndex(I); return g; }

HAD.more = (s, { z, add, X, Y, hedge }) => {
  const q = new Shape(), at = (x, y) => [X + x, Y + y, z(x, y)], STONE = [.60, .56, .50], WATER = [.10, .30, .34], pool = (g, x, y, h) => { const i0 = q.t.length; q.add(g, ...at(x, y).map((v, i) => v + (i === 2 ? h : 0)), WATER); for (let i = i0 + 3; i < q.t.length; i += 4) q.t[i] = 3; };
  q.add(lathe([[5, -.3], [5, .5], [5.02, .56], [5.62, .56], [5.64, .5], [5.5, .44], [5.5, -.3]], 48), ...at(...HUB), STONE); pool(new THREE.CircleGeometry(5.05, 40), ...HUB, .36);
  const star = r => row(16, i => { const t = i / 16 * TAU + .27; return [Math.cos(t) * (i % 2 ? r * .76 : r), Math.sin(t) * (i % 2 ? r * .76 : r)]; }), ring = new THREE.Shape(star(3.7).map(p => new THREE.Vector2(...p))); ring.holes = [new THREE.Path(star(3.2).map(p => new THREE.Vector2(...p)))]; q.add(new THREE.ExtrudeGeometry(ring, { depth: .8, bevelEnabled: false }), at(...STAR)[0], at(...STAR)[1], at(...STAR)[2] - .3, STONE); pool(new THREE.ShapeGeometry(new THREE.Shape(star(3.25).map(p => new THREE.Vector2(...p)))), ...STAR, .34);
  const [hx, hy, hz] = at(...HUB), [sx, sy, sz] = at(...STAR); add(sprays([[hx, hy, hz + .36, 4.6, .16, .62, 0, 0], ...row(8, i => { const t = i / 8 * TAU; return [hx + Math.cos(t) * 2.5, hy + Math.sin(t) * 2.5, hz + .36, 2.9, .09, .3, -Math.cos(t) * .9, -Math.sin(t) * .9]; }), ...row(16, i => { const t = (i + .5) / 16 * TAU; return [hx + Math.cos(t) * 4.2, hy + Math.sin(t) * 4.2, hz + .36, 1.15, .07, .17, 0, 0]; }), [sx, sy, sz + .34, 1.9, .09, .3, 0, 0], ...row(8, i => { const t = i / 8 * TAU + .27; return [sx + Math.cos(t) * 2.5, sy + Math.sin(t) * 2.5, sz + .34, .9, .05, .13, -Math.cos(t) * .5, -Math.sin(t) * .5]; })]), SPRAY(), 2);
  // ramps of the car park: low walls round an opening, and below it a room that only the shader knows (the ground cannot be cut)
  for (const [[x, y], [dx, dy], L, w] of RAMPS) { const P = (a, b) => [x + dx * a - dy * b, y + dy * a + dx * b], a = Math.atan2(dy, dx), wall = (c, l, d) => { q.add(new THREE.BoxGeometry(l, d, 1).rotateZ(a), ...at(...c).map((v, i) => v + (i === 2 ? .45 : 0)), [.60, .575, .53]); q.add(new THREE.BoxGeometry(l + .08, d + .12, .08).rotateZ(a), ...at(...c).map((v, i) => v + (i === 2 ? .98 : 0)), [.70, .675, .62]); }; for (const k of [-1, 1]) for (let i = 0; i < L / 4; i++) wall(P((i + .5) * L / Math.ceil(L / 4), k * (w + .15)), L / Math.ceil(L / 4), .3); wall(P(L + .15, 0), .3, w * 2 + .6);
    const V = [], n = Math.ceil(L / 3); for (let i = 0; i < n; i++) { const [A, B, C, D] = [[i, -w], [i + 1, -w], [i + 1, w], [i, w]].map(([i, b]) => { const c = P(i * L / n, b); return [X + c[0], Y + c[1], z(...c) + .04]; }); V.push(...A, ...B, ...C, ...A, ...C, ...D); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new F32(V, 3)); add(g, ROOM([X + x, Y + y], [dx, dy], L, w), -.84); }
  for (const [p, shut] of PARKWAYS.slice(2, 10)) { const [a, b] = [p[0], p[p.length - 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L * 1.75, (b[0] - a[0]) / L * 1.75], m = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (const k of [-1, 1]) hedge(q, [m(2.6 / L), m(1 - 2.6 / L)].map(v => [v[0] + n[0] * k, v[1] + n[1] * k]), z); }
  add(q.done(), THING(false), 1).userData.solid = true;
};

export function start(city, level) {
  // spots to keep clear for figures that walk here (people.js): x, y, radius
  city.keepClear = SITES.flatMap(s => { const [X, Y] = s.zero ||= toLocal(...s.at); return [...(s.keep || []), ...s.lamps.map(([x, y]) => [x, y, .6]), ...(s.posts || []).map(([x, y]) => [x, y, .5]), ...s.seats.map(([x, y]) => [x, y, 1.3]), ...s.bins.map(([x, y]) => [x, y, .6]), ...[...s.palms, ...s.trees].map(([x, y]) => [x, y, .8])].map(([x, y, r]) => [X + x, Y + y, r]); });
  const ready = async s => { const [X, Y] = s.zero, [a, b, c, d] = s.box; if (!await readEarth(level, X + a, Y + b, X + c, Y + d)) throw new Error('no heights'); await new Promise(r => setTimeout(r)); build(s, city); city.map.triggerRepaint(); };
  const streets = city.streets, old = streets.surface; streets.surface = function (x, y) { const r = old.call(this, x, y); if (r) for (const s of SITES) { const h = s.high?.(x, y); if (h != null) return { ...r, z: h, kind: 2 }; } return r; };
  const grove = s => { const [X, Y] = s.zero, A = [], B = [], z = (x, y) => s.high(X + x, Y + y) ?? earth(X + x, Y + y); for (const [L, k] of [[s.trees, 0], [s.palms, 1]]) for (const [x, y, h, w] of L) { A.push(X + x, Y + y, z(x, y) - .05, h); B.push(w || 4.6 + hash(x) * .9, k); } const n = s.trees.length, m = n + s.palms.length; if (m) city.woods.grow(X + s.look[0], Y + s.look[1], A[2], A[2] + 16, new Float32Array(A), new Float32Array(B), n, m, 110); };
  const raised = (x, y) => { let h = earth(x, y); for (const s of SITES) if (s.group && s.lift) h = Math.max(h, earth(x, y) + LAY + s.lift(x - s.zero[0], y - s.zero[1]) - .1); return h; };
  city.closeups.push({ update: () => {
    if (city.soil === earth && HAD.group) { city.soil = raised; if (city.nightly) city.nightly.sunk = true; }
    TIME.value = performance.now() / 1000 % 600; const e = city.eye;
    for (const s of SITES) { const [X, Y] = s.zero ||= toLocal(...s.at), d = Math.hypot(X + s.look[0] - e.x, Y + s.look[1] - e.y, e.z - 20), reach = 950 * Math.max(.55, city.q.lod);
      if (!s.asked && d < reach) { s.asked = true; ready(s).catch(x => { console.warn('square', x); setTimeout(() => { s.asked = false; }, 15000); }); }
      if (!s.group) continue; s.ball ||= new THREE.Sphere(new THREE.Vector3(X + (s.box[0] + s.box[2]) / 2, Y + (s.box[1] + s.box[3]) / 2, s.group.userData.z ?? 20), Math.hypot(s.box[2] - s.box[0], s.box[3] - s.box[1]) / 2 + 90); s.group.visible = d < reach * 1.15 && city.frustum.intersectsSphere(s.ball); if (!s.grown && city.woods) { s.grown = true; grove(s); }
      if (!s.lit && city.nightly) { s.lit = true; const rows = s.posts ? s.posts.flatMap(([x, y, a]) => [X + x, Y + y, s.high(X + x, Y + y) + 6.8, Math.cos(a), Math.sin(a), 0, 0]) : s.lamps.flatMap(([x, y]) => [X + x, Y + y, s.high(X + x, Y + y) + 4.4, 0, 0, 3, 0]); s.areas.forEach((p, i) => city.nightly.setLamps('square' + s.at[0] + i, p.map(([x, y]) => [X + x, Y + y]), i ? [] : rows)); } }
  } });
}
