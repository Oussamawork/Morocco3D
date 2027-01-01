// Kasbah of the Oudayas, the small part that is always loaded: the plain walls seen from far, the houses' true heights, and what the detailed version needs.
// The detailed version, oudayas.js, is fetched only when someone comes near. Metres east and north of the landmark.
import * as THREE from 'three';
import { CityLayer, bake } from './scene.js';
import { City } from './city.js';
import { MONUMENTS, ramparts, minarets } from './monuments.js';
import { toLocal, ground, toLngLat, clamp } from './geo.js';

export const AT = [-6.8362, 34.0316], Z0 = 22, TERRACE = 16.4;
const [CX, CY] = toLocal(...AT);
export const inside = (p, x, y) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
// outline of the kasbah inside its walls, the garden enclosure, and the semaphore terrace
export const TOWN = [[72, 177], [28, 135], [-36, 68], [-89, 2], [-53, -41], [-28, -71], [14, -123], [54, -93], [113, -162], [134, -131], [130, -122], [108, -123], [98, -97], [120, -75], [109, -62], [108, -33], [120, -6], [119, 33], [130, 51], [130, 57], [112, 69], [119, 123]];
export const GARDEN = [[14, -123], [54, -93], [113, -162], [106, -175], [132, -213], [113, -212], [84, -232], [76, -231], [9, -128]];
export const SEMA = [[72.4, 177.6], [26.5, 134.5], [33, 128], [50.5, 139.5], [85, 97], [93, 106], [105, 119], [119.4, 123.2]];
// the dig of Ribat Tachfine beside the gate, and the posts of the lanterns along the ramp and on the square
export const DIG = [[-123, -46], [-104, -28], [-98, -26], [-84, -13], [-78.5, -9], [-54, -42], [-63, -51.5], [-41, -78], [-57, -91], [-64, -97], [-71, -98], [-80, -94.5], [-100, -73], [-118, -58]];
export const POSTS = [[-32.4, -89], [-25.4, -101.3], [-18.3, -113.5], [-11.2, -125.7], [-7.9, -103.5], [5.1, -121.9], [128, -224], [138, -214], [126, -180], [136, -168], [146, -190], [142, -150]];
// grounds the model brings itself: streets.js draws no paving there and night.js puts no street lamps
export const kasbahSites = () => [TOWN, GARDEN, DIG, FORE].map(s => s.map(([x, n]) => [x + CX, n + CY]));
const LAWN = [[-64, -99], [-30, -72], [14, -124], [8, -128], [-4, -152]], world = s => s.map(([x, n]) => [x + CX, n + CY]);
const GLOW = Array.from({ length: 17 * 23 }, (_, i) => [-100 + i % 17 * 15, -170 + (i / 17 | 0) * 15]).filter(p => inside(TOWN, ...p));
export const kasbahLamps = () => [...[TOWN, GARDEN, DIG, FORE, [[82, -233], [106, -238], [136, -216], [118, -196]]].map(s => ({ outline: world(s), rows: [] })), // seen from afar the lanes between the white houses glow: lights without lanterns, kind 5, every 15 m
  { outline: world([[0, 0], [1, 0], [0, 1]]), rows: GLOW.flatMap(([x, n]) => [x + CX, n + CY, floor(x, n) + 7.5, 0, 0, 5, .3]) },
  { outline: world(LAWN), rows: POSTS.flatMap(([x, n]) => [x + CX, n + CY, hill(x, n) + 4.4, 0, 0, 3, 0]) }];
