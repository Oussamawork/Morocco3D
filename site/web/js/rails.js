// What the trams and trains run on: mapped rails, masts and wires, tram stops and station platforms. Drawn only near the camera.
import * as THREE from 'three';
import TRACKS from './tracks.js';
import { U, LIGHT } from './city.js';
import { Path, toLocal, ORIGIN, clamp } from './geo.js';
import { Shape } from './vehicles.js';
import { paths } from './transit.js';

// tracks.js counts centimetres in the flat projection of the build scripts
const lines = l => { const o = []; let x = 0, y = 0, z = 0, g = 0; for (let i = 0; i < l.length; i += 4) { x += l[i]; y += l[i + 1]; z += l[i + 2]; g += l[i + 3]; const [a, b] = toLocal(ORIGIN[0] + x / 100 / 92300, ORIGIN[1] + y / 100 / 110900); o.push([a, b, z / 10, g / 10]); } return o; };
const local = pts => { const p = Object.create(Path.prototype); p.p = pts; p.d = [0]; for (let i = 1; i < pts.length; i++) p.d.push(p.d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); p.length = p.d.at(-1); return p; };
// Rabat Ville: the tracks lie level under the station's deck and enter the city tunnel in front of it. The height data has neither, so the baked heights run over the square; correct them here. x is east of the station, in metres.
const HERE = toLocal(-6.8362, 34.0162), UNDER = [], railAt = x => x < -200 ? 23.3 - (x + 300) * .014 : x < -10 ? 21.9 : x < 75 ? 21.9 - (x + 10) * .052 : 17.5 + (x - 75) * .0078;
// The tunnel from the Jardin d'Essais towards the centre, ends from OpenStreetMap: nine metres down, with a ramp of fifty metres at each mouth.
const tube = ([x, y]) => x > -1745 && x < -970 && y > -1640 && y < -980 ? 9 * clamp(Math.min(x + 1745, -970 - x) / 50, 0, 1) : 0;
const sunk = l => { const o = []; l.forEach((q, i) => { const p = l[i - 1]; if (p && (tube(q) || tube(p) || Math.abs(q[0] - HERE[0]) < 1400 && Math.abs(q[1] - HERE[1]) < 260)) { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 12); for (let j = 1; j < n; j++) o.push(q.map((v, k) => p[k] + (v - p[k]) * j / n)); } o.push(q); });
  for (const q of o) { const x = q[0] - HERE[0], y = q[1] - HERE[1]; if (x < -300 || x > 1290 || y < -230 || y > 180) continue; const z = Math.min(q[2], railAt(x)); q[3] = x > 20 ? 0 : Math.max(0, q[3] - q[2] + z); q[2] = z; if (x > 25) UNDER.push([q[0], q[1]]); } for (const q of o) { const d = tube(q); if (d) { q[2] -= d; q[3] = 0; if (d > 4) UNDER.push([q[0], q[1]]); } } return o; };
// the tram crosses the square on the street itself, not on a bank
const flat = l => { for (const q of l) if (q[0] > HERE[0] - 20 && q[0] < HERE[0] + 210 && Math.abs(q[1] - HERE[1] - 45) < 80) { q[2] += .22 - q[3]; q[3] = 0; } return l; };
const WAYS = TRACKS.way.map(l => sunk(lines(l))), TRAM = TRACKS.tway.map(l => flat(lines(l)));
// The timetable line of a train is coarse and the same both ways. Inside the city, bend it onto the mapped track of its direction; distances stay those of the timetable.
export function onTrack(path, i, tram) {
  const w = tram ? TRAM[i] : WAYS[TRACKS.which[i]]; if (!w) return path; const P = [], D = []; let last = -1e9;
  for (const q of w) { const s = path.near(q[0], q[1]); if (s > last + .5) { P.push(q); D.push(s); last = s; } } if (P.length < 2) return path;
  const a = D[0], b = last, p = [], d = []; path.d.forEach((s, j) => { if (s < a) { p.push(path.p[j]); d.push(s); } }); p.push(...P); d.push(...D); path.d.forEach((s, j) => { if (s > b) { p.push(path.p[j]); d.push(s); } });
  path.p = p; path.d = d; return path;
}

