# Rabat Zoo: outlines for web/js/zoo-data.js from an OpenStreetMap extract (api/0.6/map.json of -6.9005,33.9500,-6.8900,33.9570).
# python3 zoo.py zoo.json > ../web/js/zoo-data.js     Numbers are decimetres east and north of the landmark's point, each after the first pair a step from the one before.
import json,math,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from terrain import h as ground
E=json.load(open(sys.argv[1]))['elements'];LA,LO=33.9535,-6.8954;K=math.cos(math.radians(LA))*111320
N={e['id']:((e['lon']-LO)*K,(e['lat']-LA)*110940) for e in E if e['type']=='node'};W={e['id']:e for e in E if e['type']=='way' and all(n in N for n in e['nodes'])}
lev=lambda q:ground(LO+q[0]/K,LA+q[1]/110940)
P=lambda w:[N[n] for n in (w['nodes'][:-1] if w['nodes'][0]==w['nodes'][-1] else w['nodes'])]
def inside(p,q):
    r=False
    for i in range(len(p)):
        (a,b),(c,d)=p[i],p[i-1]
        if (b>q[1])!=(d>q[1]) and q[0]<(c-a)*(q[1]-b)/(d-b)+a:r=not r
    return r
mid=lambda p:(sum(q[0] for q in p)/len(p),sum(q[1] for q in p)/len(p));area=lambda p:abs(sum(p[i-1][0]*p[i][1]-p[i][0]*p[i-1][1] for i in range(len(p))))/2
def thin(p,e=.5):   # drop points that hardly bend the line
    p=list(p);i=1
    while i<len(p)-1 and len(p)>4:
        a,b,c=p[i-1],p[i],p[i+1];L=math.hypot(c[0]-a[0],c[1]-a[1]) or 1
        if abs((c[0]-a[0])*(a[1]-b[1])-(a[0]-b[0])*(c[1]-a[1]))/L<e:p.pop(i)
        else:i+=1
    return p
def js(p):   # decimetres: the first point, then the step to each next one
    o=[];a=(0,0)
    for q in thin(p):q=(round(q[0]*10),round(q[1]*10));o+=[q[0]-a[0],q[1]-a[1]];a=q
    return o
T=lambda w:w.get('tags') or {}
zoo=P(next(w for w in W.values() if T(w).get('tourism')=='zoo'));role={m['ref']:(e['id'],m['role']) for e in E if e['type']=='relation' and e['tags'].get('natural')=='water' for m in e['members']}
mine=lambda w:inside(zoo,mid(P(w)))
D={'OUTLINE':js(zoo),'WATER':[],'ROCK':[],'GREEN':[],'HOUSES':[],'WALKS':[],'ROADS':[],'PLAZA':[],'NETS':[]}
isle={};[isle.setdefault(r,[]).append(js(P(W[i]))) for i,(r,k) in role.items() if k=='inner' and i in W]
for i,w in W.items():
    t=T(w)
    if not mine(w):continue
    if i==508256893 or 'olière' in t.get('name',''):D['NETS'].append(js(P(w)))
    if t.get('natural')=='water' or role.get(i,(0,0))[1]=='outer':
        p=P(w);z=[lev(q) for q in p];print('pool',i,[round(v) for v in mid(p)],round(area(p)),round(min(z),1),round(max(z),1),file=sys.stderr);D['WATER'].append([js(p),isle.get(role.get(i,(0,))[0],[])])
    elif t.get('natural')=='bare_rock':D['ROCK'].append(js(P(w)))
    elif t.get('natural')=='scrub' or t.get('landuse')=='forest' and area(P(w))<40000:D['GREEN'].append([js(P(w)),int(t.get('natural')=='scrub')])
    elif 'building' in t and mid(P(w))[1]<300 and mid(P(w))[0]>-320:p=P(w);D['HOUSES'].append(js(p));print('house',i,[round(v) for v in mid(p)],round(area(p)),len(p),t,file=sys.stderr)
    elif t.get('highway')=='service' and min(mid(P(w)))>-400 and not(mid(P(w))[0]>120 and mid(P(w))[1]>60):D['ROADS'].append(js(P(w)))
    elif t.get('highway') in('footway','path','pedestrian','steps'):D['WALKS'].append(js(P(w)))
ped=next(e for e in E if e['type']=='relation' and e['id']==7401149);D['PLAZA']=[js(P(W[m['ref']])) for m in sorted(ped['members'],key=lambda m:m['role']!='outer')]
print('// Made by build/zoo.py from OpenStreetMap (ODbL). Outlines in decimetres east and north of the zoo\'s point: x, y, then the step to each next point.')
for k,v in D.items():print(f'export const {k} = {json.dumps(v,separators=(",",":"))};')
