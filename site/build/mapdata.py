"""The prepared map data (web/data, web/packs, web/fonts, web/vendor) is too big for the repo. This keeps a checked copy of it.
  python3 site/build/mapdata.py pull DIR           copy it out of the live site into DIR (needs RABAT_KEY, the site's access key)
  python3 site/build/mapdata.py pack DIR FILE.tar  bundle DIR into one backup file
  python3 site/build/mapdata.py restore FILE.tar   unpack a backup into site/web, ready to run
  python3 site/build/mapdata.py check [DIR]        compare DIR (default site/web) with the list in mapdata.txt
  python3 site/build/mapdata.py list DIR           rewrite mapdata.txt after the data itself was changed on purpose
mapdata.txt holds path|size|hash per file, with the same hash as the live Worker's manifest.txt."""
import concurrent.futures, hashlib, http.cookiejar, json, os, sys, tarfile, urllib.parse, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); WEB = os.path.join(HERE, '../web'); LIST = os.path.join(HERE, 'mapdata.txt'); DIRS = ('data', 'fonts', 'packs', 'vendor')
SITE = os.environ.get('RABAT_SITE', 'https://morocco3d.pages.dev')

def digest(b, name): return hashlib.sha256(b + name.encode()).hexdigest()[:8]
def listed(): return [(p, int(n), h) for p, n, h in (l.split('|') for l in open(LIST, encoding='utf-8').read().split('\n') if l)]
def scan(root):
    out = []
    for d in DIRS:
        for r, _, names in os.walk(os.path.join(root, d)):
            for n in names:
                p = os.path.join(r, n); b = open(p, 'rb').read(); out.append(('/' + os.path.relpath(p, root).replace(os.sep, '/'), len(b), digest(b, n)))
    return sorted(out)
def check(root):
    have = {p: (n, h) for p, n, h in scan(root)}; want = {p: (n, h) for p, n, h in listed()}
    missing = [p for p in want if p not in have]; wrong = [p for p in want if p in have and have[p] != want[p]]; extra = [p for p in have if p not in want]
    print(f'{len(want)} files expected, {sum(n for n, _ in want.values()) / 1e6:.1f} MB | missing {len(missing)}, different {len(wrong)}, not in the list {len(extra)}')
    for t, l in (('missing', missing), ('different', wrong), ('not in the list', extra)):
        for p in l[:10]: print(' ', t, p)
    return not (missing or wrong)
def pull(root):
    key = os.environ.get('RABAT_KEY') or sys.exit('set RABAT_KEY to the site\'s access key')
    o = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar())); o.addheaders = [('User-Agent', 'rabat-live-backup')]
    o.open(SITE + '/?k=' + urllib.parse.quote(key), timeout=30).read()
    def one(e):
        f = os.path.join(root, e[0][1:])
        if os.path.exists(f) and digest(open(f, 'rb').read(), os.path.basename(f)) == e[2]: return
        for i in range(4):
            try: b = o.open(SITE + urllib.parse.quote(e[0]), timeout=90).read(); break
            except OSError as x:
                if i == 3: print('failed', e[0], x); return
        os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'wb').write(b)
    with concurrent.futures.ThreadPoolExecutor(6) as ex: list(ex.map(one, listed()))

if __name__ == '__main__':
    a = sys.argv[1:]; cmd = a[0] if a else ''
    if cmd == 'pull': pull(a[1]); sys.exit(not check(a[1]))
    elif cmd == 'check': sys.exit(not check(a[1] if len(a) > 1 else WEB))
    elif cmd == 'list': open(LIST, 'w', encoding='utf-8').write('\n'.join('|'.join(map(str, e)) for e in scan(a[1])) + '\n')
    elif cmd == 'pack':
        if not check(a[1]): sys.exit(1)
        with tarfile.open(a[2], 'w') as t:
            for p, *_ in listed(): t.add(os.path.join(a[1], p[1:]), p[1:])
    elif cmd == 'restore':
        with tarfile.open(a[1]) as t: t.extractall(WEB, filter='data')
        sys.exit(not check(WEB))
    else: sys.exit(__doc__)
