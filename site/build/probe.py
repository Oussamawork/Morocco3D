import json,re,sys,urllib.request,urllib.parse,concurrent.futures as cf
UA={'User-Agent':'rabat-live-research/0.1'}
def get(u,t=25,n=None):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=t); return r.status,r.read(n) if n else r.read()
    except Exception as e: return str(e)[:120],b''
bb='-6.95,33.92,-6.74,34.09'
def oam():
    s,b=get(f'https://api.openaerialmap.org/meta?bbox={bb}&limit=50'); 
    try: return [(r['title'][:40],r['gsd'],r['acquisition_end'][:10],r.get('properties',{}).get('license'),r['bbox']) for r in json.loads(b)['results']]
    except Exception as e: return s,str(b[:200])
def satl():
    out=[]
    for u in('https://satellogic-earthview.s3.us-west-2.amazonaws.com/?list-type=2&delimiter=/&max-keys=50','https://satellogic-earthview.s3.us-west-2.amazonaws.com/stac/catalog.json'):
        s,b=get(u); out.append((s,b[:900].decode('utf8','replace')))
    return out
def maxar():
    s,b=get('https://maxar-opendata.s3.amazonaws.com/events/catalog.json')
    try: return [l['href'] for l in json.loads(b)['links'] if 'oroc' in l['href'].lower() or 'arra' in l['href'].lower()]
    except Exception: return s
def reach():
    out={}
    for n,u in dict(esri='https://services.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer?f=json',eox='https://tiles.maps.eox.at/wmts/1.0.0/WMTSCapabilities.xml',planetary='https://planetarycomputer.microsoft.com/api/stac/v1/',mapbox='https://api.mapbox.com/',maptiler='https://api.maptiler.com/',google='https://tile.googleapis.com/',hf='https://huggingface.co/tacofoundation').items():
        s,b=get(u,15,4000); out[n]=(s,len(b))
        if n=='esri': out['esri_text']=re.sub(r'\s+',' ',b.decode('utf8','replace'))[:1800]
    return out
with cf.ThreadPoolExecutor() as e:
    for n,f in {k:e.submit(v) for k,v in dict(oam=oam,satl=satl,maxar=maxar,reach=reach).items()}.items(): print('##',n,json.dumps(f.result(),ensure_ascii=False)[:3800])
