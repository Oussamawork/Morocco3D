import numpy as np,pyarrow.parquet as pq,shapely,time
from pyproj import Transformer; from rasterio.features import rasterize; from rasterio.transform import from_origin; from scipy import ndimage as nd
E0,N0,E1,N1=688000,3752800,709760,3776000;H,W=N1-N0,E1-E0
T=Transformer.from_crs(4326,32629,always_xy=True)
def geo(t,cols=[]):
    a=pq.read_table(f'ov/{t}.parquet',columns=['geometry']+cols); g=shapely.from_wkb(a['geometry'].to_pylist()); return shapely.transform(g,lambda c:np.c_[T.transform(c[:,0],c[:,1])]),a
if __name__=='__main__':
    g,_=geo('building'); tf=from_origin(E0,N1,1,1); B=rasterize(((x,1) for x in g if x.geom_type.endswith('Polygon')),(H,W),transform=tf,dtype='u1'); np.save('bmask.npy',B)
    g,a=geo('segment',['subtype','class','road_flags','width_rules','road_surface']); print(a.column('class').value_counts().to_pylist()); M=np.load('mos.npy',mmap_mode='r')
    r=[]
    for y in range(4000,H-1100,1000):
        for x in range(6000,W-1100,1000):
            m=np.asarray(M[:3,y:y+1024,x:x+1024]).astype('f4'); b=B[y:y+1024,x:x+1024]
            if (m[0]>0).mean()<.99 or b.mean()<.08: continue
            l=np.log(nd.gaussian_filter(m.sum(0),1)); gr=lambda q:np.hypot(nd.sobel(q,0),nd.sobel(q,1)); A=gr(l);A=np.minimum(A,np.percentile(A,97)); C=gr(nd.gaussian_filter(b.astype('f4'),1)); w=np.outer(np.hanning(1024),np.hanning(1024))
            c=np.fft.ifft2(np.fft.fft2((A-A.mean())*w)*np.conj(np.fft.fft2((C-C.mean())*w))).real; c=nd.gaussian_filter(c,.7,mode='wrap'); c=np.roll(c,(30,30),(0,1))[:61,:61]; i=np.unravel_index(c.argmax(),c.shape); r.append((x,y,i[1]-30,i[0]-30,(c.max()-c.mean())/c.std()))
    r=np.array(r); np.save('shift.npy',r); print(len(r)); 
    for q in r[np.argsort(-r[:,4])][:45]: print(*q.round(1))
