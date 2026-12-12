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

KESTREL is the companion core that guides you through the campaign. In 3-6 it takes over EVELYN's body: EVELYN's chassis has a **blue** eye; when her core is pulled out and KESTREL's goes in, the eye/light turns **green**.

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

# Boss Status: EVELYN (level 3-6 / test id 5-3, "Directorate Core")

**Status: playable start to finish as a boss fight.** `tests/solve_new.cjs` (case `5-3`) checks it with player actions only: the boss bar appears, all ten backup cores are knocked off by her own bolts and burned, the fight reaches phase 3 and fires spread shots, a death mid-fight respawns you at the fight checkpoint with your progress kept, then KESTREL is seated, the trapped override is pressed, and the swap and the lift ride play.

Code: `src/directorate.js` (`DirectorateArm`, `Incinerator`, `CoreCradle`), `src/levels/chapter5.js` (5-3), `src/story.js` (`c53_*`, `ev_*`).

- **Start.** Walk into the room: she wakes (shake, eye flash), the **EVELYN** bar shows ten blue pips (one per backup core), a checkpoint is set at the entrance and health regenerates slowly until the fight ends.
- **Attacks.** Her chassis turns and her head follows you. A sight line from her eye tracks you, turns white and locks for 0.3 s, then she fires. Each phase change flashes her eye, shakes the room and plays new lines.
  - **Very Hard (the default):**
    - She aims in 0.85 s (0.42 s between the shots of a burst) and rests only 1.7 s, 1.35 s or 1.0 s between attacks.
    - Phase 1 (10–7 cores on her): pairs. Phase 2 (6–4): bursts of three, and every second attack a fan of seven. Phase 3 (3–0): bursts of four, and every second attack a fan of nine.
    - **Enraged spray:** from phase 2 on, knocking a core off makes her fire a nine-bolt spray 0.9 s later.
    - A bolt does 50 damage, and health regenerates at 0.15× during the fight.
  - **Hard and Normal (the old tuning):** aim 1.15 s, rest 2.5/2.1/1.6 s. Phase 1 single shots; phase 2 pairs, with a fan of five every third attack; phase 3 bursts of three, with a fan of seven every third attack.
- **Hurting her.** Her bolts go through apertures. One that comes back out facing her homes onto a backup core and knocks it off (she reels and pauses). The pip turns orange while the core is loose; carry it to the incinerator in the west wall and the pip goes out.
- **Finishing.** Ten burned opens the cradle; seat KESTREL, then cross the trapped maintenance room (crushers over acid, a sentry) and press the override. The bar reads TRANSFER IN PROGRESS and fades; KESTREL takes her body and she ends up on your rig.
- **Dying** keeps every core knocked off and burned; her bolts vanish and she waits a moment before shooting again.
- **Not done:** no human play-test; difficulty is tuned only against scripted runs.
