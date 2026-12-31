# Walking network for the guide: Overture/OpenStreetMap roads and paths -> web/guide/walk.bin
# python3 build/walknet.py DIR_WITH_segment.parquet      (needs pyarrow, shapely, numpy)
import sys,math,collections,numpy as np,pyarrow.parquet as pq
from shapely import wkb
from shapely.geometry import LineString
BOX=(-6.99,33.90,-6.70,34.08); K=(92300,110900)
NO={'motorway','cycleway','bridleway'}; KIND={'steps':1,'footway':2,'pedestrian':2,'path':2,'living_street':2,'trunk':3,'primary':3}
def foot(rs):
    """can a visitor walk here? one-way rules are for vehicles; private ways are left out"""
    ok=True; priv=False; side=False
    for r in rs or []:
        w=r['when'] or {}; m=w.get('mode') or []
        if w.get('heading') or w.get('during'): continue
        if 'as_private' in (w.get('recognized') or []): priv=True; continue
        if r['access_type']=='denied' and (not m or 'foot' in m): ok=False; side=m==['foot']
        if r['access_type'] in('allowed','designated') and 'foot' in m: ok=True; priv=False
    return 0 if priv else 1 if ok else 2 if side else 0      # 2: only walkers are kept off, usually because the pavement is mapped on its own
# Ways through a building that OpenStreetMap does not hold: [through, from, to]
LINKS=[[(-6.88257,33.96405),(-6.88183,33.96359),(-6.88411,33.96427)],   # Rabat Riad station is a bridge between Avenue Annakhil and Avenue Hassan II (ONCF)
       [(-6.83688,34.016),(-6.83656,34.01579)],                                   # Rabat Ville station to the square in front of it
       [(-6.83614,34.01601),(-6.83618,34.01589)]]                                 # the tram stop on that square
T=pq.read_table(sys.argv[1]+'/segment.parquet',columns=['subtype','class','connectors','access_restrictions','road_flags','geometry']).to_pylist()
adj=collections.defaultdict(list); E=[]; no=collections.Counter()
def m(p): return (p[0]*K[0],p[1]*K[1])
for s in T:
    if s['subtype']!='road' or s['class'] in NO: continue
    f=foot(s['access_restrictions']); flags={v for x in s['road_flags'] or [] for v in x['values'] or []}
    if not f or f==2 and (s['class']=='trunk' or flags&{'is_tunnel','is_link'}): no[s['class']]+=1; continue
    L=LineString([m(p) for p in wkb.loads(s['geometry']).coords]); C=sorted({(c['at'],c['connector_id']) for c in s['connectors']})
    d=[0.];P=list(L.coords)
    for a,b in zip(P,P[1:]): d.append(d[-1]+math.dist(a,b))
    for (a,i),(b,j) in zip(C,C[1:]):
        a*=L.length;b*=L.length
        if b-a<.05: b=a+.05
        pts=[L.interpolate(a).coords[0]]+[p for p,q in zip(P,d) if a+.01<q<b-.01]+[L.interpolate(b).coords[0]]
        if i==j and len(pts)<4: continue
        k=len(E); E.append([i,j,4 if f==2 else KIND.get(s['class'],0),pts]); adj[i].append(k); adj[j].append(k)
pos={}
for e in E: pos[e[0]]=e[3][0]; pos[e[1]]=e[3][-1]
for t,*to in LINKS:
    for q in to:
        n=min(pos,key=lambda i:math.dist(pos[i],m(q))); print('link',t,q,round(math.dist(pos[n],m(q))),'m off'); k=len(E); E.append([str(t),n,2,[m(t),pos[n]]]); adj[str(t)].append(k); adj[n].append(k)
print('left out',dict(no),'edges',len(E))
# biggest connected part only, so a route can always be found
seen={};best=[]
for n in adj:
    if n in seen: continue
    q=[n];seen[n]=1;c=[n]
    while q:
        u=q.pop()
        for k in adj[u]:
            v=E[k][1] if E[k][0]==u else E[k][0]
            if v not in seen: seen[v]=1;q.append(v);c.append(v)
    if len(c)>len(best): best=c
keep=set(best); print('nodes',len(adj),'connected',len(keep))
# join edges through nodes with only two neighbours of the same kind
alive=[e[0] in keep for e in E]
for n in best:
    ks=[k for k in adj[n] if alive[k]]
    if len(ks)!=2 or ks[0]==ks[1]: continue
    a,b=E[ks[0]],E[ks[1]]
    if a[2]!=b[2] or a[0]==a[1] or b[0]==b[1]: continue
    pa=a[3] if a[1]==n else a[3][::-1]; pb=b[3] if b[0]==n else b[3][::-1]; i=a[0] if a[1]==n else a[1]; j=b[1] if b[0]==n else b[0]
    alive[ks[0]]=alive[ks[1]]=False; k=len(E); E.append([i,j,a[2],pa+pb[1:]]); alive.append(True); adj[i].append(k); adj[j].append(k); adj[n]=[]
E=[e for e,o in zip(E,alive) if o]; ids={}
for e in E: ids.setdefault(e[0],len(ids)); ids.setdefault(e[1],len(ids))
W,S,Ea,N=BOX; qx=lambda x:min(65535,max(0,round((x/K[0]-W)/(Ea-W)*65535))); qy=lambda y:min(65535,max(0,round((y/K[1]-S)/(N-S)*65535)))
assert len(ids)<65536,len(ids)
node=np.zeros((len(ids),2),'<u2'); ev=np.zeros((len(E),2),'<u2'); el=np.zeros(len(E),'<u2'); ek=np.zeros(len(E),'u1'); en=np.zeros(len(E),'<u2'); pts=[]
for k,(i,j,c,p) in enumerate(E):
    L=LineString(p); el[k]=min(65535,round(L.length*4)); ek[k]=c; ev[k]=ids[i],ids[j]; node[ids[i]]=qx(p[0][0]),qy(p[0][1]); node[ids[j]]=qx(p[-1][0]),qy(p[-1][1])
    q=list(L.simplify(1.2).coords)[1:-1] if i!=j else p[1:-1]; en[k]=len(q); pts+=[(qx(x),qy(y)) for x,y in q]
P=np.array(pts,'<u2')
with open('web/guide/walk.bin','wb') as f:
    f.write(np.array([0x4b4c4157,len(ids),len(E),len(pts)],'<u4').tobytes())
    for a in(node,ev,el,en,P,ek): f.write(a.tobytes())
    print('nodes',len(ids),'edges',len(E),'points',len(pts),'km',round(el.sum()/4e3),'kB',f.tell()//1000)
