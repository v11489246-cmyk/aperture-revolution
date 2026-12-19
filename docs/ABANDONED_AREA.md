# The abandoned area (chapters 5–13)

Below the underworks (chapter 4) the deep lift drops into nine more chapters of abandoned facility (the salt mine
included); the great shaft climbs back up to the founders' wing (chapter 14). All content is original. The old
17-level Tube Network bonus chapter has been removed.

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
| cart | (salt mine) ride an ore cart along a rail over a brine pit; a variant needs the cube carried onto the bay plate first |
| ledges | (salt mine) cross a run of salt ledges that crumble under you, one after another |
| hoist | (salt mine) call the hoist cage and ride it down and across; the carry variant needs a cube on the cage plate |

## Chapters

| Ch | Title | Theme | Levels | Length per level | Character |
|---|---|---|---|---|---|
| 5 | The Flooded Galleries | flooded (blue-green) | 8 | 57–94 m | steam and tubes over sumps |
| 6 | Cold Storage | cold (pale blue) | 8 | 66–94 m | presses, timed doors, frost-white light |
| 7 | The Foundry | foundry (orange, embers) | 8 | 56–96 m | press lines and steam |
| 8 | The Overgrowth | overgrown (green) | 8 | 82–104 m | bridges, tubes, collapsing catwalks |
| 9 | The Records Vaults | vaults (amber) | 8 | 79–107 m | lasers, cargo posts, timed gates |
| 10 | The Generator Halls | generator (teal) | 8 | 82–117 m | power switches, shuttles, tubes |
| 11 | The Sunken Arena | sunken (deep blue) | 8 | 101–127 m | mixed, four extra rooms per level |
| 12 | The Salt Mine | salt (white, brine) | 8 | 121–166 m | ore carts, salt ledges, hoist cages |
| 13 | The Great Shaft | shaft (grey) | 8 | 101–127 m | the climb back up (exit lifts go up) |

Each chapter has its own theme (fog, light colour, tinted underworks surfaces) and its own prop palette (pumps
and barrels in the galleries, shelving in cold storage, pistons and gears in the foundry, server racks in the
vaults, generators and relay pylons in the generator halls...). Every room also gets the shared dressing: columns,
ceiling beams, strip lights, pipe runs, cables, vines, vents, a broken ceiling panel, and a warning light by its door.

**Hardening.** On top of its hand-written rooms, every level gets extra rooms inserted before its last room: two
in chapters 5–7, three in 8–10, four in 11–13. They are drawn from staggered press lines (presses 4 m apart),
three-jet steam runs, long collapsing walkways, long timed sprints, a cube carried down off a climb wall, two-cube
plate pairs, laser routing and long shuttle crossings. Every room is also tightened: steam and presses cycle 15%
faster and steam vents longer, shuttles, carts and hoists wait a quarter less, catwalks fall sooner, and timed
doors give a flat-out sprint under a second to spare.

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

(The other rows measured Tube Network levels, which have been removed. The hardened levels are 55–166 m, well under
those 600 m levels.)

Screenshots: `docs/abandoned/` (`node tests/shots_abandoned.cjs`).

## Known limits (honest)

- The levels are composed from the room types above, so rooms of the same type play alike from level to level;
  variety comes from the combinations, sizes, timings and order, not from bespoke set pieces like the underworks.
- No human play-testing; the scripted solves prove each level can be finished, not that it is well paced.
- A level is built all at once when it loads (no streaming). Load times have not been measured on a real Chromebook.
