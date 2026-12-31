# sea + Bouregreg surface mesh; then flatten the terrain below it
import mapbox_vector_tile as mvt,glob,math,json,numpy as np,pickle
from shapely.geometry import shape,box,Polygon; from shapely import unary_union,constrained_delaunay_triangles,make_valid,get_coordinates,transform
R=20037508.342789244; O=(-6.8300,34.0220); LA=O[1]
OX=O[0]/180*R;OY=math.log(math.tan(math.pi/4+math.radians(LA)/2))/math.pi*R; k=math.cos(math.radians(LA))
def load(z,bb):
    out=[]; s=2*R/2**z
    for p in glob.glob(f'web/tiles/osm/{z}/*/*.pbf'):
        x,y=int(p.split('/')[-2]),int(p.split('/')[-1][:-4]); X0=-R+x*s;Y0=R-(y+1)*s
        t=box(X0,Y0,X0+s,Y0+s)
        if not t.intersects(bb): continue
        L=mvt.decode(open(p,'rb').read()).get('water')
        if not L: continue
        e=L['extent']
        for f in L['features']:
            if f['properties'].get('class') in('swimming_pool',): continue
            g=make_valid(shape(f['geometry'])); g=transform(g,lambda a:np.c_[X0+a[:,0]/e*s,Y0+a[:,1]/e*s]); out.append(g.intersection(t.buffer(.01)))
    return unary_union(out)
def mb(w,s,e,n): 
    f=lambda la:math.log(math.tan(math.pi/4+math.radians(la)/2))/math.pi*R
    return box(w/180*R,f(s),e/180*R,f(n))
inner=mb(-7.02,33.88,-6.66,34.13); outer=mb(-7.55,33.5,-6.3,34.55)
a=load(13,inner).intersection(inner); b=load(10,outer).intersection(outer.difference(inner))
u=unary_union([a.buffer(1),b.buffer(1)]); big=max(u.geoms,key=lambda g:g.area) if u.geom_type!='Polygon' else u
big=big.simplify(2.5); print('water km2',big.area*k*k/1e6,'pts',len(get_coordinates(big)),'holes',len(big.interiors))
tri=constrained_delaunay_triangles(big); V={};I=[]
for t in tri.geoms:
    for x,y in list(t.exterior.coords)[:3]: I.append(V.setdefault((round((x-OX)*k,1),round((y-OY)*k,1)),len(V)))
v=np.array(list(V)).astype('<f4'); i=np.array(I).astype('<u4')
open('web/data/water.bin','wb').write(np.array([len(v),len(i)],'<u4').tobytes()+v.tobytes()+i.tobytes()); print('verts',len(v),'tris',len(i)//3)
pickle.dump(big,open('data/water.pkl','wb'))
