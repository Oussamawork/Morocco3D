import json,os,urllib.request,concurrent.futures as cf,time
B='https://satellogic-earthview.s3.us-west-2.amazonaws.com/'; L=json.load(open('data/satl_list.json')); J=[k for v in L.values() for k,s in v if k.endswith('VISUAL.tif') and 3750500<int(k.split('region=')[1][7:14])<3778000]
def g(k):
    p='sat1/'+k.split('/')[-1]
    if os.path.exists(p) and os.path.getsize(p)>1000: return 0
    for i in range(3):
        try: b=urllib.request.urlopen(B+k,timeout=30).read(); open(p,'wb').write(b); return len(b)
        except Exception as e: time.sleep(1)
    return -1
t=time.time()
with cf.ThreadPoolExecutor(32) as e: r=list(e.map(g,J))
print(len(J),'files',sum(x for x in r if x>0)/1e6,'MB',round(time.time()-t),'s failed',r.count(-1))
