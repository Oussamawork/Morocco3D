# The ground around the aqueduct over Avenue Sidi Mohammed and around Sidi Ben Achir in Salé: what the map data leaves open there, so that no aerial photo shows.
# -> web/guide/salesights-ground.txt (ground, trees and bushes; read by web/js/sale-ground.js)
#   python3 build/salesights.py OSMDIR     in the folder site, after build/streets.py. Needs web/packs, web/data, web/streets and, for the crowns seen in the photo, web/data/trees; pip install shapely numpy pillow
# OSMDIR holds a.json (bbox -6.8205,34.0440,-6.8115,34.0512) and b.json (-6.8350,34.0390,-6.8265,34.0460) from api.openstreetmap.org/api/0.6/map.json: coast, walls and paths (ODbL).
# How green or how rocky the ground is comes from the colour of the aerial photo; yards, worn edges, small paths, bushes and young trees are filled in by eye, not mapped.
import os,sys;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from medina import *
import shapely
U=lambda L:shapely.union_all([shapely.make_valid(q) for q in L if not q.is_empty],grid_size=.01) if L else Polygon()
polys=lambda g:[q for q in getattr(g,'geoms',[g]) if q.geom_type=='Polygon' and q.area>.3]
N={};WAY=[]
for f in('a','b'):
    for e in json.load(open(f'{sys.argv[1]}/{f}.json'))['elements']:
        if e['type']=='node':N[e['id']]=loc(e['lon'],e['lat'])
        elif e['type']=='way':WAY.append(e)
line=lambda e:LineString([N[i] for i in e['nodes'] if i in N]);tag=lambda e,k:(e.get('tags') or {}).get(k)
A=loc(-6.8162,34.0477);B=loc(-6.83149,34.04267);ZA=Point(*A).buffer(235,quad_segs=4);ZB=Point(*B).buffer(265,quad_segs=4).intersection(box(-319,1900,400,2700))
coast=[line(e) for e in WAY if tag(e,'natural')=='coastline']
# land lies to the left of a coastline
sea=U([Polygon(list(l.coords)+[(l.coords[-1][0]-900,l.coords[-1][1]+900),(l.coords[0][0]-900,l.coords[0][1]+900)]).buffer(0) for l in coast if l.intersects(ZB)]);ZB=ZB.difference(sea)
zone=ZA.union(ZB);print('zone',round(ZA.area),round(ZB.area))
S17=2*R/2**17;cache={}
def col(x,y,r=3):
    X=(x/c+OX+R)/S17;Y=(R-y/c-OY)/S17;k=f'17/{int(X)}/{int(Y)}'
    if k not in cache:cache[k]=np.asarray(Image.open(io.BytesIO(raw('sat',k))).convert('RGB')).astype(float) if k in ix['sat']['t'] else None
    a=cache[k]
    if a is None:return np.array([150.,140,120])
    h,w=a.shape[:2];i,j=int(Y%1*h),int(X%1*w);return a[max(0,i-r):i+r+1,max(0,j-r):j+r+1].reshape(-1,3).mean(0)
green=lambda x,y:min(1,max(0,(lambda k:(k[1]/k[0]-.88)/.24)(col(x,y))));rocky=lambda x,y:min(1,max(0,(165-col(x,y,2).mean())/70))
def earth(x,y,_d={}):
    X=(x/c+OX+R)/(2*R)*4096*256;Y=(R-(y/c+OY))/(2*R)*4096*256
    def px(i,j):
        k=f'12/{i>>8}/{j>>8}'
        if k not in _d:_d[k]=np.asarray(Image.open(io.BytesIO(raw('dem',k))).convert('RGB')).astype(float)
        p=_d[k][j&255,i&255];return p[0]*256+p[1]+p[2]/256-32768
    i,j=math.floor(X),math.floor(Y);p,q=X-i,Y-j;return (px(i,j)*(1-p)+px(i+1,j)*p)*(1-q)+(px(i,j+1)*(1-p)+px(i+1,j+1)*p)*q
# --- what is there already: houses, the surfaces of streets.js, the models
H=[]
for id in ix['b3']['t']:
    z,x,y=map(int,id.split('/'));S=2*R/2**14;ox=(-R+(x+.5)*S-OX)*c;oy=(R-(y+.5)*S-OY)*c
    if box(ox-S*c/2,oy-S*c/2,ox+S*c/2,oy+S*c/2).intersects(zone.buffer(60)):H+=[b[3] for b in tile(id) if b[3].intersects(zone.buffer(30))]
