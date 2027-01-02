// The MapLibre style and how it changes with the light.
import { clamp, mix, smooth } from './geo.js';
import { TOWN } from './outline.js';
const src = (type, id, minzoom, maxzoom, o = {}) => ({ type, tiles: [`pack://${id}/{z}/{x}/{y}`], minzoom, maxzoom, ...o });
const cls = (...c) => ['match', ['get', 'class'], c, true, false];
const TOUARGA = ['==', ['coalesce', ['get', 'name:en'], ''], 'Touarga'];   // a town of its own on paper, a quarter of Rabat on the ground
const w = (a, b, c, d) => ['interpolate', ['exponential', 1.7], ['zoom'], 11, a, 14, b, 17, c, 19, d];
const label = l => l === 'ar' ? ['coalesce', ['get', 'name:ar'], ['get', 'name']] : ['coalesce', ['get', 'name:' + l], ['get', 'name:latin'], ['get', 'name']];
// the river bridges stand as models, so close up the flat map draws neither their roads nor their names on the ground below
const box = (a, b, c, d) => ({ type: 'Polygon', coordinates: [[[a, b], [c, b], [c, d], [a, d], [a, b]]] }), RIVER = ['any', ['within', box(-6.825, 34.0150, -6.800, 34.0365)], ['within', box(-6.7625, 33.930, -6.7565, 33.947)]];
const flat = f => ['all', f, ['any', ['<', ['zoom'], 13], ['!=', ['get', 'brunnel'], 'bridge'], ['!', RIVER]]];
const FR = ['Noto Sans Regular'], FB = ['Noto Sans Bold'];
const text = (color, halo, width = 1.4) => ({ 'text-color': color, 'text-halo-color': halo, 'text-halo-width': width, 'text-halo-blur': .6 });
// names outside Rabat and Salé are smaller and quieter
const town = (a, b) => ['case', ['within', { type: 'Polygon', coordinates: [[...TOWN, TOWN[0]]] }], a, b];

