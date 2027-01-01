"""Grounds of the university campuses, from OpenStreetMap (ODbL) and the map's own ground photo: python3 build/campusground.py OSMDIR [PHOTODIR]
OSMDIR holds map.json answers of the OpenStreetMap API that cover the campuses. PHOTODIR holds top views of the map without houses and trees, 1000 pixels square, med.jpg and so on;
without PHOTODIR the script prints where to take them (longitude, latitude, zoom). They only say where unmapped ground is green, paved or bare, in squares of 4 m. Writes web/js/campus-plan.js, drawn by web/js/campus-ground.js.
Everything is in half metres east and north of the campus's own point (at, in faculties-plan.js)."""
import glob, json, math, os, re, sys
WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../web/js')
OUT = {'med': [152610309], 'inpt': [1014619931], 'ens': [989241123], 'emi': [454716405], 'sci': [798047046, 798354772], 'law': [798046153, 1555330023, 1555330022], 'edu': [152609309], 'eco': [152609311], 'let': [1007096236], 'den': [482731506]}   # campus outlines
SERVICE = {'driveway': 4, 'parking_aisle': 5, 'alley': 3.5}
CELL, KINDS = 4, '.gp'   # bare, green, paved
N, W = {}, {}
for f in glob.glob(sys.argv[1] + '/*.json'):
    for e in json.load(open(f)).get('elements', []):
        if e['type'] == 'node': N[e['id']] = (e['lon'], e['lat'])
        elif e['type'] == 'way': W[e['id']] = e
def inside(p, x, y):
    r = False
    for i in range(len(p)):
        a, b = p[i - 1], p[i]
        if (a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]: r = not r
    return r
def ringed(ways):   # joins the pieces of an outline
    out = [list(w) for w in ways if w[0] == w[-1]]; rest = [list(w) for w in ways if w[0] != w[-1]]
    while rest:
        r = rest.pop(0)
        while r[0] != r[-1]:
            i = next((i for i, w in enumerate(rest) if r[-1] in (w[0], w[-1])), None)
            if i is None: r.append(r[0]); break
            w = rest.pop(i); r += (w if w[0] == r[-1] else w[::-1])[1:]
        out.append(r)
    return out
