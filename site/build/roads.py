# car paths, bridge decks, and heights for everything that runs on rails
import duckdb,json,math,numpy as np,collections,os
from shapely import wkb,line_merge,MultiLineString; from shapely.geometry import LineString
d=duckdb.connect(); d.execute('load spatial'); K=(92300,110900)
g=np.fromfile('web/data/dem.bin','<u2').reshape(560,720)/10.; wm=np.load('data/wm.npy'); T=json.load(open('data/dem_t.json'))
W,N,E,S=-7.05,34.15,-6.62,33.86
import sys; sys.path.insert(0,'build'); import ele as EL
def ele(x,y): return float(EL.ll(x,y))
def wet(x,y):
    j=int((x-T[2])/T[0]);i=int((y-T[5])/T[4]); return bool(wm[i,j]) if 0<=i<wm.shape[0] and 0<=j<wm.shape[1] else False
def dens(c,st):
    L=LineString([(x*K[0],y*K[1]) for x,y in c]); n=max(2,int(L.length/st)+1); q=np.linspace(0,L.length,n); return np.array([L.interpolate(t).coords[0] for t in q])/K,q
def profile(c,st=12,smooth=5,clear=9.):
    """ground height along a line; water crossings are bridged between the banks"""
    p,q=dens(c,st); z=EL.ll(p[:,0],p[:,1]); raw=z.copy(); w=np.array([wet(x,y) for x,y in p]); br=np.zeros(len(p),bool); i=0
    while i<len(p):
        if w[i]:
            j=i
            while j+1<len(p) and w[j+1]: j+=1
            if (j-i+1)*st>=24:
                a=max(0,i-max(4,int(60/st)));b=min(len(p)-1,j+max(4,int(60/st))); za=max(z[a],3.);zb=max(z[b],3.); t=np.linspace(0,1,b-a+1)
                top=max(clear,(za+zb)/2); z[a:b+1]=za+(zb-za)*t+(top-(za+zb)/2)*np.sin(t*np.pi)**.7; br[a:b+1]=True
            i=j
        i+=1
    if len(z)>smooth: z=np.convolve(np.pad(z,smooth//2,'edge'),np.ones(smooth)/smooth,'valid')
    z=np.where(br,z,np.maximum(z,raw))+.15
    return p,q,z,br
decks=[]
def deck(p,z,br,w,kind):
    i=0
    while i<len(p):
        if br[i]:
            j=i
            while j+1<len(p) and br[j+1]: j+=1
            if j-i>=2: decks.append({'w':w,'k':kind,'p':[[round(x,6),round(y,6),round(float(h),1)] for (x,y),h in zip(p[i:j+1],z[i:j+1])]})
            i=j
        i+=1
rail=json.load(open('web/data/rail.json'))
def thin(p,z):
    L=LineString([(x*K[0],y*K[1],h*3) for (x,y),h in zip(p,z)]).simplify(.8); return [[round(a/K[0],6),round(b/K[1],6),round(c/3,1)] for a,b,c in L.coords]
for l,v in rail['tram'].items():
    for r in v:
        p,q,z,br=profile([c[:2] for c in r['coords']],10,7); r['coords']=thin(p,z); deck(p,z,br,7,'tram')
rail['shapes']=[thin(*(lambda a:(a[0],a[2]))(profile([c[:2] for c in s],20,9,12))) for s in rail['shapes']]
json.dump(rail,open('web/data/rail.json','w'),ensure_ascii=False,separators=(',',':'))
R=d.execute("select st_aswkb(geometry),class from 'data/segment.parquet' where subtype='road' and class in('motorway','trunk','primary','secondary','tertiary') and bbox.xmin>-6.96 and bbox.xmax<-6.68").fetchall()
by=collections.defaultdict(list)
for b,c in R: by[c].append(wkb.loads(bytes(b)))
out=[];wd={'motorway':13,'trunk':11,'primary':10,'secondary':8,'tertiary':7}
for c,L in by.items():
    m=line_merge(MultiLineString(L)); 
    for s in (m.geoms if m.geom_type=='MultiLineString' else [m]):
        co=[p[:2] for p in s.coords]; p,q,z,br=profile(co,14,5)
        deck(p,z,br,wd[c],c)
        if q[-1]>(180 if c!='tertiary' else 320): out.append({'c':c,'l':round(q[-1]),'p':thin(p,z)})
rl=[wkb.loads(bytes(r[0])) for r in d.execute("select st_aswkb(geometry) from 'data/segment.parquet' where subtype='rail' and class='standard_gauge'").fetchall()]
for s in rl:
    p,q,z,br=profile([c[:2] for c in s.coords],15,7,12); deck(p,z,br,9,'rail')
json.dump(decks,open('web/data/decks.json','w'),separators=(',',':')); json.dump(out,open('web/data/roads.json','w'),separators=(',',':'))
print('decks',len(decks),collections.Counter(x['k'] for x in decks),'roads',len(out),'km',sum(o['l'] for o in out)/1e3,[os.path.getsize('web/data/'+f)//1000 for f in('decks.json','roads.json','rail.json')])
print('river wet?',wet(-6.8235,34.0285),wet(-6.819,34.0265),'ele udaya',ele(-6.836,34.0313),'hassan',ele(-6.8228,34.024),'tower',ele(-6.805,34.019),'agdal',ele(-6.85,33.998))
