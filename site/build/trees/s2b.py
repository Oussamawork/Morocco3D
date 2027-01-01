import os,re,urllib.request,numpy as np,rasterio; from rasterio.vrt import WarpedVRT; from rasterio.enums import Resampling; from rasterio.transform import from_origin; from concurrent.futures import ThreadPoolExecutor
for k in list(os.environ):
    if k.startswith('AWS_'): os.environ.pop(k)
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR')
H='https://e84-earth-search-sentinel-data.s3.us-west-2.amazonaws.com/'
def ls(p): return re.findall(r'<Prefix>([^<]+/)</Prefix></CommonPrefixes>',urllib.request.urlopen(H+'?list-type=2&delimiter=/&prefix='+p,timeout=30).read().decode())
D=ls('sentinel-2-c1-l2a/29/S/PT/2026/8/')+ls('sentinel-2-c1-l2a/29/S/PT/2026/7/')+ls('sentinel-2-c1-l2a/29/S/PT/2026/10/'); print(len(D))
def rd(u,rs=Resampling.bilinear):
    with rasterio.open('/vsicurl/'+u) as s, WarpedVRT(s,crs='EPSG:32629',transform=from_origin(688000,3776000,10,10),width=2176,height=2320,resampling=rs) as v: return v.read(1).astype('f4')
def cloud(p):
    try: c=rd(H+p+'SCL.tif',Resampling.nearest); return ((c>=8)&(c<=10)|(c==3)|(c==0)).mean()
    except Exception as e: return 9
with ThreadPoolExecutor(12) as e: C=list(e.map(cloud,D))
best=sorted(zip(C,D)); print(best[:6]); summer=[d for c,d in best if '/8/' in d or '/7/' in d][:2]; autumn=[d for c,d in best if '/10/' in d][:1]
S=['sentinel-2-c1-l2a/29/S/PT/2026/3/S2B_T29SPT_20260331T111821_L2A/']+summer+autumn; J=[(s,b) for s in S for b in('B03','B04','B08','B05','B11')]
def one(a):
    x=rd(H+a[0]+a[1]+'.tif'); 
    if '/PT/2026/3' in a[0]: q=rd(H+a[0].replace('PT/','QT/').replace('SPT','SQT')+a[1]+'.tif')
    else:
        try:
            u=[d for d in ls(re.sub(r'S2.*','',a[0].replace('PT/','QT/'))) if a[0].split('_')[-2][:8] in d]; q=rd(H+u[0]+a[1]+'.tif')
        except Exception as ex: q=0*x
    return np.where(x==0,q,x)
with ThreadPoolExecutor(8) as e: A=np.stack(list(e.map(one,J)))
np.save('s2b.npy',A); print(S,A.shape,[(a==0).mean().round(2) for a in A[::5]])
