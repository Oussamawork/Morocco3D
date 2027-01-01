# The ground around the Great Mosque of Salé and the Marinid Medersa: fills what the map data leaves open there, so that no aerial photo shows between the houses.
# -> web/guide/sale.txt (houses, in the form of medina.txt) and web/guide/sale-ground.txt (yards, paving, walls, benches, trees, lamps; read by web/js/sale-ground.js)
# Run in the folder site after build/streets.py. Needs web/packs, web/data, web/streets and, for the crowns seen in the photo, web/data/trees; pip install shapely numpy pillow
# sale-open.json: open places from OpenStreetMap (ODbL). The houses, yards, trees, benches and lamps are not mapped: lots cut along the neighbours, yards where the photo is green.
import os,sys;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from medina import *
import struct,shapely
C1=(262.9,2058.5);med=loc(-6.827233,34.039942)
zone=unary_union([Point(*loc(-6.82715,34.04049)).buffer(165),Point(*med).buffer(165)])
C=math.cos(.965);N=math.sin(.965);w=lambda x,z:(C1[0]+x*C+z*N,C1[1]+x*N-z*C)
mosque=Polygon([w(*p) for p in [(-66.4,-45.4),(-21.6,-45.4),(-21.6,-36.3),(-19.4,-26.4),(-4.8,-26.4),(-4.8,-21.2),(13.5,-21.2),(13.5,10),(-4.8,10),(-4.8,16.9),(-9,16.9),(-9,22),(-33,22),(-33,17.3),(-54.3,17.3),(-54.3,21.3),(-66.4,21.3)]])
mt=2.541;c2,n2=math.cos(mt),math.sin(mt);medersa=Polygon([(med[0]+x*c2+z*n2,med[1]+x*n2-z*c2) for x,z in [(-15.4,0),(7.2,0),(7.2,-10.4),(-15.4,-10)]])
steps=Point(*w(-45,17.3)).buffer(6.5)
H=[];tiles=set()
for id in ix['b3']['t']:
    z,x,y=map(int,id.split('/'));S=2*R/2**14;ox=(-R+(x+.5)*S-OX)*c;oy=(R-(y+.5)*S-OY)*c;sq=box(ox-S*c/2,oy-S*c/2,ox+S*c/2,oy+S*c/2)
    if sq.intersects(zone.buffer(80)):
        t=[b for b in tile(id) if b[3].intersects(zone.buffer(60))];H+=t
        if sq.intersects(zone): tiles.add((id,round(ox,1),round(oy,1),len(t)))
G=[];F=[]
for i in (-1,0,1,2):
    for j in (5,6,7):
        f=f'web/streets/{i}_{j}.json'
        if not os.path.exists(f):continue
        D=json.load(open(f));X,Y,k=i*320,j*320,.02
        for kd,an,dx,dy,di in D['g']:
            x=np.cumsum(dx)*k+X;y=np.cumsum(dy)*k+Y;t=np.cumsum(di).reshape(-1,3)
            p=unary_union([Polygon([(x[a],y[a]) for a in q]).buffer(.01) for q in t])
            if p.intersects(zone):G.append((kd,p.intersection(zone.buffer(40))))
        for x,y,a,l,d,h,s in D['f']:
            q=Point(x*k+X,y*k+Y)
            if q.within(zone.buffer(20)):F.append((q.x,q.y,a/1800*math.pi,l/10,d/10,h/10,s))
fb=[affinity.rotate(affinity.translate(box(-l/2,-d/2,l/2,d/2),x,y),a,origin=(x,y),use_radians=True) for x,y,a,l,d,h,s in F]
polys=lambda g:[q for q in getattr(g,'geoms',[g]) if q.geom_type=='Polygon' and not q.is_empty]
_d={}
def earth(x,y):
    X=(x/c+OX+R)/(2*R)*4096*256;Y=(R-(y/c+OY))/(2*R)*4096*256
    def px(i,j):
        k=f'12/{i>>8}/{j>>8}'
        if k not in _d:_d[k]=np.asarray(Image.open(io.BytesIO(raw('dem',k))).convert('RGB')).astype(float)
        p=_d[k][j&255,i&255];return p[0]*256+p[1]+p[2]/256-32768
    i,j=math.floor(X),math.floor(Y);p,q=X-i,Y-j
    return (px(i,j)*(1-p)+px(i+1,j)*p)*(1-q)+(px(i,j+1)*(1-p)+px(i+1,j+1)*p)*q