// height of the model's own ground for a visitor on foot; null outside it
export const stand = (x, y) => { const e = x - CX, n = y - CY; if (Math.abs(e) > 150 || Math.abs(n) > 250) return null; if (inside(SEMA, e, n)) return TERRACE; if (inside(TOWN, e, n)) return Math.max(soil(e, n), floor(e, n)) + .5; return inside(GARDEN, e, n) ? soil(e, n) + .42 : inside(DIG, e, n) ? soil(e, n) + .42 : inside(FORE, e, n) ? foot(e, n) : null; };
// The ground the map draws is finer than dem(): up to 3.5 m higher in the west, lower in the east. Steps of 15 cm, 12 = equal, on a grid of 16 m from the south-west corner (-160, -260), rows going north.
const RISE = 'baa998887666677677666baaa98987666667666655baaa99987665566555555caaaa9986654455333444cbaaa9976543233111223dbaaa9976543222000123dbbaa9976553222000023gdcbb9876542000000001hfdcb9876541000000000hfedca987541000000000igfedba98652000000000kihgfdcb9863000000000ljihgedca974110000310mkjihfedb984110000360onmlkihfdba7430000040pponmkkifdc8540000030pqqpomljhfd9541000030prrqpnnligea652000030qstssrrpmkida95000030pssttttromkfba6000030prstuuuspnmhdb7000030prrtuvvusrpkgea000030oqrtuwwwwvupkjf440040oqrsuvwxxwvrnlh660040npqrsuvwwwwsomi870041lnoopssuvvwsqokbb1051jllmnpqstuvsqpmee7571jklmnoprtuusqpnfe8672hijkkmmopqrpoomfe8562fghhiijklmnmllkfc6342';
const rise = (i, j) => (parseInt(RISE[clamp(j, 0, 29) * 21 + clamp(i, 0, 20)], 36) - 12) * .15;
export const hill = (x, n) => { const a = (x + 160) / 16, b = (n + 260) / 16, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j; return dem(x, n) + (rise(i, j) * (1 - u) + rise(i + 1, j) * u) * (1 - v) + (rise(i, j + 1) * (1 - u) + rise(i + 1, j + 1) * u) * v; };
export const soil = (x, n) => Math.max(dem(x, n), hill(x, n));   // the model's floors follow the higher of the two
// the forecourt of the gate with the stepped ramp, from A at the gate down to B
export const FORE = [[-41.5, -78.3], [-28.5, -70.8], [-20, -83], [-10, -93], [13.8, -123.6], [9.1, -127.8], [14, -135.5], [6, -141], [-6, -137], [-22, -107], [-34.5, -86.6], [-39, -89.6], [-45.5, -81.8]];
export const A = [-29, -83.5], B = [1.4, -131], STEPS = 26;
const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]);
export const along = (x, n) => [((x - A[0]) * (B[0] - A[0]) + (n - A[1]) * (B[1] - A[1])) / LEN ** 2, ((x - A[0]) * (A[1] - B[1]) + (n - A[1]) * (B[0] - A[0])) / LEN];   // share of the way down, metres to the left of the middle
let treads;   // height of each step: an even slope, lifted where the ground bulges
export const steps = f => { if (!treads) { treads = Array.from({ length: STEPS }, (_, i) => Math.max(hill(...A) + .45 + (hill(...B) - hill(...A) - .05) * i / (STEPS - 1), ...[-6, 0, 6].flatMap(s => [0, 1].map(e => { const f = (i + e) / STEPS; return hill(A[0] + (B[0] - A[0]) * f - (B[1] - A[1]) / LEN * s, A[1] + (B[1] - A[1]) * f + (B[0] - A[0]) / LEN * s) + .3; })))); for (let i = STEPS - 2; i >= 0; i--) treads[i] = Math.max(treads[i], treads[i + 1]); } return treads[clamp(Math.floor(f * STEPS), 0, STEPS - 1)]; };
export const fore = (x, n) => { const [f, s] = along(x, n), h = Math.max(hill(x, n) + .35, 20.95 - Math.max(0, Math.hypot(x - 11.5, n + 134.5) - 1.5) * .25); return f > 0 && f < 1 && Math.abs(s) < 4.75 + f * 2.5 ? Math.min(h, steps(f) - .12) : h; };
const foot = (x, n) => { const [f, s] = along(x, n); return f > 0 && f < 1 && Math.abs(s) < 4.75 + f * 2.5 ? steps(f) : fore(x, n); };
// too close to a wall or tower to begin a walk there
export const walled = (x, y) => { const e = x - CX, n = y - CY; return [TOWN, GARDEN].some(l => l.some((a, i) => { const b = l[(i + 1) % l.length], u = b[0] - a[0], v = b[1] - a[1], t = clamp(((e - a[0]) * u + (n - a[1]) * v) / (u * u + v * v), 0, 1); return Math.hypot(e - a[0] - u * t, n - a[1] - v * t) < 3.4; })); };
export const dem = (x, n) => ground(...toLngLat(x + CX, n + CY));
// the height data is smoothed at the cliff: the lower town stands on a ledge behind the river walls
export const floor = (x, n) => inside(SEMA, x, n) ? TERRACE : Math.max(dem(x, n), 11.4 - 3 * clamp((-88 - n) / 35, 0, 1) - 3 * clamp((n - 90) / 60, 0, 1));
export const homes = Object.assign([], { rev: 0 });
export const MINARET = [18.6, 70.6, 22.4, 25.4, 4.18, -2.67];

