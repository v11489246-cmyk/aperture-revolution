# Companion Status: KESTREL

KESTREL is the player's companion core and, in 4-8, the final boss. It is one character with one model. It replaces the old yellow-eyed LANTERN core everywhere: the `lanternCore` model, the `lanternVisor` material, the LANTERN speaker and every LANTERN line have been removed. A search of `src/` and `index.html` for "lantern" or "yellow" finds nothing.

## Design note: original, not a copy

The brief asked for a core "inspired by" a well-known green-eyed adventure character from a commercial game. KESTREL takes the *archetype*:
- a weathered, spherical-ish robot core with a green eye
- a boastful, adventurous, easily embarrassed personality
- a natural, human-sounding British male voice

It is deliberately **not a replica** of that character. Its shell, eye, supports, details, name, lines and voice are all original. No model, texture, sound, voice recording or line from that game is used. The specific differences:

| | KESTREL |
|---|---|
| Shell | Supplied spherical core shell ("Wheatley Homepod Mini V2" by ryanfiller, CC BY), coloured off-white with grey bands and dark handles |
| Eye | Round 16×16 green LED eye in the middle of the front opening, with moving upper and lower eyelids |
| Supports | Two hinged stabiliser arms with fins, which grow blades when hostile |
| Details | Expedition mast with a frayed pennant; belly thruster; exposed cables and rivets; "KS-7" stencil |

## What is implemented

### Model (`src/companion.js`, `makeCompanionModel`)

- **Construction:**
  - Built procedurally in three.js. Static parts are merged per material (`bake()`), so it costs a few draw calls.
  - Shell texture is generated on a canvas: panel seams, grime that gets heavier towards the bottom, scratches, rivets and the stencil.
