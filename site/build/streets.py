"""Streets for the close-up: road, pavement, kerbs, markings, crossings, parked cars, from OpenStreetMap data (build/osmpull.py) and the map's own houses.
  python3 build/streets.py OSMDIR        writes web/streets/*.json, one file per 320 m square, plus web/streets/index.json
Positions are metres east and north of the map's origin. Widths come from the number of lanes and from the mapped pavements beside a road; parked cars, shop fronts and markings are drawn in, not mapped."""
import zlib, collections, glob, gzip, json, math, multiprocessing, os, random, struct, sys
import mapbox_earcut, numpy as np
from shapely import STRtree, box, prepare
from shapely.geometry import LineString, Point, Polygon
from shapely.geometry.polygon import orient
from shapely.ops import linemerge, unary_union
HERE = os.path.dirname(os.path.abspath(__file__)); WEB = os.path.join(HERE, '../web'); OUT = os.environ.get('OUT') or os.path.join(WEB, 'streets')
R = 6378137 * math.pi; mercY = lambda la: math.log(math.tan(math.pi / 4 + la * math.pi / 360)) / math.pi * R
OX, OY, S = -6.83 / 180 * R, mercY(34.022), math.cos(math.radians(34.022)); loc = lambda lo, la: ((lo / 180 * R - OX) * S, (mercY(la) - OY) * S)
TILE, CELL, UNIT = 320, 8, .02
sys.path.insert(0, HERE); from osmpull import AREAS

# --- input
N, W, REL = {}, {}, {}
for f in glob.glob(sys.argv[1] + '/c_*.json'):
    for e in json.load(open(f))['elements']: {'node': N, 'way': W, 'relation': REL}[e['type']][e['id']] = e
for n in N.values(): n['p'] = loc(n['lon'], n['lat'])
area = unary_union([box(*loc(a, b), *loc(c, d)) for a, b, c, d in AREAS]).buffer(-3)
def houses():
    ix = json.load(open(WEB + '/packs/index.json'))['b3']; packs = {}; out = []
    for t, k in ix['t'].items():
        name = f"{WEB}/packs/b3-{ix['k'][k]}.bin"
        if name not in packs: b = open(name, 'rb').read(); h, = struct.unpack('<I', b[:4]); packs[name] = b, json.loads(b[4:4 + h]), 4 + h
        b, idx, o = packs[name]; d = gzip.decompress(b[o + idx[t][0]:o + sum(idx[t])]); nB, nQ, nV, nJ = struct.unpack('<4I', d[:16]); org = struct.unpack('<2f', d[20:28])
        B = np.frombuffer(d, '<i2', nB * 5, 28).reshape(-1, 5); p = 28 + nB * 10; Q = np.frombuffer(d, '<u2', nQ, p); V = np.frombuffer(d, '<i2', nV * 2, p + nQ * 2).reshape(-1, 2) / 10 + org; q = v = 0
        for r in B[:, 0]:
            rings = []
            for _ in range(r): rings.append(V[v:v + Q[q]]); v += Q[q]; q += 1
            if len(rings[0]) > 2 and area.distance(Point(rings[0][0])) < 60: out.append(Polygon(rings[0], [x for x in rings[1:] if len(x) > 2]).buffer(0))
    return out
HOUSES = houses()
# plain boxes that malls.js takes away and that leave no house behind: pool pavilions at the Ritz-Carlton, the fountain and the awnings at the Sofitel, the small box before the Story hotel
GONE = [(x + a, y + b) for (x, y), l in [(loc(-6.8437, 33.9188), [(255.2, 36.2), (245.6, 76.4), (256.6, 50.7)]), (loc(-6.8374, 33.9904), [(-13.9, 73.1), (27.8, -14.4), (29.6, -18.2), (31.4, -22)]), (loc(-6.8940, 33.9812), [(-204.5, -73.4)])] for a, b in l]
HOUSES = [h for h in HOUSES if not any(math.hypot(h.centroid.x - a, h.centroid.y - b) < 2.5 for a, b in GONE)]; BT = STRtree(HOUSES); print('houses', len(HOUSES))
at = lambda x, y, *pts: Polygon([(x + a, y + b) for a, b in pts])
# the detailed monuments bring their own ground
hx, hy = loc(-6.82279, 34.02414); sx, sy = loc(-6.88907, 33.95979); tx, ty = loc(-6.81505, 34.02553); cx, cy = loc(-6.8216, 34.0062)
# the stadiums bring only the ground right round them; the roads, lawns and car parks between them come from the map. east and north of each pitch, as in web/js/stades-far.js and stadium-site.js
def egg(x, y, a, b, n, turn, more=0): return Polygon([(x + (u * math.cos(turn) + v * math.sin(turn)), y + u * math.sin(turn) - v * math.cos(turn)) for k in range(90) for t in [k / 45 * math.pi] for r in [((abs(math.cos(t)) / a) ** n + (abs(math.sin(t)) / b) ** n) ** (-1 / n) + more] for u, v in [(math.cos(t) * r, math.sin(t) * r)]])
mx, my = loc(-6.823835, 33.975845); ax_, ay_ = loc(-6.84501, 34.005263)
STADES = [at(mx, my, (-119, 71), (20, 89.5), (97, 100), (124, -54), (80, -71), (50, -79), (0, -93), (-40, -104.5), (-84, -117), (-96, -110), (-99.5, -95), (-103.5, -74), (-111.5, -18), (-115.5, 10)),
    at(ax_, ay_, (-96, 57), (-74, 74), (-48, 82.5), (-30, 83.5), (-12, 85), (14, 91), (33, 103), (36, 79), (45, 71), (72, 65), (107, 54), (99, 25), (95, 5), (89, -15), (68, -104), (0, -88), (-60, -75), (-92, -67), (-95, -40), (-95, -10), (-98, 8), (-92, 32), (-84, 42)),
    egg(sx, sy, 154, 133, 2.45, .24 + math.pi / 2, 14), egg(sx - 196, sy - 297, 134, 110, 2, math.pi / 2 + .27), at(sx, sy, (159, 345), (253, 306), (213, 211), (120, 250)), egg(sx + 265, sy + 390, 64, 46, 2, 2.6)]
# the paved ground of the sports complex round Prince Moulay Abdellah Stadium, inside its fence; its car park and wood
COMPLEX = at(sx, sy, (45, 262), (100, 390), (119, 442), (136, 500), (158, 560), (168, 600), (190, 600), (186, 506), (256, 510), (252, 484), (270, 468), (300, 475), (345, 470), (368, 400), (358, 330), (322, 228), (280, 130), (249, 60), (234, 26), (206, -42), (188, -79), (159, -125), (143, -148), (83, -232), (62, -261), (34, -303), (13, -333), (-31, -396), (-87, -468), (-120, -484), (-166, -494), (-295, -398), (-422, -297), (-458, -288), (-430, -255), (-391, -205), (-420, -232), (-475, -300), (-527, -314), (-540, -295), (-450, -160), (-380, -75), (-310, 0), (-232, 75), (-131, 160), (-30, 228), (22, 262))
# the ground between Al Medina Stadium, the Ibn Yassine hall and the streets round them
MEDINA_ = at(ax_, ay_, (-165, 25), (-135, 50), (-100, 85), (-75, 92), (30, 112), (112, 92), (125, 50), (75, -118), (0, -101), (-100, -73), (-152, -52))
KEEP = [at(hx, hy, (-69.7, -18.3), (57.7, 43.2), (164.6, -177.9), (37.2, -239.4)), *STADES,
    Polygon([loc(*p) for p in [(-6.8372, 34.0318), (-6.8352, 34.0293), (-6.8325, 34.0312), (-6.8345, 34.0345), (-6.8375, 34.0340)]]), at(tx, ty, (-216, 32), (-215, 34), (-215, 36), (-220, 41), (-220, 42), (-182, 48), (-135, 51), (-119, 61), (-96, 77), (-81, 84), (-43, 79), (-6, 66), (35, 58), (56, 56), (85, 25), (150, -16), (161, -24), (169, -32), (175, -40), (184, -55), (186, -63), (189, -76), (189, -82), (188, -87), (186, -91), (183, -93), (176, -95), (165, -94), (123, -89), (121, -90), (121, -92), (122, -94), (150, -107), (149, -108), (54, -95), (-25, -73), (-51, -55), (-79, -34), (-82, -31), (-83, -30), (-85, -30), (-89, -35), (-98, -41), (-107, -47), (-113, -51), (-119, -51), (-135, -41), (-147, -29), (-143, -22), (-121, -12), (-120, -10), (-121, -7), (-124, -7), (-147, 16), (-160, 18), (-197, 18), (-207, 28), (-212, 28)), Point(cx, cy + 90).buffer(215)]
