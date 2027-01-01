// Folding away the plain boxes of the building data where a detailed model takes their place (gates.js, faculties.js, malls.js).
// Is a spot in one of these outlines, or within pad metres of a corner? Thousands of spots are asked for each map tile, so most are answered by the rectangle around the outline.
export function among(outlines, holds, pad = 0) {
  const L = outlines.map(P => { const x = P.map(p => p[0]), y = P.map(p => p[1]); return [P, Math.min(...x) - pad, Math.min(...y) - pad, Math.max(...x) + pad, Math.max(...y) + pad]; });
  return (x, y) => L.some(([P, x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && (holds(P, x, y) || pad && P.some(c => Math.hypot(c[0] - x, c[1] - y) < pad)));
}
// the map tiles that were not looked at yet, for a few milliseconds in each picture
export function freshTiles(city, seen, fold, most = 4) {
  const t0 = performance.now(); for (const t of city.city.tiles.values()) if (t.g && !seen.has(t)) { if (performance.now() - t0 > most) { city.map.triggerRepaint(); return; } seen.add(t); fold(t); }
}
