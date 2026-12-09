# Campaign Structure

The campaign has 4 chapters of exactly 8 levels each, 32 levels in total. `src/levels/index.js` builds it and throws an error at load time if any chapter does not have exactly 8 levels.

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
| 8 | Chapter finale (in chapter 3, the final boss) |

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
| 3-6 | Directorate Core | Multi-stage | Three pylons (laser, orb, cell), then the console | Everything so far, sentry | **Betrayal**: KESTREL plugs itself into the grid | Playable | solve_new |
| 3-7 | The Breach | Difficult | KESTREL's rebuilt chamber: sentries, a purge field, an orb, a conduit, a slamming door | Sentries, purge field, orb, conduit, switch | Hostile KESTREL behind glass; PELL helps you | Playable | solve_levels |
| 3-8 | Archive Vault | Finale | Laser into the north receiver with the redirection cube AND the high-shelf cube on the plate blows WREN's vault open | Walk-in aperture climb, laser + redirection cube, plate, AND/latch logic, breach plug | **WREN** (blue-eyed archive core) is freed and joins you | Playable | solve_levels |

## Chapter 4: Lockdown (KESTREL's sealed Annex)

*KESTREL has sealed the Annex and rides its ceiling rails after you (hostile, taunting). WREN guides you. Each level chains two or three mechanics; PELL hides whenever KESTREL comes near.*

| Id | Name | Role | Objective | Mechanics | Story | Status | Test |
|---|---|---|---|---|---|---|---|
| 4-1 | Lockdown | Intro (hard) | Cube on the plate AND a 3.5 s switch on the high ledge, a sprint from the door past two sentries | Walk-in climb, timed switch, plate, sentries | PELL hides | Playable | solve_levels |
| 4-2 | Coolant | Combine | Climb for the cube, then re-use the same two apertures to send the laser across the pit; the receiver locks the bridge on; carry the cube over | Aperture re-use, laser through portals, latch, bridge over acid, plate | | Playable | solve_levels |
| 4-3 | Orbital | Advanced | One orb launcher, two catchers: lift power, then move an aperture for the exit; sentries at the top | Orb routing ×2, latching catchers, conduit lift, sentries | PELL hides | Playable | solve_levels |
| 4-4 | Twin Plates | Larger chamber | Carry a cube through a launch to the island plate, which powers the second pad; climb for the far cube | Launch pads (one gated by a plate), carrying in flight, walk-in climb, two plates | | Playable | solve_levels |
| 4-5 | Firewall | Advanced | A purge field fills the only gap and drops while the laser lands; route the laser by aperture (the cube is needed on the plate) and keep the beam off your path | Field (`unless` signal), laser through portals, cube carry, sentries | PELL hides | Playable | solve_levels |
| 4-6 | Countdown | Timing | The ferry crosses the acid only while a 9 s switch runs (leaves 2 s after the press); then send the orb back over the pit to the south-wall catcher | Timed switch, delay logic, moving platform (toggle), long orb route | | Playable | solve_levels |
| 4-7 | Gauntlet | Multi-stage | Redirection cube → bridge; orb → conduit lift; 3 s door past two sentries | Laser + redirection, latch, bridge, orb routing, conduit, timed door, sentries | | Playable | solve_levels |
| 4-8 | The Core Chamber | **Final boss** | Overload KESTREL's four struts with portal puzzles, seat the cell, then escape through WREN's hole in the wall | See BOSS_STATUS.md | Boss fight, reboot, escape, ending, credits, post-credits | Playable | solve_levels (`4-8`, `4-8-attacks`) |

## Story arc

| Chapter | Beat |
|---|---|
| 1 | KESTREL reactivates you. It is cheerful and boastful and wants to "lead an expedition" to the surface relay. |
| 2 | KESTREL keeps tapping the grid for power. THE DIRECTORATE warns you, and PELL (maintenance) is nervous of it. |
| 3, levels 1–5 | KESTREL grows impatient and suspicious. |
| 3-6 | You plug KESTREL into the console; it seizes the facility. |
| 3-7 | It builds a death-trap chamber to stop you. |
| 3-8 | You free WREN, the archive core KESTREL locked away for keeping a record of it. |
| 4-1 – 4-7 | Lockdown: KESTREL hunts you along its ceiling rails; WREN leads you through the service routes. |
| 4-8 | You fight it. It reboots on emergency power; WREN blows a hole in the arena wall and leads you down a tunnel too narrow for KESTREL's rails. It cannot follow. |
| Ending | WREN restores grid control and stays to keep the logs; the surface hatch opens. In the post-credits scene, KESTREL wakes up alone at the end of its rails. |

## Completion

- All 32 levels are playable from start to finish.
- Each level has a scripted solve, or a traversal and logic check, that passes.
- Finishing 4-8 writes `finished: true` to the save, shows the credits, and then runs the post-credits scene.

Scripted solves prove each level *can* be completed. They do not prove it is well paced or that a human will find the solution. Human play-testing has not been done.
