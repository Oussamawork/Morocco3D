// Sharp satellite photo from Esri, laid over the built-in one when you come close. Without a key, or when Esri does not answer, the built-in photo stays.
// The key only works from this site's own address. Nothing from Esri is stored.
const STYLE = 'https://basemapstyles-api.arcgis.com/arcgis/rest/services/styles/v2/styles/arcgis/imagery', FROM = 13.6;
const ours = u => { try { const { protocol, hostname } = new URL(u); return protocol === 'https:' && hostname.endsWith('.arcgis.com'); } catch { return false; } };

export async function sharpen(map) {
  const { key } = await (await fetch('/api/photo')).json(); if (!key) return;
  const r = await fetch(`${STYLE}?token=${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error('photo ' + r.status);
  const s = await r.json(), src = Object.values(s.sources || {}).find(v => v.type === 'raster' && v.tiles?.every(ours)); if (!src) throw new Error('photo: no tiles');
  map.addSource('esri', { type: 'raster', tiles: src.tiles, tileSize: src.tileSize || 256, minzoom: 13, maxzoom: Math.min(18, src.maxzoom || 18), bounds: [-7.05, 33.8, -6.6, 34.2] });
  const below = map.getStyle().layers, next = below[below.findIndex(l => l.id === 'sat') + 1].id;
  map.addLayer({ id: 'esri', type: 'raster', source: 'esri', minzoom: FROM, layout: { visibility: map.getLayoutProperty('sat', 'visibility') || 'visible' }, paint: { 'raster-fade-duration': 0, 'raster-opacity': ['interpolate', ['linear'], ['zoom'], FROM, 0, FROM + .8, 1] } }, next);
  // day, night and weather tint the built-in photo: do the same here
  for (const p of ['raster-brightness-max', 'raster-saturation', 'raster-contrast']) { const v = map.getPaintProperty('sat', p); if (v !== undefined) map.setPaintProperty('esri', p, v); }
  for (const f of ['setPaintProperty', 'setLayoutProperty']) { const set = map[f].bind(map); map[f] = (id, k, v, ...o) => { if (id === 'sat' && k !== 'raster-opacity') set('esri', k, v, ...o); return set(id, k, v, ...o); }; }
  const c = document.createElement('div'); c.id = 'esri'; c.dir = 'ltr'; c.innerHTML = '<a href="https://www.esri.com" target="_blank" rel="noopener">Powered by Esri</a> | <span></span>'; c.lastChild.textContent = String(src.attribution || 'Esri, Vantor, Earthstar Geographics, and the GIS User Community').replace(/<[^>]*>/g, '');
  document.body.append(c); const see = () => { c.hidden = map.getZoom() < FROM || map.getLayoutProperty('esri', 'visibility') === 'none'; }; map.on('zoom', see); map.on('styledata', see); see();
}