G=[]
for i,j in {(math.floor(x/320),math.floor(y/320)) for g in(ZA,ZB) for x in np.arange(g.bounds[0]-20,g.bounds[2]+21,40) for y in np.arange(g.bounds[1]-20,g.bounds[3]+21,40)}:
    f=f'web/streets/{i}_{j}.json'
    if not os.path.exists(f):continue
    for kd,an,dx,dy,di in json.load(open(f))['g']:
        x=np.cumsum(dx)*.02+i*320;y=np.cumsum(dy)*.02+j*320;t=np.cumsum(di).reshape(-1,3);m=Polygon(zip([x.min(),x.max(),x.max(),x.min()],[y.min(),y.min(),y.max(),y.max()]))
        if m.intersects(zone):G.append(U([Polygon([(x[a],y[a]) for a in q]).buffer(.012) for q in t]))
def turned(X,Y,t,L):return Polygon([(X+x*math.cos(t)+z*math.sin(t),Y+x*math.sin(t)-z*math.cos(t)) for x,z in L])
AVENUE=turned(1273.1,2860.05,-.6822,[(-20.6,-134),(22.4,-134),(22.4,101),(-20.6,101)]);SHRINE=turned(-137.34,2301.59,.9476,[(-18,-33),(19.9,-33),(19.9,.4),(-18,.4)])
HU=U([h for h in H if h.area>1]);SU=U(G);free=zone.difference(U([HU.buffer(-.15,join_style=2),SU,AVENUE,SHRINE]))
free=free.buffer(-.1,join_style=2).buffer(.1,join_style=2).simplify(.08);print('houses',len(H),'open',round(free.area))
# --- yards: narrow ground between houses, unless the photo is clearly green
near=HU.buffer(5.5,join_style=2).buffer(-5.5,join_style=2).union(HU.buffer(2.2,join_style=2));soft=[]
for i in range(math.floor(zone.bounds[0]/6),math.ceil(zone.bounds[2]/6)):
    for j in range(math.floor(zone.bounds[1]/6),math.ceil(zone.bounds[3]/6)):
        if zone.intersects(Point(i*6+3,j*6+3)) and green(i*6+3,j*6+3)>.62:soft.append(box(i*6,j*6,i*6+6.01,j*6+6.01))
soft=U(soft).buffer(3).buffer(-5).buffer(2);yard=free.intersection(near).intersection(ZA).difference(soft);yard=U([p for p in polys(yard.buffer(-.4,join_style=2).buffer(.4,join_style=2)) if p.area>4]).intersection(free)
# --- the shore: sand and rock between the town wall and the water
walls=U([line(e).buffer(1) for e in WAY if tag(e,'barrier')=='city_wall'])
rows=[];CEM=U([Polygon(line(e).coords).buffer(0) for e in WAY if tag(e,'landuse')=='cemetery'])
side=free.intersection(ZB).difference(walls.buffer(.2))
for p in polys(side):
    if p.distance(sea)<2:rows.append(p)
shore=U(rows).difference(CEM)
# small paths in the open ground: mapped ones are streets already, these two are worn into the grove beside the avenue
W=lambda *L:LineString([turned(1273.1,2860.05,-.6822,[q,q,(q[0],q[1]+.01)]).exterior.coords[0] for q in L])
TRAIL=[W((-22,34),(-40,38),(-66,30),(-92,38),(-118,30)),W((-40,38),(-52,66),(-48,100),(-62,140),(-58,180)),W((-22,92),(-48,100))] 
trail=U([t.buffer(1.1) for t in TRAIL]).intersection(free);edge=shapely.boundary(zone);hard=U([SU,AVENUE])
OUT=[]   # kind, polygon, value per corner. 8: 0 bare earth .. 100 grass; 9: the same at the rim, 0 clear .. 100 full; 10: 0 sand .. 100 rock
def lay(kind,gm,f,step=10):
    for q in polys(gm):
        a,b,d,e=q.bounds
        for i in range(math.floor(a/step),math.ceil(d/step)):
            for j in range(math.floor(b/step),math.ceil(e/step)):
                for r in polys(q.intersection(box(i*step,j*step,(i+1)*step,(j+1)*step))):
                    h=r.interiors
                    for z in (polys(r.intersection(box(a-1,b-1,h[0].centroid.x,e+1)))+polys(r.intersection(box(h[0].centroid.x,b-1,d+1,e+1))) if len(h) else [r]):
                        P=list(Polygon(z.exterior).exterior.coords)[:-1]
                        if len(P)>2:OUT.append((kind,P,[round(f(x,y)) for x,y in P]))
def worth(x,y):
    p=Point(x,y);v=green(x,y);v=.18+.82*v if v>.25 else v*.6
    return 100*v*min(1,.35+p.distance(trail)/3)*min(1,.55+p.distance(hard)/5)
