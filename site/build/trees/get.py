import json,os,urllib.request,concurrent.futures as cf,time
B='https://satellogic-earthview.s3.us-west-2.amazonaws.com/'; J=[k for k,s in json.load(open('list.json')) if k.endswith('TOA.tif')]
def g(k):
    p='sat1t/'+k.split('/')[-1]
    if os.path.exists(p): return 0
    for i in range(4):
        try: b=urllib.request.urlopen(B+k,timeout=60).read(); open(p+'.x','wb').write(b); os.rename(p+'.x',p); return 0
        except Exception: time.sleep(1)
    return 1
t=time.time()
with cf.ThreadPoolExecutor(40) as e: print('failed',sum(e.map(g,J)),round(time.time()-t))
import glob,rasterio,numpy as np
E0,N0,E1,N1=688000,3752800,709760,3776000;H,W=N1-N0,E1-E0
d=np.lib.format.open_memmap('mos.npy','w+','u2',(4,H,W))
for f in sorted(glob.glob('sat1t/*.tif'),reverse=True):
    with rasterio.open(f) as r: b=r.bounds;x=round(b.left-E0);y=round(N1-b.top);a=r.read()
    x0=max(0,-x);y0=max(0,-y);x1=min(384,W-x);y1=min(384,H-y)
    if x1<=x0 or y1<=y0: continue
    s=a[:,y0:y1,x0:x1];v=s.min(0)>0;t_=d[:,y+y0:y+y1,x+x0:x+x1];t_[:,v]=s[:,v]
d.flush();print(d.shape,(d[0,::8,::8]>0).mean())
