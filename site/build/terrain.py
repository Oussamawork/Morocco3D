# Ground height exactly as the map draws it, read from the zoom 12 height tiles in web/packs
import os,struct,json,glob,io,re,numpy as np,math;from PIL import Image
R=20037508.342789244;S=2*R/2**12;T={}
for p in glob.glob(os.path.dirname(os.path.abspath(__file__))+'/../web/packs/dem-z12-*.bin'):
    b=open(p,'rb').read();n,=struct.unpack('<I',b[:4]);ix=json.loads(b[4:4+n])
    for k,(o,l) in ix.items():
        z,x,y=map(int,k.split('/'))
        if z==12:a=np.asarray(Image.open(io.BytesIO(b[4+n+o:4+n+o+l])).convert('RGB')).astype('f4');T[x,y]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
def px(u,v):
    t=T.get((u>>8,v>>8));return float(t[v&255,u&255]) if t is not None else 0
def h(lo,la):
    u=(lo/360+.5)*2**20;v=(.5-math.log(math.tan(math.pi/4+math.radians(la)/2))/math.pi/2)*2**20;j=int(u);i=int(v);b=u-j;a=v-i
    return (px(j,i)*(1-b)+px(j+1,i)*b)*(1-a)+(px(j,i+1)*(1-b)+px(j+1,i+1)*b)*a
