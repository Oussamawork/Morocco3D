// Adds one to an anonymous total on our own server, such as "place:hassan". No cookie and no visitor number; see server/stats.js.
const said = new Set();
export function count(kind, name) {                                 // each thing once per visit
  const m = kind + ':' + name; if (navigator.webdriver || said.has(m) || said.size > 60) return; said.add(m);
  try { navigator.sendBeacon('/api/count', m); } catch {}
}
export const ready = () => { const s = performance.now() / 1000; count('ready', s < 10 ? 'a' : s < 30 ? 'b' : s < 60 ? 'c' : 'd'); };
