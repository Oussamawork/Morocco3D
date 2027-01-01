"""What stands on the ground round the hospitals: lamps and benches along the mapped paths, trees and shrubs on the lawns, a railing along the plot, barriers and bus shelters where OpenStreetMap has them, a few ambulances.
  python3 build/things.py OSMDIR [STREETSDIR]        writes web/js/hospitals-things.js
Paths, drives, barriers, bus stops and the older hospitals' plots: OpenStreetMap (ODbL). Lamps, benches, trees, shrubs, railings and ambulances are drawn in, not mapped."""
import glob, json, math, os, random, sys
from shapely import STRtree, prepare
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import linemerge, unary_union
HERE = os.path.dirname(os.path.abspath(__file__)); TILES = sys.argv[2] if len(sys.argv) > 2 else HERE + '/../web/streets'
R = 6378137 * math.pi; mercY = lambda la: math.log(math.tan(math.pi / 4 + la * math.pi / 360)) / math.pi * R
OX, OY, S = -6.83 / 180 * R, mercY(34.022), math.cos(math.radians(34.022)); loc = lambda lo, la: ((lo / 180 * R - OX) * S, (mercY(la) - OY) * S)
N, W = {}, {}
for f in glob.glob(sys.argv[1] + '/c_*.json'):
    for e in json.load(open(f))['elements']:
        if e['type'] == 'node': e['p'] = loc(e['lon'], e['lat']); N[e['id']] = e
        elif e['type'] == 'way': W[e['id']] = e
pts = lambda w: [N[n]['p'] for n in w['nodes'] if n in N]
src = open(HERE + '/streets.py').read(); site = None
exec(src[src.index('def site('):src.index('\n', src.index('def site('))]); i = src.index('CAMPUS = ['); lots = []; exec(src[i:src.index('\nPLOTS', i)])        # the same plots as in streets.py
i = src.index('    site(-6.85147'); PADS = unary_union(eval('[' + src[i:src.index('\n', i)].strip()[:-2] + ']')).buffer(1.5)   # the models level the ground there
plot = lambda *ids: unary_union([Polygon(pts(W[i])).buffer(0) for i in ids])
# outline, railing, how many trees per 100 square metres of lawn
ZONES = {'ibnsina': (CAMPUS[0], 1, .55), 'hm6': (unary_union(CAMPUS[1:3]), 1, .5), 'zaid': (plot(289025339), 1, .6), 'enfants': (plot(171435526, 171435524), 1, .5), 'specialites': (plot(789176305), 1, .5), 'moulayyoussef': (plot(1104464770), 1, .35)}
BUILT = [Polygon(pts(w)).buffer(0) for w in W.values() if (w.get('tags') or {}).get('building') and len(pts(w)) > 3]; BT = STRtree(BUILT)
ROADS = [(LineString(pts(w)), w['tags']) for w in W.values() if (w.get('tags') or {}).get('highway') and len(pts(w)) > 1 and not w['tags'].get('tunnel') and w['tags'].get('layer', '0') == '0' and w['tags'].get('footway') != 'crossing']; RT = STRtree([r[0] for r in ROADS])
FOOT = ('footway', 'path', 'pedestrian'); SMALL = ('service',)
def ground(zone):
    kinds = {}
    x0, y0, x1, y1 = zone.bounds
    for i in range(math.floor(x0 / 320), math.floor(x1 / 320) + 1):
        for j in range(math.floor(y0 / 320), math.floor(y1 / 320) + 1):
            f = f'{TILES}/{i}_{j}.json'
            if not os.path.exists(f): print('no square', i, j); continue
            for k, a, dx, dy, di in json.load(open(f))['g']:
                X, Y, x, y = [], [], 0, 0
                for a_, b_ in zip(dx, dy): x += a_; y += b_; X.append(x * .02 + i * 320); Y.append(y * .02 + j * 320)
                q = 0; T = []
                for s in di: q += s; T.append((X[q], Y[q]))
                kinds.setdefault(k, []).extend(Polygon(T[t:t + 3]).buffer(.03) for t in range(0, len(T), 3))
    return lambda *ks: unary_union([g for k in ks for g in kinds.get(k, [])]).intersection(zone.buffer(12))
def along(L, step, start):
    s = start
    while s < L.length:
        p, a, b = L.interpolate(s), L.interpolate(max(0, s - .5)), L.interpolate(min(L.length, s + .5)); d = math.dist(a.coords[0], b.coords[0]) or 1; yield p.x, p.y, (b.x - a.x) / d, (b.y - a.y) / d; s += step