KEEP.append(at(*loc(-6.8712, 33.958), (-49, 103), (-49, 71), (-80, 47), (-83, 28), (-45, -5), (-43, -33), (-4, -30), (11, -29), (5, -120), (15, -126), (42, -136), (134, -31), (108, -8), (67, 18), (59, 38)))   # the tower of Maroc Telecom with its square
# the central market, the Moulay Slimane Mosque and the Great Mosque of Rabat (OpenStreetMap ways 687030169, 454379475, 454380267)
OWN = [Polygon([loc(*p) for p in l]) for l in (
    [(-6.839259, 34.022487), (-6.839075, 34.022120), (-6.838259, 34.022402), (-6.838443, 34.022769)],
    [(-6.837075, 34.023520), (-6.837249, 34.023294), (-6.837474, 34.023421), (-6.837542, 34.023534), (-6.837247, 34.023731)],
    [(-6.833637, 34.025526), (-6.833495, 34.025636), (-6.833273, 34.025818), (-6.833417, 34.025955), (-6.833557, 34.026078), (-6.833565, 34.026078), (-6.833609, 34.026050), (-6.833661, 34.026013), (-6.833876, 34.025868)])]
SHOPS = unary_union([g.buffer(1.7) for g in OWN])   # they bring the shops along their walls too
OWN = unary_union(OWN); KEEP_ = unary_union([*KEEP, OWN])
# the police headquarters with the streets round it (police-far.js), the two university hospitals (hospitals-far.js): metres in each model's own frame
def site(lo, la, turn, dv, pts): x, y = loc(lo, la); c, s = math.cos(turn), math.sin(turn); return Polygon([(x + u * c - (v - dv) * s, y + u * s + (v - dv) * c) for u, v in pts])
KEEP_ = unary_union([KEEP_, site(-6.85089, 33.95143, .2115, 70, [(181, 226), (165, 232), (130, 250), (48, 240), (-23, 224), (-133, 198), (-172, 190), (-169, -470), (-156, -490), (150, -490), (183, -480)]),
    site(-6.85147, 33.98295, 2.3265, 0, [(-60, -26), (-36, -72), (20, -84), (84, -72), (140, -36), (172, 20), (176, 140), (-62, 144)]), site(-6.856562, 33.980444, math.radians(52.2), 0, [(-92, -63), (34, -63), (34, -51), (125, -51), (125, -6), (139, -6), (139, -61), (206, -61), (206, 56), (147.5, 56), (-246.5, 59.5), (-246.5, 4), (-92, 4)])])
medina = Polygon([loc(*p) for p in [(-6.8412, 34.0222), (-6.8369, 34.02335), (-6.8325, 34.0252), (-6.8285, 34.0262), (-6.8291, 34.0272), (-6.8312, 34.0281), (-6.8338, 34.0301), (-6.8352, 34.0296), (-6.8366, 34.0291), (-6.8405, 34.0272), (-6.8436, 34.0254), (-6.8428, 34.0238)]])
sale = unary_union([Point(q[0], q[1]) for l in json.load(open(os.path.join(WEB, 'data/walls.json')))['w'] if not (l[0][0] > 380 and l[0][1] > 2500) for q in l if q[0] > 200 and q[1] > 1300]).convex_hull.buffer(-4); medina = unary_union([medina, sale])   # the old town of Salé lies inside its walls; the aqueduct, in the same list, runs far outside

line = lambda w: LineString([N[n]['p'] for n in w['nodes'] if n in N])
def poly(w): p = [N[n]['p'] for n in w['nodes'] if n in N]; return Polygon(p).buffer(0) if len(p) > 3 else Polygon()
def rings(r): L = [line(W[m['ref']]) for m in r['members'] if m['type'] == 'way' and m['ref'] in W and m.get('role') != 'inner' and len(W[m['ref']]['nodes']) > 1]; m = linemerge(L) if L else None; return unary_union([Polygon(g.coords).buffer(0) for g in getattr(m, 'geoms', [m]) if m is not None and g.is_ring]) if L else Polygon()
CAR = {'motorway': 3.6, 'trunk': 3.5, 'primary': 3.4, 'secondary': 3.3, 'tertiary': 3.3, 'motorway_link': 4.5, 'trunk_link': 4.5, 'primary_link': 4.5, 'secondary_link': 4.5, 'tertiary_link': 4.5, 'residential': 3.1, 'unclassified': 3.1, 'service': 4, 'living_street': 5}
BIG = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary'}
BATHS = {332076054, 1274935462, 1274935463, 821253914, 821253915, 1504216095}     # the pools of the Sofitel, the Ritz-Carlton and the Story hotel
cars, walks, lanes, cross, areas, green, lots, tram, POOLS = [], [], [], [], [], [], [], [], []
PITCH = [w for w in W.values() if (w.get('tags') or {}).get('leisure') == 'pitch' and (w.get('tags') or {}).get('sport') == 'soccer']
for w in W.values():
    t = w.get('tags') or {}; h = t.get('highway')
    if len(w['nodes']) < 2: continue
    if h:
        under = t.get('tunnel') == 'yes' or t.get('bridge') or t.get('layer', '0') not in ('0', '') or t.get('indoor') == 'yes' or t.get('location') == 'underground'
        if t.get('area') == 'yes' and h in ('pedestrian', 'footway', 'living_street'): areas.append(poly(w)); continue
        if under: continue
        L = line(w)
        if L.length < .5: continue
        if t.get('footway') == 'crossing' or t.get('path') == 'crossing': cross.append((L, t))
        elif medina.contains(L.centroid) and h in ('living_street', 'pedestrian', 'residential', 'footway', 'service', 'unclassified', 'path'): lanes.append((L, 1.25 if h == 'footway' else 2.5 if t.get('name') and h != 'pedestrian' else 2.1, t, w))
        elif h in CAR: cars.append([w, L, t, h])
        elif h in ('footway', 'pedestrian', 'path', 'cycleway'): walks.append((L, 3 if h == 'pedestrian' else 1.75, t))
    elif t.get('landuse') in ('grass', 'flowerbed', 'village_green') or t.get('leisure') in ('park', 'garden') or w['id'] == 1444611007 or t.get('leisure') == 'pitch' and t.get('sport') == 'soccer': green.append(poly(w))
    elif t.get('amenity') == 'parking' and t.get('parking') not in ('underground', 'multi-storey', 'rooftop'): lots.append(poly(w))
    elif t.get('railway') == 'tram' and not t.get('bridge') and t.get('tunnel') != 'yes': tram.append(line(w))
    elif t.get('amenity') == 'fountain' or t.get('leisure') == 'swimming_pool' and w['id'] in BATHS: POOLS.append(poly(w))
    elif t.get('place') == 'square': areas.append(poly(w))
areas += [COMPLEX, MEDINA_, *(poly(W[i]) for i in (279206421, 1105271839) if i in W)];   # with the square over the zoo's car park and the sports club beside Moulay El Hassan Stadium
areas.append(at(sx, sy, (-393, 207), (-355, 214), (-345, 196), (-346, 179), (-314, 143), (-292, 112), (-273, 98), (-281, 89), (-310, 111), (-355, 152), (-381, 174), (-391, 192)))   # the gravel yard in the wood, where the road ends at the sports field
# the paved triangle where two service roads branch off the stadium's inner road and end: taken for a car park, which the map does not say
lots.append(at(sx, sy, (-343, -97), (-237, -70), (-210, -77), (-194, -137), (-267, -127), (-316, -112)))
lots.append(at(sx, sy, (-412, -286), (-372, -235), (-346, -257), (-385, -310)))
for r in REL.values():
    t = r.get('tags') or {}
    if t.get('landuse') in ('grass', 'flowerbed') or t.get('leisure') in ('park', 'garden'): green.append(rings(r))
    elif t.get('highway') == 'pedestrian' or t.get('place') == 'square': areas.append(rings(r))
