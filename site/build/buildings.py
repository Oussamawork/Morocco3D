# buildings: Overture footprints + best height + satellite tint -> MVT tiles z12..14
import duckdb,pickle,math,numpy as np,collections,os,gzip,json
from shapely import wkb,STRtree,transform,make_valid,box,intersection; from shapely.geometry import mapping
from PIL import Image; import mapbox_vector_tile as mvt
R=20037508.342789244
d=duckdb.connect(); d.execute('load spatial')
rows=d.execute("select st_aswkb(geometry),height,num_floors,names.primary,coalesce(class,subtype),min_height from 'data/building.parquet'").fetchall()
def M(a): return np.c_[a[:,0]/180*R, np.log(np.tan(np.pi/4+np.radians(a[:,1])/2))/np.pi*R]
G=[transform(wkb.loads(bytes(r[0])),M) for r in rows]; c2=math.cos(math.radians(34.02))
gg,gv=pickle.load(open('data/gba.pkl','rb')); gv=np.array(gv); t=STRtree(gg)
cen=[g.representative_point() for g in G]; q=t.query(cen,predicate='within'); gh=np.full(len(G),np.nan); gh[q[0]]=gv[q[1]]
# leftovers: overlap of any kind
left=np.where(np.isnan(gh))[0]; q=t.query([G[i] for i in left],predicate='intersects'); 
for a,b in zip(*q):
    i=left[a]; gh[i]=np.nanmax([gh[i],gv[b]])
osm=np.array([r[1] or (r[2]*3.2+.6 if r[2] else np.nan) for r in rows],float); area=np.array([g.area for g in G])*c2*c2
ok=~np.isnan(osm)&~np.isnan(gh)&(osm>2.5)&(osm<60); print('gba cover',np.mean(~np.isnan(gh)).round(3),'known',int(np.sum(~np.isnan(osm))),'pairs',ok.sum())
print('median known',np.median(osm[ok]),'gba',np.median(gh[ok]),'corr',np.corrcoef(osm[ok],gh[ok])[0,1].round(3))
for lo,hi in((0,3),(3,5),(5,8),(8,12),(12,20),(20,60)):
    m=ok&(gh>=lo)&(gh<hi); print(lo,hi,m.sum(),np.median(osm[m]) if m.any() else None)
np.savez('data/bh.npz',osm=osm,gh=gh,area=area)
pickle.dump((G,[(r[3],r[4],r[5]) for r in rows]),open('data/bg.pkl','wb'))
