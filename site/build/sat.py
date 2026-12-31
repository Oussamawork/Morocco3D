# Sentinel-2 (31 Mar 2026, cloud free) -> web mercator JPEG tiles
import os,sys,math,numpy as np,rasterio
from rasterio.vrt import WarpedVRT; from rasterio.enums import Resampling; from rasterio.transform import from_bounds
from PIL import Image; from concurrent.futures import ProcessPoolExecutor
for k in list(os.environ):
    if k.startswith('AWS_'): os.environ.pop(k)
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_MULTIPLEX='YES',VSI_CACHE='TRUE',GDAL_CACHEMAX='600')
B='/vsicurl/https://e84-earth-search-sentinel-data.s3.us-west-2.amazonaws.com/sentinel-2-c1-l2a/29/S/%s/2026/3/S2B_T29S%s_20260331T111821_L2A/TCI.tif'
R=20037508.342789244
def merc(la,lo): return lo/180*R, math.log(math.tan(math.pi/4+math.radians(la)/2))/math.pi*R
def grab(a):
    n,box,w,h=a; x0,y0,x1,y1=box; T=from_bounds(x0,y0,x1,y1,w,h)
    with rasterio.open(B%(n,n)) as s, WarpedVRT(s,crs='EPSG:3857',transform=T,width=w,height=h,resampling=Resampling.cubic if w>2000 else Resampling.average) as v: return v.read()
def xy(la,lo,z): n=2**z; return int((lo+180)/360*n),int((1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n)
def level(z,b):
    x0,y0=xy(b[0],b[1],z);x1,y1=xy(b[2],b[3],z); s=2*R/2**z; box=(-R+x0*s,R-(y1+1)*s,-R+(x1+1)*s,R-y0*s); w=(x1-x0+1)*256;h=(y1-y0+1)*256
    a=grab(('PT',box,w,h));c=grab(('QT',box,w,h)); m=(a.max(0)>0); im=np.where(m,a,c).astype('f4')
    empty=im.max(0)==0
    im=255*np.clip(im/255*1.28,0,1)**0.86                      # lift shadows a little
    g=im.mean(0); im=np.clip(g+(im-g)*1.16,0,255)               # and saturation
    for i,cn in enumerate((22,52,74)): im[i][empty]=cn
    im=im.transpose(1,2,0).astype('u1'); n=0
    for x in range(x0,x1+1):
        os.makedirs(f'web/tiles/sat/{z}/{x}',exist_ok=True)
        for y in range(y0,y1+1):
            p=f'web/tiles/sat/{z}/{x}/{y}.jpg'; Image.fromarray(im[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]).save(p,quality=84,optimize=True); n+=os.path.getsize(p)
    return z,x1-x0+1,y1-y0+1,round(n/1e6,1)
if __name__=='__main__':
    W=(34.33,-7.6,33.45,-6.1);C=(34.15,-7.05,33.86,-6.62)
    J=[(8,W),(9,W),(10,W),(11,W),(12,W),(13,C),(14,C)]
    with ProcessPoolExecutor(4) as e:
        for r in e.map(level,*zip(*J)): print(r,flush=True)
