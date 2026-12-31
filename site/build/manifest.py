import os,hashlib,json,secrets
m={};loc={}
for r,d,f in os.walk('web'):
    if r.startswith('web/tiles'): continue
    for n in f:
        if n.startswith('.'): continue
        p=os.path.join(r,n); b=open(p,'rb').read(); h=hashlib.sha256(b+n.encode()).hexdigest()[:32]; k='/'+os.path.relpath(p,'web'); m[k]={'hash':h,'size':len(b)}; loc[h]=p
json.dump(m,open('data/manifest.json','w'),separators=(',',':')); json.dump(loc,open('data/loc.json','w'))
if not os.path.exists('data/key.txt'): open('data/key.txt','w').write(secrets.token_urlsafe(15).replace('_','x').replace('-','y'))
print(len(m),'files',round(sum(x['size'] for x in m.values())/1e6,1),'MB max',max(x['size'] for x in m.values())/1e6,'manifest chars',os.path.getsize('data/manifest.json'))
