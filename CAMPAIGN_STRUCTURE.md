# Campaign Structure

The campaign has 18 chapters of exactly 18 levels, 324 levels in total, plus the five-level bonus chapter The Suction Lines (S-1 to S-5) between chapters 4 and 5. `src/levels/index.js` builds it and throws an error at load time if any chapter does not have exactly 18 levels. Levels x-1 to x-8 are the ones listed below. Levels x-9 to x-18 in every chapter are generated (EXTRA_LEVELS in `src/levels/chapter_abandoned.js`); in chapter 18 they come before the boss, which is 18-18. Saves from before the change (format v6) are moved to the new numbering (settings.js V6_TO_V7). (The 17-level Tube Network bonus chapter was removed at the owner's request.)

Each chapter follows the same role pattern:

| Slot | Role |
|---|---|
| 1 | Introduction |
| 2 | New mechanic |
| 3 | Combine mechanics |
| 4 | Larger chamber |
| 5 | Advanced (new area) |
| 6 | Multi-stage |
| 7 | Difficult |
| 8 | Chapter finale (in chapter 18, the final boss) |

Chapters 5–13 (the abandoned area and salt mine, built from puzzle rooms) and 14–17 (the founders' wing) use the slots more loosely: each one introduces its gel in slot 1 and ends on a multi-stage finale.

**Level ids.** Ids have the form `chapter-slot`, for example `2-4`. Levels carried over from the original 15-chamber campaign keep their old id as `legacyId`, so tests can load them as `T.load('L2-1')`.

**Save format.** Progress is stored in save format v6 (`src/settings.js`):
- the current chapter and slot
- the highest unlocked level
- a list of completed levels
- secrets and archive logs

Older saves (v1-v5) are migrated automatically: v3 inserted the underworks (+8 from index 24), v4 inserted chapters 5-13 (+81 from index 32), v5 inserted the salt mine as chapter 12 (+8 from index 88), v6 removes the tube network (progress inside it moves to the start of the founders' wing; later levels −17).

**Chapter select.** For each chapter it shows:
- the chapter name and description
- 8 slots, each marked completed, unlocked or locked
- chapter progress
- overall campaign percentage

Any unlocked level can be replayed.

**Status key.**
- *Playable* means the level loads and has been completed start to finish by a scripted solve.
- *Test* names the file that drives it.

All suites run against `npx vite preview --port 4173`; see the README.

## Chapter 1: Reactivation (old wing, damaged labs)

*Wake up in the abandoned testing wing. KESTREL, a very confident expedition core, has a plan. Learn the rig, cubes, plates, momentum and sentries.*

| Id | Name | Role | Objective | Mechanics | Story | Status | Test |
|---|---|---|---|---|---|---|---|
| 1-1 | Awakening | Intro | Walk through fixed apertures to the exit (no device yet) | Fixed portals | KESTREL wakes you, introduces itself (friendly, boastful) | Playable | logic, trav |
| 1-2 | Upper Landing | New mechanic | Take the Displacement Rig from its pedestal, get a cube onto the plate, reach the upper exit | Device pedestal, placing portals, cube, floor plate | KESTREL explains the plan to reach the relay | Playable | logic, edge, trav |
| 1-3 | Timed Passage | Combine | Beat a timed door with a pedestal switch and portals | Timed switch, door | First archive log; secret room | Playable | solve_new |
| 1-4 | Proving Hall | Larger chamber | Two plates, two cubes: one on a raised gallery, one in a roofless glass room | Portals over height, carrying across rooms | KESTREL boasts about its "proving" days | Playable | solve_levels |
| 1-5 | Momentum | Advanced | Fling across a hazard gap | Momentum fling | New area: damaged labs | Playable | trav, weapon |
| 1-6 | Lift Shaft | Multi-stage | Latch a moving lift on with two plates, ride up | Latch logic, moving platform, cube | Log, secret | Playable | solve_new |
| 1-7 | Sentry Gallery | Difficult | Get past two sentries | Sentries (knock over, carry) | KESTREL is scared of sentries | Playable | solve_new |
| 1-8 | The Shortcut | Finale | Drop past a hazard, disable a sentry by hand, hit the gate switch | Fling from height, sentry, switch | KESTREL takes a "shortcut" and is embarrassed | Playable | solve_levels |

## Chapter 2: Currents (test track, maintenance, undercroft)

*Lasers, hard-light bridges, gravity conduits and energy orbs. KESTREL keeps drawing power from the walls, and the Directorate keeps warning you about it.*

| Id | Name | Role | Objective | Mechanics | Story | Status | Test |
|---|---|---|---|---|---|---|---|
| 2-1 | Redirection | Intro | Aim a redirection cube into a receiver | Laser, redirection cube, receiver | Directorate warns about KESTREL | Playable | logic |
| 2-2 | Hard Light | New mechanic | Cross a hazard on a hard-light bridge, carry a cube to the plate | Bridge through portals | | Playable | solve_new |
| 2-3 | Prism Lab | Combine | Bridge to an island, redirect the laser | Bridge, redirection cube, pits | | Playable | solve_new |
| 2-4 | Light Foundry | Larger chamber | Two receivers (AND) power a bridge; one beam is routed through portals | Two lasers, cube, portal-routed beam, AND gate, bridge | | Playable | solve_levels |
| 2-5 | Conduit | Advanced | Ride a gravity conduit over a pit with a cube | Gravity conduit | New area: maintenance; meet PELL | Playable | solve_new |
| 2-6 | Power Cell | Multi-stage | Catch an orb to open the cell store, seat the cell | Orb, catcher, power cell, socket | Log, secret | Playable | solve_new |
| 2-7 | Undercroft | Difficult | Conduit plus plate plus orb catcher (AND) | Conduit, switch, cube, orb, AND gate | | Playable | solve_new |
| 2-8 | Crosscurrent | Finale | Power the conduit by laser, flip it with a switch, ride it backwards | Laser through portals, delay/latch/NOT/XOR logic, reversible conduit | KESTREL's power drain gets obvious | Playable | solve_levels |

## Chapter 3: The Relay (experimental annex, Directorate core)

*Climb to the surface relay. Launch pads, logic halls and the Directorate core. Then plug KESTREL in, find out what it really wanted, and free the core it locked away.*

| Id | Name | Role | Objective | Mechanics | Story | Status | Test |
|---|---|---|---|---|---|---|---|
| 3-1 | Calibration Annex | Intro | Orb to a catcher across a pit, past a sentry, on a moving platform | Orb, catcher, sentry, platform | | Playable | logic |
| 3-2 | Launch Pads | New mechanic | Launch-pad arc into an aperture to reach a high ledge | Launch pads (ballistic arc from the actual take-off point) | | Playable | solve_levels |
| 3-3 | The Relay | Combine | Laser, bridge and redirection to open the relay | Laser, bridge, redirection cube | Log, secret | Playable | logic |
| 3-4 | Skyworks | Larger chamber | Carry a redirection cube through a launch, then set the beam to power a bridge | Launch pad while carrying, laser, bridge | | Playable | solve_levels |
| 3-5 | Logic Hall | Advanced | The orb only runs while the receiver is dark: catch the orb first, then light the receiver | NOT gate, latch, orb, laser, redirection cube | KESTREL turns suspicious | Playable | solve_levels |
| 3-6 | Directorate Core | Multi-stage | EVELYN tries to kill you: her head follows you and she fires bolts from her eye. Send her bolts back through apertures to knock her ten backup cores loose and burn them in the incinerator; light three pylons (laser, orb, cell) to open the shield; seat KESTREL in the cradle; cross the trap room (crushers, acid, a sentry) and press the override to run the swap | Bolt redirection, core carry, incinerator, everything so far, crushers, sentry | **Core swap**: KESTREL replaces EVELYN in its ceiling arm, the Directorate ends up as a small screen on your gun, and KESTREL drops your lift down the shaft | Playable | solve_new (`5-3`) |
| 3-7 | The Breach | Difficult | You land in the founders' wing after the lift falls. KESTREL's rebuilt chamber: sentries, a purge field, an orb, a conduit, a slamming door | Sentries, purge field, orb, conduit, switch | Hostile KESTREL behind glass; PELL helps you | Playable | solve_levels |
| 3-8 | Archive Vault | Finale | Laser into the north receiver with the redirection cube AND the high-shelf cube on the plate blows WREN's vault open | Walk-in aperture climb, laser + redirection cube, plate, AND/latch logic, breach plug | **WREN** (blue-eyed archive core) is freed and joins you | Playable | solve_levels |

**Arrival corridors.** The arrival crusher gauntlets (pistons between the lift and the lab door) have been removed from every chapter; levels start without them. Crushers inside the labs (3-6, 4-5, 7-4 and the founders' wing traps) are unchanged.



## Chapter 4: The Underworks (abandoned service levels)

*WREN's route out of the Annex goes down first: through the service levels, offices and test tracks under it, sealed decades ago. Raw concrete, rust, standing water, failing strip lights, machinery heard through the walls (theme `deep`). New here: pneumatic tubes, steam jets with valves, lifts that ride down. Full notes and screenshots: docs/UNDERWORKS.md.*

| Id | Name | Area | Objective | Mechanics | Status | Test |
|---|---|---|---|---|---|---|
| 4-1 | Lift Graveyard | Entrance / lift complex | Walk-in aperture up to the balcony for the cube; cube on the plate powers the freight lift to the exit ledge | Walk-in portals, cube, plate, moving platform | Playable | solve_deep |
| 4-2 | First Tests | Early test facility | Crawl through a vent into the locked storeroom, open it from the switch inside, carry the cube up through apertures to the ledge plate | Crouch, toggle switch, door, portals with a cube | Playable | solve_deep |
| 4-3 | Observation Deck | Offices / observation | Bring the redirection cube from the east office, power the emitter in the west office, turn the beam into the north office receiver | Laser through three rooms, redirection cube, latch, hidden store | Playable | solve_deep |
| 4-4 | Service Ducts | Maintenance corridors | Carry the energy cell past two timed steam lines, close the valve on the third, cross the condemned grating, seat the cell | Steam jets, valve, falling floor, power cell and socket | Playable | solve_deep |
| 4-5 | Condemned Chambers | Abandoned test chamber | No floor: drop from the balcony into a floor aperture and fling out of the tilted panel over the coolant, then cross the last grating | Momentum fling, falling floor | Playable | solve_deep |
| 4-6 | Damaged Labs | Damaged labs / deep works | Seat the cell to power the bridge projector, bend the bridge across with apertures, cube to the plate, time the press | Power cell, hard-light bridge through portals, plate, crusher | Playable | solve_deep |
| 4-7 | Pneumatic Exchange | Pneumatic transport | Ride the passenger tube to the sorting office, start the cargo pump, post both cubes by cargo tube onto the far plates, ride the crossing tube | Passenger and cargo tubes, toggle switch, two plates, multi-room | Playable | solve_deep |
| 4-8 | The Test Track | Testing tracks / final area | Start the track car, ride it over the pit with the cube, power the shaft lift, ride it 12 m down, time two steam lines to the deep lift | Moving platforms (car and lift), plate, steam jets, lift down | Playable | solve_deep |

## Chapters 5–13: the abandoned area

*Below the underworks, nine chapters of abandoned facility, the salt mine among them. Each level is a run of puzzle rooms laid end to end behind the arrival lift (src/levels/chapter_abandoned.js). Every level is hardened on top of its written room list: tighter timing in every room (steam and presses cycle faster and vent longer, shuttles wait less, timed doors leave under a second to spare) and extra rooms before the last one (two in chapters 5–7, three in 8–10, four in 11–13) drawn from staggered press lines, three-jet steam runs, long collapsing walkways, long timed sprints, cube carries off portal-climb walls, two-cube interlocks, laser routing and long shuttle crossings. Levels run 55–166 m. Every room is real geometry with working mechanics, checkpointed at its door; every level is played from the lift to the exit lift by tests/solve_abandoned.cjs on Very Hard.*

## Chapter 5: The Flooded Galleries

*Pump rooms and galleries under the underworks, half full of water. Theme `flooded`.*

| Id | Name | Rooms (in order) | Length | Status | Test |
|---|---|---|---|---|---|
| 5-1 | Wet Intake | cube to plate, steam jets (valve) ×2, two cubes, two plates, steam jets ×1 | 57 m | Playable | solve_abandoned |
| 5-2 | Pump Room Nine | passenger tube, shuttle platform, crumbling salt ledges, cube to plate | 82 m | Playable | solve_abandoned |
| 5-3 | Overflow Channel | power cell + light bridge, collapsing catwalk, portal climb (carry cube), steam jets ×2 | 70 m | Playable | solve_abandoned |
| 5-4 | Silt Gallery | two cubes, two plates, laser + redirection cube, steam jets ×3, collapsing catwalk | 64 m | Playable | solve_abandoned |
| 5-5 | Sluice Gate | portal climb, timed door, presses ×4, timed door | 80 m | Playable | solve_abandoned |
| 5-6 | Drowned Offices | cargo tube post, two cubes, two plates, presses ×3, steam jets (valve) ×1 | 60 m | Playable | solve_abandoned |
| 5-7 | Turbine Well | shuttle platform, presses ×1, crumbling salt ledges, steam jets (valve) ×2, cube to plate | 83 m | Playable | solve_abandoned |
| 5-8 | Floodgate Control | portal climb (carry cube), passenger tube (power switch), portal climb (carry cube), shuttle platform, steam jets ×2 | 94 m | Playable | solve_abandoned |

## Chapter 6: Cold Storage

*Failed freezers, ice presses and timed doors. Theme `cold`.*

| Id | Name | Rooms (in order) | Length | Status | Test |
|---|---|---|---|---|---|
| 6-1 | Freezer Lobby | timed door, steam jets ×3, collapsing catwalk, cube to plate | 66 m | Playable | solve_abandoned |
| 6-2 | Sample Racks | laser + redirection cube, presses ×4, laser + redirection cube, presses ×2 | 67 m | Playable | solve_abandoned |
| 6-3 | Thaw Line | steam jets ×3, presses ×3, timed door, power cell + light bridge | 72 m | Playable | solve_abandoned |
| 6-4 | Cold Room Twelve | two cubes, two plates, steam jets (valve) ×2, two cubes, two plates, timed door | 67 m | Playable | solve_abandoned |
| 6-5 | Frost Shaft | portal climb, shuttle platform, crumbling salt ledges, shuttle platform | 88 m | Playable | solve_abandoned |
| 6-6 | Specimen Vault | cargo tube post, collapsing catwalk, portal climb (carry cube), laser + redirection cube | 72 m | Playable | solve_abandoned |
| 6-7 | Compressor Hall | presses ×2, collapsing catwalk, laser + redirection cube, steam jets ×3, cube to plate | 76 m | Playable | solve_abandoned |
| 6-8 | Deep Freeze | passenger tube (power switch), steam jets (valve) ×1, timed door, presses ×4, timed door | 94 m | Playable | solve_abandoned |

## Chapter 7: The Foundry

*Where cube shells were cast. The presses never stopped. Theme `foundry`.*

| Id | Name | Rooms (in order) | Length | Status | Test |
|---|---|---|---|---|---|
| 7-1 | Slag Run | presses ×1, two cubes, two plates, presses ×3, cube to plate | 56 m | Playable | solve_abandoned |
| 7-2 | Casting Floor | steam jets ×2, crumbling salt ledges, steam jets (valve) ×2, presses ×2 | 63 m | Playable | solve_abandoned |
| 7-3 | Mould Store | two cubes, two plates, portal climb (carry cube), shuttle platform, power cell + light bridge | 79 m | Playable | solve_abandoned |
| 7-4 | Crucible Lift | shuttle platform, steam jets ×3, collapsing catwalk, portal climb | 74 m | Playable | solve_abandoned |
| 7-5 | Quench Tanks | passenger tube, steam jets (valve) ×1, presses ×4, laser + redirection cube, cube to plate | 82 m | Playable | solve_abandoned |
| 7-6 | Press Line | presses ×3, timed door, presses ×4, timed door | 74 m | Playable | solve_abandoned |
| 7-7 | Pattern Shop | laser + redirection cube, steam jets (valve) ×2, two cubes, two plates, cargo tube post | 65 m | Playable | solve_abandoned |
| 7-8 | Blast Furnace | portal climb (carry cube), presses ×2, shuttle platform, crumbling salt ledges, collapsing catwalk | 96 m | Playable | solve_abandoned |

## Chapter 8: The Overgrowth

*Hydroponics that kept growing after everyone left. Theme `overgrown`.*

| Id | Name | Rooms (in order) | Length | Status | Test |
|---|---|---|---|---|---|
| 8-1 | Root Cellar | power cell + light bridge, collapsing catwalk, portal climb (carry cube), shuttle platform, cube to plate | 97 m | Playable | solve_abandoned |
| 8-2 | Trellis Hall | portal climb, laser + redirection cube, steam jets ×3, collapsing catwalk, steam jets ×1 | 82 m | Playable | solve_abandoned |
| 8-3 | Seed Bank | cargo tube post, timed door, presses ×4, laser + redirection cube, collapsing catwalk | 92 m | Playable | solve_abandoned |
| 8-4 | Canopy Walk | shuttle platform, two cubes, two plates, presses ×3, timed door, passenger tube | 94 m | Playable | solve_abandoned |
| 8-5 | Fungus Lab | laser + redirection cube, crumbling salt ledges, steam jets (valve) ×2, two cubes, two plates, steam jets ×2 | 83 m | Playable | solve_abandoned |
| 8-6 | Greenhouse Four | two cubes, two plates, portal climb (carry cube), shuttle platform, crumbling salt ledges, portal climb | 102 m | Playable | solve_abandoned |
| 8-7 | Pollen Ducts | steam jets (valve) ×1, passenger tube (power switch), steam jets ×3, collapsing catwalk, portal climb (carry cube), cube to plate | 99 m | Playable | solve_abandoned |
| 8-8 | The Wild Atrium | collapsing catwalk, power cell + light bridge, presses ×4, laser + redirection cube, steam jets ×3, portal climb (carry cube) | 104 m | Playable | solve_abandoned |

## Chapter 9: The Records Vaults

*Every old test on paper, behind beams and sorting tubes. Theme `vaults`.*

| Id | Name | Rooms (in order) | Length | Status | Test |
|---|---|---|---|---|---|
| 9-1 | Index Room | laser + redirection cube, presses ×3, timed door, presses ×4, cube to plate | 88 m | Playable | solve_abandoned |
| 9-2 | Card Catalogue | cargo tube post, steam jets (valve) ×2, two cubes, two plates, presses ×3, timed door | 79 m | Playable | solve_abandoned |
| 9-3 | Microfilm Stacks | presses ×2, shuttle platform, crumbling salt ledges, steam jets (valve) ×2, laser + redirection cube | 94 m | Playable | solve_abandoned |
| 9-4 | Sorting Office | passenger tube, collapsing catwalk, portal climb (carry cube), shuttle platform, cargo tube post | 100 m | Playable | solve_abandoned |
| 9-5 | Restricted Files | two cubes, two plates, laser + redirection cube, steam jets ×3, collapsing catwalk, steam jets ×2 | 82 m | Playable | solve_abandoned |
| 9-6 | Archive Lift | shuttle platform, timed door, presses ×4, laser + redirection cube, laser + redirection cube | 98 m | Playable | solve_abandoned |
| 9-7 | Shredder Hall | presses ×2, collapsing catwalk, two cubes, two plates, presses ×3, timed door, timed door | 99 m | Playable | solve_abandoned |
| 9-8 | Hale's Office | portal climb (carry cube), laser + redirection cube, crumbling salt ledges, steam jets (valve) ×2, two cubes, two plates, power cell + light bridge | 107 m | Playable | solve_abandoned |

## Chapter 10: The Generator Halls

*Switchgear, turbines and the main breaker. Theme `generator`.*

| Id | Name | Rooms (in order) | Length | Status | Test |
|---|---|---|---|---|---|
| 10-1 | Switchgear | shuttle platform, portal climb (carry cube), shuttle platform, crumbling salt ledges, cube to plate | 102 m | Playable | solve_abandoned |
| 10-2 | Busbar Gallery | passenger tube (power switch), steam jets ×3, collapsing catwalk, portal climb (carry cube), laser + redirection cube | 88 m | Playable | solve_abandoned |
| 10-3 | Cooling Loop | steam jets ×3, presses ×4, laser + redirection cube, steam jets ×3, shuttle platform | 87 m | Playable | solve_abandoned |
| 10-4 | Turbine Floor | presses ×2, timed door, presses ×4, laser + redirection cube, two cubes, two plates | 90 m | Playable | solve_abandoned |
| 10-5 | Capacitor Bank | power cell + light bridge, steam jets (valve) ×2, two cubes, two plates, presses ×3, timed door | 82 m | Playable | solve_abandoned |
| 10-6 | Relay Room | portal climb, shuttle platform, crumbling salt ledges, steam jets (valve) ×2, cargo tube post | 99 m | Playable | solve_abandoned |
| 10-7 | Dynamo Pit | shuttle platform, collapsing catwalk, portal climb (carry cube), shuttle platform, crumbling salt ledges, steam jets (valve) ×1 | 117 m | Playable | solve_abandoned |
| 10-8 | Main Breaker | passenger tube (power switch), laser + redirection cube, steam jets ×3, collapsing catwalk, portal climb (carry cube), presses ×2 | 101 m | Playable | solve_abandoned |

## Chapter 11: The Sunken Arena

*The demonstration arena, flooded on purpose. Theme `sunken`.*

| Id | Name | Rooms (in order) | Length | Status | Test |
|---|---|---|---|---|---|
| 11-1 | Spectator Ramp | collapsing catwalk, timed door, presses ×4, laser + redirection cube, steam jets ×3, cube to plate | 105 m | Playable | solve_abandoned |
| 11-2 | Flooded Stalls | power cell + light bridge, two cubes, two plates, presses ×3, timed door, presses ×4, passenger tube | 110 m | Playable | solve_abandoned |
| 11-3 | Broadcast Booth | laser + redirection cube, crumbling salt ledges, steam jets (valve) ×2, two cubes, two plates, presses ×3, timed door | 104 m | Playable | solve_abandoned |
| 11-4 | Arena Floor | shuttle platform, portal climb (carry cube), shuttle platform, crumbling salt ledges, steam jets (valve) ×2, two cubes, two plates | 120 m | Playable | solve_abandoned |
| 11-5 | Scoreboard Gantry | portal climb, steam jets ×3, collapsing catwalk, portal climb (carry cube), shuttle platform, presses ×2 | 111 m | Playable | solve_abandoned |
| 11-6 | Green Room | cargo tube post, presses ×4, laser + redirection cube, steam jets ×3, collapsing catwalk, steam jets ×2 | 101 m | Playable | solve_abandoned |
| 11-7 | Undercroft | passenger tube (power switch), collapsing catwalk, presses ×3, timed door, presses ×4, laser + redirection cube, laser + redirection cube | 127 m | Playable | solve_abandoned |
| 11-8 | Grand Finale Stage | portal climb (carry cube), shuttle platform, steam jets (valve) ×2, two cubes, two plates, presses ×3, timed door, steam jets (valve) ×1 | 122 m | Playable | solve_abandoned |

## Chapter 12: The Salt Mine

*Storage caverns the founders cut into the rock salt under the arena: banded pink-white salt walls, ore carts on trestle track, hoist cages up sheer salt faces, crumbling salt ledges, stalactites and salt formations. Theme `salt`. Three new room types: the ore cart (runs only while a cube sits on the loading-bay plate; ride it over the chasm), the hoist cage (switch on the winder, ride up a 4.5-5 m face, cross the top and drop down; in two levels you carry a cube up with you for the far plate) and staggered salt ledges that give way under you.*


| Id | Name | Rooms (in order) | Length | Status | Test |
|---|---|---|---|---|---|
| 12-1 | Mine Head | cube to plate, shuttle platform, crumbling salt ledges, steam jets (valve) ×2, two cubes, two plates, ore cart (cube on bay plate) | 122 m | Playable | solve_abandoned |
| 12-2 | Hoist Station | hoist cage, collapsing catwalk, portal climb (carry cube), shuttle platform, crumbling salt ledges, crumbling salt ledges | 123 m | Playable | solve_abandoned |
| 12-3 | Crystal Gallery | ore cart (cube on bay plate), laser + redirection cube, steam jets ×3, collapsing catwalk, portal climb (carry cube), shuttle platform, crumbling salt ledges | 143 m | Playable | solve_abandoned |
| 12-4 | Brine Pumps | steam jets ×2, hoist cage (carry cube), timed door, presses ×4, laser + redirection cube, steam jets ×3, ore cart (cube on bay plate) | 133 m | Playable | solve_abandoned |
| 12-5 | Collapsed Drift | crumbling salt ledges, presses ×2, two cubes, two plates, presses ×3, timed door, presses ×4, portal climb | 125 m | Playable | solve_abandoned |
| 12-6 | Storage Caverns | cargo tube post, hoist cage (carry cube), crumbling salt ledges, steam jets (valve) ×2, two cubes, two plates, presses ×3, power cell + light bridge | 121 m | Playable | solve_abandoned |
| 12-7 | The Deep Seam | ore cart (cube on bay plate), crumbling salt ledges, portal climb (carry cube), shuttle platform, crumbling salt ledges, steam jets (valve) ×2, timed door | 152 m | Playable | solve_abandoned |
| 12-8 | Salt Cathedral | hoist cage, ore cart (cube on bay plate), crumbling salt ledges, steam jets ×3, collapsing catwalk, portal climb (carry cube), shuttle platform, laser + redirection cube | 166 m | Playable | solve_abandoned |

## Chapter 13: The Great Shaft

*The climb back up to the founders' wing. Theme `shaft`.*

| Id | Name | Rooms (in order) | Length | Status | Test |
|---|---|---|---|---|---|
| 13-1 | Shaft Foot | cube to plate, presses ×4, laser + redirection cube, steam jets ×3, collapsing catwalk, shuttle platform | 107 m | Playable | solve_abandoned |
| 13-2 | Ring Gallery One | portal climb, presses ×3, timed door, presses ×4, laser + redirection cube, steam jets ×2 | 107 m | Playable | solve_abandoned |
| 13-3 | Counterweight Room | presses ×2, steam jets (valve) ×2, two cubes, two plates, presses ×3, timed door, power cell + light bridge | 101 m | Playable | solve_abandoned |
| 13-4 | Ring Gallery Two | passenger tube (power switch), shuttle platform, crumbling salt ledges, steam jets (valve) ×2, two cubes, two plates, two cubes, two plates | 116 m | Playable | solve_abandoned |
| 13-5 | Cable Vault | laser + redirection cube, collapsing catwalk, portal climb (carry cube), shuttle platform, crumbling salt ledges, collapsing catwalk | 121 m | Playable | solve_abandoned |
| 13-6 | Ring Gallery Three | cargo tube post, laser + redirection cube, steam jets ×3, collapsing catwalk, portal climb (carry cube), portal climb | 107 m | Playable | solve_abandoned |
| 13-7 | Winding House | shuttle platform, steam jets (valve) ×1, timed door, presses ×4, laser + redirection cube, steam jets ×3, timed door | 127 m | Playable | solve_abandoned |
| 13-8 | Headframe | portal climb (carry cube), presses ×2, two cubes, two plates, presses ×3, timed door, presses ×4, laser + redirection cube | 119 m | Playable | solve_abandoned |

## Chapter 14: Founders' Wing (jump gel)

*KESTREL dropped the lift down the shaft into the first test labs, built long before the Annex. They crumble around you (quakes, falling chunks). Blue jump gel throws you about 3 m up.*

| Id | Name | Objective | Mechanics | Status | Test |
|---|---|---|---|---|---|
| 14-1 | Wreckage | Carry the cube up onto the ledge by bouncing off the gel | Jump gel, cube, plate | Playable | solve_ruins |
| 14-2 | Pipeworks | Bounce to the middle ledge, then route the pipe's gel through apertures to paint it and bounce again | Gel pipe, gel through portals | Playable | solve_ruins |
| 14-3 | Stepping Stones | Bounce stone to stone across acid carrying the cube | Jump gel chain, acid | Playable | solve_ruins |
| 14-4 | Assembly Hall | Two cubes: one via a two-step bounce, one via a walk-in aperture to a pillar | Jump gel, walk-in aperture, two plates | Playable | solve_ruins |
| 14-5 | Crumbling Bridge | Cross the collapsing slabs, bounce up to the exit | Collapsing floor, checkpoint reset | Playable | solve_ruins |
| 14-6 | Signal Tower | Carry the redirection cube up the gel, turn it into the beam; cube on the plate | Jump gel, laser, redirection cube, latch | Playable | solve_ruins |
| 14-7 | Sentry Bounce | Bounce onto the parapet walkway and come down behind two sentries | Jump gel, sentries | Playable | solve_ruins |
| 14-8 | Founders' Atrium | Start the pump, steer its gel up three tiers with apertures, carry the cube to the top | Pump switch, gel routing, cube | Playable | solve_ruins |

## Chapter 15: The Speedworks (run gel)

*Orange run gel: almost no friction and about 17 m/s top speed. Speed survives jumps, bounces and apertures, but bleeds away within metres on bare floor.*

| Id | Name | Objective | Mechanics | Status | Test |
|---|---|---|---|---|---|
| 15-1 | Long Jump | Run-jump a 10 m acid trench (a walking jump reaches 4) | Run gel | Playable | solve_ruins |
| 15-2 | Outrun | A 3 s door, 40 m away | Run gel, timed switch | Playable | solve_ruins |
| 15-3 | High Arc | Orange into blue: fly over the trench onto a high ledge | Run + jump gel | Playable | solve_ruins |
| 15-4 | Paint the Runway | Route the orange pipe through apertures to paint the runway, then jump | Gel pipe, portals, run gel | Playable | solve_ruins |
| 15-5 | Dash and Carry | Run-jump the trench, fetch the cube, jump back with it | Run gel, carrying | Playable | solve_ruins |
| 15-6 | Express Lane | Run into a wall aperture, fly out high on the same wall across the acid | Run gel, portal momentum | Playable | solve_ruins |
| 15-7 | Breakneck | Jump the trench onto a blue pad with the cube and carry the speed up onto the ledge | Run + jump gel, cube | Playable | solve_ruins |
| 15-8 | The Speedworks | Trench, paint the ledge with the blue pipe, timed door | Everything above | Playable | solve_ruins |

## Chapter 16: The Mirror Labs (portal gel)

*Bare-metal labs. Pale silver portal gel makes any solid surface (not glass) take an aperture.*

| Id | Name | Objective | Mechanics | Status | Test |
|---|---|---|---|---|---|
| 16-1 | First Coat | Two pre-painted patches: walk in low, come out on the ledge | Portal gel | Playable | solve_ruins |
| 16-2 | Paint Job | A pipe pours a silver puddle: step into a floor aperture | Gel pipe, floor aperture | Playable | solve_ruins |
| 16-3 | Across the Divide | Switch on a sprayer that silvers the far wall, then walk across through it | Sprayer pipe, switch | Playable | solve_ruins |
| 16-4 | Beam Splitter | Send the laser through two silver patches to a receiver over acid; the bridge comes on | Laser through portals, latch, bridge | Playable | solve_ruins |
| 16-5 | Shelf Life | Puddle aperture up to a shelf for the cube, drop down to the plate | Gel pipe, cube | Playable | solve_ruins |
| 16-6 | Fling Coat | Fall from the balcony into a silver patch, fly out high across the acid | Fling, portal gel | Playable | solve_ruins |
| 16-7 | Silver Backs | Come out of the silver wall behind two sentries | Portal gel, sentries | Playable | solve_ruins |
| 16-8 | The Mirror Gallery | Plate starts the pump; puddle aperture up behind two ledge sentries | Plate, gel pipe, sentries | Playable | solve_ruins |

## Chapter 17: The Long Climb (all three gels)

*Back up to the Annex through the founders' last labs.*

| Id | Name | Objective | Mechanics | Status | Test |
|---|---|---|---|---|---|
| 17-1 | Mixed Coats | Bounce to tier 1, then silver floor to silver wall up to the top | Jump + portal gel | Playable | solve_ruins |
| 17-2 | Coated Express | Express lane with silver patches instead of pale panels | Run + portal gel | Playable | solve_ruins |
| 17-3 | Bounce House | Orange into blue over one trench, keep the speed over the second | Run + jump gel | Playable | solve_ruins |
| 17-4 | Crusher Sprint | Four crushers slam together; run under them as they lift | Run gel, crushers | Playable | solve_ruins |
| 17-5 | Silver Pipeworks | Route blue gel up to a silver ledge face | Jump gel pipe, portal gel | Playable | solve_ruins |
| 17-6 | Long Way Round | 4 s door 40 m away: run west into silver, come out by the door | Run + portal gel, timed switch | Playable | solve_ruins |
| 17-7 | Up and Over | Run, jump onto the blue pad, bounce onto the ledge, silver up to the top | All three gels | Playable | solve_ruins |
| 17-8 | The Long Climb | Bounce, run-jump, then silver floor to silver wall: the way back to the Annex | All three gels | Playable | solve_ruins |

## Chapter 18: Lockdown (KESTREL's sealed Annex)

*KESTREL has sealed the Annex and rides its ceiling rails after you (hostile, taunting). WREN guides you. Each level chains two or three mechanics; PELL hides whenever KESTREL comes near.*

| Id | Name | Role | Objective | Mechanics | Story | Status | Test |
|---|---|---|---|---|---|---|---|
| 18-1 | Lockdown | Intro (hard) | Cube on the plate AND a 3.5 s switch on the high ledge, a sprint from the door past two sentries | Walk-in climb, timed switch, plate, sentries | PELL hides | Playable | solve_levels |
| 18-2 | Coolant | Combine | Climb for the cube, then re-use the same two apertures to send the laser across the pit; the receiver locks the bridge on; carry the cube over | Aperture re-use, laser through portals, latch, bridge over acid, plate | | Playable | solve_levels |
| 18-3 | Orbital | Advanced | One orb launcher, two catchers: lift power, then move an aperture for the exit; sentries at the top | Orb routing ×2, latching catchers, conduit lift, sentries | PELL hides | Playable | solve_levels |
| 18-4 | Twin Plates | Larger chamber | Carry a cube through a launch to the island plate, which powers the second pad; climb for the far cube | Launch pads (one gated by a plate), carrying in flight, walk-in climb, two plates | | Playable | solve_levels |
| 18-5 | Firewall | Advanced | A purge field fills the only gap and drops while the laser lands; route the laser by aperture (the cube is needed on the plate) and keep the beam off your path | Field (`unless` signal), laser through portals, cube carry, sentries | PELL hides | Playable | solve_levels |
| 18-6 | Countdown | Timing | The ferry crosses the acid only while a 9 s switch runs (leaves 2 s after the press); then send the orb back over the pit to the south-wall catcher | Timed switch, delay logic, moving platform (toggle), long orb route | | Playable | solve_levels |
| 18-7 | Gauntlet | Multi-stage | Redirection cube → bridge; orb → conduit lift; 3 s door past two sentries | Laser + redirection, latch, bridge, orb routing, conduit, timed door, sentries | | Playable | solve_levels |
| 18-18 | The Core Chamber | **Final boss** | All-white arena: send KESTREL's own bombs back through portals to stun it, attach 8 corrupted cores to its head; the 8th makes the facility explode, then escape through WREN's hole in the wall | See BOSS_STATUS.md | Boss fight, reboot, escape, ending, credits, post-credits | Playable | solve_levels (`4-8`, `4-8-attacks`: run labels from before the renumbering; loaded by name) |

## Story arc

| Chapter | Beat |
|---|---|
| 1 | KESTREL reactivates you. It is cheerful and boastful and wants to "lead an expedition" to the surface relay. |
| 2 | KESTREL keeps tapping the grid for power. EVELYN warns you, and PELL (maintenance) is nervous of it. |
| 3, levels 1–5 | KESTREL grows impatient and suspicious. |
| 3-6 | EVELYN tries to kill you. You burn her ten backup cores, seat KESTREL in the floor cradle, cross a trap room and press the override. It takes EVELYN's place in the ceiling arm; the Directorate is ejected into a little screen clipped to your gun. KESTREL turns on you and drops your lift down the shaft. |
| 3-7 | You land in the founders' wing, the original labs, falling apart. KESTREL's death-trap chamber is waiting. |
| 3-8 | You free WREN, the archive core KESTREL locked away for keeping a record of it. |
| 4 | The underworks: WREN's service route down through the abandoned levels under the Annex, to the deep lift down. |
| 5–12 | The abandoned area: flooded galleries, cold storage, the foundry, the overgrowth, the records vaults, the generator halls, the sunken arena, then the great shaft back up. Foreman Hale's tapes, WREN and EVELYN talk you through. |
| 13 | The tube network (bonus): seventeen long levels across the old pneumatic transit system, ending at the terminus under the founders' wing. |
| 14–17 | The founders' wing: jump gel, run gel, portal gel, then all three together on the long climb back to the Annex. |
| 18-1 – 19-7 | Lockdown: KESTREL hunts you along its ceiling rails; WREN leads you through the service routes. |
| 18-18 | You fight it. It reboots on emergency power; WREN blows a hole in the arena wall and leads you down a tunnel too narrow for KESTREL's rails. It cannot follow. |
| Ending | EVELYN goes back to its chassis; WREN restores grid control and stays to keep the logs; the surface hatch opens. In the post-credits scene, KESTREL wakes up alone at the end of its rails. |

## Completion

- All 153 levels are playable from start to finish.
- Each level has a scripted solve, or a traversal and logic check, that passes.
- Finishing 18-18 writes `finished: true` to the save, shows the credits, and then runs the post-credits scene.

Scripted solves prove each level *can* be completed. They do not prove it is well paced or that a human will find the solution. Human play-testing has not been done.
