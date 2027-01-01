# After a change to web/streets: takes trees off newly drawn roads (up to 4 m aside, or gone) in web/data/trees itself, so that only the files concerned change. Run from build/trees.
import glob,gzip,os,struct,numpy as np,drawn
W=os.environ.get('SITE',os.path.dirname(os.path.abspath(__file__))+'/../..')+'/web'; G,x0,y0=drawn.load(W+'/streets'); C=500; T=[('x','<u2'),('y','<u2'),('z','<u2'),('h','u1'),('k','u1')]
for f in sorted(glob.glob(W+'/data/trees/*.bin')):
    b=gzip.decompress(open(f,'rb').read()); n,=struct.unpack_from('<I',b); H=np.frombuffer(b,'<i4',n*4,4).reshape(-1,4).copy(); o=4+16*n; body=b''; mv=gone=0
    for q in H:
        m=int(q[2]+q[3]); r={}
        for c,t in T: r[c]=np.frombuffer(b,t,m,o).copy(); o+=r[c].nbytes
        x,y=r['x']/128+q[0]*C,r['y']/128+q[1]*C; X,Y,d=drawn.off(G,x0,y0,x,y); in_=(X>=q[0]*C)&(X<q[0]*C+C)&(Y>=q[1]*C)&(Y<q[1]*C+C); s=(d>0)&(d<=4)&in_; keep=(d==0)|s
        # a place where another tree already stands is no place
        for i in np.where(s)[0]:
            if (np.hypot(x-X[i],y-Y[i])[np.arange(m)!=i]<2.3).any(): keep[i]=False
        s&=keep; r['x'][s]=((X[s]-q[0]*C)*128).astype('<u2'); r['y'][s]=((Y[s]-q[1]*C)*128).astype('<u2'); mv+=int(s.sum()); gone+=int((~keep).sum()); q[2]=keep[:q[2]].sum(); q[3]=keep[-q[3]:].sum() if q[3] else 0; body+=b''.join(r[c][keep].tobytes() for c,_ in T)
    assert o==len(b)
    if mv or gone: open(f,'wb').write(gzip.compress(struct.pack('<I',n)+H.tobytes()+body,9,mtime=0)); print(os.path.basename(f),'moved',mv,'gone',gone)
