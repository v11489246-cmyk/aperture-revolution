# Backrooms world for Eaglercraft 1.8.8

`Backrooms.zip` is a vanilla Minecraft 1.8.8 singleplayer world.

**Import:** Eaglercraft 1.8.8 → Singleplayer → Create New World → *Load Existing World* → *Import Vanilla World* → choose `Backrooms.zip`.

![Top-down maps of Level 0, the Brickrooms and the Poolrooms](preview.png)

## Levels (stacked, top to bottom)
| Level | Look | Monsters |
|---|---|---|
| **Level 0** (spawn) | mustard carpet, yellow wallpaper, buzzing fluorescent lights, some burnt out | Skin-Stealer (zombie), Smiler (enderman), Hound (spider) |
| **The Brickrooms** | red brick maze, grey concrete floor, dim warm lights, puddles | Wretch (zombie), Watcher (skeleton), Deathmoth (cave spider) |
| **The Poolrooms** | white tiled halls, pillars, pools of water, bright lights | Pool Lurker (guardian), rare elder guardian "The Deep" |

- **Getting between levels:** black holes in the floor drop you one level down (you land in water, so no fall damage). Rare ladder shafts beside stone-brick pillars lead from the Poolrooms back up to Level 0.
- **Supplies:** a chest at spawn has a sword, a bow, armour, food and **Almond Water** (healing potions). More supply chests are hidden on every level.
- **Monsters:** the world starts with about 10,000 monsters across the levels, and the game is set to Normal difficulty. Lights are out in some areas, and new monsters keep spawning in the dark there.
- **Infinite:** the hand-built area is 2048 × 2048 blocks. Past it the world is a superflat with the same three floors, so every level goes on forever as endless open halls. Vanilla 1.8.8 can't generate mazes by itself, which is why the maze part is pre-built.
- **Unbreakable:** Adventure mode with cheats off, so you can't break or place blocks. Bedrock seals the top, mob griefing is off, so creepers and endermen can't damage it. It is always "day", with no weather.

Regenerate it (optional arguments: radius in chunks, output folder):
```bash
python3 generate.py 64
```
