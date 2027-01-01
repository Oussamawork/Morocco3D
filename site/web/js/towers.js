// Mohammed VI Tower on its podium. Metres from the tower's axis, x = east, y up, z = south.
// Known sizes: 250 m high, 55 floors. The plan is traced from a 0.25 m satellite photo; profile and small parts are read from photographs.
import { kit, stage, canvas } from './hassan.js';
import { sheet, beam, palms, mix, clamp } from './shapes.js';
const TAU = Math.PI * 2;
const FOOT = 9, TOP = 250, FLOOR = 4.3;
// half width of the tower at a share of its height
const SIDE = [[0, .86], [.12, .94], [.3, 1], [.48, .97], [.6, .89], [.7, .765], [.77, .635], [.84, .485], [.89, .37], [.93, .275], [.965, .195], [.985, .135], [1, .05]];
const spline = (P, t) => { let i = 0; while (i < P.length - 2 && P[i + 1][0] < t) i++; const p = k => P[clamp(k, 0, P.length - 1)], [x0, y0] = p(i), [x1, y1] = p(i + 1), h = x1 - x0, m = k => (p(k + 1)[1] - p(k - 1)[1]) / (p(k + 1)[0] - p(k - 1)[0]), u = (t - x0) / h; return y0 * (1 + 2 * u) * (1 - u) ** 2 + h * m(i) * u * (1 - u) ** 2 + y1 * u * u * (3 - 2 * u) + h * m(i + 1) * u * u * (u - 1); };
// the glass front looks north and closes in a pointed arch below the tip: its half angle at a height
const APEX = .9, front = t => t >= APEX ? 0 : 1.92 * (1 - clamp((t - .42) / (APEX - .42), 0, 1) ** 2.6) ** .62;
const skin = (t, a, out = 0) => { const s = spline(SIDE, t); return [Math.sin(a) * (23 * s + out), FOOT + t * (TOP - FOOT), -Math.cos(a) * (19.5 * s + out)]; };   // a = angle from north

// podium: west and east edges from north to south, as [east, north]
const WEST = [[-50, 72], [-53, 37], [-52.5, -8], [-46.4, -42], [-40, -80], [-33, -101]], EAST = [[49, 82], [58, 41], [65, -5], [68.5, -42], [68, -75], [65, -94]];
const at = (P, v) => { const f = clamp(v, 0, 1) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)), t = f - i, p = k => P[clamp(k, 0, P.length - 1)]; return [0, 1].map(k => { const [a, b, c, d] = [p(i - 1)[k], p(i)[k], p(i + 1)[k], p(i + 2)[k]]; return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); }); };
const roofY = (e, n) => 12.6 - 6.2 * Math.min(1, ((n + 10) / 92) ** 2) - 1.1 * ((e - 8) / 62) ** 2;
const spot = (u, v, grow = 0) => { const w = at(WEST, v), o = at(EAST, v), e = mix(w[0], o[0], u), n = mix(w[1], o[1], u) + (v < .5 ? 4 : -2) * Math.sin(Math.PI * u) * Math.abs(1 - 2 * v) ** 6; return [e - grow * (u * 2 - 1), n - grow * (1 - 2 * v)]; };
export const PODIUM = [...WEST, ...[...EAST].reverse()];
const LOUVRES = [[[-33.3, 43.5], [-26, -35], 4.2], [[28.3, 50.5], [36.2, -29.4], 4.2]];
const SLOTS = [...[-22, -14.4, -6.6, 1.2, 9.3, 17.2].map((e, i) => [[e - .6, 47.4 + i * .9], [e + .6, 35.4 + i * .9], 2.7]), ...[-12.2, -3.8, 4.6, 13, 21.4].map(e => [[e - 1, -60], [e + 1, -81], 3.5]), [[-13, -34.6], [16, -31.6], 3.2]];

