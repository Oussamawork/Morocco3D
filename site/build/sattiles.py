import rasterio,math,os,sys,numpy as np,io,shutil,glob,time
from rasterio.vrt import WarpedVRT; from rasterio.enums import Resampling; from rasterio.transform import from_bounds; from PIL import Image,ImageFilter; from concurrent.futures import ProcessPoolExecutor; from pyproj import Transformer
R=20037508.342789244; E0,N0,E1,N1=688000,3752800,709760,3776000
T=Transformer.from_crs(32629,4326,always_xy=True); c=[T.transform(x,y) for x in(E0,E1) for y in(N0,N1)]; W=max(c[0][0],c[1][0])+1e-3;E=min(c[2][0],c[3][0])-1e-3;S=max(c[0][1],c[2][1])+1e-3;N=min(c[1][1],c[3][1])-1e-3
def xy(la,lo,z): n=2**z; return (lo+180)/360*n,(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n
def tone(a):                                    # calmer highlights and colour than the first version
    a=a.astype('f4')/255; g=(a@np.array([.3,.55,.15],'f4'))[...,None]; a=g+(a-g)*.80; return (np.clip(a**1.13*.95,0,1)*255+.5).astype('u1')
mos=None
def row(a):
    global mos
    z,x,ys=a; n=tot=0
    if mos is None: mos=np.load('sat1/mos.npy',mmap_mode='r')
    s=2*R/2**z; os.makedirs(f'web/tiles/sat2/{z}/{x}',exist_ok=True); inv=Transformer.from_crs(3857,32629,always_xy=True)
    y0,y1=ys[0],ys[-1]; bb=(-R+x*s,R-(y1+1)*s,-R+(x+1)*s,R-y0*s); h=(y1-y0+1)*256
    with rasterio.open('sat1/fused.tif') as r, WarpedVRT(r,crs='EPSG:3857',transform=from_bounds(*bb,256,h),width=256,height=h,resampling=Resampling.cubic if z>=16 else Resampling.average,add_alpha=True) as v: A=v.read()
    for y in ys:
        q=A[:,(y-y0)*256:(y-y0+1)*256]; al=q[3]; 
        if z==17:                               # only where the 1 m pass exists and there is land
            X,Y=inv.transform(-R+(x+np.array([.1,.5,.9,.1,.9,.5,.1,.5,.9]))*s,R-(y+np.array([.1,.1,.1,.5,.5,.5,.9,.9,.9]))*s); i=(N1-Y).astype(int);j=(X-E0).astype(int); ok=(i>=0)&(i<N1-N0)&(j>=0)&(j<E1-E0)
            if not ok.any() or max(int(mos[0,a,b]) for a,b in zip(i[ok],j[ok]))==0: continue
            m=q[:3].astype('f4'); 
            if m[2].std()<7 and m[2].mean()>m[0].mean()+18: continue          # open water
        im=tone(q[:3].transpose(1,2,0))
        if z>=16: im=np.asarray(Image.fromarray(im).filter(ImageFilter.UnsharpMask(1.1,95 if z==17 else 60,1)))
        if al.min()<255:
            if z>14: continue
            p=f'web/tiles/sat/{z}/{x}/{y}.jpg'
            if not os.path.exists(p): continue
            o=tone(np.asarray(Image.open(p).convert('RGB'))); k=(al[...,None]/255.); im=(im*k+o*(1-k)).astype('u1')
        f=f'web/tiles/sat2/{z}/{x}/{y}.webp'; Image.fromarray(im).save(f,'WEBP',quality={17:88,16:84}.get(z,84),method=4); n+=1;tot+=os.path.getsize(f)
    return z,n,tot
def old(p):
    q=p.replace('/sat/','/sat2/').replace('.jpg','.webp')
    if os.path.exists(q): return 0
    os.makedirs(os.path.dirname(q),exist_ok=True); Image.fromarray(tone(np.asarray(Image.open(p).convert('RGB')))).save(q,'WEBP',quality=82,method=4); return os.path.getsize(q)
if __name__=='__main__':
    zs=[int(a) for a in sys.argv[1:]] or [13,14,15,16,17]; t=time.time(); J=[]
    for z in zs:
        x0,y0=xy(N,W,z);x1,y1=xy(S,E,z); f=(math.ceil,math.floor) if z>14 else (math.floor,math.ceil)
        for x in range(f[0](x0),f[1](x1)): J.append((z,x,list(range(f[0](y0),f[1](y1)))))
    C={}
    with ProcessPoolExecutor(4) as ex:
        for z,n,b in ex.map(row,J): C.setdefault(z,[0,0]); C[z][0]+=n;C[z][1]+=b
        if 13 in zs: print('others',sum(ex.map(old,glob.glob('web/tiles/sat/*/*/*.jpg'),chunksize=20))/1e6,'MB')
    print({z:(n,round(b/1e6,1)) for z,(n,b) in C.items()},round(time.time()-t),'s')
