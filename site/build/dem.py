# Copernicus GLO-30 -> bare-ish terrain -> terrarium PNG tiles + small grid for vehicle heights
import os,math,json,numpy as np,rasterio,subprocess
from rasterio.merge import merge; from rasterio.warp import reproject,Resampling; from rasterio.transform import from_bounds
from scipy import ndimage as nd; from PIL import Image
src=[]
for a,o in((33,7),(34,7),(33,8),(34,8)):
    n=f'Copernicus_DSM_COG_10_N{a}_00_W00{o}_00_DEM'; p=f'data/{n}.tif'
    if not os.path.exists(p): subprocess.run(['curl','-sSf','-m','60','-o',p,f'https://copernicus-dem-30m.s3.amazonaws.com/{n}/{n}.tif'])
    if os.path.exists(p) and os.path.getsize(p)>1e4: src.append(rasterio.open(p))
print('dem tiles',len(src)); a,T=merge(src); a=a[0].astype('f4')
sea=a<=0.2
b=nd.grey_opening(a,size=(5,5)); b=nd.gaussian_filter(np.maximum(b,0),1.6); b[sea]=0      # remove buildings, keep the coast sharp
b=np.where(sea,0,b)
R=20037508.342789244
def xy(la,lo,z): n=2**z; return int((lo+180)/360*n),int((1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n)
tot=0
for z in range(8,13):
    x0,y0=xy(34.6,-7.8,z);x1,y1=xy(33.4,-6.0,z); s=2*R/2**z
    w=(x1-x0+1)*256;h=(y1-y0+1)*256; out=np.zeros((h,w),'f4')
    reproject(b,out,src_transform=T,src_crs='EPSG:4326',dst_transform=from_bounds(-R+x0*s,R-(y1+1)*s,-R+(x1+1)*s,R-y0*s,w,h),dst_crs='EPSG:3857',resampling=Resampling.bilinear,src_nodata=None,dst_nodata=0)
    v=np.round((out+32768)*4)/4; r=np.stack([v//256,v%256//1,(v%1)*256],-1).astype('u1')
    for x in range(x0,x1+1):
        os.makedirs(f'web/tiles/dem/{z}/{x}',exist_ok=True)
        for y in range(y0,y1+1):
            p=f'web/tiles/dem/{z}/{x}/{y}.png'; Image.fromarray(r[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]).save(p,optimize=True); tot+=os.path.getsize(p)
print('dem MB',tot/1e6)
np.save('data/dem.npy',b); json.dump(list(T)[:6],open('data/dem_t.json','w'))
W,N,E,S=-7.05,34.15,-6.62,33.86; nx,ny=720,560
iy=((N-(np.arange(ny)+.5)*(N-S)/ny)-T.f)/T.e-.5; ix=((W+(np.arange(nx)+.5)*(E-W)/nx)-T.c)/T.a-.5
g=nd.map_coordinates(b,np.meshgrid(iy,ix,indexing='ij'),order=1); np.clip(np.round(g*10),0,65535).astype('<u2').tofile('web/data/dem.bin'); print('grid max',g.max(),'at Hassan',nd.map_coordinates(b,[[(34.024-T.f)/T.e],[(-6.8228-T.c)/T.a]],order=1))
