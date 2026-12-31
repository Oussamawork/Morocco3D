# Sentinel-2 10 m -> 2.5 m with ESA OpenSR's SEN2SR-Lite (CC0), several clear spring dates
import os,sys,time,json,numpy as np,torch,rasterio,pathlib,importlib.util
from rasterio.windows import from_bounds
for k in list(os.environ):
    if k.startswith('AWS_'): os.environ.pop(k)
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_MULTIPLEX='YES')
import shutil; p=pathlib.Path('sr/lite'); p.mkdir(exist_ok=True)
for f in('model','hard_constraint'): shutil.copy(f'sr/lite_{f}.safetensor',p/f'{f}.safetensor')
sys.modules.setdefault('matplotlib',type(sys)('matplotlib')); sys.modules.setdefault('matplotlib.pyplot',type(sys)('matplotlib.pyplot'))
s=importlib.util.spec_from_file_location('ll','sr/lite_load.py'); ll=importlib.util.module_from_spec(s); s.loader.exec_module(ll)
torch.set_num_threads(4); net=ll.compiled_model(p,'cpu')
E0,N0,E1,N1=688000,3752800,709760,3776000
D=json.load(open('data/dates.json')); dates=sys.argv[2:] or ['2026-03-31','2026-04-15','2026-03-16','2026-02-24']
def load(d):
    f=f'sr/{d}.npy'
    if os.path.exists(f): return np.load(f)
    u=D[d]['SPT_2'][1]; out=[]
    for b in('B04','B03','B02','B08'):
        with rasterio.open('/vsicurl/'+u.replace('B04.tif',b+'.tif')) as r: out.append(r.read(1,window=from_bounds(E0,N0,E1,N1,r.transform))); 
    a=np.stack(out); np.save(f,a); return a
if sys.argv[1]=='test':
    a=load(dates[0]); print(a.shape,a.dtype,np.percentile(a,[1,50,99],axis=(1,2)).round())
    x=torch.tensor(np.clip(a[:,900:1028,1000:1128]*1e-4-.1,0,1)[None],dtype=torch.float32); t=time.time()
    with torch.no_grad(): y=net(x)
    print('patch s',time.time()-t,y.shape); from PIL import Image
    v=lambda q:(np.clip(q[:3].transpose(1,2,0)/.32,0,1)**.7*255).astype('u1')
    A=Image.fromarray(v(x[0].numpy())).resize((768,768),Image.BICUBIC);B=Image.fromarray(v(y[0].numpy())).resize((768,768),Image.BICUBIC); im=Image.new('RGB',(1546,768));im.paste(A,(0,0));im.paste(B,(778,0));im.save('data/sr_test.png')
else:
    H=(N1-N0)//10;W=(E1-E0)//10; ov=16;st=128-2*ov
    for d in dates:
        a=load(d); x=np.clip(a.astype('f4')*1e-4-.1,0,1); x=np.pad(x,((0,0),(ov,ov+st),(ov,ov+st)),'reflect'); o=np.lib.format.open_memmap(f'sr/sr_{d}.npy','w+','u2',(4,H*4,W*4)); t=time.time(); n=0; J=[(i,j) for i in range(0,H,st) for j in range(0,W,st)]
        for k in range(0,len(J),8):
            q=J[k:k+8]; b=torch.tensor(np.stack([x[:,i:i+128,j:j+128] for i,j in q]))
            with torch.no_grad(): y=net(b).numpy()
            for (i,j),r in zip(q,y):
                c=r[:,ov*4:-ov*4,ov*4:-ov*4]; h=min(st,H-i)*4;w=min(st,W-j)*4; o[:,i*4:i*4+h,j*4:j*4+w]=np.clip(c[:,:h,:w]*2e4,0,65535)
        o.flush(); print(d,len(J),'patches',round(time.time()-t),'s',flush=True)
