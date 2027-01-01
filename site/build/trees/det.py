# finds single trees and groves in the open 1 m picture (Satellogic EarthView, CC BY 4.0) from its near-infrared band
import numpy as np,sys,time; from scipy import ndimage as nd; from concurrent.futures import ProcessPoolExecutor
E0,N0,E1,N1=688000,3752800,709760,3776000;H,W=N1-N0,E1-E0; SIG=np.array([1.1,1.5,2.1,2.9,4.0,5.4])
def fit():
    r=np.load('shift.npy'); F=[]
    for lo,hi in((0,14500),(14500,99999)):
        q=r[(r[:,0]>=lo)&(r[:,0]<hi)&(r[:,4]>4.5)]; A=np.c_[np.ones(len(q)),q[:,0]/1e4,q[:,1]/1e4]; w=np.ones(len(q))
        for _ in range(20): c=[np.linalg.lstsq(A*w[:,None],q[:,k]*w,rcond=None)[0] for k in(2,3)]; e=np.hypot(*[A@c[k]-q[:,2+k] for k in(0,1)]); w=1/(1+(e/1.2)**2)
        F.append(c); print('strip',lo,len(q),'median rest',np.median(e).round(2),file=sys.stderr)
    return F
def block(a):
    y,x=a;P=40;h=min(1000,H-y);w=min(1000,W-x);y0=max(0,y-P);x0=max(0,x-P); M=np.load('mos.npy',mmap_mode='r'); m=np.asarray(M[:,y0:y+h+P,x0:x+w+P]).astype('f4'); ok=m.min(0)>0
    if ok.mean()<.02: return np.zeros((0,8))
    ok=nd.binary_erosion(ok,iterations=3); v=np.where(ok,(m[3]-m[0])/(m[3]+m[0]+1),0); vs=nd.gaussian_filter(v,.8); nir=nd.gaussian_filter(m[3],.8); red=nd.gaussian_filter(m[0],.8); grn=nd.gaussian_filter(m[1],.8)
    L=np.stack([-s*s*nd.gaussian_laplace(v,s) for s in SIG]); pk=(L==nd.maximum_filter(L,size=(3,3,3)))&(L>.055)&(vs>.12)&ok; k,i,j=np.where(pk)
    # canopy: dense green, rough in the infrared (crowns and gaps), not smooth like a lawn or a field
    mu=nd.uniform_filter(nir,9); sd=np.sqrt(np.maximum(nd.uniform_filter(nir*nir,9)-mu*mu,0))/np.maximum(mu,1); den=nd.uniform_filter((v>.3).astype('f4'),9); g=nd.gaussian_filter(m[3],1.3); can=(den>.18)&(sd>CAN)&ok
    top=(g==nd.maximum_filter(g,footprint=np.hypot(*np.mgrid[-3:4,-3:4])<=3.2))&can&(vs>.29); ci,cj=np.where(top)
    R=np.r_[np.c_[i,j,SIG[k],L[k,i,j],vs[i,j],sd[i,j],red[i,j],np.zeros(len(i))],np.c_[ci,cj,np.full(len(ci),2.2),np.full(len(ci),.2),vs[ci,cj],sd[ci,cj],red[ci,cj],np.ones(len(ci))]]
    R[:,0]+=y0;R[:,1]+=x0; return R[(R[:,0]>=y)&(R[:,0]<y+h)&(R[:,1]>=x)&(R[:,1]<x+w)]
CAN=.085
if __name__=='__main__':
    t=time.time(); J=[(y,x) for y in range(0,H,1000) for x in range(0,W,1000)]
    with ProcessPoolExecutor(4) as e: R=np.concatenate(list(e.map(block,J)))
    np.save('raw.npy',R); print(len(R),'blobs',(R[:,7]==0).sum(),round(time.time()-t))
