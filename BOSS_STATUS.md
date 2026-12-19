# Boss Status: KESTREL (level 18-18 / test id 4-8, "The Core Chamber")

**Status: playable from the arena entrance to the post-credits scene.** A scripted run in `tests/solve_levels.cjs` (cases `4-8` and `4-8-attacks`) checks it end to end using only player actions:

- portals can be placed on the white floor, ceiling and all four walls
- 8 cycles of: KESTREL's own bomb is sent back through a portal and stuns it, a corrupted core drops, the player carries it to KESTREL's head and it attaches
- the 8th core overloads KESTREL; the player runs the override trap route (live traps, no deaths allowed in the test), gets through the spring-plate ring and presses the override
- EVELYN takes her chassis back: KESTREL is thrown out onto the arena floor, her head returns, the rig core goes dark; then the facility collapse (wall blasts, falling debris, a 36 s timer on Very Hard)
- WREN opens the control room's back door, the player escapes down the tunnel, the ending, credits and post-credits scene play, and the save records `finished: true`

No human has play-tested it for difficulty or pacing yet.

Code:
- `src/boss.js`: the BossCore entity (crane, bombs, stun, core attachment, overload, restore, collapse, escape)
- `src/chassis.js`: the hanging chassis body (shared with EVELYN in 3-6)
- `src/levels/boss.js`: arena and level data
- `src/props.js`: the `corrupt` cube type (corrupted cores)
- `src/story.js`: the `boss_*`, `wren_breach`, `ending` and `post_credits` lines

## The character

KESTREL is the companion core that guides you through the campaign. In 3-6 it takes over EVELYN's body: EVELYN's chassis has a **yellow** eye; when her core is pulled out and KESTREL's goes in, the eye/light turns **green**.

In the boss fight KESTREL hangs from the ceiling in the same chassis body at 3.4× size: about 22 m from the ceiling disc to the head, with a core 5 m across. The chassis' oval head is replaced by KESTREL's core, which sits in the head socket. The chassis turns to face you a little side-on so its profile is visible. It sways when hovering, thrashes when hit and droops when stunned.

The chassis is an original procedural model built in `src/chassis.js`.

## Arena

40 × 44 × 34 m (the ceiling was raised to fit the giant body). **Every surface is white portal-able panelling**: floor, ceiling, all four walls and both ledges. Lighting is a bright white `arena` theme. KESTREL rides an overhead gantry (two roof rails, a bridge, a trolley and a telescoping shaft), so it can reach anywhere over the floor.

## How the fight works

1. **Bombs.** KESTREL throws ballistic bombs at you. The trolley lamp flashes red before each volley. A bomb that reaches you or the floor near you explodes. It also slams the crane down if you stay under it.
   - **Very Hard and Brutal (Brutal is the default):**
     - Volleys of 2–4 bombs every 2.5 s, dropping to 1.3 s by the last core.
     - A 3.2 m blast: a bomb hit is fatal at full health.
     - Ceiling barrages from the second core on, with more bombs each time.
     - A faster crane. Stuns last 9 s, dropping by 0.35 s per core.
     - The slam triggers after 0.45 s under it, recharges in 4 s and does 70 damage.
     - From the fifth core on, the crane **hunts you**: it drives straight over your head between volleys, so the slam keeps coming unless you move.
     - The collapse gives you 36 s. Health regenerates at 0.1× during the fight.
   - **Hard and Normal (the old tuning):** 1–3 bombs per volley, a 2.7 m blast, ceiling barrages from the fourth core, 10.5 s stuns, a 45-damage slam after 0.7 s, and 45 s to escape.
