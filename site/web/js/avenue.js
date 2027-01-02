// Avenue An-Nasr between Bab Rouah and the west: two walls of fig trees cut flat and square, with pale branching trunks, and lanterns on bowed arms at the kerb.
// Mapped (OpenStreetMap, tree rows): where the rows stand. Seen in photographs of 2026 (Wikimedia Commons, looked at, not copied): the cut, the trunks lit from below, the lanterns. Assumed: the distance between trees and lamps, and the heights.
import { ground, toLngLat } from './geo.js';

const ROWS = [[-2115, -1448.5, -2182, -1469.5], [-2014.6, -1437.2, -2099.5, -1462.1], [-2099.5, -1462.1, -2170.6, -1484.8], [-1475.2, -1273.3, -1647, -1324.4], [-1541.4, -1270.4, -1633.8, -1299.2], [-1412.3, -1253.2, -1464.4, -1269.8], [-1444, -1239.1, -1531, -1266.7],
  [-1322.1, -1202.9, -1431.7, -1235.9], [-1324.9, -1195.3, -1431, -1227.7], [-993.7, -1101.5, -1083.4, -1128.6], [-1101.7, -1133.7, -1148.6, -1148.1], [-1183.9, -1160.3, -1307.1, -1198.8], [-1095.5, -1155.4, -1152.3, -1173], [-1015.5, -1130.6, -1090.2, -1153.8],
  [-1856.1, -1367.7, -1953.8, -1397.1], [-1644.2, -1302.3, -1808.1, -1354.4], [-1854, -1386.5, -1942.3, -1414.5], [-1666, -1329.3, -1803.7, -1371.2], [-1200.6, -1186.9, -1333.5, -1227.7], [-1338.9, -1229.2, -1404.3, -1250.6], [-832, -1049, -982, -1098], [-853, -1081, -990, -1122]];
const LINE = [[-2191.6, -1482.3], [-2015.9, -1427.2], [-1960.2, -1409.8], [-1664.2, -1318.5], [-1531.8, -1277.6], [-1411.8, -1240.7], [-1309.8, -1209.4], [-1177.1, -1168.8], [-1094, -1143.3], [-990.9, -1111.1], [-865.4, -1073]];
const STEP = 8.2, HIGH = 8.4, WIDE = 8.7, up = (x, y) => ground(...toLngLat(x, y)), hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
const away = (a, x, y) => { const u = a[2] - a[0], v = a[3] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v))); return Math.hypot(a[0] + u * t - x, a[1] + v * t - y); };
const near = (x, y) => x > -2205 && x < -815 && y > -1525 && y < -1030;

// the kind's whole number says "cut square" (4), its fraction the direction of the row as a part of half a turn
export const CUT = 4;
// trees of the map that would stand in the rows or in the road between them
export const inAvenue = (x, y) => near(x, y) && (ROWS.some(r => away(r, x, y) < 8) || LINE.some((p, i) => i && away([...LINE[i - 1], ...p], x, y) < 12));
// groups for Trees.grow: one for about 250 m of the avenue
export function avenueTrees() {
  const groups = new Map(); for (const [x0, y0, x1, y1] of ROWS) { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / STEP)), turn = ((Math.atan2(y1 - y0, x1 - x0) / Math.PI) % 1 + 1) % 1; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n, k = Math.round(x / 250); if (!groups.has(k)) groups.set(k, []); groups.get(k).push([x, y, up(x, y), HIGH * (.97 + .06 * hash(x, y)), WIDE, CUT + Math.min(.995, turn)]); } }
  return [...groups.values()].map(P => { const lo = k => Math.min(...P.map(p => p[k])), hi = k => Math.max(...P.map(p => p[k])); return [(lo(0) + hi(0)) / 2, (lo(1) + hi(1)) / 2, lo(2), hi(2) + 10, new Float32Array(P.flatMap(p => p.slice(0, 4))), new Float32Array(P.flatMap(p => p.slice(4))), P.length, P.length, Math.hypot(hi(0) - lo(0), hi(1) - lo(1)) / 2, CUT]; });
}
// lanterns for night.js, in pairs at the two kerbs: x, y, z of the head, direction to the road, kind, white or warm
export function avenueLamps(kind, spot) {
  const rows = [], A = [], B = []; let s = 12;
  for (let i = 1; i < LINE.length; i++) { const [ax, ay] = LINE[i - 1], [bx, by] = LINE[i], l = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / l, ny = (bx - ax) / l; for (const [x, y] of i === 1 ? [[ax, ay], [bx, by]] : [[bx, by]]) { A.push([x + nx * 13, y + ny * 13]); B.unshift([x - nx * 13, y - ny * 13]); }
    for (; s < l; s += 32) for (const k of [-1, 1]) { const x = ax + (bx - ax) * s / l + nx * 8.3 * k, y = ay + (by - ay) * s / l + ny * 8.3 * k; rows.push(x, y, up(x, y) + 8.6, -nx * k, -ny * k, kind, .55); } s -= l; }
  // small white spots in the pavement, one at the foot of each tree
  for (const g of avenueTrees()) for (let i = 0; i < g[6]; i++) { const [x, y, z] = g[4].subarray(i * 4); let k = 0, d = 99; LINE.forEach((p, j) => { const e = j ? away([...LINE[j - 1], ...p], x, y) : 99; if (e < d) { d = e; k = j; } }); const [ax, ay] = LINE[k - 1], [bx, by] = LINE[k], l = Math.hypot(bx - ax, by - ay), s = (bx - ax) * (y - ay) - (by - ay) * (x - ax) > 0 ? -1 : 1; rows.push(x - (by - ay) / l * s * 1.5, y + (bx - ax) / l * s * 1.5, z + .35, 0, 0, spot, .9); }
  return { outline: [...A, ...B], rows };
}
