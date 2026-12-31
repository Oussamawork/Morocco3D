import duckdb; d=duckdb.connect(); d.execute('load spatial')
for n in ['hassan','mausol','mohammed vi tower','tour mohammed','oudaya','udaya','chellah','grand th','moulay abdellah','phare','bridge','pont','gare','lalla khadija','mohamed vi']:
    r=d.execute("select names.primary,round(height,1),num_floors,class,round((bbox.xmin+bbox.xmax)/2,5),round((bbox.ymin+bbox.ymax)/2,5),round((bbox.xmax-bbox.xmin)*92200),round((bbox.ymax-bbox.ymin)*111000) from 'data/building.parquet' where lower(names.primary) like ? limit 9",['%'+n+'%']).fetchall()
    if r: print(n,r)
print(d.execute("select names.primary,round(height,1),num_floors,round(bbox.xmin,5),round(bbox.ymin,5) from 'data/building.parquet' where height>45 or num_floors>14 order by height desc nulls last limit 25").fetchall())
print(d.execute("select subtype,class,count(*) from 'data/segment.parquet' group by all order by 3 desc limit 40").fetchall())
print(d.execute("select subtype,class,count(*) from 'data/water.parquet' group by all order by 3 desc limit 20").fetchall())
print(d.execute("select names.primary,subtype,class,round(bbox.xmin,4),round(bbox.ymin,4) from 'data/infrastructure.parquet' where class in('railway_station','subway_station','lighthouse','stadium') or lower(names.primary) like '%pont%' limit 60").fetchall())
