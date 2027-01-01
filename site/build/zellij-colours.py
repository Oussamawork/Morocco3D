# Makes the three zellij palettes from OKLCH, checks contrast and colour blindness, writes them into look.css and the tile patterns. Run inside site/web: python3 ../build/zellij-colours.py
import math,re,random,sys
def ok2rgb(L,C,H):
    a=C*math.cos(math.radians(H));b=C*math.sin(math.radians(H))
    l=(L+.3963377774*a+.2158037573*b)**3;m=(L-.1055613458*a-.0638541728*b)**3;s=(L-.0894841775*a-1.291485548*b)**3
    return [4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s]
def hexa(L,C,H):
    v=ok2rgb(L,C,H); assert all(-.004<x<1.004 for x in v),('outside sRGB',L,C,H,v)
    return '#'+''.join('%02x'%round(255*(12.92*x if x<=.0031308 else 1.055*x**(1/2.4)-.055)) for x in (min(1,max(0,x)) for x in v))
def lin(h): return [(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4) for c in (int(h[i:i+2],16)/255 for i in(1,3,5))]
def Y(h): r=lin(h); return .2126*r[0]+.7152*r[1]+.0722*r[2]
def con(a,b): a,b=sorted((Y(a),Y(b))); return (b+.05)/(a+.05)
def lab(r):
    l=(.4122214708*r[0]+.5363325363*r[1]+.0514459929*r[2])**(1/3);m=(.2119034982*r[0]+.6806995451*r[1]+.1073969566*r[2])**(1/3);s=(.0883024619*r[0]+.2817188376*r[1]+.6299787005*r[2])**(1/3)
    return (.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s)
CVD={'normal':[[1,0,0],[0,1,0],[0,0,1]],'protan':[[.152286,1.052583,-.204868],[.114503,.786281,.099216],[-.003882,-.048116,1.051998]],'deutan':[[.367322,.860646,-.227968],[.280085,.672501,.047413],[-.01182,.04294,.968881]],'tritan':[[1.255528,-.076749,-.178779],[-.078411,.930809,.147602],[.004733,.691367,.3039]]}
def dist(a,b,k):
    M=CVD[k]; f=lambda h:lab([max(0,sum(M[i][j]*lin(h)[j] for j in range(3))) for i in range(3)]); return math.dist(f(a),f(b))*100
white=hexa(.975,.004,95); black=hexa(.265,.028,345); green=hexa(.50,.082,168); honey=hexa(.76,.135,78)
greenN=hexa(.72,.095,168); whiteN=hexa(.955,.006,95); panelN=hexa(.222,.006,345); deepN=hexa(.31,.007,345)
deep=hexa(.925,.006,90); soft=hexa(.46,.018,345); softN=hexa(.76,.012,345); link=hexa(.42,.08,168)
day=dict(panel=white,deep=deep,ink=black,soft=soft,card=white,cardink=black,cardsoft=soft,cardhover=deep,link=link,ok=link,blue=white,halo=black,tag='#ffffff',page='#151315')
night=dict(panel=panelN,deep=deepN,ink=whiteN,soft=softN,card=panelN,cardink=whiteN,cardsoft=softN,cardhover=deepN,link=hexa(.82,.09,168),ok=hexa(.8,.11,160),blue=panelN)
T={
 'black':(dict(sel=black,selink=white,act=black,actink=white,base=white,baseink=black,basesoft=soft,clay=green,clayink='#ffffff',thumb=black),
          dict(sel=whiteN,selink=panelN,act=whiteN,actink=panelN,base=panelN,baseink=whiteN,basesoft=softN,clay=greenN,clayink=panelN,thumb='#ffffff')),
 'honey':(dict(sel=black,selink=white,act=black,actink=white,base=honey,baseink=black,basesoft=hexa(.34,.03,345),clay=black,clayink=white,thumb=black),
          dict(sel=whiteN,selink=panelN,act=whiteN,actink=panelN,base=panelN,baseink=whiteN,basesoft=softN,clay=honey,clayink=panelN,thumb='#ffffff')),
 'green':(dict(sel=black,selink=white,act=black,actink=white,base=hexa(.49,.082,180),baseink='#ffffff',basesoft=hexa(.95,.02,180),clay=white,clayink=black,thumb='#ffffff'),
          dict(sel=whiteN,selink=panelN,act=whiteN,actink=panelN,base=hexa(.33,.052,182),baseink=whiteN,basesoft=hexa(.85,.03,180),clay=whiteN,clayink=panelN,thumb='#ffffff'))}
