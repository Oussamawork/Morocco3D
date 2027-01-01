# Lines in this repository are long, so Git calls far too much a conflict. During a merge with conflicts, in the folder site:  python3 publish/merge/words.py FILES
# writes the word-level merge to FILE; each leftover conflict becomes ⟦ours⟧⟨theirs⟩ and is printed
import subprocess,sys,re,tempfile
for f in sys.argv[1:]:
    g=lambda n:subprocess.run(['git','show',f':{n}:./{f}'],capture_output=True,text=True,check=True).stdout
    tok=lambda s:'\n'.join(x.replace('\n','\x01') for x in re.findall(r"\n|[^\n .,;:<>]*[ .,;:<>]?",s) if x)+'\n'
    d=tempfile.mkdtemp();P=[]
    for n in (2,1,3):
        p=f'{d}/{n}';open(p,'w').write(tok(g(n)));P.append(p)
    r=subprocess.run(['git','merge-file','-p']+P,capture_output=True,text=True).stdout
    out=re.sub(r'<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n',lambda m:'⟦'+m[1]+'⟧⟨'+m[2]+'⟩',r,flags=re.S).replace('\n','').replace('\x01','\n')
    open(f,'w').write(out); print('##',f)
    for m in re.finditer(r'⟦.*?⟩',out,re.S): print('...'+out[max(0,m.start()-90):m.start()].replace('\n','\\n')+m[0][:700]+'...'+out[m.end():m.end()+60].replace('\n','\\n')+'\n')