random.seed(7);O=json.load(open('build/sale-open.json'));g=lambda k:Polygon([loc(*p) for p in O[k][1]]).buffer(0)
SQ=g('outer1278131763');GAR=g('inner1278156541');CEM=g('w1557959904');BUILD=g('w1370370547');PARK=g('w971980180');PK2=g('w1370370535');SCH=Polygon([loc(*p) for p in O['w1370370546'][1]]).convex_hull
# the outlines in which sale-far.js clears the map's own houses
GATE=Polygon([w(*p) for p in [(-66.5,-46),(-21.5,-46),(-4,-27),(14,-21.5),(14,10.5),(-4,17.5),(-8.5,23),(-34,23),(-34,36),(-54,36),(-54,21.5),(-66.5,21.5)]]).union(Polygon([(med[0]+x*c2+z*n2,med[1]+x*n2-z*c2) for x,z in [(-17,13),(13,13),(8,-11.5),(-16.4,-11.5)]]))
import shapely
U_=lambda L:shapely.union_all([shapely.make_valid(q) for q in L],grid_size=.01)
hs=[b[3] for b in H if not GATE.contains(Point(*b[4]))];HU=U_(hs);FB=U_(fb)
road=U_([q for k,q in G if k==0]);stone=U_([q for k,q in G if k==2]);lane=U_([q for k,q in G if k==5]);oth=U_([q for k,q in G if k in(3,4,6)])
L=[l for l in lanes() if l.intersects(zone.buffer(40))];T=STRtree(L);NB=STRtree([b[3] for b in H])
opens=U_([SQ,CEM,BUILD,PARK,PK2,BUILD.buffer(7),SCH.buffer(8),oth,mosque.buffer(.3),medersa.buffer(.3),GATE])
free=zone.difference(U_([HU.buffer(.25),road.buffer(1.7),lane.buffer(.05),opens]+[l.buffer(1.5) for l in L]))
S17=2*R/2**17;cache={}
def col(x,y):
    X=(x/c+OX+R)/S17;Y=(R-y/c-OY)/S17;k=f'17/{int(X)}/{int(Y)}'
    if k not in cache:cache[k]=np.asarray(Image.open(io.BytesIO(raw('sat',k))).convert('RGB')).astype(float) if k in ix['sat']['t'] else None
    a=cache[k]
    if a is None:return np.full((1,3),128.)
    h,w_=a.shape[:2];i,j=int((Y%1)*h),int((X%1)*w_);return a[max(0,i-3):i+4,max(0,j-3):j+4].reshape(-1,3)
def ori(m):   # the long side of the nearest house
    q=H[NB.nearest(m)][3].minimum_rotated_rectangle.exterior.coords;a,b=max(zip(q,q[1:]),key=lambda s:math.dist(*s));return math.atan2(b[1]-a[1],b[0]-a[0])
core=free.buffer(-.9,join_style=2).buffer(.9,join_style=2).intersection(free)
lots=[]
def cut(gm,an,sx0,sy0):
    h=affinity.rotate(gm,-an,origin=(0,0),use_radians=True);X0,Y0,X1,Y1=h.bounds;nx=max(1,round((X1-X0)/sx0));ny=max(1,round((Y1-Y0)/sy0));sx,sy=(X1-X0)/nx,(Y1-Y0)/ny;out=[]
    for j in range(ny):
        off=random.random()*.5*sx if nx>1 else 0
        for i in range(-1,nx+1):
            for p in polys(h.intersection(box(X0+off+i*sx,Y0+j*sy,X0+off+(i+1)*sx,Y0+(j+1)*sy))):out.append(affinity.rotate(p,an,origin=(0,0),use_radians=True))
    return out
for q in polys(core):
    if q.area<5:continue
    if q.area<130:lots.append(q);continue
    lots+=cut(q,ori(q.representative_point()),9.5,10)
