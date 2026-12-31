import duckdb,json,re
d=duckdb.connect(); d.execute('load spatial')
r=d.execute("""select names.primary,categories.primary,round(st_x(geometry),5),round(st_y(geometry),5),confidence from 'data/place.parquet' where confidence>.55 and names.primary is not null and bbox.xmin between -6.96 and -6.68 order by confidence desc""").fetchall()
seen=set();o=[]
for n,c,x,y,q in r:
    k=(n.lower(),round(x,3),round(y,3))
    if k in seen or len(n)>70: continue
    seen.add(k); o.append([n,c or '',x,y])
json.dump(o,open('web/data/places.json','w'),ensure_ascii=False,separators=(',',':')); import os; print('places',len(o),os.path.getsize('web/data/places.json')/1e3)
