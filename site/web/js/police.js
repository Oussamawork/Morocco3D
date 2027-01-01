// Headquarters of the national police (DGSN) in Hay Riad, opened in May 2026: the outside only, as press photographs show it.
// Frame as in police-far.js: x across the site, v along its axis towards the ring road, y up, z = -v.
// Read from photographs by Hespress, Le360, TelQuel and 2M of the opening: the north front, the office blocks, the garden, the emblem fountain, the sign at the street. The wall and everything outside it: police-edge.js.
// Not visible there and therefore assumed: the main building's garden side, the outer side of its west wing, the roofs' details. The buildings south of the avenue are plain volumes.
// Left out on purpose: everything about guarding the place. The portrait on the front and in the garden is a plain tiled panel here.
import { kit, stage, canvas } from './hassan.js';
import { sheet } from './shapes.js';
import { BLOCKS, LOW, LAMPS, SHIFT, WALL, ground, lit, world, POLICE } from './police-far.js';
import { readEarth, earth } from './streets.js';
import { level } from './closeups.js';
import { edge, skins as around } from './police-edge.js';

const PI = Math.PI, hash = (i, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const WHITE = 0xf5f3ee, STONE = 0xffffff, GREY = 0x858990, DARK = 0x1b202a, F = 4.05;
// some windows lit at night, each bay of each floor for itself
const LIT = (share, k) => `vec3(1.,.47,.18)*${k}*step(${(1 - share).toFixed(2)},fract(sin(dot(floor(vec2((vLoc.x+vLoc.z)/3.1+.02,vLoc.y/4.05)),vec2(12.99,78.23)))*43758.55))`;
const GLOW = { stone: 'vec3(1.,.74,.4)*(.16+.75*exp(-y/7.)+.7*exp(-max(y-22.6,0.)/2.)*step(22.6,y))', white: 'vec3(1.,.85,.62)*(.13+.35*exp(-y/8.))', grey: 'vec3(1.,.85,.65)*.14', win: LIT(.42, '13.'), curtain: `vec3(.75,.85,1.)*.33+${LIT(.3, '4.')}`, flag: 'vec3(2.6)', sign: 'vec3(1.,.93,.78)*1.1', soft: 'vec3(1.,.86,.62)*.5', lattice: 'vec3(1.,.9,.7)*(.4+.4*exp(-y/12.))' };

const starPath = (g, x, y, r, in_ = .382) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, k = i % 2 ? r * in_ : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k); } g.closePath(); };
const pentagram = (g, x, y, r, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'miter'; g.beginPath(); for (let i = 0; i < 5; i++) { const a = -PI / 2 + i * PI * 4 / 5; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.stroke(); };
// the shield of the emblem, in units of half its width; y up
const HALF = [[0, -1.32], [.3, -1.08], [.6, -.68], [.82, -.18], [.92, .3], [.94, .72], [.97, .84], [.62, .78], [.28, .84], [0, .96]], SHIELD = [...HALF, ...HALF.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
function emblem(g, w, h, crown = true) {   // centre of the shield at 62 % of the height
  const u = w * .47, X = x => w / 2 + x * u, Y = y => h * .6 - y * u, trace = k => { g.beginPath(); SHIELD.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x * k), Y(y * k))); g.closePath(); };
  trace(1); g.fillStyle = '#b79a62'; g.fill(); trace(.93); g.fillStyle = '#e0c68e'; g.fill(); trace(.83); g.fillStyle = '#b5202b'; g.fill();
  g.save(); trace(.83); g.clip(); g.fillStyle = '#1c6b43'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(s), Y(.9)); g.lineTo(X(s * .72), Y(.8)); g.quadraticCurveTo(X(s * .6), Y(-.3), X(s * .05), Y(-1.2)); g.lineTo(X(s), Y(-1.3)); g.closePath(); g.fill(); }
  g.fillStyle = '#e5cf9c'; g.strokeStyle = '#e5cf9c'; g.lineWidth = u * .03; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(s * .04), Y(-1)); g.quadraticCurveTo(X(s * .56), Y(-.5), X(s * .62), Y(.5)); g.stroke(); for (let i = 0; i < 8; i++) { const t = i / 8, x = s * (.16 + .46 * Math.sin(t * PI / 2)), y = -.86 + 1.4 * t; for (const d of [-1, 1]) { g.save(); g.translate(X(x + d * .07), Y(y + .06)); g.rotate(s * .2 + d * .55); g.beginPath(); g.ellipse(0, 0, u * .04, u * .11, 0, 0, 7); g.fill(); g.restore(); } } }
  g.restore(); pentagram(g, X(0), Y(.24), u * .36, u * .1, '#e5cf9c'); pentagram(g, X(0), Y(.24), u * .345, u * .05, '#1c6b43'); g.fillStyle = '#e5cf9c'; g.font = `700 ${u * .36}px "Geeza Pro","Noto Sans Arabic",Tahoma,sans-serif`; g.textAlign = 'center'; g.fillText('ش', X(0), Y(-.42));
  if (!crown) return; const cy = Y(1.14); g.fillStyle = '#a81c26'; g.beginPath(); g.ellipse(X(0), cy, u * .4, u * .3, 0, PI, 0); g.fill(); g.fillStyle = '#d3b573'; g.fillRect(X(-.4), cy - u * .03, u * .8, u * .16); for (let i = 0; i < 5; i++) { const a = PI * (i + .5) / 5; for (let j = 1; j < 5; j++) { const k = j / 4; g.beginPath(); g.arc(X(0) - Math.cos(a) * u * .42 * Math.sqrt(1 - (k * .8) ** 2) * 1, cy - Math.sin(k * 1.3) * u * .32, u * .045, 0, 7); g.fill(); } } starPath(g, X(0), cy - u * .4, u * .12); g.fill();
}

