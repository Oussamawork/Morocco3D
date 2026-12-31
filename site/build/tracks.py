"""Real tracks for the detailed trains and trams: rails near the timetable lines, one track per direction, and station platforms -> web/js/tracks.js
  python3 build/tracks.py OVERTURE_DIR [left|right]     OVERTURE_DIR holds segment.parquet and infrastructure.parquet from build/ovpull.py"""
import sys,os,json,math,heapq,collections
import pyarrow.parquet as pq
from terrain import h as ground
from shapely import wkb,STRtree
from shapely.geometry import LineString,Point
src=sys.argv[1];side=-1 if (sys.argv[2:] or ['right'])[0]=='right' else 1
W=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../web');K=(92300,110900);O=(-6.83,34.022)
f=lambda c:((c[0]-O[0])*K[0],(c[1]-O[1])*K[1])
d=json.load(open(W+'/data/rail.json'))
rows=[(r['class'],[f(c) for c in wkb.loads(r['geometry']).coords]) for r in pq.read_table(src+'/segment.parquet').to_pylist() if r['subtype']=='rail' and r['class']!='unknown']   # unknown: being built or unused
BOX=lambda p:-9500<p[0]<9500 and -9500<p[1]<5500
lines=[[f(c)+(c[2],) for c in s] for s in d['shapes']]+[[f(c)+(c[2],) for c in r['coords']] for v in d['tram'].values() for r in v]
parts=[(LineString([a[:2],b[:2]]),a,b) for l in lines for a,b in zip(l,l[1:]) if BOX(a) or BOX(b)];T=STRtree([p[0] for p in parts])
def near(p):                                       # distance to the timetable lines and height there
    i=T.nearest(Point(p));g,a,b=parts[i];t=g.project(Point(p),normalized=True);return g.distance(Point(p)),a[2]+(b[2]-a[2])*t
G=collections.defaultdict(dict);key=lambda p:(round(p[0],2),round(p[1],2))
for c,l in rows:
    if c=='tram':continue
    for a,b in zip(l,l[1:]):
        if BOX(a) and key(a)!=key(b): G[key(a)][key(b)]=G[key(b)][key(a)]=math.dist(a,b)
def route(line):                                   # cheapest way along the mapped rails that stays on the running side of the line (the timetable draws both directions on one track)
    L=LineString([p[:2] for p in line if BOX(p)]);R=L.parallel_offset(3.6,'left' if side>0 else 'right',join_style=2)
    if R.geom_type!='LineString': R=max(R.geoms,key=lambda g:g.length)
    if Point(R.coords[0]).distance(Point(L.coords[0]))>50: R=LineString(list(R.coords)[::-1])
    off=lambda n:R.distance(Point(n))*20;A,B=R.interpolate(0),R.interpolate(R.length)
    S={n:off(n)+math.dist(n,A.coords[0]) for n in G if math.dist(n,A.coords[0])<1500};E={n:off(n)+math.dist(n,B.coords[0]) for n in G if math.dist(n,B.coords[0])<1500}
    C={}
    def cost(a,b):
        if (a,b) not in C: C[a,b]=G[a][b]*(1+min(R.distance(Point((a[0]+b[0])/2,(a[1]+b[1])/2)),60)*.6)+.01
        return C[a,b]
    q=[(w,n,None) for n,w in S.items()];heapq.heapify(q);best={(n,None):w for n,w in S.items()};back={};end=(1e18,)
    while q:
        w,n,p=heapq.heappop(q)
        if w>best[n,p]:continue
        if w>end[0]:break
        if n in E and w+E[n]<end[0]: end=(w+E[n],n,p)
        for m in G[n]:
            if p and ((n[0]-p[0])*(m[0]-n[0])+(n[1]-p[1])*(m[1]-n[1]))<.8*G[p][n]*G[n][m]:continue
            v=w+cost(n,m)
            if v<best.get((m,n),1e18):best[m,n]=v;back[m,n]=(n,p);heapq.heappush(q,(v,m,n))
    if len(end)<2: return None
    o=[];s=end[1:]
    while s: o.append(s[0]);s=back.get(s)
    o=o[::-1];return o,sorted(R.distance(Point(p)) for p in o)
