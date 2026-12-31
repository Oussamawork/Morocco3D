import json,base64,subprocess,os,sys,mimetypes
acc=os.environ['CF_ACCOUNT']; jwt=open('data/jwt.txt').read().strip(); loc=json.load(open('data/loc.json')); T={'js':'text/javascript','css':'text/css','html':'text/html','svg':'image/svg+xml','json':'application/json','txt':'text/plain','woff2':'font/woff2'}
os.makedirs('data/up',exist_ok=True); groups=[[]]; s=0; only=set(sys.argv[1:])
for h,p in sorted(loc.items(),key=lambda x:os.path.getsize(x[1])):
    if only and h[:8] not in only: continue
    n=os.path.getsize(p)
    if s+n>9e6 or len(groups[-1])>=60: groups.append([]); s=0
    groups[-1].append((h[:8]*4,p)); s+=n
done=0
for g in groups:
    cfg=[]
    for h,p in g:
        f='data/up/'+h; open(f,'wb').write(base64.b64encode(open(p,'rb').read())); cfg.append(f'form = "{h}=@{f};filename={h};type={T.get(p.split(".")[-1],"application/octet-stream")}"')
    open('data/up/cfg','w').write('\n'.join(cfg)+f'\nheader = "Authorization: Bearer {jwt}"\n')
    r=subprocess.run(['curl','-sS','-m','90','-K','data/up/cfg','-w','\n%{http_code}',f'https://api.cloudflare.com/client/v4/accounts/{acc}/workers/assets/upload?base64=true'],capture_output=True,text=True)
    out,code=r.stdout.rsplit('\n',1) if '\n' in r.stdout else (r.stdout,'?'); done+=len(g); d=json.loads(out) if out.startswith('{') else {}
    print(code,len(g),done,r.stderr[:200],(d.get('errors') or '')); j=(d.get('result') or {}).get('jwt')
    if j: open('data/done.txt','w').write(j); print('COMPLETE',j)
