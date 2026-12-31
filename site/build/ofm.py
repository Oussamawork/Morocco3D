# snapshot OpenFreeMap tiles for Rabat (their FAQ allows offline areas up to 3000 tiles, 4 parallel requests)
import json,math,os,urllib.request
from concurrent.futures import ThreadPoolExecutor
UA={'User-Agent':'rabat-live-prototype/0.1'}
get=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=30).read()
u=json.loads(get('https://tiles.openfreemap.org/planet'))['tiles'][0]
def xy(la,lo,z): n=2**z; return int((lo+180)/360*n),int((1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n)
T=[]
for z in range(6,15):
    b=(34.13,-7.02,33.88,-6.66) if z>=12 else (34.6,-7.8,33.4,-6.0)
    x0,y0=xy(b[0],b[1],z);x1,y1=xy(b[2],b[3],z); T+=[(z,x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]
print('tiles',len(T))
def g(t):
    p='web/tiles/osm/%d/%d/%d.pbf'%t
    if os.path.exists(p): return os.path.getsize(p)
    for k in range(3):
        try: b=get(u.format(z=t[0],x=t[1],y=t[2])); break
        except Exception as e: b=None
    if b is None: print('fail',t); return 0
    os.makedirs(os.path.dirname(p),exist_ok=True); open(p,'wb').write(b); return len(b)
with ThreadPoolExecutor(4) as ex: print(sum(ex.map(g,T))/1e6,'MB')