const near = (x, y) => x > CX - 98 && x < CX + 142 && y > CY - 243 && y < CY + 181;
const far = new THREE.Group();
export const farKasbah = () => ({ group: far, update() {} });
for (const m of MONUMENTS) if (m.id === 'baboudaia' || m.id === 'khanzira') m.build = null;

// The mapped wall of Salé runs round the outside of Bab Lakhmiss and would hide its arch: it stops at one side of the gate and goes on at the other.
const [LX, LY] = toLocal(-6.81795, 34.03643), past = l => { const at = p => Math.hypot(p[0] - LX, p[1] - LY) < 15.45; if (!l.some(at)) return [l]; const out = [[]]; for (const p of l) if (!at(p)) out.at(-1).push(p); else if (out.at(-1).length) out.push([]); return out.filter(q => q.length > 1); };

const { heritage } = CityLayer.prototype;
CityLayer.prototype.heritage = function (walls, mins, decks) {
  const mine = l => l.every(p => near(p[0], p[1])), M = p => Math.hypot(p[0] - CX - MINARET[0], p[1] - CY - MINARET[1]) < 12, w = walls.w.filter(mine), t = walls.t.filter(p => near(p[0], p[1]));
  const r = heritage.call(this, { ...walls, w: walls.w.filter(l => !mine(l)).flatMap(past), t: walls.t.filter(p => !near(p[0], p[1])) }, mins.filter(p => !M(p)), decks);
  const q = new THREE.Group(); q.add(ramparts({ w, t: [...t, [CX - 45.6, CY - 60.9, 23.4, 13.9, 39, .676], [CX + 49, CY + 188, 5, 43, 15, .516]] }), minarets(mins.filter(M)));
  const g = bake(q); g.rotation.x = -Math.PI / 2; g.position.set(-CX, -Z0, CY); far.add(g);
  g.traverse(o => { o.frustumCulled = false; o.updateMatrix(); o.matrixAutoUpdate = false; }); far.updateMatrixWorld(true);
  // shadows of the walls, the gate and the minaret
  const E = [], L = [], block = (x, y, z, W, D, a, h) => { const c = Math.cos(a), s = Math.sin(a), P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [CX + x + (i * W * c - j * D * s) / 2, CY + y + (i * W * s + j * D * c) / 2]); P.forEach((p, i) => { E.push(...p, ...P[(i + 1) % 4]); L.push(z, h); }); };
  for (const l of w) for (let i = 0; i + 1 < l.length; i++) { E.push(l[i][0], l[i][1], l[i + 1][0], l[i + 1][1]); L.push(l[i][2], 9); }
  block(-45.6, -60.9, 23.4, 13.9, 39, .676, 11.4); block(MINARET[0], MINARET[1], 22.4, 4.2, 4.2, MINARET[5], 29); block(122.9, -212.3, 7.6, 15.6, 13.2, .644, 14); this.wallShade.add(this.city.panels(E, L));
  return r;
};

