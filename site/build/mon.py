import duckdb,json,math,sys,pickle,collections,re
sys.path.insert(0,'build'); import ele; import numpy as np
from shapely import wkb,STRtree; from shapely.geometry import Point
d=duckdb.connect(); d.execute('load spatial')
q=d.execute("select names.primary,class,st_aswkb(geometry) from 'data/infrastructure.parquet' where class in('gate','sally_port','entrance') and names.primary is not null and bbox.xmin between -6.86 and -6.79 and bbox.ymin between 33.99 and 34.06").fetchall()
for n,c,g in q:
    p=wkb.loads(bytes(g)).centroid; print('GATE',n[:50],c,round(p.x,5),round(p.y,5))
G,P=pickle.load(open('data/bg.pkl','rb')); T=STRtree(G); R=20037508.342789244
M=lambda lo,la:Point(lo/180*R,math.log(math.tan(math.pi/4+math.radians(la)/2))/math.pi*R); k=math.cos(math.radians(34.02))
def rect(g):
    r=list(g.minimum_rotated_rectangle.exterior.coords); a=[(math.dist(a,b)*k,math.degrees(math.atan2(b[1]-a[1],b[0]-a[0]))) for a,b in zip(r,r[1:3])]; a.sort(reverse=True); return round(a[0][0],1),round(a[1][0],1),round(a[0][1]%180,1)
for n,lo,la in (('BabElHad',-6.84039,34.02194),('BabRouah',-6.83757,34.01282),('Lamrissa',-6.82028,34.03312),('Lakhmiss',-6.81795,34.03643),('Maalga',-6.8288,34.03842),('BorjKhanzira',-6.83552,34.03332),('BorjMellah',-6.82057,34.03259),('Cathedral',-6.83134,34.01787),('Rottembourg',-6.85098,34.02499),('Medersa',-6.82723,34.03988),('Parlement',-6.83649,34.01761),('BNRM',-6.84268,34.00792),('GareVille',-6.83695,34.01602),('Agdal',-6.85739,34.00121),('MMVI',-6.83288,34.01523),('MuseeOudaya',-6.8357,34.03049),('Congres',-6.79866,34.02241),('TheatreMV',-6.83326,34.02033),('Telecom',-6.8712,33.958),('Semaphore',-6.83534,34.03312)):
    i=T.nearest(M(lo,la)); g=G[i]; c=g.centroid; print(n,P[i][0] and P[i][0][:30],rect(g),'m2',round(g.area*k*k),'z',round(float(ele.merc(c.x,c.y)),1))
z=d.execute("select names.primary,class,st_aswkb(geometry) from 'data/infrastructure.parquet' where subtype='tower' and class in('defensive','watchtower','minaret')").fetchall()
for n,c,g in z:
    g=wkb.loads(bytes(g)); p=g.centroid
    if c=='minaret' or n: print('TOWER',n,c,g.geom_type,round(p.x,5),round(p.y,5))
b=d.execute("select names.primary,st_astext(st_simplify(geometry,0.00002)) from 'data/infrastructure.parquet' where names.primary like 'Pont Mohammed VI%'").fetchall(); print([ (x[0][:20],x[1][:300]) for x in b])
