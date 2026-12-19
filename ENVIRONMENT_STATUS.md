# Environment Status

How the facility looks, sounds and decays. Everything listed is in the game and runs in normal play. The test that checks each item is named.

## Areas (themes)

Each level picks a theme (`src/themes.js`). A theme sets:
- fog colour and range
- sky and ground light
- key light, lamp colour and flicker
- ambient particles
- music mood
- tinted, procedurally drawn wall, floor and metal textures (`src/textures.js`)

| Theme | Area | Chapters |
|---|---|---|
| old, damaged, clean, maintenance, industrial, experimental | Old testing wing, damaged labs, test track, maintenance tunnels, undercroft works, experimental annex | 1–3 |
| deep | The Underworks | 4 |
| flooded, cold, foundry, overgrown, vaults, generator, sunken | Abandoned area | 5–11 |
| **salt** | **The Salt Mine**: banded pink-white rock-salt walls, crusted floors, rusted fittings, warm lamps | 12 |
| shaft | The Great Shaft | 13 |
| ruins | Founders' wing (shudders and sheds ceiling chunks: `Crumble`) | 14–17 |
| finale, arena | Lockdown and the white core chamber | 18 |

## Dressing

- **Architecture detail pass (every level, `src/detail.js`).** After a level is built, its own walls, ceilings and floors are dressed automatically. It adds no collision, so it never changes how a level plays.
  - **Walls** (only the faces that look into the level) get:
    - a kick plate along the floor and a crown trim under the ceiling
    - structural ribs every 3–4 m with base plates
    - a conduit (sometimes with a cable alongside) on brackets near the top
    - every 5–7 m, a fixture: junction box with a conduit drop, vent grille, red fire point, yellow caution plate, or cable drop
  - **Ceilings** get cross beams every ~4 m, light fittings in every other bay (some dead in run-down areas, tinted to the area's lamp colour) and a ventilation duct on hangers in rooms tall and wide enough.
  - **Floors** with a roof over them get panel seams on a 2 m grid and, in larger rooms, now and then a drain grate.
  - **White test-chamber walls** (the ones that take portals) get:
    - panel columns every ~4 m: a dark gap between two pale lips
    - a ledge band every 4 m up tall walls
    - a recessed light strip in a grey housing under the ceiling, and a pale skirting
  - **Portal cut-out.** The detail shader cuts an oval, slightly larger than the portal, out of every detail piece wherever a portal is open. A portal therefore always shows clean on a detailed wall. Collision and portal placement are unchanged.
  - **Left plain:** glass, hazard surfaces and the area near a level's own props, machines, signs, lamps and switches.
  - **Textures:** the white wall and floor textures are now 512 px. Every tile has a bevelled edge (lit top-left, shaded bottom-right), a fine inset groove, four corner fasteners and the odd scuff.
  - **Cost:** two draw calls per 24 m slice (one vertex-coloured mesh, one for lamp faces); slices beyond the fog are hidden.
- **Abandoned-area rooms** (`dress()` / `libDress()` in `src/levels/chapter_abandoned.js`) get the following dressing, kept clear of every puzzle element:
  - columns and ceiling beams
  - pipes and cable runs
  - hanging wires, vents and broken ceiling
  - a per-area prop palette
  - library models: floor machines, wall fixtures and ceiling hangers
- **Salt mine dressing:**
  - salt formations, ore carts, boulders, debris, stalactite clusters and hanging lights
  - mine track and timber trestles under every cart line
  - salt formations and rock pillars down in the chasms
- **Model library:** `src/assets/library/*.glb`, listed in ASSET_INVENTORY.md.

## Living damage (`src/ambience.js`, `DamageFX`)

| Effect | Where | Notes |
|---|---|---|
| Water drips with ripple rings | Every puddle and leak prop. Random ceiling spots in damp areas, the salt mine included | Pooled drops (10 on Low, 24 otherwise); positional plip |
| Electrical sparks | About half the junction boxes, breaker panels, broken light fixtures and broken panels, and hanging wires | `effects.burst` + positional crackle |
| Structural creaks | Old areas (ruins, deep, shaft, sunken, flooded, salt, foundry, generator, old) every 14–32 s | Positional groan |
| Alarms | Lockdown (finale theme) every 16–24 s; KESTREL's collapse sequence every 2.2 s | Two-tone, positional |
| Flickering lights | Per theme (`flicker`) | |
| Ambient particles | dust, embers, steam or motes per theme | |
| Ceiling collapse | Founders' wing (`Crumble`) and the boss arena collapse | Chunks avoid mechanisms |

Counted over a 30 s scripted run per level (`DamageFX.counts`):
- 14-1 ruins: 14 drops, 6 sparks, 1 creak.
- 18-1 finale: 2 alarms.
- 10-2 generator: 5 sparks.

## Sound

- **Spatial audio:**
  - Every positional effect goes through a WebAudio `PannerNode` (`spatialBus`, `sfxAt`).
  - Looping sources (`loopAt`) are positional too: machine hum, rumble, wind, steam, fans, motors, lasers, bridges, funnels and drips.
  - Levels place `ambient` loops: rumble and drip in every abandoned-area level.
- **Music:** generated live per mood (calm, nostalgic, uneasy, industrial, tense, finale). There are no music files.
- **Voices:** speech synthesis, original lines only (CHARACTER_STATUS.md).

## Not done

- No baked lighting or real-time global illumination. Lighting is a few point lights per room plus hemisphere light, chosen for Chromebook performance.
- Water is static puddles with ripples. There is no flowing-water simulation.
