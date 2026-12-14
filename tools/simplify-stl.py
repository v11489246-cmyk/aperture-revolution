# Quadric-simplifies one copy of a binary STL (triangles whose centroid x < XMAX) to TARGET triangles.
# Needs numpy and fast-simplification (pip). Used for the elevator car:
#   XMAX=25 TARGET=8000 python tools/simplify-stl.py "Terrific_Jaiks.stl" elevator_simplified.stl
import os, struct, sys
import numpy as np
import fast_simplification

src, out = sys.argv[1], sys.argv[2]
xmax, target = float(os.environ.get('XMAX', '1e9')), int(os.environ.get('TARGET', '8000'))
d = open(src, 'rb').read()
n = struct.unpack_from('<I', d, 80)[0]
tri = np.frombuffer(d, dtype=np.dtype([('n', '<3f4'), ('v', '<9f4'), ('a', '<u2')]), count=n, offset=84)['v'].reshape(-1, 3, 3)
tri = tri[tri[:, :, 0].mean(axis=1) < xmax]
pts, inv = np.unique(np.round(tri.reshape(-1, 3), 4), axis=0, return_inverse=True)
faces = inv.reshape(-1, 3).astype(np.int64)
faces = faces[(faces[:, 0] != faces[:, 1]) & (faces[:, 1] != faces[:, 2]) & (faces[:, 0] != faces[:, 2])]
p2, f2 = fast_simplification.simplify(pts.astype(np.float32), faces, 1 - target / len(faces))
t = p2[f2]
with open(out, 'wb') as f:
    f.write(b'\0' * 80); f.write(struct.pack('<I', len(t)))
    for v in t:
        nrm = np.cross(v[1] - v[0], v[2] - v[0]); l = np.linalg.norm(nrm) or 1
        f.write(struct.pack('<12fH', *(nrm / l), *v.reshape(-1), 0))
print(len(faces), '->', len(t), 'triangles')
