# Aperture Revolution

An original first-person portal puzzle game for the browser, built with **Three.js**, **Rapier** physics and **Vite**. It targets Chrome on low-powered Chromebooks (Intel Celeron, 4 GB RAM).

It is inspired by the portal puzzle genre. All chambers, story, dialogue, textures and sounds are original and generated in the browser. It contains no code, maps, models, textures, voice recordings or dialogue from Portal, Portal 2 or Portal: Revolution.

## Run

```bash
npm install
npm run dev        # development server
npm run build      # production build in dist/
npm run preview    # serve the production build
npm run build:single   # one offline file: release/aperture-revolution.html
```

`release/aperture-revolution.html` is the whole game in a single file (about 3.4 MB). Download it and double-click it to play in Chrome, with no server or install. Progress saves in the browser.

## Controls

| Action | Input |
| --- | --- |
| Move / look | WASD (or arrows) / mouse |
| Jump / crouch | Space / Ctrl or C |
| Blue / red portal | Left / right click (or Q / F on a touchpad) |
| Rotate carried object | Z / X |
| Sprint | Shift |
| Pick up / drop | E |
| Throw held object | G |
| Reset to checkpoint | R |
| Pause (save / load, restart, settings) | Esc or P |

All keys can be rebound in Settings → Controls.

### Online co-op (2 players)

**Online Co-op** on the title or pause menu. One player chooses **Host a game** and reads out the
five-letter room code. The other types it in and chooses **Join**. The host picks the level (Continue,
New Game, Chapter Select), and the partner is taken into the same chamber.

- You share one pair of portals: either player can open either colour, and it opens for both.
- Each of you can stand on floor buttons, carry cubes (not the one your partner holds) and press switches.
- The partner appears as a body with orange trim and a name tag. They are solid, so you can stand on them.
- Either player reaching the exit moves both of you on. Only the host can pick or restart a level.
- The guest's own save file is left alone; progress is saved on the host's side.

The two browsers talk directly (WebRTC through PeerJS). The free public PeerJS server introduces
them and relays when a network blocks direct links. Both players need an internet connection, and
very strict school or office networks can block it. Each browser runs its own physics: the host decides
where free cubes are, and each player decides where their own body and carried cube are. Timers,
lasers and enemies run on each side separately, so fast-moving puzzles can drift slightly apart.

### VR (WebXR headsets)

In a WebXR browser (for example the Meta Quest browser, or desktop Chrome with a PC headset) the title
and pause menus show **Enter VR**. The game starts or resumes inside the headset.

| Action | Controller |
| --- | --- |
| Walk / sprint (hold) | Left stick / X or Y (clicking the left stick also sprints) |
| Snap turn 30° | Right stick left or right |
| Blue / red portal | Right trigger / left trigger (both aim with the right hand) |
| Use, pick up, drop | Either grip |
| Jump / crouch (hold) | A / B |
| Throw held object | Either trigger while you hold it |
| Leave VR (the game pauses) | Click both sticks at once |

Each hand is a small grey box on its controller (the device replaces the box on the right hand). You walk where you look. Your real head can lean about 20 cm before the body follows. Subtitles and
prompts appear on a panel below your view. A trigger resumes the game if it pauses while you are in VR.
Portals render a separate view for each eye, with one level of recursion to keep the frame rate up.
This has been tested only on an emulated Quest 3 (`tests/vr.cjs`), not on a real headset.

**Quest app.** `quest-app/` builds an APK (Meta Bubblewrap) that shows up in the Quest's app
library and opens the game straight into VR, with no browser bar. It loads the web app from
https://v11489246-cmyk.github.io (built by `node tools/make-webapp.mjs`), which also works offline
once loaded. See `quest-app/README.md`.

## The game

A campaign of **18 chapters, 324 levels** (18 chapters × 18 levels) plus a **bonus chapter of 5 suction-tube levels** (329 in all), linked by animated lifts (doors open and close; you ride up a glass shaft between levels, past other test chambers) and ending in a four-phase boss fight and an escape. It has checkpoints, autosave, three manual save slots, chapter select (18 slots per chapter, completion, progress and overall %), five hidden rooms with archive logs, an ending, credits and a post-credits scene. CAMPAIGN_STRUCTURE.md lists every level with its role, objective, mechanics, story beat and test.