# small leftovers join the neighbour with which they share the longest side
big=[p for p in lots if p.area>=26 and not p.buffer(-1.5).is_empty];small=[p for p in lots if not(p.area>=26 and not p.buffer(-1.5).is_empty)]
for s in small:
    best=max(range(len(big)),key=lambda i:big[i].buffer(.1).intersection(s).area,default=None)
    if best is not None and big[best].buffer(.1).intersection(s).area>.25 and big[best].area+s.area<150:
        u=big[best].buffer(.06,join_style=2).union(s.buffer(.06,join_style=2)).buffer(-.06,join_style=2)
        if u.geom_type=='Polygon' and len(u.interiors)==0:big[best]=u;continue
    big.append(s)
import struct
def crowns():
    if not os.path.exists('web/data/trees/0_0.bin'):return []
    b=gzip.decompress(open('web/data/trees/0_0.bin','rb').read());n=struct.unpack('<I',b[:4])[0];o=4+n*16;out=[]
    for i in range(n):
        cx,cy,a,p=struct.unpack('<4i',b[4+i*16:20+i*16]);m=a+p;X=np.frombuffer(b,'<u2',m,o);Y=np.frombuffer(b,'<u2',m,o+m*2);h=np.frombuffer(b,'u1',m,o+m*6);o+=m*8
        out+=[(cx*500+X[j]/128,cy*500+Y[j]/128,h[j]/10) for j in range(m)]
    return out
CR=[q for q in crowns() if zone.contains(Point(q[0],q[1]))];CT=STRtree([Point(q[0],q[1]) for q in CR]);print('crowns',len(CR))
new=[];yard=[];trees=[]
for p in big:
    if p.geom_type!='Polygon' or p.area<5:continue
    p=Polygon(p.exterior).simplify(.9 if p.area>20 else .4)
    if p.buffer(-.5).is_empty or p.intersection(stone).area>.5*p.area and (p.buffer(-1.9).is_empty or p.area<60 and p.distance(HU)>3):continue
    m=p.representative_point();k=col(m.x,m.y).mean(0);near=[H[i] for i in NB.query(m.buffer(35))] or [H[NB.nearest(m)]];near.sort(key=lambda b:b[3].distance(m))
    green=k[1]>k[0]*1.01 and k.mean()<135;dark=k.mean()<88
    has=len(CT.query(p,predicate='contains'))
    if (has or green or dark and random.random()<.6 or random.random()<.07) and p.area>(8 if has else 18):yard.append((p,green or dark and has>0));continue
    hh=float(np.median([b[2] for b in near[:12]]));hh=min(11,max(4.5,hh*random.uniform(.8,1.2)))if p.area>20 else random.uniform(2.7,3.4)
    if p.exterior.is_ccw is False:p=Polygon(list(p.exterior.coords)[::-1])
    cs=list(p.exterior.coords)[:-1];r0=next((i for i,q in enumerate(cs) if GATE.distance(Point(*q))>.3),None)
    if r0 is None:continue
    p=Polygon(cs[r0:]+cs[:r0])   # closeups.js takes a house away when its first corner is in the cleared outline
    new.append((m,min(near[0][1],near[min(1,len(near)-1)][1]),hh,p))
NU=U_([n[3] for n in new])
print('free',round(free.area),'houses',len(new),round(NU.area),'yards',len(yard),round(sum(y[0].area for y in yard)))
ALLH=U_([HU,NU])
STAND=U_(hs+[NU])
GR=[]   # kind, angle, polygon (kind + 8: a little higher, lies on other ground)
def ground(k,gm,an=None,step=10):
    gm=gm.buffer(0)
    for q in polys(gm):
        if q.area<.6:continue
        a=ori(q.representative_point()) if an is None else an
        x0_,y0_,x1_,y1_=q.bounds
        for i in range(math.floor(x0_/step),math.ceil(x1_/step)):
            for j in range(math.floor(y0_/step),math.ceil(y1_/step)):
                for r in polys(q.intersection(box(i*step,j*step,(i+1)*step,(j+1)*step))):
                    if len(r.interiors):
                        h0=r.interiors[0].centroid.x;b=r.bounds
                        rs=[z for s in (box(b[0],b[1],h0,b[3]),box(h0,b[1],b[2],b[3])) for z in polys(r.intersection(s))]
                    else:rs=[r]
                    for z in rs:
                        z=Polygon(z.exterior).simplify(.14)
                        if z.area>.4:GR.append((k,a,z))
