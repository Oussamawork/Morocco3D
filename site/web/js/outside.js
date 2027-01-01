// Rabat and Salé stay in full colour; the land around them is one quiet tone with small grey names, by day, at night and on the drawn map.
// The flat part is a MapLibre layer over photo and roads. Houses and trees read the same outline from a small picture, see quiet() in city.js.
import * as THREE from 'three';
import { L } from './look.js';
import { TOWN, EDGE, LAND } from './outline.js';
import { toLocal, mix } from './geo.js';

const P = TOWN.map(p => toLocal(...p)), SIZE = 256, SPAN = 24000, MID = [1500, -1500];   // the picture covers 24 km, about 95 m a dot
export const inTown = (x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
function picture() {
  const c = document.createElement('canvas'), s = SIZE / SPAN; c.width = c.height = SIZE; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.beginPath(); for (const [x, y] of P) g.lineTo((x - MID[0]) * s + SIZE / 2, (y - MID[1]) * s + SIZE / 2); g.fill();
  const d = g.getImageData(0, 0, SIZE, SIZE).data, o = new Uint8Array(SIZE * SIZE); for (let i = 0; i < o.length; i++) o[i] = d[i * 4 + 3];
  const t = new THREE.DataTexture(o, SIZE, SIZE, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
// 0 for a square that lies wholly in the city, so that its houses skip the look at the picture
export const rim = (x, y, r) => [[0, 0], [-r, -r], [r, -r], [-r, r], [r, r]].every(([a, b]) => inTown(x + a, y + b)) && !P.some(p => Math.abs(p[0] - x) < r && Math.abs(p[1] - y) < r) ? 0 : 1;
export const QUIET = { afield: { value: 1 }, town: { value: picture() }, still: { value: new THREE.Color() } };
export const quiet = `uniform sampler2D town; uniform vec3 still; uniform float afield;
  vec3 quiet(vec3 c,vec2 p){ if(afield<.5) return c; float k=1.-textureLod(town,(p-vec2(${MID[0]}.,${MID[1]}.))/${SPAN}.+.5,0.).r; return k<.01?c:mix(c,still*(.70+.34*min(1.,dot(c,vec3(.3,.55,.15)))),k*.9); }`;

// roads for cars and lamps: only the parts inside, cut where they cross the border
export function clip(roads) {
  const out = [], on = q => inTown(...toLocal(q[0], q[1])), at = (a, b, t) => a.map((v, i) => mix(v, b[i], t)); let all = 0;
  for (const r of roads) {
    let run = []; const end = () => { if (run.length > 1) out.push({ ...r, p: run }); run = []; };
    r.p.forEach((q, i) => {
      all++; const now = on(q); if (i) { const a = r.p[i - 1], was = on(a); if (was !== now) { let u = 0, v = 1; for (let k = 0; k < 10; k++) { const m = (u + v) / 2; if (on(at(a, q, m)) === was) u = m; else v = m; } run.push(at(a, q, was ? u : v)); if (was) end(); } }
      if (now) run.push(q);
    }); end();
  }
  out.share = out.reduce((n, r) => n + r.p.length, 0) / (all || 1); return out;
}

// what the 3D layer loads at the start, without the motorway bridges and minarets outside
export const trim = (decks, roads, mins) => [decks.filter(d => d.k === 'rail' || inTown(...toLocal(d.p[0][0], d.p[0][1]))), clip(roads), mins.filter(m => inTown(m[0], m[1]))];

// --- the flat map
const geo = (type, coordinates) => ({ type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type, coordinates } } });
export const SOURCES = { 'out-land': { ...geo('MultiPolygon', LAND), tolerance: .2 }, 'out-edge': geo('LineString', EDGE) };
export const OVER = [
  { id: 'out-land', type: 'fill', source: 'out-land', paint: { 'fill-color': '#6c7466', 'fill-antialias': false, 'fill-opacity': .9 } },
  { id: 'out-edge', type: 'line', source: 'out-edge', maxzoom: 15.5, layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#fff', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1, 14, 2], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 13.5, .4, 15.5, 0] } },
];
const IN = ['within', { type: 'Polygon', coordinates: [[...TOWN, TOWN[0]]] }];
export const town = (a, b) => ['case', IN, a, b];                       // one value in the city, another outside
export const near = f => ['all', f, ['any', IN, ['>=', ['zoom'], 13]]];  // villages outside only when someone looks there

const rgb = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
let was = null;
// night 0 to 1, low: sun on the horizon, cloud 0 to 1
export function setQuiet(map, night, dusk, cloud, base) {
  let c = base === 'map' ? [214, 211, 203] : rgb([108, 116, 102], [112, 117, 115], cloud); c = rgb(rgb(c, [132, 108, 96], dusk * .3), L.out, night);
  map.setPaintProperty('out-land', 'fill-color', `rgb(${c.map(Math.round)})`); QUIET.still.value.setRGB(...c.map(v => v / 255 * 1.12));
  const pale = base === 'map' && night < .5, key = base + pale; if (key !== was) { was = key; const o = base === 'map' ? .84 : .93; map.setPaintProperty('out-land', 'fill-opacity', ['interpolate', ['linear'], ['zoom'], 13.5, o, 16, o - .15]);
    for (const [l, halo] of [['l-hood', L.halo + 'cc'], ['l-city', L.halo + 'dd']]) { map.setPaintProperty(l, 'text-color', town('#fff', pale ? '#66665f' : '#e6e8e3')); map.setPaintProperty(l, 'text-halo-color', town(halo, pale ? '#ecebe6cc' : '#2a302ecc')); }   // dark names on the pale drawn map
  }
  map.setPaintProperty('out-edge', 'line-color', pale ? '#7d7a72' : '#ffffff');
}