export function* buildTower(THREE, { near = true, site } = {}) {
  yield; const K = kit(THREE), S = stage(THREE, site), rows = near ? 72 : 30;
  // white shell: fine upright ribs round the south, closing over the glass towards the tip
  yield; const cols = near ? 220 : 56, shell = [];
  yield; for (let j = 0; j <= rows; j++) { yield; const t = (j / rows) ** .93, f = front(t), r = []; for (let i = 0; i <= cols; i++) { const a = f + .0001 + (TAU - 2 * f - .0002) * i / cols; r.push([...skin(t, a, near ? (i % 4 < 2 ? .32 : 0) : .15), i / 4, t * 241 / 13]); } shell.push(r); }
  yield; const panels = canvas(THREE, 256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,128,134,.34)'; g.fillRect(0, 0, w, 5); g.fillStyle = 'rgba(120,128,134,.16)'; g.fillRect(0, h / 2, w, 3); g.fillRect(0, 0, 14, h); g.fillRect(120, 0, 10, h); }, [1, 1]);
  yield; S.add(sheet(THREE, shell, false), S.mat({ vertexColors: false, color: 0xf1f0ec, map: panels, roughness: .48, side: THREE.DoubleSide }, 'vec3(1.,.86,.66)*(.07+.42*exp(-y/45.)+.34*smoothstep(205.,250.,y))'), 'tower-shell', 1);
  // curtain wall, set back behind its fins
  yield; const FINS = near ? 48 : 24, gc = near ? 60 : 24, wall = []; yield; for (let j = 0; j <= rows; j++) { yield; const t = j / rows * APEX, f = front(t), r = []; for (let i = 0; i <= gc; i++) { const a = -f + 2 * f * i / gc, p = skin(t, a, -.35); r.push([...p, a * 7.5, (p[1] - FOOT) / FLOOR]); } wall.push(r); }
  yield; const glass = canvas(THREE, 128, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#5d7488'); q.addColorStop(.7, '#7c94a6'); q.addColorStop(1, '#8fa5b4'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#c9cfd1'; g.fillRect(0, h - 24, w, 24); g.fillStyle = '#4c5c69'; g.fillRect(0, h - 27, w, 3); g.fillRect(0, 0, 5, h); g.fillRect(62, 0, 4, h); }, [1, 1]), painted = near ? null : canvas(THREE, 1024, 64, (g, w, h) => { g.fillStyle = '#2f4456'; g.fillRect(0, 0, w, h); g.fillStyle = '#5d7180'; g.fillRect(0, h - 11, w, 11); g.fillStyle = '#f6f4ee'; for (let k = 0; k <= 17; k++) { const d = w / 17 * (.34 + .34 * Math.abs(k / 8.5 - 1)); g.fillRect(k / 17 * w - d / 2, 0, d, h); } }, [1.9 * 2 * 7.5, 1]); if (painted) painted.offset.x = .5;   // fewer and wider than the real ones, so that they can still be told apart; towards the sides they hide more of the glass
  const rooms = 'vec3(1.,.68,.34)*(.3+2.3*step(.42,fract(sin(dot(floor(vec2(atan(vLoc.x,-vLoc.z)*7.5,(vLoc.y-9.)/4.3)),vec2(12.9898,78.233)))*43758.5453)))*step(.2,fract((vLoc.y-9.)/4.3))';
  yield; S.add(sheet(THREE, wall, false), S.mat({ vertexColors: false, map: painted || glass, roughness: near ? .16 : .45, metalness: near ? .35 : .05, side: THREE.DoubleSide }, rooms), 'tower-glass', 1);
  yield; const steps = near ? 40 : 18;
  // from far away the fins are thinner than a pixel and would only flicker: there they are painted on the glass, which fades them evenly
  yield; for (let k = near ? 0 : FINS + 1; k <= FINS; k++) { yield;                                       // each fin runs up until it meets the edge of the glass
    const a = (k / FINS * 2 - 1) * 1.9; let end = APEX; while (end > .05 && front(end) < Math.abs(a) + .02) end -= .005; if (end < .1) continue; const q = [[], [], [], []], w = near ? .013 : .022;
    for (let j = 0; j <= steps; j++) { const t = j / steps * end; [[-w, -.35], [-w, .85], [w, .85], [w, -.35]].forEach(([d, o], i) => q[i].push(skin(t, a + d, o))); }
    for (let i = 0; i < 3; i++) K.put('fin', sheet(THREE, [q[i], q[i + 1]], false));
  }
  yield; for (const [t, h] of [[.612, .5], [.632, .5], [.002, .7]]) { yield; const f = front(t), lo = [], hi = []; for (let i = 0; i <= 40; i++) { const a = -f + 2 * f * i / 40; lo.push(skin(t, a, .95)); hi.push(skin(t + h / 241 * 2, a, .95)); } K.put('fin', sheet(THREE, [lo, hi], false)); }   // the two stronger lines two thirds up
  yield; S.add(K.done('fin'), S.mat({ color: 0xece9e2, roughness: .5, side: THREE.DoubleSide }, 'vec3(1.,.82,.56)*(.2+.3*exp(-y/50.))'), 'tower-fins');
  yield; for (const s of [1, -1]) { yield;                                              // edge where the white shell meets the glass, and the dark slot in the tip
    const e = [[], [], []]; for (let j = 0; j <= rows; j++) { const t = j / rows * (APEX - .004), a = s * front(t); e[0].push(skin(t, a, -.4)); e[1].push(skin(t, a, 1.15)); e[2].push(skin(t, a + s * .045 * (1 - t * .5), .3)); }
    K.put('edge', sheet(THREE, [e[0], e[1]], false)); K.put('edge', sheet(THREE, [e[1], e[2]], false));
    const slot = [[], []]; for (let j = 0; j <= 8; j++) { const t = .938 + j / 8 * .052, d = .34 * Math.sin(Math.PI * (.12 + .8 * j / 8)); slot[0].push(skin(t, s * 1.5 - d, .38)); slot[1].push(skin(t, s * 1.5 + d, .38)); } K.put('dark', sheet(THREE, slot, false));
  }
  yield; { yield; const slit = [[], []]; yield; for (let i = 0; i <= 12; i++) { const a = 2.55 + i / 12 * .8; slit[0].push(skin(.755, a, .5)); slit[1].push(skin(.763, a, .5)); } yield; K.put('dark', sheet(THREE, slit, false)); }
  yield; S.add(K.done('edge'), S.mat({ color: 0xf6f5f1, roughness: .4, side: THREE.DoubleSide }, 'vec3(1.,.95,.86)*.55'), 'tower-edge');
  yield; S.lamp(new THREE.SphereGeometry(.7, 8, 6).translate(0, TOP + .4, 0), 0xff3b28, 1.6);

  // podium: a low curved slab with a thin sharp rim, dark underneath
  yield; const N = near ? 36 : 14, C = near ? 24 : 8, top = [], put = (u, v, dy, g) => { const [e, n] = spot(u, v, g); return [e, roofY(...spot(u, v)) + dy, -n]; };
  yield; for (let j = 0; j <= N; j++) { yield; const r = []; for (let i = 0; i <= C; i++) { const p = put(i / C, j / N, 0, 0); r.push([...p, p[0] / 6, p[2] / 6]); } top.push(r); }
  yield; const slabs = canvas(THREE, 256, 256, (g, w, h) => { g.fillStyle = '#f3f0e8'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,112,98,.2)'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.strokeRect(0, i * 64, w, 64); g.strokeRect(i * 64, 0, 64, h); } }, [1, 1]);
  yield; S.add(sheet(THREE, top, false), S.mat({ vertexColors: false, color: 0xe9e5db, map: slabs, roughness: .8, side: THREE.DoubleSide }, 'vec3(1.,.86,.66)*.1'), 'podium-roof', 1);
  yield; const rim = []; yield; for (let i = 0; i <= N; i++) rim.push([0, i / N]); yield; for (let i = 1; i <= C; i++) rim.push([i / C, 1]); yield; for (let i = N - 1; i >= 0; i--) rim.push([1, i / N]); yield; for (let i = C - 1; i >= 0; i--) rim.push([i / C, 0]);
  const ring = (g, f) => rim.map(([u, v]) => { const p = put(u, v, 0, g); p[1] = f(p[1]); return p; });
  yield; K.put('soffit', sheet(THREE, [ring(0, y => y), ring(0, y => y - .7), ring(13, y => y - 2.2)], false), { c: 0x34373a });
  yield; S.add(K.done('soffit'), S.mat({ roughness: .55, side: THREE.DoubleSide }, 'vec3(1.,.8,.5)*2.4*smoothstep(3.,8.,y)'), 'podium-soffit', 1);
  yield; const lobby = [ring(13, () => 0), ring(13, y => y - 2.2)]; yield; S.add(sheet(THREE, lobby, false), S.mat({ vertexColors: false, color: 0x51616b, roughness: .2, metalness: .3, side: THREE.DoubleSide }, 'vec3(1.,.78,.48)*2.6'), 'podium-glass', 1);
  const pill = (a, b, w, up, n = near ? 9 : 4) => { const d = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), q = [[], []], T = (s, k) => { const e = a[0] + Math.cos(d) * s - Math.sin(d) * k, m = a[1] + Math.sin(d) * s + Math.cos(d) * k; return [e, roofY(e, m) + up, -m, s / 1.6, k / 1.6]; }; for (let i = 0; i <= n * 3; i++) { const s = i <= n ? -w * Math.cos(i / n * Math.PI / 2) : i < n * 2 ? (i - n) / n * L : L + w * Math.sin((i - 2 * n) / n * Math.PI / 2), k = i <= n ? w * Math.sin(i / n * Math.PI / 2) : i < n * 2 ? w : w * Math.cos((i - 2 * n) / n * Math.PI / 2); q[0].push(T(s, k)); q[1].push(T(s, -k)); } return sheet(THREE, q, false); };
  yield; for (const [a, b, w] of [...LOUVRES, ...SLOTS]) K.put('kerb', pill(a, b, w + .45, .14), { c: 0xf7f5ee });
  yield; for (const [a, b, w] of LOUVRES) K.put('louvre', pill(a, b, w, .3)); yield; for (const [a, b, w] of SLOTS) K.put('dark', pill(a, b, w, .3));
  yield; { yield; const q = [[], []], n = near ? 24 : 10, sq = v => Math.sign(v) * Math.abs(v) ** .28; yield; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI, n0 = 24.5 * sq(Math.cos(a)), w = 21.5 * sq(Math.sin(a)); for (const k of [0, 1]) { const e = (k ? 1 : -1) * w + n0 * .06; q[k].push([e, roofY(e, n0) + .22, -n0]); } } yield; K.put('dark', sheet(THREE, q, false)); }   // the open court round the foot of the tower
  yield; S.add(K.done('kerb'), S.mat({ roughness: .7, side: THREE.DoubleSide }), 'podium-kerbs');
  yield; S.add(K.done('dark'), S.mat({ color: 0x2b3238, roughness: .35, side: THREE.DoubleSide }, 'vec3(1.,.78,.5)*1.6'), 'openings');
  yield; const slat = canvas(THREE, 64, 64, (g, w, h) => { g.fillStyle = '#39434a'; g.fillRect(0, 0, w, h); g.fillStyle = '#79858c'; g.fillRect(0, 0, w * .42, h); }, [1, 1]); yield; S.add(K.done('louvre'), S.mat({ map: slat, roughness: .35, side: THREE.DoubleSide }, 'vec3(1.,.78,.5)*.8'), 'louvres');
  yield; if (near) {
    yield; const ribs = []; let run = 0, last = null;                            // slanting white ribs carry the rim
    yield; for (let i = 0; i < 520; i++) { const f = i / 520 * (rim.length - 1), k = Math.floor(f), t = f - k, u = mix(rim[k][0], rim[k + 1][0], t), v = mix(rim[k][1], rim[k + 1][1], t), o = put(u, v, 0, 3.2), p = put(u, v, 0, 12.6); if (last) run += Math.hypot(o[0] - last[0], o[2] - last[2]); last = o; if (run < 5.6) continue; run = 0; ribs.push([p, o]); }
    yield; for (const [p, o] of ribs) K.put('rib', beam(THREE, [p[0], 0, p[2]], [o[0], o[1] - 1, o[2]], .24, 5)); yield; S.add(K.done('rib'), S.mat({ color: 0xe8e6e0, roughness: .5 }, 'vec3(1.,.84,.6)*.7'), 'ribs');
    yield; for (let e = 42; e < 62; e += 3.6) for (const n of [-74, -80, -86]) K.put('pv', new THREE.BoxGeometry(3, .12, 4.6).rotateX(.12).translate(e, roofY(e, n) + .7, -n)); yield; S.add(K.done('pv'), S.mat({ color: 0x25354a, roughness: .25, metalness: .4 }), 'solar');
    yield; K.put('gate', K.box(1.4, 7.4, 9).translate(-50.5, 0, 8)); yield; K.put('gate', K.box(1.5, 5, 4.4).translate(-50.6, 0, 8), { c: 0x3a4348 }); yield; S.add(K.done('gate'), S.mat({ color: 0xf4f1ea, roughness: .5 }, 'vec3(1.,.84,.6)*.6'), 'river-door');
    yield; const p = []; yield; for (const [x, a, b, d] of [[-63, 62, -78, 9.4], [-70, 58, -46, 11], [77, 70, -86, 11]]) for (let n = a; n > b; n -= d) p.push([x + 2 * Math.sin(n), 0, -n]); yield; palms(THREE, K, S, p);
  }
  return { group: S.g, update: S.update };
}
