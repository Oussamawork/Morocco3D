# The street surfaces as the map draws them, as a picture of .5 m cells: where a tree may not stand, and the nearest place where it may.
import json,glob,os,numpy as np; from scipy import ndimage as nd; from rasterio.features import rasterize; from rasterio.transform import from_origin
def load(D):
    I=json.load(open(D+'/index.json')); T=I['tile']; u=I['unit']; N=T*2; has=[tuple(a) for a in I['has']]; X0=min(a[0] for a in has);Y0=min(a[1] for a in has); G=np.full(((max(a[1] for a in has)-Y0+1)*N,(max(a[0] for a in has)-X0+1)*N),255,'u1'); rk=[I['kinds'].index(k) for k in('road','bed','pool')]
    for i,j in has:
        g=json.load(open(f'{D}/{i}_{j}.json'))['g']; S=[]
        for kd,an,dx,dy,di in g:
            x=np.cumsum(dx)*u;y=np.cumsum(dy)*u;t=np.cumsum(di).reshape(-1,3)
            if kd in rk: S+=[({'type':'Polygon','coordinates':[[(x[a],y[a]) for a in(*q,q[0])]]},1) for q in t]
        im=rasterize(S,(N,N),transform=from_origin(0,T,.5,.5),dtype='u1',all_touched=False) if S else np.zeros((N,N),'u1'); G[(j-Y0)*N:(j-Y0+1)*N,(i-X0)*N:(i-X0+1)*N]=im[::-1]      # rows run north
    return G,X0*T,Y0*T
def off(G,x0,y0,x,y,gap=1.,B=1600,E=60):
    """moves points that stand on a drawn road, or less than `gap` from one, to the nearest free place; gives new x, y and how far each one moved"""
    i=((y-y0)*2).astype(int);j=((x-x0)*2).astype(int); X,Y,m=x.copy(),y.copy(),np.zeros(len(x)); ker=np.hypot(*np.mgrid[-2:3,-2:3])*.5<=gap
    for p in range(0,G.shape[0],B):
        for q in range(0,G.shape[1],B):
            k=np.where((i>=p)&(i<min(p+B,G.shape[0]))&(j>=q)&(j<min(q+B,G.shape[1])))[0]
            if not len(k): continue
            a0,b0=max(p-E,0),max(q-E,0); bad=nd.binary_dilation(G[a0:p+B+E,b0:q+B+E]==1,ker); k=k[bad[i[k]-a0,j[k]-b0]]
            if not len(k): continue
            d,(a,b)=nd.distance_transform_edt(bad,return_indices=True); u,v=i[k]-a0,j[k]-b0; m[k]=d[u,v]*.5; X[k]=x0+(b[u,v]+b0+.5)/2; Y[k]=y0+(a[u,v]+a0+.5)/2
    return X,Y,m
