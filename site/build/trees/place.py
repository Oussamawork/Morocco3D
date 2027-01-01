import numpy as np,json,re,math,struct,gzip,os,sys,shapely,pyarrow.parquet as pq,time,glob,io
from shapely import STRtree,points; from scipy import ndimage as nd; from scipy.spatial import cKDTree; from PIL import Image; from pyproj import Transformer
from rasterio.features import rasterize; from rasterio.transform import from_origin; from align import geo,T,E0,N0,E1,N1; from det import fit; import drawn; rng=np.random.default_rng(3); t0=time.time(); H,W=N1-N0,E1-E0
def say(*a): print(round(time.time()-t0),*a,flush=True)
# 1. trees seen in the 1 m picture
R=np.load('raw.npy'); i,j,s,l,v,sd,red,c=R.T
pa,pc=geo('infrastructure',['class']); pc=pc['class'].to_pylist(); F0=fit(); q_=np.c_[np.ones(len(R)),j/1e4,i/1e4]; s_=(j>=14500).astype(int); ox,oy=[np.choose(s_,[q_@F0[0][k],q_@F0[1][k]]) for k in(0,1)]
park=np.zeros(len(R),bool); park[STRtree([x for x,y in zip(pa,pc) if y=='parking' and 'olygon' in x.geom_type]).query(points(E0+j+.5-ox,N1-i-.5+oy),predicate='intersects')[0]]=True      # young trees in car parks are faint, and nothing else there is green
R=R[(park&(c==0)&(s<2.5)&(l>.058)&(v>.13))|np.where(c==0,((s<2.5)&(l>.088)&(v>.2))|((s>=2.5)&(s<3.5)&(l>.095)&(v>.28)&(sd>.05))|((s>=3.5)&(l>.10)&(v>.32)&(sd>.085)),True)]
A=np.load('s2b.npy').reshape(4,5,2320,2176); g_,r_,n_,e_,w_=[A[:,k] for k in range(5)]; V=(n_-r_)/(n_+r_-2000+1); V=np.clip(V,-1,1); sv=nd.maximum_filter(V[1:3].mean(0),3); say('summer green',np.percentile(sv,[5,50,95]).round(2))
ci=np.clip((R[:,0]//10).astype(int),0,2319);cj=np.clip((R[:,1]//10).astype(int),0,2175); bu=np.load('bmask.npy',mmap_mode='r')[5::10,5::10]; town_=nd.uniform_filter(bu.astype('f4'),13)>.05; lot=rasterize([(x,1) for x,y in zip(pa,pc) if y=='parking' and 'olygon' in x.geom_type],(2320,2176),transform=from_origin(E0,N1,10,10),dtype='u1',all_touched=True)>0
R=R[sv[ci,cj]>np.where(lot[ci,cj],-1,np.where(town_[ci,cj],.11,.2))]      # green after rain but bare in summer: a field or weeds, no tree
d=np.clip(np.sqrt(np.maximum((R[:,2]*2.83)**2-1.4**2,1)),1.8,11); d=np.where(R[:,7]==1,5.5,d); pr=R[:,3]*np.where(R[:,7]==1,.8,1)*np.where(R[:,2]>4.5,.75,1)*np.where(d>3,1.15,1)
nb=cKDTree(R[:,:2]).query_ball_point(R[:,:2],d*.42+4.7); dead=np.zeros(len(R),bool);done=dead.copy()
for a in np.argsort(-pr):
    if dead[a]: continue
    done[a]=True; q=np.array([b for b in nb[a] if not done[b]],int)
    if len(q): dead[q[np.hypot(*(R[q,:2]-R[a,:2]).T)<np.maximum(2.4,.42*(d[q]+d[a]))]]=True
R=R[~dead];d=d[~dead]; say('seen',len(R)); F=fit(); X=np.c_[np.ones(len(R)),R[:,1]/1e4,R[:,0]/1e4]; st=(R[:,1]>=14500).astype(int); dx,dy=[np.choose(st,[X@F[0][k],X@F[1][k]]) for k in(0,1)]
P=np.c_[E0+R[:,1]+.5-dx,N1-R[:,0]-.5+dy]; src=np.zeros(len(P),int); den=np.zeros((2320,2176)); np.add.at(den,(np.clip(((N1-P[:,1])//10).astype(int),0,2319),np.clip(((P[:,0]-E0)//10).astype(int),0,2175)),np.clip(d/5.5,.4,1.6)**1.3)
# 2. elsewhere: how many trees a 10 m cell of Sentinel-2 holds, learnt where both pictures exist
M=np.load('mos.npy',mmap_mode='r'); cov=nd.binary_erosion(np.asarray(M[0,5::10,5::10])>0,iterations=2); f=[a for a in A.reshape(20,2320,2176)]+list(V)+[nd.uniform_filter(V[k],3) for k in(1,3)]+[nd.uniform_filter(V[1]**2,3)-nd.uniform_filter(V[1],3)**2]; f=np.stack(f,-1).astype('f4')
from sklearn.ensemble import HistGradientBoostingRegressor as G_; y=nd.gaussian_filter(den,.6); ok=np.argwhere(cov&(V[1]>-.05)); tr=ok[rng.choice(len(ok),260000,False)]; m=G_(max_iter=160,max_leaf_nodes=40).fit(f[tr[:200000,0],tr[:200000,1]],y[tr[:200000,0],tr[:200000,1]]); te=tr[200000:]; say('fit on unseen cells: correlation',np.corrcoef(m.predict(f[te[:,0],te[:,1]]),y[te[:,0],te[:,1]])[0,1].round(3))
un=~nd.binary_dilation(cov,iterations=1); q=np.argwhere(un&(V[1]>.0)); pd=np.zeros((2320,2176)); pd[q[:,0],q[:,1]]=np.maximum(m.predict(f[q[:,0],q[:,1]])-.10,0)*1.15; np.save('pd.npy',pd);np.save('den.npy',den);np.save('V.npy',V);say('estimated trees elsewhere',pd.sum(),'density there',pd[un].mean().round(3),'seen',den[cov].mean().round(3))
# 3. what must stay free
sg,sa=geo('segment',['class','subtype','road_flags','names']); cls=sa['class'].to_pylist(); sub=sa['subtype'].to_pylist(); nm=[(x or {}).get('primary') for x in sa['names'].to_pylist()]
HW={'motorway':6,'trunk':5.2,'primary':5,'secondary':4.6,'tertiary':4,'unclassified':3.2,'residential':3,'living_street':2.2,'service':2.4,'busway':3.5,'pedestrian':.6,'footway':.6,'path':.5,'steps':1,'track':1.2,'cycleway':1}
hw=np.array([3.2 if a=='rail' else HW.get(b,2.4) for a,b in zip(sub,cls)]); rt=STRtree(sg)
bg,_=geo('building'); bt=STRtree(bg); wg,wa=geo('water',['subtype','class']); wt=STRtree([a for a in wg if 'olygon' in a.geom_type]); 
lg,la=geo('land_use',['class']); lc=la['class'].to_pylist(); ig,ia=geo('infrastructure',['class']); ic=ia['class'].to_pylist(); BAD={'pitch','track','quarry','runway','taxiway','apron','pier','bridge'}
bad=STRtree([a for a,b in list(zip(lg,lc))+list(zip(ig,ic)) if b in BAD and 'olygon' in a.geom_type]); walls=STRtree([a for a,b in zip(ig,ic) if b in('city_wall','defensive')])
SITE=os.environ.get('SITE','../site'); R0=20037508.342789244; OX=-6.83/180*R0; OY=math.log(math.tan(math.pi/4+math.radians(34.022)/2))/math.pi*R0; K=math.cos(math.radians(34.022)); TM=Transformer.from_crs(32629,3857,always_xy=True); TI=Transformer.from_crs(3857,32629,always_xy=True)
Z=json.load(open('zones.json')); own=[]; hull=[]
for k,q in Z.items():
    a=np.array([p[:2] for l in q.values() for p in l]); 
    if not len(a): continue
    a=np.c_[TI.transform(a[:,0]/K+OX,a[:,1]/K+OY)]; own.append(a)
    if k=='stadium': arena=shapely.MultiPoint(a).convex_hull.buffer(6)
    if k=='oudayas': hull.append(shapely.MultiPoint(a).convex_hull.buffer(6))
own=cKDTree(np.concatenate(own)); hull=STRtree(hull)
# rows along streets where the 10 m picture is green beside the street
Q=[]; left=pd.copy(); side=0
for k in np.where(np.isin(cls,['trunk','primary','secondary','tertiary','residential','unclassified','living_street']))[0]:
    g=sg[k]; n=int(g.length//8.5)
    if n<1 or not (0<g.centroid.x-E0<W and 0<N1-g.centroid.y<H): continue
    for sgn in(-1,1):
        o=g.offset_curve(sgn*(hw[k]+1.5)); 
        if o.is_empty: continue
        pt=shapely.get_coordinates(shapely.line_interpolate_point(o,np.arange(4,max(o.length,5),8.5))) if o.geom_type=='LineString' else np.zeros((0,2))
        for x,y_ in pt:
            a,b=int((N1-y_)//10),int((x-E0)//10)
            if 0<=a<2320 and 0<=b<2176 and left[a,b]>.33: Q.append((x,y_)); left[a,b]-=.9
Q=np.array(Q); say('street rows elsewhere',len(Q)); le=np.maximum(left,0); 
lg0=pq.read_table('ov/land.parquet',columns=['class'])['class'].to_pylist(); from rasterio.features import rasterize; from rasterio.transform import from_origin
fo=rasterize([(x,1) for x,c_ in zip(geo('land')[0],lg0) if c_ in('forest','wood') and 'olygon' in x.geom_type],(2320,2176),transform=from_origin(E0,N1,10,10),dtype='u1')>0; ar=rasterize([(arena,1)],(2320,2176),transform=from_origin(E0,N1,10,10),dtype='u1')>0; sm=V[1:3].mean(0)
le[ar&(sm<.33)]=0; fill=fo&(sm>.27); le=np.where(fill,np.maximum(1.0*np.clip((sm-.2)/.15,.4,1)-den,le),le); say('forest cells',fill.sum()); n=rng.poisson(le); a,b=np.where(n>0); rep=n[a,b]; a=np.repeat(a,rep);b=np.repeat(b,rep); U=np.c_[E0+(b+rng.random(len(b)))*10,N1-(a+rng.random(len(a)))*10]; say('groves elsewhere',len(U))
# 4. trees people mapped
g,a=geo('land',['subtype','class','source_tags']); O=[];Op=[]
for x,c_,tg in zip(g,a['class'].to_pylist(),a['source_tags'].to_pylist()):
    if c_ not in('tree','tree_row'): continue
    p='palm' in str(tg).lower() or 'Arecaceae' in str(tg) or 'Q1078850' in str(tg)
    if c_=='tree': c=[(x.centroid.x,x.centroid.y)]
    else:
        if x.length>2000 or x.geom_type!='LineString': continue
        c=shapely.get_coordinates(shapely.line_interpolate_point(x,np.arange(1,x.length,8)))
    for q in c: O.append(q);Op.append(p)
O=np.array(O);Op=np.array(Op)
allP=np.concatenate([P,Q,U,O]); alld=np.r_[d,rng.uniform(3.6,5.6,len(Q)),rng.gamma(9,.62,len(U)).clip(3,9),rng.uniform(4,6,len(O))]; src=np.r_[np.zeros(len(P)),np.ones(len(Q)),np.full(len(U),2),np.full(len(O),3)].astype(int); palm=np.r_[np.zeros(len(P)+len(Q)+len(U),bool),Op]
kt=cKDTree(P); near=kt.query(O)[0]; drop=np.zeros(len(allP),bool); drop[-len(O):]=near<3.6; pk=cKDTree(O[Op]); palm|=pk.query(allP)[0]<5
say('mapped',len(O),'new',(near>=3.6).sum())
inside=(allP[:,0]>E0+20)&(allP[:,0]<E1-20)&(allP[:,1]>N0+20)&(allP[:,1]<N1-20); lo,la_=T.transform(allP[:,0],allP[:,1],direction='INVERSE'); inside&=(lo>-6.985)&(lo<-6.705)&(la_>33.905)&(la_<34.075)
def cut(m,why):
    global allP,alld,src,palm; allP,alld,src,palm=allP[m],alld[m],src[m],palm[m]; say(why,len(allP))
cut(inside&~drop,'in the area')
# the stadium was rebuilt after the 1 m picture and after much of the mapping: its site keeps only the mapped wood that is green in the summer of 2026; the detailed model brings its own trees
sx,sy=T.transform(-6.88907,33.95979); u_,v_=allP[:,0]-sx,allP[:,1]-sy; a,b=np.clip(((N1-allP[:,1])//10).astype(int),0,2319),np.clip(((allP[:,0]-E0)//10).astype(int),0,2175); dry=~fo[a,b]|(np.minimum(sm,V[3])[a,b]<.27)
# the site ends at the avenue beside the railway: its rows, and everything beyond, stay
edge=np.array([[-82,-500],[-11,-402],[46,-316],[224,-30],[387,359],[387,500]]); west=u_<np.interp(v_,edge[:,1],edge[:,0])-9
cut(~((np.hypot(u_,v_)<215)|(west&(abs(u_)<400)&(abs(v_)<475)&dry)),'the new stadium site')
def clash(p):
    pt=points(p); b=np.zeros(len(p),bool); b[bt.query(pt,predicate='intersects')[0]]=True; b[wt.query(pt,predicate='intersects')[0]]=True; b[bad.query(pt,predicate='intersects')[0]]=True; b[hull.query(pt,predicate='intersects')[0]]=True; b[walls.query(pt,predicate='dwithin',distance=2.6)[0]]=True; return b|(own.query(p)[0]<5)
# off the carriageway: a tree up to a few metres onto a street moves to its edge
for turn in range(2):
    pt=points(allP); a,b=rt.query(pt,predicate='dwithin',distance=7.0); D=shapely.distance(pt[a],sg[b]); w=hw[b]+.7; h_=D<w; a,b,D,w=a[h_],b[h_],D[h_],w[h_]; o=np.argsort(D-w)[::-1]; mv={}
    for q in o: mv[a[q]]=q                    # the deepest one wins
    A_=np.array(list(mv.keys()),int);q=np.array(list(mv.values()),int); s_=shapely.line_locate_point(sg[b[q]],pt[A_]); c=shapely.get_coordinates(shapely.line_interpolate_point(sg[b[q]],s_)); u=allP[A_]-c; L=np.hypot(*u.T); u/=np.maximum(L,1e-3)[:,None]; mo=np.where(L>.6,1,0); allP[A_]=np.where(mo[:,None]>0,c+u*(w[q]+.15)[:,None],allP[A_]); say('moved to the edge',len(A_))
pt=points(allP); a,b=rt.query(pt,predicate='dwithin',distance=7.0); on=np.zeros(len(allP),bool); on[a[shapely.distance(pt[a],sg[b])<hw[b]+.3]]=True; cut(~on,'off the streets'); cut(~clash(allP),'off roofs, water, pitches, monuments')
o=np.argsort(np.array([1,2,3,0])[src],kind='stable'); allP,alld,src,palm=allP[o],alld[o],src[o],palm[o]; pr=cKDTree(allP).query_pairs(2.3,output_type='ndarray'); dd=np.ones(len(allP),bool); dd[pr.max(1)]=False; cut(dd,'no doubles')
# 5. kinds: 0 round, 1 palm, 2 tall eucalyptus, 3 slim cypress. Only mapped palms are certain
PALM=re.compile(r"^(avenue|boulevard|av\.?|bd\.?) (mohammed v|annakhil|an-?nakhil|ennakhil)$|corniche|شارع النخيل|شارع محمد الخامس$",re.I); pt=points(allP); a,b=rt.query(pt,predicate='dwithin',distance=16); ha=np.array([bool(PALM.search(x or '')) for x in nm]); print(sorted({x for x,h_ in zip(nm,ha) if h_}))
big=np.isin(cls,['trunk','primary','secondary']); st=np.array([sum(ord(z)*(k_+7) for k_,z in enumerate(x or 'x'))%100<14 for x in nm])&big&np.array([x is not None for x in nm])
z=np.zeros(len(allP),bool); z[a[ha[b]]]=True; z[a[st[b]]]=True; palm|=z&(alld<6.6); wood=np.zeros(len(allP),bool); fg=STRtree([x for x,c_ in zip(g,pq.read_table('ov/land.parquet',columns=['class'])['class'].to_pylist()) if c_ in('forest','wood') and 'olygon' in x.geom_type]); wood[fg.query(pt,predicate='intersects')[0]]=True
r1,r2=rng.random((2,len(allP))); alld=np.where(wood,np.maximum(alld,4.6+3.4*r1*r2+1.2*r2),alld); kind=np.where(palm,1,np.where(wood&(r1<.7),2,np.where(~wood&(r1<.07)&(alld>4),2,np.where((r1>.965)&(alld<5),3,0)))); alld=np.where(kind==1,4.4+r2*1.4,np.where(kind==3,1.6+r2*.9,alld)); h=np.select([kind==1,kind==2,kind==3],[6.5+6*r2,6+1.35*alld*(.8+.4*r2),7+5*r2],1.8+alld*(.78+.3*r2)); say('kinds',np.bincount(kind))
# off the road as the map draws it (web/streets, about 1 m clear): up to 4 m aside, or gone
G,x0,y0=drawn.load(SITE+'/web/streets'); xm,ym=TM.transform(allP[:,0],allP[:,1]); x=(np.array(xm)-OX)*K;y_=(np.array(ym)-OY)*K; x,y_,mo=drawn.off(G,x0,y0,x,y_); del G; u_=mo>0; say('on a drawn road: moved',(u_&(mo<=4)).sum(),'dropped',(mo>4).sum())
allP[u_]=np.c_[TI.transform(x[u_]/K+OX,y_[u_]/K+OY)]; ok=mo<=4; k=np.where(u_)[0]; ok[k[clash(allP[k])]]=False; pt=points(allP[k]); a,b=rt.query(pt,predicate='dwithin',distance=7.0); ok[k[a[shapely.distance(pt[a],sg[b])<hw[b]+.3]]]=False; pr=cKDTree(allP).query_pairs(2.3,output_type='ndarray'); pr=pr[u_[pr].any(1)]; ok[np.where(u_[pr[:,1]],pr[:,1],pr[:,0])]=False
allP,alld,src,palm,kind,h,wood=[q[ok] for q in(allP,alld,src,palm,kind,h,wood)]; say('off the drawn roads',len(allP))
# 6. the closest to the centre stay when there are too many; then files of 3 km with cells of 500 m
MX=300000; xm,ym=TM.transform(allP[:,0],allP[:,1]); x=(np.array(xm)-OX)*K;y_=(np.array(ym)-OY)*K
if len(x)>MX:
    w=np.where(src==0,1.4,1)*(np.exp(-np.minimum(np.hypot(x,y_)/4500,np.hypot(x+5450,y_+6922)/2200))+.02); town=np.zeros(len(x),bool); pt=points(allP); town[bt.query(pt,predicate='dwithin',distance=60)[0]]=True; town[STRtree([a for a,b in zip(ig,ic) if b=='parking']+[a for a,b in zip(lg,lc) if b in('park','garden','pedestrian','plaza')]).query(pt,predicate='intersects')[0]]=True; town&=~wood
    # single trees in town all stay, woods and open country are thinned
    o=np.argsort(-np.where(town&(src!=2),w*3,w*rng.random(len(x))**.35))[:MX]; say('in town',town.sum()); o.sort()
else: o=np.arange(len(x))
x,y_,h,alld,kind,src=[q[o] for q in(x,y_,h,alld,kind,src)]
hd=json.load(open(SITE+'/web/packs/heads.json')); S_=2*R0/2**12; TL={}
for f_ in glob.glob(SITE+'/web/packs/dem-*.bin'):
    base,ix=hd[os.path.basename(f_)]; by=open(f_,'rb').read()
    for k,(o_,n) in ix.items():
        z_,a,b=map(int,k.split('/'))
        if z_==12: q=np.asarray(Image.open(io.BytesIO(by[base+o_:base+o_+n])).convert('RGB')).astype('f4'); TL[a,b]=q[...,0]*256+q[...,1]+q[...,2]/256-32768
X0=min(k[0] for k in TL);Y0=min(k[1] for k in TL); D_=np.zeros(((max(k[1] for k in TL)-Y0+1)*256,(max(k[0] for k in TL)-X0+1)*256),'f4')
for (a,b),q in TL.items(): D_[(b-Y0)*256:(b-Y0+1)*256,(a-X0)*256:(a-X0+1)*256]=q
u=((x/K+OX+R0)/S_-X0)*256; v=((R0-(y_/K+OY))/S_-Y0)*256; z_=nd.map_coordinates(D_,[v,u],order=1,mode='nearest'); say('ground',np.percentile(z_,[1,50,99])); ok=z_>.3; x,y_,h,alld,kind,src,z_=[q[ok] for q in(x,y_,h,alld,kind,src,z_)]
np.savez('final.npz',x=x,y=y_,h=h,d=alld,kind=kind,src=src,z=z_)
out='trees'; os.makedirs(out,exist_ok=True); [os.remove(q) for q in glob.glob(out+'/*')]; C=500; cx=np.floor(x/C).astype(int);cy=np.floor(y_/C).astype(int); fx=np.floor(cx/6).astype(int);fy=np.floor(cy/6).astype(int); idx=[]
for a,b in sorted(set(zip(fx,fy))):
    m=(fx==a)&(fy==b); cells=[];body=b''
    for p,q in sorted(set(zip(cx[m],cy[m]))):
        k=np.where((cx==p)&(cy==q))[0]; k=k[rng.permutation(len(k))]; k=np.r_[k[kind[k]!=1],k[kind[k]==1]]; r=np.zeros(len(k),[('x','<u2'),('y','<u2'),('z','<u2'),('h','u1'),('k','u1')]); r['x']=(x[k]-p*C)*128;r['y']=(y_[k]-q*C)*128;r['z']=np.clip(z_[k]*64,0,65535);r['h']=np.clip(h[k]*10,0,255);r['k']=kind[k]+4*np.clip(np.round(alld[k]*5),0,63)
        cells.append((p,q,int((kind[k]!=1).sum()),int((kind[k]==1).sum()))); body+=b''.join(r[c_].tobytes() for c_ in('x','y','z','h','k'))
    hdr=struct.pack('<I',len(cells))+np.array(cells,'<i4').tobytes(); by=gzip.compress(hdr+body,9,mtime=0); open(f'{out}/{a}_{b}.bin','wb').write(by); idx.append([int(a),int(b),int(m.sum()),len(by)])
json.dump([q[:2] for q in idx],open('index.json','w')); say('files',len(idx),'trees',len(x),'kB',sum(q[3] for q in idx)//1000,'largest',max(q[3] for q in idx)//1000,'by source',np.bincount(src))
