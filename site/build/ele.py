# heights exactly as MapLibre draws them: bilinear over the zoom 12 terrain tiles, pixel i sitting at i/256
import glob,numpy as np; from PIL import Image
R=20037508.342789244; S=2*R/2**12
F=[(int(p.split('/')[-2]),int(p.split('/')[-1][:-4]),p) for p in glob.glob('web/tiles/dem/12/*/*.png')]
X0=min(f[0] for f in F);Y0=min(f[1] for f in F);X1=max(f[0] for f in F);Y1=max(f[1] for f in F)
A=np.zeros(((Y1-Y0+1)*256,(X1-X0+1)*256),'f4')
for x,y,p in F:
    a=np.asarray(Image.open(p).convert('RGB')).astype('f4'); A[(y-Y0)*256:(y-Y0+1)*256,(x-X0)*256:(x-X0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
def merc(X,Y):
    X,Y=np.asarray(X,float),np.asarray(Y,float); u=((X+R)/S-X0)*256; v=((R-Y)/S-Y0)*256
    u=np.clip(u,0,A.shape[1]-2);v=np.clip(v,0,A.shape[0]-2); i=v.astype(int);j=u.astype(int);a=v-i;b=u-j
    return (A[i,j]*(1-b)+A[i,j+1]*b)*(1-a)+(A[i+1,j]*(1-b)+A[i+1,j+1]*b)*a
def ll(lo,la): return merc(np.asarray(lo,float)/180*R, np.log(np.tan(np.pi/4+np.radians(la)/2))/np.pi*R)
