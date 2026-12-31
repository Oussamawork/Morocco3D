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
export const dem = (x, n) => ground(...toLngLat(x + CX, n + CY));
// the height data is smoothed at the cliff: the lower town stands on a ledge behind the river walls
export const floor = (x, n) => inside(SEMA, x, n) ? TERRACE : Math.max(dem(x, n), 11.4 - 3 * clamp((-88 - n) / 35, 0, 1) - 3 * clamp((n - 90) / 60, 0, 1));
export const homes = Object.assign([], { rev: 0 });
export const MINARET = [18.6, 70.6, 22.4, 25.4, 4.18, -2.67];

const near = (x, y) => x > CX - 98 && x < CX + 142 && y > CY - 243 && y < CY + 181;
const far = new THREE.Group();
export const farKasbah = () => ({ group: far, update() {} });
for (const m of MONUMENTS) if (m.id === 'baboudaia' || m.id === 'khanzira') m.build = null;

const { heritage } = CityLayer.prototype;
CityLayer.prototype.heritage = function (walls, mins, decks) {
  const mine = l => l.every(p => near(p[0], p[1])), M = p => Math.hypot(p[0] - CX - MINARET[0], p[1] - CY - MINARET[1]) < 12, w = walls.w.filter(mine), t = walls.t.filter(p => near(p[0], p[1]));
  const r = heritage.call(this, { ...walls, w: walls.w.filter(l => !mine(l)), t: walls.t.filter(p => !near(p[0], p[1])) }, mins.filter(p => !M(p)), decks);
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
    const s = Math.abs(Math.sin(cx * 12.9 + cy * 78.2) * 43758.5) % 1, k = B[b * 5 + 1], sema = Math.hypot(cx - 106, cy - 131) < 9, base = town ? floor(cx, cy) : B[b * 5 + 2] / 10, h = sema ? 4.6 : k === 2 ? 6.4 : Math.min(B[b * 5 + 3] / 10, 6.2 + s * 3), z = Math.round(base * 10), H = Math.round(h * 10);
    B[b * 5 + 2] = z; B[b * 5 + 3] = H; for (let e = t.cw[b]; e < t.cw[b + 1]; e++) { li[e * 2] = z; li[e * 2 + 1] = H; if (sema || !town) kind[e * 2] = 4; } for (let i = o; i < v; i++) { for (const sp of spots) sp[i * 4 + 2] = z + H; low[i * 2] = z; } hits++;
    const id = Math.round(cx * 4) + ',' + Math.round(cy * 4); if (!homes.some(m => m.id === id)) homes.push({ id, rings, z: base, h, s, c: [cx, cy], kind: k === 2 ? 'mosque' : sema || !town ? 'ochre' : 'house' });
  }
  if (!hits) return; homes.rev++;
  // the generic stair houses keep their old height, so they go
  const [bw, br] = t.box.children, p = br.geometry.attributes.spot, lb = bw.geometry.attributes.lift; for (let i = 0; i < p.count; i++) if (inside(TOWN, p.getX(i) / 10 + X - CX, p.getY(i) / 10 + Y - CY)) { lb.array.fill(0, i * 2, i * 2 + 2); p.array.fill(0, i * 4, i * 4 + 4); }
};