# the Ritz-Carlton: nobody mapped the terrace round its pools, the lawn before it and the garden court; where they end is assumed
rx, ry = loc(-6.8437, 33.9188); areas.append(at(rx, ry, (229, 24), (296, 45), (277, 110), (212, 89))); green += [at(rx, ry, *l) for l in ([(231, 12), (318, 38), (292, 120), (279, 112), (297, 45), (229, 23)], [(104, -6), (200, 24), (192, 47), (174, 41), (176, 36), (151, 32), (147, 34), (107, 21), (105, 26), (96, 23)], [(162, 168), (243, 193), (239, 207), (224, 203), (196, 192), (168, 182), (158, 179)])]
print('cars', len(cars), 'walks', len(walks), 'lanes', len(lanes), 'crossings', len(cross), 'lots', len(lots), 'green', len(green))

# Empty plots: plain earth. Mapped ones, and a few drawn by hand beside the new landmarks (PLOTS). Only building sites and some of the mapped plots get a wall, which is invented.
# Barracks, embassies and other guarded grounds keep their photo: nothing is drawn inside them. Both only in the areas added last, where no square was made before.
NEW = unary_union([box(*loc(a, b), *loc(c, d)) for a, b, c, d in AREAS[21:]])
# CAMPUS: hospital grounds as planted plots, lawn wherever nothing is mapped (metres in each model's own frame). The lawn is invented; hospitals-around.js puts trees, lamps and benches on it
CAMPUS = [site(-6.85147, 33.98295, 2.3265, 0, [(-76, -316), (-76, 262), (-20, 296), (40, 300), (246, 300), (289, -40), (300, -300)]),
    *[site(-6.856562, 33.980444, math.radians(52.2), 0, p) for p in ([(-345, -106), (-345, 58), (-262, 84), (300, 84), (300, -104), (232, -112), (200, -98), (-80, -76), (-178, -102)], [(-352, -112), (-190, -109), (-130, -88), (-60, -82), (190, -106), (228, -118), (210, -185), (215, -214), (210, -248), (158, -238), (-362, -200)])]]     # the second one lies across the street, on the old racecourse's edge
# the plots of Cheikh Zaid, Souissi maternity and the children's hospital, the Hôpital des Spécialités and Moulay Youssef: their outlines are mapped; east and north of the hospital's point, in metres
CAMPUS += [site(lo, la, 0, 0, p) for lo, la, p in ((-6.869488, 33.977362, [(-18, -158), (-41, -145), (-53, -139), (-91, -126), (-102, -148), (-164, -101), (-167, -92), (-170, -81), (-111, 41), (-45, 183), (131, 41), (112, 22), (114, 9)]), (-6.858008, 33.982025, [(-79, -23), (-28, 40), (-13, 28), (16, 65), (77, 17), (31, -40), (15, -34), (-3, -57), (-13, -50), (-25, -66)]),
    (-6.854621, 33.9865, [(29, 121), (-75, -10), (-91, -27), (64, -131), (154, -12), (132, 38)]), (-6.854621, 33.9865, [(25, 123), (-74, 203), (-171, 88), (-102, 36), (-119, 13), (-80, -17), (-51, 22)]), (-6.862883, 34.011274, [(272, -139), (126, -18), (49, 42), (-4, 81), (-22, 93), (-26, 88), (-43, 67), (-72, 44), (-105, 22), (-84, -2), (1, -98), (32, -141), (56, -149), (160, -194), (206, -225)]))]
# car parks that are mapped as a point only, at Cheikh Zaid: their edges follow the drives round them
LOTS_ = [site(-6.869488, 33.977362, 0, 0, p) for p in ([(16, -60), (28, -65), (46, -69), (66, -37), (46, -28), (38, -16)], [(53, -14), (88, -9), (104, 20), (79, 36)], [(-28, 158), (62, 89), (93, 65), (114, 47), (110, 38), (68, 68), (28, 97), (-34, 138)])]; lots += LOTS_
PLOTS = [[(-6.85432, 33.95189), (-6.85292, 33.95209), (-6.85274, 33.95127), (-6.8525, 33.95027), (-6.85227, 33.94918), (-6.85204, 33.9481), (-6.85432, 33.9481)], [(-6.84937, 33.9529), (-6.84732, 33.9529), (-6.84751, 33.95251), (-6.84788, 33.95205), (-6.84909, 33.95189)]]     # across the streets west and east of the police headquarters
# the Story hotel: forecourt towards the avenue, terrace round the pool and the lawn beyond it, assumed like the Ritz-Carlton's
sx_, sy_ = loc(-6.8940, 33.9812); areas += [at(sx_, sy_, (-190, -108), (-164, -58), (-170, -28), (-198, -28), (-216, -60), (-223, -106)), at(sx_, sy_, (-238, -54), (-286, -32), (-290, -44), (-262, -76), (-236, -98), (-221, -102))]; green.append(at(sx_, sy_, (-286, -32), (-297, -28), (-299, -50), (-268, -84), (-238, -108), (-221, -112), (-221, -102), (-236, -98), (-262, -76), (-290, -44)))
green += [at(rx, ry, (100, 60), (183, 108), (231, 123), (225, 142), (184, 130), (181, 138), (165, 133), (158, 151), (160, 158), (170, 165), (165, 176), (130, 174), (109, 161), (77, 135), (68, 121), (72, 112), (84, 84), (84, 62)), at(*loc(-6.8374, 33.9904), (14, 92), (34, 91), (60, 82), (72, 82), (84, 86), (80, 100), (20, 101))]      # the Ritz-Carlton's front garden and a strip at the Sofitel's drive, likewise
areas.append(at(*loc(-6.8374, 33.9904), (74, -5), (110, 14), (122, 4), (116, -14), (94, -34), (82, -22)))      # the yard between the Sofitel and the building east of it
VILLAS = unary_union([box(*loc(a, b), *loc(c, d)) for a, b, c, d in [(-6.876, 33.944, -6.845, 33.970), (-6.864, 33.977, -6.838, 33.988), (-6.8326, 33.9657, -6.82815, 33.96955)]])      # Hay Riad, Souissi and round Mega Mall
# Where large blocks that nobody mapped get lawn inside a paved edge instead of one bare slab: Al Irfane, Al Kamra, Rue Hassan Ben Chekroun, Rue Ibn Battouta. Courts for tennis and the like get clay there.
YARDS = unary_union([NEW_ for NEW_ in [box(*loc(a, b), *loc(c, d)) for a, b, c, d in AREAS[42:54] + [(-6.8545, 33.9962, -6.8475, 34.0012), (-6.8415, 34.0055, -6.8365, 34.0100)]]])
# Nouzhat Hassan Garden as its model draws it (INSIDE in web/js/nouzhat-far.js): the gaps between its edge and the streets are closed, with grass inside a paved edge where there is room
NOUZHAT = (lambda x, y: Polygon([(x + a, y + b) for a, b in [[111.1, 117.4], [128.7, 78.2], [184.2, 102.3], [202.5, 55.2], [227.3, 63.2], [265.7, 88.3], [324, 3.6], [319, -4.5], [316.5, -47.5], [216.9, -114.3], [202, -110], [180, -118], [171.5, -130.2], [171.1, -145.1], [61.7, -218.5], [49.4, -216.9], [36.1, -200.7], [20.3, -176.1], [31.1, -159.6], [61.6, -144.1], [59.1, -125.2], [53.3, -115.2], [-12.3, -55.7], [-94.4, -.8], [-94.8, 29.5]]]))(*loc(-6.83535, 34.02236))
COURTS = [poly(w) for w in W.values() if (w.get('tags') or {}).get('leisure') == 'pitch' and ((w['tags'].get('surface') in ('clay', 'hard', 'acrylic', 'concrete', 'asphalt')) or w['tags'].get('sport') in ('tennis', 'basketball', 'handball', 'volleyball', 'padel'))]
VAC, SHUT = [], []
def ragged(l):
    """a plot drawn by hand, its long straight sides bent inwards by up to 18 m, as open ground ends"""
    p = [loc(*q) for q in l]; rnd = random.Random(len(l)); out = []; c = Polygon(p).centroid
    for a, b in zip(p, p[1:] + p[:1]):
        n = max(1, round(math.dist(a, b) / 22))
        for i in range(n): x, y = a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n; d = math.dist((x, y), (c.x, c.y)) or 1; k = rnd.random() * 18 / d; out.append((x + (c.x - x) * k, y + (c.y - y) * k))
    return Polygon(out).buffer(0).buffer(-4).buffer(8).buffer(-4)