2. **Send them back.** A bomb that passes near a placed portal (within 3.4 m, in front of it and moving toward it) is pulled in, comes out of the other portal, and homes on KESTREL's core if the core is within an 80° cone of its exit direction. Typical setup: one portal on the floor where the bomb lands, the other on the floor/wall under or facing KESTREL.
3. **Stun.** A redirected bomb that hits the core stuns KESTREL: the crane lowers the head until the core is about 1 m off the floor (core centre ≈ 3.5 m) for 9 s on Very Hard (10.5 s otherwise), shorter each stage. Direct hits from unredirected bombs do nothing to it.
4. **Corrupted core.** Each stun drops a **corrupted core** (a glitching companion core with a jagged eye, a different colour each time) about 7 m from KESTREL on your side. Pick it up, close your apertures or walk around them, and carry it to KESTREL's head (look up at the core) before the stun ends; it attaches to the chassis.
5. **Eight cores.** Each core raises the stage (faster bombs; from 4 cores, bomb barrages drop from the ceiling above you). Dying keeps the cores already attached.
6. **Overload.** The 8th core does not finish KESTREL: it seizes up, scared and glitching, and the north door opens on the **override run**. Health regenerates at 0.25× (Very Hard) or 0.5×. Dying restarts at the run's checkpoints, not the fight.
   - **N1 (north corridor):** two crushers, 1.8 s cycle, half a cycle apart.
   - **N2 (east corridor):** three steam vents blowing 60% of a 2 s cycle, staggered; then an 8 m pit bridged by four slabs that drop about 0.25 s after you step on them (sprint).
   - **S (south corridor):** three crushers on a 1.7 s cycle, then two steam vents blowing 62% of 1.8 s.
   - **Control room** (behind the glass on the arena's east side): the override switch sits inside a ring of **twelve** spring plates (14 damage, x2.5 on Very Hard, 2.1 s re-cock, a harder throw than 3-6).
7. **Restore.** Pressing the override gives EVELYN her chassis back. KESTREL is thrown out of the socket onto the arena floor, where he shrinks back to normal size and edges away from her; her head comes back, the eye turns yellow, and the core on your rig goes dark. He is scared of "her" from here to the end.
8. **Collapse.** About 4.5 s later the facility starts to break apart: explosions on the walls and ceiling, falling debris (25 damage), camera shake, and a 36 s timer on Very Hard (45 s otherwise). If it runs out, you die and restart at the collapse checkpoint.

## The escape

**WREN**, the archive core freed in 3-8, opens the control room's back door (x 29, z −7.75) onto the service tunnel. KESTREL is left on the arena floor with her. Reaching the end of the tunnel runs the ending.

## Not done / known limits

- **No human play-test.** Difficulty is tuned only against a simulated player. The trap route is tested with live traps and real damage; the test crosses each trap by timing it, so a person will find it much harder than the script does.
- **The redirect is assisted.** Bombs are pulled toward portals and home on the core so the move is forgiving with a mouse/touchpad; there is no "exact physics" mode.
- **Weak cutscenes.** The ending is in-engine: dialogue, shake and a fade. There are no authored camera moves.
- **Placeholder voice.** Speech uses the browser's speech synthesis with a robotic filter, so it depends on the voices installed on the device.

---

# Level 3-6 (test id 5-3, "Directorate Core"): EVELYN and the swap

**Status: no longer a shooting fight (changed on request).** EVELYN does not shoot. Her bolts, the ten backup cores, the incinerator, the cubes and all the puzzles are gone. The override is now reached through a trap route. `tests/solve_new.cjs` (case `5-3`) plays it start to finish with player actions.

Code: `src/directorate.js` (`DirectorateArm`, `CoreCradle` with the ripper machine), `src/traps.js` (`SpringRing`), `src/levels/builder.js` (`arenaRing`, `springRing`), `src/levels/chapter5.js` (5-3), `src/story.js` (`c53_*`, `swap_start`, `swap_rip`, `betrayal`).

- **The room.** A big circular arena 48 m across, 14 m high, brightly lit in its own warm theme (`core`): a ring wall of white portal panels and grey padded metal with pillars at every joint, two light bands, a balcony ledge with a rail, a cornice, three tiers with lit edges; a ceiling web of 16 radial beams round a central ring with two rings of light strips; floor rings, a lit inlay and radial lines. You come in from the south; the lift is in the north wall.
- **EVELYN.** Her chassis hangs over the middle. Her eye is yellow, and the chassis turns and her head tips to watch you. She talks; she does not attack.
- **The cradle.** It is open under her from the start. KESTREL leaves his rail and hovers by you; carry him (or let him hover) into the cup.
- **The maintenance route.** Once KESTREL is seated, a door in the west wall of the entry corridor opens. Hall A runs west: two crushers (2.4 s), two steam vents (55% of 2.6 s), then a 6 m pit over three slabs that drop about 0.28 s after you step on them. Hall B runs north: two crushers (2.2 s) and two steam vents. Checkpoints at each hall.
- **The override.** It is in a control room at the end, behind a glass wall onto the arena. The switch sits inside a ring of ten spring plates. Step on a plate: it flashes, kicks up and throws you back out of the ring (10 damage, x2.5 on Very Hard). A plate that has just kicked lies flat for about 2.6 s: take a throw, then run straight back in over it. The swap plays out through the glass, and a glass door opens back into the arena afterwards.
- **The swap (about 10 s).** Pressing the override:
  1. The cradle sinks into the pit and drags KESTREL underground with it.
  2. A telescoping ripper with a three-jaw claw shoots up out of the pit to EVELYN's head and clamps on.
  3. It wrenches (sparks, shakes, she screams), tears her head off and drags it down into the pit; torn cables swing from her neck.
  4. Her small core is spat back up out of the pit and lands on your rig (she rides along from here, as before).
  5. The ripper comes back up with KESTREL in its jaws and rams him into the empty socket; the chassis turns green.
  6. The ripper drops back down and the hatch shuts. The north lift opens; KESTREL drops it down the shaft.
- **Tested:** no cubes, cores or boss bar; KESTREL seated; the whole trap route with live traps (4 crushers, 4 vents, 3 slabs, no deaths); a plate throws the player back and hurts, the run back reaches the dais; the press runs the whole swap (KESTREL hidden underground, ripper reaches the head, head torn and dragged down, core on the rig, KESTREL in the socket); the lift plunge ends the level.
- **Not done:** no human play-test.
