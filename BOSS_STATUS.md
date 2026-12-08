# Boss Status: KESTREL (level 3-8, "The Core Chamber")

**Status: playable from the arena entrance to the post-credits scene.** A scripted run in `tests/solve_levels.cjs` (cases `3-8` and `3-8-attacks`) checks it end to end:

- every phase is cleared using only player actions
- the boss is defeated
- the ending dialogue plays and the credits appear
- the save records `finished: true`
- the post-credits scene plays

No human has play-tested it for difficulty or pacing yet.

Code:
- `src/boss.js`: the BossCore entity
- `src/levels/boss.js`: arena and level data
- `src/story.js`: the `boss_*`, `ending` and `post_credits` lines
- `src/main.js`: `postCredits()`

## The character

KESTREL is the same companion core that guides you through the campaign: the same model, eye display and voice. It betrays you in 3-6 (Directorate Core) when you plug it into the console. In 3-7 it watches you through glass. In 3-8 it is fused into the facility grid.

**Transformations as the boss:**
- **Scale:** 3.2×.
- **Supports:** its mechanical supports swing up and its blades extend, growing further with each strut you destroy.
- **Eye:** brighter (`hostile` / `furious` moods), with a jagged, animated pixel iris and a narrow vertical pupil.
- **States:** an "X" eye when stunned, then a dim, slowly closing ring when dying.
- **Voice:** its dialogue uses the `kestrel_boss` speaker, which is lower, rougher and more robotic than its friendly voice.

## Arena

The arena is 40 × 44 × 20 m and uses the finale theme (red key light and embers). It contains:
- two 6 m ledges (west and east)
- seven aperture panels
- KESTREL hanging at the centre, linked by four glowing cables to four relay-strut pylons
- observation windows, arm rigs, trusses, cable runs and server racks as dressing

## Phases

You cannot hurt KESTREL by shooting it. Each phase is won by overloading one strut with a portal puzzle. Its health bar has 4 segments, one per strut.

| Phase | Name | Boss behaviour | Puzzle | Strut |
|---|---|---|---|---|
| 1 | Chase | Drifts after you around the arena, firing bolts every ~2.2 s | Aperture on the low south panel (x −16) and on the west wall above the west ledge; walk in, drop onto the ledge, press the overload switch | A |
| 2 | Puzzle | Hovers at its home point; its east laser comes on | Catch the laser on the west panel (z −10) and send it out of the south panel (x 12) into the north receiver | B |
| 3 | Attack | Faster bolts; its orb cannon opens; the laser shuts off | Catch the orb on the south panel (x −10) and send it out of the west panel (z −34.5) into the east catcher | C |
| 4 | Final Confrontation | Drops to 3.6 m and opens its core intake; fastest attacks (1.4 s) | A power cell appears on the east ledge. Reach it the same way as phase 1, carry it down and seat it in the intake socket under the core | D (defeat) |

## Mechanics

- **Telegraphed attacks:**
  - 0.8 s charge: the eye flares, the supports rise, a glowing charge ball grows in front of the eye and a rising whine plays.
  - Then a bolt fires. It aims slightly ahead of your movement, so standing still is punished and strafing works.
  - A bolt does 34 damage; health regenerates at 25/s.
  - Bolts are destroyed by walls.
  - The boss attacks only while the game state is `playing`, never in menus, cutscenes or tests.
- **Stun:** every strut overload stuns KESTREL for 3.5 s. It wobbles, spins and shows the "X" eye, cannot attack, its bolts in flight vanish, and it delivers a hit line followed by the next phase line.
- **Checkpoints:**
  - The arena mouth is saved as the checkpoint when the fight starts and after each phase. Phase 4 respawns you nearer the centre.
  - Dying keeps the current phase and every strut already overloaded.
  - If you reload a save mid-fight, the fight restarts at phase 1 at the arena mouth.
- **Phase hardware:** each phase's laser or orb cannon switches on at the start of its phase and off when it ends, so the arena does not keep old hazards running.
- **Defeat and ending:**
  1. KESTREL plays its defeat lines; its eye dims over 7 s and the supports and blades retract.
  2. Every light in the arena fades to 25 % (facility power-down) while a power-down sound plays.
  3. The ending dialogue (THE DIRECTORATE and PELL) plays.
  4. Fade to the credits ("THE SURFACE · THANK YOU FOR PLAYING").
  5. When you leave the credits, the post-credits scene plays: a black screen where one dim green pixel eye flickers back on and KESTREL speaks two lines from a skip.
  6. You return to the title screen.

## Tests

`node tests/solve_levels.cjs 3-8` and `node tests/solve_levels.cjs 3-8-attacks` both pass.

**`3-8`** (attacks disabled with `boss.passive`):
1. Walks in, clears all four phases by firing apertures, walking, using and carrying.
2. Asserts each phase transition, that the laser shuts off, that the cell spawns, the socket signal and the `defeated` state.
3. Checks the eye dims to 0 and the ending starts.
4. Checks the credits screen shows, the save has `finished`, and the post-credits text appears.

**`3-8-attacks`** (live `playing` state):
- the telegraph charge happens before a shot
- a bolt hits and lowers player health
- overloading strut A stuns the boss and it does not charge while stunned
- dying respawns you at the checkpoint with the phase and the dead strut kept

## Not done / known limits

- **No human play-test.** Bolt timing and damage are first guesses.
- **Mid-fight reloads restart at phase 1** (see Checkpoints above).
- **Bolts ignore portals.** You can't send them back through apertures.
- **Weak cutscenes.** The ending "cinematic" is in-engine: power-down, dialogue and a fade. There are no authored camera moves.
- **Placeholder voice.** Speech uses the browser's speech synthesis with a robotic filter, so it depends on the voices installed on the device.
