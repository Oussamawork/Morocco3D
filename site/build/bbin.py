# buildings for the custom renderer: one compact binary per z14 tile, largest buildings first
import sys,runpy,math,json,os,struct,gzip,re,collections,shutil,numpy as np
sys.path.insert(0,'build'); sys.argv=['x']
m=runpy.run_path('build/btiles.py',run_name='lib'); G,P,h,area,cx,cy,drop,names,src=[m[k] for k in('G','P','h','area','cx','cy','drop','names','src')]
import ele; from shapely import STRtree,points; from shapely.geometry import Point,Polygon
from concurrent.futures import ProcessPoolExecutor
R=20037508.342789244; OX=-6.83/180*R; mer=lambda la:math.log(math.tan(math.pi/4+math.radians(la)/2))/math.pi*R; OY=mer(34.022); k=math.cos(math.radians(34.022)); X=lambda lo:lo/180*R
S=2*R/2**14; N=len(G); z=ele.merc(cx,cy)
# monuments with their own model
for lo,la,r in json.load(open('data/drop2.json')):
    d=np.hypot(cx-X(lo),cy-mer(la))*k; i=int(np.argmin(d)); drop|=({i} if r==0 else set(np.where(d<r)[0]))
poi=[p for p in json.load(open('data/poi.json')) if p[0]=='place_of_worship' and p[1]!='christian']; seen={}
for p in poi: seen[(round(p[3],4),round(p[4],4))]=p
T=STRtree(G); mosque={}
for i in range(N):
    if (P[i][1]=='mosque' or re.search(r'mosqu|masjid|جامع|مسجد',names[i].lower())) and area[i]>45: mosque[i]=names[i]
for p in seen.values():
    q=Point(X(p[3]),mer(p[4])); i=int(T.nearest(q))
    if G[i].distance(q)*k<9 and area[i]>45 and i not in mosque: mosque[i]=p[2] or ''
print('mosques',len(mosque))
kasbah=Polygon([(X(a),mer(b)) for a,b in((-6.8379,34.0305),(-6.8372,34.0327),(-6.8352,34.0335),(-6.8343,34.0318),(-6.8351,34.0303))])
med=[Polygon([(X(a),mer(b)) for a,b in q]) for q in(((-6.8421,34.0218),(-6.8443,34.0282),(-6.8375,34.0296),(-6.8327,34.0291),(-6.8268,34.0262),(-6.8312,34.0243),(-6.8335,34.0235)),((-6.8287,34.0375),(-6.8262,34.0345),(-6.8203,34.0328),(-6.8178,34.0362),(-6.8115,34.0466),(-6.8207,34.0480),(-6.8303,34.0457)))]
kind=np.zeros(N,'u1'); c=points(cx,cy); import shapely
kind[(h>17)|(area>1400)]=1; kind[(area>2200)&(h<11)]=5
for q in med: kind[shapely.contains(q,c)]=4
kind[shapely.contains(kasbah,c)]=3
for i in mosque: kind[i]=2
print(collections.Counter(kind.tolist()))
def tile(t):
    x,y,I=t; ox=(-R+(x+.5)*S-OX)*k; oy=(R-(y+.5)*S-OY)*k; B=[];Q=[];V=[];nm={}
    for i in I:
        g=G[i].simplify(.45 if area[i]<400 else .8)
        if g.is_empty or not g.is_valid: g=G[i]
        for p in ([g] if g.geom_type=='Polygon' else list(g.geoms)):
            rings=[r for r in [p.exterior]+[q for q in p.interiors if abs(Polygon(q).area)*k*k>6]]; out=[]
            for j,r in enumerate(rings):
                a=np.array(r.coords)[:-1,:2]; 
                if (r.is_ccw)!=(j==0): a=a[::-1]
                a=np.c_[(a[:,0]-OX)*k-ox,(a[:,1]-OY)*k-oy]; out.append(np.round(a*10).astype('<i2'))
            if len(out[0])<3 or sum(map(len,out))>900: continue
            if names[i]: nm[len(B)]=names[i][:80]
            elif i in mosque and mosque[i]: nm[len(B)]=mosque[i][:80]
            B.append((len(out),int(kind[i]),round(z[i]*10),round(float(h[i])*10),'ogeo'.index(src[i]))); Q+=[len(o) for o in out]; V+=out
    if not B: return None
    b=np.array(B,'<i2'); v=np.concatenate(V); nj=json.dumps(nm,ensure_ascii=False,separators=(',',':')).encode()
    raw=struct.pack('<5I',len(B),len(Q),len(v),len(nj),0)+struct.pack('<2f',ox,oy)+b.tobytes()+np.array(Q,'<u2').tobytes()+v.tobytes()+nj
    p=f'web/tiles/b3/14/{x}/{y}.bin'; os.makedirs(os.path.dirname(p),exist_ok=True); open(p,'wb').write(raw); return len(B),len(v),len(gzip.compress(raw,9))
if __name__=='__main__':
    shutil.rmtree('web/tiles/b3',ignore_errors=True); D=collections.defaultdict(list)
    for i in sorted((i for i in range(N) if i not in drop),key=lambda i:-area[i]*h[i]): D[int((cx[i]+R)/S),int((R-cy[i])/S)].append(i)
    with ProcessPoolExecutor(4) as ex: r=[q for q in ex.map(tile,[(x,y,I) for (x,y),I in D.items()],chunksize=4) if q]
    print('tiles',len(r),'buildings',sum(q[0] for q in r),'verts',sum(q[1] for q in r),'gz MB',sum(q[2] for q in r)/1e6)
    # minarets: known positions first, otherwise a corner of the mosque
    import duckdb; from shapely import wkb; d=duckdb.connect(); d.execute('load spatial'); K=[wkb.loads(bytes(a[0])).centroid for a in d.execute("select st_aswkb(geometry) from 'data/infrastructure.parquet' where class='minaret'").fetchall()]
    M=[]; loc=lambda a,b:((a-OX)*k,(b-OY)*k)
    for p in K:
        a,b=X(p.x),mer(p.y); q=loc(a,b)
        if math.hypot(q[0]-loc(X(-6.82279),0)[0],q[1]-loc(0,mer(34.02414))[1])<40: continue
        M.append([*q,float(ele.merc(a,b)),27,4.6,.4])
    for i,n in mosque.items():
        if i in drop: continue
        r=G[i].minimum_rotated_rectangle; co=list(r.exterior.coords)[:4]; q=loc(cx[i],cy[i])
        if any(math.hypot(q[0]-m[0],q[1]-m[1])<45 for m in M[:12]): continue
        a=max(co,key=lambda c:c[1]-.3*c[0]); a=(a[0]+(cx[i]-a[0])*.16,a[1]+(cy[i]-a[1])*.16); e=(co[1][0]-co[0][0],co[1][1]-co[0][1]); H=float(np.clip(12+math.sqrt(area[i])*.52,15,36)); H=max(H,h[i]+7)
        M.append([*loc(*a),float(z[i]),round(H,1),round(2.4+H*.07,2),round(math.atan2(e[1],e[0]),3)])
    json.dump([[round(v,2) for v in q] for q in M],open('web/data/minarets.json','w'),separators=(',',':')); print('minarets',len(M))
