// The bridges over the Bouregreg, built on the heights the cars, trams and trains already follow.
// Shapes are read from photographs and satellite views; lengths, widths and pier spacing are measured from the satellite views.
import { kit, stage, canvas } from './hassan.js';
import { sheet, beam, mix, clamp } from './shapes.js';
import { toLocal, ground } from './geo.js';
import { U } from './city.js';

const MID = { hassan2: [-6.8195, 34.0262], m6: [-6.7597, 33.93785], youssef: [-6.8073, 34.0197], fida: [-6.8077, 34.0213], rail: [-6.808, 34.0181] };
const near2 = (p, q, r) => Math.abs(p[0] - q[0]) < r && Math.abs(p[1] - q[1]) < r;
// picks a deck out of the road data by where it starts and ends
const find = (decks, a, b) => decks.find(d => near2(d.p[0], a, 2.5e-4) && near2(d.p[d.p.length - 1], b, 2.5e-4));
const to = (o, p) => { const [x0, y0] = toLocal(...o), [x, y] = toLocal(p[0], p[1]); return [x - x0, y - y0, p[2]]; };
// even steps along a line, with the direction to its right
function walk(pts, step) {
  const P = pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > .5), D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const L = D[D.length - 1], n = Math.max(1, Math.round(L / step)), at = s => { let i = 0; while (i < P.length - 2 && D[i + 1] < s) i++; const t = clamp((s - D[i]) / (D[i + 1] - D[i]), 0, 1), q = k => P[clamp(k, 0, P.length - 1)]; return [0, 1, 2].map(k => { const [a, b, c, d] = [q(i - 1)[k], q(i)[k], q(i + 1)[k], q(i + 2)[k]]; return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); }); };
  const R = s => { const a = at(Math.max(0, s - 2)), b = at(Math.min(L, s + 2)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, [e, m, z] = at(s); return { e, n: m, z, s, rx: (b[1] - a[1]) / l, ry: -(b[0] - a[0]) / l }; };
  return { L, at: R, rows: Array.from({ length: n + 1 }, (_, i) => R(L * i / n)) };
}
// the line halfway between two decks that run side by side
const between = (a, b) => a.map(p => { let best = 1e9, q; for (let i = 0; i + 1 < b.length; i++) { const [x, y, z] = b[i], dx = b[i + 1][0] - x, dy = b[i + 1][1] - y, t = clamp(((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = Math.hypot(p[0] - x - dx * t, p[1] - y - dy * t); if (d < best) { best = d; q = [x + dx * t, y + dy * t, z + (b[i + 1][2] - z) * t]; } } return [0, 1, 2].map(k => (p[k] + q[k]) / 2); });
const pt = (r, off, y) => [r.e + r.rx * off, r.z + y, -(r.n + r.ry * off)];
// pulls a cross-section along a line, one flat face at a time so that the edges stay sharp
const sweep = (THREE, K, bin, W, sect, c = 0xffffff) => { const f = typeof sect === 'function' ? sect : () => sect, n = f(W.rows[0]).length; for (let i = 0; i + 1 < n; i++) K.put(bin, sheet(THREE, W.rows.map(r => { const q = f(r); return [i, i + 1].map(k => [...pt(r, ...q[k]), q[k][0] - q[0][0], r.s]); }), false), { c }); };
const face = r => Math.atan2(r.ry, r.rx);   // turns a shape so that its x axis points across the bridge
const TOP = -.18;

function paints(THREE) {
  const road = (w, lanes) => canvas(THREE, 256, 256, (g, W, H) => { g.fillStyle = '#54575a'; g.fillRect(0, 0, W, H); for (let i = 0; i < 500; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.05)'; g.fillRect(i * 73 % W, i * 131 % H, 3, 9); } const u = W / w; g.fillStyle = '#e9e7df'; g.fillRect(.7 * u, 0, .2 * u, H); g.fillRect(W - .9 * u, 0, .2 * u, H); for (let k = 1; k < lanes; k++) g.fillRect((.8 + (w - 1.6) * k / lanes) * u - 1, 0, 3, H * .34); }, [w, 12]);
  const rails = canvas(THREE, 256, 128, (g, W, H) => { g.fillStyle = '#d8cdb8'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(110,95,75,.25)'; for (let i = 0; i < 4; i++) g.fillRect(0, i * H / 4, W, 2); const u = W / 12; for (const c of [4.35, 7.65]) { g.fillStyle = '#c4b89f'; g.fillRect((c - 1.2) * u, 0, 2.4 * u, H); g.fillStyle = '#6b6a66'; for (const d of [-.72, .72]) g.fillRect((c + d) * u - 2, 0, 4, H); } }, [12, 6]);
  const fence = canvas(THREE, 128, 64, (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = '#e4e6e4'; g.fillRect(0, 0, W, 8); g.fillRect(0, 26, W, 4); g.fillRect(0, 46, W, 4); g.fillRect(0, 0, 9, H); }, [2, 1]);
  const fade = (w, lanes) => canvas(THREE, 128, 512, (g, W, H) => { g.clearRect(0, 0, W, H); const u = W / w, G = g.createLinearGradient(0, H, 0, 0), f = (c, x, b) => { g.fillStyle = c; g.fillRect(x, 0, b, H); }; f('#54575a', 0, W); f('#e9e7df', .7 * u, .2 * u); f('#e9e7df', W - .9 * u, .2 * u); g.fillStyle = '#e9e7df'; for (let k = 1; k < lanes; k++) for (let y = 0; y < H; y += H / 4) g.fillRect((.8 + (w - 1.6) * k / lanes) * u - 1, y, 2, H / 12); G.addColorStop(0, 'rgba(0,0,0,1)'); G.addColorStop(.25, 'rgba(0,0,0,.9)'); G.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = G; g.fillRect(0, 0, W, H); }, [w, 48]);
  return { road, rails, fence, fade };
}
const concrete = 0xd9d3c6;
// railings: a strip standing on the edge of a deck
const railing = (THREE, K, W, offs, y = .1, h = 1) => { for (const o of offs) K.put('fence', sheet(THREE, W.rows.map(r => [y, y + h].map((v, k) => [...pt(r, o, v), r.s, k])), false)); };
// slender double lamp posts
const posts = (W, every, off, h, arm, from = 10) => { const o = []; for (let s = from; s < W.L; s += every) o.push([W.at(s), arm.map(k => [off + k, h + .25])]); return o; };
function lamps(THREE, K, W, every, off, h, arm, from) { for (const [r, heads] of posts(W, every, off, h, arm, from)) { const a = pt(r, off, 0), b = pt(r, off, h); K.put('metal', beam(THREE, a, b, .11, 5)); for (const q of heads) { const t = pt(r, ...q); K.put('metal', beam(THREE, b, t, .07, 4)); K.put('glow', K.box(1.1, .16, .4).rotateY(face(r)).translate(...t)); } } }
const LIT = { hassan2: (d, w) => [33, d === 0 ? 0 : d === 1 ? w / 2 + .1 : -w / 2 - .1, d ? 9.5 : 6.6, d === 0 ? [1.7, -1.7] : d === 1 ? [2.1, -2.1] : [2.1, -1.4], 9 + d * 6], girder: (h, k) => [30, k * (h - .2), 9, [-2 * k, 1.1 * k], 12] };
// where a road deck ends, some asphalt runs on and fades into the photo
function aprons(THREE, K, W, w, bin, off = 0) {
  for (const end of [1, -1]) { const r = W.at(end > 0 ? W.L : 0), q = []; for (let a = 0; a <= 48; a += 6) { const e = r.e - r.ry * a * end, n = r.n + r.rx * a * end, u = a / 48; q.push([-1, 1].map(k => { const o = off + k * w / 2; return [e + r.rx * o, mix(r.z + TOP, r.z + TOP - .5, u) + .04, -(n + r.ry * o), (k + 1) / 2 * w, Math.min(47.6, Math.max(.4, a))]; })); } K.put(bin, sheet(THREE, q, false)); }
}
const STREET = 'vec3(1.,.62,.3)*1.5';   // as warm as the streets on both banks
function finish(THREE, K, S, near, extra, rail) {
  const T = paints(THREE), D = { side: THREE.DoubleSide };
  if (K.bins.body) S.add(K.done('body'), S.mat({ ...D, roughness: .85 }, extra || 'vec3(1.,.8,.52)*.1'), 'deck-body', 1);
  if (K.bins.tram) S.add(K.done('tram'), S.mat({ ...D, map: T.rails, roughness: .85 }, 'vec3(1.,.84,.6)*.16'), 'tram-deck');
  for (const [k, w, n] of [['road3', 12.6, 3], ['road2', 8, 2]]) if (K.bins[k]) S.add(K.done(k), S.mat({ ...D, map: T.road(w, n), roughness: .95 }, STREET), 'road-deck');
  for (const [k, w, n] of [['end3', 12.6, 3], ['end2', 8, 2]]) if (K.bins[k]) S.add(K.done(k), S.mat({ ...D, map: T.fade(w, n), roughness: .95, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -60 }, STREET), 'road-end');
  S.g.traverse(o => { if (o.name === 'tram-deck' || rail && o.name === 'deck-body') o.renderOrder = -.9; });   // the painted rails lie on top
  if (K.bins.fence) S.add(K.done('fence'), S.mat({ ...D, map: T.fence, alphaTest: .4, roughness: .5 }, 'vec3(1.,.86,.64)*.2'), 'railings');
  if (K.bins.metal) S.add(K.done('metal'), S.mat({ color: 0xc9cdce, roughness: .5, metalness: .3 }), 'posts');
  if (K.bins.glow) S.add(K.done('glow'), S.mat({ color: 0xdfe0dc, roughness: .5 }, 'vec3(1.,.82,.5)*5.'), 'lamp-heads');
}
// carriageway: top surface, thin slab with a shallow box below it, low white kerbs
const strip = (THREE, K, W, bin, w, deep = 1.5, off = 0) => {
  sweep(THREE, K, bin, W, [[off - w / 2, TOP], [off + w / 2, TOP]].map(([o, y]) => [o, y])); const h = w / 2 + .3;
  sweep(THREE, K, 'body', W, [[off - h + .35, TOP], [off - h + .35, .45], [off - h, .45], [off - h, -.75], [off - h * .55, -deep * .75], [off - h * .42, -deep], [off + h * .42, -deep], [off + h * .55, -deep * .75], [off + h, -.75], [off + h, .45], [off + h - .35, .45], [off + h - .35, TOP]], concrete);
};

// Pont Hassan II: a tram deck and two road decks side by side, on low arches of splayed ribs
const PIERS = [35, 72, 111, 150, 189, 228];
export function hassan2(lines) { return (THREE, { near = true, site } = {}) => {
  const K = kit(THREE), S = stage(THREE, site), step = near ? 6 : 16, O = lines.map(([p, w]) => [walk(p, step), w]);
  O.forEach(([W, w], d) => {
    strip(THREE, K, W, d ? 'road3' : 'tram', w); if (d) aprons(THREE, K, W, w, 'end3');
    railing(THREE, K, W, [-w / 2 - .15, w / 2 + .15], .42, d ? .7 : .85);
    const alongN = n => { let a = 0, b = W.L; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; W.at(m).n < n ? a = m : b = m; } return a; };
    const water = PIERS.map(alongN), seg = near ? 12 : 6;
    water.forEach((s, i) => {                                             // pier in the river, one long curved rib and one short strut
      const r = W.at(s), foot = 3.1, half = 1.35, base = pt(r, 0, 0), deck = q => q.z - 1.25; K.put('body', K.box(half * 2 + .5, foot + 2, 3.1), { x: base[0], y: -2, z: base[2], ry: face(r), c: 0xc9c1b1 });
      K.put('body', K.box(half * 2 + .1, .9, 2.6), { x: base[0], y: foot, z: base[2], ry: face(r), c: concrete });
      const rib = (len, thick, f) => { const lo = [], hi = []; for (let k = 0; k <= seg; k++) { const u = k / seg, q = W.at(s + len * u), y = mix(foot + .8, deck(q) + .1, f(u)), t = mix(thick, thick * .6, u), tilt = 1 - Math.min(1, f(Math.min(1, u + .05)) - f(Math.max(0, u - .05))) * 1.2; lo.push([q, y - t * .5 - (1 - tilt) * .3 - q.z]); hi.push([q, y + t * .5 + (1 - tilt) * .3 - q.z]); }
        for (const [A, B, o1, o2] of [[lo, lo, -half, half], [hi, hi, -half, half], [lo, hi, -half, -half], [lo, hi, half, half]]) K.put('body', sheet(THREE, A.map(([q, y], k) => [pt(q, o1, y), pt(q, o2, B[k][1])]), false), { c: 0xe2dccf }); };
      rib(28, 1.25, u => 1 - (1 - u) ** 2); rib(-10.5, 1.3, u => u ** .92);
    });
    for (let s = 14; s < W.L - 12; s += 27) {                             // on land: leaning columns in pairs
      const r = W.at(s); if (s > water[0] - 12 && s < water[5] + 34) continue; const top = r.z - 1.4; if (top < ground(-6.8195 + r.e / 92300, 34.0262 + r.n / 110900) + 1.2) continue;
      for (const k of [1, -1]) { const q = W.at(clamp(s + k * 4.2, 0, W.L)), a = pt(r, k * 1.1, 0), b = pt(q, k * w * .2, 0); K.put('body', beam(THREE, [a[0], -1, a[2]], [b[0], q.z - 1.3, b[2]], .72, near ? 8 : 5), { c: 0xcfc8ba }); }
    }
    if (near) lamps(THREE, K, W, ...LIT.hassan2(d, w));
  });
  for (const n of PIERS.flatMap(n => [n, n + 19.5])) { const q = O.map(([W]) => { let b = W.rows[0]; for (const r of W.rows) if (Math.abs(r.n - n) < Math.abs(b.n - n)) b = r; return b; }); K.put('body', beam(THREE, pt(q[0], 3, -1), pt(q[2], -3, -1), .5, 4), { c: concrete }); }   // cross beams tie the three decks
  finish(THREE, K, S, near, 'vec3(1.,.78,.46)*(.12+.75*exp(-max(y-2.,0.)/3.5))'); return { group: S.g, update: S.update };
}; }

// Mohammed VI Bridge: cables from two pointed towers of different height
const TALL = { n: -114, foot: 13, top: 213, w: [[0, 12], [.15, 16.4], [.33, 19.6], [.47, 19.3], [.62, 15.6], [.76, 10.2], [.88, 5], [1, .35]] };
const SMALL = { n: 262, foot: 13, top: 198, w: [[0, 2.6], [.1, 8.6], [.27, 15.6], [.45, 19.3], [.58, 17.4], [.72, 12.4], [.86, 6], [1, .35]] };
const spline = (P, t) => { let i = 0; while (i < P.length - 2 && P[i + 1][0] < t) i++; const p = k => P[clamp(k, 0, P.length - 1)], [x0, y0] = p(i), [x1, y1] = p(i + 1), h = x1 - x0, m = k => (p(k + 1)[1] - p(k - 1)[1]) / (p(k + 1)[0] - p(k - 1)[0]), u = (t - x0) / h; return y0 * (1 + 2 * u) * (1 - u) ** 2 + h * m(i) * u * (1 - u) ** 2 + y1 * u * u * (3 - 2 * u) + h * m(i + 1) * u * u * (u - 1); };
export function mohammed6(line) { return (THREE, { near = true, site } = {}) => {
  const K = kit(THREE), S = stage(THREE, site), W = walk(line, near ? 10 : 30), green = [], wires = [], atN = n => { let a = 0, b = W.L; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; W.at(m).n < n ? a = m : b = m; } return a; };
  for (const o of [-6.95, 6.95]) { strip(THREE, K, W, 'road3', 12.6, 2.2, o); aprons(THREE, K, W, 12.6, 'end3', o); } railing(THREE, K, W, [-13.4, -.5, .5, 13.4], .42, .8);
  if (near) for (let s = 6; s < W.L; s += 8) { const r = W.at(s); K.put('body', beam(THREE, pt(r, -3, -1.4), pt(r, 3, -1.4), .4, 4), { c: concrete }); }
  for (const T of [TALL, SMALL]) {
    const s0 = atN(T.n), r = W.at(s0), rows = near ? 40 : 18, H = T.top - T.foot;
    const P = (off, along, y) => [r.e + r.rx * off - r.ry * along, y, -(r.n + r.ry * off + r.rx * along)];
    const deep = t => mix(3.4, 6.6, Math.sin(Math.PI * clamp(t / .84, 0, 1)) ** .8) * (1 - clamp((t - .6) / .4, 0, 1) ** 1.6 * .9), y = t => T.foot - 3 + t * (H + 3);
    for (const k of [1, -1]) {
      const sec = t => { const c = spline(T.w, t), d = deep(t), out = 2 * Math.min(1, .25 + (1 - t) * 3), into = Math.min(Math.max(c, .3), 2 + 9 * clamp((t - .5) / .33, 0, 1) ** 2), b = Math.min(2.3, d * .45), g = 1.15 * Math.min(1, (1 - t) * 4); return [[c + out, -d], [c + out, -d + b], [c + out - g, -d + b], [c + out - g, d - b], [c + out, d - b], [c + out, d], [c - into, d], [c - into, d - b], [c - into + Math.min(g, into * .5), d - b], [c - into + Math.min(g, into * .5), -d + b], [c - into, -d + b], [c - into, -d], [c + out, -d]]; };
      const Q = Array.from({ length: rows + 1 }, (_, j) => { const t = j / rows; return sec(t).map(([o, a]) => P(k * o, a, y(t))); });
      for (let i = 0; i < 12; i++) K.put('blade', sheet(THREE, Q.map(q => [[...q[i], 0, q[i][1] / 6], [...q[i + 1], 1, q[i][1] / 6]]), false), { c: [2, 8].includes(i) ? 0xc6bfb0 : 0xe4ded1 });
      for (const a of [1, -1]) for (let j = Math.floor(rows * .4); j < rows; j++) { const q = t => { const [o] = sec(t)[0], d = deep(t); return P(k * (o + .12), a * (d - .9), y(t)); }; K.put('green', beam(THREE, q(j / rows), q((j + 1) / rows), .5, 4)); }
      const N = near ? 20 : 14, reach = 176;
      for (const dir of [1, -1]) for (let i = 1; i <= N; i++) { const f = i / N, q = W.at(clamp(s0 + dir * (12 + (reach - 12) * f), 0, W.L)), t = mix(.8, .965, f), a = P(k * Math.max(.6, spline(T.w, t) * .75), dir * deep(t) * .9, y(t)), b = pt(q, k * 13.9, .2); wires.push(...a, ...b); if (near) K.put('cable', beam(THREE, a, b, .13, 3)); }
      const f = P(k * T.w[0][1], 0, T.foot - 5); K.put('blade', K.box(9, 6, 14), { x: f[0], y: f[1], z: f[2], ry: face(r), c: 0xbdb5a5 });
    }
    { const a = P(0, 0, T.top - 1.5); K.put('blade', new THREE.ConeGeometry(.9, 5, 6), { x: a[0], y: a[1] + 2, z: a[2], c: 0xe9e5da }); K.put('red', new THREE.SphereGeometry(.7, 8, 6), { x: a[0], y: a[1] + 5, z: a[2] }); }
    const c = r.z - 3.4, L = P(-17.6, 0, c), R = P(17.6, 0, c); K.put('blade', beam(THREE, L, R, 1.5, 4), { c: 0xd2cbbd });                                      // cross beam under the deck
  }
  for (let s = atN(-300); s > 6; s -= 47) for (const o of [-7, 7]) { const r = W.at(s), g = ground(-6.7597 + r.e / 92400, 33.93785 + r.n / 110900), h = r.z - 2 - g + 4; if (h < 6) continue; const a = pt(r, o, 0); K.put('body', K.box(5.4, h, 2.6), { x: a[0], y: g - 4, z: a[2], ry: face(r), c: 0xc9c2b3 }); K.put('body', K.box(8.4, 1.5, 3), { x: a[0], y: r.z - 3.5, z: a[2], ry: face(r), c: concrete }); }
  for (let s = 4; s < W.L; s += near ? 7 : 14) for (const o of [-13.95, 13.95]) { const p = pt(W.at(s), o, -.5); K.put('green', K.box(.9, .7, 1.6), { x: p[0], y: p[1], z: p[2] }); }
  const joints = canvas(THREE, 64, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(90,84,74,.3)'; g.fillRect(0, 0, w, 3); g.fillStyle = 'rgba(90,84,74,.1)'; g.fillRect(8, 0, 6, h); g.fillRect(40, 0, 9, h); }, [1, 1]);
  S.add(K.done('blade'), S.mat({ map: joints, roughness: .8, side: THREE.DoubleSide }, 'vec3(1.,.58,.2)*(.55+.5*exp(-abs(y-60.)/70.))'), 'bridge-towers', 1);
  S.add(K.done('green'), S.mat({ color: 0xcfd2c8, roughness: .6 }, 'vec3(.03,.95,.26)*1.1'), 'green-lights'); S.lamp(K.done('red'), 0xff3b28, 1.6);
  const lm = new THREE.LineBasicMaterial({ color: 0xf4f3ee, transparent: true, opacity: near ? .5 : .75 }), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); S.g.add(new THREE.LineSegments(lg, lm));
  // a line is never thinner than a pixel: from far away the cables would close into two white peaks, so they fade with the distance
  lm.onBeforeCompile = s => { s.uniforms.from = U.eye; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 from; varying float thin;').replace('#include <begin_vertex>', `#include <begin_vertex>\nthin = clamp(${near ? '900.' : '620.'} / length((modelMatrix * vec4(position, 1.)).xyz - from), .05, 1.);`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float thin;').replace('#include <opaque_fragment>', 'diffuseColor.a *= thin; #include <opaque_fragment>'.replace('; #', ';\n#')); };
  if (near) S.add(K.done('cable'), S.mat({ color: 0xf6f5f1, roughness: .5 }, 'vec3(1.,.8,.5)*.25'), 'cables');
  finish(THREE, K, S, near); return { group: S.g, update: o => { S.update(o); lm.color.setScalar(.96 - .5 * (o.night || 0)); } };
}; }

// a plain beam bridge that grows deeper over its piers. kind: road or rail
export function girder(line, { w, spans, at, rail, lanes }) { return (THREE, { near = true, site } = {}) => {
  const K = kit(THREE), S = stage(THREE, site), W = walk(line, near ? 4 : 10), piers = []; for (let i = 1; i < spans; i++) piers.push(W.L * i / spans);
  const depth = s => { const d = Math.min(...piers.map(p => Math.abs(p - s))), L = W.L / spans / 2; return rail ? 2.3 : 1.5 + 1.5 * (1 - clamp(d / L, 0, 1)) ** 2; }, h = w / 2 + .4;
  sweep(THREE, K, 'body', W, r => { const d = Math.max(.9, depth(r.s)); return [[-h + .4, TOP], [-h + .4, .7], [-h, .7], [-h, -.7], [-h * .72, -.9], [-h * .66, -d], [h * .66, -d], [h * .72, -.9], [h, -.7], [h, .7], [h - .4, .7], [h - .4, TOP]]; }, rail ? 0xbdb4a4 : concrete);
  if (rail) sweep(THREE, K, 'body', W, [[-h + .4, TOP], [h - .4, TOP]], 0x8d8478);
  else { const c = w / 2 - lanes[0] / 2; for (const o of [-c, c]) K.put(lanes[1], sheet(THREE, W.rows.map(r => [-1, 1].map(k => [...pt(r, o + k * lanes[0] / 2, TOP), (k + 1) / 2 * lanes[0], r.s])), false)); const m = w / 2 - lanes[0]; if (m > .2) sweep(THREE, K, 'body', W, [[-m, TOP], [-m, .25], [m, .25], [m, TOP]], 0xcfc9bb); }
  railing(THREE, K, W, [-h + .2, h - .2], .68, .75);
  for (const s of piers) {                                                // short wide piers, opened by an arch
    const r = W.at(s), top = r.z - depth(s) + .2, g = Math.min(.1, ground(at[0] + r.e / 92300, at[1] + r.n / 110900)) - 1.5, p = pt(r, 0, 0), H = top - g, a = h * .8, b = h * .52; if (r.z < 3.6) continue; const legs = w > 14 ? 2 : 1, holes = [];
    if (!rail) for (let i = 0; i < legs; i++) { const c = legs > 1 ? (i ? 1 : -1) * b * .5 : 0, q = b / legs * .52, y0 = 1.6, y1 = H - 1.5; if (y1 < y0 + .8) continue; const hole = [[c - q, y0]]; for (let k = 0; k <= 8; k++) { const t = Math.PI * (1 - k / 8); hole.push([c + Math.cos(t) * q, y1 - (y1 - y0) * .55 * (1 - Math.sin(t))]); } hole.push([c + q, y0]); holes.push(hole); }
    K.put('body', K.plate([[-b, 0], [b, 0], [b, H * .45], [a, H], [-a, H], [-b, H * .45]], holes, rail ? 2.4 : 3).translate(0, 0, rail ? 1.2 : 1.5), { x: p[0], y: g, z: p[2], ry: face(r), c: 0xc8c0b0 });
  }
  if (!rail) { const c = w / 2 - lanes[0] / 2; for (const o of [-c, c]) aprons(THREE, K, W, lanes[0], lanes[1].replace('road', 'end'), o); }
  if (near && !rail) for (const k of [-1, 1]) lamps(THREE, K, W, ...LIT.girder(h, k));
  finish(THREE, K, S, near, null, rail); return { group: S.g, update: S.update };
}; }

// Which decks of the road data these models replace. Also lifts the road of Pont Hassan II, whose heights dip to the river bank in the data, to the level of the tram beside it.
export function riverBridges(decks) {
  const out = [], used = new Set(), get = (...a) => find(decks, ...a.map(p => [p[0], p[1]])), take = (id, z, ds, make) => { if (ds.some(d => !d)) return; ds.forEach(d => used.add(d)); out.push({ id, at: MID[id], ...make(ds.map(d => d.p.map(p => to(MID[id], p)))) }); };
  const heads = [], glow = (id, W, lit) => { const [x, y] = toLocal(...MID[id]); for (const [r, h] of posts(W, ...lit)) for (const [o, u] of h) heads.push([x + r.e + r.rx * o, y + r.n + r.ry * o, r.z + u]); };
  const tram = decks.filter(d => d.k === 'tram' && d.p.some(p => near2(p, [-6.8197, 34.027], 3e-4)));
  const J1 = [-6.819445, 34.026288], J2 = [-6.819594, 34.026267], h2 = [get([-6.821911, 34.025132], J1), get(J1, [-6.817213, 34.034043]), get([-6.817328, 34.034147], J2), get(J2, [-6.821905, 34.025201])];
  let lifted = null;
  if (tram.length > 1 && h2.every(Boolean)) {
    const lift = (d, fwd) => { const P = d.p, n = P.length, D = [0]; for (let i = 1; i < n; i++) D.push(D[i - 1] + Math.hypot((P[i][0] - P[i - 1][0]) * 92300, (P[i][1] - P[i - 1][1]) * 110900)); const L = D[n - 1], ramp = L < 400, zEnd = ramp ? 15.6 : 0; P.forEach((p, i) => { const s = fwd ? D[i] : L - D[i]; p[2] = ramp ? 10.2 + (zEnd - 10.2) * s / L : s < 380 ? Math.max(p[2], mix(10.2, 8.5, s / 380)) : p[2]; }); };   // s runs away from the joint on the river bank
    lift(h2[0], false); lift(h2[1], true); lift(h2[2], false); lift(h2[3], true); lifted = h2;
    const t1 = tram.find(d => near2(d.p[0], [-6.819986, 34.030843], 5e-5)) || tram[0], t2 = tram.find(d => near2(d.p[0], [-6.822355, 34.025447], 5e-5)) || tram[1];
    tram.forEach(d => used.add(d)); take('hassan2', 0, [...h2, t1, t2], ([a, b, c, d, u, v]) => { const L = [[between([...u].reverse(), v), 11.4], [[...c, ...d.slice(1)].reverse(), 12], [[...a, ...b.slice(1)], 12]]; L.forEach(([q, w], i) => glow('hassan2', walk(q, 6), LIT.hassan2(i, w))); return { build: hassan2(L), ball: [620, 10], reach: 900, base: .4, long: 300 }; });
  }
  take('m6', 0, [get([-6.75966, 33.933283], [-6.759503, 33.943134]), get([-6.759653, 33.942878], [-6.759828, 33.932891])], ([a, b]) => ({ build: mohammed6(between(a, b)), ball: [620, 100], reach: 1700, base: 11 }));
  take('youssef', 0, [get([-6.808472, 34.019471], [-6.805645, 34.019947]), get([-6.805604, 34.020055], [-6.808594, 34.019546])], ([a, b]) => { const q = between(a, b); for (const k of [-1, 1]) glow('youssef', walk(q, 4), LIT.girder(27 / 2 + .4, k)); return { build: girder(q, { w: 27, spans: 6, at: MID.youssef, lanes: [12.6, 'road3'] }), ball: [170, 6], reach: 800, base: .4 }; });
  take('fida', 0, [get([-6.809298, 34.020865], [-6.80606, 34.021703]), get([-6.806151, 34.021763], [-6.809357, 34.02093])], ([a, b]) => { const q = between(a, b); for (const k of [-1, 1]) glow('fida', walk(q, 4), LIT.girder(19 / 2 + .4, k)); return { build: girder(q, { w: 19, spans: 7, at: MID.fida, lanes: [8, 'road2'] }), ball: [180, 6], reach: 800, base: .4 }; });
  take('rail', 0, [get([-6.810013, 34.018162], [-6.80581, 34.017834]), get([-6.805739, 34.017871], [-6.810102, 34.018192])], ([a, b]) => ({ build: girder(between(a, b), { w: 10.6, spans: 11, at: MID.rail, rail: true }), ball: [230, 8], reach: 800, base: .4 }));
  return { models: out, used, lifted, heads };
}
// roads that share the lifted decks follow them, and the slip roads climb to meet them
export function liftRoads(roads, lifted) {
  if (!lifted) return; const J = [-6.81952, 34.026278], m = (a, b) => [(a[0] - b[0]) * 92300, (a[1] - b[1]) * 110900];
  for (const r of roads) {
    if (r.c !== 'trunk' || !r.p.some(p => near2(p, [-6.8195, 34.0275], 4.5e-3))) continue;
    for (const p of r.p) { let best = 6, z = null; for (const d of lifted) for (let i = 0; i + 1 < d.p.length; i++) { const [x, y] = m(p, d.p[i]), [dx, dy] = m(d.p[i + 1], d.p[i]), t = clamp((x * dx + y * dy) / (dx * dx + dy * dy || 1), 0, 1), q = Math.hypot(x - dx * t, y - dy * t); if (q < best) { best = q; z = mix(d.p[i][2], d.p[i + 1][2], t); } }
      if (z != null) p[2] = z; else { const [x, y] = m(p, J), q = Math.hypot(x, y); if (q < 110 && y < 5) p[2] = mix(Math.max(p[2], 9), p[2], clamp((q - 15) / 90, 0, 1)); } }
  }
}