for w in W.values():
    t = w.get('tags') or {}
    if t.get('landuse') in ('brownfield', 'greenfield', 'construction'): VAC.append((poly(w), t['landuse'] == 'construction' or t['landuse'] == 'brownfield' and w['id'] % 2 == 0))
    if t.get('landuse') == 'military' or t.get('amenity') == 'prison' or 'Royal Guard' in t.get('name', '') or t.get('amenity') == 'police' and 'building' not in t or t.get('diplomatic') and 'building' not in t: SHUT.append(poly(w))
VAC = [(g.intersection(NEW), f) for g, f in VAC + [(ragged(l), False) for l in PLOTS] if g.intersects(NEW)]; KEEP_ = unary_union([KEEP_, unary_union(SHUT).intersection(NEW)])
# round Hassan II Park: the park and its car parks are drawn by web/js/park.js; the grounds behind the old wall (way 592220904) are private and keep their photo; the strip before that wall becomes grass
PARK_ = [poly(W[i]).buffer(-1) for i in (1278085349, 704602224, 704602199, 704602215) if i in W]
WALL_ = [loc(*p) for p in [(-6.83594, 33.99893), (-6.8355, 33.99929), (-6.83308, 34.00115), (-6.83227, 34.00175), (-6.83186, 34.00213), (-6.83141, 34.00244), (-6.83065, 34.0031), (-6.83015, 34.00344), (-6.82939, 34.00411)]]
PARK_ = unary_union([*PARK_, Polygon([*WALL_, loc(-6.8385, 34.00411), loc(-6.8385, 33.99893)]).buffer(-4)]); KEEP_ = unary_union([KEEP_, PARK_])
if 411814349 in W and 731210534 in W:
    ave_ = linemerge([line(W[i]) for i in (731210534, 411814349)]); wl_ = LineString(WALL_); a_, b_ = sorted(ave_.project(Point(p)) for p in (WALL_[0], WALL_[-1]))
    near_wall = [ave_.interpolate(a_ + (b_ - a_) * k / 60) for k in range(61)]; near_wall.sort(key=lambda p: -wl_.project(p))
    green.append(unary_union([Polygon([*WALL_, *[(p.x, p.y) for p in near_wall]]).buffer(0), wl_.buffer(4, cap_style='flat')]).difference(ave_.buffer(6.4)).difference(PARK_).buffer(-1).buffer(1))
print('empty plots', len(VAC), 'left alone', len(SHUT))

# --- how wide each road is: lanes, but never over a mapped pavement or into a house
sideT = STRtree([w[0] for w in walks]); TWIN = [c for c in cars if c[3] in BIG or c[3] in ('trunk_link', 'primary_link')]; twinT = STRtree([c[1] for c in TWIN])
def halfway(w, L):
    """half the distance to a carriageway that runs beside this one, less half a narrow strip between them"""
    out = []
    for s in np.arange(5, L.length, 15):
        p = L.interpolate(s); q = L.interpolate(min(L.length, s + .5)); o = L.interpolate(s - .5); dx, dy = q.x - o.x, q.y - o.y; l = math.hypot(dx, dy) or 1; best = 99
        for i in twinT.query(p.buffer(18), 'intersects'):
            if TWIN[i][0] is w or set(TWIN[i][0]['nodes']) & set(w['nodes']): continue
            a = TWIN[i][1]; s0 = a.project(p); u, v = a.interpolate(max(0, s0 - .5)), a.interpolate(min(a.length, s0 + .5)); m = math.hypot(v.x - u.x, v.y - u.y) or 1
            if 2 < s0 < a.length - 2 and abs((v.x - u.x) * dx + (v.y - u.y) * dy) / m / l > .97: best = min(best, a.distance(p))
        out.append(best)
    return np.percentile(out, 30) / 2 - .7 if out else 99
def width(c):
    w, L, t, h = c; one = t.get('oneway') == 'yes' or t.get('junction') == 'roundabout'
    try: n = float(t['lanes'])
    except (KeyError, ValueError): n = {'motorway': 2, 'trunk': 2, 'primary': 2, 'secondary': 2, 'tertiary': 2, 'residential': 2, 'unclassified': 2}.get(h, 1)
    wide = float(t['width']) if t.get('width', '').replace('.', '').isdigit() else n * CAR[h]
    if h == 'residential': wide = max(wide, 6.6 if n < 2 else 7.4)
    if h in ('service',): wide = 3.6 if t.get('service') in ('driveway', 'parking_aisle') or n < 2 else 5.5
    hw = wide / 2; gaps = []; wall = []
    for s in np.arange(1, max(L.length, 2), 6):
        p = L.interpolate(s); q = L.interpolate(min(L.length, s + .5)); o = L.interpolate(max(0, s - .5)); dx, dy = q.x - o.x, q.y - o.y; l = math.hypot(dx, dy) or 1; dx, dy = dx / l, dy / l
        for k in (1, -1):
            ray = LineString([(p.x, p.y), (p.x - dy * k * 13, p.y + dx * k * 13)])
            for i in sideT.query(ray, 'intersects'):
                a = walks[i][0]; s0 = a.project(p); u, v = a.interpolate(max(0, s0 - .5)), a.interpolate(min(a.length, s0 + .5)); m = math.hypot(v.x - u.x, v.y - u.y) or 1
                if abs((v.x - u.x) * dx + (v.y - u.y) * dy) / m > .9: gaps.append(a.distance(p))
            hit = [HOUSES[i].intersection(ray).distance(p) for i in BT.query(ray, 'intersects')]
            if hit: wall.append(min(hit))
    if len(gaps) > 1: hw = min(hw, max(2.2, np.percentile(gaps, 25) - 1.3))
    if wall: hw = min(hw, max(1.7, np.percentile(wall, 10) - (1.3 if h in BIG or h == 'residential' else .3)))
    if one and h in BIG and NEW.contains(L.centroid): hw = max(min(hw, halfway(w, L)), 3)
    return [hw, one, n]
with multiprocessing.get_context('fork').Pool() as pool: CARS = [c + e for c, e in zip(cars, pool.map(width, cars, 32))]
LANES, WALKS, CROSS, LOTS, TRAM, GREEN, AREAS_ = lanes, walks, cross, lots, tram, green, areas

