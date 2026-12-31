# Overture rows in the Rabat box without DuckDB extensions, by range requests: footers first, then only the row groups that touch the box.
# python3 build/ovpull.py OUTDIR transportation/segment      (needs pyarrow, requests)
import re,io,sys,requests,pyarrow as pa,pyarrow.parquet as pq,pyarrow.compute as pc,concurrent.futures as cf
from urllib.parse import quote
H='https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/';rel='2026-12-16.0';BOX=(-6.99,33.90,-6.70,34.08)
S=requests.Session();S.mount('https://',requests.adapters.HTTPAdapter(pool_maxsize=40,max_retries=4))
class F(io.RawIOBase):
    def __init__(s,k,n): s.k=k;s.n=n;s.p=0;s.tail=None
    def seekable(s): return True
    def readable(s): return True
    def seek(s,o,w=0): s.p=o if w==0 else s.p+o if w==1 else s.n+o; return s.p
    def tell(s): return s.p
    def size(s): return s.n
    def rng(s,a,b): 
        r=S.get(H+s.k,headers={'Range':f'bytes={a}-{b-1}'},timeout=60); r.raise_for_status(); return r.content
    def read(s,n=-1):
        n=s.n-s.p if n is None or n<0 else min(n,s.n-s.p)
        if n<=0: return b''
        T=1<<20
        if s.p>=s.n-T:
            if s.tail is None: s.t0=max(0,s.n-T); s.tail=s.rng(s.t0,s.n)
            b=s.tail[s.p-s.t0:s.p-s.t0+n]
        else: b=s.rng(s.p,s.p+n)
        s.p+=n; return b
    def readinto(s,b): d=s.read(len(b)); b[:len(d)]=d; return len(d)
def ls(th,ty):
    o=[];tok=''
    while 1:
        t=S.get(H+f'?list-type=2&prefix=release/{rel}/theme={th}/type={ty}/'+tok,timeout=60).text
        o+=[(k,int(n)) for k,n in re.findall(r'<Key>([^<]+\.parquet)</Key>.*?<Size>(\d+)</Size>',t)]
        m=re.search(r'<NextContinuationToken>([^<]+)<',t)
        if not m: return o
        tok='&continuation-token='+quote(m[1],safe='')
def one(a):
    f=pq.ParquetFile(F(*a),pre_buffer=False); md=f.metadata; ix={}
    g0=md.row_group(0)
    for i in range(g0.num_columns):
        p=g0.column(i).path_in_schema
        if p.startswith('bbox.'): ix[p[5:]]=i
    hit=[]
    for g in range(md.num_row_groups):
        r=md.row_group(g);s={k:r.column(i).statistics for k,i in ix.items()}
        if s['xmin'].min<=BOX[2] and s['xmax'].max>=BOX[0] and s['ymin'].min<=BOX[3] and s['ymax'].max>=BOX[1]: hit.append(g)
    if not hit: return None
    t=f.read_row_groups(hit); b=t['bbox'].combine_chunks(); q=lambda k:pc.struct_field(b,k)
    return t.filter(pc.and_(pc.and_(pc.greater(q('xmax'),BOX[0]),pc.less(q('xmin'),BOX[2])),pc.and_(pc.greater(q('ymax'),BOX[1]),pc.less(q('ymin'),BOX[3]))))
OUT=sys.argv[1]
for a in sys.argv[2:]:
    th,ty=a.split('/'); fs=ls(th,ty); print(ty,len(fs),'files',flush=True)
    with cf.ThreadPoolExecutor(24) as ex: ts=[t for t in ex.map(one,fs) if t is not None and t.num_rows]
    t=pa.concat_tables(ts,promote_options='default'); pq.write_table(t,f'{OUT}/{ty}.parquet'); print(ty,t.num_rows,flush=True)
