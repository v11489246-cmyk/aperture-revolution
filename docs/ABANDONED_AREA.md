# The abandoned area (chapters 5–13)

Below the underworks (chapter 4) the deep lift drops into eight more chapters of abandoned facility, and a
bonus chapter, The Tube Network, leads back up to the founders' wing (chapter 14). All content is original.

Source: `src/levels/chapter_abandoned.js`. Test: `tests/solve_abandoned.cjs`. Level-by-level tables (rooms in
order, length): CAMPAIGN_STRUCTURE.md.

## How the levels are built

Each level is a run of **puzzle rooms** ("cells") laid end to end along the level, behind the arrival lift and
ending at the exit lift. A room is entered through the door gap of the previous one, and left through a gap in its
own north wall; when the room has a goal, a door fills that gap. Every room past the first has a checkpoint at its
entrance. Each room is real geometry with working mechanics: nothing is scripted or faked.

| Room | What you do |
|---|---|
| plate | carry the cube onto the plate to open the door |
| pair | two cubes onto two plates (an interlock) |
| climb | apertures low on one wall and high on the other: step in, come out on top of a block wall, walk off the far side (variant: bring the cube on top down to a plate) |
| steam | walk through full-width steam lines between bursts; with a valve, close the always-on line with its switch first |
| crush | pass under full-width presses between strokes |
| laser | set the redirection cube in the beam line, then switch the emitter on; the receiver opens the door (latched) |
| bridge | seat the power cell in the socket to switch on a light bridge across a coolant pit |
| tube | walk into a passenger tube over a coolant pit (variants: blower switch first; through a solid bulkhead) |
| lift | switch on the shuttle platform and ride it over the pit |
| crumble | run a catwalk that falls away under you |
| cargo | post the cube into a cargo tube; it comes out onto the plate behind the sorting door |
| timed | hit the timed switch and sprint for the door |
| express | (tube network) a long winding tube that swings from wall to wall over a long pit |
| relay | (tube network) ride a tube to a concrete island, cross it, ride the next tube over the second pit |

## Chapters

| Ch | Title | Theme | Levels | Length per level | Character |
|---|---|---|---|---|---|
| 5 | The Flooded Galleries | flooded (blue-green) | 8 | 32–56 m | steam and tubes over sumps |
| 6 | Cold Storage | cold (pale blue) | 8 | 37–58 m | presses, timed doors, frost-white light |
| 7 | The Foundry | foundry (orange, embers) | 8 | 32–54 m | press lines and steam |
| 8 | The Overgrowth | overgrown (green) | 8 | 36–59 m | bridges, tubes, collapsing catwalks |
| 9 | The Records Vaults | vaults (amber) | 8 | 36–59 m | lasers, cargo posts, timed gates |
| 10 | The Generator Halls | generator (teal) | 8 | 36–56 m | power switches, shuttles, tubes |
| 11 | The Sunken Arena | sunken (deep blue) | 8 | 36–58 m | mixed, the hardest of the eight |
| 12 | The Great Shaft | shaft (grey) | 8 | 37–58 m | the climb back up (exit lifts go up) |
| 13 | The Tube Network (bonus) | network (brass) | 17 | 432–621 m | 12–16 rooms each, mostly tube lines |

Each chapter has its own theme (fog, light colour, tinted underworks surfaces) and its own prop palette (pumps
and barrels in the galleries, shelving in cold storage, pistons and gears in the foundry, server racks in the
vaults, generators and relay pylons in the generator halls...). Every room also gets the shared dressing: columns,
ceiling beams, strip lights, pipe runs, cables, vines, vents, a broken ceiling panel, and a warning light by its door.

Story: a chapter intro over the chapter card (WREN, EVELYN, foreman Hale's tapes) and a line at the start of every level.

## Tests

`node tests/solve_abandoned.cjs [chapter | level ids]` loads each level and plays it from the arrival lift to the
exit lift with player actions only (walking, sprinting, firing apertures, carrying, dropping, switches, riding tubes
and platforms), room by room, with a solver per room type, on Very Hard. It prints the rooms solved and the health left.

## Performance

Long levels are built whole when they load (about 1.5 s in the test container). To keep them cheap to draw:

- room geometry and static props are merged per material **and per 24 m slice** along the level;
- a slice, or any other object that stays where it was built (machinery, tube ends, doors, plates), is hidden
  while it is entirely beyond the fog's far distance from the camera and from both apertures (each aperture
  shows the view from the other). Beyond the fog everything is drawn as fog colour anyway, so nothing visible
  changes. Anything that moves is never hidden.

Draw calls / triangles at 1280x720 on Low (SwiftShader, `renderer.info`), at the level start and halfway:

| Level | Before slicing and culling | After |
|---|---|---|
| 5-8 Floodgate Control | 101 / 50k, 75 / 61k | 108 / 48k, 91 / 58k |
| 13-1 Central Exchange (472 m) | 244 / 102k, 155 / 93k (at 182 m) | 124 / 50k, 111 / 68k |
| 13-9 The Long Haul (559 m) | 188 / 122k, 148 / 110k (at 250 m) | 55 / 45k, 89 / 61k |
| 13-17 Grand Terminus (621 m) | 269 / 147k, 202 / 126k (at 312 m) | 76 / 49k, 80 / 75k |

Screenshots: `docs/abandoned/` (`node tests/shots_abandoned.cjs`).

## Known limits (honest)

- The levels are composed from the room types above, so rooms of the same type play alike from level to level;
  variety comes from the combinations, sizes, timings and order, not from bespoke set pieces like the underworks.
- No human play-testing; the scripted solves prove each level can be finished, not that it is well paced.
- The tube network levels are long by design; a level is built all at once when it loads (no streaming), which
  takes longer to load than a normal level. Not measured on a real Chromebook.