# Tabriquet: the wide ground between the houses, which nobody mapped, becomes lawn, earth or a car park instead of bare paving, with trees. All of it is filled in by chance, not mapped.
def yards():
    zone = box(*loc(-6.8105, 34.0340), *loc(-6.7900, 34.0540)).intersection(area); tags = lambda w: w.get('tags') or {}; rnd = random.Random(7); lawn, earth, lots, trees = [], [], [], []
    ways = unary_union([c[1].buffer(c[4] + 2.4) for c in CARS if c[1].intersects(zone)] + [l.buffer(r + .3) for l, r, t in WALKS if l.intersects(zone)] + [l.buffer(4) for l in TRAM if l.intersects(zone)])
    homes = unary_union([h.buffer(.01) for h in (HOUSES[i] for i in BT.query(zone, 'intersects'))])
    shut = unary_union([poly(w) for w in W.values() if tags(w).get('landuse') in ('industrial', 'military', 'cemetery', 'railway') or tags(w).get('man_made') or tags(w).get('amenity') in ('college', 'bus_station', 'prison', 'police', 'parking') or tags(w).get('leisure') in ('pitch', 'stadium', 'sports_centre', 'track')] + [g for g, f in VAC] + GREEN + AREAS_ + LOTS + [KEEP_, medina] + SHUT).intersection(zone.buffer(50))
    school = unary_union([poly(w) for w in W.values() if tags(w).get('amenity') in ('school', 'kindergarten')]).intersection(zone.buffer(50))
    free = zone.difference(homes.buffer(1)).difference(ways).difference(shut); soft = lambda g, w: g.buffer(-w, 2).buffer(w - .5, join_style='mitre', mitre_limit=1.5); wide = soft(free, 6.5); slim = soft(free.difference(wide.buffer(1.5)), 3.2)
    for big, g in [(1, g) for g in flatten(wide)] + [(0, g) for g in flatten(slim)]:
        rnd.seed(round(g.centroid.x * 7 + g.centroid.y * 13)); u = rnd.random(); g = g.simplify(.3)
        if g.area < 45 or g.area > 45000: continue
        if school.intersects(g.centroid) or g.area > 3200: earth.append((g, False)); per = 260
        elif big and 350 < g.area and u < .2 and g.distance(ways) < 3: lots.append(g); per = 0
        elif u < (.62 if big else .5): lawn.append(g); per = 130
        elif u < (1 if big else .68): earth.append((g, False)); per = 240
        else: per = 180                                     # stays paved, with a tree or two
        x0, y0, x1, y1 = g.bounds; inner = g.buffer(-1); prepare(inner); n = int(g.area / per + rnd.random()) if per else 0
        for _ in range(n * 12):
            if n < 1: break
            x, y = rnd.uniform(x0, x1), rnd.uniform(y0, y1)
            if inner.contains(Point(x, y)): trees.append((x, y)); n -= 1
    # rows on the pavements of the wider streets
    hard = unary_union([c[1].buffer(c[4] + .8) for c in CARS if c[1].intersects(zone)]); front = homes.buffer(3); prepare(hard); prepare(front); prepare(zone); off = unary_union([shut, *[l.buffer(3) for l, t in CROSS if l.intersects(zone)]]); prepare(off)
    for w, L, t, h, hw, *_ in CARS:
        if h not in ('primary', 'secondary', 'tertiary', 'residential') or L.length < 25 or not L.intersects(zone): continue
        rnd.seed(w['id']); keep = 1 if h != 'residential' else .2
        for d in (hw + 1.5, -hw - 1.5):
            o = L.offset_curve(d); s = 8 + rnd.random() * 5
            while o.geom_type == 'LineString' and s < o.length - 8:
                p = o.interpolate(s); s += 10 + rnd.random() * 3
                if rnd.random() < keep and zone.contains(p) and not hard.contains(p) and not front.contains(p) and not off.contains(p): trees.append((p.x, p.y))
    return lawn, earth, lots, trees
use = collections.defaultdict(list)
for i, c in enumerate(CARS):
    for n in c[0]['nodes']: use[n].append(i)
NODES = {n: v for n, v in use.items() if len(v) > 2 or len(v) == 2 and (n not in (CARS[v[0]][0]['nodes'][0], CARS[v[0]][0]['nodes'][-1]) or n not in (CARS[v[1]][0]['nodes'][0], CARS[v[1]][0]['nodes'][-1]))}

def split(g, x, y, size, into):
    """pieces of g in squares of `into` metres inside the square at x, y"""
    if g.is_empty: return
    if size <= into: yield g, x, y; return
    h = 5 if size == into * 5 else 2; s = size / h
    for i in range(h):
        for j in range(h): yield from split(g.intersection(box(x + i * s, y + j * s, x + i * s + s, y + j * s + s)), x + i * s, y + j * s, s, into)
def flatten(g): return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > .01]
YL, YE, YP, YT = yards(); GREEN += YL; VAC += YE; LOTS += YP; print('Tabriquet: lawns', len(YL), 'earth', len(YE), 'car parks', len(YP), 'trees', len(YT))
key = lambda x, y: (math.floor(x / TILE), math.floor(y / TILE)); put = lambda v, o: round((v - o) / UNIT)
def delta(l): return [l[0]] + [b - a for a, b in zip(l, l[1:])] if l else []

