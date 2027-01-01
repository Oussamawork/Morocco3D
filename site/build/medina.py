# Houses for the gaps in the medina: the open map data has outlines for about half of it, while the aerial photo shows roofs
# right up to the lanes. Fills what lies between the mapped lanes and the mapped outlines with plain house lots -> web/guide/medina.txt
# Needs web/packs and web/data (see README) and: pip install shapely numpy pillow
import json,gzip,struct,math,base64,io,collections,random
import numpy as np
from shapely.geometry import Polygon,LineString,Point,box; from shapely.ops import unary_union; from shapely.strtree import STRtree; from shapely import affinity
from PIL import Image
W='web/';ix=json.load(open(W+'packs/index.json'));HD=json.load(open(W+'packs/heads.json'))
R=20037508.342789244;OX=-6.83/180*R;mer=lambda la:math.log(math.tan(math.pi/4+math.radians(la)/2))/math.pi*R;OY=mer(34.022);c=math.cos(math.radians(34.022))
def raw(src,id):
    key=ix[src]['k'][ix[src]['t'][id]];n=f'{src}-{key}.bin';base,idx=HD[n];o,l=idx[id];f=open(W+'packs/'+n,'rb');f.seek(base+o);return f.read(l)
def tile(id):
    r=gzip.decompress(raw('b3',id));nB,nQ,nV,nJ,_=struct.unpack('<5I',r[:20]);ox,oy=struct.unpack('<2f',r[20:28]);p=28
    B=np.frombuffer(r,'<i2',nB*5,p).reshape(-1,5);p+=nB*10;Q=np.frombuffer(r,'<u2',nQ,p);p+=nQ*2;V=np.frombuffer(r,'<i2',nV*2,p).reshape(-1,2);q=v=0
    for b in B:
        yield int(b[1]),b[2]/10,b[3]/10,Polygon(V[v:v+Q[q]]/10+[ox,oy]).buffer(0),tuple(V[v]/10+[ox,oy])
        v+=int(Q[q:q+b[0]].sum());q+=b[0]
def lanes():
    b=base64.b64decode(open(W+'guide/lanes.txt').read());i=0;out=[]
    def get():
        nonlocal i;n=s=0
        while 1:
            v=b[i];i+=1;n|=(v&127)<<s;s+=7
            if v<128:return -(n+1)//2 if n&1 else n//2
    while i<len(b):
        get();n=get();x=y=0;p=[]
        for _ in range(n):x+=get();y+=get();p.append((x,y))
        if n>1:out.append(LineString(p))
    return out
