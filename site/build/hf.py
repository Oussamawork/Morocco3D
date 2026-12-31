import json,urllib.request,re
for r in ('zhu-xlab/GBA.LoD1','zhu-xlab/GBA.ODbLPolygon','vitrobot/GBA.LoD1'):
    u=f'https://huggingface.co/api/datasets/{r}/tree/main?recursive=true&limit=1000'; n=0; dirs=set()
    try:
        while u and n<12:
            q=urllib.request.urlopen(u,timeout=20); d=json.load(q); n+=1
            for x in d:
                dirs.add(x['path'].split('/')[0])
                if re.search(r'w0?10_n35',x['path'],re.I): print(r,x['path'],round(x.get('size',0)/1e6,1),'MB',flush=True)
            m=re.search(r'<([^>]+)>; rel="next"',q.headers.get('link','')); u=m and m[1]
        print(r,'pages',n,sorted(dirs)[:12])
    except Exception as e: print(r,e)
