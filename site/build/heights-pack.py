"""Packs web/data/dem.bin (terrain heights, 806 kB, which the server sends unpacked) into web/guide/ground-heights.bin (152 kB) without losing anything.
Run it again after build/dem.py:  python3 build/heights-pack.py
Each height is stored as the difference to what its left and upper neighbours suggest, low bytes first, then high bytes, then gzip. loadGround() in geo.js unpacks it."""
import gzip, numpy as np
H, W = 560, 720
d = np.fromfile('web/data/dem.bin', dtype='<u2').reshape(H, W).astype(np.int32)
a = np.diff(np.diff(d, axis=1, prepend=0), axis=0, prepend=0); z = ((a << 1) ^ (a >> 31)); assert z.max() < 65536
b = z.astype('<u2').view('u1').reshape(-1, 2); out = gzip.compress(b[:, 0].tobytes() + b[:, 1].tobytes(), 9, mtime=0)
open('web/guide/ground-heights.bin', 'wb').write(out); print(len(out), 'bytes')