loc=lambda lo,la:((lo/180*R-OX)*c,(mer(la)-OY)*c)
# corners of the built-up medina read off the photo (pixels at 1.6/1.151 per metre from x0,y1), minus schools, courts, sports ground and open squares
x0,y1=(loc(-6.8418,0)[0],loc(0,34.0298)[1]);px=lambda L:Polygon([(x0+x*1.151/1.6,y1-y*1.151/1.6) for x,y in L])
MED=px([(112,420),(250,310),(620,12),(700,8),(745,40),(835,125),(915,215),(1000,262),(1090,345),(1110,372),(1230,420),(1290,440),(1330,520),(1400,505),(1510,485),(1600,470),(1720,440),(1850,470),(1860,535),(1780,580),(1480,690),(1380,735),(1280,640),(1190,565),(1080,560),(1040,600),(1010,610),(905,700),(870,750),(900,860),(780,930),(600,1020),(470,1085),(440,1060),(270,1100),(262,960),(250,900),(130,845),(85,800),(70,640)])
if __name__=='__main__':
    random.seed(4);B=[];ids=[]
    for id in ix['b3']['t']:
        z,x,y=map(int,id.split('/'));S=2*R/2**14;ox=(-R+(x+.5)*S-OX)*c;oy=(R-(y+.5)*S-OY)*c;sq=box(ox-S*c/2,oy-S*c/2,ox+S*c/2,oy+S*c/2)
        if sq.buffer(60).intersects(MED):
            B+=[b for b in tile(id) if b[3].intersects(MED)]
            if sq.intersects(MED): ids.append((id,sq,ox,oy))
    L=[l for l in lanes() if l.intersects(MED)];road=[]
    for r in json.load(open(W+'data/roads.json')): road.append(LineString([loc(p[0],p[1]) for p in r['p']]))
    wall=[LineString([(p[0],p[1]) for p in w]) for w in json.load(open(W+'data/walls.json'))['w'] if len(w)>1]
    free=MED.difference(unary_union([b[3].buffer(.4) for b in B]+[l.buffer(1.6) for l in L]+[r.buffer(6) for r in road if r.intersects(MED)]+[w.buffer(4) for w in wall if w.intersects(MED)]))
    free=free.buffer(-3,join_style=2).buffer(3,join_style=2).intersection(free);print('open',round(free.area),'of',round(MED.area))
    # the photo decides: no house on green or on large pale squares
    S=2*R/2**17;cache={}
    def col(x,y):
        X=(x/c+OX+R)/S;Y=(R-y/c-OY)/S;k=f'17/{int(X)}/{int(Y)}'
        if k not in cache: cache[k]=np.asarray(Image.open(io.BytesIO(raw('sat',k))).convert('RGB')).astype(float) if k in ix['sat']['t'] else None
        a=cache[k]
        if a is None:return np.full((9,3),128.)
        h,w=a.shape[:2];i,j=int((Y%1)*h),int((X%1)*w);return a[max(0,i-5):i+6,max(0,j-5):j+6].reshape(-1,3)
    T=STRtree(L);NB=STRtree([b[3] for b in B]);out=[]
    for g in (free.geoms if free.geom_type!='Polygon' else [free]):
        if g.area<22:continue
        # lots run along the nearest lane
        l=L[T.nearest(g.centroid)];s=l.project(g.centroid);a,b=l.interpolate(max(0,s-4)),l.interpolate(s+4);an=math.atan2(b.y-a.y,b.x-a.x);h=affinity.rotate(g,-an,origin=(0,0),use_radians=True)
        X0,Y0,X1,Y1=h.bounds;nx=max(1,round((X1-X0)/9.5));ny=max(1,round((Y1-Y0)/10));sx,sy=(X1-X0)/nx,(Y1-Y0)/ny
        for j in range(ny):
            off=random.random()*.5*sx
            for i in range(-1,nx+1):
                q=h.intersection(box(X0+off+i*sx,Y0+j*sy,X0+off+(i+1)*sx,Y0+(j+1)*sy))
                for p in (q.geoms if hasattr(q,'geoms') else [q]):
                    if p.geom_type!='Polygon' or p.area<20:continue
                    p=Polygon(p.exterior).simplify(.35)
                    if p.buffer(-1.3).is_empty or len(p.exterior.coords)>13:continue
                    p=affinity.rotate(p,an,origin=(0,0),use_radians=True);m=p.representative_point();k=col(m.x,m.y);r_,g_,b_=k.mean(0);li=k.mean(1)
                    if g_>r_ and g_>b_*1.05 or li.mean()<88 or li.mean()>185 and li.std()<24:continue
                    if not p.is_valid:continue
                    near=[B[k] for k in NB.query(m.buffer(45)) if B[k][0]==4] or [B[NB.nearest(m)]];zz=sorted(near,key=lambda b:b[3].distance(m))[0][1];hh=float(np.median([b[2] for b in near]))
                    if p.exterior.is_ccw is False:p=Polygon(list(p.exterior.coords)[::-1])
                    out.append((m,zz,min(11,max(4.5,hh*random.uniform(.8,1.2))),list(p.exterior.coords)[:-1],p))
    # one record per house: tile number, ground, height, corners, in tenths of a metre, as in lanes.txt
    buf=bytearray()
    def put(n):
        n=-2*n-1 if n<0 else 2*n
        while n>127:buf.append(n&127|128);n>>=7
        buf.append(n)
    names=[]
    for id,sq,ox,oy in ids:
        I=[o for o in out if sq.contains(o[0])]
        if not I:continue
        names.append(id);put(len(I))
        for m,zz,hh,P,_ in sorted(I,key=lambda o:-o[4].area):
            put(round(zz*10));put(round(hh*10));put(len(P));x=y=0
            for a,b in P:u,v=round((a-ox)*10),round((b-oy)*10);put(u-x);put(v-y);x,y=u,v
    open(W+'guide/medina.txt','w').write(' '.join(names)+'\n'+base64.b64encode(buf).decode())
    print('houses',len(out),'area',round(sum(o[4].area for o in out)),'bytes',len(buf),names)
    im=Image.open('/tmp/med0.png') if __import__('os').path.exists('/tmp/med0.png') else None
    if im:
        from PIL import ImageDraw;d=ImageDraw.Draw(im,'RGBA');P=lambda g:[((x-x0)*1.6,(y1-y)*1.6) for x,y in g.exterior.coords]
        for b in B:
            if b[3].geom_type=='Polygon':d.polygon(P(b[3]),outline=(255,255,0,255))
        for o in out:d.polygon(P(o[4]),fill=(0,120,255,130),outline=(0,0,80,255))
        im.save('/tmp/med2.png')
