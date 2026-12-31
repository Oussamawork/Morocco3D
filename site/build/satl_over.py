import glob,rasterio,numpy as np,collections
from rasterio.merge import merge; from PIL import Image,ImageDraw; from pyproj import Transformer
T=Transformer.from_crs(4326,32629,always_xy=True); F=glob.glob('sat1/*.tif'); r=rasterio.open(F[0]); print(r.profile['count'],r.dtypes,r.res,r.width,r.crs,r.tags().get('TIFFTAG_DATETIME'))
E0,N0,E1,N1=686000,3750500,714000,3778500; s=10; W=(E1-E0)//s;H=(N1-N0)//s; d0=collections.defaultdict(lambda:np.zeros((H,W,3),'u1'))
for f in F:
    with rasterio.open(f) as r: a=r.read([1,2,3],out_shape=(3,38,38)); b=r.bounds
    x=int((b.left-E0)//s);y=int((N1-b.top)//s)
    if x<0 or y<0 or x+39>W or y+39>H: continue
    t=np.asarray(Image.fromarray(a.transpose(1,2,0)).resize((39,39))); d0[f.split('/')[-1][:8]][y:y+39,x:x+39]=t
for d,m in d0.items():
    im=Image.fromarray(m); q=ImageDraw.Draw(im)
    for n,lo,la in(('Hassan',-6.8228,34.0241),('Agdal',-6.8574,34.0012),('Stade',-6.889,33.9598),('Sale',-6.815,34.0386),('Oudaya',-6.8362,34.0316),('RBA',-6.75,34.05),('PontM6',-6.7597,33.9335),('Temara',-6.93,33.917)):
        x,y=T.transform(lo,la); x=(x-E0)/s;y=(N1-y)/s; q.ellipse([x-6,y-6,x+6,y+6],outline=(255,0,0),width=2); q.text((x+8,y-6),n,fill=(255,255,0))
    im.save(f'data/ov_{d}.png'); print(d,'covered km2',(m.max(2)>0).sum()*s*s/1e6)