- **Parts:** body (core shell mesh), round eye with socket and glowing rim, upper and lower eyelids, two hidden side hinges with blades, thruster jet, glow. (The earlier faceted shell, square eye bay, fins, mast and pennant were replaced by the supplied shell at the owner's request.)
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
- **Eyelids (expressions):** each mood sets the height and slant of the upper and lower lid edges (`lt/st/lb/sb` in `MOODS`; drawn by `setLids`): half-lidded and smug when confident, wide open when surprised, inner edge raised when sad, a hard angry slant when hostile or furious, narrowed when suspicious, crooked when stunned, almost shut when dying. Both lids close to just below centre on a blink at random intervals, and the eye body turns to face the player fully (yaw and pitch).
- **Brightness:** Brightness pulses while KESTREL is talking. A glitch effect is used when stunned or dying.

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
- **Fixed ceiling rails:**
  - In every roofed hall at least 5 m wide and 5 m tall, a static rail runs along the long axis, 1.2 m from the side wall, just under the ceiling (`buildRails` in `src/companion.js`; halls come from `world.halls`, recorded by the builder).
  - KESTREL's hanger slides along the rail to the point nearest the player plus 1.5 m ahead, so it stays high and to the side instead of blocking the view.
  - If a divider wall crosses a hall, the rail can pass through it.
- **Body motion:**
  - The body turns to face the player or a look target.
  - It tilts when boasting, shakes when scared, spins when excited, and wobbles when stunned.
- **Supports:** the arms swing on their hinges independently, with idle sway; blades extend when hostile.
- **Detail motion:** the pennant flutters, the thruster flickers, and the eye's glow colour follows its brightness.

### Personality and dialogue (`src/story.js`)

- **Line counts:**
  - 113 lines for friendly KESTREL and 24 for boss KESTREL.
  - These sit among 85 dialogue keys, alongside EVELYN, PELL and DR. VELDE.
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

- **Engine:** the browser's speech synthesis, set to `en-GB`. It scores the device's voices and prefers natural or neural ones (names containing Natural, Neural, Online, Enhanced, Premium or WaveNet), then male British names (Ryan, Thomas, Oliver, George, Arthur, Daniel, Google UK English Male), and avoids eSpeak-style robotic voices.
- **Human delivery:** KESTREL has no robotic filter by default. Each line's mood changes the pitch and speed like a person's would: faster and higher when excited or scared, slower and lower when sad, hostile or dying. Each line also varies slightly, so repeats don't sound identical.
- **Settings:** **KESTREL voice pitch** shifts the voice. **KESTREL voice roughness** is clean at 1 (the default); above 1 it adds a robotic edge back, up to the old filtered sound at 2. The robotic-layer, speed and subtitle settings still apply.
- **Boss voice:** the boss (`kestrel_boss`) uses the same human voice, lower and slower, with hostile delivery.
- **Not real audio:** this is synthesis, not recorded performance. How good it sounds depends on the voices installed on the device; with no speech engine it falls back to tonal blips.

### As the boss

See BOSS_STATUS.md. It is the same model at 3.2× scale, with a brighter jagged eye, raised supports and blades that grow with each strut destroyed. It gets stunned and dying states, the aggressive voice, and phase-specific dialogue and taunts.

## Tests

- **Loading:** `tests/campaign_smoke.cjs` loads all 32 levels with no page errors.
- **Placement:** the interpreter adds a following KESTREL to every level except 3-7, 3-8 and 4-8 (behind glass in 3-7, absent in the vault, the boss in 4-8). In chapter 4 it follows as a hostile core (`companionMood: 'hostile'`, further away and higher on its rail). No test checks this placement directly.
- **Betrayal:** `tests/solve_new.cjs` (5-3) checks the betrayal event: KESTREL stops following and turns hostile.
- **Boss:** `tests/solve_levels.cjs` (3-8) covers the boss (4-8) and WREN's release (3-8).

## Not done

- **No recorded voice acting.** The voice is synthesized; how human it sounds depends on the device (Edge's Natural voices and Chrome's Google UK English Male sound best; Linux eSpeak sounds robotic whatever the settings).
- **GLB unused at runtime.** The exported GLB has no rig or animation clips; animation is procedural in code.
- **Lip-sync is approximate.** The eye brightness pulses with speech timing, not phonemes.
- **Cost on the slowest hardware.** The companion adds a few draw calls and some fill on low-end GPUs. On the low quality preset its point light is skipped.

## WREN (second core, yellow eye)

- **Who:** Archive Core AR-2, built by Dr. Velde to keep the logs; KESTREL locked it in the archive vault for keeping a record of it. Dry, precise, quietly kind. Original character and dialogue.
- **Model:** the same core shell with a paler tint and the yellow eye palette (`EYE_PALETTES.yellow`), with the same eyelid expressions. She rides her own ceiling rails, like KESTREL, on the player's left; her rails are set well in from the wall (0.38 of the hall's width) rather than hugging it, and she hangs low, about 1.45 m above the player's body centre (just above head height), lifting to stay 1 m clear of ledges or tiers under her. Her trolley lamp blinks yellow. In a chamber with no hall big enough for a rail (5 m wide and tall) she hangs from the same roaming ceiling crane as KESTREL.
- **Carrying:** look at her within reach and press Use: she rides in front of you (stopping short of walls) and says a carry line; press Use again to set her down. She hovers where you left her and starts following again when you walk about 9 m away. A new chamber always brings her along.
- **Grabbing KESTREL:** KESTREL can be carried the same way: look at it within reach and press Use (prompt `E  GRAB KESTREL`). It leaves its ceiling crane, rides in front of you and complains; press Use again to let go. It resumes following when you walk about 9 m away. After the betrayal it answers with hostile lines.
- **Evelyn's voice:** `directorate` speaker: a human woman's voice with no robotic layer (en-US first, any English female voice next; male-named voices are never chosen while another exists; Natural/neural voices preferred), pitch 1.0, slightly slower than KESTREL. Her lines carry mood tags (cold, stern, dry, weary, urgent, warm, scared, surprised) that shift pitch and pace.
- **Voice:** `wren` speaker: lighter and quicker, with only a little robotic colour (en-GB, female voice hint where the device has one). Moods use the same tags as KESTREL.
- **Where:** caged in 3-8 (follows you once the vault opens), with you through chapter 4, absent from the arena at the start of 4-8, then appears through the hole she blows in the wall and leads the escape. Ending dialogue.
- **Barks:** `bark_*_wren` variants replace KESTREL's barks while she is present; with a hostile KESTREL and no WREN, only `_hostile` variants play.
- **Tests:** `solve_levels.cjs` 3-8 (caged → following) and 4-8 (spawned at the breach).

## PELL hides from KESTREL

`src/pell.js` `PellBot`: PELL works at a spot; whenever a hostile KESTREL (the boss, or the chapter 4 rail-riding core) comes within range it drives to a hiding place behind cover, ducks its head, dims its eye and shivers, then peeks and returns a few seconds after the threat leaves. Placed in 4-1, 4-3, 4-5 and 4-8. The 4-8 test checks it hid at least once.