YU=U_([y[0] for y in yard])
for p,gr in yard:ground(3 if gr else 2,p)
# what is still open: setts up to the walls, and a bit below them
done=U_([lane,stone,road,oth,YU,mosque,medersa])
rest=zone.difference(U_([STAND.buffer(-.3,join_style=2),done]));rest=rest.buffer(-.12,join_style=2).buffer(.12,join_style=2);ground(5,rest,None,20);print('setts',round(rest.area))
WL=[]   # walls and fronts as boxes: x, y, angle, length, depth, height, shop
def wall(ring,h,d=.3,skip=None,door=False,inside=None):
    cs=list(ring.coords)
    for a,b in zip(cs,cs[1:]):
        l=math.dist(a,b)
        if l<.5:continue
        n=max(1,round(l/8))
        for i in range(n):
            A=[a[t]+(b[t]-a[t])*i/n for t in(0,1)];B_=[a[t]+(b[t]-a[t])*(i+1)/n for t in(0,1)];m=Point((A[0]+B_[0])/2,(A[1]+B_[1])/2)
            if skip is not None and m.distance(skip)<.7:continue
            an=math.atan2(B_[1]-A[1],B_[0]-A[0]);WL.append([m.x,m.y,an,l/n+d*.9,d,h,0])
for p,gr in yard:
    wall(p.exterior,2.6,skip=ALLH)
    if p.area>24 and not len(CT.query(p,predicate='contains')):
        q=p.representative_point();trees.append((q.x,q.y,random.uniform(4.5,7),random.uniform(3.6,5.4),random.choice([0,0,0,2,3,1]) ))

far=lambda P,d:[P.exterior.interpolate(i*P.exterior.length/max(1,round(P.exterior.length/d))) for i in range(max(1,round(P.exterior.length/d)))]
gan=math.degrees;qr=GAR.minimum_rotated_rectangle.exterior.coords;ga=math.atan2(qr[1][1]-qr[0][1],qr[1][0]-qr[0][0]);gc=GAR.centroid
# the big square: a frame and bands of setts in the slabs, trees at the edge, benches and lamps round the bed
open_=SQ.difference(U_([HU.buffer(.3),NU.buffer(.3),road.buffer(.6),PK2.buffer(.6)]));open_=max(polys(open_),key=lambda p:p.area);body=open_.difference(GAR.buffer(1.4,join_style=2))
bands=[open_.buffer(-1.6,join_style=2).difference(open_.buffer(-2.6,join_style=2)),GAR.buffer(2.6,join_style=2).difference(GAR.buffer(1.4,join_style=2))]
for i in range(-5,6):
    for t in (0,math.pi/2):bands.append(affinity.rotate(affinity.translate(box(-60,-.3,60,.3),gc.x,gc.y+i*10.5),ga+t,origin=(gc.x,gc.y),use_radians=True).intersection(open_.buffer(-1.6,join_style=2)).difference(GAR.buffer(1.4,join_style=2)))
ground(13,U_(bands),ga,14)
bench=[];lamp=[]
edge=Polygon(open_.exterior).buffer(-4,join_style=2);edge=max(polys(edge),key=lambda p:p.area)
ok=lambda q,r:q.distance(road)>r and q.distance(ALLH)>r
for i,q in enumerate(far(edge,8.5)):
    if not ok(q,2.6) or q.distance(GAR)<5:continue
    if i%3==2:lamp.append((q.x,q.y,earth(q.x,q.y)+4.6))
    else:trees.append((q.x,q.y,random.uniform(6,8),random.uniform(4,5.2),0 if i%2 else 2))
cs=list(GAR.buffer(3.6,join_style=2).exterior.coords)
for a,b in zip(cs,cs[1:]):
    l=math.dist(a,b)
    if l<4:continue
    an=math.atan2(b[1]-a[1],b[0]-a[0]);lamp.append((a[0],a[1],earth(*a)+4.6))
    for t in (.3,.7):bench.append((a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,an))
