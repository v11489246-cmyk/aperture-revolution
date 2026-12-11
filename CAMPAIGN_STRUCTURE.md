# Campaign Structure

The campaign has 9 chapters of exactly 8 levels each, 72 levels in total. `src/levels/index.js` builds it and throws an error at load time if any chapter does not have exactly 8 levels.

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
| 8 | Chapter finale (in chapter 9, the final boss) |

Chapters 5–8 (the founders' wing) use the slots more loosely: each one introduces its gel in slot 1 and ends on a multi-stage finale.

**Level ids.** Ids have the form `chapter-slot`, for example `2-4`. Levels carried over from the original 15-chamber campaign keep their old id as `legacyId`, so tests can load them as `T.load('L2-1')`.

**Save format.** Progress is stored in save format v2 (`src/settings.js`):
- the current chapter and slot
- the highest unlocked level
- a list of completed levels
- secrets and archive logs

Old v1 saves are migrated automatically.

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
| 3-6 | Directorate Core | Multi-stage | Three pylons (laser, orb, cell); cross the trap room (crushers, acid, a sentry) to the override switch; carry KESTREL to the cradle in the floor | Everything so far, crushers, sentry, core carrying | **Core swap**: KESTREL replaces EVELYN in its ceiling arm, the Directorate ends up as a small screen on your gun, and KESTREL drops your lift down the shaft | Playable | solve_new (`5-3`) |
| 3-7 | The Breach | Difficult | You land in the founders' wing after the lift falls. KESTREL's rebuilt chamber: sentries, a purge field, an orb, a conduit, a slamming door | Sentries, purge field, orb, conduit, switch | Hostile KESTREL behind glass; PELL helps you | Playable | solve_levels |
| 3-8 | Archive Vault | Finale | Laser into the north receiver with the redirection cube AND the high-shelf cube on the plate blows WREN's vault open | Walk-in aperture climb, laser + redirection cube, plate, AND/latch logic, breach plug | **WREN** (blue-eyed archive core) is freed and joins you | Playable | solve_levels |

**Arrival gauntlets in the other chapters.** Chapter 1 from 1-6 and all of chapter 2 have one arrival crusher (3.6 s and 3.2 s cycles). Chapter 3 (except the 3-6 trap room) and chapter 9 (except the boss arena) have two, out of step (3.0 s and 2.4 s). The underworks have one from 4-3 on (3.4 s).

**Arrival gauntlets (chapters 5–8).** Every founders' wing level starts with hydraulic crushers spanning the arrival corridor between the lift and the lab door. Chapter 5 has one (3.2 s cycle). Chapters 6, 7 and 8 have two, out of step, with a 1.1 m gap between them to wait in (cycles 2.6 s, 3.0 s and 2.2 s). Being under one when it slams kills you; you respawn in the lift.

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

## Chapter 5: Founders' Wing (jump gel)

*KESTREL dropped the lift down the shaft into the first test labs, built long before the Annex. They crumble around you (quakes, falling chunks). Blue jump gel throws you about 3 m up.*

| Id | Name | Objective | Mechanics | Status | Test |
|---|---|---|---|---|---|
| 5-1 | Wreckage | Carry the cube up onto the ledge by bouncing off the gel | Jump gel, cube, plate | Playable | solve_ruins |
| 5-2 | Pipeworks | Bounce to the middle ledge, then route the pipe's gel through apertures to paint it and bounce again | Gel pipe, gel through portals | Playable | solve_ruins |
| 5-3 | Stepping Stones | Bounce stone to stone across acid carrying the cube | Jump gel chain, acid | Playable | solve_ruins |
| 5-4 | Assembly Hall | Two cubes: one via a two-step bounce, one via a walk-in aperture to a pillar | Jump gel, walk-in aperture, two plates | Playable | solve_ruins |
| 5-5 | Crumbling Bridge | Cross the collapsing slabs, bounce up to the exit | Collapsing floor, checkpoint reset | Playable | solve_ruins |
| 5-6 | Signal Tower | Carry the redirection cube up the gel, turn it into the beam; cube on the plate | Jump gel, laser, redirection cube, latch | Playable | solve_ruins |
| 5-7 | Sentry Bounce | Bounce onto the parapet walkway and come down behind two sentries | Jump gel, sentries | Playable | solve_ruins |
| 5-8 | Founders' Atrium | Start the pump, steer its gel up three tiers with apertures, carry the cube to the top | Pump switch, gel routing, cube | Playable | solve_ruins |

## Chapter 6: The Speedworks (run gel)

*Orange run gel: almost no friction and about 17 m/s top speed. Speed survives jumps, bounces and apertures, but bleeds away within metres on bare floor.*

| Id | Name | Objective | Mechanics | Status | Test |
|---|---|---|---|---|---|
| 6-1 | Long Jump | Run-jump a 10 m acid trench (a walking jump reaches 4) | Run gel | Playable | solve_ruins |
| 6-2 | Outrun | A 3 s door, 40 m away | Run gel, timed switch | Playable | solve_ruins |
| 6-3 | High Arc | Orange into blue: fly over the trench onto a high ledge | Run + jump gel | Playable | solve_ruins |
| 6-4 | Paint the Runway | Route the orange pipe through apertures to paint the runway, then jump | Gel pipe, portals, run gel | Playable | solve_ruins |
| 6-5 | Dash and Carry | Run-jump the trench, fetch the cube, jump back with it | Run gel, carrying | Playable | solve_ruins |
| 6-6 | Express Lane | Run into a wall aperture, fly out high on the same wall across the acid | Run gel, portal momentum | Playable | solve_ruins |
| 6-7 | Breakneck | Jump the trench onto a blue pad with the cube and carry the speed up onto the ledge | Run + jump gel, cube | Playable | solve_ruins |
| 6-8 | The Speedworks | Trench, paint the ledge with the blue pipe, timed door | Everything above | Playable | solve_ruins |

## Chapter 7: The Mirror Labs (portal gel)

*Bare-metal labs. Pale silver portal gel makes any solid surface (not glass) take an aperture.*

| Id | Name | Objective | Mechanics | Status | Test |
|---|---|---|---|---|---|
| 7-1 | First Coat | Two pre-painted patches: walk in low, come out on the ledge | Portal gel | Playable | solve_ruins |
| 7-2 | Paint Job | A pipe pours a silver puddle: step into a floor aperture | Gel pipe, floor aperture | Playable | solve_ruins |
| 7-3 | Across the Divide | Switch on a sprayer that silvers the far wall, then walk across through it | Sprayer pipe, switch | Playable | solve_ruins |
| 7-4 | Beam Splitter | Send the laser through two silver patches to a receiver over acid; the bridge comes on | Laser through portals, latch, bridge | Playable | solve_ruins |
| 7-5 | Shelf Life | Puddle aperture up to a shelf for the cube, drop down to the plate | Gel pipe, cube | Playable | solve_ruins |
| 7-6 | Fling Coat | Fall from the balcony into a silver patch, fly out high across the acid | Fling, portal gel | Playable | solve_ruins |
| 7-7 | Silver Backs | Come out of the silver wall behind two sentries | Portal gel, sentries | Playable | solve_ruins |
| 7-8 | The Mirror Gallery | Plate starts the pump; puddle aperture up behind two ledge sentries | Plate, gel pipe, sentries | Playable | solve_ruins |

## Chapter 8: The Long Climb (all three gels)

*Back up to the Annex through the founders' last labs.*

| Id | Name | Objective | Mechanics | Status | Test |
|---|---|---|---|---|---|
| 8-1 | Mixed Coats | Bounce to tier 1, then silver floor to silver wall up to the top | Jump + portal gel | Playable | solve_ruins |
| 8-2 | Coated Express | Express lane with silver patches instead of pale panels | Run + portal gel | Playable | solve_ruins |
| 8-3 | Bounce House | Orange into blue over one trench, keep the speed over the second | Run + jump gel | Playable | solve_ruins |
| 8-4 | Crusher Sprint | Four crushers slam together; run under them as they lift | Run gel, crushers | Playable | solve_ruins |
| 8-5 | Silver Pipeworks | Route blue gel up to a silver ledge face | Jump gel pipe, portal gel | Playable | solve_ruins |
| 8-6 | Long Way Round | 4 s door 40 m away: run west into silver, come out by the door | Run + portal gel, timed switch | Playable | solve_ruins |
| 8-7 | Up and Over | Run, jump onto the blue pad, bounce onto the ledge, silver up to the top | All three gels | Playable | solve_ruins |
| 8-8 | The Long Climb | Bounce, run-jump, then silver floor to silver wall: the way back to the Annex | All three gels | Playable | solve_ruins |

## Chapter 9: Lockdown (KESTREL's sealed Annex)

*KESTREL has sealed the Annex and rides its ceiling rails after you (hostile, taunting). WREN guides you. Each level chains two or three mechanics; PELL hides whenever KESTREL comes near.*

| Id | Name | Role | Objective | Mechanics | Story | Status | Test |
|---|---|---|---|---|---|---|---|
| 9-1 | Lockdown | Intro (hard) | Cube on the plate AND a 3.5 s switch on the high ledge, a sprint from the door past two sentries | Walk-in climb, timed switch, plate, sentries | PELL hides | Playable | solve_levels |
| 9-2 | Coolant | Combine | Climb for the cube, then re-use the same two apertures to send the laser across the pit; the receiver locks the bridge on; carry the cube over | Aperture re-use, laser through portals, latch, bridge over acid, plate | | Playable | solve_levels |
| 9-3 | Orbital | Advanced | One orb launcher, two catchers: lift power, then move an aperture for the exit; sentries at the top | Orb routing ×2, latching catchers, conduit lift, sentries | PELL hides | Playable | solve_levels |
| 9-4 | Twin Plates | Larger chamber | Carry a cube through a launch to the island plate, which powers the second pad; climb for the far cube | Launch pads (one gated by a plate), carrying in flight, walk-in climb, two plates | | Playable | solve_levels |
| 9-5 | Firewall | Advanced | A purge field fills the only gap and drops while the laser lands; route the laser by aperture (the cube is needed on the plate) and keep the beam off your path | Field (`unless` signal), laser through portals, cube carry, sentries | PELL hides | Playable | solve_levels |
| 9-6 | Countdown | Timing | The ferry crosses the acid only while a 9 s switch runs (leaves 2 s after the press); then send the orb back over the pit to the south-wall catcher | Timed switch, delay logic, moving platform (toggle), long orb route | | Playable | solve_levels |
| 9-7 | Gauntlet | Multi-stage | Redirection cube → bridge; orb → conduit lift; 3 s door past two sentries | Laser + redirection, latch, bridge, orb routing, conduit, timed door, sentries | | Playable | solve_levels |
| 9-8 | The Core Chamber | **Final boss** | Overload KESTREL's four struts with portal puzzles, seat the cell, then escape through WREN's hole in the wall | See BOSS_STATUS.md | Boss fight, reboot, escape, ending, credits, post-credits | Playable | solve_levels (`4-8`, `4-8-attacks`: run labels from before the renumbering; loaded by name) |

## Story arc

| Chapter | Beat |
|---|---|
| 1 | KESTREL reactivates you. It is cheerful and boastful and wants to "lead an expedition" to the surface relay. |
| 2 | KESTREL keeps tapping the grid for power. EVELYN warns you, and PELL (maintenance) is nervous of it. |
| 3, levels 1–5 | KESTREL grows impatient and suspicious. |
| 3-6 | You cross a trap room, hit the override and put KESTREL into the floor cradle. It takes EVELYN's place in the ceiling arm; the Directorate is ejected into a little screen clipped to your gun. KESTREL turns on you and drops your lift down the shaft. |
| 3-7 | You land in the founders' wing, the original labs, falling apart. KESTREL's death-trap chamber is waiting. |
| 3-8 | You free WREN, the archive core KESTREL locked away for keeping a record of it. |
| 4 | The underworks: WREN's service route down through the abandoned levels under the Annex, to the deep lift. |
| 5–8 | The founders' wing: jump gel, run gel, portal gel, then all three together on the long climb back to the Annex. |
| 9-1 – 9-7 | Lockdown: KESTREL hunts you along its ceiling rails; WREN leads you through the service routes. |
| 9-8 | You fight it. It reboots on emergency power; WREN blows a hole in the arena wall and leads you down a tunnel too narrow for KESTREL's rails. It cannot follow. |
| Ending | EVELYN goes back to its chassis; WREN restores grid control and stays to keep the logs; the surface hatch opens. In the post-credits scene, KESTREL wakes up alone at the end of its rails. |

## Completion

- All 72 levels are playable from start to finish.
- Each level has a scripted solve, or a traversal and logic check, that passes.
- Finishing 9-8 writes `finished: true` to the save, shows the credits, and then runs the post-credits scene.

Scripted solves prove each level *can* be completed. They do not prove it is well paced or that a human will find the solution. Human play-testing has not been done.