export function makeStyle(lang) {
  const line = (id, f, color, width, o = {}) => ({ id, type: 'line', source: 'osm', 'source-layer': 'transportation', filter: f, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': width, ...o } });
  return {
    version: 8, transition: { duration: 0, delay: 0 }, glyphs: new URL('fonts/{fontstack}/{range}.pbf', location.href).href.replace(/%7B/g, '{').replace(/%7D/g, '}'),
    sources: {
      sat: src('raster', 'sat', 8, 17, { tileSize: 256, bounds: [-7.6, 33.45, -6.1, 34.33] }), dem: src('raster-dem', 'dem', 8, 12, { tileSize: 256, encoding: 'terrarium', bounds: [-7.2, 33.74, -6.5, 34.28] }),
      osm: src('vector', 'osm', 6, 14, { bounds: [-7.8, 33.4, -6, 34.6] }),
    },
    terrain: { source: 'dem', exaggeration: 1 },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': '#14324c' } },
      { id: 'm-land', type: 'background', paint: { 'background-color': '#efe9dc' } },
      { id: 'm-green', type: 'fill', source: 'osm', 'source-layer': 'landcover', filter: cls('wood', 'grass', 'farmland'), paint: { 'fill-color': ['match', ['get', 'class'], 'wood', '#b4cfa0', 'farmland', '#e2e4c4', '#c9dcae'] } },
      { id: 'm-park', type: 'fill', source: 'osm', 'source-layer': 'park', paint: { 'fill-color': '#bdd8a6' } },
      { id: 'm-sand', type: 'fill', source: 'osm', 'source-layer': 'landcover', filter: cls('sand'), paint: { 'fill-color': '#f3e2b3' } },
      { id: 'm-water', type: 'fill', source: 'osm', 'source-layer': 'water', paint: { 'fill-color': '#6fa9cf' } },
      { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-fade-duration': 0, 'raster-resampling': 'linear', 'raster-opacity': ['interpolate', ['linear'], ['zoom'], 18.3, 1, 19.4, .7] } },
      { id: 'runway', type: 'line', source: 'osm', 'source-layer': 'aeroway', filter: ['==', ['geometry-type'], 'LineString'], minzoom: 11, paint: { 'line-color': '#8e9298', 'line-width': ['interpolate', ['exponential', 2], ['zoom'], 11, ['match', ['get', 'class'], 'runway', 2, .5], 17, ['match', ['get', 'class'], 'runway', 70, 22]], 'line-opacity': .8 } },
      line('r-min', flat(cls('minor', 'service')), '#fff', w(0, .5, 7, 24), { 'line-opacity': .2 }), line('r-ter', flat(cls('tertiary')), '#fff', w(.3, 1.2, 11, 34), { 'line-opacity': .34 }),
      line('r-main', flat(cls('primary', 'secondary')), '#fff', w(.7, 2.2, 15, 48), { 'line-opacity': .5 }), line('r-high', flat(cls('motorway', 'trunk')), '#ffe3b0', w(1.1, 3, 20, 62), { 'line-opacity': .72 }),
      line('rail', cls('rail'), '#2c2f36', w(.6, 1.4, 5, 14), { 'line-opacity': .7 }), line('tram', ['all', cls('transit', 'rail'), ['match', ['get', 'subclass'], ['tram', 'light_rail'], true, false]], '#ff7a5c', w(.7, 1.6, 4, 9), { 'line-opacity': .9 }),
      { id: 'l-road', type: 'symbol', source: 'osm', 'source-layer': 'transportation_name', minzoom: 15.2, filter: ['all', ['!=', ['get', 'brunnel'], 'tunnel'], ['!=', ['slice', ['coalesce', ['get', 'name'], ''], 0, 6], 'Tunnel'], ['!', ['in', ['slice', ['coalesce', ['get', 'name'], ''], 0, 8], ['literal', ['Pont Moh', 'Pont Has', 'Pont Mou', 'Pont Al ']]]]], layout: { 'symbol-placement': 'line', 'symbol-spacing': 1400, 'text-padding': 44, 'text-field': label(lang), 'text-font': FR, 'text-size': 13, 'text-max-angle': 30 }, paint: text('#fff', '#0a2146cc') },
      { id: 'l-hood', type: 'symbol', source: 'osm', 'source-layer': 'place', minzoom: 11.6, maxzoom: 16.5, filter: ['all', ['any', cls('suburb', 'neighbourhood', 'quarter', 'village', 'hamlet'), TOUARGA], ['!', ['in', ['coalesce', ['get', 'name:en'], ''], ['literal', ['Madina', 'Kasbah of the Udayas', 'Chellah']]]]], layout: { 'text-field': label(lang), 'text-font': FR, 'text-size': town(['match', ['get', 'class'], 'suburb', 15, 13], 12), 'text-max-width': 8, 'symbol-sort-key': town(['coalesce', ['get', 'rank'], 99], 200), 'text-padding': 14 }, paint: { ...text('#fff', '#0a2146cc'), 'text-opacity': town(1, .8) } },
      { id: 'l-city', type: 'symbol', source: 'osm', 'source-layer': 'place', maxzoom: 14, filter: ['all', cls('city', 'town'), ['!', TOUARGA]], layout: { 'text-field': label(lang), 'text-font': FB, 'text-size': ['interpolate', ['linear'], ['zoom'], 8, town(13, 11), 13, town(24, 15)], 'symbol-sort-key': town(['coalesce', ['get', 'rank'], 99], 200) }, paint: { ...text('#fff', '#0a2146dd', 2), 'text-opacity': town(1, .85) } },
    ],
  };
}
export const LABELS = ['l-road', 'l-hood', 'l-city'];
export function setBase(map, mode) { map.setLayoutProperty('sat', 'visibility', mode === 'map' ? 'none' : 'visible'); }
const UNDER = ['m-land', 'm-green', 'm-park', 'm-sand', 'm-water']; let under = true;
export function setGround(map, v) { if (v !== under) { under = v; for (const l of UNDER) map.setLayoutProperty(l, 'visibility', v ? 'visible' : 'none'); } }   // the drawn map below the photo, only where it can be seen
export function relabel(map, lang) { for (const l of LABELS) map.setLayoutProperty(l, 'text-field', label(lang)); }

const hex = (a, b, t) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(mix(v, y[i], t)).toString(16).padStart(2, '0')).join(''); };
let last = '';
// night: 0 = day, 1 = full night; low: 1 when the sun sits on the horizon
export function setMood(map, sun, cloud, base) {
  const night = 1 - smooth(-9, 5, sun.alt), low = (1 - smooth(1, 20, sun.alt)) * (1 - smooth(.55, 1, night)), key = [night.toFixed(2), low.toFixed(2), Math.round(sun.az / 2), Math.round(sun.alt), cloud.toFixed(1), base].join();
  if (key === last) return night; last = key;
  const P = (l, k, v) => map.setPaintProperty(l, k, v), dusk = low * (1 - night);
  P('sat', 'raster-brightness-max', mix(mix(1, .8, cloud * .6), .3, night)); P('sat', 'raster-saturation', mix(mix(0, -.18, cloud), -.45, night)); P('sat', 'raster-contrast', mix(.04, -.05, night)); P('bg', 'background-color', hex('#14324c', '#040c18', night));
  const M = [['m-land', 'background-color', '#efe9dc', '#101d33'], ['m-park', 'fill-color', '#bdd8a6', '#12302e'], ['m-sand', 'fill-color', '#f3e2b3', '#2a2f3a'], ['m-water', 'fill-color', '#6fa9cf', '#08172e']]; for (const [l, k, a, b] of M) P(l, k, hex(a, b, night)); P('m-green', 'fill-opacity', mix(1, .16, night));
  const map2 = base === 'map';
  for (const [l, dayC, nightC, dayO, nightO] of [['r-min', '#ffffff', '#c98a48', map2 ? .95 : 0, .2], ['r-ter', '#ffffff', '#e09a4c', map2 ? 1 : 0, .42], ['r-main', map2 ? '#ffe6a6' : '#ffffff', '#f0a552', map2 ? 1 : .06, .62], ['r-high', '#ffd890', '#ffc27a', map2 ? 1 : .12, .78]]) { const by = (a, b) => ['interpolate', ['linear'], ['zoom'], 14, a, 16.2, b]; P(l, 'line-color', by(hex(dayC, nightC, night), hex(dayC, '#8d8274', night))); P(l, 'line-opacity', by(mix(dayO, nightO * .62, night), mix(dayO, nightO * .5, night))); }   // from far a lit street, close up plain asphalt: the lamps light it (night.js)
  const far = v => ['interpolate', ['linear'], ['zoom'], 16, v, 17.2, 0];   // real rails take over when close
  P('rail', 'line-opacity', far(map2 ? .7 : .12)); P('tram', 'line-opacity', far(map2 ? .9 : mix(.35, .8, night))); P('runway', 'line-opacity', map2 ? .8 : .1);
  const lc = night > .02 ? hex(hex('#ffffff', '#ffb27d', dusk), '#294b6c', night) : hex(hex('#ffffff', '#d8dde4', cloud), '#ffb880', dusk);
  map.setLight({ anchor: 'map', color: lc, intensity: mix(mix(.3, .2, cloud), .14, night), position: [1.4, night > .8 ? 210 : sun.az, clamp(90 - Math.max(sun.alt, 8), 15, 58)] });
  const skyD = hex('#4f9be0', '#9fb0bf', cloud), horD = hex('#cfe6f5', '#cfd6db', cloud);
  map.setSky({ 'sky-color': hex(hex(skyD, '#4a6fb0', dusk), '#050b1c', night), 'horizon-color': hex(hex(horD, '#ff9d62', dusk), '#1a2c52', night), 'fog-color': hex(hex(horD, '#f5b58c', dusk), '#0d1a33', night), 'fog-ground-blend': .72, 'horizon-fog-blend': .55, 'sky-horizon-blend': .75, 'atmosphere-blend': 0 });
  return night;
}