// the ground around the site must be known before the wall and the streets can lie on it
export async function ready() { const P = [[-230, -520], [-230, 320], [260, 320], [260, -520]].map(world), X = P.map(p => p[0]), Y = P.map(p => p[1]), ok = await readEarth(level, Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)); return (T, o) => buildPolice(T, { ...o, up: ok ? (x, v) => earth(...world([x, v])) - POLICE.z : () => -.1 }); }

function buildPolice(THREE, { near = true, site = null, lite = false, up } = {}) {
  const K = kit(THREE), S = stage(THREE, site), two = THREE.DoubleSide, SH = r => sheet(THREE, r, false); S.g.position.z = SHIFT;
  const bx = (bin, x0, x1, v0, v1, y0, y1, c) => K.put(bin, K.box(Math.abs(x1 - x0), y1 - y0, Math.abs(v1 - v0)), { x: (x0 + x1) / 2, y: y0, z: -(v0 + v1) / 2, c });
  // an upright panel with its picture: middle of its foot, width, height, direction it faces (0 = towards the ring road, PI = the avenue)
  const panel = (bin, x, v, y, w, h, face = 0, c) => K.put(bin, new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), { x, y, z: -v, ry: PI + face, c });
  const tiled = (bin, x, v, y, w, h, face, c) => { const g = new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w, u.getY(i) * h); K.put(bin, g, { x, y, z: -v, ry: PI + face, c }); };
  const green = (x0, x1, v0, v1, y, c) => { bx('turf', Math.min(x0, x1) + .6, Math.max(x0, x1) - .6, v0 + .6, v1 - .6, y - .3, y + .18, 0x5b8a3c); for (const [a, b, e, f] of [[x0, x1, v0, v0 + .6], [x0, x1, v1 - .6, v1], [Math.min(x0, x1), Math.min(x0, x1) + .6, v0, v1], [Math.max(x0, x1) - .6, Math.max(x0, x1), v0, v1]]) bx(c ? 'stone' : 'white', a, b, e, f, y - .3, y + .45, c ? STONE : WHITE); };
  // n floors of ribbon windows between white bands; the glass lies a little deeper
  const ribbons = (x0, x1, v0, v1, n, y = 0, c = WHITE, bin = 'white', last = 0) => { bx('win', x0 + .35, x1 - .35, v0 + .35, v1 - .35, y, y + n * F - .4); for (let i = 0; i <= n; i++) { const a = i ? y + i * F - 1.05 : y, b = i === n ? y + n * F : y + i * F + (i ? .85 : .7); bx(bin, x0, x1, v0, v1, a + (i === n ? last : 0), b, c); } };

  // --- the six office blocks: two bars each, joined in the middle; stone ends with a strip of lattice, planted roofs
  const H = 25.4;
  for (const [s, m] of BLOCKS) {
    const X = (a, b) => s > 0 ? [a, b] : [-b, -a];
    for (const [v0, v1, south] of [[m + 8.5, m + 26, 0], [m - 26, m - 8.5, 1]]) {
      ribbons(...X(50, 98), v0 + .3, v1 - .3, 6, .3); for (const [a, b] of [[46, 51], [97, 102]]) bx('stone', ...X(a, b), v0, v1, 0, H, STONE);
      bx('stone', ...X(46, 102), v0, v1, 24.1, H, STONE); green(...X(46, 102), v0, v1, H, 1);
      for (const [x, f] of [[s * 45.96, s * -PI / 2], [s * 102.04, s * PI / 2]]) tiled('lattice', x, (v0 + v1) / 2, .6, 1.9, H - .9, -f);
      if (south) { const a = s > 0 ? 57 : -86; bx('white', a - 1, a + 30, v0 - .5, v0 + .4, 4.6, 20.4, WHITE); tiled('lattice', a + 14.5, v0 - .56, 5.6, 29, 13.8, PI); }
    }
    ribbons(...X(64, 90), m - 8.6, m + 8.6, 6, 0, WHITE); green(...X(64, 90), m - 8.5, m + 8.5, 24.3);
    // white canopies with cut-out roofs at the two courts
    for (const [a, b, y] of [[89.5, 99, 20.6], [58, 65, 20.6]]) { bx('white', ...X(a, b), m - 8.5, m + 8.5, y, y + .9, WHITE); flat('lattice', ...X(a + .8, b - .8), m - 7.5, m + 7.5, y + .93); }
    for (const v of [m - 7.6, m + 7.6]) bx('white', ...X(97.6, 98.8), v - .6, v + .6, 0, 20.6, WHITE);
  }
  function flat(bin, x0, x1, v0, v1, y, c) { const g = new THREE.PlaneGeometry(x1 - x0, v1 - v0).rotateX(-PI / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * (x1 - x0), u.getY(i) * (v1 - v0)); K.put(bin, g, { x: (x0 + x1) / 2, y, z: -(v0 + v1) / 2, c }); }

  // --- the building at the end of the parade ground
  ribbons(-20, 20, -240.8, -199.2, 4, .8); for (const s of [-1, 1]) bx('stone', s * 19.5, s * 23, -241, -199, 0, 17.8, STONE); bx('stone', -23, 23, -241, -199, 16.9, 17.8, STONE); green(-23, 23, -241, -199, 17.9, 1);
  for (const [v, d, f] of [[-199, 1, 0], [-241, -1, PI]]) { for (const s of [-1, 1]) bx('dark', s * 7.2, s * 9, v - d, v + d * 1.6, 0, 15, DARK); bx('dark', -9, 9, v - d, v + d * 1.6, 13.4, 15, DARK); tiled('curtain', 0, v + d * .3, .6, 14.4, 12.8, f); bx('dark', -3, 3, v, v + d * 1.5, 0, 5, 0x2b313c); tiled('win', 0, v + d * 1.56, .6, 5, 3.8, f); }

  // --- main building. Two wings reach forward; five floors of glass between them, four set back above
  const wing = (s, front) => {
    const X = (a, b) => s > 0 ? [a, b] : [-b, -a]; ribbons(...X(28.5, 47.5), 51, front - 6, 5, .6); bx('stone', ...X(28.5, 47.5), front - 7, front, 0, 21, STONE);
    bx('white', ...X(26.6, 49.4), 50, front + 2.4, 20.9, 22.6, WHITE); bx('win', ...X(29.4, 46.6), 52, front - 6, 22.6, 25, 0xffffff); bx('stone', ...X(28.5, 47.5), front - 7, front, 22.6, 27.2, STONE); bx('stone', ...X(28.5, 47.5), 78, front, 24.9, 27.2, STONE); bx('roof', ...X(29.1, 46.9), 78.5, front - .6, 27.2, 27.24, 0xd8d0c0);
    bx('white', ...X(47.6, 48.3), 58, front - 17, 5, 20.9, WHITE); tiled('lattice', s * 48.36, (front + 41) / 2, 5.5, front - 76, 15, s * -PI / 2);
  };
  wing(1, 121); wing(-1, 104);
  bx('stone', -47.5, 47.5, 50, 56, 0, .5, STONE);
  tiled('curtain', 0, 85.8, .8, 57, 18.6, 0); bx('white', -28.5, 28.5, 50.5, 85.6, 0, .8, WHITE); ribbons(-28.5, 28.5, 50.6, 84, 5, .6); bx('white', -28.5, 28.5, 80, 87.4, 19.3, 21, WHITE); for (const s of [-1, 1]) bx('dark', s * 26.4, s * 28.5, 84, 86.6, 0, 19.4, DARK);
  // upper floors: glass ribbons between grey bands, then the roof with its wide eaves
  bx('win', -42.6, 42.6, 51.4, 78, 21, 33); for (const [y0, y1, o] of [[22.9, 24.5, .5], [25.6, 28.2, .9], [30.4, 32.9, .9]]) bx('grey', -43 - o * .2, 43 + o * .2, 51 - o * .5, 78 + o, y0, y1, GREY);
  for (const s of [-1, 1]) { bx('white', s * 26, s * 43.6, 50.4, 80.4, 32.7, 34.2, WHITE); bx('white', s * 43, s * 43.5, 51, 73, 22.6, 33, WHITE); panel('emblem', s * 43.62, 63, 24.4, 5.2, 7.8, s * -PI / 2); bx('turf', s * 28, s * 42, 53, 79, 34.2, 34.4, 0x5b8a3c); }
  bx('win', -27, 27, 53.4, 73.6, 33, 36.9); for (const s of [-1, 1]) bx('grey', s * 27, s * 29.5, 54, 73, 34, 36.9, GREY); bx('roof', -34.5, 34.5, 49, 80, 36.9, 38.6, 0xf1efea); flat('roof', -33.8, 33.8, 49.7, 79.3, 38.63, 0xd9d5cb);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * (22.4 + i * 3) - 1.2; flat('lattice', x, x + 2.4, 75, 78.8, 38.68); K.put('under', new THREE.PlaneGeometry(2.4, 3.8).rotateX(PI / 2), { x: x + 1.2, y: 36.86, z: -76.9 }); }
  bx('roof', -15, 15, 77, 77.2, 39.5, 39.8, WHITE); bx('roof', -15, 15, 72, 72.2, 39.5, 39.8, WHITE); for (let i = 0; i <= 15; i++) { bx('roof', i * 2 - 15.1, i * 2 - 14.9, 72, 77.2, 39.5, 39.75, WHITE); if (i % 5 === 0) for (const v of [72.1, 77.1]) bx('roof', i * 2 - 15.1, i * 2 - 14.9, v - .1, v + .1, 38.6, 39.6, WHITE); } for (const s of [-1, 1]) bx('grey', s * 17, s * 24, 56, 68, 38.6, 40.2, 0x8d9094);
  // the gate: a black frame round red glass with the star
  for (const s of [-1, 1]) bx('dark', s * 8, s * 10.25, 84, 89.6, 0, 21.9, DARK); bx('dark', -10.25, 10.25, 84, 89.6, 19.6, 21.9, DARK); panel('flag', 0, 87.6, .9, 16, 18.7); for (const s of [-1, 1]) bx('dark', s * 3.1, s * 3.9, 87, 90.6, .9, 8.2, 0x2c323d); bx('dark', -3.9, 3.9, 87, 90.6, 7.4, 8.2, 0x2c323d); tiled('win', 0, 88.1, .9, 6.2, 6.5, 0);
  for (let i = 0; i < 6; i++) bx('pave', -10 - (i < 1 ? 0 : 0), 10, 87, 95.5 - i * .9, i * .15, i * .15 + .15, 0xd6ccba);
  // what is written on the stone of the two wings
  panel('motto', 38, 121.06, 2.6, 17, 17.6); panel('emblem', 38, 121.12, 2.2, 3.4, 5.1); bx('dark', 34.8, 41.2, 121, 121.12, 7.8, 17.2, 0x23262c); panel('zellige', 38, 121.16, 8.1, 5.8, 8.8); panel('name', -38, 104.06, 4.4, 17, 15.6);
  // plants along the terraces
  const bush = []; for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) bush.push([s * (41.8 - (i % 2) * .6), 35.9, 56 + i * 4, .9]); for (let i = 0; i < 4; i++) bush.push([s * (30 + i * 3.2), 35.6, 78.6, .8]); } for (let i = 0; i < 26; i++) bush.push([-27 + i * 2.16, 21.3, 80.6 + hash(i) * 2, .4 + hash(i, 2) * .25]);

  // --- conference hall with its sheet of water, and the round building opposite
  bx('white', 71.5, 95, 120, 141, 0, 12, WHITE); green(71.5, 95, 120, 141, 12.1); bx('white', 72, 96, 106, 120, 0, 9.5, WHITE); bx('stone', 69.5, 96.5, 58, 106, 0, 13.6, STONE); green(69.5, 96.5, 58, 106, 13.7); bx('white', 71, 96, 45, 58, 0, 11, WHITE);
  for (const s of [0, 1]) for (let i = 0; i < 7; i++) bx('brick', s ? 96.5 : 68.3, s ? 97.7 : 69.5, 60 + i * 6.6, 64.4 + i * 6.6, 0, 14.4, 0x9a4a30); panel('hall', 81.5, 141.05, 2, 18, 9); tiled('lattice', 93.3, 141.06, .6, 2.2, 10.8, 0); for (const s of [0, 1]) tiled('lattice', s ? 95.06 : 71.44, 131, 1, 14, 9, s ? -PI / 2 : PI / 2);
  { const P = [[-98, 42], [-69, 42], [-69, 58], ...range(9, i => { const a = i / 8 * PI / 2; return [-98 + 29 * Math.cos(a), 58 + 28 * Math.sin(a)]; }).slice(1)], g = new THREE.ExtrudeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(...p))), { depth: 6.6, bevelEnabled: false }).rotateX(-PI / 2); K.put('white', g, { c: WHITE }); K.put('turf', new THREE.ShapeGeometry(new THREE.Shape(P.map(([x, v]) => new THREE.Vector2(-83 + (x + 83) * .95, 62 + (v - 62) * .95)))).rotateX(-PI / 2), { y: 6.65, c: 0x5b8a3c }); for (let i = 0; i < 9; i++) tiled('win', -95 + i * 2.9, 41.9, 1, 2.1, 3.6, PI); }

  // --- garden: covered walks with planted roofs, pavilions with cut-out roofs, water, fountain, the three black panels
  const post = []; for (const s of [-1, 1]) {
    for (const [v0, v1] of [[5, 33], [-70, -5], [-144.5, -79.5], [-218, -153.5], [-255, -227]]) { bx('white', s * 34.9, s * 40.1, v0, v1, 4.2, 5, WHITE); bx('turf', s * 35.5, s * 39.5, v0 + .5, v1 - .5, 5, 5.12, 0x5b8a3c); const n = Math.round((v1 - v0) / 6.3); for (let i = 0; i <= n; i++) for (const x of [35.4, 39.6]) post.push([s * x, 0, -(v0 + .6 + (v1 - v0 - 1.2) * i / n), 1, 1]); }
    for (const v of [0, -75, -149, -222.5]) { bx('white', s * 33.1, s * 41.9, v - 4.4, v + 4.4, 6, 6.95, WHITE); flat('lattice', s * 37.5 - 3.8, s * 37.5 + 3.8, v - 3.8, v + 3.8, 6.98); for (const a of [33.7, 41.3]) for (const b of [-3.8, 3.8]) bx('white', s * a - .6, s * a + .6, v + b - .6, v + b + .6, 0, 6, WHITE); }
    bx('white', s * 29, s * 33, -97, -80, 0, 5.2, WHITE); bx('turf', s * 29.5, s * 32.5, -96, -81, 5.2, 5.3, 0x5b8a3c); panel('emblem', s * 31, -79.94, .9, 2.5, 3.75);
  }
  S.many(K.box(.62, 4.2, 1.1), S.mat({ vertexColors: false, color: WHITE }, GLOW.soft), 'posts', post, 1);
  bx('blue', -5.4, 5.4, -4.6, 9, 0, .25, 0xe9e2d2); bx('blue', -4.8, 4.8, -4, 8.4, .25, .32, 0x2b57b0); bx('blue', -3.3, 3.3, -3, 3.6, .3, .8, 0xf0ece2); bx('blue', -2.7, 2.7, -2.4, 3, .8, .9, 0x2b57b0); bx('blue', -.8, .8, -.5, 1.1, .8, 1.9, 0x20407f); for (const s of [-1, 1]) bx('blue', s * 3.6, s * 5, 9, 37, .03, .12, 0x2b57b0);
  for (const [x, w, h, k] of [[0, 13, 13.7, 'zellige'], [-10.1, 7, 7.2, 'flagcloth'], [10.1, 7, 7.2, 'board']]) { bx('dark', x - w / 2, x + w / 2, -36.5, -34, .2, h, 0x14161b); panel(k, x, -33.94, 1.2, w - 2, h - 2.2); } panel('emblem', 10.1, -33.88, 1.9, 2.9, 4.35); bx('pave', -16, 16, -42, -29, .04, .2, 0xe6d9c2);
  for (const s of [-1, 1]) bx('pave', s * 27, s * 28, -171, -47, .03, .3, 0xf3ecdf); K.put('pole', K.lathe([[0, 0], [.2, 0], [.09, 24], [0, 24]], 8), { z: 110 }); K.put('pave', K.lathe([[0, 0], [2.4, 0], [2.4, .4], [0, .4]], 20), { z: 110, c: 0xf3ecdf });
  const cloth = (x, v, y, w, h) => SH(range(4, j => range(9, i => [x - w * i / 8, y - h * j / 3 - i * .05, -v + Math.sin(i * .9) * .16 * i / 8 * w / 2, i / 8, 1 - j / 3]))); K.put('flagcloth', cloth(0, -110, 23.6, 5.4, 3.6)); K.put('flagcloth', cloth(0, 84, 27, 3, 2)); K.put('pole', K.lathe([[0, 0], [.09, 0], [.06, 6], [0, 6]], 6), { y: 21.6, z: -84 });
  // two rows of flags in front of the gate
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const x = s * 12.5, v = 98 + i * 4.2; K.put('pole', K.lathe([[0, 0], [.1, 0], [.06, 8], [0, 8]], 6), { x, z: -v }); K.put('flagcloth', cloth(x, v, 7.8, 2, 1.7)); }

  // --- turning circle with two basins, and the emblem fountain by the avenue
  const jets = []; for (const s of [-1, 1]) { const P = [...range(13, i => { const a = PI * i / 12; return [Math.cos(a) * 13.5, 2.4 + Math.sin(a) * 9]; })].map(([x, v]) => [-5 + x, v * s]), g = (k, d) => new THREE.ExtrudeGeometry(new THREE.Shape(P.map(([x, v]) => new THREE.Vector2(-5 + (x + 5) * k, s * 6 + (v - s * 6) * k))), { depth: d, bevelEnabled: false }).rotateX(-PI / 2); K.put('basin', g(1, .8), { z: -164, c: 0x2c2f38 }); K.put('blue', g(.93, .84), { z: -164, c: 0x3d5b7c }); for (let i = 0; i < 4; i++) jets.push([-14 + i * 6, .8, -164 - s * 5.6, 1, .9 + hash(i, s) * .3]); }
  const Q = [116, -281]; bx('basin', Q[0] - 8, Q[0] + 8, Q[1] - 8, Q[1] + 8, 0, 1.3, 0x2c2f38); bx('blue', Q[0] - 7.4, Q[0] + 7.4, Q[1] - 7.4, Q[1] + 7.4, 1.3, 1.34, 0x3d6690); bx('basin', Q[0] - 2.4, Q[0] + 2.4, Q[1] - 2.4, Q[1] + 2.4, 1.2, 2.4, 0x22252d); bx('basin', Q[0] - .9, Q[0] + .9, Q[1] - .9, Q[1] + .9, 2.4, 4.6, 0x22252d);
  for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2; jets.push([Q[0] + Math.cos(a) * 5.4, 1.3, -Q[1] + Math.sin(a) * 5.4, 1, .55]); }
  { const u = 3.1, turn = .62, y = 8, body = new THREE.ExtrudeGeometry(new THREE.Shape(SHIELD.map(([x, v]) => new THREE.Vector2(x * u, v * u))), { depth: .9, bevelEnabled: true, bevelThickness: .25, bevelSize: .18, bevelSegments: 1 }).translate(0, 0, -.45), at = { x: Q[0], y, z: -Q[1], ry: turn }; K.put('gold', body, { ...at, c: 0xcdb488 });
    for (const back of [0, PI]) { const g = new THREE.PlaneGeometry(2 * u / .94, 3 * u / .94).translate(0, .3 * u / .94, .73); K.put('shield', g, { ...at, ry: turn + back }); }
    K.put('gold', K.lathe([[0, 0], [1.15, 0], [1.3, .7], [1.1, .75], [0, .75]], 16), { ...at, y: y + 2.7, c: 0xcdb488 }); for (const [x, z] of [[0, 0], [.55, .4], [-.55, .4], [.55, -.4], [-.55, -.4]]) K.put('gold', new THREE.SphereGeometry(.62, 10, 7), { x: at.x + x * Math.cos(turn) + z * Math.sin(turn), y: y + 3.9, z: at.z - x * Math.sin(turn) + z * Math.cos(turn), c: 0xa81c26 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; for (let j = 0; j < 5; j++) { const t = j / 5 * 1.45; K.put('gold', new THREE.IcosahedronGeometry(.2, 1), { x: at.x + Math.cos(a) * 1.28 * Math.cos(t), y: y + 3.6 + Math.sin(t) * 1.15, z: at.z + Math.sin(a) * 1.28 * Math.cos(t), c: 0xdcc493 }); } }
    const star = new THREE.Shape(range(10, i => { const a = PI / 2 + i * PI / 5, r = i % 2 ? .28 : .72; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); })); K.put('gold', new THREE.ExtrudeGeometry(star, { depth: .3, bevelEnabled: false }).translate(0, 0, -.15), { ...at, y: y + 5.2, c: 0xdcc493 }); }
  const E = edge(THREE, K, S, { up, panel, tiled, bx, lite }); jets.push(...E.jets); { const g = cloth(0, 0, 0, 4.2, 2.8); K.put('flagcloth', g, { x: E.flag[0], y: E.flag[2], z: -E.flag[1], ry: -PI / 2 }); }
  for (const [a, b] of [[88.2, 145.6]]) flat('bands', -26.6, 26.6, a, b, .06);

  // --- south of the avenue: plain volumes, and the minaret that shows above them in the photographs
  LOW.forEach(([x0, x1, v0, v1, h], i) => { bx('white', x0, x1, v0, v1, 0, h, WHITE); green(x0, x1, v0, v1, h + .1); if (h > 7) tiled('lattice', (x0 + x1) / 2, v1 + .05, 2.4, (x1 - x0) * .7, h - 4, 0); });
  bx('white', -111, -107, -368, -364, 0, 18.5, WHITE); for (const f of range(4, i => i)) { const a = f * PI / 2; K.put('win', new THREE.PlaneGeometry(.9, 15).translate(0, 9, 2.04), { x: -109, z: 366, ry: a, c: 0x6fae8c }); } bx('white', -110.1, -107.9, -367.1, -364.9, 18.5, 21, WHITE); K.put('white', new THREE.SphereGeometry(1, 10, 6), { x: -109, y: 21, z: 366, c: WHITE }); K.put('gold', K.lathe([[0, 0], [.1, 0], [.05, 1.6], [0, 1.6]], 5), { x: -109, y: 21.9, z: 366, c: 0xcdb488 });

  // --- plants and lamps
  // shrubs on the terraces: a small dark heart with sprays of leaves round it (the trees in the garden are in trees.js)
  const spray = canvas(THREE, 128, 128, (g, w) => { g.clearRect(0, 0, w, w); for (let i = 0; i < 90; i++) { const a = hash(i) * 7, d = Math.sqrt(hash(i, 5)) * 50, k = 150 + hash(i, 9) * 105 | 0; g.save(); g.translate(64 + Math.cos(a) * d, 64 + Math.sin(a) * d); g.rotate(a + hash(i, 3) * 2); g.fillStyle = `rgb(${k},${k},${k})`; g.beginPath(); g.ellipse(0, 0, 9, 3.8, 0, 0, 7); g.fill(); g.restore(); } });
  K.put('bush', new THREE.IcosahedronGeometry(.62, 0), { c: 0x27401c }); for (let i = 0; i < 22; i++) { const q = 1 - 2 * (i + .5) / 22, a = i * 2.399, e = Math.sqrt(1 - q * q), d = new THREE.Vector3(Math.cos(a) * e, q, Math.sin(a) * e); K.put('tuft', new THREE.PlaneGeometry(1, 1).rotateZ(i).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d)).translate(d.x * .68, d.y * .68, d.z * .68), { c: i % 3 ? 0x5a7a3c : 0x486a30 }); }
  { const at = bush.map(([x, y, v, k], i) => [x, y, -v, k, k, i]); S.many(K.done('bush'), S.mat({}, 'vec3(1.,.8,.5)*.1'), 'shrubs', at, 1); S.many(K.done('tuft'), S.mat({ map: spray, alphaTest: .4, side: two }, 'vec3(1.,.8,.5)*.25'), 'shrub-leaves', at); }
  for (const [x, v] of LAMPS) { K.put('pole', K.lathe([[0, 0], [.09, 0], [.06, 5], [0, 5]], 5), { x, z: -v, c: 0x555a5e }); K.put('bulb', K.box(.5, .16, .5), { x, y: 5, z: -v }); } S.lamp(K.done('bulb'), 0xffe3b4, 1.6);
  for (const s of [-1, 1]) for (const [v0, v1] of [[5, 33], [-70, -5], [-144.5, -79.5], [-218, -153.5]]) K.put('strip', K.box(.14, .05, v1 - v0 - 1), { x: s * 37.5, y: 4.12, z: -(v0 + v1) / 2 }); for (const s of [-1, 1]) { const f = s > 0 ? 121 : 104; K.put('strip', K.box(17, .08, .1), { x: s * 38, y: 22.68, z: -f - .25 }); } K.put('strip', K.box(16, .08, .1), { y: 19.5, z: -89.7 }); S.lamp(K.done('strip'), 0xffd9a0, 1.1);
  S.many(K.lathe([[0, 0], [.05, 0], [.1, 1.5], [.3, 2.5], [.16, 2.9], [0, 3]], 7), S.mat({ vertexColors: false, color: 0xf4f8fa, transparent: true, opacity: .5 }, 'vec3(.9,.95,1.)*.8'), 'jets', jets);

  // --- surfaces
  const ashlar = canvas(THREE, 512, 512, (g, w, h) => { const R = 12; for (let j = 0; j < R; j++) for (let i = 0; i < 6; i++) { const o = hash(j, 4) * w / 5, k = .93 + hash(i, j) * .13, t = hash(j, i + 9) * 8; g.fillStyle = `rgb(${218 * k | 0},${199 * k | 0},${(167 - t) * k | 0})`; for (const q of [0, -w]) g.fillRect((i * w / 5 + o) % w + q, j * h / R, w / 5 - 1, h / R - 1); } g.fillStyle = 'rgba(120,98,66,.35)'; for (let j = 0; j < R; j++) g.fillRect(0, j * h / R, w, 1.5); }, [7, 6]);
  const panels = canvas(THREE, 128, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(90,95,104,.3)'; g.fillRect(0, 0, 2, h); }, [1.5, 4]);
  // white lattice: eight-pointed stars, one every 2.2 m
  const lattice = canvas(THREE, 256, 256, (g, w) => { g.fillStyle = '#f6f4ef'; g.fillRect(0, 0, w, w); g.fillStyle = '#77808a'; const c = w / 2; for (const [x, y, r] of [[c, c, 50], [0, 0, 50], [w, 0, 50], [0, w, 50], [w, w, 50]]) { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * PI / 8, k = i % 2 ? r * .66 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k); } g.fill(); } for (const [x, y] of [[c, 0], [c, w], [0, c], [w, c]]) for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; g.save(); g.translate(x + Math.cos(a) * 27, y + Math.sin(a) * 27); g.rotate(a); g.fillRect(-15, -9, 30, 18); g.restore(); } g.fillStyle = '#f6f4ef'; for (const [x, y] of [[c, c], [0, 0], [w, 0], [0, w], [w, w]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } }, [3.4, 3.4]);
  const win = canvas(THREE, 256, 128, (g, w, h) => { for (let i = 0; i < 4; i++) { const q = g.createLinearGradient(0, 0, 0, h), k = hash(i, 6) * 14; q.addColorStop(0, `rgb(${88 + k},${118 + k},${146 + k})`); q.addColorStop(1, `rgb(${40 + k},${62 + k},${88 + k})`); g.fillStyle = q; g.fillRect(i * w / 4, 0, w / 4, h); g.fillStyle = '#232c36'; g.fillRect(i * w / 4, 0, 5, h); } }, [6.2, 4.05]);
  const curtain = canvas(THREE, 512, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#4d83b8'); q.addColorStop(.5, '#3c72a9'); q.addColorStop(1, '#4a80b5'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(20,45,80,.3)'; g.lineWidth = 2; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const x = (i + .5) * 64, y = (j + .5) * 64; for (const a of [0, PI / 4]) { g.save(); g.translate(x, y); g.rotate(a); g.strokeRect(-19, -19, 38, 38); g.restore(); } } g.fillStyle = 'rgba(18,38,66,.8)'; for (let i = 0; i < 8; i++) { g.fillRect(i * 64, 0, 3, h); g.fillRect(0, i * 64, w, 3); } }, [10.8, 10.8]);
  const gate = canvas(THREE, 512, 600, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#c9606a'); q.addColorStop(1, '#a8303a'); g.fillStyle = q; g.fillRect(0, 0, w, h); pentagram(g, w / 2, h * .36, 88, 17, '#2f7d4c'); g.fillStyle = 'rgba(40,16,22,.85)'; for (let i = 0; i <= 6; i++) g.fillRect(i * w / 6 - 2, 0, 4, h); for (let j = 0; j <= 9; j++) g.fillRect(0, j * h / 9 - 2, w, 4); });
  const flagcloth = canvas(THREE, 192, 128, (g, w, h) => { g.fillStyle = '#c1272d'; g.fillRect(0, 0, w, h); pentagram(g, w / 2, h / 2 + 3, 31, 6, '#006233'); });
  const zellige = (size, tall = 1) => canvas(THREE, 384, 384 * tall, (g, w, h) => { g.fillStyle = '#f1ece0'; g.fillRect(0, 0, w, h); const n = 6, s = w / n; for (let j = 0; j * s < h; j++) for (let i = 0; i < n; i++) { const x = (i + .5) * s, y = (j + .5) * s; g.fillStyle = ['#1f3f78', '#2c6a55', '#1f3f78', '#9a6a2c'][(i + j) % 4]; for (const a of [0, PI / 4]) { g.save(); g.translate(x, y); g.rotate(a); g.fillRect(-s * .27, -s * .27, s * .54, s * .54); g.restore(); } g.fillStyle = '#f1ece0'; g.beginPath(); g.arc(x, y, s * .13, 0, 7); g.fill(); g.strokeStyle = '#1f3f78'; g.lineWidth = 3; g.strokeRect(i * s, j * s, s, s); } }, size);
  const shield = crown => canvas(THREE, 256, 384, (g, w, h) => { g.clearRect(0, 0, w, h); emblem(g, w, h, crown); });
  const AR = '"Geeza Pro","Noto Naskh Arabic","Noto Sans Arabic",Tahoma,Arial,sans-serif', LAT = 'Arial,"Liberation Sans",sans-serif', TIF = '"Noto Sans Tifinagh",Ebrima,sans-serif';
  // a device without Tifinagh letters draws the same box for each: leave those lines out there
  const knows = (() => { const c = document.createElement('canvas'); c.width = 60; c.height = 30; const g = c.getContext('2d', { willReadFrequently: true }), draw = t => { g.clearRect(0, 0, 60, 30); g.font = `20px ${TIF}`; g.fillText(t, 5, 22); return g.getImageData(0, 0, 60, 30).data.join(); }; return draw('ⵜ') !== draw('ⵔ'); })();
  const letters = (w, h, rows, c = '#fbfaf6') => canvas(THREE, w, h, g => { g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; for (const [t, x, y, size, font, rtl] of rows) { if (font === TIF && !knows) continue; g.direction = rtl ? 'rtl' : 'ltr'; g.font = `${font === LAT ? 600 : 700} ${size}px ${font}`; g.fillStyle = 'rgba(70,52,30,.4)'; g.fillText(t, x + 2, y + 3, w * .97); g.fillStyle = c; g.fillText(t, x, y, w * .97); } });
  const motto = letters(512, 530, [['الله', 256, 46, 50, AR, 1], ['الملك', 68, 118, 42, AR, 1], ['الوطن', 444, 118, 42, AR, 1]]);
  const name = letters(1024, 940, [['المملكة المغربية', 512, 70, 92, AR, 1], ['وزارة الداخلية', 512, 190, 92, AR, 1], ['المديرية العامة للأمن الوطني', 512, 310, 92, AR, 1], ['ⵜⴰⴳⵍⴷⵉⵜ ⵏ ⵍⵎⵖⵔⵉⴱ', 512, 440, 66, TIF], ['ⵜⴰⵎⴰⵡⴰⵙⵜ ⵏ ⵓⴳⵯⵏⵙ', 512, 530, 66, TIF], ['ⵜⴰⵎⵀⵍⴰ ⵜⴰⵎⴰⵜⴰⵢⵜ ⵏ ⵜⵏⴼⵔⵓⵜ ⵜⴰⵏⴰⵎⵓⵔⵜ', 512, 620, 66, TIF], ['ROYAUME DU MAROC', 512, 730, 60, LAT], ["MINISTERE DE L'INTERIEUR", 512, 810, 60, LAT], ['DIRECTION GENERALE DE LA SURETE NATIONALE', 512, 890, 60, LAT]]);
  const street = letters(768, 680, [['المديرية العامة', 384, 300, 56, AR, 1], ['للأمن الوطني', 384, 366, 56, AR, 1], ['ⵜⴰⵎⵀⵍⴰ ⵜⴰⵎⴰⵜⴰⵢⵜ ⵏ', 384, 432, 44, TIF], ['ⵜⵏⴼⵔⵓⵜ ⵜⴰⵏⴰⵎⵓⵔⵜ', 384, 486, 44, TIF], ['DIRECTION GENERALE', 384, 548, 44, LAT], ['DE LA SURETE NATIONALE', 384, 602, 44, LAT]]); { const g = street.image.getContext('2d'); g.save(); g.translate(300, 0); emblem(g, 168, 252); g.restore(); }
  const hall = letters(768, 384, [['SALLE DE CONFERENCES', 384, 110, 56, LAT]], '#6b6252'); { const g = hall.image.getContext('2d'); g.save(); g.translate(324, 160); emblem(g, 120, 180); g.restore(); }
  const turf = canvas(THREE, 256, 256, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? 'rgba(40,62,20,.16)' : 'rgba(255,255,190,.2)'; g.fillRect(hash(i, 1) * w, hash(i, 2) * w, 2 + hash(i, 3) * 5, 2 + hash(i, 4) * 5); } }, [12, 12]);
  const slabs = canvas(THREE, 256, 256, (g, w) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const k = 236 + hash(i, j) * 19 | 0; g.fillStyle = `rgb(${k},${k},${k})`; g.fillRect(i * 32, j * 32, 32, 32); } g.fillStyle = 'rgba(90,76,56,.25)'; for (let i = 0; i < 8; i++) { g.fillRect(i * 32, 0, 1.5, w); g.fillRect(0, i * 32, w, 1.5); } }, [8, 8]);
  const ripples = canvas(THREE, 256, 256, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? 'rgba(10,30,70,.2)' : 'rgba(190,225,255,.35)'; g.fillRect(hash(i, 1) * w, hash(i, 2) * w, 8 + hash(i, 3) * 26, 2); } }, [6, 6]);

  const bright = k => new THREE.Color(k, k, k);   // the front faces north and lies in shade most of the day
  const pic = (map, glow, o = {}) => S.mat({ vertexColors: false, map, side: two, roughness: .6, ...o }, glow), cut = { alphaTest: .35, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 };
  const A = around(THREE, emblem), lay = (map, order, glow) => S.mat({ map, polygonOffset: true, polygonOffsetFactor: -order, polygonOffsetUnits: -order * 4 }, glow), POOL = '+pools(vLoc+vec3(0.,0.,70.))';
  const skins = {
    oLawn: [lit(lay(turf, 1, 'vec3(1.,.9,.7)*.04' + POOL + '*.45'))], oPave: [lit(lay(A.flags, 2, 'vec3(1.,.9,.7)*.08' + POOL))], oRoad: [lit(lay(A.asphalt, 3, 'vec3(1.,.88,.7)*.06' + POOL))], oGreen: [lit(lay(turf, 4, 'vec3(1.,.9,.7)*.05' + POOL + '*.45'))], mark: [lit(S.mat({ vertexColors: false, color: 0xe9e7e0, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -24 }, 'vec3(.1)' + POOL))], bands: [lit(lay(A.bands, 4, 'vec3(1.,.85,.62)*.1' + POOL + '*.6'))],
    kerb: [lit(lay(A.kerb, 7, 'vec3(.1)' + POOL))], rail: [S.mat({ vertexColors: false, color: 0x1d2126, roughness: .5 }, 'vec3(.3)'), 1], pickets: [S.mat({ map: A.bars, alphaTest: .5, side: two }, 'vec3(1.,.8,.5)*.3')], palings: [S.mat({ map: A.bars, alphaTest: .5, side: two }, 'vec3(1.,.8,.5)*.25')], hedge: [S.mat({ map: A.leaves }, 'vec3(1.,.85,.5)*.12'), 1], spray: [S.mat({ map: spray, alphaTest: .4, side: two }, 'vec3(1.,.8,.5)*.15')],
    carbody: [S.mat({ color: 0xf4f5f4, roughness: .28, metalness: .1, side: two }, 'vec3(.16)'), 1], carglass: [S.mat({ color: 0x1a2027, roughness: .1, metalness: .3, side: two }, 'vec3(.2)')], cartrim: [S.mat({ roughness: .5, side: two }, 'vec3(.2)')], livery: [pic(A.livery, 'vec3(.3)', cut)], hood: [pic(A.hood, 'vec3(.3)', cut)], figure: [S.mat({ roughness: .8 }, 'vec3(1.,.85,.6)*.35'), 1],
    stone: [S.mat({ map: ashlar }, GLOW.stone), 1], white: [S.mat({ map: panels, roughness: .6 }, GLOW.white), 1], grey: [S.mat({ roughness: .5, metalness: .2 }, GLOW.grey), 1], dark: [S.mat({ roughness: .35, metalness: .2 }, 'vec3(1.,.8,.6)*.2'), 1], roof: [S.mat({ side: two }, GLOW.grey), 1], brick: [S.mat({}, GLOW.stone), 1], turf: [S.mat({ map: turf }, 'vec3(1.,.9,.6)*.08')],
    win: [S.mat({ map: win, roughness: .18, metalness: .25, side: two }, GLOW.win)], curtain: [S.mat({ map: curtain, color: bright(1.5), roughness: .12, metalness: .3, side: two }, GLOW.curtain)], flag: [pic(gate, 'vec3(1.5)', { roughness: .2, color: bright(1.7) })], lattice: [S.mat({ map: lattice, side: two, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }, GLOW.lattice)], under: [pic(lattice, GLOW.soft)], pave: [S.mat({ map: slabs }, GLOW.soft)],
    emblem: [pic(shield(true), 'vec3(.8)', { ...cut, color: bright(1.4) })], shield: [pic(shield(false), GLOW.sign, cut)], motto: [pic(motto, 'vec3(.5)', { ...cut, color: bright(2.4) })], name: [pic(name, 'vec3(.5)', { ...cut, color: bright(2.4) })], street: [pic(street, GLOW.sign, cut)], hall: [pic(hall, 'vec3(.5)', { ...cut, color: bright(1.2) })], zellige: [pic(zellige(null, 1.25), 'vec3(.9)')], zel: [pic(zellige([2.4, 2.4]), 'vec3(.9)')], board: [S.mat({ color: 0xf3f2ee }, 'vec3(.9)')], flagcloth: [pic(flagcloth, 'vec3(1.,.85,.7)*.6', { color: bright(1.35) })],
    blue: [S.mat({ map: ripples, roughness: .15 }, 'vec3(.6,.8,1.)*.4')], basin: [S.mat({ roughness: .4 }, GLOW.soft), 1], gold: [S.mat({ roughness: .45, metalness: .3, side: two }, GLOW.sign), 1], pole: [S.mat({ vertexColors: false, color: 0xd6d8d8, roughness: .4 }, GLOW.soft)],
  };
  for (const k of Object.keys(K.bins)) if (skins[k] && K.bins[k].p.length) { S.add(K.done(k), skins[k][0], k, skins[k][1]); delete K.bins[k]; }
  for (const [k, c] of [['beaconG', 0x2fe07a], ['beaconR', 0xff3b30]]) { S.lamp(K.done(k), c, 2); delete K.bins[k]; }
  ground(THREE, K, S, { up, lawn: turf, grass: turf, pave: slabs, water: ripples }); S.update({}); return { group: S.g, update: S.update };
}