| Chapter | Levels | New mechanics |
| --- | --- | --- |
| 1 Reactivation | Awakening · Upper Landing · Timed Passage · Proving Hall · Momentum · Lift Shaft · Sentry Gallery · The Shortcut | portals, cubes, plates, timed switches, flings, latched lift, sentries |
| 2 Currents | Redirection · Hard Light · Prism Lab · Light Foundry · Conduit · Power Cell · Undercroft · Crosscurrent | lasers, redirection cubes, hard-light bridges, gravity conduits, orbs, power cells, logic gates |
| 3 The Relay | Calibration Annex · Launch Pads · The Relay · Skyworks · Logic Hall · Directorate Core · The Breach · Archive Vault | launch pads, logic halls, the trap room and core swap, the lift plunge |
| 4 Founders' Wing | Wreckage · Pipeworks · Stepping Stones · Assembly Hall · Crumbling Bridge · Signal Tower · Sentry Bounce · Founders' Atrium | blue jump gel, gel pipes, gel through apertures, collapsing floors, falling ceilings |
| 5 The Speedworks | Long Jump · Outrun · High Arc · Paint the Runway · Dash and Carry · Express Lane · Breakneck · The Speedworks | orange run gel (≈17 m/s) |
| 6 The Mirror Labs | First Coat · Paint Job · Across the Divide · Beam Splitter · Shelf Life · Fling Coat · Silver Backs · The Mirror Gallery | silver portal gel (any solid surface takes an aperture) |
| 7 The Long Climb | Mixed Coats · Coated Express · Bounce House · Crusher Sprint · Silver Pipeworks · Long Way Round · Up and Over · The Long Climb | all three gels together, crushers |
| 8 Lockdown | Lockdown · Coolant · Orbital · Twin Plates · Firewall · Countdown · Gauntlet · **The Core Chamber (final boss)** | everything combined, then the boss |

**Story.** The story is original. KESTREL is a boastful, adventurous expedition core with a green pixel eye. It wakes you and leads you towards the surface relay. In 3-6, a big circular arena, you put KESTREL into a cradle in the floor under EVELYN, the Directorate (a yellow-eyed core in a hanging chassis), run her maintenance route of crushers, steam vents and a collapsing bridge to the control room behind the arena's glass, get past a ring of spring plates that throw you back and press the override: a ripper machine drags KESTREL underground, tears EVELYN's head off and pulls it into the pit, spits her core onto your portal gun and rams KESTREL into her empty socket, and KESTREL, now in charge, drops your lift down the shaft. The lift breaks apart as it falls and you land in the founders' wing, the original labs, which crumble around you. In 3-8 you free WREN, a blue-eyed archive core KESTREL had locked away. Her service route goes down before it goes up: chapter 4 (The Underworks) crosses the abandoned service levels under the Annex, and its deep lift takes you further down, into the abandoned area: chapters 5–13 (flooded galleries, cold storage, the foundry, the overgrowth, the records vaults, the generator halls, the sunken arena, the salt mine, the great shaft) and the great shaft climbs back up to the founders' wing. Chapters 14–17 climb back up through the founders' labs with three gels. Chapter 18 (Lockdown) has KESTREL hunting you along its ceiling rails. In 18-18 you fight it: it cannot be shot, so you send its own bombs back through portals and plug eight corrupted cores into it. That overloads it; you run a harder trap route to the control room, get through a ring of twelve spring plates and press the override, which puts EVELYN back in control of her body. KESTREL is thrown out onto the floor, terrified of her, and WREN leads you out of the collapsing facility through the control room's back door (BOSS_STATUS.md, COMPANION_STATUS.md); PELL (who hides from KESTREL) and DR. VELDE complete the cast.

**Dialogue.** All dialogue is subtitled. Characters call the openings **portals**: every spoken line, subtitle and log goes through `portalWord()` in `src/main.js`, which turns "aperture" into "portal" (keeping capitals and plurals, and "an aperture" into "a portal"). Pop-up messages and the boss bar say "portal" too. The voices are synthesized (Web Speech API with a robotic filter, or tonal blips when speech is unavailable). KESTREL's pitch and roughness can be adjusted in Settings. No recordings or lines from any other game are used. Evelyn also speaks with a natural, human woman's voice (en-US, preferring Natural/neural voices and never a male one) whose pitch and pace change with each line's mood.

