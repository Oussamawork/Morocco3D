import duckdb; d=duckdb.connect(); d.execute('load spatial')
Q=[('building',"names.primary"),('land_use',"names.primary"),('infrastructure',"names.primary"),('place',"names.primary")]
for t,n in Q:
    for k in('théâtre','theatre','stade%prince','complexe%moulay','stadium','chellah','kasbah%ud','kasba%oud','oudaïa','phare','lighthouse','marina','moulay hassan','bab el had','bibliothèque nationale','parlement','zoo','cathédrale','musée mohammed','aéroport','plage','aeria%'):
        r=d.execute(f"select {n},round(st_x(st_centroid(geometry)),5),round(st_y(st_centroid(geometry)),5),round((bbox.xmax-bbox.xmin)*92200),round((bbox.ymax-bbox.ymin)*111000) from 'data/{t}.parquet' where lower({n}) like ? limit 4",['%'+k+'%']).fetchall()
        if r and (t!='place' or k in('théâtre','stadium','phare','oudaïa','chellah','kasbah%ud','stade%prince','moulay hassan')): print(t,k,r)
