U=https://morocco3d.pages.dev; K=$(cat data/key.txt)
n=0; for i in $(seq 1 30); do c=$(curl -sS -m 10 -o /dev/null -w '%{http_code}' $U/); [ "$c" = 403 ] && n=$((n+1)) || n=0; [ $n -ge 6 ] && break; sleep 1; done
echo "steady after $i tries | wrong key $(curl -sS -o /dev/null -w '%{http_code}' "$U/?k=wrong") | data without key $(curl -sS -o /dev/null -w '%{http_code}' $U/data/rail.json)"
rm -f data/jar; echo "with key: $(curl -sS -L -c data/jar -b data/jar -o /dev/null -w '%{http_code} %{url_effective}' "$U/?k=$K")"
python3 - <<'P'
import json,subprocess,urllib.parse,concurrent.futures as c
U='https://morocco3d.pages.dev'; m=json.load(open('data/manifest.json')); m={('/' if k=='/index.html' else k):v for k,v in m.items()}
def g(k):
    r=subprocess.run(['curl','-sS','--compressed','-m','60','-b','data/jar','-o','/dev/null','-w','%{http_code} %{size_download}',U+urllib.parse.quote(k)],capture_output=True,text=True).stdout.split(); return k,r
bad=[x for x in c.ThreadPoolExecutor(8).map(g,m) if x[1][0]!='200']; print('files checked',len(m),'bad',len(bad),bad[:4])
P
for p in flights weather; do curl -sS -m 25 -b data/jar -w ' [%{http_code} %{time_total}s]\n' $U/api/$p | cut -c1-260; curl -sS -m 25 -b data/jar -o /dev/null -w "$p again %{http_code} %{time_total}s %{size_download}B\n" $U/api/$p; done
