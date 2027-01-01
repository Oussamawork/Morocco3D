# Trees of the stadium model (GROVES in web/js/stadium-site.js) that stand on a drawn road: prints ASIDE for that file. Run from build/trees.
import json,os,subprocess,numpy as np,drawn
H=os.path.dirname(os.path.abspath(__file__)); W=os.environ.get('SITE',H+'/../..')+'/web'; a=np.array(json.loads(subprocess.check_output(['node',H+'/groves.mjs',W+'/js/stadium-site.js']))); G,x0,y0=drawn.load(W+'/streets'); ox,oy=(-6.88907+6.83)*92330,(33.95979-34.022)*110940
X,Y,m=drawn.off(G,x0,y0,a[:,0]+ox,a[:,1]+oy); print({f'{int(g)}:{int(k)}':([round(float(u-ox),1),round(float(v-oy),1)] if r<=4 else 0) for (_,_,g,k),u,v,r in zip(a,X,Y,m) if r>0})