def square(k_):
    """everything inside one square; what lies up to 45 m around it is worked out too, so that the edges fit"""
    X, Y = k_[0] * TILE, k_[1] * TILE; sq = box(X, Y, X + TILE, Y + TILE); zone = sq.buffer(45, join_style='mitre'); near_ = lambda g: g.intersects(zone); trim = lambda p: p.intersection(zone.buffer(30))
    cars = [c for c in CARS if near_(c[1])]; lanes, walks, cross = ([e for e in l if near_(e[0])] for l in (LANES, WALKS, CROSS)); lots, tram = ([g for g in l if near_(g)] for l in (LOTS, TRAM)); green, areas = ([trim(g) for g in l if near_(g)] for l in (GREEN, AREAS_))
    B = [HOUSES[i] for i in BT.query(zone, 'intersects')]; bld = unary_union(B); nodes = [(n, v) for n, v in NODES.items() if zone.contains(Point(N[n]['p']))]; keep = trim(KEEP_)
    road = unary_union([c[1].buffer(c[4], cap_style='round' if c[3] != 'service' else 'flat') for c in cars])
    discs = unary_union([Point(N[n]['p']).buffer(max(CARS[i][4] for i in v) + 6) for n, v in nodes])
    islands = unary_union([g for g in green]).buffer(0)
    road = road.union(road.buffer(4.5).buffer(-4.5).intersection(discs).difference(islands).difference(bld.buffer(1)))       # rounded corners at junctions
    tiny = [Polygon(r) for g in getattr(road, 'geoms', [road]) for r in getattr(g, 'interiors', []) if Polygon(r).area < 9]; road = unary_union([road, *tiny])          # slivers between lanes are no islands
    lot = unary_union([p for p in lots if p.area > 12]).difference(islands).difference(bld)
    road = road.union(lot).buffer(.6).buffer(-.6).buffer(-.3).buffer(.3).difference(bld).difference(keep)
    bed = unary_union([l.buffer(1.75, cap_style='flat') for l in tram]).buffer(1.2).buffer(-1.2).difference(road).difference(bld).difference(keep)

    # --- what lies beside the road
    lawn = islands.difference(road).difference(bed).difference(bld).difference(keep)
    walk = unary_union([l.buffer(r, cap_style='round') for l, r, t in walks]); paths = walk.intersection(lawn).difference(unary_union(areas))
    paths = paths.buffer(-.4).buffer(.4).intersection(paths); pool = unary_union([trim(g) for g in POOLS if near_(g)]).difference(bld).difference(keep).difference(road); lawn = lawn.difference(paths).buffer(-.15).buffer(.15).difference(pool)
    street = unary_union([c[1].buffer(c[4] + 2.4, cap_style='flat') for c in cars if c[3] not in ('service', 'motorway', 'motorway_link') and not (c[3] in ('trunk', 'trunk_link') and c[1].centroid.y < -3000)])
    stone = unary_union([walk, street] + areas + [l.buffer(1.4) for l, t in cross]).difference(road).difference(bed)
    campus = unary_union([trim(g) for g in CAMPUS if near_(g)]).buffer(0).difference(unary_union([stone, road, bed, lawn, paths, pool, bld, keep]).buffer(.05)).buffer(-.3).buffer(.3); apron = campus.intersection(bld.buffer(2.6)); campus = campus.difference(apron); stone = unary_union([stone, apron]); lawn = unary_union([lawn, campus])      # a paved edge along the walls
    earth = unary_union([trim(g) for g, f in VAC if near_(g)]).buffer(0).difference(unary_union([stone, road, bed, lawn, paths, pool, bld, keep])).buffer(-.2).buffer(.2)
    made = stone; flat = unary_union([road, bed]); every = unary_union([stone, flat, bld])
    stone = unary_union([stone, every.buffer(5).buffer(-5).difference(flat).difference(bld)]).difference(lawn).difference(paths).difference(flat).difference(bld).difference(keep).difference(medina).difference(earth)
    stone = unary_union([g for g in getattr(stone, 'geoms', [stone]) if g.area > 3]).difference(pool); paths = paths.difference(pool)
    beds = trim(NOUZHAT); whole = unary_union([stone, flat, bld, lawn, paths, pool, earth, beds]).buffer(.05)
    if not beds.is_empty: near_by = whole.intersection(beds.buffer(40)); slit = near_by.buffer(3.5).buffer(-3.5).difference(whole); stone = unary_union([stone, slit.buffer(.06).difference(beds)]); whole = unary_union([whole, slit]).buffer(.05)      # narrow slits would keep a gap open
    holes = unary_union([Polygon(r) for g in getattr(whole, 'geoms', [whole]) if g.geom_type == 'Polygon' for r in g.interiors if Polygon(r).area < 6000 and Polygon(r).buffer(.1).within(zone)])      # squares and yards between mapped things
    if not beds.is_empty: gaps = [g for g in flatten(holes) if g.distance(beds) < .5]; lawn = unary_union([lawn, *[q for g in gaps for q in flatten(g.buffer(-2.5).buffer(1, join_style='mitre', mitre_limit=2)) if q.area > 40]])
    stone = unary_union([stone, holes.buffer(.06).difference(PARK_)]).difference(unary_union([flat, bld, lawn, paths, pool, medina, earth, beds.buffer(-.3)]))
    # villa districts: the yards round small houses, which nobody mapped, become gardens with a paved edge
    if sq.intersects(VILLAS):
        small = unary_union([b for b in B if 40 < b.area < 420]); big = unary_union([b for b in B if b.area >= 420])
        yard = stone.difference(made.buffer(.3)).intersection(VILLAS).intersection(small.buffer(9)).difference(big.buffer(7)).difference(small.buffer(1)).buffer(-.7).buffer(.7)
        yard = unary_union([g for g in flatten(yard) if g.area > 14]); stone = stone.difference(yard); lawn = unary_union([lawn, yard])
    if sq.intersects(YARDS):
        court = unary_union([trim(g) for g in COURTS if near_(g) and g.intersects(YARDS)]).difference(unary_union([road, bld, bed, keep])); stone = stone.difference(court); lawn = lawn.difference(court); paths = unary_union([paths, court])
        open__ = stone.difference(made.buffer(.3)).intersection(YARDS).buffer(-4.5).buffer(3); big = unary_union([g for g in flatten(open__) if g.area > 500 and g.within(YARDS.buffer(-3))]); stone = stone.difference(big); lawn = unary_union([lawn, big])
    alley = unary_union([l.buffer(r, cap_style='round') for l, r, t, w in lanes]); inner = [b for b in B if medina.intersects(b)]
    alley = unary_union([alley, unary_union([alley] + inner).buffer(4.5).buffer(-4.5), walk.intersection(medina)]).difference(bld).difference(flat).difference(lawn).difference(paths).difference(keep).intersection(medina.buffer(6))
    KINDS = [('road', road), ('bed', bed), ('stone', stone), ('lawn', lawn), ('path', paths), ('alley', alley), ('pool', pool), ('earth', earth)]

    # --- kerbs: every edge of the raised ground that is not a house wall
    up = unary_union([stone, lawn, paths, pool]).simplify(.06); near = bld.buffer(.35); kerbs = []
    for g in flatten(up):
        for r in [orient(g).exterior, *orient(g).interiors]:
            if r.length < 4: continue
            k = LineString(r.coords).difference(near); k = linemerge(k) if k.geom_type == 'MultiLineString' else k
            kerbs += [l for l in getattr(k, 'geoms', [k]) if l.length > .8]

    # --- walls round some of the empty plots, just inside their edge, where they face a street
    walls = []
    for g, f in VAC:
        if not f or not near_(g): continue
        for q in flatten(g.difference(unary_union([road, stone, bld.buffer(.4), keep, lawn])).buffer(-.6)):
            if q.area < 150: continue
            l = q.exterior.intersection(unary_union([road, stone]).buffer(3.5)).simplify(.3); l = linemerge(l) if l.geom_type == 'MultiLineString' else l
            for k in getattr(l, 'geoms', [l]):
                if k.geom_type == 'LineString' and k.length > 6: walls.append(k)

    # --- markings: [type, ax, ay, bx, by, width, metres along]   types: 0 line, 1 dashes, 2 zebra
    marks = []; far = area.difference(keep)
    def paint(kind, l, w, step=8):
        for g in getattr(l, 'geoms', [l]):
            if g.geom_type != 'LineString' or g.length < .6: continue
            s = 0
            for a, b in zip(g.coords, g.coords[1:]):
                m = math.dist(a, b); n = max(1, math.ceil(m / step))
                if m < .05: continue
                for i in range(n): p, q = [(a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n) for j in (i, i + 1)]; marks.append((kind, *p, *q, w, s)); s += m / n
    # football pitches that are mapped: their white lines
    for w in PITCH:
        g = poly(w)
        if not near_(g): continue
        c = list(g.minimum_rotated_rectangle.exterior.coords); (a, b, d) = (c[0], c[1], c[2]) if math.dist(c[0], c[1]) > math.dist(c[1], c[2]) else (c[1], c[2], c[3]); L_, W_ = math.dist(a, b) / 2 - 2, math.dist(b, d) / 2 - 2; m = g.minimum_rotated_rectangle.centroid
        if W_ < 8 or L_ < 14: continue
        u = ((b[0] - a[0]) / math.dist(a, b), (b[1] - a[1]) / math.dist(a, b)); f = L_ / 52.5; at_ = lambda x, y: (m.x + u[0] * x - u[1] * y, m.y + u[1] * x + u[0] * y); own = lambda *q: paint(0, LineString([at_(*v) for v in q]).intersection(far), .16)
        own((-L_, -W_), (L_, -W_), (L_, W_), (-L_, W_), (-L_, -W_)); own((0, -W_), (0, W_)); own(*((9.15 * f * math.cos(k * math.pi / 12), 9.15 * f * math.sin(k * math.pi / 12)) for k in range(25)))
        for e in (-1, 1):
            for dx, dy in ((16.5 * f, min(20.16 * f, W_ * .8)), (5.5 * f, 9.16 * f)): own((e * L_, -dy), (e * (L_ - dx), -dy), (e * (L_ - dx), dy), (e * L_, dy))
    zebra = []
    for l, t in cross:
        if t.get('crossing:markings') == 'no' or t.get('crossing') == 'unmarked': continue
        g = l.intersection(road)
        for q in getattr(g, 'geoms', [g]):
            if q.geom_type == 'LineString' and 2.5 < q.length < 30 and far.contains(q): zebra.append(LineString([q.coords[0], q.coords[-1]]))
    ZT = STRtree(zebra); drawn = []
    for i, z in enumerate(zebra):
        if any(j < i and zebra[j].distance(z) < 1 and abs(zebra[j].length - z.length) < 1 and zebra[j].centroid.distance(z.centroid) < 3 for j in ZT.query(z.buffer(1))): continue
        drawn.append(z); paint(2, z, 3.2)
    hold = unary_union([z.buffer(3.4) for z in drawn])
    def side(l, d): 
        try: o = l.offset_curve(d)
        except Exception: return LineString()
        return o
    for w, L, t, h, hw, one, n in cars:
        if h not in BIG or L.length < 6 or t.get('lane_markings') == 'no': continue
        ends = [Point(N[k]['p']).buffer(max([CARS[i][4] for i in NODES[k] if CARS[i][0] is not w and CARS[i][3] in BIG] or [0]) + 3) for k in w['nodes'] if k in NODES and any(CARS[i][3] in BIG and CARS[i][2].get('name') != t.get('name') for i in NODES[k])]
        cut = unary_union([hold, *ends]) if ends else hold; k = max(1, round(n))
        if t.get('junction') == 'roundabout': k = 1
        for j in range(1, k):
            o = hw - 2 * hw * j / k; l = (side(L, o) if abs(o) > .05 else L).intersection(road).difference(cut); mid = not one and j * 2 == k; paint(0 if mid and h in ('primary', 'secondary') else 1, l, .13)
        if not one and k == 1 and hw > 2.9: paint(1, L.difference(cut), .13)
    for z in drawn:     # a stop line before a crossing on one-way roads
        m = z.centroid; best = min(cars, key=lambda c: c[1].distance(m)); L = best[1]
        if best[3] not in BIG or not best[5] or L.distance(m) > 4: continue
        s = L.project(m) - 3.4
        if s < 1: continue
        p, q = L.interpolate(s), L.interpolate(s + .4); d = math.dist(p.coords[0], q.coords[0]) or 1; nx, ny = -(q.y - p.y) / d, (q.x - p.x) / d; r = best[4] - .3
        paint(0, LineString([(p.x + nx * r, p.y + ny * r), (p.x - nx * r, p.y - ny * r)]).intersection(road), .35)

    # --- parked cars: along the kerb of smaller streets and in the car parks
    rnd = random.Random(); parked = []; busy = unary_union([hold.buffer(2.5), *[Point(N[n]['p']).buffer(max(CARS[i][4] for i in v) + 5) for n, v in nodes]]); prepare(busy); prepare(road)
    rail = bed.buffer(.6)
    def car(x, y, a, always=.8):
        c, s = math.cos(a), math.sin(a); b = Polygon([(x + u * c - v * s, y + u * s + v * c) for u, v in ((-2.25, -.95), (2.25, -.95), (2.25, .95), (-2.25, .95))])
        if rnd.random() > always or not road.covers(b.buffer(-.12)) or b.intersects(keep): return
        parked.append((x, y, a, b))
    for w, L, t, h, hw, one, n in cars:
        if h not in ('residential', 'unclassified', 'tertiary', 'secondary') or t.get('junction') or L.length < 14: continue
        if h in ('tertiary', 'secondary') and hw < 4.4 and n >= 2: continue
        both = hw > 3.6; rnd.seed(w['id'])
        for k in ((1, -1) if both else (rnd.choice((1, -1)),)):
            s = 3 + rnd.random() * 3
            while s < L.length - 3:
                p, q = L.interpolate(s - .6), L.interpolate(s + .6); dx, dy = q.x - p.x, q.y - p.y; l = math.hypot(dx, dy) or 1; dx /= l; dy /= l; o = (hw - 1.12) * k; x, y = (p.x + q.x) / 2 - dy * o, (p.y + q.y) / 2 + dx * o
                if zone.contains(Point(x, y)) and not busy.intersects(Point(x, y)): car(x, y, math.atan2(dy, dx) + (math.pi if (k > 0) != one and not one or (one and False) else 0), .66)
                s += 5.3 + rnd.random() * .7
    for p in lots:
        rnd.seed(int(p.area * 100))
        for g in getattr(p, 'geoms', [p]):
            if g.area < 25: continue
            r = g.minimum_rotated_rectangle; c = list(r.exterior.coords); e = sorted([(math.dist(c[i], c[i + 1]), c[i], c[i + 1]) for i in (0, 1)], reverse=True); (len1, a, b), (len2, _, _) = e; d = ((b[0] - a[0]) / len1, (b[1] - a[1]) / len1); nrm = (-d[1], d[0]); m = r.centroid; al = math.atan2(d[1], d[0])
            slim = len2 < 3.4 or g.area / len1 < 3.2; rows = [0] if len2 < 8 else [v for u in np.arange(-len2 / 2 + 2.6, len2 / 2 - 2, 16.5) for v in (u, u + 11) if v < len2 / 2 - 2]
            aisles = unary_union([c[1].buffer(min(c[4], 2.6)) for c in cars if c[3] == 'service' and c[1].intersects(g)])
            for v in rows:
                for u in np.arange(-len1 / 2 + (2.8 if slim else 1.4), len1 / 2 - 1.2, 5.6 if slim else 2.55):
                    x, y = m.x + d[0] * u + nrm[0] * v, m.y + d[1] * u + nrm[1] * v
                    if not slim and g.contains(Point(x, y)) and not aisles.intersects(Point(x, y)): paint(0, LineString([(x + d[0] * 1.27 + nrm[0] * k, y + d[1] * 1.27 + nrm[1] * k) for k in (-2.4, 2.4)]).intersection(g), .1)
                    if g.buffer(.4).contains(Point(x, y)) and not aisles.intersects(Point(x, y).buffer(.8)): car(x, y, (al if slim else al + math.pi / 2) + (math.pi if rnd.random() < .5 else 0), .72)
    PT = STRtree([c[3] for c in parked]); drop = set()
    for i, c in enumerate(parked):
        if i in drop or c[3].intersects(rail) or c[3].intersects(hold): drop.add(i); continue
        drop |= {int(j) for j in PT.query(c[3], 'intersects') if j > i and parked[j][3].intersection(c[3]).area > .15}
    parked = [c for i, c in enumerate(parked) if i not in drop]

    # --- the medina: shop fronts where the map has no house beside a lane, and roofs over the covered lanes
    fronts = []; ways = unary_union([l.buffer(min(r, 1.3)) for l, r, t, w in lanes]); open_ = unary_union([lawn, road, keep, *areas]); FT = []
    for L, r, t, w in sorted(lanes, key=lambda l: -l[1]):
        if r < 2: continue
        rnd.seed(w['id'])
        for k in (1, -1):
            s = 1.5
            while s < L.length - 1:
                ln = 3.6 + rnd.random() * 1.6; p, q = L.interpolate(max(0, s - ln / 2)), L.interpolate(min(L.length, s + ln / 2)); dx, dy = q.x - p.x, q.y - p.y; l = math.hypot(dx, dy) or 1; dx /= l; dy /= l; dep = 3.2; o = (r + dep / 2) * k; x, y = (p.x + q.x) / 2 - dy * o, (p.y + q.y) / 2 + dx * o; b = Polygon([(x + u * dx - v * dy, y + u * dy + v * dx) for u, v in ((-ln / 2, -dep / 2), (ln / 2, -dep / 2), (ln / 2, dep / 2), (-ln / 2, dep / 2))]); s += ln
                face = LineString([(x + u * dx + k * dy * dep / 2, y + u * dy - k * dx * dep / 2) for u in (-ln / 2, ln / 2)])
                if not zone.contains(b) or b.intersection(ways).area > .4 or b.intersection(open_).area > .5 or b.intersects(SHOPS) or not medina.contains(b) or bld.intersection(face.buffer(.5)).area > .55 * ln or any(f.intersection(b).area > 1 for f in FT if f.distance(b) < 1): continue
                FT.append(b); fronts.append((x, y, math.atan2(dy, dx) + (0 if k > 0 else math.pi), ln, dep, 3.4 + rnd.random() * 3.2, 1 if t.get('name') and w['tags']['highway'] in ('living_street', 'pedestrian') else 0))
    roofs = [(g, min(r, 2.4)) for L, r, t, w in lanes if t.get('covered') == 'yes' or t.get('tunnel') == 'building_passage' for g in getattr(L.difference(OWN), 'geoms', [L.difference(OWN)]) if g.length > .3]
    alley = alley.difference(unary_union(FT).buffer(-.3))
    KINDS[5] = ('alley', alley)

    # --- names: for the sign on the screen and the plates at corners
    def titles(t): fr = t.get('name:fr') or t.get('name:en') or ''; ar = t.get('name:ar') or ''; n = t.get('name', ''); return (fr or (n if not ar else n.replace(ar, '').strip()) or n, ar)
    named = [(L, titles(t), 0 if h in BIG else 1) for w, L, t, h, *_ in cars if t.get('name')] + [(L, titles(t), 1) for L, r, t, w in lanes if t.get('name')] + [(L, titles(t), 1) for L, r, t in walks if t.get('name') and t.get('highway') == 'pedestrian']
    plates = []; seen = []
    for n, v in nodes:
        p = N[n]['p']; at_ = {}
        for i in v:
            w, L, t, h, hw, *_ = CARS[i]
            if t.get('name') and h != 'service': at_.setdefault(titles(t)[0], (L, titles(t), hw))
        if len(at_) < 2: continue
        for name, (L, tt, hw) in list(at_.items())[:2]:
            s = L.project(Point(p)); u = s + 11 if s + 12 < L.length else s - 11
            if u < 0: continue
            a, b = L.interpolate(max(0, u - .5)), L.interpolate(u + .5); l = math.dist(a.coords[0], b.coords[0]) or 1; dx, dy = (b.x - a.x) / l, (b.y - a.y) / l
            for k in (1, -1):
                x, y = a.x - dy * (hw + .7) * k, a.y + dx * (hw + .7) * k
                if stone.contains(Point(x, y).buffer(.3)) and all(math.dist((x, y), e[:2]) > 25 or e[2] != name for e in seen) and all(math.dist((x, y), e[:2]) > 2.5 for e in seen): seen.append((x, y, name)); plates.append((x, y, math.atan2(dy, dx), tt)); break


    # --- cut into cells of 8 m, so that the ground can follow the slope
    # an empty plot that ends in open ground fades out over 12 m, in six rings: their number takes the place of the angle
    solid = unary_union([stone, road, bld, lawn, paths]).union(keep).buffer(2.5); open_edge = unary_union([g.boundary.difference(solid) for g in flatten(earth)]) if not earth.is_empty else earth; rings_ = []
    if not open_edge.is_empty:
        inner_ = earth
        for q in range(6): band = open_edge.buffer(2 * q + 2, quad_segs=3).intersection(inner_); rings_.append((90 - q * 15, band)); inner_ = inner_.difference(band)
        rings_.append((0, inner_))
    else: rings_ = [(0, earth)]
    angles = [(c[1], ) for c in cars if c[3] != 'service'] + [(l[0], ) for l in lanes]; AT = STRtree([a[0] for a in angles])
    def heading(x, y):
        if not angles: return 0
        i = AT.nearest(Point(x, y)); L = angles[i][0]; s = L.project(Point(x, y)); a, b = L.interpolate(max(0, s - 2)), L.interpolate(min(L.length, s + 2)); return round(math.degrees(math.atan2(b.y - a.y, b.x - a.x)) / 3) * 3 % 90
    PARTS = [(kn, k, g, None) for kn, (k, g) in enumerate(KINDS[:-1])] + [(7, 'earth', g, a) for a, g in rings_]; groups = {}
    for kn, k, g_, fixed in PARTS:
        for g, a, b in split(g_.simplify(.04).intersection(area).intersection(sq), X, Y, TILE, CELL):
            for p in flatten(g):
                an = fixed if fixed is not None else heading(a + 4, b + 4) if k in ('stone', 'alley', 'bed') else 0; G = groups.setdefault((kn, an), ({}, [])); V, I = G; rs = [np.array(r.coords)[:-1] for r in [p.exterior, *p.interiors]]; pts = np.vstack(rs); tri = mapbox_earcut.triangulate_float64(pts, np.cumsum([len(r) for r in rs]).astype('uint32')); ids = [V.setdefault((put(q[0], X), put(q[1], Y)), len(V)) for q in pts]
                for q in range(0, len(tri), 3):
                    A, C, D = (ids[tri[q + u]] for u in range(3))
                    if len({A, C, D}) < 3: continue
                    pa, pc, pd = pts[tri[q]], pts[tri[q + 1]], pts[tri[q + 2]]; I += (A, C, D) if (pc[0] - pa[0]) * (pd[1] - pa[1]) - (pc[1] - pa[1]) * (pd[0] - pa[0]) > 0 else (A, D, C)

    G_ = [[k, a, delta([p[0] for p in V]), delta([p[1] for p in V]), delta(I)] for (k, a), (V, I) in sorted(groups.items())]
    if not G_: return None
    KE = []
    for l in kerbs:
        c = [l.coords[0]]
        for a, b in zip(l.coords, l.coords[1:]): n = max(1, math.ceil(math.dist(a, b) / 8)); c += [(a[0] + (b[0] - a[0]) * u / n, a[1] + (b[1] - a[1]) * u / n) for u in range(1, n + 1)]
        run = []
        for a, b in zip(c, c[1:]):          # each square keeps the stretches that start in it
            if key(*a) != k_ or not area.contains(Point(a)):
                if len(run) > 1: KE.append(run)
                run = []; continue
            run = run or [a]; run.append(b)
        if len(run) > 1: KE.append(run)
    mine = lambda x, y: key(x, y) == k_ and area.contains(Point(x, y))
    xs = lambda c: sum(([put(a, X), put(b, Y)] for a, b in c), []); names = []; no = lambda t: names.index(t) if t in names else names.append(t) or len(names) - 1
    d = dict(g=G_, k=[[*xs(r[:1]), *sum(([put(b[0], X) - put(a[0], X), put(b[1], Y) - put(a[1], Y)] for a, b in zip(r, r[1:])), [])] for r in KE], m=[[m[0], *xs([m[1:3], m[3:5]]), round(m[5] * 100), round(m[6] * 100)] for m in marks if mine(*m[1:3])],
        c=[[*xs([c[:2]]), round(math.degrees(c[2])) % 360] for c in parked if mine(*c[:2])], f=[[*xs([f[:2]]), round(math.degrees(f[2]) * 10) % 3600, *(round(v * 10) for v in f[3:6]), f[6]] for f in fronts if mine(*f[:2])],
        r=[[round(w * 10), *xs(L.coords)] for L, w in roofs if mine(*L.centroid.coords[0])], p=[[*xs([p[:2]]), round(math.degrees(p[2])) % 360, no(p[3])] for p in plates if mine(*p[:2])],
        w=[[no(t), *xs(g.coords)] for L, t, _ in named for q in [L.intersection(sq.buffer(5)).simplify(.5)] for g in getattr(q, 'geoms', [q]) if g.geom_type == 'LineString'])
    E_ = []
    for l in walls:
        for a, b in zip(l.coords, l.coords[1:]):
            n = max(1, round(math.dist(a, b) / 4))
            for u in range(n):
                p, q = ((a[0] + (b[0] - a[0]) * v / n, a[1] + (b[1] - a[1]) * v / n) for v in (u, u + 1))
                if mine(*p): E_.append(xs([p, q]))
    if E_: d['e'] = E_
    d['n'] = names; return k_, json.dumps(d, ensure_ascii=False, separators=(',', ':')), sum(len(g[4]) // 3 for g in G_)

if __name__ == '__main__':
    x0, y0, x1, y1 = area.bounds; want = [(i, j) for i in range(math.floor(x0 / TILE), math.ceil(x1 / TILE)) for j in range(math.floor(y0 / TILE), math.ceil(y1 / TILE)) if area.intersects(box(i * TILE, j * TILE, (i + 1) * TILE, (j + 1) * TILE))]
    only = os.environ.get('ONLY'); want = [tuple(map(int, w.split('_'))) for w in only.split(',')] if only else want
    os.makedirs(OUT, exist_ok=True); done = []
    json.dump([[round(x, 1), round(y, 1)] for x, y in YT], open(os.path.join(HERE, 'trees/yards.json'), 'w'), separators=(',', ':'))      # for build/trees/yards.py
    if not only: [os.remove(f) for f in glob.glob(OUT + '/*.json')]
    with multiprocessing.get_context('fork').Pool() as pool:
        for r in pool.imap_unordered(square, want):
            if r: open(f'{OUT}/{r[0][0]}_{r[0][1]}.json', 'w', encoding='utf-8').write(r[1]); done.append((r[0], len(gzip.compress(r[1].encode(), 9)), r[2]))
    has = sorted([int(v) for v in os.path.basename(f)[:-5].split('_')] for f in glob.glob(OUT + '/*_*.json')); json.dump({'v': '%08x' % zlib.crc32(b''.join(open(f, 'rb').read() for f in sorted(glob.glob(OUT + '/*_*.json')))), 'tile': TILE, 'unit': UNIT, 'kinds': ['road', 'bed', 'stone', 'lawn', 'path', 'alley', 'pool', 'earth'], 'has': has}, open(OUT + '/index.json', 'w'), separators=(',', ':'))
    print(len(done), 'squares, %.2f MB zipped, biggest %d kB, triangles %d, most %d' % (sum(d[1] for d in done) / 1e6, max(d[1] for d in done) / 1e3, sum(d[2] for d in done), max(d[2] for d in done)))
