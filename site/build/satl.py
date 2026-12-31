import re,json,urllib.request,concurrent.futures as cf,collections
B='https://satellogic-earthview.s3.us-west-2.amazonaws.com/'; g=lambda u:urllib.request.urlopen(u,timeout=30).read()
R=[l.strip() for l in open('data/satl_regions.txt')]
def ls(r):
    t=g(B+f'?list-type=2&prefix=data/tif/zone=29N/region={r}/').decode(); return r,re.findall(r'<Key>([^<]+)</Key>.*?<Size>(\d+)',t)
with cf.ThreadPoolExecutor(24) as e: L=dict(e.map(ls,R))
json.dump(L,open('data/satl_list.json','w')); r=R[0]; print(L[r]); d=collections.Counter()
for v in L.values():
    for k,s in v:
        m=re.search(r'date=([\d-]+)',k); d[m[1] if m else k]+=1
print(d.most_common(12)); E=sorted({int(x.split('_')[0]) for x in R});N=sorted({int(x.split('_')[1]) for x in R}); print(len(E),E[0],E[-1],len(N),N[0],N[-1])
S=set(R); lo=[]
for n in range(N[-1],N[0]-1,-384*2): print(n,''.join('#' if any(f'{x}_{y}' in S for y in(n,n-384)) else '.' for x in range(E[0],E[-1]+1,384)))
