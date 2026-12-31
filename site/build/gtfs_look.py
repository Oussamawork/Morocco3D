import zipfile,io,csv,subprocess,collections
subprocess.run(['curl','-sS','-m','40','-o','data/oncf.zip','https://files.mobilitydatabase.org/mdb-3715/latest.zip'])
z=zipfile.ZipFile('data/oncf.zip'); rd=lambda f:list(csv.DictReader(io.TextIOWrapper(z.open(f),'utf-8-sig')))
for f in('agency.txt','feed_info.txt','attributions.txt','routes.txt','trips.txt','stop_times.txt'): print(f,[dict(x) for x in rd(f)[:2]])
R={r['route_id']:r for r in rd('routes.txt')}; st=collections.defaultdict(list)
for s in rd('stop_times.txt'): st[s['trip_id']].append(s)
c=collections.Counter(); shp=0
for t in rd('trips.txt'):
    if any(s['stop_id'].split('_')[0] in('227','228','229','231','237','238') for s in st[t['trip_id']]): r=R[t['route_id']]; c[(r['route_short_name'],r['route_type'],r['route_long_name'][:50])]+=1; shp+=bool(t.get('shape_id'))
print(sum(c.values()),shp,c.most_common(30))