rim=zone.difference(zone.buffer(-12));body=free.difference(U([yard,shore,trail]))
lay(8,body.difference(rim),worth);lay(8,trail.difference(rim),lambda x,y:8);lay(9,body.union(trail).intersection(rim).difference(shore),lambda x,y:min(100,Point(x,y).distance(edge)/12*100))
lay(10,shore,lambda x,y:100*rocky(x,y));
def ori(m):q=min((h for h in H if h.distance(m)<40),key=lambda h:h.distance(m),default=H[0]).minimum_rotated_rectangle.exterior.coords;a,b=max(zip(q,q[1:]),key=lambda s:math.dist(*s));return math.degrees(math.atan2(b[1]-a[1],b[0]-a[0]))%180
for p in polys(yard):a=ori(p.representative_point());lay(2 if p.area>60 else 5,p,lambda x,y:a,20)
# --- bushes and young trees on the grass and in the yards
import struct
def crowns():
    out=[]
    for f in('0_1','1_1','-1_1','0_0','1_0','-1_0'):
        f=f'web/data/trees/{f}.bin'
        if not os.path.exists(f):continue
        b=gzip.decompress(open(f,'rb').read());n=struct.unpack('<I',b[:4])[0];o=4+n*16
        for i in range(n):
            cx,cy,a,p=struct.unpack('<4i',b[4+i*16:20+i*16]);m=a+p;X=np.frombuffer(b,'<u2',m,o);Y=np.frombuffer(b,'<u2',m,o+m*2);o+=m*8;out+=[(cx*500+u/128,cy*500+v/128) for u,v in zip(X,Y)]
    return out
CR=[q for q in crowns() if zone.contains(Point(*q))];CT=STRtree([Point(*q) for q in CR]);print('crowns',len(CR));random.seed(11);T=[];stay=U([hard,HU,trail,SHRINE,walls]);shapely.prepare(stay);shapely.prepare(body);shapely.prepare(yard)
shapely.prepare(CEM)
for g,n in((ZA,1700),(ZB,2600)):
    a,b,d,e=g.bounds
    for _ in range(n):
        x,y=random.uniform(a,d),random.uniform(b,e);p=Point(x,y)
        if not body.contains(p) or rim.contains(p) or stay.distance(p)<2 or len(CT.query(p.buffer(3),predicate='intersects')) or any(math.dist((x,y),t[:2])<3.4 for t in T):continue
        v=green(x,y);big=g is ZA and random.random()<.16 and stay.distance(p)>3.5
        if random.random()>(v*.55 if g is ZA else .07 if CEM.contains(p) else .16 if v>.3 else .2):continue
        T.append((x,y,random.uniform(4,6.5),random.uniform(3.4,5),random.choice([0,0,2,3])) if big else (x,y,random.uniform(.7,1.7),random.uniform(1.1,2.6),random.choice([0,2,3])))
for p in polys(yard):
    if p.area>90 and random.random()<.7:
        q=p.representative_point()
        if stay.distance(q)>2.6:T.append((q.x,q.y,random.uniform(4,6),random.uniform(3,4.4),0))
buf=bytearray()
def put(n):
    n=int(round(n));n=-2*n-1 if n<0 else 2*n
    while n>127:buf.append(n&127|128);n>>=7
    buf.append(n)
x=y=0
def xy(a,b):
    global x,y;u,v=round(a*10),round(b*10);put(u-x);put(v-y);x,y=u,v
OUT.sort(key=lambda q:(math.floor(min(p[0] for p in q[1])/320),math.floor(min(p[1] for p in q[1])/320),math.floor(q[1][0][0]/10),math.floor(q[1][0][1]/10)));put(len(OUT))
for k,P,V in OUT:
    put(k);put(len(P));w=0
    for (a,b),v in zip(P,V):xy(a,b);put(v-w);w=v
T.sort(key=lambda t:t[0]>500);put(len(T))
for a,b,h,w,k in T:xy(a,b);put(earth(a,b)*10);put(h*10);put(w*10);put(k)
open('web/guide/salesights-ground.txt','w').write(base64.b64encode(buf).decode());print('ground',len(buf),'polys',len(OUT),collections.Counter(k for k,_,_ in OUT),'plants',len(T),'yards',round(yard.area),'shore',round(shore.area))
if os.environ.get('SHOW'):
    from PIL import ImageDraw
    for n,g in(('a',ZA),('b',ZB)):
        a,b,d,e=g.bounds;s=3;im=Image.new('RGB',(int((d-a)*s),int((e-b)*s)),(90,90,110));D=ImageDraw.Draw(im)
        for k,P,V in OUT:
            v=sum(V)/len(V)/100;cl=(int(200-130*v),int(160-40*v),int(110-60*v)) if k==8 else (160,200,90) if k==9 else (int(235-150*v),)*3 if k==10 else (190,190,200);D.polygon([((p-a)*s,(e-q)*s) for p,q in P],cl)
        for t in T:D.ellipse([((t[0]-a)*s-3),((e-t[1])*s-3),((t[0]-a)*s+3),((e-t[1])*s+3)],(20,70,20))
        im.save(f"{os.environ['SHOW']}/{n}.png")
