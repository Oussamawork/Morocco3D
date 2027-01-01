"""Hassan II Park from OpenStreetMap (ODbL): outline, lawns, pitches, fences, and the places of hedges, lamps, benches and trees along the mapped paths.
  pip install shapely;  python3 build/park.py FOLDER      FOLDER: map.json files of api.openstreetmap.org covering -6.840,33.992,-6.825,34.007
Writes web/js/park-plan.js: metres east and north of AT, in decimetres, each ring as steps from point to point.
Mapped: outline, lawns, paths, pitches, fences, fountains, kiosks, theatre, climbing wall, parking. Placed by rule, not mapped: hedges, lamps, benches, rows of olives and palms, and the trees along the two avenues beside the park."""
import glob, json, math, sys
from shapely.geometry import Polygon, LineString, Point, MultiPolygon
from shapely.ops import unary_union
AT = (-6.8325, 33.9990); R = 6378137; ORG = 34.022
N, W = {}, {}
for f in sorted(glob.glob(sys.argv[1] + '/*.json')):
    for e in json.load(open(f))['elements']: {'node': N, 'way': W}.get(e['type'], {})[e['id']] = e
k = math.cos(math.radians(ORG)); merc = lambda lat: math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)) * R
loc = lambda lon, lat: (math.radians(lon - AT[0]) * R * k, (merc(lat) - merc(AT[1])) * k)         # the map's own flat metres
pts = lambda i: [loc(N[n]['lon'], N[n]['lat']) for n in W[i]['nodes'] if n in N]
node = lambda i: loc(N[i]['lon'], N[i]['lat']); poly = lambda i: Polygon(pts(i)).buffer(0)
park = poly(1278085349); tags = lambda e: e.get('tags') or {}
LOTS = [704602224, 704602199, 704602215]; SOCCER = [704608876, 1278125040, 1278125041, 1278125042]; COURT = [1270897865, 1270897866, 1270897867]
SAND, GOLF, POOL, STAGE, STEPS = 1378355396, 1278124986, 1270899237, 1278427982, 1278427980
CAGES = [1278124983, 1278125037, 1278125038, 1278125039]; FENCE = [1278085314]; WALL = [1378355397]
WC = [i for i, e in W.items() if tags(e).get('amenity') == 'toilets' and park.contains(Polygon(pts(i)).centroid)]
lots = [poly(i) for i in LOTS]; near = park.buffer(3)
# the paved square between the gate and the middle car park belongs to the picture of the park
square = poly(POOL).buffer(16, join_style=2).difference(park).difference(unary_union(lots)).intersection(Point(node(11865717229)).buffer(60))
LOT = unary_union(lots); ground = unary_union([park, square]); whole = unary_union([ground, LOT]); gaps = whole.buffer(18, join_style=2).buffer(-18, join_style=2).difference(whole)
ground = unary_union([ground] + [g.buffer(.1) for g in gaps.geoms if g.area > 200 and g.centroid.x < 100]).difference(LOT)          # the aprons between the park and its two car parks
green, paved, foot = [], [], []
for i, e in W.items():
    t = tags(e); p = pts(i)
    if len(p) < 2: continue
    if t.get('highway') in ('footway', 'path', 'pedestrian') and near.intersects(LineString(p)): foot.append(LineString(p))
    if len(p) < 4 or i == 1278085349 or not near.contains(Polygon(p).representative_point()): continue
    if t.get('leisure') == 'garden' or t.get('landuse') == 'grass' or t.get('natural') == 'scrub': green.append(poly(i))
    elif t.get('leisure') == 'park': paved.append(poly(i))
