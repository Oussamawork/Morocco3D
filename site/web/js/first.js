// The map pieces that the usual first view shows, asked for before the map itself is put together. The map would name them only after about a second of other work.
// Made with build/firsttiles.cjs; run it again when HOME in main.js or the zoom levels of the map data change. build/first.mjs then writes down where they lie. A piece that is missing here is only loaded later, as before.
import { ahead, together } from './packs.js';
import { toLocal } from './geo.js';
const LISTS = {
  phone: 'b3/14/7878/6544 b3/14/7879/6543 b3/14/7879/6544 b3/14/7880/6543 b3/14/7880/6544 b3/14/7881/6541 b3/14/7881/6542 b3/14/7881/6543 b3/14/7881/6544 dem/11/984/817 dem/11/985/817 dem/11/985/818 dem/12/1969/1635 dem/12/1970/1635 dem/12/1970/1636 dem/12/1971/1636 dem/8/123/102 osm/12/1971/1636 osm/13/3940/3272 osm/13/3941/3271 osm/13/3941/3272 osm/13/3941/3273 osm/14/7879/6542 osm/14/7879/6543 osm/14/7880/6542 osm/14/7880/6543 osm/14/7881/6543 sat/13/3941/3273 sat/13/3942/3272 sat/13/3942/3273 sat/13/3943/3272 sat/13/3943/3273 sat/14/7879/6542 sat/14/7879/6543 sat/14/7880/6542 sat/14/7880/6543 sat/14/7880/6544 sat/14/7881/6542 sat/14/7881/6543 sat/14/7881/6544 sat/14/7882/6543 sat/14/7882/6544 sat/14/7882/6545 sat/14/7883/6543 sat/14/7883/6544 sat/14/7883/6545',
  desk: 'b3/14/7878/6544 b3/14/7878/6545 b3/14/7878/6546 b3/14/7879/6543 b3/14/7879/6544 b3/14/7879/6545 b3/14/7879/6546 b3/14/7880/6543 b3/14/7880/6544 b3/14/7880/6545 b3/14/7880/6546 b3/14/7881/6541 b3/14/7881/6542 b3/14/7881/6543 b3/14/7881/6544 b3/14/7881/6545 b3/14/7882/6540 b3/14/7882/6541 b3/14/7882/6542 b3/14/7882/6543 b3/14/7882/6544 b3/14/7882/6545 b3/14/7883/6541 b3/14/7883/6542 b3/14/7883/6543 b3/14/7883/6544 dem/11/984/817 dem/11/985/817 dem/11/985/818 dem/12/1969/1635 dem/12/1970/1635 dem/12/1970/1636 dem/12/1970/1637 dem/12/1971/1635 dem/12/1971/1636 dem/8/123/102 osm/12/1970/1637 osm/12/1971/1635 osm/12/1971/1636 osm/13/3941/3271 osm/13/3941/3272 osm/13/3941/3273 osm/14/7879/6543 osm/14/7880/6542 osm/14/7880/6543 osm/14/7880/6544 osm/14/7881/6542 osm/14/7881/6543 osm/14/7881/6544 osm/14/7881/6545 sat/13/3941/3273 sat/13/3941/3274 sat/13/3942/3271 sat/13/3942/3272 sat/13/3942/3273 sat/13/3943/3271 sat/14/7879/6543 sat/14/7880/6542 sat/14/7880/6543 sat/14/7880/6544 sat/14/7881/6542 sat/14/7881/6543 sat/14/7881/6544 sat/14/7881/6545 sat/14/7882/6542 sat/14/7882/6543 sat/14/7882/6544 sat/14/7882/6545 sat/14/7883/6542 sat/14/7883/6543 sat/14/7883/6544 sat/14/7883/6545',
};
// From here on the map waits for these pieces instead of asking for them one by one.
export const askFirst = phone => {
  const k = phone ? 'phone' : 'desk', l = LISTS[k].split(' '), high = t => /^(dem|b3)\//.test(t), ground = together([`first-${k}2.bin`], l.filter(t => !high(t)));
  together(phone ? ['first-phone1.bin'] : ['first-desk1.bin', 'first-desk3.bin'], l.filter(high), ground);      // the houses far away wait until the ground is there
};

// A flight takes about four seconds. The map asks for what it passes on the way, and for the place itself only when it is almost there. So the pieces round the place are asked for when the flight starts.
const near = (lon, lat, bearing, out) => { const r = Math.PI / 180, k = 111320 * Math.cos(lat * r); for (const [far, turn] of [[0, 0], [700, 0], [500, 180], [1800, -22], [1800, 22]]) { const a = (bearing + turn) * r; out(lon + Math.sin(a) * far / k, lat + Math.cos(a) * far / 110940); } };
export function askPlace(city, { center, zoom = 0, bearing = 0 }) {
  if (!center || zoom < 14 || city.q.light) return; const { lng = center[0], lat = center[1] } = center, list = new Map(), seen = city.map.getCenter();
  // the detailed monuments there: at most three, the nearest first
  if (zoom > 15) { const [x, y] = toLocal(lng, lat), far = c => Math.hypot(c.l.x - x, c.l.y - y); for (const c of city.closeups.filter(c => c.soon && far(c) < 250).sort((a, b) => far(a) - far(b)).slice(0, 3)) c.soon(1.5 * innerHeight * 64900 / 2 ** zoom); }
  if (Math.hypot(seen.lng - lng, seen.lat - lat) < .006 && city.map.getZoom() > 14) return;      // almost there already
  near(lng, lat, bearing, (x, y) => { for (const [z, ...sources] of [[12, 'dem'], [14, 'sat', 'osm', 'b3']]) { const n = 2 ** z, id = `${z}/${Math.floor((x + 180) / 360 * n)}/${Math.floor((.5 - Math.log(Math.tan(Math.PI / 4 + y * Math.PI / 360)) / Math.PI / 2) * n)}`; for (const q of sources) list.set(q + id, [q, id]); } });
  ahead([...list.values()]).catch(() => {});
  if (zoom > 15.6) city.lowDown().then(s => s?.soon(lng, lat)).catch(() => {});
}
