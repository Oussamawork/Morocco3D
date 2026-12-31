import json,re,urllib.request,concurrent.futures as cf,sys
UA={'User-Agent':'rabat-live-research/0.1'}
def get(u,t=25): return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=t).read()
box=(-6.96,33.90,-6.72,34.10); hit=lambda b:b[0]<box[2] and b[2]>box[0] and b[1]<box[3] and b[3]>box[1]
from urllib.parse import urljoin
def maxar():
    for ev in('Morocco-Flooding-Dec-2025','Morocco-Earthquake-Sept-2023'):
        u=f'https://maxar-opendata.s3.amazonaws.com/events/{ev}/collection.json'; c=json.loads(get(u)); print(ev,c.get('license'),'extent',c['extent']['spatial']['bbox'][:2]); 
        kids=[urljoin(u,l['href']) for l in c['links'] if l['rel']=='child']; print(' acquisitions',len(kids)); n=0
        def k(x):
            try: d=json.loads(get(x)); return x,d['extent']['spatial']['bbox'][0],d['extent']['temporal']
            except Exception as e: return x,None,str(e)[:50]
        with cf.ThreadPoolExecutor(12) as ex:
            for x,b,t in ex.map(k,kids):
                if b and hit(b): n+=1; print('  HIT',x,b,t)
        print('  over Rabat:',n)
def satl():
    r=get('https://satellogic-earthview.s3.us-west-2.amazonaws.com/index.html').decode('utf8','replace'); print('sat links',re.findall(r'href="([^"]+)"',r)[:25])
    c=json.loads(get('https://satellogic-earthview.s3.us-west-2.amazonaws.com/stac/catalog.json')); print([l['href'] for l in c['links']][:8],len(c['links']))
    t=get('https://satellogic-earthview.s3.us-west-2.amazonaws.com/?list-type=2&prefix=data/&delimiter=/&max-keys=20').decode(); print(re.findall(r'<Prefix>([^<]+)|<Key>([^<]+)',t)[:12])
def sr():
    for r in('tacofoundation/sen2sr','tacofoundation/SEN2SR'):
        try:
            d=json.loads(get('https://huggingface.co/api/models/'+r+'?blobs=true')); print(r,[t for t in d['tags'] if 'licen' in t],[(s['rfilename'],round((s.get('size')or 0)/1e6,1)) for s in d['siblings']][:40]); break
        except Exception as e: print(r,e)
for f in(maxar,satl,sr):
    try: f()
    except Exception as e: print(f.__name__,'ERR',e)
