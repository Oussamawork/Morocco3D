// Sharp satellite photo from Esri, laid over the built-in one when you come close. Without a key, or when Esri does not answer, the built-in photo stays.
// The key only works from this site's own address. Nothing from Esri is stored.
const STYLE = 'https://basemapstyles-api.arcgis.com/arcgis/rest/services/styles/v2/styles/arcgis/imagery', FROM = 13.6;
const ours = u => { try { const { protocol, hostname } = new URL(u); return protocol === 'https:' && hostname.endsWith('.arcgis.com'); } catch { return false; } };

// a second photo over the first, tinted with it by day, night and weather
function lay(map, id, source, from, full) {
  map.addSource(id, source); const below = map.getStyle().layers, next = below[below.findIndex(l => l.id === 'sat') + 1].id;
  map.addLayer({ id, type: 'raster', source: id, minzoom: from, layout: { visibility: map.getLayoutProperty('sat', 'visibility') || 'visible' }, paint: { 'raster-fade-duration': 0, 'raster-opacity': ['interpolate', ['linear'], ['zoom'], from, 0, full, 1] } }, next);
  for (const p of ['raster-brightness-max', 'raster-saturation', 'raster-contrast']) { const v = map.getPaintProperty('sat', p); if (v !== undefined) map.setPaintProperty(id, p, v); }
  for (const f of ['setPaintProperty', 'setLayoutProperty']) { const set = map[f].bind(map); map[f] = (l, k, v, ...o) => { if (l === 'sat' && k !== 'raster-opacity') set(id, k, v, ...o); return set(l, k, v, ...o); }; }
}
// the built-in close-up photo: large files, so only when Esri is not there
const own = (map, max) => { if (max > 14) lay(map, 'sathi', { type: 'raster', tiles: ['pack://sat/{z}/{x}/{y}'], tileSize: 256, minzoom: 15, maxzoom: max, bounds: [-7.6, 33.45, -6.1, 34.33] }, 14, 14.3); };
export async function sharpen(map, max = 17) { try { if (await esri(map)) return; } catch (e) { console.warn('photo', e.message); } while (document.getElementById('load')) await new Promise(r => setTimeout(r, 400)); own(map, max); }
async function esri(map) {
  const { key } = await (await fetch('/api/photo')).json(); if (!key) return false;
  const r = await fetch(`${STYLE}?token=${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error('photo ' + r.status);
  const s = await r.json(), src = Object.values(s.sources || {}).find(v => v.type === 'raster' && v.tiles?.every(ours)); if (!src) throw new Error('photo: no tiles');
  lay(map, 'esri', { type: 'raster', tiles: src.tiles, tileSize: src.tileSize || 256, minzoom: 13, maxzoom: Math.min(18, src.maxzoom || 18), bounds: [-7.05, 33.8, -6.6, 34.2] }, FROM, FROM + .8);
  const c = document.createElement('div'); c.id = 'esri'; c.dir = 'ltr'; c.innerHTML = '<a href="https://www.esri.com" target="_blank" rel="noopener">Powered by Esri</a> | <span></span>'; c.lastChild.textContent = String(src.attribution || 'Esri, Vantor, Earthstar Geographics, and the GIS User Community').replace(/<[^>]*>/g, '');
  document.body.append(c); const see = () => { c.hidden = map.getZoom() < FROM || map.getLayoutProperty('esri', 'visibility') === 'none'; }; map.on('zoom', see); map.on('styledata', see); see();
  return true;
}
