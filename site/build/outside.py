"""The outline that stays in full colour (web/js/outline.js): the municipalities of Rabat and Salé from OpenStreetMap (ODbL), and the land around them, with the coast from the map's own tiles.
  python3 build/outside.py FOLDER     needs shapely, mapbox_vector_tile and the map data in web/packs"""
import gzip, json, math, os, subprocess, sys
import mapbox_vector_tile as mvt, numpy as np, shapely
from shapely.geometry import LineString, MultiPolygon, Polygon, box, shape
from shapely.ops import polygonize, unary_union
from shapely.validation import make_valid
HERE = os.path.dirname(os.path.abspath(__file__)); PACKS = HERE + '/../web/packs/'; M = 1 / 111000                 # one metre in degrees of latitude
KX = math.cos(math.radians(34.02)); flat = lambda g: shapely.transform(g, lambda p: p * [KX, 1]); back = lambda g: shapely.transform(g, lambda p: p / [KX, 1])
def town(rel, folder):
    f = '%s/%d.json' % (folder, rel)
    if not os.path.exists(f): subprocess.run(['curl', '-sSf', '-m', '90', '-A', 'map-build', 'https://api.openstreetmap.org/api/0.6/relation/%d/full.json' % rel, '-o', f], check=True)
    d = json.load(open(f))['elements']; N = {e['id']: (e['lon'], e['lat']) for e in d if e['type'] == 'node'}; W = {e['id']: e['nodes'] for e in d if e['type'] == 'way'}
    r = next(e for e in d if e['type'] == 'relation' and e['id'] == rel)
    return unary_union(list(polygonize(unary_union([LineString([N[n] for n in W[m['ref']]]) for m in r['members'] if m['type'] == 'way' and m['role'] in ('outer', '')]))))
def sea(z):
    ix = json.load(open(PACKS + 'index.json'))['osm']; heads = json.load(open(PACKS + 'heads.json')); out = []
    for i, k in ix['t'].items():
        a, x, y = map(int, i.split('/'))
        if a != z: continue
        name = 'osm-%s.bin' % ix['k'][k]; base, idx = heads[name]; o, n = idx[i]
        with open(PACKS + name, 'rb') as f: f.seek(base + o); d = mvt.decode(gzip.decompress(f.read(n)), default_options={'y_coord_down': True})
        e = d.get('water', {}).get('extent', 4096); s = 2 ** z
        def ll(p): v = (y + p[:, 1] / e) / s; return np.column_stack([(x + p[:, 0] / e) / s * 360 - 180, np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * v))))])
        # cut at the tile's own edge: neighbours overlap a little
        out += [shapely.transform(make_valid(shape(f['geometry'])).intersection(box(0, 0, e, e)), ll) for f in d.get('water', {}).get('features', []) if f['properties'].get('class') == 'ocean']
    return unary_union([flat(g).buffer(3 * M) for g in out])
parts = lambda g: [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon']
def main(folder):
    os.makedirs(folder, exist_ok=True)
    city = flat(unary_union([town(2799215, folder), town(2801066, folder)])).buffer(700 * M).buffer(-600 * M)           # closes the river between the two and takes in Mohammed VI Bridge
    city = Polygon(max(parts(city), key=lambda p: p.area).exterior).simplify(40 * M)
    near = flat(box(-7.35, 33.68, -6.35, 34.34))
    # the far tiles end at 8.44 west and 35.46 north: open sea beyond, seen only in the haze
    ocean = unary_union([sea(11).intersection(near).buffer(4 * M).simplify(14 * M), sea(8).difference(near).simplify(300 * M).buffer(20 * M), flat(box(-10, 33.24, -8.43, 37)), flat(box(-10, 35.45, -6.05, 37))])
    land = flat(box(-10, 32, -4, 37)).difference(ocean).difference(city)
    scraps = [p for p in parts(land) if p.area / M ** 2 < 5e6]; land = max(parts(land), key=lambda p: p.area)               # slivers between the municipal line and the beach belong to the city
    city = Polygon(max(parts(unary_union([city, *scraps]).buffer(3 * M, 1)), key=lambda p: p.area).exterior).simplify(8 * M)
    edge = city.exterior.difference(ocean.buffer(60 * M)); edge = max(getattr(shapely.line_merge(edge), 'geoms', [shapely.line_merge(edge)]), key=lambda l: l.length)
    return city, land, edge
def pack(line):                                                                    # steps of 0.00001 degrees
    p = np.round(np.array(line.coords)[:, :2] / [KX, 1] * 1e5).astype(int); q = [p[0]]
    for v in p[1:]:
        if (v != q[-1]).any(): q.append(v)
    return ' '.join('%d,%d' % tuple(v) for v in np.diff(np.array([[0, 0]] + [list(v) for v in q]), axis=0))
if __name__ == '__main__':
    city, land, edge = main(sys.argv[1]); print('land parts', [(round(p.area * 12321), len(p.exterior.coords), len(p.interiors)) for p in parts(land)])
    out = HERE + '/../web/js/outline.js'
    with open(out, 'w') as f:
        f.write('// Made by build/outside.py: the municipalities of Rabat and Salé, the land around them, and the border between the two (OpenStreetMap, ODbL).\n')
        f.write("const open = s => { let x = 0, y = 0; return s.split(' ').map(p => { const [a, b] = p.split(','); return [(x += +a) / 1e5, (y += +b) / 1e5]; }); };\n")
        f.write("export const TOWN = open('%s'), EDGE = open('%s'), LAND = [%s].map(r => r.map(open));\n" % (pack(city.exterior), pack(edge), ', '.join('[' + ', '.join("'%s'" % pack(r) for r in [p.exterior, *p.interiors]) + ']' for p in parts(land))))
    print(os.path.getsize(out), 'bytes,', len(gzip.compress(open(out, 'rb').read())), 'gzipped')