**Difficulty.** Settings → Difficulty: **Brutal** (the default) deals 3.5× hazard damage, heals very slowly and only after 5 s out of danger, gives sentries a 0.22 s lock and still harder shots (same sight lines), and runs every crusher 15% faster; steam jets, old floors, falling rubble and timed switches keep Very Hard's timing (the tightest rooms are already tuned to the limit of a sprint), and both boss fights use their Very Hard tuning. Players on the old Very Hard default are moved up once and can pick Very Hard again in Options. **Very Hard** doubles hazard damage, waits 3 s before healing and heals slowly, gives sentries a 0.4 s lock and harder shots (the same sight lines as Hard, so sneak routes still work), cuts generous timed switches by a quarter, makes old floors give way almost at once and brings the founders' wing down round you more than twice as often. Players still on the old Hard default are moved up once. **Hard** makes hazards hurt 1.5× as much, delays healing by 2 s and halves its speed, lets sentries see further (20 m, 62° cone) and fire sooner (0.5 s lock), runs generous timed switches (5 s or more) 15% shorter, makes old floors give way faster and drops rubble more often in the founders' wing. **Normal** keeps the original tuning. The KESTREL boss fight in 18-18 has its own much harsher tuning on Very Hard: faster, bigger attacks, KESTREL hunting you from the fifth core, shorter stuns, a trap run to the override, a shorter escape and almost no healing. See BOSS_STATUS.md. The underworks levels are also tuned hard in themselves: fast steam cycles, a store door that shuts after 5 s, quick gratings, a fast press, a steam line over the track car.

**The Underworks (chapter 4).** Eight original levels in the abandoned service levels under the Annex, each a different kind of space: a lift lobby with dead shafts, the first test chamber with a storeroom you crawl into, an office block a laser crosses through three rooms, steam-filled service ducts, a condemned chamber with no floor (a fling), labs fallen into the coolant (hard-light bridge, press line), the pneumatic exchange, and the test track with a twelve-metre shaft lift. New systems: pneumatic tubes (passenger tubes carry you, cargo tubes carry cubes), steam jets with shut-off valves, service lifts that ride down, printed wall notices, and positional machinery, wind and drip sounds. Five recorder tapes from the foreman, three hidden rooms. Screenshots and the full level list are in docs/UNDERWORKS.md.

**Ten more levels in every chapter (x-9 to x-18).** Each chapter now has 18 levels: its first eight, then ten generated levels in that chapter's look (theme, props, light), with the chapter's guide talking you through them (KESTREL in chapters 1–2, WREN after). In chapter 18 the ten come before the KESTREL fight, which is now 18-18. They are built like the abandoned-area levels: three rooms picked for the chapter plus hard rooms on top (one extra in chapter 1, rising to four from chapter 11), so they get longer and harder through the campaign. Chapter 1 still has the blue-only device, so its extra levels have no room that needs two portals. All 180 are played from lift to exit lift by `tests/solve_abandoned.cjs extra`.

**Bonus chapter: The Suction Lines (S-1 to S-5).** Five levels on the old pneumatic exchange, between chapter 4 and chapter 5. Two new kinds of room: a passenger tube that lifts you onto a gallery high over a pit, where you switch on a second tube that carries you over the rest of it; and a relay booth, where the passenger tube through a solid bulkhead only runs while the plate in a sealed glass booth holds a cube, and the only way into the booth is a cargo tube. `tests/solve_abandoned.cjs S` plays all five.

**Endless portal falls.** Put one portal on the floor and the other on the ceiling above it and you (or a cube) fall through forever at terminal speed (42 m/s for you, 44 m/s for cubes). `tests/portal_loop.cjs` checks both over 60+ loops.

**The abandoned area (chapters 5–13).** Below the underworks: nine chapters of eight levels, including **The Salt Mine** (chapter 12: ore carts on trestle track, hoist cages up salt faces, crumbling salt ledges), each with its own look (theme, tint, props, light). Every level is a long run of puzzle rooms laid end to end (plates, two-cube interlocks, portal climbs, steam lines and valves, press lines, lasers, light bridges, passenger and cargo tubes, shuttles, collapsing catwalks, timed doors), checkpointed room by room, with lines from WREN, EVELYN and foreman Hale. **They are built to be hard:** every room runs on tight timing, and each level gets 2–4 extra hard rooms on top of its written ones (55–166 m per level). All 72 levels are played from lift to exit lift by `tests/solve_abandoned.cjs` on Very Hard. Details: docs/ABANDONED_AREA.md.

**Brutal (the default)** and **Very Hard** make both boss fights much harsher. Very Hard deals 2.5× damage, heals slowly only after 4 s out of danger, has sentries that lock on in 0.3 s, and cuts long timed switches by 30%.