// The height data gives the northern houses four floors; photographs show two or three. Their outlines are kept for the detailed version.
const { build } = City.prototype;
City.prototype.build = async function (t, ...a) {
  await build.call(this, t, ...a); const { B, V, Rr, offs } = t.pick, [X, Y] = t.org; if (Math.hypot(X - CX, Y - CY) > 2200) return;
  const li = t.wall.geometry.attributes.lift.array, kind = t.wall.geometry.attributes.info.array, spots = [t.roof, t.sr].map(m => m.geometry.attributes.spot.array), low = t.sr.geometry.attributes.low.array; let q = 0, hits = 0;
  for (let b = 0; b < t.n; b++) {
    const n = B[b * 5], q0 = q; q += n; const o = offs[b], x0 = V[o * 2] / 10 + X - CX, y0 = V[o * 2 + 1] / 10 + Y - CY; if (Math.abs(x0) > 145 || y0 > 180 || y0 < -240) continue;
    const rings = []; if (Math.hypot(x0 - 109, y0 + 222) < 14) { for (let e = t.cw[b]; e < t.cw[b + 1]; e++) li[e * 2 + 1] = 5; for (let i = 0; i < Rr[q0]; i++) for (const sp of spots) sp[(o + i) * 4 + 2] = B[b * 5 + 2]; continue; } let v = o, cx = 0, cy = 0; for (let r = 0; r < n; r++) { const ring = []; for (let i = 0; i < Rr[q0 + r]; i++, v++) ring.push([V[v * 2] / 10 + X - CX, V[v * 2 + 1] / 10 + Y - CY]); rings.push(ring); }
    for (const p of rings[0]) { cx += p[0] / rings[0].length; cy += p[1] / rings[0].length; } const town = inside(TOWN, cx, cy), drum = Math.hypot(cx - 127, cy - 25) < 9; if (!town && !drum && !inside(GARDEN, cx, cy)) continue;
    const s = Math.abs(Math.sin(cx * 12.9 + cy * 78.2) * 43758.5) % 1, k = B[b * 5 + 1], sema = Math.hypot(cx - 106, cy - 131) < 9, base = town ? floor(cx, cy) : B[b * 5 + 2] / 10, h = sema ? 6.6 : k === 2 ? 6.4 : Math.min(B[b * 5 + 3] / 10, 6.2 + s * 3), z = Math.round(base * 10), H = Math.round(h * 10);
    B[b * 5 + 2] = z; B[b * 5 + 3] = H; for (let e = t.cw[b]; e < t.cw[b + 1]; e++) { li[e * 2] = z; li[e * 2 + 1] = H; if (sema || !town) kind[e * 2] = 4; } for (let i = o; i < v; i++) { for (const sp of spots) sp[i * 4 + 2] = z + H; low[i * 2] = z; } hits++;
    const id = Math.round(cx * 4) + ',' + Math.round(cy * 4); if (!homes.some(m => m.id === id)) homes.push({ id, rings, z: base, h, s, c: [cx, cy], kind: k === 2 ? 'mosque' : sema || !town ? 'ochre' : 'house' });
  }
  if (!hits) return; homes.rev++;
  // the generic stair houses keep their old height, so they go
  const [bw, br] = t.box.children, p = br.geometry.attributes.spot, lb = bw.geometry.attributes.lift; for (let i = 0; i < p.count; i++) if (inside(TOWN, p.getX(i) / 10 + X - CX, p.getY(i) / 10 + Y - CY)) { lb.array.fill(0, i * 2, i * 2 + 2); p.array.fill(0, i * 4, i * 4 + 4); }
};