out = {}
for name, (zone, rail, dense) in ZONES.items():
    rnd = random.Random(name); g = ground(zone); road, lawn, hard = g(0).buffer(.05), g(3), g(2, 4); bld = unary_union([BUILT[i] for i in BT.query(zone.buffer(20), 'intersects')]); inside = zone.difference(bld.buffer(1.2)).difference(road).difference(PADS)
    road = road.difference(PADS); lines = [ROADS[i] for i in RT.query(zone, 'intersects')]; foot = [l.intersection(zone) for l, t in lines if t['highway'] in FOOT]; drives = [(l.intersection(zone), t) for l, t in lines if t['highway'] not in FOOT + ('steps', 'construction', 'corridor', 'elevator')]
    parts = lambda l: [q for q in getattr(l, 'geoms', [l]) if q.geom_type == 'LineString' and q.length > 4]; foot = [q for l in foot for q in parts(l)]; ways = unary_union(foot).buffer(1.9) if foot else Polygon(); everything = unary_union([road, hard, lawn])
    lamps, benches, trees, shrubs, cars, rails, bars, stops = [], [], [], [], [], [], [], []; near = lambda L, x, y, d: any(abs(a[0] - x) < d and math.dist(a[:2], (x, y)) < d for a in L)
    for q in foot:
        for k, (x, y, u, v) in enumerate(along(q, 20, 6)):
            s = 2.1 if k % 2 else -2.1; p = (x - v * s, y + u * s)
            if inside.contains(Point(p)) and not near(lamps, *p, 15): lamps.append((*p, math.atan2(v, u) + (-math.pi / 2 if s > 0 else math.pi / 2)))
        for k, (x, y, u, v) in enumerate(along(q, 23, 13)):
            s = -2.2 if k % 2 else 2.2; p = (x - v * s, y + u * s)
            if lawn.buffer(.3).contains(Point(p)) and not near(lamps, *p, 2) and not near(benches, *p, 14): benches.append((*p, math.atan2(-v * -s, u * -s) ))
        for k, (x, y, u, v) in enumerate(along(q, 10.5, 4)):       # rows of trees beside the paths
            for s in (-4.6, 4.6):
                p = (x - v * s, y + u * s)
                if rnd.random() < .6 and lawn.contains(Point(p).buffer(1.4)) and not ways.contains(Point(p)) and not near(trees, *p, 7) and not near(lamps, *p, 2.5): trees.append((*p, 5 + rnd.random() * 2.5, 1 if name in ('ibnsina', 'zaid') and rnd.random() < .5 else 0))
    for l, t in drives:
        if t['highway'] not in SMALL + ('unclassified', 'residential'): continue
        for q in parts(l):
            for k, (x, y, u, v) in enumerate(along(q, 26, 9)):
                for s in (1, -1) if k % 2 else (-1, 1):
                    o = next((o for o in (2.4, 3, 3.6, 4.2, 5, 6) if not road.contains(Point(x - v * s * o, y + u * s * o))), None)
                    if o is None: continue
                    o += .7; p = (x - v * s * o, y + u * s * o)
                    if inside.contains(Point(p)) and not near(lamps, *p, 17): lamps.append((*p, math.atan2(v, u) + (-math.pi / 2 if s > 0 else math.pi / 2))); break
    a = lawn.buffer(-1.8).difference(bld.buffer(3.5)).difference(ways.buffer(1)).intersection(zone); want = a.area / 100 * dense; x0, y0, x1, y1 = zone.bounds; prepare(a)
    for _ in range(40000):
        if len(trees) >= want: break
        p = (rnd.uniform(x0, x1), rnd.uniform(y0, y1))
        if a.contains(Point(p)) and not near(trees, *p, 6.2) and not near(lamps, *p, 2.5): k = rnd.random(); trees.append((*p, 4.5 + 5 * rnd.random(), 3 if k < .1 else 2 if k < .3 else 1 if k < .42 and name == 'ibnsina' else 0))
    a = lawn.buffer(-.7).difference(ways).intersection(zone); b = a.intersection(unary_union([ways.buffer(1.6), hard.buffer(2)])); prepare(b); want = min(260, b.area / 14)
    for _ in range(40000):                                         # low shrubs in groups beside the paths
        if len(shrubs) >= want: break
        x, y = rnd.uniform(x0, x1), rnd.uniform(y0, y1)
        if not b.contains(Point(x, y)) or near(shrubs, x, y, 7): continue
        d = rnd.random() * 6; kind = rnd.randrange(4); shrubs += [(q[0], q[1], .45 + rnd.random() * .35, kind) for q in [(x + math.cos(d) * .95 * n, y + math.sin(d) * .95 * n) for n in range(-2, 3)] if a.contains(Point(q)) and not near(benches, *q, 1.6)]
    if rail:
        public = [(l, t) for l, t in lines if t['highway'] not in FOOT + SMALL + ('steps', 'construction')]; cut = unary_union([road.intersection(l.buffer(9)) for l, t in public] + [l.buffer(4) for l, t in public]).buffer(3.1)
        rim = zone.buffer(-.8).difference(cut).buffer(-2).buffer(2); gaps = unary_union([PADS] + [l.buffer(4.4) for l, t in lines if t['highway'] in SMALL] + [l.buffer(1.9) for l in foot] + [bld.buffer(.6), road.buffer(.4)])
        edges = [Polygon(q.exterior) for q in getattr(rim, 'geoms', [rim]) if q.area > 900]
        for q in edges:
            l = q.exterior.simplify(.7).difference(gaps).intersection(everything if name in ('ibnsina', 'hm6') else zone.buffer(5)); l = linemerge(l) if l.geom_type == 'MultiLineString' else l
            rails += [[round(c * 10) for p in k.coords for c in p] for k in getattr(l, 'geoms', [l]) if k.geom_type == 'LineString' and k.length > 5]
    lot = []
    for l, t in drives:                                            # an ambulance or two beside a wall of the hospital
        if t['highway'] != 'service': continue
        for q in parts(l): lot += [(x - v * 1.1, y + u * 1.1, math.atan2(v, u)) for x, y, u, v in along(q, 9, 8) if not PADS.contains(Point(x, y)) and 4 < bld.distance(Point(x, y)) < 14 and road.contains(Point(x - v * 1.1, y + u * 1.1).buffer(1.1))]
    rnd.shuffle(lot)
    for p in lot:
        if len(cars) < 3 and not near(cars, *p[:2], 45): cars.append(p)
    for n in N.values():
        t = n.get('tags') or {}; p = Point(n['p'])
        if zone.distance(p) > (45 if t.get('highway') == 'bus_stop' else 3): continue
        if t.get('highway') == 'bus_stop' or t.get('barrier') in ('lift_gate', 'gate'):
            big = t.get('highway') == 'bus_stop'; l = min((l for l, h in ROADS if h['highway'] not in FOOT and (not big or h['highway'] not in SMALL)), key=lambda l: l.distance(p)); s = l.project(p); a, b = l.interpolate(max(0, s - .5)), l.interpolate(min(l.length, s + .5)); c = l.interpolate(s); u, v = b.x - a.x, b.y - a.y; d = math.hypot(u, v) or 1; u /= d; v /= d
            if not big:
                if l.distance(p) < 3: bars.append((c.x, c.y, math.atan2(v, u), 1 if t['barrier'] == 'gate' else 0))
                continue
            k = 1 if (p.x - c.x) * -v + (p.y - c.y) * u > 0 else -1; o = l.distance(p)
            while o < 14 and road.union(unary_union([r[0].buffer(3) for r in ROADS if r[0].distance(p) < 20 and r[1]['highway'] not in FOOT])).intersects(Point(c.x - v * k * o, c.y + u * k * o).buffer(1.3)): o += .4
            if not near(stops, c.x - v * k * o, c.y + u * k * o, 9): stops.append((c.x - v * k * o, c.y + u * k * o, math.atan2(v, u) + (math.pi if k > 0 else 0)))
    high = []
    if name == 'ibnsina':                                          # the levelled lawn of the model, outside its ring road
        rim = Polygon([(-15.6, -22.8), (-18, -32), (-13.6, -43.4), (-1.8, -51.5), (16.9, -53.5), (44.8, -48.4), (69.6, -33.9), (86.1, -18.2), (102.2, 1.7), (109.7, 25.5), (116, 50), (117.2, 70), (117, 134), (-53, 134)]).convex_hull.buffer(25); bed_ = Polygon([(-52, -24), (-34, -68), (20, -81), (83, -69), (138, -34), (169, 21), (173, 135), (-52, 135)]).difference(rim); ox, oy = loc(-6.85147, 33.98295); co, si = math.cos(2.3265), math.sin(2.3265)
        for _ in range(9000):
            u, v = rnd.uniform(-60, 175), rnd.uniform(-84, 140); x, y = ox + u * co - v * si, oy + u * si + v * co
            if len(high) < 46 and bed_.contains(Point(u, v).buffer(1)) and not near(high, x, y, 7.5): high.append((x, y, 4.5 + 3.5 * rnd.random(), 1 if rnd.random() < .25 else 0))
    pack = lambda L: [round(v * 10) if i < 2 else round(v * 100) if i == 2 else v for e in L for i, v in enumerate(e)]
    out[name] = dict(lamps=pack(lamps), benches=pack(benches), trees=pack(trees), high=pack(high), shrubs=pack(shrubs), cars=pack(cars), rails=rails, bars=pack(bars), stops=pack(stops)); print(name, {k: len(v) // (3 if k in ('lamps', 'benches', 'cars', 'stops') else 4 if k != 'rails' else 1) for k, v in out[name].items()}, 'lawn', round(lawn.area))
open(HERE + '/../web/js/hospitals-things.js', 'w').write('// Made by build/things.py: lamps, benches, trees, shrubs, railings, barriers, bus shelters and ambulances round the hospitals. Numbers: tenths of a metre east and north of the map\'s zero, hundredths of a radian or metre.\n// Paths, drives, barriers and bus stops: OpenStreetMap contributors, ODbL. The rest is drawn in.\nexport const THINGS = ' + json.dumps(out, separators=(',', ':')) + ';\n')
