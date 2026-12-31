# many small tiles -> a few dozen bundles: [u32 header length][json index][tile bytes...]
import glob,os,json,struct,gzip,collections,shutil
shutil.rmtree('web/packs',ignore_errors=True); os.makedirs('web/packs'); man={}
def key(src,z,x,y):
    up=lambda b:f'{b}-{x>>(z-b)}-{y>>(z-b)}'
    if src=='sat': return 'low' if z<=11 else 'z12-%d-%d'%(x>>3,y>>3) if z==12 else up(12)+'m' if z<=14 else up(13)+'h' if z<=16 else up(14)+'x'
    if src=='dem': return 'low' if z<12 else 'z12-%d-%d'%(x>>2,y>>2)
    if src=='osm': return 'low' if z<12 else up(12)
    return up(12)
for src,d,ext in(('sat','sat2','webp'),('dem','dem','png'),('osm','osm','pbf'),('b3','b3','bin')):
    B=collections.defaultdict(dict)
    for p in glob.glob(f'web/tiles/{d}/*/*/*.{ext}'):
        z,x,y=[int(a) for a in p[:-len(ext)-1].split('/')[-3:]]; b=open(p,'rb').read()
        if ext in('pbf','bin'): b=gzip.compress(b,9,mtime=0)
        B[key(src,z,x,y)][f'{z}/{x}/{y}']=b
    man[src]={}
    for k,t in B.items():
        idx={};o=0
        for n,b in t.items(): idx[n]=[o,len(b)];o+=len(b);man[src][n]=k
        h=json.dumps(idx,separators=(',',':')).encode(); open(f'web/packs/{src}-{k}.bin','wb').write(struct.pack('<I',len(h))+h+b''.join(t.values()))
    print(src,len(B),'packs',round(sum(os.path.getsize(f) for f in glob.glob(f'web/packs/{src}-*'))/1e6,1),'MB, biggest',max(os.path.getsize(f) for f in glob.glob(f'web/packs/{src}-*'))/1e6)
# which bundle holds a tile
json.dump({s:{'k':(ks:=sorted(set(t.values()))),'t':{n:ks.index(k) for n,k in t.items()}} for s,t in man.items()},open('web/packs/index.json','w'),separators=(',',':')); print('index kB',os.path.getsize('web/packs/index.json')/1e3)