for q in far(GAR.buffer(-3),9):trees.append((q.x,q.y,random.uniform(7,9),random.uniform(4,5),1 if len(trees)%2 else 0))
# the old cemetery is grass behind a low wall, the building plot bare earth
AP=lambda P:P.intersection(zone.buffer(30)).difference(U_([HU.buffer(.2),NU.buffer(.2),road.buffer(1.8)]))
cem=AP(CEM);ground(11,cem,0,14);plot=AP(BUILD);ground(12,plot,0,14)
for P0,h in((cem,1.5),(plot,2.2)):
    for p in polys(P0):
        if p.area>60:wall(Polygon(p.exterior).simplify(.4).exterior,h,skip=ALLH)
WL=[q for q in WL if zone.buffer(14).contains(Point(q[0],q[1]))]
# the small square between the steps of the great gate and the door of the Medersa: slabs with a frame, three trees, lamps
small_=Polygon([w(*p) for p in [(-53.4,24.6),(-34.6,24.6),(-34.6,36.5),(-53.4,36.5)]]).difference(U_([STAND.buffer(.3),medersa.buffer(.5)]));small_=max(polys(small_),key=lambda p:p.area);print('square',round(small_.area))
inner_=small_.buffer(-.9,join_style=2);ground(18,inner_,.965,14);ground(21,small_.difference(inner_),.965,14)
for u,v,h in((-38,28,5),(-44,34.8,5.4)):
    q=Point(*w(u,v))
    if small_.contains(q):trees.append((q.x,q.y,h,h*.58,0))
    else:print('no tree',u,v)
for u,v in((-38.6,31.4),(-51.6,34.8),(-38.6,25.4),(-51.4,25.4)):
    q=Point(*w(u,v))
    if small_.contains(q):lamp.append((q.x,q.y,earth(q.x,q.y)+4.2))
    else:print('no lamp',u,v)
ids=[];buf=bytearray()
def put(n):
    n=int(round(n));n=-2*n-1 if n<0 else 2*n
    while n>127:buf.append(n&127|128);n>>=7
    buf.append(n)
id,ox,oy,_=list(tiles)[0];put(len(new))
for m,zz,hh,p in sorted(new,key=lambda o:-o[3].area):
    P_=list(p.exterior.coords)[:-1];put(zz*10);put(hh*10);put(len(P_));x=y=0
    for a,b in P_:u,v=round((a-ox)*10),round((b-oy)*10);put(u-x);put(v-y);x,y=u,v
one=base64.b64encode(buf).decode();n1=len(buf);buf=bytearray();x=y=0
def xy(a,b):
    global x,y;u,v=round(a*10),round(b*10);put(u-x);put(v-y);x,y=u,v
GR.sort(key=lambda q:(math.floor(q[2].exterior.coords[0][0]/20),math.floor(q[2].exterior.coords[0][1]/20)))
put(len(GR))
for k,a,p in GR:
    P_=list(p.exterior.coords)[:-1];put(k);put(math.degrees(a)%180);put(len(P_))
    for q in P_:xy(*q)
put(len(WL))
for X_,Y_,a,l,dd,h,s in WL:xy(X_,Y_);put(math.degrees(a)%360);put(l*10);put(dd*10);put(h*10);put(s)
put(len(bench))
for X_,Y_,a in bench:xy(X_,Y_);put(math.degrees(a)%180)
trees.sort(key=lambda t:t[4]==1);put(len(trees));put(sum(t[4]!=1 for t in trees))
for X_,Y_,h,w_,k in trees:xy(X_,Y_);put(earth(X_,Y_)*10);put(h*10);put(w_*10);put(k)
put(len(lamp))
for X_,Y_,z in lamp:xy(X_,Y_);put(z*10)
open('web/guide/sale.txt','w').write(id+'\n'+one);open('web/guide/sale-ground.txt','w').write(base64.b64encode(buf).decode())
print('houses',n1,'ground',len(buf),'polys',len(GR),'walls',len(WL),'trees',len(trees),'lamps',len(lamp),'benches',len(bench))
