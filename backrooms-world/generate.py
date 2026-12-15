#!/usr/bin/env python3
"""Generate a Backrooms (Level 0) world for Minecraft 1.8.8 / Eaglercraft 1.8.8.

- A large pre-built maze of yellow halls with fluorescent ceiling lights around spawn.
- Past the built area the world keeps going forever: it is a superflat world whose
  layers match the Backrooms floor/ceiling, so it is an endless lit open hall.
- Adventure mode + no cheats: walls, floor and ceiling cannot be broken.
"""
import gzip, io, os, shutil, struct, sys, time, zipfile, zlib
import numpy as np

RADIUS_CHUNKS = int(sys.argv[1]) if len(sys.argv) > 1 else 64   # 64 -> 2048x2048 blocks
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
SEED = 7355608
WORLD = "Backrooms"

# ---- block ids (1.8) ----
BEDROCK, STONE, SANDSTONE, CLAY, SEA_LANTERN = 7, 1, 24, 159, 169
FLOOR_Y, WALL_Y0, WALL_Y1, CEIL_Y, ROOF_Y = 4, 5, 8, 9, 10

# ---------------- NBT writer ----------------
def _s(s):
    b = s.encode(); return struct.pack(">H", len(b)) + b
class T:
    def __init__(s, t, v): s.t, s.v = t, v
def Byte(v): return T(1, v)
def Short(v): return T(2, v)
def Int(v): return T(3, v)
def Long(v): return T(4, v)
def Float(v): return T(5, v)
def Double(v): return T(6, v)
def BArr(v): return T(7, bytes(v))
def Str(v): return T(8, v)
def List(t, v): return T(9, (t, v))
def Comp(d): return T(10, d)
def IArr(v): return T(11, v)
def payload(t):
    k, v = t.t, t.v
    if k == 1: return struct.pack(">b", v)
    if k == 2: return struct.pack(">h", v)
    if k == 3: return struct.pack(">i", v)
    if k == 4: return struct.pack(">q", v)
    if k == 5: return struct.pack(">f", v)
    if k == 6: return struct.pack(">d", v)
    if k == 7: return struct.pack(">i", len(v)) + v
    if k == 8: return _s(v)
    if k == 9:
        et, items = v
        return struct.pack(">bi", et if items else 0, len(items)) + b"".join(payload(i) for i in items)
    if k == 10:
        return b"".join(struct.pack(">b", c.t) + _s(n) + payload(c) for n, c in v.items()) + b"\0"
    if k == 11:
        a = np.asarray(v, dtype=">i4"); return struct.pack(">i", len(a)) + a.tobytes()
def root(name, comp): return struct.pack(">b", 10) + _s(name) + payload(comp)

# ---------------- layout ----------------
rng = np.random.default_rng(SEED)
N = RADIUS_CHUNKS * 2 * 16          # blocks per side
O = RADIUS_CHUNKS * 16              # world x = i - O
CELL = 8                            # 7 open + 1 wall line
nc = N // CELL
wall = np.zeros((N, N), bool)       # indexed [x, z]
# grid lines
hwall = rng.random((nc, nc)) < 0.72  # wall along x-line at cell start
vwall = rng.random((nc, nc)) < 0.72
openroom = rng.random((nc, nc)) < 0.07   # big open areas: drop walls
for cx in range(nc):
    for cz in range(nc):
        if openroom[cx, cz]: continue
        x0, z0 = cx * CELL, cz * CELL
        if hwall[cx, cz]:
            wall[x0:x0 + CELL, z0] = True
            g = rng.integers(1, CELL - 2); w = rng.integers(2, 4)
            wall[x0 + g:x0 + g + w, z0] = False     # doorway
        if vwall[cx, cz]:
            wall[x0, z0:z0 + CELL] = True
            g = rng.integers(1, CELL - 2); w = rng.integers(2, 4)
            wall[x0, z0 + g:z0 + g + w] = False
        if not hwall[cx, cz] and not vwall[cx, cz]:
            wall[x0, z0] = rng.random() < 0.6       # lone pillar