def surface(p):   # of a pitch: 0 grass, 1 hard, 2 sand
    if not look: return 0
    c = [look(sum(q[0] for q in p) / len(p) * (1 - t) + q0[0] * t, sum(q[1] for q in p) / len(p) * (1 - t) + q0[1] * t) for q0 in p for t in (.2, .5, .7)]; r, g, b = (sorted(v[i] for v in c)[len(c) // 2] for i in range(3)); return 0 if g > r * .98 else 2 if r - b > 38 else 1
def runs(s): return ''.join(m[0][0] + (str(len(m[0])) if len(m[0]) > 1 else '') for m in re.finditer(r'(.)\1*', s))
PHOTO = sys.argv[2] if len(sys.argv) > 2 else None
plan = open(WEB + '/faculties-plan.js').read(); R = []
for k, lo, la in re.findall(r'(\w+): \{ at: \[([-\d.]+), ([-\d.]+)\], z', plan):
    lo, la = float(lo), float(la); K = 111320 * math.cos(math.radians(la)); pts = lambda w: [((N[n][0] - lo) * K, (N[n][1] - la) * 110940) for n in w['nodes'] if n in N]
    rings = ringed([W[i]['nodes'] for i in OUT[k] if i in W]); rings = [pts({'nodes': r}) for r in rings]; flat = lambda p: [round(v * 2) for q in p for v in q]; L = {'a': [flat(r[:-1]) for r in rings]}
    xs, ys = [q[0] for r in rings for q in r], [q[1] for r in rings for q in r]; x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys); mx, my = (x0 + x1) / 2, (y0 + y1) / 2; zoom = round(math.log2(900 * 40075017 * math.cos(math.radians(la)) / 512 / max(x1 - x0, y1 - y0)), 2); look = None
    if not PHOTO: print(k, f'{lo + mx / K:.6f},{la + my / 110940:.6f},{zoom}')
    else:
        from PIL import Image, ImageFilter
        im = Image.open(f'{PHOTO}/{k}.jpg').convert('RGB').filter(ImageFilter.MedianFilter(5)); S = 512 * 2 ** zoom / 40075017 / math.cos(math.radians(la))
        def look(x, y):
            u, v = round(im.width / 2 + (x - mx) * S), round(im.height / 2 - (y - my) * S); return im.getpixel((min(max(u, 0), im.width - 1), min(max(v, 0), im.height - 1)))
        def sort(c): r, g, b = c; l = (r + g + b) / 3; return 2 if l < 9 else 1 if g > r * 1.02 or l < 92 else 2 if l > 158 or r - b < 34 and l > 112 else 0
        w, h = math.ceil((x1 - x0) / CELL), math.ceil((y1 - y0) / CELL); M = [[sort(look(x0 + (i + .5) * CELL, y0 + (j + .5) * CELL)) for i in range(w)] for j in range(h)]
        for _ in range(4): M = [[max((0, 1, 2), key=lambda c: sum((2 if not a and not b else 1) for a in (-1, 0, 1) for b in (-1, 0, 1) if M[min(max(j + a, 0), h - 1)][min(max(i + b, 0), w - 1)] == c)) for i in range(w)] for j in range(h)]
        M = [[M[j][i] if any(inside(r, x0 + (i + a) * CELL, y0 + (j + b) * CELL) for r in rings for a in (-.5, .5, 1.5) for b in (-.5, .5, 1.5)) else 0 for i in range(w)] for j in range(h)]
        L['m'] = [round(x0 * 2), round(y0 * 2), w, h, "'" + runs(''.join(KINDS[c] for r in M for c in r)) + "'"]
    for i, w in sorted(W.items()):
        t = w.get('tags') or {}; p = pts(w)
        if i in OUT[k] or len(p) < 2 or t.get('building') or t.get('layer', '0') not in ('0', '') or t.get('tunnel') or not any(inside(r, *q) for r in rings for q in p): continue
        h, shut = t.get('highway'), len(p) > 3 and w['nodes'][0] == w['nodes'][-1]; q = p[:-1] if shut else p; add = lambda s, *v: L.setdefault(s, []).append([*v, *flat(q)])
        if h and t.get('area') == 'yes': add('s')
        elif h in ('footway', 'path', 'pedestrian', 'steps', 'cycleway', 'corridor'): add('w', 5 if h == 'pedestrian' else 3 if h == 'steps' else 2)
        elif h: add('r', round(float(re.sub(r'[^\d.]', '', t.get('width', '')) or SERVICE.get(t.get('service'), 5.5 if h == 'service' else 7)) * 2))
        elif not shut: continue
        elif t.get('leisure') == 'pitch': add('p', {'soccer': 0, 'basketball': 1, 'volleyball': 2, 'tennis': 3, 'handball': 1}.get(t.get('sport', '').split(';')[0], 4) if 'athletics' not in t.get('sport', '') else 5, surface(q))
        elif t.get('amenity') == 'parking': add('k')
        elif t.get('landuse') == 'forest' or t.get('natural') in ('wood', 'scrub'): add('f')
        elif t.get('leisure') in ('garden', 'park') or t.get('landuse') in ('grass', 'flowerbed', 'meadow') or t.get('natural') == 'grassland': add('g')
    print(k, {s: len(v) for s, v in L.items()}); R.append(f'  {k}: ' + json.dumps(L, separators=(',', ':')).replace('"', ''))
open(WEB + '/campus-plan.js', 'w').write('// Written by build/campusground.py from OpenStreetMap (ODbL). Half metres east and north of the campus\'s own point.\n// a campus outline, g lawns and beds, f trees, k car parks, s squares, m squares of 4 m: where it starts, columns, rows, runs of bare . green g paved p; p pitches (surface, grass, hard or sand, second; sport first: football, basketball, volleyball, tennis, other, sports ground), r drives and w paths (half metres wide first)\nexport const GROUND = {\n' + ',\n'.join(R) + '\n};\n')