const grid = size => { const m = new Map(), key = (x, y) => Math.floor(x / size) * 1e5 + Math.floor(y / size); return { add: (x, y, v) => { const k = key(x, y); m.has(k) ? m.get(k).push(v) : m.set(k, [v]); }, has: (x, y) => m.has(key(x, y)), around: function* (x, y) { for (const a of [-size, 0, size]) for (const b of [-size, 0, size]) yield* m.get(key(x + a, y + b)) || []; } }; };
const steps = function* (path, step) { const o = {}; for (let s = 0; s <= path.length; s += step) { path.at(s, o); const l = Math.hypot(o.dx, o.dy) || 1; yield [o.x, o.y, o.z, o.dx / l, o.dy / l, s]; } };

const GREY = [.50, .52, .53], DEEP = [.27, .28, .29], PAVE = [.74, .72, .68], WHITE = [.92, .92, .90], RED = [.62, .13, .25], LAMP = [1, .93, .78], EARTH = [.46, .44, .31];
const plain = o => new THREE.ShaderMaterial({ uniforms: U, vertexShader: `attribute vec4 tint; varying vec3 w,n; varying vec4 k; void main(){ k=tint; vec4 p=vec4(position,1.); n=normal;
  #ifdef USE_INSTANCING
  p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
  #endif
  w=p.xyz; gl_Position=projectionMatrix*p; }`, fragmentShader: LIGHT + `varying vec3 w,n; varying vec4 k; void main(){ vec3 N=normalize(n); if(!gl_FrontFacing) N=-N; vec3 o=shadeit(k.rgb,N,.95); if(k.a>1.5) o=mix(o,k.rgb*.95,night*.9);
  #ifdef STOP
  else o+=(k.rgb+.1)*vec3(1.,.86,.64)*(.46+.4*max(N.z,0.))*night;   // tram stops stand in the light of their own lamps
  #else
  else o+=k.rgb*street(w,N)*.7;
  #endif
  gl_FragColor=vec4(air(o,w),1.); }`, side: THREE.DoubleSide, ...o });
const glow = (s, l, w, h, x, y, z, c = LAMP) => { s.box(l, w, h, x, y, z, c); for (let i = s.t.length - 1, n = 36; n--; i -= 4) s.t[i] = 2; };

// The parts, x along the track and y away from it
const PART = {
  slab: s => { s.box(6.15, 2.5, .3, 0, 0, .13, PAVE); s.box(6.15, .4, .02, 0, 1.0, .285, [.86, .82, .70]); s.box(6.15, .16, .03, 0, 1.2, .29, WHITE); },
  fence: s => { for (const x of [-3, 0, 3]) s.box(.09, .09, 1.15, x, -1.15, .85, GREY); for (const z of [.62, 1.36]) s.box(6, .05, .06, 0, -1.15, z, GREY); for (const c of [-1.5, 1.5]) for (const k of [-1, 1]) s.bar([c - 1.4, -1.15, .99 - k * .35], [c + 1.4, -1.15, .99 + k * .35], .04, GREY); },
  shelter: s => { s.box(7.4, 2.1, .12, 0, -.15, 2.95, DEEP); s.box(7.4, .1, .2, 0, .9, 2.92, GREY); for (const x of [-3.3, -1.1, 1.1, 3.3]) s.box(.1, .1, 2.7, x, -.95, 1.6, GREY); for (const x of [-2.2, 0, 2.2]) s.box(2, .03, 1.7, x, -.95, 1.6, [.62, .70, .72]); s.box(3.4, .45, .08, 0, -.55, .75, [.42, .33, .26]); for (const x of [-1.4, 1.4]) s.box(.08, .4, .5, x, -.55, .5, GREY); glow(s, 6.6, .12, .05, 0, -.1, 2.87); },
  totem: s => { s.box(.75, .16, 2.9, 0, -.75, 1.7, WHITE); s.box(.77, .18, .5, 0, -.75, 2.75, RED); s.box(.12, .18, 1.5, .1, -.75, 1.6, [.35, .36, .38]); },
  panel: s => { s.box(1.35, .22, 2.5, 0, -.8, 1.6, GREY); glow(s, 1.15, .25, 1.9, 0, -.8, 1.75, [.80, .84, .86]); s.box(2.1, .8, 2.1, 5, -.7, 1.3, DEEP); s.box(.7, .84, .8, 4.6, -.7, 1.6, WHITE); },
  lamp: s => { s.box(.1, .1, 4.4, 0, -1.0, 2.4, GREY); glow(s, .5, .5, .22, 0, -1.0, 4.6); s.box(.7, .7, .06, 0, -1.0, 4.75, GREY); },
  mast: s => { s.box(.2, .2, 7.2, 0, 0, 3.6, [.72, .73, .72]); s.box(.24, .24, .5, 0, 0, .3, DEEP); s.bar([0, -2.7, 6.25], [0, 2.7, 6.25], .07, DEEP); for (const k of [-1, 1]) { s.bar([0, 0, 7.0], [0, k * 2.5, 6.3], .035, DEEP); s.bar([0, k * 1.8, 6.25], [0, k * 1.8, 5.75], .05, DEEP); } },
  post: s => { s.box(.24, .24, 8.2, 0, 0, 4.1, [.60, .61, .60]); s.box(.6, .6, .5, 0, 0, .2, [.62, .60, .56]); s.bar([0, 0, 7.5], [0, 3, 7.1], .07, DEEP); s.bar([0, 0, 6.3], [0, 3, 7.1], .06, DEEP); s.bar([0, .6, 6.55], [0, 3.2, 6.0], .05, DEEP); },
};
// Buildings that stand over the line (Rabat Ville station, blocks over the railway): no masts, wires or stops inside them. Metres x, y, radius.
const AGDAL = [-30, 0, 30].flatMap(x => [-200, -175, -150, -125, -100, -75, -50, -25, 0, 25].map(v => [-2527.4 - x * .7055 - v * .7087, -2314.9 + x * .7087 - v * .7055, 21]));   // Rabat Agdal station and the deck north-east of it
const COVERED = [[-657, -678, 19], [-635, -667, 19], [-614, -656, 19], [-592, -646, 19], [-571, -635, 19], [-549, -624, 19], [-528, -614, 19], [-1067, -1079, 14], [330, -552, 215], ...AGDAL, [-4873, -6430, 14]], covered = (x, y) => COVERED.some(c => Math.hypot(x - c[0], y - c[1]) < c[2]), below = (x, y) => UNDER.some(c => Math.hypot(x - c[0], y - c[1]) < 9);
const REACH = { slab: 1100, fence: 700, shelter: 900, totem: 700, panel: 700, lamp: 700, mast: 900, post: 1100 };

