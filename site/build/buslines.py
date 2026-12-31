# city bus lines and stops from OpenStreetMap relations -> web/guide/bus.json     python3 build/buslines.py bus-lines-osm.json
# Input: {routes: [{ref, name, stops: [{osm_node, name, lon, lat}]}]}, one route per direction. The airport line is left out: the guide has it from ALSA's timetable.
import json, re, sys
src = json.load(open(sys.argv[1])); idx = {}; stops = []; lines = {}
FIX = {'mini parc': 'Mini parc', 'zerdal': 'Zerdal', 'douar jdid': 'Douar Jdid', 'Douar jdid': 'Douar Jdid', 'Bab Lhad': 'Bab El Had', 'Marché de gros temara': 'Marché de gros Témara', 'Hizb AL Istiklal': 'Hizb Al Istiqlal', 'Gare Routiere Agdal': 'Gare routière Agdal',
       'Sala al Jadida': 'Sala Al Jadida', 'Gare Rabat agdal': 'Gare Rabat Agdal', 'El Maghreb el Arabi(Chiga)': 'El Maghreb Arabi (Chiga)', 'El Maghreb Arabi(Chiga)': 'El Maghreb Arabi (Chiga)', 'Maghreb al Arabi': 'El Maghreb Arabi', 'Maghreb El Arabi': 'El Maghreb Arabi', 'Maghreb Arabi': 'El Maghreb Arabi',
       'C.OumAzza': 'Oum Azza', 'Z.Industrielle': 'Zone industrielle', "Place D'Italie": "Place d'Italie", 'Zone économique': 'Zone économique', 'Chateau Hay Salam': 'Château Hay Salam', 'Univ. Mohamed V Sale': 'Univ. Mohammed V Salé', 'Hay Fath(Skhirat)': 'Hay Fath (Skhirat)'}
def ends(name):
    s = re.sub(r'^L\s*\w+\s*:\s*', '', name); s = re.sub(r'[\u0600-\u06ff]+', '', s)
    p = [re.sub(r'\s+', ' ', x).strip() for x in s.split('-') if x.strip()]; return [FIX.get(p[0], p[0]), FIX.get(p[-1], p[-1])]
for r in src['routes']:
    if r['ref'].startswith('210'): continue
    seq = []
    for s in r['stops']:
        if s['osm_node'] not in idx: idx[s['osm_node']] = len(stops); stops.append([(s.get('name') or '').strip(), round(s['lon'], 5), round(s['lat'], 5)])
        i = idx[s['osm_node']]
        if not seq or seq[-1] != i: seq.append(i)
    lines.setdefault(r['ref'], []).append([*ends(r['name']), seq])
key = lambda k: (int(re.match(r'\d+', k)[0]), k)
json.dump({'from': 'OpenStreetMap contributors, ODbL 1.0, read 2026-12-31', 'stops': stops, 'lines': [[k, lines[k]] for k in sorted(lines, key=key)]}, open('web/guide/bus.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(lines), 'lines', len(stops), 'stops')
for k in sorted(lines, key=key): print(k, [d[:2] for d in lines[k]])
