import re,urllib.request,json,concurrent.futures as cf
from urllib.parse import quote
B='https://satellogic-earthview.s3.us-west-2.amazonaws.com/'
g=lambda u:urllib.request.urlopen(u,timeout=60).read().decode()
R=[];tok=''
while 1:
    t=g(B+'?list-type=2&prefix=data/tif/zone=29N/&delimiter=/'+tok); R+=re.findall(r'region=(\d+)_(\d+)/</Prefix>',t); m=re.search(r'<NextContinuationToken>([^<]+)<',t)
    if not m: break
    tok='&continuation-token='+quote(m[1],safe='')
S=[(e,n) for e,n in R if 688000<int(e)<709760 and 3752000<int(n)<3777000]; print(len(R),len(S))
def l(a): return re.findall(r'<Key>([^<]+)</Key>.*?<Size>(\d+)',g(B+f'?list-type=2&prefix=data/tif/zone=29N/region={a[0]}_{a[1]}/'))
with cf.ThreadPoolExecutor(24) as ex: L=[k for v in ex.map(l,S) for k in v]
json.dump(L,open('list.json','w')); print(len(L)); [print(x) for x in L[:8]]
import collections; print(collections.Counter(re.search(r'date=([\d-]+)',k)[1]+' '+k.split('_')[-1] for k,_ in L), sum(int(s) for k,s in L)/1e6)
