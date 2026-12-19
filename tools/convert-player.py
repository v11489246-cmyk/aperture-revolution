# Converts the supplied figure scan ("homme-38.stl", supplied by the project owner) into
# src/assets/models/player.bin, the player's third-person body (seen through portals and as the co-op partner).
#   python tools/convert-player.py homme-38.stl [preview.png]
# Needs numpy and fast-simplification (pip).
# STL: z up, a display disc under the feet (z 0..1.5), the figure faces -y, hands in the trouser pockets.
# The display disc is cut away; the figure keeps its pose. (In VR your own hands are separate models,
# src/hands.js, in place of the old grey controller boxes.)
# The rest is simplified to TARGET triangles and given colour classes:
#   0 skin (face, neck) · 1 hair · 2 T-shirt · 3 trousers · 4 shoes
# Game units: metres, y up, feet at y 0, facing -z, 1.78 m tall. Same binary format as tools/convert-stl.mjs.
import os, struct, sys
import numpy as np
import fast_simplification

src = sys.argv[1]
OUT = os.environ.get('OUT', 'src/assets/models/player.bin')
TARGET = int(os.environ.get('TARGET', '5200'))
d = open(src, 'rb').read()
n = struct.unpack_from('<I', d, 80)[0]
tri = np.frombuffer(d, dtype=np.dtype([('n', '<3f4'), ('v', '<9f4'), ('a', '<u2')]), count=n, offset=84)['v'].reshape(-1, 3, 3).astype(np.float64)

BASE, TOP, CX, CY = 1.5, 34.5, -0.35, 0.0
c = tri.mean(axis=1)
keep = tri[:, :, 2].max(axis=1) > BASE + 0.02                      # the display disc
ax = np.abs(c[:, 0] - CX)
def arm_width(z):                                                  # half-width of the body without the arms
    return np.where(z > 24.6, 4.05, np.where(z > 17.0, 3.3, 3.55))
tri = tri[keep]
print('kept', len(tri), 'of', n)

pts, inv = np.unique(np.round(tri.reshape(-1, 3), 4), axis=0, return_inverse=True)
faces = inv.reshape(-1, 3).astype(np.int64)
faces = faces[(faces[:, 0] != faces[:, 1]) & (faces[:, 1] != faces[:, 2]) & (faces[:, 0] != faces[:, 2])]
p2, f2 = fast_simplification.simplify(pts.astype(np.float32), faces, 1 - TARGET / len(faces))
p2 = p2.astype(np.float64)
print('simplified to', len(f2))

# colour classes, in scan units
cen = p2[f2].mean(axis=1)
x, y, z = cen[:, 0] - CX, cen[:, 1], cen[:, 2]
cls = np.full(len(f2), 3)                                          # trousers
cls[z < 3.6] = 4                                                   # shoes
cls[z > 17.6] = 2                                                  # T-shirt
armc = (z > 15.0) & (z < 26.6) & (np.abs(x) > arm_width(z))
cls[armc & (z < 22.9)] = 0                                         # bare forearms and hands below the sleeves
neck = (z > 27.4) & (np.abs(x) < 1.9) & (y < 0.9)
cls[neck] = 0
head = z > 29.2
face = head & (y < -0.9 - 0.25 * np.maximum(0, z - 32.6) * 4) & (np.abs(x) < 1.75) & (z < 33.4)
cls[head] = 1
cls[face] = 0
hairback = (z > 28.0) & (y > 0.6) & (np.abs(x) < 2.6)             # the hair falls to the collar at the back
cls[hairback] = 1
cls[(z > 29.2) & (np.abs(x) > 1.9) & (z < 31.5) & (y < -0.2)] = 1   # side locks over the ears

# to game units: x' = -(x - CX), y' = z - BASE, z' = y - CY (keeps the handedness), then scale
S = 1.78 / (TOP - BASE)
g = np.stack([-(p2[:, 0] - CX), (p2[:, 2] - BASE), (p2[:, 1] - CY)], axis=1) * S
# flip the winding with the mirror in x
f2 = f2[:, [0, 2, 1]]

if len(sys.argv) > 2:                                              # a front / side / back preview
    from PIL import Image, ImageDraw
    col = {0: (214, 168, 140), 1: (92, 64, 40), 2: (70, 120, 160), 3: (60, 66, 82), 4: (40, 36, 34)}
    T = g[f2]
    W = Image.new('RGB', (1500, 600), (24, 26, 32))
    for k, yaw in enumerate([0, np.pi / 2, np.pi]):
        cs, sn = np.cos(yaw), np.sin(yaw)
        R = np.array([[cs, 0, -sn], [0, 1, 0], [sn, 0, cs]])
        P = T @ R.T
        nrm = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); nrm /= np.linalg.norm(nrm, axis=1, keepdims=True) + 1e-12
        L = np.array([0.3, 0.6, -0.75]); L /= np.linalg.norm(L)
        sh = 0.35 + 0.65 * np.clip(-(nrm @ L) * -1, 0, 1)
        sh = 0.3 + 0.7 * np.abs(nrm @ L)
        im = Image.new('RGB', (500, 600), (24, 26, 32)); dr = ImageDraw.Draw(im)
        for i in np.argsort(-P[:, :, 2].mean(axis=1)):             # far first; the camera looks along +z from -z
            cc = col[int(cls[i])]
            dr.polygon([(250 + q[0] * 300, 580 - q[1] * 300) for q in P[i]], fill=tuple(int(a * sh[i]) for a in cc))
        W.paste(im, (k * 500, 0))
    W.save(sys.argv[2])

order = np.argsort(cls, kind='stable')
f2, cls = f2[order], cls[order]
groups = []
for k in cls:
    if groups and groups[-1][0] == k: groups[-1][1] += 3
    else: groups.append([int(k), 3])
mn, mx = g.min(axis=0), g.max(axis=0)
nv, ni = len(g), f2.size
head = 12 + 24 + len(groups) * 8
pad = (4 - ((head + nv * 6) % 4)) % 4
out = bytearray()
out += struct.pack('<3I', nv, ni, len(groups)) + struct.pack('<6f', *mn, *mx)
out += struct.pack('<%dI' % len(groups), *[n for _, n in groups]) + struct.pack('<%dI' % len(groups), *[k for k, _ in groups])
q = np.round((g - mn) / np.where(mx - mn == 0, 1, mx - mn) * 65534 - 32767).astype('<i2')
out += q.tobytes() + b'\0' * pad
out += f2.astype('<u2' if nv < 65536 else '<u4').tobytes()
open(OUT, 'wb').write(out)
print(OUT, nv, 'verts', len(f2), 'tris', ' '.join(f'{k}:{n // 3}' for k, n in groups), len(out), 'bytes',
      'bounds', mn.round(3), mx.round(3))
