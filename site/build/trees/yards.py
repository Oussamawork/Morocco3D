# Trees for the yards and pavements of Tabriquet (yards.json, filled in by build/streets.py, not mapped), added to the files in web/data/trees. Run once, from a copy of the tree files without them, then retouch.py.
#   python3 build/trees/yards.py FROM TO
import gzip,json,math,os,random,struct,sys,numpy as np; from scipy.spatial import cKDTree
H=os.path.dirname(os.path.abspath(__file__)); W=H+'/../../web'; src,dst=sys.argv[1:3]; C,F=500,3000; T=[('x','<u2'),('y','<u2'),('z','<u2'),('h','u1'),('k','u1')]
g=np.fromfile(W+'/data/dem.bin','<u2').reshape(560,720)/10; R=20037508.342789244; OX,OY=-6.83/180*R,math.log(math.tan(math.pi/4+math.radians(34.022)/2))/math.pi*R; K=math.cos(math.radians(34.022))
def ground(x,y):      # as in web/js/geo.js
    lo=(x/K+OX)/R*180; la=math.degrees(2*math.atan(math.exp((y/K+OY)/R*math.pi))-math.pi/2); u=(lo+7.05)/.43*720-.5; v=(34.15-la)/.29*560-.5; i,j=int(v),int(u); a,b=v-i,u-j
    return (g[i,j]*(1-b)+g[i,j+1]*b)*(1-a)+(g[i+1,j]*(1-b)+g[i+1,j+1]*b)*a
new={}; rnd=random.Random(5)
for x,y in json.load(open(H+'/yards.json')): new.setdefault((math.floor(x/F),math.floor(y/F)),[]).append((x,y))
for (fx,fy),L in new.items():
    name=f'{fx}_{fy}.bin'; b=gzip.decompress(open(f'{src}/{name}','rb').read()); n,=struct.unpack_from('<I',b); D=np.frombuffer(b,'<i4',n*4,4).reshape(-1,4); o=4+16*n; cells={}; at=[]
    for cx,cy,a,p in D.tolist():
        r={}
        for c,t in T: r[c]=np.frombuffer(b,t,a+p,o).copy(); o+=r[c].nbytes
        cells[cx,cy]=[a,r]; at.append(np.c_[r['x']/128+cx*C,r['y']/128+cy*C])
    d,_=cKDTree(np.concatenate(at)).query(L); kept=[]; add={}
    for (x,y),q in zip(L,d):
        if q<4.2 or any(abs(x-u)<5 and abs(y-v)<5 and math.hypot(x-u,y-v)<4.6 for u,v in kept): continue
        kept.append((x,y)); add.setdefault((math.floor(x/C),math.floor(y/C)),[]).append((x,y))
    for (cx,cy),q in add.items():
        a,r=cells.setdefault((cx,cy),[0,{c:np.zeros(0,t) for c,t in T}]); wide=[rnd.uniform(3.4,6.2) for _ in q]
        v=dict(x=[(x-cx*C)*128 for x,_ in q],y=[(y-cy*C)*128 for _,y in q],z=[max(0,ground(x,y))*64 for x,y in q],h=[min(250,w*rnd.uniform(1.0,1.35)*10) for w in wide],k=[round(w*5)<<2|rnd.choice((0,0,2,3)) for w in wide])
        cells[cx,cy]=[a+len(q),{c:np.concatenate([np.array(v[c]).astype(t),r[c]]) for c,t in T}]
    keys=list(cells); body=b''.join(cells[k][1][c].tobytes() for k in keys for c,_ in T); head=np.array([[*k,cells[k][0],len(cells[k][1]['x'])-cells[k][0]] for k in keys],'<i4')
    open(f'{dst}/{name}','wb').write(gzip.compress(struct.pack('<I',len(keys))+head.tobytes()+body,9,mtime=0)); print(name,'added',len(kept),'of',len(L))
