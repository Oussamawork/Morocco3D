# colour from Sentinel-2 (median of sharpened spring dates), detail from Satellogic 1 m where it exists
import numpy as np,glob,rasterio,json,sys,os
from scipy import ndimage as nd
E0,N0,E1,N1=688000,3752800,709760,3776000
def srmed():
    if os.path.exists('sr/med.npy'): return np.load('sr/med.npy',mmap_mode='r')
    F=sorted(glob.glob('sr/sr_2026*.npy')); A=[np.load(f,mmap_mode='r') for f in F]; ref=[i for i,f in enumerate(F) if '03-31' in f][0]; o=np.zeros(A[0].shape,'u2')
    for b in range(4):
        q=[a[b].astype('f4') for a in A]; land=q[ref]>0; r=[np.percentile(x[::7,::7],[20,50,80]) for x in q]
        q=[np.clip((x-p[1])*(r[ref][2]-r[ref][0])/(p[2]-p[0])+r[ref][1],0,65535) for x,p in zip(q,r)]
        w=np.stack(q); s=np.sort(w,0); o[b]=((s[1]+s[2])/2 if len(q)==4 else np.median(w,0))
    np.save('sr/med.npy',o); return o
if __name__=='__main__':
    m=srmed(); print('sr median',m.shape,[np.percentile(m[b][::9,::9],[2,50,98]).round() for b in range(4)])
    H,W=N1-N0,E1-E0
    # mosaic of the raw 1 m tiles (feather not needed: neighbours come from the same pass)
    d=np.lib.format.open_memmap('sat1/mos.npy','w+','u2',(4,H,W)); n=0
    for f in sorted(glob.glob('sat1t/*.tif'),reverse=True):
        with rasterio.open(f) as r:
            b=r.bounds; x=round(b.left-E0);y=round(N1-b.top); a=r.read()
        x0=max(0,-x);y0=max(0,-y);x1=min(384,W-x);y1=min(384,H-y)
        if x1<=x0 or y1<=y0: continue
        s=a[:,y0:y1,x0:x1]; v=s.min(0)>0; t=d[:,y+y0:y+y1,x+x0:x+x1]; t[:,v]=s[:,v]; n+=1
    d.flush(); print('mosaic tiles',n,'cover',float((d[0,::8,::8]>0).mean()))
