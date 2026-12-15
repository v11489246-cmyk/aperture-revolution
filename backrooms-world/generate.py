#!/usr/bin/env python3
"""Generate a Backrooms world for Minecraft 1.8.8 / Eaglercraft 1.8.8.

Three levels stacked in one world (top to bottom):
  Level 0      y20-25  yellow wallpaper maze, mustard carpet, fluorescent lights (spawn)
  Brickrooms   y13-18  red brick maze, grey concrete floor, dim warm lights
  Poolrooms    y1-11   white tiled halls, pillars, pools of water, bright lights
Holes in the floor drop you a level (you land in water, no fall damage).
Rare ladder shafts go back up through all levels.
Monsters (renamed vanilla mobs) roam every level; supply chests hold weapons,
food and Almond Water. Lights are out in some areas, and more monsters spawn there.
Past the pre-built area the world is a superflat with the same three floors,
so every level goes on forever. Adventure mode + no cheats = nothing can be broken.
"""
import gzip, io, os, shutil, struct, sys, time, zipfile, zlib
import numpy as np

RADIUS_CHUNKS = int(sys.argv[1]) if len(sys.argv) > 1 else 64   # 64 -> 2048x2048 blocks
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.dirname(os.path.abspath(__file__))
SEED = 7355608
WORLD = "Backrooms"

# ---- block ids (1.8) ----
AIR, STONE, BEDROCK, WATER, SANDSTONE, BRICK, GLOWSTONE = 0, 1, 7, 9, 24, 45, 89
DSLAB, CHEST, LADDER, STONEBRICK, QUARTZ, CLAY, SEA_LANTERN = 43, 54, 65, 98, 155, 159, 169

# ---- heights ----
P_FLOOR, P_AIR0, P_AIR1, P_CEIL, P_SEP = 3, 4, 10, 11, 12   # pool floor top, air band, ceiling
B_FLOOR, B_AIR0, B_AIR1, B_CEIL, B_SEP = 13, 14, 17, 18, 19
L_FLOOR, L_AIR0, L_AIR1, L_CEIL, ROOF = 20, 21, 24, 25, 26
H = 32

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
    if k == 3: return struct.pack(">i", v)
    if k == 2: return struct.pack(">h", v)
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

# ---------------- layouts (2D masks indexed [x, z]) ----------------
rng = np.random.default_rng(SEED)
N = RADIUS_CHUNKS * 2 * 16
O = RADIUS_CHUNKS * 16              # world x = i - O
xs, zs = np.meshgrid(np.arange(N), np.arange(N), indexing="ij")

def maze(cell, p_wall, p_open, gap_min, gap_max, pillar):
    nc = N // cell
    w = np.zeros((N, N), bool)
    hw = rng.random((nc, nc)) < p_wall
    vw = rng.random((nc, nc)) < p_wall
    op = rng.random((nc, nc)) < p_open
    for cx in range(nc):
        for cz in range(nc):
            if op[cx, cz]: continue
            x0, z0 = cx * cell, cz * cell
            if hw[cx, cz]:
                w[x0:x0 + cell, z0] = True
                g = rng.integers(1, cell - gap_max); w[x0 + g:x0 + g + rng.integers(gap_min, gap_max + 1), z0] = False
            if vw[cx, cz]:
                w[x0, z0:z0 + cell] = True
                g = rng.integers(1, cell - gap_max); w[x0, z0 + g:z0 + g + rng.integers(gap_min, gap_max + 1)] = False
            if not hw[cx, cz] and not vw[cx, cz]:
                w[x0, z0] = rng.random() < pillar
    return w

