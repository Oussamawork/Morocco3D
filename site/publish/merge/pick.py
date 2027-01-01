# After words.py: python3 publish/merge/pick.py FILE: replacement for each ⟦ours⟧⟨theirs⟩ from stdin, parts split by a line "%%"; o = ours, t = theirs, b = both
import re,sys
f=sys.argv[1]; R=[r.strip('\n') for r in sys.stdin.read().split('\n%%\n')]; it=iter(R); s=open(f).read()
n=len(re.findall(r'⟦.*?⟧⟨.*?⟩',s,re.S)); assert n==len(R),(n,len(R))
def g(m):
    r=next(it); return {'o':m[1],'t':m[2],'b':m[1]+m[2]}.get(r,r)
open(f,'w').write(re.sub(r'⟦(.*?)⟧⟨(.*?)⟩',g,s,flags=re.S))
