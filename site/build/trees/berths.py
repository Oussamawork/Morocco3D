import numpy as np,shapely,math,json; from align import geo,T; from pyproj import Transformer; from scipy import ndimage as nd; from shapely import STRtree
R0=20037508.342789244; OX=-6.83/180*R0; OY=math.log(math.tan(math.pi/4+math.radians(34.022)/2))/math.pi*R0; K=math.cos(math.radians(34.022)); TM=Transformer.from_crs(32629,3857,always_xy=True)
def L(p): x,y=TM.transform(*np.asarray(p,float).reshape(-1,2).T); return np.c_[(np.array(x)-OX)*K,(np.array(y)-OY)*K]
rng=np.random.default_rng(2); x0,y1=map(round,T.transform(-6.8450,34.0420)); m=np.load('riv.npy'); lum=m[:3].mean(0); ig,ia=geo('infrastructure',['class']); cl=ia['class'].to_pylist()
P=[];D=[];B=[]
for q,c in zip(ig,cl):
    if c!='pier' or q.geom_type!='LineString': continue
    p=shapely.get_coordinates(q); lo,la=T.transform(*p[0],direction='INVERSE')
    if not(-6.826<lo<-6.820 and 34.0275<la<34.033): continue
    u=p[-1]-p[0];l=np.hypot(*u);u/=l;n=np.array([-u[1],u[0]]); ax=1.6; end=l+(12 if l<118 else 8); P.append(np.r_[L(p[0]+n*ax)[0],L(p[0]+u*end+n*ax)[0]].round(1).tolist())
    if l<45: continue
    for sd in(1,-1):
        s=8.
        while s<end-2:
            ln=rng.choice([7.5,8.5,9.5,10.5,12,13.5],p=[.15,.2,.25,.2,.12,.08]); w=ln*.31+.8; g=np.arange(s,s+w,.5); t=ax+sd*np.arange(2,9,.5); X=p[0][0]+u[0]*g[:,None]+n[0]*t;Y=p[0][1]+u[1]*g[:,None]+n[1]*t; v=nd.map_coordinates(lum,[y1-Y-.5,X-x0-.5],order=1).mean()-np.median(lum[(m[3]<700)&(lum>0)][:9999:50])
            if v>430: c_=p[0]+u*(s+w/2)+n*(ax+sd*(1.4+ln/2)); d=n*(-sd if rng.random()<.6 else sd); o=L(c_)[0]; B.append([*o.round(1).tolist(),round(math.degrees(math.atan2(d[1],d[0]))),round(ln,1),2 if rng.random()<.45 else 3 if ln>10 else 1]); s+=w
            else: s+=1.
print('marina',len(B)); nm=len(B)
def at(lo,la,o): c=T.transform(lo,la); return [(c[0]+a,c[1]+b) for a,b in o]
tour=at(-6.8330,34.0335,[(-107,-108),(-40,-190)])+at(-6.8290,34.0300,[(-279,-48),(-92,-157),(32,-191),(218,-222)])+at(-6.8215,34.0265,[(-179,86),(-60,84),(20,80)]); cross=[at(-6.8290,34.0300,[(-152,-186),(-137,-124)]),at(-6.8290,34.0300,[(122,-240),(110,-180)])]
b=np.load('boats.npy'); lo,la=T.transform(b[:,0],b[:,1],direction='INVERSE'); ok=(b[:,2]>3.6)&(b[:,2]<17)&(b[:,3]<6)&(lo>-6.8349)&(lo<-6.8205)&(la>34.0262)&(la<34.0331)&~((lo>-6.8258)&(la>34.0281))&~((abs(lo+6.8207)<.0004)&(la<34.0280)); b=b[ok]; pt=shapely.points(b[:,:2])
hard=STRtree([q for q,c in zip(ig,cl) if c in('pier','breakwater','quay')]); ln=STRtree([shapely.LineString(tour)]+[shapely.LineString(c) for c in cross]); wg,_=geo('water'); wt=STRtree([shapely.buffer(q,-3) for q in wg if 'olygon' in q.geom_type])
z=np.ones(len(b),bool); z[hard.query(pt,predicate='dwithin',distance=5)[0]]=False; z[ln.query(pt,predicate='dwithin',distance=13)[0]]=False; w=np.zeros(len(b),bool); w[wt.query(pt,predicate='intersects')[0]]=True; b=b[z&w]; print('river',len(b),b[:,2].round(1))
for q in b: l=max(5,min(q[2]*.95,13)); B.append([*L(q[:2])[0].round(1).tolist(),round(math.degrees(q[4])),round(l,1),0 if l<8.5 else 1])
dh=T.transform(-6.83231,34.02899); print('dhow to piers',hard.query_nearest(shapely.points(dh),return_distance=True)[1], 'on water',len(wt.query(shapely.points(dh),predicate='intersects')))
for q in tour+cross[0]+cross[1]: print(round(shapely.distance(shapely.points(q),shapely.union_all(hard.geometries)),1),len(wt.query(shapely.points(q),predicate='intersects')),end=' | ')
o={'pontoons':P,'boats':B,'dhow':[*L(dh)[0].round(1).tolist(),round(math.degrees(2.5)),33],'tour':L(tour).round(1).tolist(),'cross':[L(c).round(1).tolist() for c in cross]}; json.dump(o,open('boats.json','w'),separators=(',',':')); print(len(open('boats.json').read()))