css='';low=99
for n,(a,b) in T.items():
    d={**day,**a}; k={**d,**night,**b}
    for w,v in(('day',d),('night',k)):
        for x,y in(('ink','panel'),('soft','panel'),('soft','deep'),('ink','deep'),('baseink','base'),('basesoft','base'),('selink','sel'),('actink','act'),('clayink','clay'),('link','card'),('ok','card')):
            c=con(v[x],v[y]); low=min(low,c)
            if c<4.5: print('LOW',n,w,x,y,round(c,2),v[x],v[y])
    sel=f'[data-look=zellij][data-tone={n}]'
    css+=sel+'{--font:Fustat;color-scheme:light;--line:'+black+'24;--hover:'+black+'0d;'+';'.join(f'--{x}:{y}' for x,y in d.items())+'}\n'
    css+=sel+'[data-time=night]{color-scheme:dark;--line:#ffffff24;--hover:#ffffff10;'+';'.join(f'--{x}:{y}' for x,y in {**night,**b}.items())+'}\n'
print('lowest contrast',round(low,2)); print(dict(white=white,black=black,green=green,honey=honey))
for k in CVD: print(k,'tile difference',{f'{p}-{q}':round(dist(x,y,k)) for (p,x),(q,y) in ((('black',black),('green',green)),(('black',black),('honey',honey)),(('green',green),('honey',honey)),(('white',white),('honey',honey)),(('white',white),('green',green)))})
# pattern: lines leave every edge of the octagon and square tiling at 45 degrees; octagons give eight-pointed stars, squares give small squares, corners give the long hexagons between them
R=random.Random(7); S=100; h=S/2; t=S*(1-1/math.sqrt(2))   # octagon side half etc.
def jit(c,a=.03):
    l,A,B=lab(lin(c)); C=math.hypot(A,B);H=math.degrees(math.atan2(B,A)); return None if 0 else safe(l+R.uniform(-a,a),C*R.uniform(.9,1.05),H)
def safe(l,C,H):
    while True:
        try: return hexa(min(l,.985),C,H)
        except AssertionError: C*=.94
def star(cx,cy,r):  # two squares, one turned by 45 degrees; tips at r
    q=r*math.cos(math.radians(45))/math.cos(math.radians(22.5)); 
    return [(cx+(r if i%2==0 else q)*math.cos(math.pi/8*i),cy+(r if i%2==0 else q)*math.sin(math.pi/8*i)) for i in range(16)]
def path(p): return 'M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in p)+'z'
def shrink(p,g):
    cx=sum(x for x,_ in p)/len(p);cy=sum(y for _,y in p)/len(p); return [(cx+(x-cx)*(1-g/math.hypot(x-cx,y-cy)),cy+(y-cy)*(1-g/math.hypot(x-cx,y-cy))) for x,y in p]
def pattern(ground,cols,small,N=4):
    o=[f"<svg xmlns='http://www.w3.org/2000/svg' width='{N*S}' height='{N*S}' viewBox='0 0 {N*S} {N*S}'><path fill='{ground}' d='M0 0h{N*S}v{N*S}H0z'/>"]
    s=S*(math.sqrt(2)-1) # octagon side
    for j in range(N):
        for i in range(N):
            cx,cy=i*S+h,j*S+h; c=cols[0] if (i+j)%2==0 else cols[1+((i-j+8)//2)%2]
            o.append(f"<path fill='{jit(c)}' d='{path(shrink(star(cx,cy,h),1.6))}'/>")
            o.append(f"<path fill='{jit(ground,.012)}' d='{path(star(cx,cy,h*.56))}'/><path fill='{jit(small)}' d='{path(star(cx,cy,h*.40))}'/>")
    for j in range(N+1):
        for i in range(N+1):
            q=s/2-1.6; f=jit(small) if 0<i<N and 0<j<N else small
            o.append(f"<path fill='{f}' d='M{i*S-q:.1f} {j*S}L{i*S} {j*S-q:.1f}L{i*S+q:.1f} {j*S}L{i*S} {j*S+q:.1f}z'/>")
    return ''.join(o)+'</svg>'
for n,a in {'black':(white,[black,green,honey],black),'honey':(white,[honey,black,black],black),'green':(white,[hexa(.49,.082,180),black,black],black)}.items():
    open(f'look/zellij-{n}.svg','w').write(pattern(*a))
p='look.css'; s=open(p).read(); m='/* zellij palettes, made by build step tones */\n'
s=re.sub(re.escape(m)+r'(\[data-look=zellij\]\[data-tone.*\n)+','',s); s=s.replace('/* shared: surfaces join',m+css+'/* shared: surfaces join',1); open(p,'w').write(s)