# Level 0
l_wall = maze(8, 0.72, 0.07, 2, 3, 0.6)
for cx, cz in zip(*np.nonzero(rng.random((N // 8, N // 8)) < 0.15)):
    l_wall[cx * 8 + 4:cx * 8 + 4 + rng.integers(2, 5), cz * 8 + rng.integers(1, 7)] = True
l_light = (xs % 4 == 2) & (zs % 8 < 2)
l_light &= ~(rng.random((N // 4 + 1, N // 8 + 1)) < 0.12)[xs // 4, zs // 8]   # burnt-out panels
l_light &= ~(rng.random((N // 32 + 1, N // 32 + 1)) < 0.06)[xs // 32, zs // 32]  # blackout zones
l_stain = rng.random((N, N)) < 0.07

# Brickrooms: tighter, denser maze, dim lights
b_wall = maze(6, 0.78, 0.04, 1, 2, 0.8)
b_light = (xs % 6 == 3) & (zs % 6 == 3) & (rng.random((N, N)) < 0.75)
b_light &= ~(rng.random((N // 24 + 1, N // 24 + 1)) < 0.10)[xs // 24, zs // 24]
b_mossy = rng.random((N, N)) < 0.05

# Poolrooms: big open halls, pillars, pools
p_wall = maze(16, 0.3, 0.3, 4, 6, 0.0)
p_pool = np.zeros((N, N), bool)
for cx in range(N // 24):
    for cz in range(N // 24):
        if rng.random() < 0.55:
            sx, sz = rng.integers(5, 17, 2)
            x0 = cx * 24 + rng.integers(2, 24 - sx - 1); z0 = cz * 24 + rng.integers(2, 24 - sz - 1)
            p_pool[x0:x0 + sx, z0:z0 + sz] = True
p_pillar = (xs % 8 == 4) & (zs % 8 == 4) & (rng.random((N, N)) < 0.6)
p_wall |= p_pillar
p_wall &= ~p_pool
# keep 1 block of walkway between walls and pools
near_pool = p_pool.copy()
for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
    near_pool |= np.roll(np.roll(p_pool, dx, 0), dz, 1)
p_wall &= ~near_pool
p_light = (xs % 4 == 1) & (zs % 4 == 1)
del xs, zs

def clear(mask, x, z, r):
    mask[max(x - r, 0):x + r + 2, max(z - r, 0):z + r + 2] = False

# Drop holes: Level 0 -> Brickrooms (land in 2x2 puddle)
l_hole = np.zeros((N, N), bool); b_puddle = np.zeros((N, N), bool)
for gx in range(1, N // 72):
    for gz in range(1, N // 72):
        x, z = gx * 72 + rng.integers(-20, 20), gz * 72 + rng.integers(-20, 20)
        if abs(x - O) < 12 and abs(z - O) < 12: continue
        clear(l_wall, x, z, 2); clear(b_wall, x, z, 2)
        l_hole[x:x + 2, z:z + 2] = True; b_puddle[x:x + 2, z:z + 2] = True
# Drop holes: Brickrooms -> Poolrooms (always over a pool)
b_hole = np.zeros((N, N), bool)
for gx in range(1, N // 64):
    for gz in range(1, N // 64):
        x, z = gx * 64 + rng.integers(-16, 16), gz * 64 + rng.integers(-16, 16)
        if b_puddle[x - 3:x + 5, z - 3:z + 5].any(): continue
        clear(b_wall, x, z, 2); clear(l_hole, x, z, 2)
        b_hole[x:x + 2, z:z + 2] = True
        p_pool[x - 2:x + 4, z - 2:z + 4] = True; clear(p_wall, x - 2, z - 2, 4)
# Ladder shafts back up: ladder at (x,z) on a pillar at (x,z+1), Poolrooms floor -> Level 0
ladders = []
for gx in range(N // 128):
    for gz in range(N // 128):
        x, z = gx * 128 + 40 + rng.integers(0, 48), gz * 128 + 40 + rng.integers(0, 48)
        if p_pool[x - 2:x + 3, z - 2:z + 4].any() or b_puddle[x - 3:x + 4, z - 3:z + 5].any() \
                or b_hole[x - 3:x + 4, z - 3:z + 5].any() or l_hole[x - 3:x + 4, z - 3:z + 5].any():
            continue
        for m in (l_wall, b_wall, p_wall): clear(m, x - 1, z - 1, 1)
        ladders.append((x, z))
lad = np.zeros((N, N), bool); lad_pillar = np.zeros((N, N), bool)
for x, z in ladders: lad[x, z] = True; lad_pillar[x, z + 1] = True
for m in (l_wall, b_wall, p_wall): m |= lad_pillar
for m in (l_light, b_light, p_light): m &= ~lad & ~lad_pillar
# Spawn room
clear(l_wall, O, O, 4); l_hole[O - 8:O + 9, O - 8:O + 9] = False

# ---------------- monsters and supply chests ----------------
entities, tiles, chests = {}, {}, []      # (cx, cz) -> [Comp]; chests: (i, y, k)

def chunk_of(i, k): return ((i - O) >> 4, (k - O) >> 4)

def uuid(): return [Long(int(v)) for v in rng.integers(-2**63, 2**63 - 1, 2, dtype=np.int64)]

def mob(eid, i, y, k, name, extra=None):
    um, ul = uuid()
    d = {"id": Str(eid), "Pos": List(6, [Double(i - O + 0.5), Double(y), Double(k - O + 0.5)]),
         "Motion": List(6, [Double(0)] * 3), "Rotation": List(5, [Float(float(rng.integers(0, 360))), Float(0)]),
         "CustomName": Str(name), "PersistenceRequired": Byte(1), "UUIDMost": um, "UUIDLeast": ul,
         "OnGround": Byte(1), "Air": Short(300), "FallDistance": Float(0), "Fire": Short(-1), "Dimension": Int(0)}
    d.update(extra or {})
    entities.setdefault(chunk_of(i, k), []).append(Comp(d))

def free_spots(open2d, count):
    ii, kk = np.nonzero(open2d)
    far = (np.abs(ii - O) > 16) | (np.abs(kk - O) > 16)       # quiet spawn room
    ii, kk = ii[far], kk[far]
    pick = rng.choice(len(ii), size=min(count, len(ii)), replace=False)
    return zip(ii[pick], kk[pick])

def roam(open2d, y, per_area, table):
    names, ids, w = zip(*[(n, e, p) for n, e, p in table])
    for i, k in free_spots(open2d, N * N // per_area):
        j = rng.choice(len(ids), p=np.array(w) / sum(w))
        mob(ids[j], i, y, k, names[j])

roam(~l_wall & ~l_hole & ~lad, L_AIR0, 1100,
     [("Skin-Stealer", "Zombie", 6), ("Smiler", "Enderman", 2.5), ("Hound", "Spider", 1.5)])
roam(~b_wall & ~b_puddle & ~b_hole & ~lad, B_AIR0, 900,
     [("Wretch", "Zombie", 4), ("Watcher", "Skeleton", 3), ("Deathmoth", "CaveSpider", 3)])
roam(p_pool & ~b_hole, 2, 2500, [("Pool Lurker", "Guardian", 1)])
for i, k in free_spots(p_pool & ~b_hole, N * N // 250000 + 1):
    mob("Guardian", i, 2, k, "The Deep", {"Elder": Byte(1)})

def item(slot, iid, count=1, dmg=0, name=None):
    d = {"Slot": Byte(slot), "id": Str("minecraft:" + iid), "Count": Byte(count), "Damage": Short(dmg)}
    if name: d["tag"] = Comp({"display": Comp({"Name": Str(name)})})
    return Comp(d)

ALMOND = ("potion", 8261, "Almond Water")    # instant health
LOOT = [("bread", 0, None, 1, 6), ("cooked_beef", 0, None, 1, 4), ALMOND + (1, 2), ALMOND + (1, 2),
        ("arrow", 0, None, 4, 16), ("iron_sword", 0, None, 1, 1), ("bow", 0, None, 1, 1),
        ("leather_chestplate", 0, None, 1, 1), ("iron_helmet", 0, None, 1, 1), ("apple", 0, None, 1, 3)]

def chest(i, y, k, items):
    chests.append((i, y, k))
    tiles.setdefault(chunk_of(i, k), []).append(Comp({
        "id": Str("Chest"), "x": Int(i - O), "y": Int(y), "z": Int(k - O),
        "CustomName": Str("Supplies"), "Items": List(10, items)}))

chest(O + 2, L_AIR0, O + 3, [item(0, "iron_sword"), item(1, "bow"), item(2, "arrow", 32),
      item(3, "bread", 8), item(4, "potion", 3, 8261, "Almond Water"), item(5, "iron_chestplate"),
      item(6, "leather_boots"), item(7, "cooked_beef", 6)])
for open2d, y in ((~l_wall & ~l_hole & ~lad, L_AIR0), (~b_wall & ~b_puddle & ~b_hole & ~lad, B_AIR0),
                  (~p_wall & ~p_pool & ~lad, P_AIR0)):
    for i, k in free_spots(open2d, N * N // 16000):
        picks = rng.choice(len(LOOT), size=rng.integers(2, 5), replace=False)
        items = []
        for slot, j in enumerate(picks):
            iid, dmg, name, lo, hi = LOOT[j]
            items.append(item(int(rng.integers(0, 27)) if slot else 13, iid, int(rng.integers(lo, hi + 1)), dmg, name))
        seen = set(); items = [it for it in items if not (it.v["Slot"].v in seen or seen.add(it.v["Slot"].v))]
        chest(i, y, k, items)

# ---------------- block light per level band ----------------
def band_light(opaque, src):
    """opaque: [h,N,N] bool, src: [N,N] bool (light in ceiling right above top layer)."""
    s = src.astype(np.int8) * 14
    bl = np.zeros(opaque.shape, np.int8); bl[-1] = np.where(opaque[-1], 0, s)
    for _ in range(15):
        m = bl.copy()
        m[:, 1:, :] = np.maximum(m[:, 1:, :], bl[:, :-1, :] - 1)
        m[:, :-1, :] = np.maximum(m[:, :-1, :], bl[:, 1:, :] - 1)
        m[:, :, 1:] = np.maximum(m[:, :, 1:], bl[:, :, :-1] - 1)
        m[:, :, :-1] = np.maximum(m[:, :, :-1], bl[:, :, 1:] - 1)
        m[1:] = np.maximum(m[1:], bl[:-1] - 1)
        m[:-1] = np.maximum(m[:-1], bl[1:] - 1)
        m[-1] = np.maximum(m[-1], s)
        m[opaque] = 0
        bl = np.maximum(m, 0)
    return bl

def stack(mask2d, h): return np.broadcast_to(mask2d, (h, N, N)).copy()
l_bl = band_light(stack(l_wall, 4), l_light)                       # y21..24
b_bl = band_light(stack(b_wall, 4), b_light)                       # y14..17
p_op = np.zeros((P_AIR1 - 1, N, N), bool)                          # y2..10
p_op[0:2] = ~p_pool; p_op[2:] = p_wall
p_bl = band_light(p_op, p_light)

def nib(a):
    a = a.astype(np.uint8).ravel()
    return (a[0::2] | (a[1::2] << 4)).tobytes()

def chunk_nbt(cx, cz):
    bx, bz = cx * 16 + O, cz * 16 + O
    g = lambda m: m[bx:bx + 16, bz:bz + 16].T            # -> [z, x]
    blocks = np.zeros((H, 16, 16), np.uint8); data = np.zeros((H, 16, 16), np.uint8)
    light = np.zeros((H, 16, 16), np.uint8)
    def put(y, mask, bid, meta=0):
        blocks[y][mask] = bid; data[y][mask] = meta
    blocks[0] = BEDROCK
    # Poolrooms
    pool, pw, pl = g(p_pool), g(p_wall), g(p_light)
    blocks[1:P_FLOOR + 1] = QUARTZ
    for y in (2, 3): put(y, pool, WATER)
    for y in range(P_AIR0, P_AIR1 + 1): put(y, pw, QUARTZ, 2)        # pillar quartz
    blocks[P_CEIL] = QUARTZ; put(P_CEIL, pl, SEA_LANTERN)
    blocks[P_SEP] = STONE
    # Brickrooms
    bw, blt, puddle, bh, moss = g(b_wall), g(b_light), g(b_puddle), g(b_hole), g(b_mossy)
    blocks[B_FLOOR] = DSLAB; put(B_FLOOR, puddle, WATER)
    for y in range(B_AIR0, B_AIR1 + 1):
        put(y, bw, BRICK); put(y, bw & moss, STONEBRICK, 2)          # cracked patches
    blocks[B_CEIL] = STONEBRICK; put(B_CEIL, blt, GLOWSTONE)
    blocks[B_SEP] = STONE
    for y in (P_CEIL, P_SEP, B_FLOOR): put(y, bh, AIR)
    # Level 0
    lw, ll, st, lh = g(l_wall), g(l_light), g(l_stain), g(l_hole)
    blocks[L_FLOOR] = CLAY; data[L_FLOOR] = 4
    for y in range(L_AIR0, L_AIR1 + 1): put(y, lw, SANDSTONE, 2); put(y, lw & st, SANDSTONE, 0)
    blocks[L_CEIL] = CLAY; put(L_CEIL, ll, SEA_LANTERN)
    blocks[ROOF] = BEDROCK
    for y in (B_CEIL, B_SEP, L_FLOOR): put(y, lh, AIR)
    # Ladder shafts
    ld = g(lad)
    for y in range(P_AIR0, L_AIR0 + 1): put(y, ld, LADDER, 2)          # facing north, on pillar at z+1
    lp = g(lad_pillar)
    for y in range(P_AIR0, L_AIR1 + 1): blocks[y][lp & (blocks[y] == AIR)] = STONEBRICK
    # light
    light[2:P_AIR1 + 1] = p_bl[:, bx:bx + 16, bz:bz + 16].transpose(0, 2, 1)
    light[B_AIR0:B_AIR1 + 1] = b_bl[:, bx:bx + 16, bz:bz + 16].transpose(0, 2, 1)
    light[L_AIR0:L_AIR1 + 1] = l_bl[:, bx:bx + 16, bz:bz + 16].transpose(0, 2, 1)
    for y in (P_CEIL, B_CEIL, L_CEIL):
        lit = (blocks[y] == SEA_LANTERN) | (blocks[y] == GLOWSTONE); light[y][lit] = 15
    for y in range(H):   # holes / shafts: borrow light from the band above or below
        hole = blocks[y] == AIR
        if y in (P_CEIL, P_SEP, B_FLOOR, B_CEIL, B_SEP, L_FLOOR): light[y][hole] = np.maximum(light[y - 1][hole], 8)
    for i, y, k in chests:
        if bx <= i < bx + 16 and bz <= k < bz + 16:
            blocks[y, k - bz, i - bx] = CHEST; data[y, k - bz, i - bx] = 3
    sky = np.zeros((H, 16, 16), np.uint8); sky[ROOF + 1:] = 15
    secs = []
    for s in range(2):
        sl = slice(s * 16, s * 16 + 16)
        secs.append(Comp({"Y": Byte(s), "Blocks": BArr(blocks[sl].tobytes()), "Data": BArr(nib(data[sl])),
                          "BlockLight": BArr(nib(light[sl])), "SkyLight": BArr(nib(sky[sl]))}))
    level = Comp({
        "xPos": Int(cx), "zPos": Int(cz), "LastUpdate": Long(0), "InhabitedTime": Long(0),
        "V": Byte(1), "LightPopulated": Byte(1), "TerrainPopulated": Byte(1),
        "Biomes": BArr(bytes([1] * 256)), "HeightMap": IArr([ROOF + 1] * 256),
        "Sections": List(10, secs), "Entities": List(10, entities.get((cx, cz), [])),
        "TileEntities": List(10, tiles.get((cx, cz), [])),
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

# Superflat beyond the built area: the same three floors, going on forever.
PRESET = ("3;minecraft:bedrock,3*minecraft:quartz_block,7*minecraft:air,minecraft:sea_lantern,"
          "minecraft:stone,minecraft:double_stone_slab,4*minecraft:air,minecraft:glowstone,"
          "minecraft:stone,minecraft:stained_hardened_clay:4,4*minecraft:air,minecraft:sea_lantern,"
          "minecraft:bedrock;1;")

def write_level(wdir):
    rules = {"doDaylightCycle": "false", "doMobSpawning": "true", "doFireTick": "false",
             "mobGriefing": "false", "keepInventory": "true", "spawnRadius": "0",
             "naturalRegeneration": "true"}
    data = Comp({
        "version": Int(19133), "LevelName": Str(WORLD), "RandomSeed": Long(SEED),
        "generatorName": Str("flat"), "generatorVersion": Int(0), "generatorOptions": Str(PRESET),
        "MapFeatures": Byte(0), "GameType": Int(2), "hardcore": Byte(0), "allowCommands": Byte(0),
        "initialized": Byte(1), "Difficulty": Byte(2), "DifficultyLocked": Byte(1),
        "SpawnX": Int(0), "SpawnY": Int(L_AIR0), "SpawnZ": Int(0),
        "Time": Long(6000), "DayTime": Long(6000), "LastPlayed": Long(int(time.time() * 1000)),
        "SizeOnDisk": Long(0), "raining": Byte(0), "thundering": Byte(0),
        "rainTime": Int(10**8), "thunderTime": Int(10**8), "clearWeatherTime": Int(10**8),
        "BorderCenterX": Double(0), "BorderCenterZ": Double(0), "BorderSize": Double(6.0e7),
        "GameRules": Comp({k: Str(v) for k, v in rules.items()}),
    })
    with gzip.open(os.path.join(wdir, "level.dat"), "wb") as f:
        f.write(root("", Comp({"Data": data})))

if __name__ == "__main__":
    tmp = os.path.join(OUT, "_build"); wdir = os.path.join(tmp, WORLD)
    shutil.rmtree(tmp, ignore_errors=True); os.makedirs(wdir)
    write_level(wdir); write_regions(wdir)
    zpath = os.path.join(OUT, WORLD + ".zip")
    with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for dp, _, fs in os.walk(wdir):
            for fn in fs:
                p = os.path.join(dp, fn); z.write(p, os.path.relpath(p, tmp))
    shutil.rmtree(tmp)
    print("wrote", zpath, os.path.getsize(zpath) // 1024, "KiB,", len(ladders), "ladder shafts,",
          sum(map(len, entities.values())), "monsters,", len(chests), "chests")