**Traps in the founders' wing.** The founders' wing (chapters 14–17) has collapsing floors, falling rubble, acid and sentries inside the labs. The arrival-corridor pistons that used to start levels have been removed from every chapter.

**Apertures on gel.** Gel is drawn just in front of the surface it coats, so the gel shader cuts a hole wherever an aperture is open: an aperture on painted portal gel (or any gel) shows in full, framed by the gel around it.

The portal device uses a user-supplied fan-made textured model (`src/assets/models/device.glb`, converted from "HD Portal Gun.blend" by `tools/convert-hd-gun.py`, with trademark decals painted out). The original procedural rig is still available in Settings. See ASSET_INVENTORY.md for licensing notes. The weighted cube uses "Aperture Weighted Test Cube" by TheMoongladeForgee (Thingiverse 6855361, CC BY-SA) and the sentry uses "Portal Aperture Science Sentry turret" by swesen (Thingiverse 2963088, CC BY-NC), and KESTREL and WREN use the core shell "Wheatley Homepod Mini V2" by ryanfiller (Thingiverse 6132847, CC BY), converted by `tools/decimate-stl.py` and `tools/convert-stl.mjs` into `src/assets/models/cube.bin`, `sentry.bin` and `core.bin`.

## Testing

The tests drive the production build in headless Chromium through a small harness (`tests/helpers.cjs`).

```bash
npm run build
npx vite preview --port 4173 &   # the tests expect this server
node tests/campaign_smoke.cjs    # all 329 levels build without errors
node tests/solve_abandoned.cjs   # chapters 5-13 played lift to exit (optional arg: chapter number or level ids)
node tests/solve_deep.cjs        # scripted solves of the 8 underworks levels (chapter 4)
node tests/solve_levels.cjs      # scripted solves of 1-4, 1-8, 2-4, 2-8, 3-2, 3-4, 3-5, 3-7, 3-8, Lockdown 8-1 … 8-7 and the boss (test names 4-8, 4-8-attacks)
node tests/solve_ruins.cjs       # scripted solves of all 32 founders' wing levels (chapters 5-8)
node tests/solve_ruins.cjs "Long Jump"   # one level, by name
node tests/elevator.cjs          # the real lift ride: doors, ride up the shaft, arrival
node tests/ruins.cjs             # quakes and falling ceiling chunks in the founders' wing
node tests/solve_levels.cjs 4-8  # one level only: the whole boss fight and escape through credits and post-credits
node tests/solve_new.cjs         # scripted playthroughs of the original chambers (by original id: 1-3 ... 5-3)
node tests/weapon.cjs            # recoil, firing and orange/blue portal tests
node tests/trav.cjs; node tests/logic.cjs; node tests/edge.cjs   # the remaining chambers and portal edge cases
node tests/ui.cjs; node tests/smoke.cjs                          # menus, pause, continue, rendering
node tests/coop.cjs              # online co-op between two browsers through a local PeerJS server
node tests/webapp.cjs            # installable web app: manifest, offline start, straight into VR as the Quest app
node tests/vr.cjs                # VR on an emulated Quest 3: enter, walk, turn, fire, per-eye portals, exit
```

Each of the 329 levels has an automated solve or traversal run. The boss test plays through to the credits. See MODULE_STATUS.md.

## Architecture (`src/`)

| File | Responsibility |
| --- | --- |
| `main.js` | Bootstrap, fixed 60 Hz simulation loop with an interpolated camera, chamber flow, UI, save |
| `player.js` | Kinematic character controller: Source-style acceleration and air control (keeps flings), crouch with headroom check, roll correction after a portal |
| `portals.js` | Portal placement (fit/bump onto one flat surface, overlap avoidance, settling onto the floor), rendering, traversal helpers |
| `props.js` | Cubes (standard/redirection/cell), buttons, doors, lasers, receivers, bridges, purge fields, hazards, triggers, lifts |
| `mechanics.js` | Moving platforms, gravity conduits, energy-orb launchers and catchers, pedestal switches, logic gates (and/or/not/xor/latch/delay/hold), sockets, sentries |
| `levels/` | Data-driven chambers: `chapterN.js` hold op lists, `builder.js` turns ops into geometry and entities, `interpreter.js` builds a chamber, `actions.js` runs trigger actions |
| `themes.js` | Per-area fog, lighting, lamp colour and flicker, particles, music mood |
| `fx.js` | Ambient particles (dust, steam, embers, motes), bursts |
| `input.js` | Key bindings and rebinding |
| `assets/` | Procedural low-poly props (about 60), shared materials, and `library/`: 67 packed GLBs from the underground model library |
| `library.js` | Loads the packed underground model library (lazy chunk) for chambers that use it |
| `world.js` | Scene, physics world, collider metadata, merged static meshes |
| `audio.js` | Procedural WebAudio sound effects, spatial loops, ambience and per-area music |
| `textures.js` | Procedural canvas textures |
| `story.js` | Characters, all dialogue and archive logs |
| `companion.js` | KESTREL: procedural model, LED pixel eye, moods, follow and animation |
| `boss.js` | Final boss logic: gantry crane, bombs that can be sent back through portals, stun, 8 corrupted cores, facility collapse, escape |
| `weapon.js` | Portal device recoil, springs and firing animation |
| `levels/index.js` | Builds the 3 × 8 campaign from the level files |
| `settings.js` | Settings, quality presets, save data (localStorage) |

