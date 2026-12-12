# Boss Status: KESTREL (level 18-8 / test id 4-8, "The Core Chamber")

**Status: playable from the arena entrance to the post-credits scene.** A scripted run in `tests/solve_levels.cjs` (cases `4-8` and `4-8-attacks`) checks it end to end using only player actions:

- portals can be placed on the white floor, ceiling and all four walls
- 8 cycles of: KESTREL's own bomb is sent back through a portal and stuns it, a corrupted core drops, the player carries it to KESTREL's head and it attaches
- the 8th core sets off the facility collapse (wall blasts, falling debris, a 36 s timer on Very Hard)
- WREN blows open the east wall, the player escapes down the tunnel, the ending, credits and post-credits scene play, and the save records `finished: true`

No human has play-tested it for difficulty or pacing yet.

Code:
- `src/boss.js`: the BossCore entity (crane, bombs, stun, core attachment, collapse, escape)
- `src/chassis.js`: the hanging chassis body (shared with EVELYN in 3-6)
- `src/levels/boss.js`: arena and level data
- `src/props.js`: the `corrupt` cube type (corrupted cores)
- `src/story.js`: the `boss_*`, `wren_breach`, `ending` and `post_credits` lines

## The character

KESTREL is the companion core that guides you through the campaign. In 3-6 it takes over EVELYN's body: EVELYN's chassis has a **yellow** eye; when her core is pulled out and KESTREL's goes in, the eye/light turns **green**.

In the boss fight KESTREL hangs from the ceiling in the same chassis body at 3.4× size: about 22 m from the ceiling disc to the head, with a core 5 m across. The chassis' oval head is replaced by KESTREL's core, which sits in the head socket. The chassis turns to face you a little side-on so its profile is visible. It sways when hovering, thrashes when hit and droops when stunned.

The chassis model is "glados" by Ami_SweetFang (Thingiverse thing 804856, CC BY-SA 3.0), converted by `tools/convert-glados.mjs` into `chassis.bin` and `chassis_head.bin`. It is not a game asset.

## Arena

40 × 44 × 34 m (the ceiling was raised to fit the giant body). **Every surface is white portal-able panelling**: floor, ceiling, all four walls and both ledges. Lighting is a bright white `arena` theme. KESTREL rides an overhead gantry (two roof rails, a bridge, a trolley and a telescoping shaft), so it can reach anywhere over the floor.

## How the fight works

1. **Bombs.** KESTREL throws ballistic bombs at you. The trolley lamp flashes red before each volley. A bomb that reaches you or the floor near you explodes. It also slams the crane down if you stay under it.
   - **Very Hard (the default):**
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
6. **Collapse.** On the 8th core the facility starts to break apart: explosions on the walls and ceiling, falling debris (25 damage), camera shake, and a 36 s timer on Very Hard (45 s otherwise). If it runs out, you die and restart at the collapse checkpoint.

## The escape

**WREN**, the archive core freed in 3-8, blows the plug out of the east wall (x 20.25, z −6) and leads you down the service tunnel. KESTREL cannot follow past the end of its rails. Reaching the end of the tunnel runs the ending.

## Not done / known limits

- **No human play-test.** Difficulty is tuned only against a simulated player.
- **The redirect is assisted.** Bombs are pulled toward portals and home on the core so the move is forgiving with a mouse/touchpad; there is no "exact physics" mode.
- **Weak cutscenes.** The ending is in-engine: dialogue, shake and a fade. There are no authored camera moves.
- **Placeholder voice.** Speech uses the browser's speech synthesis with a robotic filter, so it depends on the voices installed on the device.

---

# Level 3-6 (test id 5-3, "Directorate Core"): EVELYN and the swap

**Status: no longer a boss fight (changed on request).** EVELYN does not shoot. Her bolts, the ten backup cores, the incinerator, the cubes and all the puzzles are gone from this level. `tests/solve_new.cjs` (case `5-3`) plays it start to finish with player actions.

Code: `src/directorate.js` (`DirectorateArm`, `CoreCradle` with the ripper machine), `src/traps.js` (`SpringRing`), `src/levels/builder.js` (`arenaRing`, `springRing`), `src/levels/chapter5.js` (5-3), `src/story.js` (`c53_*`, `swap_start`, `swap_rip`, `betrayal`).

- **The room.** A big circular arena 48 m across, 14 m high, brightly lit in its own warm theme (`core`): a ring wall of white portal panels and grey padded metal with pillars at every joint, two light bands, a balcony ledge with a rail, a cornice, three tiers with lit edges; a ceiling web of 16 radial beams round a central ring with two rings of light strips; floor rings, a lit inlay and radial lines. You come in from the south; the lift is in the north wall.
- **EVELYN.** Her chassis hangs over the middle. Her eye is yellow, and the chassis turns and her head tips to watch you. She talks; she does not attack.
- **The cradle.** It is open under her from the start. KESTREL leaves his rail and hovers by you; carry him (or let him hover) into the cup.
- **The override.** It is a switch on a small dais at the north end, inside a ring of ten spring plates. Step on a plate: it flashes, kicks up and throws you back out of the ring (10 damage, x2.5 on Very Hard). A plate that has just kicked lies flat for about 2 s. Two ways in: bait a plate and sprint over it while it re-cocks, or put a portal in the white floor panel east of the cradle and one in the white ceiling panel over the dais and drop onto the dais.
- **The swap (about 10 s).** Pressing the override:
  1. The cradle sinks into the pit and drags KESTREL underground with it.
  2. A telescoping ripper with a three-jaw claw shoots up out of the pit to EVELYN's head and clamps on.
  3. It wrenches (sparks, shakes, she screams), tears her head off and drags it down into the pit; torn cables swing from her neck.
  4. Her small core is spat back up out of the pit and lands on your rig (she rides along from here, as before).
  5. The ripper comes back up with KESTREL in its jaws and rams him into the empty socket; the chassis turns green.
  6. The ripper drops back down and the hatch shuts. The north lift opens; KESTREL drops it down the shaft.
- **Tested:** no cubes, cores or boss bar; KESTREL seated; a plate throws the player back and hurts; the portal drop lands on the dais; the press runs the whole swap (KESTREL hidden underground, ripper reaches the head, head torn and dragged down, core on the rig, KESTREL in the socket); the lift plunge ends the level.
- **Not done:** no human play-test. The bait-and-sprint route is not scripted in the test (the portal route is).