export class Rails {
  constructor(scene, quality) {
    this.scene = scene; this.k = Math.max(.6, quality.lod); this.spots = Object.fromEntries(Object.keys(PART).map(k => [k, []])); this.at = null; this.near = grid(4);
    const tram = TRACKS.tram.map(l => local(flat(lines(l)))), rail = TRACKS.rail.map(l => local(sunk(lines(l)))); this.track(rail, tram); this.masts(tram); this.stops(); this.platforms();
    const mat = plain(), lit = plain({ defines: { STOP: 1 } }); this.parts = Object.entries(PART).map(([k, f]) => { const s = new Shape(); f(s); const all = this.spots[k], m = new THREE.InstancedMesh(s.done(), k === 'mast' || k === 'post' ? mat : lit, Math.max(1, Math.min(all.length, 1200))); m.frustumCulled = false; m.count = 0; scene.add(m); return { m, all, r: REACH[k] * this.k }; });
  }
  add(o) { o.frustumCulled = false; this.scene.add(o); return o; }
  // Rails, sleepers and ballast are painted on a flat ribbon
  track(rail, tram) {
    // Tracks side by side share one bank: the ground between them is flat
    const cells = new Map(), cell = (x, y) => Math.floor(x / 10) * 1e5 + Math.floor(y / 10); rail.forEach((t, j) => { for (const [x, y] of steps(t, 2)) { const k = cell(x, y); if (!cells.has(k)) cells.set(k, []); cells.get(k).push([x, y, j]); } });
    const beside = (j, c, nx, ny) => { let r = 0; for (let ix = -1; ix < 2; ix++) for (let iy = -1; iy < 2; iy++) for (const [x, y, k] of cells.get(cell(c[0] + ix * 10, c[1] + iy * 10)) || []) { if (k === j) continue; const dx = x - c[0], dy = y - c[1], d = dx * nx + dy * ny; if (d > 1.7 && d < 9 && Math.abs(dx * ny - dy * nx) < 1.6 && (!r || d < r)) r = d; } return r; };
    // Lines that share a tram track each bring it along, a hand's breadth apart; only the first one is painted
    const laid = new Map(), twin = (x, y, ux, uy, no) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const [a, b, u, v, n] of laid.get(cell(x + i * 10, y + j * 10)) || []) if (n !== no && Math.abs(u * ux + v * uy) > .9) { const d = (x - a) * u + (y - b) * v; if (Math.abs(d) < 1.6 && Math.abs((x - a) * v - (y - b) * u) < 1.1) return true; } return false; };
    const bank = new Shape(), P = [], A = [], I = []; for (const [list, hw, kind] of [[rail, 2.1, 0], [tram, 1.3, 1]]) for (const [no, t] of list.entries()) { let last = {}, gone = false;
      const pts = []; for (let i = 0; i + 1 < t.p.length; i++) { const l = t.d[i + 1] - t.d[i], n = Math.max(1, Math.ceil(l / 12)); for (let j = 0; j < n; j++) pts.push(t.p[i].map((v, q) => v + (t.p[i + 1][q] - v) * j / n)); } pts.push(t.p.at(-1)); let s = 0;
      for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], c = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * hw, ny = (b[0] - a[0]) / l * hw; if (i) s += Math.hypot(c[0] - pts[i - 1][0], c[1] - pts[i - 1][1]); const q = P.length / 3; P.push(c[0] + nx, c[1] + ny, c[2] + .16, c[0] - nx, c[1] - ny, c[2] + .16); A.push(hw, s, kind, -hw, s, kind); const was = gone; gone = !!kind && twin(c[0], c[1], ny / hw, -nx / hw, no); if (i && !(gone && was)) I.push(q - 2, q - 1, q, q, q - 1, q + 1);
        const h = c[3], k = pts[i - 1], now = {};
        for (const e of [1, -1]) {
          const n = [nx / hw * e, ny / hw * e], next = kind ? 0 : beside(no, c, ...n), from = hw * .8, out = next ? Math.max(.1, next / 2 - from + .2) : h * 1.3 + .3, drop = next ? 0 : h + .5;
          now[e] = [[c[0] + n[0] * from, c[1] + n[1] * from, c[2] + .05], [c[0] + n[0] * (from + out), c[1] + n[1] * (from + out), c[2] + .05 - drop]];
          if (!i || h <= .5 && k[3] <= .5) continue; const [a0, a1] = last[e], [b0, b1] = now[e], m = next ? [0, 0, 1] : [n[0] * .6, n[1] * .6, .8]; bank.tri(a0, a1, b1, m, m, m, EARTH); bank.tri(a0, b1, b0, m, m, m, EARTH);
        } last = now; }
      for (const [x, y, , u, v] of steps(t, 3)) { this.near.add(x, y, 1); if (kind) { const k = cell(x, y); if (!laid.has(k)) laid.set(k, []); laid.get(k).push([x, y, u, v, no]); } }
    }
    this.add(new THREE.Mesh(bank.done(), plain()));   // earth banks where the line stands above the ground
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('at', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I); const far = (1500 * this.k).toFixed(0);
    const m = this.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec3 at; uniform vec3 eye; varying vec3 a,w; void main(){ a=at; w=position; float d=length(w-eye); vec3 q=w+normalize(eye-w)*min(2.4,.02*d+.4); gl_Position=projectionMatrix*vec4(q,1.); }',
      fragmentShader: LIGHT + `varying vec3 a,w; float bar(float x,float r,float f){ return clamp((r-abs(x))/f+.5,0.,1.); }
        void main(){ float v=a.x,d=length(w-eye),fv=max(fwidth(v),.004),fu=max(fwidth(a.y),.004); if(d>${far}.) discard; float gone=1.-smoothstep(${far}.*.55,${far}.,d); bool tram=a.z>.5;
          float g=h3(vec3(floor(w.xy*9.),1.)),rail=bar(abs(v)-.7175,tram?.03:.036,fv)*min(1.,.072/fv+.25); vec3 c; float al;
          if(tram){ c=vec3(.62,.575,.505)*(.95+.10*(g-.5)*smoothstep(.06,.02,fv)); c*=1.-.3*bar(fract(a.y/2.4)*2.4-1.2,.012,fu)*min(1.,.024/fu); c=mix(c,vec3(.13,.13,.13),bar(abs(v)-.655,.034,fv)*min(1.,.068/fv+.2)); al=.9*smoothstep(1.3,1.24,abs(v)); }   // warm concrete like the pavement beside it, a dark groove and a bright rail
          else { c=vec3(.50,.45,.40)*(.80+.40*mix(g,.5,smoothstep(.05,.3,fv))); float sl=bar(fract(a.y/.6)*.6-.3,.13,fu); sl=mix(sl,.43,smoothstep(.2,.5,fu)); c=mix(c,vec3(.70,.68,.64),sl*bar(v,1.22,fv)*.85); al=.95*smoothstep(2.1,1.55,abs(v)); }
          vec3 o=shadeit(c,vec3(0.,0.,1.),1.); vec3 R=reflect(normalize(w-eye),vec3(0.,0.,1.)); o=mix(o,shadeit(tram?vec3(.74,.73,.71):vec3(.60,.56,.52),vec3(0.,0.,1.),1.)*.9+sunc*pow(max(dot(R,sun),0.),24.)*.6,rail); gl_FragColor=vec4(air(o,w),max(al,rail)*gone); }` }))); m.renderOrder = -.8; this.ribbon = { P, I, g, m };
  }
  // The ribbon is painted before everything else, so bridge decks would cover it: their stretches are painted again after the decks and before the trains
  onDecks(decks) {
    const { P, I, g, m } = this.ribbon, on = [grid(5), grid(5)], J = [], A = g.getAttribute('at').array;
    for (const d of decks) { const tram = d.k === 'tram'; if (!tram && d.k !== 'rail' || tram && d.p.some(q => Math.hypot((q[0] + 6.8197) * 92300, (q[1] - 34.027) * 110900) < 40)) continue;   // Hassan II Bridge has its own painted tracks
      const l = d.p.map(q => toLocal(q[0], q[1])); for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3) || 1; for (let j = 0; j <= n; j++) on[+tram].add(a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n, 1); } }
    for (let i = 0; i < I.length; i += 6) { const a = I[i] * 3, b = I[i + 5] * 3; if (!on[A[a + 2]].around((P[a] + P[b]) / 2, (P[a + 1] + P[b + 1]) / 2).next().done) J.push(...I.slice(i, i + 6)); }
    const h = new THREE.BufferGeometry(); h.setAttribute('position', g.getAttribute('position')); h.setAttribute('at', g.getAttribute('at')); h.setIndex(J);
    const c = m.material.clone(); c.uniforms = U; c.vertexShader = c.vertexShader.replace('min(2.4,.02*d+.4)', 'min(2.,.015*d+.35)'); this.add(new THREE.Mesh(h, c)).renderOrder = .5; for (const q of this.parts) q.m.renderOrder = 1;
  }
  masts(tram) {
    const seen = grid(20), wires = [], wire = (path, hs) => { for (const h of hs) { let a = null; for (const [x, y, z] of steps(path, 20)) { const c = [x, y, z + h]; if (covered(x, y) && h !== 5.75) { a = null; continue; } if (a) wires.push(...a, ...c); a = c; } } }, free = (x, y, r) => { for (const q of seen.around(x, y)) if (Math.hypot(q[0] - x, q[1] - y) < r) return false; return true; };
    const T = paths().tram; for (const r of T) { wire(r.path, [5.75]); if (r.dir) continue; const back = T.find(q => q.line === r.line && q.dir), o = {};   // one mast between the two tracks
      for (const [x, y, z, dx, dy] of steps(r.path, 5)) { back.path.at(back.path.near(x, y), o); const gap = Math.hypot(o.x - x, o.y - y), mid = gap > 2.6 && gap < 6.5; if (!mid || !free(x, y, 19.9) || !free(x, y, 38)) continue; const mx = (x + o.x) / 2, my = (y + o.y) / 2; seen.add(mx, my, [mx, my]); this.spots.mast.push([mx, my, z, Math.atan2(dy, dx)]); } }
    const wide = grid(40), ok = (x, y) => { for (const q of wide.around(x, y)) if (Math.hypot(q[0] - x, q[1] - y) < 40) return false; return true; };
    for (const w of WAYS) { const p = local(w); wire(p, [6, 7.1]); for (const [x, y, z, dx, dy] of steps(p, 10)) for (const k of [1, -1]) { const mx = x + dy * 3.1 * k, my = y - dx * 3.1 * k; if (!ok(mx, my) || covered(mx, my) || below(mx, my) || this.near.has(mx + dy * k, my - dx * k)) continue; wide.add(mx, my, [mx, my]); this.spots.post.push([mx, my, z, Math.atan2(dy, dx) + (k < 0 ? Math.PI : 0)]); break; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); const far = (520 * this.k).toFixed(0);
    this.add(new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*vec4(position,1.); }', fragmentShader: `uniform vec3 eye; uniform float night; varying vec3 w; void main(){ float d=length(w-eye); if(d>${far}.) discard; gl_FragColor=vec4(vec3(.10,.11,.12),.75*(1.-smoothstep(40.,${far}.,d))); }` })));
  }
  // Side platforms at every tram stop, in the style of the real ones. The mapped data has no outline for most of them, so length and place are typical, not measured.
  stops() {
    const T = paths().tram, done = [], o = {}, q = {};
    for (const r of T) for (const st of r.stops) {
      const s = clamp(st.s, 33, r.path.length - 33); r.path.at(s, o); const l = Math.hypot(o.dx, o.dy) || 1, dx = o.dx / l, dy = o.dy / l; if (done.some(d => Math.hypot(d[0] - o.x, d[1] - o.y) < 30 && d[2] * dx + d[3] * dy > .7 && Math.abs((d[0] - o.x) * dy - (d[1] - o.y) * dx) < 2)) continue; done.push([o.x, o.y, dx, dy]); 
      const back = T.find(p => p.line === r.line && p.dir !== r.dir).path; back.at(back.near(o.x, o.y), q); const side = (q.x - o.x) * dy - (q.y - o.y) * dx > 0 ? -1 : 1;   // away from the other track
      if (covered(o.x + dy * 9 * side, o.y - dx * 9 * side)) continue;
      const put = (part, d) => { r.path.at(s + d, o); const l = Math.hypot(o.dx, o.dy) || 1, ux = o.dx / l, uy = o.dy / l; this.spots[part].push([o.x + uy * 2.72 * side, o.y - ux * 2.72 * side, o.z, Math.atan2(uy, ux) + (side < 0 ? Math.PI : 0)]); };
      for (let i = -5; i <= 5; i++) { put('slab', i * 6); if (i && i !== 2) put('fence', i * 6); } put('shelter', 0); put('totem', 21); put('panel', 12); put('lamp', -16); put('lamp', 27);
    }
  }
  platforms() {
    const s = new Shape(), up = [0, 0, 1]; for (const l of TRACKS.plat) { const p = lines(l).slice(0, -1), z = p.reduce((a, b) => a + b[2], 0) / p.length + .75, v = p.map(q => new THREE.Vector2(q[0], q[1])); for (const f of THREE.ShapeUtils.triangulateShape(v, [])) s.tri(...f.map(i => [p[i][0], p[i][1], z]), up, up, up, PAVE);
      p.forEach((a, i) => { const b = p[(i + 1) % p.length], A = [a[0], a[1], z], B = [b[0], b[1], z], C = [b[0], b[1], z - 2], D = [a[0], a[1], z - 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0]; s.tri(A, D, C, n, n, n, GREY); s.tri(A, C, B, n, n, n, GREY); }); }
    this.add(new THREE.Mesh(s.done(), plain()));
  }
  // Height of the nearest rail, for the rail bridges
  static level(x, y) { let b = [60, null]; for (const w of WAYS) for (let i = 1; i < w.length; i++) { const p = w[i - 1], q = w[i], u = q[0] - p[0], v = q[1] - p[1]; if (x < p[0] - 60 && x < q[0] - 60 || x > p[0] + 60 && x > q[0] + 60 || y < p[1] - 60 && y < q[1] - 60 || y > p[1] + 60 && y > q[1] + 60) continue; const t = clamp(((x - p[0]) * u + (y - p[1]) * v) / (u * u + v * v || 1), 0, 1), d = Math.hypot(p[0] + u * t - x, p[1] + v * t - y); if (d < b[0]) b = [d, p[2] + (q[2] - p[2]) * t]; } return b[1]; }
  update(eye) {
    if (this.at && Math.hypot(eye.x - this.at[0], eye.y - this.at[1], eye.z - this.at[2]) < 60) return; this.at = [eye.x, eye.y, eye.z]; const M = new THREE.Matrix4();
    for (const { m, all, r } of this.parts) { let n = 0; for (const [x, y, z, a] of all) if (n < m.instanceMatrix.count && Math.hypot(x - eye.x, y - eye.y, z - eye.z) < r) m.setMatrixAt(n++, M.makeRotationZ(a).setPosition(x, y, z)); m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; }
  }
}