found,which=[],[]
for s in lines[:len(d['shapes'])]:
    r=route(s)
    if not r: which.append(-1);print('no route');continue
    o,q=r
    if o not in found: found.append(o)
    which.append(found.index(o));print(len(o),'points, off the line by',round(q[len(q)//2],1),round(q[-1],1))
land=lambda x,y:ground(O[0]+x/K[0],O[1]+y/K[1])
def walk(c,step):                                  # points every few metres along a line
    o=[]
    for a,b in zip(c,c[1:]):
        n=max(1,math.ceil(math.dist(a[:2],b[:2])/step));o+=[tuple(p+(q-p)*i/n for p,q in zip(a,b)) for i in range(n)]
    return o+[c[-1]]
# Tunnels: where the timetable line runs more than 3 m under the ground
R1=[p for p in walk(lines[1],10) if BOX(p)];low=[land(*p[:2])-p[2] for p in R1];tunnel=[];i=0
while i<len(low):
    j=i
    while j<len(low) and low[j]>.05:j+=1
    if j>i and max(low[i:j])>3:tunnel+=[Point(p[:2]) for p in R1[i:j]]
    i=max(j,i+1)
TT=STRtree(tunnel);under=lambda x,y:TT.geometries[TT.nearest(Point(x,y))].distance(Point(x,y))<14
decks=STRtree([LineString([f(p) for p in x['p']]) for x in json.load(open(W+'/data/decks.json')) if x['k'] in('rail','tram')]);bridge=lambda x,y:decks.geometries[decks.nearest(Point(x,y))].distance(Point(x,y))<11
side_by_side=[None]
def level(x,y):                                    # train tracks side by side lie at one height: that of the highest one
    t=side_by_side[0]=side_by_side[0] or STRtree([LineString(l) for l in keep['rail']]);p=Point(x,y);top=lambda x,y:max(near((x,y))[1],land(x,y)+.05);g=top(x,y)
    for i in t.query(p.buffer(9)):
        l=t.geometries[i];q=l.interpolate(l.project(p))
        if q.distance(p)<9: g=max(g,top(q.x,q.y))
    return g
def profile(l,tram):                               # height of the rail on the drawn ground, and how high it stands above it where there is no bridge
    o=[]
    for x,y,*_ in l:
        z=near((x,y))[1]
        if tram: z=max(z,land(x,y)+.05)
        elif not under(x,y): z=level(x,y)
        o.append([x,y,z,0 if bridge(x,y) or (not tram and under(x,y)) else max(0,z-land(x,y))])
    for _ in range(2):                             # no steps in the track
        z=[p[2] for p in o]
        for i in range(1,len(o)-1): o[i][2]=max(z[i],(z[i-1]+2*z[i]+z[i+1])/4)
    if not tram:                                   # over a bridge: an even slope from one end to the other, lifted only where the ground is higher
        on=[bridge(p[0],p[1]) and not under(p[0],p[1]) for p in o];i=0
        while i<len(o):
            j=i
            while j<len(o) and on[j]: j+=1
            if j-i>2:
                a,b=o[i][2],o[j-1][2];S=[0]
                for k in range(i+1,j): S.append(S[-1]+math.dist(o[k][:2],o[k-1][:2]))
                low=[land(*p[:2])+.3 for p in o[i:j]];z=[max(a+(b-a)*s/S[-1],l) for s,l in zip(S,low)]
                for _ in range(12): z=[z[0]]+[max(l,(u+2*v+w)/4) for u,v,w,l in zip(z,z[1:],z[2:],low[1:])]+[z[-1]]
                for k in range(i,j): o[k][2]=z[k-i]
            i=max(j,i+1)
    return o
def round_off(l,n=2):                              # corners of the drawn line become curves
    for _ in range(n):
        o=[l[0]]
        for a,b in zip(l,l[1:]): o+=[(a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25),(a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75)]
        l=o+[l[-1]]
    return l
def pack(l,tram=False,tol=.06):                    # steps from the point before: x cm, y cm, height dm, height above ground dm
    q=profile(walk([p[:2] for p in l],8),tram);keepers=[];i=0
    while i<len(q)-1:                              # leave out points that the straight line between their neighbours already gives
        keepers.append(i);j=i+1
        while j+1<len(q) and all(abs(q[i][d]+(q[j+1][d]-q[i][d])*(k-i)/(j+1-i)-q[k][d])<(tol if d<2 else .12) for k in range(i+1,j+1) for d in range(4)): j+=1
        i=j
    keepers.append(len(q)-1);o=[];P=(0,)*4
    for k in keepers: c=(round(q[k][0]*100),round(q[k][1]*100),round(q[k][2]*10),round(q[k][3]*10));o+=[a-b for a,b in zip(c,P)];P=c
    return o
keep={'rail':[],'tram':[]}
for c,l in rows:                                   # leave out yards and lines far from the timetable lines
    cur=[]
    for p in l+[None]:
        if p and BOX(p) and near(p)[0]<(45 if c!='tram' else 25): cur.append(p);continue
        if len(cur)>1: keep['tram' if c=='tram' else 'rail'].append(cur)
        cur=[]
plat=[]
for r in pq.read_table(src+'/infrastructure.parquet').to_pylist():
    if r['class']=='platform':
        g=wkb.loads(r['geometry'])
        if g.geom_type=='Polygon': plat.append(pack([f(c) for c in g.exterior.coords]))
tway=[round_off([p[:2] for p in l]) for l in lines[len(d['shapes']):]];L1=[LineString(l) for l in tway]
off=lambda p,g:min(x.distance(Point(p)) for x in g)
def apart(l,g,r):                                  # the parts of a line that no other line already covers
    o=[];cur=[]
    for p in walk(l,8)+[None]:
        if p and off(p,g)>r: cur.append(p);continue
        if len(cur)>2: o.append(cur)
        cur=[]
    return o
bed=tway[:2]+[c for l in tway[2:] for c in apart(l,L1[:2],1.2)]+[c for l in keep['tram'] for c in apart(l,L1,1.6)]
out={'rail':[pack(l) for l in keep['rail']],'tram':[pack(l,True) for l in bed],'way':[pack(round_off(l,1)) for l in found],'tway':[pack(l,True) for l in tway],'which':which,'plat':plat}
t='// Mapped rails around Rabat (OpenStreetMap contributors via Overture Maps, ODbL). Made by build/tracks.py: steps of x cm, y cm, height dm, height above ground dm from [-6.83, 34.022].\nexport default '+json.dumps(out,separators=(',',':'))+';\n'
open(W+'/js/tracks.js','w').write(t);print({k:len(v) for k,v in out.items()},which,len(t)//1024,'KB')
