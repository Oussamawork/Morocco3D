import pickle,math,numpy as np,collections,os,json
from shapely import make_valid,box,STRtree; from shapely.geometry import mapping
from concurrent.futures import ProcessPoolExecutor
from PIL import Image; import mapbox_vector_tile as mvt
R=20037508.342789244
G,P=pickle.load(open('data/bg.pkl','rb')); z=np.load('data/bh.npz'); osm,gh,area=z['osm'],z['gh'],z['area']; N=len(G)
g=np.where(gh<8,np.maximum(gh,4.2),np.where(gh>18,18+(gh-18)*.5,gh)); g=np.where(np.isnan(gh),np.clip(4+np.sqrt(np.maximum(area,1))*.25,4,9),g)
g=np.where(area<25,np.minimum(g,3.5),g)
h=np.where(np.isnan(osm),g,osm); bad=(~np.isnan(osm))&(osm>40)&(gh<osm*.45)&(area<2500)
src=np.where(np.isnan(osm),np.where(np.isnan(gh),'e','g'),'o')
names=[p[0] or '' for p in P]
KEEP=('Tour Mohamed VI','Tour Maroc Telecom','Immeuble saada','Tour Hassan')
for i in np.where(bad)[0]:
    if not names[i].startswith(KEEP) and not (gh[i]>18): h[i]=g[i]; src[i]='g'
drop=set(i for i,n in enumerate(names) if n.startswith(('Tour Mohamed VI','Tour Hassan','Mosquée Hassan مسجد','Mausolée Mohammed V')))
def ll(x,y): return x/R*180, math.degrees(2*math.atan(math.exp(y/R*math.pi))-math.pi/2)
cx=np.array([g_.centroid.x for g_ in G]);cy=np.array([g_.centroid.y for g_ in G])
extra=json.load(open('data/drop.json')) if os.path.exists('data/drop.json') else []
for lo,la,r in extra:
    X=lo/180*R;Y=math.log(math.tan(math.pi/4+math.radians(la)/2))/math.pi*R
    drop|=set(np.where(np.hypot(cx-X,cy-Y)*math.cos(math.radians(la))<r)[0])
print('dropped for models',len(drop),[names[i] for i in drop if names[i]][:20])
# tint from the satellite tiles
S=2*R/2**14; tx=((cx+R)/S); ty=((R-cy)/S); cache={}; col=np.full((N,3),200.)
for i in range(N):
    k=(int(tx[i]),int(ty[i]))
    if k not in cache:
        p=f'web/tiles/sat/14/{k[0]}/{k[1]}.jpg'; cache[k]=np.asarray(Image.open(p).convert('RGB')) if os.path.exists(p) else None
    a=cache[k]
    if a is not None: col[i]=a[int(ty[i]%1*256),int(tx[i]%1*256)]
lum=col.mean(1,keepdims=True); rng=np.random.default_rng(3)
c=lum+(col-lum)*.32; c=c/np.maximum(lum,1)*np.clip(168+(lum-90)*.5,165,240)*rng.uniform(.95,1.05,(N,1))+np.array([4,0,-7])
from scipy.cluster.vq import kmeans2
C,lab=kmeans2(c[rng.choice(N,20000)],28,seed=1,minit='++'); lab=np.argmin(((c[:,None]-C[None])**2).sum(2),1)
HEX=['#%02x%02x%02x'%tuple(np.clip(x,0,250).astype(int)) for x in C]
big=area>=0
def tiles(a):
    zz,xs=a; s=2*R/2**zz; out=[]; tol={12:6,13:3,14:.35}[zz]
    sel={12:(area>1100)|(h>24),13:(area>230)|(h>16),14:area>0}[zz]
    for x in xs:
        for y in YR[zz]:
            b=(-R+x*s,R-(y+1)*s,-R+(x+1)*s,R-y*s); m=np.where(sel&(cx>=b[0])&(cx<b[2])&(cy>=b[1])&(cy<b[3]))[0]; F=[]
            for i in m:
                if i in drop: continue
                q=G[i].simplify(tol)
                if q.is_empty or not q.is_valid: q=G[i]
                p={'h':round(float(h[i]),1),'c':HEX[lab[i]],'i':int(i)%97}
                if zz==14:
                    p['s']=str(src[i])
                    if names[i]: p['n']=names[i][:80]
                F.append({'geometry':q,'properties':p})
            if F:
                # features stay whole in the tile of their centroid: no seams, no doubled walls
                d=mvt.encode([{'name':'b','features':F}],default_options={'quantize_bounds':b,'extents':8192 if zz==14 else 4096,'y_coord_down':False})
                pth=f'web/tiles/bld/{zz}/{x}/{y}.pbf'; os.makedirs(os.path.dirname(pth),exist_ok=True); open(pth,'wb').write(d); out.append((len(F),len(d)))
    return zz,len(out),sum(o[0] for o in out),sum(o[1] for o in out)
def rng_(z):
    s=2*R/2**z; return range(int((cx.min()+R)/s),int((cx.max()+R)/s)+1),range(int((R-cy.max())/s),int((R-cy.min())/s)+1)
XR={};YR={}
for zz in(12,13,14): XR[zz],YR[zz]=rng_(zz)
if __name__=='__main__':
    print('sources',collections.Counter(src),'heights p5/50/95',np.percentile(h,[5,50,95]),HEX)
    J=[(zz,list(XR[zz])[k::4]) for zz in(12,13,14) for k in range(4)]
    with ProcessPoolExecutor(4) as ex:
        t=collections.Counter()
        for zz,n,f,b in ex.map(tiles,J): t[zz,'tiles']+=n;t[zz,'f']+=f;t[zz,'MB']+=b/1e6
    print(dict(t))
