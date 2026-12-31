# tram routes (graph search over mapped track) and train trips (unofficial timetable) -> web/data/rail.json
import duckdb,json,math,heapq,collections,zipfile,io,csv
from shapely import wkb; from shapely.geometry import LineString,Point
d=duckdb.connect(); d.execute('load spatial')
K=(92300,110900)
D=lambda a,b:math.hypot((a[0]-b[0])*K[0],(a[1]-b[1])*K[1])
seg=[wkb.loads(bytes(r[0])) for r in d.execute("select st_aswkb(geometry) from 'data/segment.parquet' where class='tram'").fetchall()]
stops=d.execute("select names.primary,class,st_x(st_centroid(geometry)),st_y(st_centroid(geometry)) from 'data/infrastructure.parquet' where class in('stop_position','subway_station','railway_station','platform','railway_halt','tram_stop') and names.primary is not null").fetchall()
print(len(seg),collections.Counter(s[1] for s in stops))
P=[];
def node(p):
    k=(round(p[0],6),round(p[1],6)); return k
G=collections.defaultdict(list)
for s in seg:
    c=[node(p) for p in s.coords]
    for a,b in zip(c,c[1:]):
        w=D(a,b); G[a].append((b,w));G[b].append((a,w))
comp={};
for n in G:
    if n in comp: continue
    q=[n];comp[n]=n
    while q:
        u=q.pop()
        for v,_ in G[u]:
            if v not in comp: comp[v]=n;q.append(v)
cc=collections.Counter(comp.values()); print('components',cc.most_common(6))
big=cc.most_common(1)[0][0]
xs=[n for n in G if comp[n]==big]; print('extent',min(xs),max(xs),min(xs,key=lambda n:n[1]),max(xs,key=lambda n:n[1]))
ends=[n for n in xs if len(G[n])==1]; print('ends',ends)
tr=[s for s in stops if min(D((s[2],s[3]),n) for n in xs[::3])<45]
for n in sorted({(s[0],round(s[2],4),round(s[3],4)) for s in tr}): print(n)
