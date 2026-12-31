# Overture buildings + transportation + water for the Rabat box -> parquet
import re,subprocess,duckdb,sys
rel='2026-12-16.0'; H='https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/'
def files(theme,typ):
    out=[];tok=''
    while True:
        u=H+f'?list-type=2&prefix=release/{rel}/theme={theme}/type={typ}/'+tok
        t=subprocess.run(['curl','-sS','-m','30',u],capture_output=True,text=True).stdout
        out+=[H+k for k in re.findall(r'<Key>([^<]+\.parquet)</Key>',t)]
        m=re.search(r'<NextContinuationToken>([^<]+)<',t)
        if not m: return out
        from urllib.parse import quote; tok='&continuation-token='+quote(m[1],safe='')
theme,typ=sys.argv[1:3]
d=duckdb.connect(); d.execute("install httpfs;load httpfs;install spatial;load spatial;set threads=16")
# wider box so the horizon is not empty
q=f"copy (select * from read_parquet(?,union_by_name=true) where bbox.xmin between -7.02 and -6.66 and bbox.ymin between 33.88 and 34.13) to 'data/{typ}.parquet' (format parquet)"
f=files(theme,typ); print(typ,len(f)); d.execute(q,[f]); print(typ,d.execute(f"select count(*) from 'data/{typ}.parquet'").fetchone())
