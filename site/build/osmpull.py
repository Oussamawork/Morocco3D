"""Streets, pavements, crossings and car parks from OpenStreetMap (ODbL), in a few small boxes with pauses in between. Only for a small area, once in a while.
  python3 build/osmpull.py OUTDIR        then: python3 build/streets.py OUTDIR"""
import os, subprocess, sys, time
grid = lambda X, Y: [(X[i], Y[j], X[i + 1], Y[j + 1]) for i in range(len(X) - 1) for j in range(len(Y) - 1)]
# the centre (medina, Avenue Mohammed V, Hassan), the way to the stadium, Agdal, the riverside and the old town of Salé;
# then Hay Riad, the two university hospitals, L'Océan and Tabriquet; then Moulay El Hassan Stadium, Al Irfane and Al Kamra; then the two malls and the two large hotels (malls.js)
AREAS = grid([-6.850, -6.838, -6.826, -6.814], [34.004, 34.014, 34.024, 34.036]) + grid([-6.900, -6.888, -6.876], [33.950, 33.960, 33.970]) \
    + grid([-6.862, -6.850, -6.838], [33.988, 33.996, 34.004]) + grid([-6.814, -6.802], [34.014, 34.024, 34.036]) + grid([-6.834, -6.822, -6.810], [34.036, 34.047]) \
    + grid([-6.876, -6.866, -6.856, -6.845], [33.944, 33.952, 33.960, 33.970]) + grid([-6.864, -6.851, -6.838], [33.977, 33.988]) \
    + grid([-6.870, -6.860, -6.850], [34.004, 34.012, 34.020, 34.030]) + grid([-6.810, -6.800, -6.790], [34.034, 34.044, 34.054]) + grid([-6.822, -6.810], [34.047, 34.054]) \
    + grid([-6.834, -6.823, -6.813], [33.969, 33.982]) \
    + grid([-6.882, -6.873, -6.864], [33.974, 33.981, 33.988]) + grid([-6.874, -6.862], [33.988, 33.998]) \
    + grid([-6.838, -6.829, -6.820], [33.990, 33.997, 34.004]) \
    + grid([-6.8992, -6.8893], [33.9773, 33.9853]) + grid([-6.8326, -6.82815], [33.9657, 33.96955]) + grid([-6.8421, -6.8338], [33.9865, 33.9944]) + grid([-6.8465, -6.8390], [33.9153, 33.9222])   # Hassan II Park (the line above), then Le Carrousel, Mega Mall, the Sofitel, the Ritz-Carlton
if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for b in AREAS:
        f = '%s/c_%.3f_%.3f.json' % (sys.argv[1], b[0], b[1])
        if os.path.exists(f): continue
        r = subprocess.run(['curl', '-sSf', '-m', '90', '-A', 'map-build', 'https://api.openstreetmap.org/api/0.6/map.json?bbox=%s,%s,%s,%s' % b, '-o', f]); print(b, 'ok' if not r.returncode else 'failed', flush=True); time.sleep(3)
