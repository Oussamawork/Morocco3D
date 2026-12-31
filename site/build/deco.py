# trees (inside mapped woods and parks) and lit windows; both are decoration, not observations
import numpy as np,pickle,glob,math,mapbox_vector_tile as mvt,json
from shapely.geometry import shape,Point; from shapely import make_valid,contains_xy,prepare
R=20037508.342789244;O=(-6.8300,34.0220);OX=O[0]/180*R;OY=math.log(math.tan(math.pi/4+math.radians(O[1])/2))/math.pi*R;k=math.cos(math.radians(O[1]))
g=np.fromfile('web/data/dem.bin','<u2').reshape(560,720)/10.
import sys; sys.path.insert(0,'build'); import ele as EL; ele=EL.merc
rng=np.random.default_rng(5); S=2*R/2**14; T=[];cnt={}
G,P=pickle.load(open('data/bg.pkl','rb')); from shapely import STRtree; bt=STRtree(G)
for p in glob.glob('web/tiles/osm/14/*/*.pbf'):
    x,y=int(p.split('/')[-2]),int(p.split('/')[-1][:-4]); X0=-R+x*S;Y0=R-(y+1)*S; L=mvt.decode(open(p,'rb').read())
    for ln,ds in(('landcover',{'wood':1/120,'grass':1/900}),('landuse',{'cemetery':1/1500}),('park',{})):
        if ln not in L: continue
        e=L[ln]['extent']
        for f in L[ln]['features']:
            c=f['properties'].get('class'); q=ds.get(c)
            if not q or f['geometry']['type'] not in('Polygon','MultiPolygon'): continue
            s=make_valid(shape(f['geometry'])); a=s.area*(S/e*k)**2; n=rng.poisson(min(a*q,2500))
            if n<1: continue
            b=s.bounds; u=rng.uniform(b[0],b[2],n*3);v=rng.uniform(b[1],b[3],n*3); m=contains_xy(s,u,v)&(u>=0)&(u<e)&(v>=0)&(v<e); u,v=u[m][:n],v[m][:n]
            T+=[(X0+a_/e*S,Y0+b_/e*S,c=='wood') for a_,b_ in zip(u,v)]
T=np.array(T); print('trees',len(T))
if len(T)>32000: 
    d=np.hypot(T[:,0]-OX,T[:,1]-OY)*k; w=np.exp(-d/7000); T=T[rng.choice(len(T),32000,False,w/w.sum())]
hit=bt.query([Point(a,b) for a,b in T[:,:2]],predicate='within')[0]; T=np.delete(T,np.unique(hit),0)
sz=rng.uniform(4,9,len(T)); z=ele(T[:,0],T[:,1])
np.c_[(T[:,0]-OX)*k,(T[:,1]-OY)*k,z,sz].astype('<f4').tofile('web/data/trees.bin')
H=np.load('data/bh.npz'); gh=np.nan_to_num(np.where(np.isnan(H['osm']),H['gh'],H['osm']),nan=5); ar=H['area']; W=[]
idx=np.where((ar>45)&(gh>4))[0]
for i in idx:
    n=rng.poisson(.5+min(ar[i]*gh[i]/7000,14)*.8)
    if not n: continue
    q=G[i] if G[i].geom_type=='Polygon' else max(G[i].geoms,key=lambda a:a.area); c=np.array(q.exterior.coords); 
    if q.exterior.is_ccw: c=c[::-1]
    l=np.hypot(*np.diff(c,axis=0).T)
    for _ in range(min(n,14)):
        e=rng.choice(len(l),p=l/l.sum()); t=rng.uniform(.15,.85); a,b=c[e],c[e+1]; nx,ny=-(b[1]-a[1])/l[e],(b[0]-a[0])/l[e]
        W.append((a[0]+(b[0]-a[0])*t+nx*1.3,a[1]+(b[1]-a[1])*t+ny*1.3,rng.integers(0,max(1,int(gh[i]/3.1)))*3.1+1.9))
W=np.array(W); print('windows',len(W)); W=W if len(W)<70000 else W[rng.choice(len(W),70000,False)]
np.c_[(W[:,0]-OX)*k,(W[:,1]-OY)*k,ele(W[:,0],W[:,1])+W[:,2],rng.uniform(0,1,len(W))].astype('<f4').tofile('web/data/windows.bin')
