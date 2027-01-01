# Run in the folder site after two branches changed the streets: rewrites web/streets/index.json from the files that are there.
import glob,json,os,zlib
O='web/streets'; i=json.load(open(O+'/index.json')); f=sorted(glob.glob(O+'/*_*.json')); i['has']=sorted([int(v) for v in os.path.basename(x)[:-5].split('_')] for x in f); i['v']='%08x'%zlib.crc32(b''.join(open(x,'rb').read() for x in f)); json.dump(i,open(O+'/index.json','w'),separators=(',',':')); print(i['v'],len(f))