feet = unary_union(foot); cages = [Polygon(pts(i)).buffer(.4) for i in CAGES]
special = unary_union([poly(i) for i in SOCCER + COURT + [SAND, GOLF, STEPS, 1278427981]] + cages + [poly(i).buffer(.6) for i in WC])
lawn = unary_union(green).intersection(ground).difference(unary_union(paved)).difference(special).difference(feet.buffer(1.3)).difference(Polygon(pts(1270899238)).buffer(1))
parts = lambda g: [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon']
L = [p.simplify(.12) for p in parts(lawn.buffer(-.15).buffer(.15)) if p.area > 4]; lawn = MultiPolygon(L)
stone = ground.difference(lawn).difference(special)
# --- along the edges of the lawns
hedge, lamp, bench, olive, palm = [], [], [], [], []
far = lambda l, x, y, d: all(math.hypot(x - q[0], y - q[1]) > d for q in l)
def edges(r, step):
    c = list(r.coords); ccw = r.is_ccw
    for (ax, ay), (bx, by) in zip(c, c[1:]):
        n = math.hypot(bx - ax, by - ay)
        if n < .5: continue
        ux, uy = (bx - ax) / n, (by - ay) / n; ox, oy = (uy, -ux) if ccw else (-uy, ux); m = max(1, round(n / step))
        for j in range(m): yield ax + ux * n * (j + .5) / m, ay + uy * n * (j + .5) / m, ux, uy, ox, oy, n / m     # o: away from the lawn
south = Point(node(11802172602)).y + 140                                  # the sports ground has no formal beds
for p in L:
    for ring, flip in [(p.exterior, 1)] + [(r, -1) for r in p.interiors]:
        for x, y, ux, uy, ox, oy, n in edges(ring, 7):
            ox *= flip; oy *= flip; wide = stone.contains(Point(x + ox * 4.5, y + oy * 4.5)) and stone.contains(Point(x + ox * 1.5, y + oy * 1.5))
            if wide and y > south and p.area > 50 and n > 1.2: hedge.append((x - ox * .75, y - oy * .75, math.atan2(uy, ux), n))
            walk = feet.distance(Point(x, y)) < 9 and stone.contains(Point(x + ox, y + oy)); qx, qy = x - ox * 1.9, y - oy * 1.9
            if walk and lawn.contains(Point(qx, qy)) and far(lamp, qx, qy, 21): lamp.append((qx, qy))
            bx, by = x + ox * .9, y + oy * .9
            if wide and y > south and n > 4 and far(bench, bx, by, 27) and far(lamp, bx, by, 3): bench.append((bx, by, math.atan2(uy, ux)))
    if y > south:
        if p.area < 700:                                                  # a bed in the middle of the avenue: palms along it
            c = list(p.minimum_rotated_rectangle.exterior.coords); s = sorted([(math.dist(c[i], c[i + 1]), i) for i in range(2)]); ln, i = s[1]; w = s[0][0]
            if w > 3:
                a = [(c[i][d] + c[(i + 3) % 4][d]) / 2 for d in (0, 1)]; b = [(c[i + 1][d] + c[(i + 2) % 4][d]) / 2 for d in (0, 1)]; m = max(1, round(ln / 9))
                for j in range(m):
                    q = [a[d] + (b[d] - a[d]) * (j + .5) / m for d in (0, 1)]
                    if p.buffer(-1).contains(Point(q)) and far(lamp, *q, 2.5): palm.append(q)
        else:
            inner = p.buffer(-4.2)
            for r in [g.exterior for g in parts(inner)]:
                for x, y, ux, uy, ox, oy, n in edges(r, 6.5):
                    if stone.contains(Point(x + ox * 8, y + oy * 8)) and far(olive, x, y, 5.4) and far(lamp, x, y, 3): olive.append((x, y))
gates = [node(i) for i, e in N.items() if tags(e).get('barrier') == 'gate']
# rows of trees on the outer pavements of the two avenues beside the park: placed by rule, not mapped. Half widths as build/streets.py finds them
ROCADE, MALIK = {555597051: 4.8, 555597065: 4.9, 1383759662: 4.9, 1383759663: 4.8}, {411814349: 3.0, 538758000: 3.0, 731210534: 3.4}
roads = {i: LineString(pts(i)) for i, e in W.items() if 'highway' in tags(e) and tags(e)['highway'] not in ('footway', 'path', 'steps', 'pedestrian', 'cycleway', 'proposed') and len(pts(i)) > 1}; roads = {i: l for i, l in roads.items() if l.distance(park) < 120 or i in ROCADE or i in MALIK}
over = [node(i) for i, e in N.items() if tags(e).get('highway') in ('crossing', 'traffic_signals', 'bus_stop')]; solid = unary_union([poly(i).buffer(2.5) for i, e in W.items() if 'building' in tags(e) and len(pts(i)) > 3 and poly(i).distance(park) < 120] + [LineString(pts(i)).buffer(2.5) for i, e in W.items() if tags(e).get('barrier') in ('wall', 'city_wall', 'fence') and len(pts(i)) > 1 and i != 1278085349]); ave, avep = [], []
for group, into, step in ((ROCADE, avep, 11), (MALIK, ave, 9)):
    for i, hw in group.items():
        l = roads[i]; others = unary_union([o for j, o in roads.items() if j != i and j not in group])
        for s in range(6, int(l.length) - 5, step):
            a, b = l.interpolate(s - 1), l.interpolate(s + 1); n = math.hypot(b.x - a.x, b.y - a.y); q = l.interpolate(s); x, y = q.x + (b.y - a.y) / n * (hw + 1.5), q.y - (b.x - a.x) / n * (hw + 1.5); t = Point(x, y)
            if park.distance(t) < 75 and not LOT.buffer(2).contains(t) and others.distance(t) > 5.5 and not solid.contains(t) and all(roads[j].distance(t) > h + 1.2 for j, h in group.items()) and far(over, x, y, 6) and far(gates, x, y, 5) and far(ave + avep, x, y, 6): into.append((x, y))
fence = [(x, y, math.atan2(uy, ux), n) for x, y, ux, uy, ox, oy, n in edges(park.exterior.simplify(.3), 3) if far(gates, x, y, 3.2) and feet.distance(Point(x, y)) > 1.6]
def rect(i):
    c = list(Polygon(pts(i)).minimum_rotated_rectangle.exterior.coords); a, b = math.dist(c[0], c[1]), math.dist(c[1], c[2]); m = Polygon(c).centroid
    if a < b: c = c[1:]; a, b = b, a
    return [round(m.x, 1), round(m.y, 1), round(math.atan2(c[1][1] - c[0][1], c[1][0] - c[0][0]), 3), round(a, 1), round(b, 1)]
q = lambda v: round(v * 10)
def ring(r):
    c = [(q(x), q(y)) for x, y in r][:-1]; o = []; x = y = 0
    for a, b in c: o += [a - x, b - y]; x, y = a, b
    return o
shape = lambda g: [[ring(r.coords) for r in [p.exterior, *p.interiors] if Polygon(r).area > 1] for p in parts(g)]
rows = lambda l: [v for r in l for v in ([q(r[0]), q(r[1])] + ([round(r[2] * 100)] if len(r) > 2 else []) + ([q(r[3])] if len(r) > 3 else []))]
skate = Point(node(11802172602)); best = max(((stone.boundary.distance(Point(x, y)), x, y) for x in [skate.x + i for i in range(-25, 26)] for y in [skate.y + i for i in range(-25, 26)] if stone.contains(Point(x, y))))
cen = lambda i: [round(v, 1) for v in Polygon(pts(i)).centroid.coords[0]]
rim = pts(STEPS) + pts(STAGE); cx, cy = [(min(p[d] for p in rim) + max(p[d] for p in rim)) / 2 for d in (0, 1)]
arc = [round(cx, 2), round(cy, 2), 11.6, 21.7, -1.885, 1.257]               # the steps of the theatre: middle, inner and outer radius, from and to angle
D = dict(edge=ring(park.exterior.simplify(1.5).coords), ground=shape(ground.simplify(.2)), lawn=shape(lawn), lots=shape(MultiPolygon(lots).simplify(.15)), sand=shape(poly(SAND).simplify(.1)), golf=rect(GOLF), stage=shape(poly(STAGE).simplify(.1)),
    soccer=[rect(i) for i in SOCCER], court=[rect(i) for i in COURT], cages=[ring(pts(i)) for i in CAGES], mesh=[ring(pts(i) + [(0, 0)]) for i in FENCE], wall=[ring(pts(i) + [(0, 0)]) for i in WALL], climb=rect(1360563586), wc=[cen(i) for i in WC], jets=cen(1270899238), pool=rect(POOL), round=cen(1270899239),
    small=[[round(v, 1) for v in node(i)] for i in (11866300196, 11866300197, 11866300198)], skate=[round(best[1], 1), round(best[2], 1), round(best[0], 1)], skate2=[round(v, 1) for v in node(11802172603)],
    arc=arc, hedge=rows(hedge), lamp=rows(lamp), bench=rows(bench), olive=rows(olive), palm=rows(palm), ave=rows(ave), avep=rows(avep), fence=rows(fence))
out = '// Made by build/park.py from OpenStreetMap (ODbL): decimetres east and north of AT. Hedges, lamps, benches, olives and palms are placed by rule along the mapped paths.\nexport const AT = %s;\nexport const PLAN = %s;\n' % (json.dumps(AT), json.dumps(D, separators=(',', ':')))
open('web/js/park-plan.js', 'w').write(out)
rough = [[round(x), round(y)] for x, y in park.exterior.simplify(4).coords][:-1]
open('web/js/park-far.js', 'w').write('''// Made by build/park.py: a rough outline of Hassan II Park for streets.js, which draws no paving, kerbs or cars inside it. The park itself is park.js.
import { toLocal } from './geo.js';
const AT = %s, P = %s;
let at; export const parkSite = () => at ||= P.map(([x, y]) => { const [a, b] = toLocal(...AT); return [x + a, y + b]; });
export const inPark = (x, y) => { const p = parkSite(); let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
''' % (json.dumps(AT), json.dumps(rough, separators=(',', ':'))))
print(len(out), {a: (len(b) if isinstance(b, list) else b) for a, b in D.items()}, 'lawn', round(lawn.area), 'park', round(park.area), 'hedge m', round(sum(h[3] for h in hedge)), 'lamps', len(lamp), 'benches', len(bench), 'olives', len(olive), 'palms', len(palm), 'avenue trees', len(ave), len(avep), 'fence', len(fence), D['skate'], D['soccer'], D['court'], D['climb'], D['pool'])
if len(sys.argv) > 2:
    from PIL import Image, ImageDraw
    S = 1.6; x0, y0, x1, y1 = ground.union(unary_union(lots)).bounds; im = Image.new('RGB', (int((x1 - x0) * S) + 20, int((y1 - y0) * S) + 20), 'white'); d = ImageDraw.Draw(im); P = lambda c: [((x - x0) * S + 10, (y1 - y) * S + 10) for x, y in c]
    for g, c in ((ground, '#d9ccb0'), (MultiPolygon(lots), '#888'), (lawn, '#7fae5a'), (special, '#c98')):
        for p in parts(g):
            d.polygon(P(p.exterior.coords), fill=c)
            for r in p.interiors: d.polygon(P(r.coords), fill='#d9ccb0')
    for l, c, r in ((olive, '#264', 3), (palm, '#a50', 3), (ave, '#f00', 3), (avep, '#f80', 3), (lamp, '#00f', 2), (bench, '#f0f', 2), (hedge, '#040', 1)):
        for h in l: a, b = P([h[:2]])[0]; d.ellipse([a - r, b - r, a + r, b + r], fill=c)
    im.save(sys.argv[2])
