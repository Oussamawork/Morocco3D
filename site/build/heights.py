import re,json,math,pickle,numpy as np,time
from concurrent.futures import ProcessPoolExecutor
R=20037508.342789244
def mx(lo): return lo/180*R
def my(la): return math.log(math.tan(math.pi/4+math.radians(la)/2))/math.pi*R
B=(mx(-7.02),my(33.88),mx(-6.66),my(34.13))
HD=re.compile(rb'"source": "([^"]+)", "id": "([^"]+)", "region": "([^"]+)".*?\[ \[ \[ ([-\d.]+), ([-\d.]+)')
def part(a):
    f,s,e=a; out=[]
    with open(f,'rb') as h:
        h.seek(s)
        if s: h.readline()
        while h.tell()<e:
            l=h.readline()
            if not l: break
            m=HD.search(l[:400])
            if m and B[0]<float(m[4])<B[2] and B[1]<float(m[5])<B[3]: out.append(l.rstrip(b',\r\n').decode())
    return out
if __name__=='__main__':
    import os; J=[]
    for f in('data/gba_poly.geojson','data/gba_odbl.geojson'):
        n=os.path.getsize(f); k=8; J+=[(f,n*i//k,n*(i+1)//k) for i in range(k)]
    with ProcessPoolExecutor(4) as ex: L=[l for r in ex.map(part,J) for l in r]
    H=json.load(open('data/gba_lod1.json')); print('polys in box',len(L),'heights',len(H))
    from shapely.geometry import shape; from shapely import transform
    G=[];V=[]
    for l in L:
        d=json.loads(l); p=d['properties']; h=H.get(p['source']+p['id']+p['region'])
        if h and h['height']: G.append(shape(d['geometry'])); V.append(h['height'])
    print('with height',len(G)); pickle.dump((G,V),open('data/gba.pkl','wb'))
