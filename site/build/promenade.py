"""The promenade on the Rabat bank of the Bouregreg from OpenStreetMap (ODbL): three mapped footpaths, cut where roads, rails and houses are, with lamps and benches placed by rule.
  pip install shapely;  python3 build/promenade.py FOLDER      FOLDER: map.json files of api.openstreetmap.org covering -6.834,34.020,-6.808,34.029
Writes web/js/promenade-plan.js: metres east and north of AT, in decimetres, each line as steps from point to point, from west to east, so that the river is on the left."""
import glob, json, math, sys
from shapely.geometry import Polygon, LineString, Point
from shapely.ops import unary_union, linemerge
AT = (-6.8200, 34.0250); R = 6378137; ORG = 34.022
N, W = {}, {}
for f in sorted(glob.glob(sys.argv[1] + '/r*.json')):
    for e in json.load(open(f))['elements']: {'node': N, 'way': W}.get(e['type'], {})[e['id']] = e
k = math.cos(math.radians(ORG)); merc = lambda lat: math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)) * R
loc = lambda lon, lat: (math.radians(lon - AT[0]) * R * k, (merc(lat) - merc(AT[1])) * k)         # the map's own flat metres
pts = lambda i: [loc(N[n]['lon'], N[n]['lat']) for n in W[i]['nodes'] if n in N]; tags = lambda e: e.get('tags') or {}
WAY = {743154071: 1.4, 743154069: 1.4, 1275743027: 2.5}                                             # half the width; the first two run right beside Avenue Al Marsa
WID = {'trunk': 7, 'primary': 3.4, 'secondary': 3.4, 'tertiary': 3.4, 'residential': 3.1, 'unclassified': 3.1, 'service': 2.8, 'living_street': 3}
stop = []
for i, e in W.items():
    t = tags(e); p = pts(i)
    if len(p) < 2 or t.get('tunnel') or t.get('bridge') or t.get('layer', '0')[0] == '-': continue
    h = t.get('highway', '').replace('_link', '')
    if h in WID: stop.append(LineString(p).buffer(WID[h] + .9, cap_style=2))
    elif t.get('railway') in ('tram', 'rail', 'light_rail'): stop.append(LineString(p).buffer(3.5))
    elif t.get('building') and len(p) > 3: stop.append(Polygon(p).buffer(1.8))
stop = unary_union(stop); lines = []
for i in WAY:
    l = LineString(pts(i)).simplify(.15); l = l if l.coords[0][0] < l.coords[-1][0] else l.reverse(); q = l.difference(stop)
    for g in getattr(q, 'geoms', [q]):
        if g.length > 12: lines.append((g, WAY[i]))
    print(i, round(l.length), 'm, kept', round(q.length))
def along(l, d, off):
    a, b = l.interpolate(max(0, d - 1)), l.interpolate(min(l.length, d + 1)); u = math.atan2(b.y - a.y, b.x - a.x); p = l.interpolate(d); return p.x - math.sin(u) * off, p.y + math.cos(u) * off, u
road = stop.buffer(-1.5); lamp, bench = [], []
for l, wide in lines:
    n = max(1, round(l.length / 25))
    for j in range(n):
        x, y, u = along(l, (j + .5) * l.length / n, wide - .3)
        if not road.contains(Point(x, y)): lamp += [round(x * 10), round(y * 10), round(u * 100)]
        if j % 2 and wide > 2:
            x, y, u = along(l, j * l.length / n, -wide + .6); bench += [round(x * 10), round(y * 10), round(u * 100)]
def ring(r):
    o, a = [], (0, 0)
    for p in r: q = (round(p[0] * 10), round(p[1] * 10)); o += [q[0] - a[0], q[1] - a[1]]; a = q
    return o
open('web/js/promenade-plan.js', 'w').write('// Made by build/promenade.py from OpenStreetMap (ODbL): decimetres east and north of AT. Lamps and benches are placed by rule.\nexport const AT = %s;\nexport const PLAN = %s;\n' % (json.dumps(AT), json.dumps({'line': [[w, ring(l.coords)] for l, w in lines], 'lamp': lamp, 'bench': bench}, separators=(',', ':'))))
print(len(lines), 'pieces', len(lamp) // 3, 'lamps', len(bench) // 3, 'benches')
