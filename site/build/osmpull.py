"""Streets, pavements, crossings and car parks from OpenStreetMap (ODbL), in a few small boxes with pauses in between. Only for a small area, once in a while.
  python3 build/osmpull.py OUTDIR        then: python3 build/streets.py OUTDIR"""
import os, subprocess, sys, time
grid = lambda X, Y: [(X[i], Y[j], X[i + 1], Y[j + 1]) for i in range(len(X) - 1) for j in range(len(Y) - 1)]
# the centre (medina, Avenue Mohammed V, Hassan), the way to the stadium, Agdal, the riverside, the old town of Salé and Hay Riad round the Maroc Telecom tower
AREAS = grid([-6.850, -6.838, -6.826, -6.814], [34.004, 34.014, 34.024, 34.036]) + grid([-6.900, -6.888, -6.876], [33.950, 33.960, 33.970]) \
    + grid([-6.862, -6.850, -6.838], [33.988, 33.996, 34.004]) + grid([-6.814, -6.802], [34.014, 34.024, 34.036]) + grid([-6.834, -6.822, -6.810], [34.036, 34.047]) \
    + grid([-6.876, -6.868, -6.860], [33.950, 33.957, 33.964])
if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for b in AREAS:
        f = '%s/c_%.3f_%.3f.json' % (sys.argv[1], b[0], b[1])
        if os.path.exists(f): continue
        r = subprocess.run(['curl', '-sSf', '-m', '90', '-A', 'map-build', 'https://api.openstreetmap.org/api/0.6/map.json?bbox=%s,%s,%s,%s' % b, '-o', f]); print(b, 'ok' if not r.returncode else 'failed', flush=True); time.sleep(3)
