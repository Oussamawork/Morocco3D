# Nouzhat Hassan garden: outlines for web/js/nouzhat-data.js from an OpenStreetMap extract (api/0.6/map.json of -6.8390,34.0195,-6.8305,34.0255).
# python3 nouzhat.py nh.json > ../web/js/nouzhat-data.js     Decimetres east and north of the landmark's point, each after the first pair a step from the one before.
import json,math,sys
E=json.load(open(sys.argv[1]))['elements'];LA,LO=34.02236,-6.83535;K=math.cos(math.radians(LA))*111320
N={e['id']:((e['lon']-LO)*K,(e['lat']-LA)*110940) for e in E if e['type']=='node'};W={e['id']:e for e in E if e['type']=='way' and all(n in N for n in e['nodes'])};T=lambda w:w.get('tags') or {}
P=lambda w:[N[n] for n in (w['nodes'][:-1] if w['nodes'][0]==w['nodes'][-1] else w['nodes'])]
def inside(p,q):
    r=False
    for i in range(len(p)):
        (a,b),(c,d)=p[i],p[i-1]
        if (b>q[1])!=(d>q[1]) and q[0]<(c-a)*(q[1]-b)/(d-b)+a:r=not r
    return r
mid=lambda p:(sum(q[0] for q in p)/len(p),sum(q[1] for q in p)/len(p));area=lambda p:abs(sum(p[i-1][0]*p[i][1]-p[i][0]*p[i-1][1] for i in range(len(p))))/2
def thin(p,e=.3):
    p=list(p);i=1
    while i<len(p)-1 and len(p)>4:
        a,b,c=p[i-1],p[i],p[i+1];L=math.hypot(c[0]-a[0],c[1]-a[1]) or 1
        if abs((c[0]-a[0])*(a[1]-b[1])-(a[0]-b[0])*(c[1]-a[1]))/L<e:p.pop(i)
        else:i+=1
    return p
def js(p):
    o=[];a=(0,0)
    for q in thin(p):q=(round(q[0]*10),round(q[1]*10));o+=[q[0]-a[0],q[1]-a[1]];a=q
    return o
big=[w for w in W.values() if T(w).get('leisure') in('park','garden') and inside(P(w),(100,40)) or T(w).get('barrier')=='fence' and w['nodes'][0]==w['nodes'][-1] and inside(P(w),(100,40))]
for w in big:print('park',w['id'],T(w),round(area(P(w))),file=sys.stderr)
park=P(max(big,key=lambda w:area(P(w))));D={'PARK':js(park),'POND':[],'BEDS':[],'WALKS':[],'HOUSES':[],'FENCE':[]}
for i,w in W.items():
    t=T(w);p=P(w);m=mid(p)
    if t.get('barrier') in('fence','wall') and sum(inside(park,(q[0]+(100-q[0])*.03,q[1]+(20-q[1])*.03)) for q in p)>len(p)*.7:D['FENCE'].append(js(P(w)+([P(w)[0]] if w['nodes'][0]==w['nodes'][-1] else [])));print('fence',i,t,len(p),file=sys.stderr)
    if not inside(park,m) and not (t.get('highway') and any(inside(park,q) for q in p)):continue
    if t.get('natural')=='water':D['POND'].append(js(p))
    elif 'building' in t:D['HOUSES'].append(js(p));print('house',t,[round(v) for v in m],round(area(p)),file=sys.stderr)
    elif t.get('highway') in('footway','path','pedestrian','steps'):D['WALKS'].append(js(P(w)));
    elif (t.get('leisure')=='garden' or t.get('landuse') in('grass','flowerbed')) and w not in big:D['BEDS'].append(js(p));print('bed',i,t,[round(v) for v in m],round(area(p)),file=sys.stderr)
for e in E:
    if e['type']=='relation' and T(e).get('leisure'):print('rel',e['id'],T(e),len(e['members']),file=sys.stderr)
print('// Made by build/nouzhat.py from OpenStreetMap (ODbL). Outlines in decimetres east and north of the garden\'s point: x, y, then the step to each next point.')
for k,v in D.items():print(f'export const {k} = {json.dumps(v,separators=(",",":"))};')
