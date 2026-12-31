import numpy as np,rasterio,math,sys,os,time
from rasterio.transform import from_origin; from scipy import ndimage as nd; from concurrent.futures import ProcessPoolExecutor; from pyproj import Transformer; from PIL import Image
E0,N0,E1,N1=688000,3752800,709760,3776000; H,W=N1-N0,E1-E0
med=np.load('sr/med.npy',mmap_mode='r'); mos=np.load('sat1/mos.npy',mmap_mode='r'); K=np.array([.35,.45,.2],'f4')[:,None,None]
def shifts():
    """offset of the 1 m pass against Sentinel-2, measured on 1 km blocks"""
    S=[]
    for y in range(6000,H-1500,900):
        for x in range(8600,W-1100,900):
            a=np.asarray(mos[:3,y:y+1024:2,x:x+1024:2]).astype('f4'); 
            if (a[0]>0).mean()<.99: continue
            a=nd.gaussian_filter((a*K).sum(0),2.2); b=np.asarray(med[:3,y*2//5:y*2//5+410,x*2//5:x*2//5+410]).astype('f4'); b=nd.zoom((b*K).sum(0),1024/2/409.6,order=1)[:512,:512]
            f=lambda q:np.fft.fft2((np.hypot(nd.sobel(q,0),nd.sobel(q,1))-0)*np.outer(np.hanning(512),np.hanning(512)))
            A,B=f(a-a.mean()),f(b-b.mean()); c=np.fft.ifft2(A*np.conj(B)/(np.abs(A*B)+1e-3)).real; c=nd.gaussian_filter(c,1); i=np.unravel_index(c.argmax(),c.shape); s=[(k if k<256 else k-512)*2 for k in i]
            if max(map(abs,s))<40: S.append((x,y,s[1],s[0],c.max()/c.std()))
    return np.array(S)
def lut():
    T=Transformer.from_crs(32629,4326,always_xy=True); r=np.random.default_rng(1); x=r.integers(0,W-20,60000);y=r.integers(0,H-20,60000); lo,la=T.transform(E0+x,N1-y); n=2**14; tx=(lo+180)/360*n;ty=(1-np.arcsinh(np.tan(np.radians(la)))/np.pi)/2*n; C={};old=np.zeros((60000,3))
    for i in range(60000):
        k=(int(tx[i]),int(ty[i])); 
        if k not in C: C[k]=np.asarray(Image.open(f'web/tiles/sat/14/{k[0]}/{k[1]}.jpg')) if os.path.exists(f'web/tiles/sat/14/{k[0]}/{k[1]}.jpg') else None
        if C[k] is not None: old[i]=C[k][int(ty[i]%1*256),int(tx[i]%1*256)]
    v=np.stack([nd.uniform_filter(np.asarray(med[b]).astype('f4')[::1,::1],4)[y*2//5,x*2//5] for b in range(3)],1); p=np.r_[0,.3,1,2,np.linspace(4,96,47),98,99,99.7,100]
    return [(np.maximum.accumulate(np.percentile(v[:,b],p))+np.arange(len(p))*1e-3,np.percentile(old[:,b],p)) for b in range(3)]
def block(a):
    y,x,off,L,dark=a; P=96; h=min(2000,H-y);w=min(2000,W-x); y0=max(0,y-P);x0=max(0,x-P);y1=min(H,y+h+P);x1=min(W,x+w+P)
    # colour, upsampled from 2.5 m
    gy=(np.arange(y0,y1)+.5)/2.5-.5;gx=(np.arange(x0,x1)+.5)/2.5-.5; j0=max(0,int(gy[0])-3);i0=max(0,int(gx[0])-3); s=np.asarray(med[:3,j0:int(gy[-1])+4,i0:int(gx[-1])+4]).astype('f4')
    c=np.stack([nd.map_coordinates(q,np.meshgrid(gy-j0,gx-i0,indexing='ij'),order=1,mode='nearest') for q in s])
    dx,dy=off(x+w/2,y+h/2) if callable(off) else off
    ys=np.clip(np.arange(y0,y1)+int(round(dy)),0,H-1);xs=np.clip(np.arange(x0,x1)+int(round(dx)),0,W-1); m=np.asarray(mos[:3,ys[0]:ys[-1]+1,xs[0]:xs[-1]+1]).astype('f4'); m=m[:,ys-ys[0]][:,:,xs-xs[0]]; ok=(m.min(0)>0)
    if ok.any():
        l=(np.maximum(m-dark[:3,None,None],8)*K).sum(0); wv=nd.gaussian_filter(ok.astype('f4'),5); lp=nd.gaussian_filter(np.where(ok,l,0),5)/np.maximum(wv,1e-3); hf=np.where(ok,l/np.maximum(lp,1),1)
        # a light touch of local sharpening, then fade out near the edge of the pass
        hf=np.clip(nd.gaussian_filter(hf,.3),.4,2.3); ed=np.clip(nd.distance_transform_edt(np.pad(ok,1,constant_values=False) if 0 else ok)/45,0,1); nir=np.asarray(mos[3,ys[0]:ys[-1]+1,xs[0]:xs[-1]+1])[ys-ys[0]][:,xs-xs[0]].astype('f4'); water=nd.gaussian_filter(((nir-dark[3])/np.maximum(m[1]-dark[1]+60,60)<1.0).astype('f4'),6); ed=ed*(1-.85*np.clip(water*1.6-.6,0,1)); c=c*(1+(hf-1)*ed)
    o=np.stack([np.interp(c[b],L[b][0],L[b][1]) for b in range(3)]); return y,x,np.clip(o[:,y-y0:y-y0+h,x-x0:x-x0+w],0,255).astype('u1'),(ok[y-y0:y-y0+h,x-x0:x-x0+w]).mean()
if __name__=='__main__':
    t=time.time(); S=shifts(); g=S[S[:,4]>np.percentile(S[:,4],40)]; w1=g[g[:,0]<14200];w2=g[g[:,0]>=14200]; print('blocks',len(S),'strip1 shift',np.median(w1[:,2:4],0),w1[:,2:4].std(0).round(1),'strip2',np.median(w2[:,2:4],0) if len(w2) else None,w2[:,2:4].std(0).round(1) if len(w2) else '')
    o1=tuple(np.median(w1[:,2:4],0));o2=tuple(np.median(w2[:,2:4],0)) if len(w2) else (0,0); L=lut(); v=np.asarray(mos[:,::16,::16]); dark=np.array([np.percentile(b[b>0],.5)*.93 for b in v],'f4'); print('dark',dark,round(time.time()-t),'s',flush=True)
    J=[(y,x,o1 if x<14200 else o2,L,dark) for y in range(0,H,2000) for x in range(0,W,2000)]
    pr=dict(driver='GTiff',width=W,height=H,count=3,dtype='uint8',crs='EPSG:32629',transform=from_origin(E0,N1,1,1),tiled=True,blockxsize=512,blockysize=512,compress='LZW',predictor=2,photometric='RGB',BIGTIFF='YES')
    with rasterio.open('sat1/fused.tif','w',**pr) as r, ProcessPoolExecutor(4) as ex:
        for y,x,o,c in ex.map(block,J): r.write(o,window=((y,y+o.shape[1]),(x,x+o.shape[2])))
    print('fused',round(time.time()-t),'s')
