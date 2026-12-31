# ramparts, defensive towers, trees from the satellite's own vegetation signal
import duckdb,json,math,numpy as np,sys; sys.path.insert(0,'build'); import ele; from shapely import wkb,STRtree,points; from shapely.geometry import LineString
import pickle; d=duckdb.connect(); d.execute('load spatial'); R=20037508.342789244; mer=lambda la:np.log(np.tan(np.pi/4+np.radians(la)/2))/np.pi*R; OX=-6.83/180*R;OY=mer(34.022);k=math.cos(math.radians(34.022))
L=lambda a:np.c_[(a[:,0]/180*R-OX)*k,(mer(a[:,1])-OY)*k]; W=[];tot=0
for g,c in d.execute("select st_aswkb(geometry),class from 'data/infrastructure.parquet' where class='city_wall'").fetchall():
    g=wkb.loads(bytes(g)); lines=[g] if g.geom_type=='LineString' else [LineString(g.exterior.coords)]
    for l in lines:
        a=np.array(l.coords)[:,:2]; p=LineString(L(a)); n=max(2,int(p.length/14)+1); q=sorted(set([p.project(p.interpolate(t)) for t in np.linspace(0,p.length,n)]+[p.project(__import__('shapely').Point(v)) for v in L(a)])); s=[p.interpolate(t).coords[0] for t in q]; e=ele.merc([x/k+OX for x,y in s],[y/k+OY for x,y in s]); W.append([[round(x,1),round(y,1),round(float(z),1)] for (x,y),z in zip(s,e)]); tot+=p.length
TW=[]
for g, in d.execute("select st_aswkb(geometry) from 'data/infrastructure.parquet' where class='defensive' and subtype='tower'").fetchall():
    g=wkb.loads(bytes(g)); 
    if g.geom_type!='Polygon': continue
    r=L(np.array(g.minimum_rotated_rectangle.exterior.coords)); c=r[:4].mean(0); w=math.dist(r[0],r[1]);h=math.dist(r[1],r[2])
    if max(w,h)<26: TW.append([round(c[0],1),round(c[1],1),round(float(ele.merc(c[0]/k+OX,c[1]/k+OY)),1),round(w,1),round(h,1),round(math.atan2(r[1][1]-r[0][1],r[1][0]-r[0][0]),3)])
json.dump({'w':W,'t':TW},open('web/data/walls.json','w'),separators=(',',':')); print('walls',len(W),round(tot/1000,1),'km towers',len(TW))
# trees: NDVI at 2.5 m; dense and dark in red = canopy, not lawn
m=np.load('sr/med.npy',mmap_mode='r'); r=np.asarray(m[0]).astype('f4');n=np.asarray(m[3]).astype('f4'); from scipy import ndimage as nd
v=(n-r)/(n+r+1); tex=nd.generic_gradient_magnitude(nd.gaussian_filter(n,1),nd.sobel); can=(v>.52)&(r<900)&(n>2600)&(n<8200); lawn=nd.uniform_filter((n>6800).astype('f4'),9)>.6; can&=~lawn; print('canopy km2',can.sum()*6.25/1e6)
from pyproj import Transformer; T=Transformer.from_crs(32629,3857,always_xy=True); rng=np.random.default_rng(4); iy,ix=np.where(can)
E=688000+(ix+.5)*2.5;N=3776000-(iy+.5)*2.5; x,y=T.transform(E,N); X=(x-OX)*k;Y=(y-OY)*k; dist=np.hypot(X,Y); w=np.exp(-dist/5200)+.05; tx=np.clip(tex[iy,ix]/np.percentile(tex[can],70),.25,1.6); w*=tx
keep=rng.choice(len(X),110000,False,w/w.sum()); X=X[keep]+rng.uniform(-1.2,1.2,110000);Y=Y[keep]+rng.uniform(-1.2,1.2,110000)
G=pickle.load(open('data/bg.pkl','rb'))[0]; hit=STRtree(G).query(points(X/k+OX,Y/k+OY),predicate='within')[0]; ok=np.ones(len(X),bool); ok[hit]=False; X,Y=X[ok],Y[ok]
z=ele.merc(X/k+OX,Y/k+OY); ok=z>1; X,Y,z=X[ok],Y[ok],z[ok]; sz=rng.gamma(9,.75,len(X)).clip(3.2,13)
# grouped in 1 km cells so that far cells can be skipped
cell=np.floor(X/1000).astype(int)*1000+np.floor(Y/1000).astype(int); o=np.argsort(cell,kind='stable'); X,Y,z,sz,cell=[a[o] for a in(X,Y,z,sz,cell)]; u,st,ct=np.unique(cell,return_index=True,return_counts=True)
np.c_[X,Y,z,sz].astype('<f4').tofile('web/data/trees.bin'); json.dump([[int(math.floor(X[s]/1000)),int(math.floor(Y[s]/1000)),int(s),int(c)] for s,c in zip(st,ct)],open('web/data/trees.json','w'),separators=(',',':')); print('trees',len(X),'cells',len(u))
