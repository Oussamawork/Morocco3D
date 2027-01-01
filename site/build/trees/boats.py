# boats lying on the river when the open 1 m picture was taken (Nov/Dec 2022): bright marks on the water, with length and heading
import numpy as np,json,shapely,math; from shapely import STRtree; from align import geo,T,E0,N0,E1,N1; from det import fit; from scipy import ndimage as nd; from rasterio.features import rasterize; from rasterio.transform import from_origin; from PIL import Image,ImageDraw
F=fit()[0]; g,a=geo('water',['subtype','class','names']); 
x0,y1=T.transform(-6.8450,34.0420);x1,y0=T.transform(-6.8000,34.0100); x0,y0,x1,y1=map(round,(x0,y0,x1,y1)); W=x1-x0;H=y1-y0; print(W,H)
for q,c,n in zip(g,a['class'].to_pylist(),a['names'].to_pylist()):
    if 'olygon' in q.geom_type and q.intersects(shapely.box(x0,y0,x1,y1)) and q.area>3000 and c!='ocean': print(c,(n or {}).get('primary'),round(q.area),[round(v,4) for v in T.transform(q.centroid.x,q.centroid.y,direction='INVERSE')])
wat=rasterize([(q,1) for q,c in zip(g,a['class'].to_pylist()) if 'olygon' in q.geom_type and c not in('swimming_pool',)],(H,W),transform=from_origin(x0,y1,1,1),dtype='u1')
ig,ia=geo('infrastructure',['class','names']); br=[q.buffer(9) for q,c in zip(ig,ia['class'].to_pylist()) if c=='bridge']; pier=[(q,c) for q,c in zip(ig,ia['class'].to_pylist()) if c in('pier','breakwater','quay')]
bm=rasterize([(q,1) for q in br],(H,W),transform=from_origin(x0,y1,1,1),dtype='u1')
dx,dy=[F[k]@np.array([1,1.2,1.1]) for k in(0,1)]; print('shift',dx,dy); M=np.load('mos.npy',mmap_mode='r'); r=round(N1-y1+dy);c=round(x0-E0+dx); m=np.asarray(M[:,r:r+H,c:c+W]).astype('f4'); np.save('riv.npy',m)
nir=m[3]; lum=m[:3].mean(0); w=nd.binary_erosion(wat>0,iterations=4)&(bm==0); base=nd.median_filter(lum[::2,::2],31).repeat(2,0).repeat(2,1)[:H,:W]; nb=nd.median_filter(nir[::2,::2],31).repeat(2,0).repeat(2,1)[:H,:W]
ex=np.maximum(lum-base,(nir-nb)); hit=w&(ex>260)&(nir>nb+110); L,n=nd.label(hit,np.ones((3,3))); print('marks',n); out=[]
for i,s in enumerate(nd.find_objects(L)):
    yy,xx=np.where(L[s]==i+1); k=len(yy)
    if k<4 or k>900: continue
    yy=yy+s[0].start;xx=xx+s[1].start; q=np.c_[xx-xx.mean(),-(yy-yy.mean())]; e,v=np.linalg.eigh(q.T@q/k+np.eye(2)*.08); l=4*math.sqrt(e[1])*.95;b=4*math.sqrt(e[0]); out.append((x0+xx.mean()+.5,y1-yy.mean()-.5,l,b,math.atan2(v[1,1],v[0,1]),k,lum[yy,xx].mean()))
out=np.array(out); np.save('boats.npy',out); print(len(out),np.percentile(out[:,2],[10,50,90]))
im=np.clip((m[:3]-300)/2600,0,1)**.7; I=Image.fromarray((im.transpose(1,2,0)*255).astype('u1')); cr=[(-6.8226,34.0300,170),(-6.8290,34.0300,300),(-6.8215,34.0265,260),(-6.8330,34.0335,260)]; o=Image.new('RGB',(2000,2000))
for t,(lo,la,h) in enumerate(cr):
    X,Y=T.transform(lo,la);x=int(X-x0)-h;y=int(y1-Y)-h; s=1000/2/h; q=I.crop((x,y,x+2*h,y+2*h)).resize((1000,1000),3); d=ImageDraw.Draw(q)
    f=lambda p:((p[0]-x0-x)*s,(y1-p[1]-y)*s)
    for B in out: u=(math.cos(B[4])*B[2]/2,math.sin(B[4])*B[2]/2); d.line([f((B[0]-u[0],B[1]-u[1])),f((B[0]+u[0],B[1]+u[1]))],fill=(255,40,40),width=2)
    for p,c_ in pier:
        for l in(p.geoms if hasattr(p,'geoms') else [p]): d.line([f(z) for z in shapely.get_coordinates(l)],fill=(255,230,0),width=2)
    o.paste(q,(t%2*1000,t//2*1000))
o.save('boats.png')
