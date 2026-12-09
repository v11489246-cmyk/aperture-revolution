# Boss Status: KESTREL (level 4-8, "The Core Chamber")

**Status: playable from the arena entrance to the post-credits scene.** A scripted run in `tests/solve_levels.cjs` (cases `4-8` and `4-8-attacks`) checks it end to end:

- every phase is cleared using only player actions
- the boss is defeated, reboots on emergency power, and WREN blows open the east wall
- the player escapes down the tunnel; the core stops at the end of its rails (x ≤ 13.5)
- PELL hides from KESTREL during the fight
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

KESTREL is the same companion core that guides you through the campaign: the same model, eye display and voice. It betrays you in 3-6 (Directorate Core) when you plug it into the console. In 3-7 it watches you through glass. In chapter 4 it hunts you along the ceiling rails. In 4-8 it is fused into the facility grid.

**Transformations as the boss:**
- **Scale:** 3.2×.
- **Ceiling rail:** it hangs from an overhead gantry. Two rails run along the roof, a bridge beam rides them, a trolley rides the bridge, and a telescoping arm reaches down to the core. The crane has a top speed per phase (5–7.5 m/s), so it can be outrun briefly at a sprint (7.6 m/s) but not for long. The trolley lamp flashes red before every attack, slam or jam.
- **Supports:** its mechanical supports swing up and its blades extend, growing further with each strut you destroy.
- **Eye:** brighter (`hostile` / `furious` moods), with a jagged, animated pixel iris and a narrow vertical pupil.
- **States:** an "X" eye when stunned, then a dim, slowly closing ring when dying.
- **Voice:** its dialogue uses the `kestrel_boss` speaker, which is lower, rougher and more robotic than its friendly voice.

## Arena

The arena is 40 × 44 × 20 m and uses the finale theme (red key light and embers). It contains:
- two 6 m ledges (west and east)
- seven aperture panels
- KESTREL hanging from the ceiling gantry, with four glowing cables running from the relay-strut pylons up to the roof rails
- observation windows, arm rigs, trusses, cable runs and server racks as dressing

## Phases

You cannot hurt KESTREL by shooting it. Each phase is won by overloading one strut with a portal puzzle. Its health bar has 4 segments, one per strut.

| Phase | Name | Boss behaviour | Puzzle | Strut |
|---|---|---|---|---|
| 1 | Chase | Rides the rails to stay over you; two-bolt bursts every 1.5 s; slams if you stand still under it | Aperture on the low south panel (x −16) and on the west wall above the west ledge; walk in, drop onto the ledge, press the overload switch | A |
| 2 | Puzzle | Patrols the centre, shadowing you; three-bolt bursts; jams an aperture every 12 s; its east laser comes on | Catch the laser on the west panel (z −10) and send it out of the south panel (x 12) into the north receiver | B |
| 3 | Attack | Three-bolt spreads every 1.7 s; jams an aperture every 16 s; its orb cannon opens; the laser shuts off | Catch the orb on the south panel (x −10) and send it out of the west panel (z −34.5) into the east catcher | C |
| 4 | Final Confrontation | Drops to 6.5 m and chases you on the rails; three-bolt spreads; slams; jams every 11 s | A power cell appears on the east ledge. Reach it the same way as phase 1, carry it down and seat it in the intake socket under the core | D (defeat) |

## Mechanics

- **Telegraphed bolts:**
  - Charge of 0.55–0.75 s: the eye flares, the supports rise, a glowing charge ball grows in front of the eye, a rising whine plays and the trolley lamp flashes red.
  - Then a burst fires: 2–3 single bolts in phases 1–2, a 3-bolt spread in phases 3–4.
  - Bolts lead you by your predicted position when they arrive, so running in a straight line gets you hit and changing direction dodges them.
  - A bolt does 40 damage. Health regenerates at only 40 % of the normal rate in the arena (10/s instead of 25/s).
  - Bolts are destroyed by walls.
- **Slam:** stay within 3.5 m under KESTREL for 0.7 s and a red ring appears on the floor. About a second later it drops on the arm and sends out a shockwave: 45 damage and a knockback within 4.5 m. Cooldown is 5 s (6.5 s in phase 4).
- **Aperture jam:** in phases 2–4, every 12 / 16 / 11 s, a toast warns "KESTREL IS JAMMING YOUR APERTURES", its eye glitches, and 1.2 s later one of your placed apertures shuts. In phase 3 the orb's flight (about 9 s) fits inside the 16 s window if you place both apertures right after a jam.
- **Never in menus or tests:** all attacks happen only while the game state is `playing`.
- **Stun:** every strut overload stuns KESTREL for 3 s; the crane barely moves. It wobbles, spins and shows the "X" eye, cannot attack, its bolts in flight vanish, and it delivers a hit line followed by the next phase line.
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

`node tests/solve_levels.cjs 4-8` and `node tests/solve_levels.cjs 4-8-attacks` both pass.

**`4-8`** (attacks disabled with `boss.passive`):
1. Walks in, clears all four phases by firing apertures, walking, using and carrying.
2. Asserts each phase transition, that the laser shuts off, that the cell spawns, the socket signal and the `defeated` state.
3. Checks the eye dims to 0 and the ending starts.
4. Checks the credits screen shows, the save has `finished`, and the post-credits text appears.

**`4-8-attacks`** (live `playing` state; damage is recorded rather than applied so the test survives):
- the core follows the gantry: the bridge tracks it in z, the trolley in x, and the arm reaches it
- the telegraph charge happens before a shot, and bolts hit a player who stands still
- standing under it triggers the red ring and a slam that hits
- in phase 2 the jam shuts a placed aperture
- overloading strut A stuns the boss and it does not charge while stunned
- dying respawns you at the checkpoint with the phase and the dead strut kept

## The escape (after the defeat)

When the cell is seated KESTREL powers down, then **reboots on emergency power** (`reboot()`): one health pip, furious, attacks resume, and the boss bar reads EMERGENCY POWER · ESCAPE. **WREN**, the blue-eyed archive core freed in 3-8, blows the plug (`BreachPlug`) out of the east wall at z −6 and waits in the hole. As you approach she leads you down a 3 m wide service tunnel. The gantry's reach ends at x 12, so KESTREL cannot follow; it strains at the end of its rails (`escape()`) and shouts after you. Reaching the tunnel's end runs the ending. The checkpoint during the escape is the arena mouth.

This is an original beat: the dialogue, characters and staging are written for this game.

## Not done / known limits

- **No human play-test.** Difficulty is tuned only against a simulated player. Over 10 s, standing still dies 2–4 times in every phase. Steady left-right sprinting takes no hits in phase 1, takes heavy hits in phases 2–4, and dies about once in 10 s at worst. A person using cover should do better.
- **Mid-fight reloads restart at phase 1** (see Checkpoints above).
- **Bolts ignore portals.** You can't send them back through apertures.
- **Weak cutscenes.** The ending "cinematic" is in-engine: power-down, dialogue and a fade. There are no authored camera moves.
- **Placeholder voice.** Speech uses the browser's speech synthesis with a robotic filter, so it depends on the voices installed on the device.