# extra random short wall stubs for irregular rooms
stubs = rng.random((nc, nc)) < 0.15
for cx, cz in zip(*np.nonzero(stubs)):
    x, z = cx * CELL + 4, cz * CELL + rng.integers(1, 7)
    wall[x:x + rng.integers(2, 5), z] = True
# clear spawn room
wall[O - 3:O + 4, O - 3:O + 4] = False

# ceiling lights: 2x1 fluorescent panels every 4 blocks, ~12% broken
xs, zs = np.meshgrid(np.arange(N), np.arange(N), indexing="ij")
light = ((xs % 4 == 2) & (zs % 8 < 2)) & ~wall
broken = rng.random((N // 4 + 1, N // 8 + 1)) < 0.12
light &= ~broken[xs // 4, zs // 8]
del xs, zs

# wall block variants: mostly smooth sandstone, some plain sandstone (stained wallpaper)
stain = rng.random((N, N)) < 0.07

# ---- block light (only the open air band y5..8 matters; sources in y9) ----
air = ~wall
bl = np.zeros((4, N, N), np.int8)    # y5..8
src = light.astype(np.int8) * 14     # light right below a lantern
bl[3] = src
for _ in range(15):
    m = bl.copy()
    m[:, 1:, :] = np.maximum(m[:, 1:, :], bl[:, :-1, :] - 1)
    m[:, :-1, :] = np.maximum(m[:, :-1, :], bl[:, 1:, :] - 1)
    m[:, :, 1:] = np.maximum(m[:, :, 1:], bl[:, :, :-1] - 1)
    m[:, :, :-1] = np.maximum(m[:, :, :-1], bl[:, :, 1:] - 1)
    m[1:] = np.maximum(m[1:], bl[:-1] - 1)
    m[:-1] = np.maximum(m[:-1], bl[1:] - 1)
    m[3] = np.maximum(m[3], src)
    m[:, ~air] = 0
    bl = np.maximum(m, 0)

def nib(a):  # a: flat 4096 array of 0..15 in YZX order -> 2048 bytes
    a = a.astype(np.uint8)
    return (a[0::2] | (a[1::2] << 4)).tobytes()

def chunk_nbt(cx, cz):
    bx, bz = cx * 16 + O, cz * 16 + O
    W = wall[bx:bx + 16, bz:bz + 16].T          # [z, x]
    L = light[bx:bx + 16, bz:bz + 16].T
    S = stain[bx:bx + 16, bz:bz + 16].T
    blocks = np.zeros((16, 16, 16), np.uint8)   # [y, z, x]
    data = np.zeros((16, 16, 16), np.uint8)
    blocks[0] = BEDROCK; blocks[1:4] = STONE
    blocks[FLOOR_Y] = CLAY; data[FLOOR_Y] = 4   # mustard "carpet"
    for y in range(WALL_Y0, WALL_Y1 + 1):
        blocks[y][W] = SANDSTONE
        data[y][W] = np.where(S[W], 0, 2)
    blocks[CEIL_Y] = CLAY; data[CEIL_Y] = 0     # off-white ceiling tiles
    blocks[CEIL_Y][L] = SEA_LANTERN; data[CEIL_Y][L] = 0
    blocks[ROOF_Y] = BEDROCK
    blk = np.zeros((16, 16, 16), np.uint8)
    blk[WALL_Y0:WALL_Y1 + 1] = bl[:, bx:bx + 16, bz:bz + 16].transpose(0, 2, 1)
    blk[CEIL_Y][L] = 15
    sky = np.zeros((16, 16, 16), np.uint8); sky[ROOF_Y + 1:] = 15
    sec = Comp({"Y": Byte(0), "Blocks": BArr(blocks.tobytes()), "Data": BArr(nib(data.ravel())),
                "BlockLight": BArr(nib(blk.ravel())), "SkyLight": BArr(nib(sky.ravel()))})
    level = Comp({
        "xPos": Int(cx), "zPos": Int(cz), "LastUpdate": Long(0), "InhabitedTime": Long(0),
        "V": Byte(1), "LightPopulated": Byte(1), "TerrainPopulated": Byte(1),
        "Biomes": BArr(bytes([1] * 256)), "HeightMap": IArr([ROOF_Y + 1] * 256),
        "Sections": List(10, [sec]), "Entities": List(10, []), "TileEntities": List(10, []),
    })
    return root("", Comp({"Level": level}))

def write_regions(wdir):
    rdir = os.path.join(wdir, "region"); os.makedirs(rdir, exist_ok=True)
    regions = {}
    for cx in range(-RADIUS_CHUNKS, RADIUS_CHUNKS):
        for cz in range(-RADIUS_CHUNKS, RADIUS_CHUNKS):
            regions.setdefault((cx >> 5, cz >> 5), []).append((cx, cz))
    now = int(time.time())
    for (rx, rz), chunks in regions.items():
        loc = bytearray(4096); ts = bytearray(4096); body = io.BytesIO(); sector = 2
        for cx, cz in chunks:
            d = zlib.compress(chunk_nbt(cx, cz))
            blob = struct.pack(">ib", len(d) + 1, 2) + d
            n = (len(blob) + 4095) // 4096
            blob += b"\0" * (n * 4096 - len(blob))
            i = 4 * ((cx & 31) + (cz & 31) * 32)
            loc[i:i + 4] = struct.pack(">I", (sector << 8) | n)
            ts[i:i + 4] = struct.pack(">I", now)
            body.write(blob); sector += n
        with open(os.path.join(rdir, f"r.{rx}.{rz}.mca"), "wb") as f:
            f.write(loc); f.write(ts); f.write(body.getvalue())

# superflat beyond the built area: same floor/ceiling, endless lit hall
PRESET = ("3;minecraft:bedrock,3*minecraft:stone,minecraft:stained_hardened_clay:4,"
          "4*minecraft:air,minecraft:sea_lantern,minecraft:bedrock;1;")

def write_level(wdir):
    rules = {"doDaylightCycle": "false", "doMobSpawning": "false", "doFireTick": "false",
             "mobGriefing": "false", "keepInventory": "true", "spawnRadius": "0",
             "doWeatherCycle": "false", "naturalRegeneration": "true"}
    data = Comp({
        "version": Int(19133), "LevelName": Str(WORLD), "RandomSeed": Long(SEED),
        "generatorName": Str("flat"), "generatorVersion": Int(0), "generatorOptions": Str(PRESET),
        "MapFeatures": Byte(0), "GameType": Int(2), "hardcore": Byte(0), "allowCommands": Byte(0),
        "initialized": Byte(1), "Difficulty": Byte(0), "DifficultyLocked": Byte(1),
        "SpawnX": Int(0), "SpawnY": Int(WALL_Y0), "SpawnZ": Int(0),
        "Time": Long(6000), "DayTime": Long(6000), "LastPlayed": Long(int(time.time() * 1000)),
        "SizeOnDisk": Long(0), "raining": Byte(0), "thundering": Byte(0),
        "rainTime": Int(10**8), "thunderTime": Int(10**8), "clearWeatherTime": Int(10**8),
        "BorderCenterX": Double(0), "BorderCenterZ": Double(0), "BorderSize": Double(6.0e7),
        "GameRules": Comp({k: Str(v) for k, v in rules.items()}),
    })
    with gzip.open(os.path.join(wdir, "level.dat"), "wb") as f:
        f.write(root("", Comp({"Data": data})))

if __name__ == "__main__":
    wdir = os.path.join(OUT, WORLD)
    shutil.rmtree(wdir, ignore_errors=True); os.makedirs(wdir)
    write_level(wdir); write_regions(wdir)
    zpath = os.path.join(OUT, WORLD + ".zip")
    with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for dp, _, fs in os.walk(wdir):
            for fn in fs:
                p = os.path.join(dp, fn); z.write(p, os.path.relpath(p, OUT))
    print("wrote", zpath, os.path.getsize(zpath) // 1024, "KiB")
