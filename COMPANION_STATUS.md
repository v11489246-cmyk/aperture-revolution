# Companion Status: KESTREL

KESTREL is the player's companion core and, in 3-8, the final boss. It is one character with one model. It replaces the old yellow-eyed LANTERN core everywhere: the `lanternCore` model, the `lanternVisor` material, the LANTERN speaker and every LANTERN line have been removed. A search of `src/` and `index.html` for "lantern" or "yellow" finds nothing.

## Design note: original, not a copy

The brief asked for a core "inspired by" a well-known green-eyed adventure character from a commercial game. KESTREL takes the *archetype*:
- a weathered, spherical-ish robot core with a green eye
- a boastful, adventurous, easily embarrassed personality
- a masculine British synthetic voice

It is deliberately **not a replica** of that character. Its shell, eye, supports, details, name, lines and voice are all original. No model, texture, sound, voice recording or line from that game is used. The specific differences:

| | KESTREL |
|---|---|
| Shell | Faceted, panelled off-white shell over a gunmetal frame, rather than a smooth sphere with handle rings |
| Eye | Square eye bay holding a 16×16 green LED matrix behind two shutter lids |
| Supports | Two hinged stabiliser arms with fins, which grow blades when hostile |
| Details | Expedition mast with a frayed pennant; belly thruster; exposed cables and rivets; "KS-7" stencil |

## What is implemented

### Model (`src/companion.js`, `makeCompanionModel`)

- **Construction:**
  - Built procedurally in three.js. Static parts are merged per material (`bake()`), so it costs a few draw calls.
  - Shell texture is generated on a canvas: panel seams, grime that gets heavier towards the bottom, scratches, rivets and the stencil.
- **Parts:** body, eye bay, top and bottom shutter lids, two hinged arms (hinge, fin, blade), mast and pennant, thruster jet, glow, cables.
- **GLB export:**
  - `src/assets/models/kestrel.glb`: 23 meshes, 1,462 triangles, about 240 KB. Produced from the same builder by `node tools/export-kestrel.cjs`, for use in other tools.
  - **The game does not load this GLB.** It builds the model at runtime because the eye is a live canvas texture (an animated LED matrix) that a static GLB cannot hold. The export carries the eye's current frame as a texture.

### Eye (`EyeDisplay`)

- **Display:** a 16×16 LED canvas with nearest-neighbour filtering. It is redrawn only when its state changes.
- **Iris shapes:**
  - `ring` (normal)
  - `wide` (surprised / scared)
  - `happy` (lower arc)
  - `squint` (confident / suspicious)
  - `jagged` (boss; animated)
  - `x` (stunned)
- **Pupil:** a rectangle whose width and height are set per mood (wide and flat when boasting, a tall slit when hostile).
- **Tracking:** the pupil follows the player independently of the body, and faster than the body turns.
- **Lids and brightness:** the shutter lids narrow and widen with mood and blink at random intervals. Brightness pulses while KESTREL is talking. A glitch effect is used when stunned or dying.

### Moods (`MOODS`)

There are 13 moods:

| Group | Moods |
|---|---|
| Normal | neutral, confident, boast, surprised, scared, excited, embarrassed, suspicious, sad |
| Boss | hostile, furious, stunned, dying |

Each mood sets:
- iris shape and pupil size
- lid opening and brightness
- arm angle
- optional tilt, shake, spin, wobble, blades and a fixed look direction (embarrassed looks away and down; suspicious looks sideways)

### Animation

- **Floating follow:**
  - KESTREL keeps 2.4 m ahead of the player, 1.8 m to the side and 1.3 m up, with smooth spring motion.
  - A ray cast stops it short of walls.
- **Body motion:**
  - The body turns to face the player or a look target.
  - It tilts when boasting, shakes when scared, spins when excited, and wobbles when stunned.
- **Supports:** the arms swing on their hinges independently, with idle sway; blades extend when hostile.
- **Detail motion:** the pennant flutters, the thruster flickers, and the eye's glow colour follows its brightness.

### Personality and dialogue (`src/story.js`)

- **Line counts:**
  - 113 lines for friendly KESTREL and 24 for boss KESTREL.
  - These sit among 85 dialogue keys, alongside THE DIRECTORATE, PELL and DR. VELDE.
- **Content:** every line is original writing. It covers chapter intros, level start and finish beats, the betrayal, 3-7 taunts, the boss phases and hits, defeat, the ending and post-credits.
- **Moods in lines:** a line can carry a mood tag such as `[boast]`, which drives the eye and body while it is spoken.
- **Contextual barks:** pools that play one random line when nothing else is being said. They fire on:
  - death
  - completing a level
  - firing at a surface that won't take an aperture (KESTREL also turns embarrassed)
  - placing a portal
  - boss taunts
- **Subtitles:** every line is subtitled, with the speaker name in KESTREL's green.

### Voice

- **Engine:** the browser's speech synthesis, set to `en-GB` and preferring a male British voice when the device has one.
- **Robotic layer:** a filtered carrier plus a wave-shaper roughness stage (`robotVoiceStart`, `src/audio.js`).
- **Settings:** two sliders adjust it, **KESTREL voice pitch** and **KESTREL voice roughness**. Robotic layer, speed and subtitles have their own settings.
- **Boss voice:** the boss (`kestrel_boss`) is lower, slower and much rougher.
- **Not real audio:** this is synthesis, not recorded performance. How good it sounds depends on the voices installed on the device; with no speech engine it falls back to tonal blips.

### As the boss

See BOSS_STATUS.md. It is the same model at 3.2× scale, with a brighter jagged eye, raised supports and blades that grow with each strut destroyed. It gets stunned and dying states, the aggressive voice, and phase-specific dialogue and taunts.

## Tests

- **Loading:** `tests/campaign_smoke.cjs` loads all 24 levels with no page errors.
- **Placement:** the interpreter adds a following KESTREL to every level except 3-7 and 3-8, where it is placed as an antagonist (behind glass, and as the boss). No test checks this placement directly.
- **Betrayal:** `tests/solve_new.cjs` (5-3) checks the betrayal event: KESTREL stops following and turns hostile.
- **Boss:** `tests/solve_levels.cjs` (3-8) covers the boss.

## Not done

- **No recorded voice acting.** The voice is synthesized.
- **GLB unused at runtime.** The exported GLB has no rig or animation clips; animation is procedural in code.
- **Lip-sync is approximate.** The eye brightness pulses with speech timing, not phonemes.
- **Cost on the slowest hardware.** The companion adds a few draw calls and some fill on low-end GPUs. On the low quality preset its point light is skipped.