### How portals work

- **Rendering.** For each visible portal, a virtual camera is computed as `exit · rotY(180°) · entry⁻¹ · camera`. That view is rendered into a render target, and the portal surface samples it in screen space.
  - An oblique near plane (Lengyel's method) clips away everything behind the exit surface.
  - Recursion (portal inside portal) is rendered deepest-first with ping-pong targets.
  - Each pass is scissored to the portal's on-screen bounds.
  - The surface is a shallow recessed volume, so the view stays correct when the camera's near plane crosses the wall.
- **Traversal.** When a body enters a portal opening from the front, the wall that portal sits on stops colliding with that body. Invisible tunnel colliders behind the opening keep it from leaving the opening sideways.
  - The player uses a predicate on Rapier's character-controller queries; cubes use Rapier contact-filter hooks.
  - When the reference point crosses the plane (the eye for the player, the centre for cubes), position, velocity and orientation go through the same transform, so momentum is preserved.
  - A cube that is partly through is drawn twice, with each copy clipped at its portal plane.
- **Beams.** Lasers and bridges are raycasts that continue through portals. Lasers also bend through redirection cubes.

## Underground model library

`public/models/underground_aperture/` holds 151 original models in 26 folders (architecture, machinery, pipes, gel equipment, pneumatic tubes, salt mine, offices, puzzle devices, lighting and more). Each has a GLB, a `.collision.json`, a preview PNG and, where useful, a lighter `_lod1.glb`. Their sources are the scripts in `tools/models/catalog/`. The full list with sizes, materials, collision and animation is in `docs/MODEL_LIBRARY.md`.

Rebuild steps (the preview script starts its own server):

```
node tools/models/export.mjs      # write GLBs, LODs, collision and manifest
node tools/models/preview.cjs     # render previews and contact sheets (also proves each GLB loads)
node tools/models/inventory.mjs   # regenerate docs/MODEL_LIBRARY.md and the ASSET_INVENTORY section
node tools/models/pack.mjs        # compress the in-game subset (tools/models/ingame.json) into src/assets/library/
```

In a chamber, `builder.decor('lib:<name>', pos, yaw, opts)` places a library model with its collision and animation.

## Performance notes (Chromebook)

- The **Low** preset is the default: 0.7× render scale, half-resolution portal targets, recursion depth 1, no shadows, no anti-aliasing, at most 2 point lights per chamber.
- Medium and High raise these, and High adds shadows and recursion depth 3.
- Static geometry is merged into one mesh per material, so a typical frame is about 50 draw calls including both portal passes.
- Textures are 128–256 px canvases. Audio is synthesized, so there are no assets to download.
- Physics runs at a fixed 60 Hz with at most 5 catch-up steps per frame.

## Status

MODULE_STATUS.md lists every module, whether it is done, and how it was tested. ASSET_INVENTORY.md lists every asset.

**Status documents:**
- CAMPAIGN_STRUCTURE.md: every chapter and level.
- LEVEL_STATUS.md: per-level status and the test that verifies it.
- CHARACTER_STATUS.md: the cast.
- PUZZLE_SYSTEMS.md: every mechanic.
- BOSS_STATUS.md: KESTREL and EVELYN.
- ENVIRONMENT_STATUS.md: themes, damage effects and sound.
- PERFORMANCE_REPORT.md: presets and measured costs.
- COMPANION_STATUS.md: KESTREL's model.

**Portal placement preview.** A blue/red oval shows where the next aperture would open. It can be turned off in Settings with "Aperture placement preview".

`aperture-revolution-starter.zip` is the original uploaded prototype, kept for reference. Its code has been extracted and developed in `src/`.
