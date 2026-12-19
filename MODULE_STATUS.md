# Module Status

Status legend:

| Status | Meaning |
| --- | --- |
| **Done** | Works in the game and was verified, by automated test where noted |
| **Partial** | Works, but is limited in a way described here |
| **Not started** | Not implemented |

**Tests.** They run against the production build in headless Chromium (see README → Testing). "Solve test" means a scripted playthrough from spawn to the exit lift (or the ending trigger), using the same inputs and physics a player would.

**Campaign verification (all 15 chambers solved by script):**

| Chamber | Covered by |
| --- | --- |
| 1-1 Awakening, 1-2 Upper Landing | `trav.cjs`, `logic.cjs` |
| 1-3 Timed Passage | `solve_new.cjs` |
| 2-1 Momentum | `trav.cjs` |
| 2-2 Lift Shaft, 2-3 Sentry Gallery | `solve_new.cjs` |
| 3-1 Redirection, 3-2 Hard Light | `logic.cjs`, `trav.cjs` |
| 3-3 Prism Lab | `solve_new.cjs` |
| 4-1 Conduit, 4-2 Power Cell, 4-3 Undercroft | `solve_new.cjs` |
| 5-1 Calibration Annex | `solve_new.cjs` |
| 5-2 The Relay | `logic.cjs` |
| 5-3 Directorate Core | `solve_new.cjs` (repeated 10/10 runs) |

`campaign_smoke.cjs` builds every chamber with no console errors.

## 1. Gameplay

### Player and movement (`src/player.js`)

| Module | Status | Notes / how tested |
| --- | --- | --- |
| First-person controller (Rapier kinematic character controller) | Done | All solve tests drive it |
| Walk, sprint (Shift), crouch (Ctrl/C, headroom check), jump, fall, land (sound and camera dip) | Done | trav/solve tests; landing feedback seen in play |
| Collision, autostep, slopes, ledge-corner unsnag | Done | 5-1 shuttle test reproduced a ledge snag; fixed with a skin-height retry |
| Momentum preservation (air control keeps flings) | Done | 2-1 fling test |
| Moving platforms and lifts (ride, carry delta, deck clamp) | Done | 2-2 lift and 5-1 shuttle solve tests |
| Mouse look, sensitivity, invert Y, FOV | Done | Settings UI test |

### Portal system (`src/portals.js`)

| Module | Status | Notes / how tested |
| --- | --- | --- |
| Two linked portals, blue and red | Done | |
| Placement on valid (white) surfaces; rejected on metal and glass; fit and bump onto one flat surface; settling onto the floor (up to 2 m) | Done | edge.cjs; 5-3 test found the settle limit too short and it was fixed |
| Rendering: oblique near plane, recursion by preset, animated interior and rim, open animation | Done | edge.cjs (near-plane and at-plane cases) |
| Seamless traversal with rotation and velocity transform, momentum preserved | Done | trav.cjs, 2-1 |
| Cubes, sentries and cells through portals (dual-clipped render) | Done | 1-2, 5-3 tests carry objects through |
| Loose cubes through portals on their own (thrown, dropped, sliding): the physics step now passes an event queue so the cube contact filter actually runs (without one Rapier skips the hooks, and a cube hit the wall behind an aperture); a portal funnel steers a cube heading for an aperture into the middle of the opening (0.75 m catch margin round the rim) and nudges a cube resting on a floor portal's rim in | Done | tests/cube_funnel.cjs (off-centre wall throw, high throw, off-centre drop, rim rest) |
| Beams through portals (lasers, bridges, conduits, orbs) | Done | 3-2, 3-3, 4-1, 4-2, 4-3 tests |
| Placement feedback (crosshair arcs show which portals exist; denied sound and fizzle) | Done | |
| Two portals on one wall plane | Done | Bug found in 5-3 (stale inside flag let the player fall through the wall); fixed and covered by the 5-3 test |

### Physics and object interaction

| Module | Status | Notes |
| --- | --- | --- |
| Pick up, carry (also through portals), rotate (Z/X, 45° steps), release | Done | |
| Weighted cube, redirection cube, power cell | Done | Redirection cubes at rest ease to the nearest 45° (aim assist) |
| Buttons / pressure plates, doors with requirement lamps, sockets (mechanical locks) | Done | |
| Moving platforms | Done | |
| Physics objects with momentum and collisions; fizzle and respawn via droppers | Done | |

### Puzzle mechanics (`src/props.js`, `src/mechanics.js`)

| Module | Status | Used in |
| --- | --- | --- |
| Laser emitters, receivers, redirection | Done | 3-1, 3-3, 5-2, 5-3 |
| Hard-light bridges (also through portals) | Done | 3-2, 3-3, 5-2 |
| Gravity conduits (tractor funnels), reversible by signal, through portals | Done | 4-1, 4-3. Crossing beams keep the rider on their own segment |
| Timed and toggle switches; logic gates (and/or/not/xor/latch/delay/hold) | Done | 1-3, 2-2, 4-3 |
| Energy orbs (bounce, travel through portals, kill on contact, knock sentries) and catchers | Done | 4-2, 4-3, 5-1, 5-3 |
| Sentries (view cone, lock-on, damage, tip over when set down or hit by an orb) | Done | 2-3, 5-1, 5-3 |
| Purge field (removes portals and carried objects) | Done | 3-1 |
| Multi-stage rooms (several sub-goals feed one door) | Done | 4-2, 4-3, 5-1, 5-3 (three pylons) |
| Momentum / falling puzzles | Done | 2-1 |
| Vertical traversal | Done | 1-2, 2-2, 5-3 |
| Gels (`src/gels.js`): jump gel (bounce ≥3 m, wall kick, cubes bounce), run gel (≈17 m/s, low friction), portal gel (any non-glass static surface takes an aperture); pre-painted patches, splats that merge, newer gel paints over older; pipe dispensers whose blobs fly ballistically, pass through apertures and splat | Done | Chapters 5–8; tests/solve_ruins.cjs |
| Traps (`src/traps.js`): crushers (kill, respawn cubes, stop on a signal), collapsing floor slabs (reset on respawn), falling ceiling rubble with quakes (hurts once; never aimed at where you stand) | Done | 4-5, 7-4, founders' wing; tests/ruins.cjs |
| Arrival crusher gauntlets: removed from every chapter at the user's request (levels start without pistons in the arrival corridor) | Removed | tests/ruins.cjs asserts none are built |
| Final boss overload and restore (`src/boss.js`): after 8 cores KESTREL overloads, the override run opens, the override returns EVELYN's head and ejects KESTREL onto the floor | Done | solve_levels `4-8`, `4-8-attacks` |
| Core swap (`src/directorate.js`): 3-6 is a circular arena; EVELYN watches but does not attack. KESTREL is seated in the floor cradle, a maintenance trap route (crushers, steam, collapsing slabs) leads to a control room behind glass, a spring-plate ring guards the override, and the press runs the head-ripping swap (`CoreCradle` ripper); her core becomes the rig screen | Done | 3-6; tests/solve_new.cjs (`5-3`) |
| Architecture detail pass (`src/detail.js`): trim, ribs, conduits, fixtures, ceiling beams, light fittings, ducts and floor seams on every level's own walls, ceilings and floors; portal surfaces left plain | Done | All levels. tests/campaign_smoke.cjs loads all 329 with it; draw-call cost in PERFORMANCE_REPORT.md |
| Rooms that interconnect *within* a chamber beyond simple adjacency | Partial | Chambers connect in sequence by lifts; no hub map |

## 2. Environments (`src/themes.js`, `src/levels/`)

| Area | Status | Chambers |
| --- | --- | --- |
| Old test chambers / abandoned facility | Done | Chapter 1 (theme `old`) |
| Damaged laboratories | Done | Chapter 2 (`damaged`: flicker, debris, wires) |
| Clean test track and observation rooms | Done | Chapter 3 (`clean`; booths behind glass) |
| Maintenance tunnels and underground industrial areas | Done | Chapter 4 (`maintenance`, `industrial`: steam, embers, pipes) |
| Storage and machinery | Done | 4-2, 4-3 |
| Experimental facility | Done | 5-1, 5-2 (`experimental`) |
| Elevators and transition corridors | Done | Detailed lift car with curved doors that open and close; you ride up the shaft into each level and out of it (`src/elevator.js`); the exit shaft is glass and the car has a window band, so on the way up you see other test chambers (plain boxes with edge frames and lit windows, joined by box corridors) placed clear of the level; in 3-6 the lift is pushed down, breaks apart and you fall; tests/elevator.cjs |
| Founders' wing (old crumbling labs) | Done | Chapters 5–8 and 3-7, 3-8 (`ruins`: sepia, dust, quakes, falling rubble) |
| The Underworks (chapter 4): eight original abandoned underground levels (lift graveyard, first tests, observation offices, service ducts, condemned chamber, damaged labs, pneumatic exchange, test track); theme `deep` | Done | tests/solve_deep.cjs (all 8 solved start to finish); docs/UNDERWORKS.md |
| Pneumatic transport tubes (`src/tubes.js`): passenger and cargo tubes, power signal, delivery signal | Done | 4-7 solve: passenger tube up, cargo tubes to both plates, crossing tube |
| Steam jets with shut-off valves (`src/traps.js` SteamJet) | Done | 4-4 and 4-8 solves time the jets; 4-4 closes a valve; 3-6 and 18-18 trap routes |
| Spring-plate ring (`src/traps.js` SpringRing, builder op `springRing`): hinged plates round a dais that flash, kick up and throw the player out; re-cock after ~2–2.6 s | Done | 3-6 (10 plates), 18-18 (12 plates); solve_new 5-3, solve_levels 4-8 |
| Circular arena wall (builder op `arenaRing`): rotated wall segments with tiers, light band and door gaps; `detail: true` adds pillars, a second light band, balcony rail, cornice, lit tier edges, ceiling beams and light rings, floor rings and inlays (all merged into the level's batches) | Done | 3-6 |
| Core-swap ripper (`src/directorate.js` CoreCradle): telescoping claw pulls KESTREL under, tears EVELYN's head off into the pit, rams KESTREL into the socket | Done | 3-6; solve_new 5-3 |
| Exit lifts that ride down (`down: true`), wall notices, positional ambient sound sources | Done | Every underworks level |
| The abandoned area (chapters 5-13, 72 levels of 55-166 m, the salt mine included): levels built from 15 puzzle-room types (the salt mine adds the ore cart, the hoist cage and crumbling salt ledges), each level hardened with tighter timing and 2-4 extra hard rooms laid end to end, room checkpoints, ten new themes with tinted surfaces and prop palettes, chapter intros and a line per level (`src/levels/chapter_abandoned.js`) | Done | tests/solve_abandoned.cjs: all 72 levels played lift to exit, room by room; docs/ABANDONED_AREA.md |
| Object throwing (G) | Done | solve_deep.cjs "Throw" |
| Static prop batching and 24 m slice merging with distance culling past the fog (camera and both apertures) | Done | full suite; draw-call tables in docs |
| Finale environment | Done | 5-3 Directorate Core (`finale` theme) |

Each theme sets its own fog, lighting colours, lamp flicker, particles and music mood, plus per-area dressing.

## 3. Campaign and progression

| Module | Status | Notes |
| --- | --- | --- |
| 4 chapters × exactly 8 levels (32) with fixed slot roles: intro, new mechanic, combine, larger chamber, advanced, multi-stage, difficult, finale | Done | Enforced at load; each level has a scripted solve or traversal test. See CAMPAIGN_STRUCTURE.md |
| Checkpoints | Done | Trigger volumes; R returns to the last one |
| Autosave and continue | Done | `ar.save.v2`; ui.cjs tests continue |
| Manual save / load slots (3, pause menu) | Done | |
| Chapter select: name, description, 8 slots (completed / unlocked / locked), chapter progress, overall % | Done | Any unlocked level can be replayed; save v2 records completed levels and migrates v1 saves |
| Secrets: 5 hidden rooms with archive logs, tracked in an extras summary | Done | |
| Environmental storytelling | Done | Logs, dressing, signage |
| Final boss (4-8): all-white arena; KESTREL's bombs sent back through portals stun it; 8 corrupted cores attached to its head; the 8th sets off the facility collapse | Done | See BOSS_STATUS.md; the `4-8` and `4-8-attacks` tests pass |
| Escape: facility collapse (blasts, debris, 45 s timer), WREN's wall breach (`BreachPlug`), tunnel the core's rails can't reach | Done | The `4-8` test walks through the hole and reaches the ending |
| WREN, archive core (companion styles, own eye palette, own voice and barks) on her own ceiling rails: on your left, set in from the wall (0.38 of the hall's width), hanging about 1.45 m above your body centre and always 1 m clear of whatever is under her; yellow trolley lamp | Done | Freed in 3-8 (test checks caged → following); travels with you through chapters 4–9 |
| PELL hides from hostile KESTREL (`src/pell.js`) | Done | Boss test checks PELL hid at least once; placed in 4-1, 4-3, 4-5, 4-8 |
| Chapter 9 · Lockdown (9-1 … 9-7) and Archive Vault (3-8) | Done | Scripted solves for all eight in solve_levels.cjs |
| Ending: boss power-down, escape, ending dialogue, credits, post-credits scene | Done | The `4-8` test reaches credits and post-credits and checks the save has `finished` |

## 4. Story and characters (`src/story.js`)

| Module | Status | Notes |
| --- | --- | --- |
| Original characters: KESTREL (companion, later the boss), EVELYN, PELL, DR. VELDE | Done | All writing is original. KESTREL replaces LANTERN everywhere; see COMPANION_STATUS.md |
| KESTREL companion: procedural model, LED pixel eye (6 iris shapes, rectangular pupil, lids, eye tracking), 13 moods, independent arms, floating follow, mood-tagged lines, contextual barks | Done | Exported GLB in `src/assets/models/kestrel.glb` |
| Story arc: friendly companion → betrayal (3-6) → hostile (3-7) → WREN freed (3-8) → Lockdown (ch. 4) → boss and escape (4-8) | Done | |
| Dialogue sequences, chapter interstitials, trigger-driven lines | Done | |
| Subtitles with speaker colours and size setting | Done | |
| Voice placeholders (Web Speech API per-speaker pitch and rate, tone fallback) | Done (placeholder) | Real recordings can replace them later |
| Dialogue controls (subtitles on/off, voice on/off, rate, KESTREL pitch and roughness) | Done | |

## 5. Graphics and audio

| Module | Status | Notes |
| --- | --- | --- |
| 3D environments, materials, procedural textures | Partial | Coherent and themed, but built mostly from primitives (see ASSET_INVENTORY.md) |
| Dynamic point lights (capped per preset), flicker | Done | |
| Shadows | Done on High | Off on Low and Medium for Chromebooks |
| Fog, particles, portal effects, animated props | Done | |
| Ambient sounds, spatial effects, footsteps, interaction sounds | Done | Procedural WebAudio |
| Original music | Partial | Procedural per-mood loops; simple |
| Audio settings (master, sfx, ambience, music, voice) | Done | |

## 6. User interface

All of the following are **Done**:

- Main menu, New Game, Continue (tested by ui.cjs), Chapter select
- Settings: difficulty (Normal / Hard, `src/difficulty.js`), graphics preset, render scale, FOV, sensitivity, invert Y, audio volumes, subtitles, device model
- Key rebinding: capture; a key moved to a new action is cleared from its old one; reset; stored in settings
- Pause menu: restart from checkpoint, restart chamber, save and load slots, archive logs, settings, quit (tested by ui.cjs)
- Crosshair: blue and red split arcs that fill when each portal is placed
- Interaction prompts: pick up, use switch, cube type
- Subtitles
- Credits

| Module | Status | Notes |
| --- | --- | --- |
| Loading screen | Partial | Shown on startup and on errors or context loss; chamber changes use a fade |

## 7. Technical

| Requirement | Status | Notes |
| --- | --- | --- |
| Three.js + Vite + JavaScript + Rapier | Done | |
| Separate modules, documented | Done | README → Architecture |
| Reusable puzzle components and a data-driven level system | Done | Levels are op lists in `src/levels/*.js`, composed into chapters by `src/levels/index.js` |
| Graphics presets incl. low-performance mode (default Low) | Done | |
| No memory leaks across chamber loads | Done | Six load cycles over three chambers kept 149 geometries / 19 textures constant |
| Error handling | Done | Chamber build wrapped in try/catch; startup failure message; WebGL context loss pauses and reloads into the autosave (tested with `WEBGL_lose_context`) |
| Runs in a browser, no install | Done | |
| Online co-op (2 players) | Partial | `src/coop.js`: host/join by room code (PeerJS/WebRTC), level sync, partner avatar with collider, shared portal pair, partner presses floor buttons, cube sync (host owns free cubes, each player owns the cube they carry), switch presses, either player finishes the level, the guest's save is left alone. Tested between two headless browsers on one machine through a local PeerJS server (`tests/coop.cjs`); not tried over the internet or with the public server. Timed hazards, lasers and enemies are simulated on each side separately |
| VR headsets (WebXR) | Partial | `src/vr.js`: Enter VR button (shown when the browser reports `immersive-vr`), head-tracked view, left-stick walking, snap turn, controller aiming and firing, the device on the right controller, your own hands on both controllers (no arms; the index finger follows the trigger), per-eye portal views, in-headset subtitles and prompts. Tested only on an emulated Meta Quest 3 (`tests/vr.cjs`, iwer); not tried on a real headset |
| Measured on real Celeron hardware | Not started | Only measured under SwiftShader software rendering (a pessimistic ~10 fps) |

## Not done / next steps

- Hand-modelled glTF props and richer texture sets (largest gap; see ASSET_INVENTORY.md).
- Recorded, licensed voice acting to replace the speech-synthesis placeholders.
- A ride-along elevator sequence between chapters.
- Human play-testing of all 32 levels and of boss difficulty. Only scripted solves have been run.
- Profiling on actual Celeron Chromebook hardware.
- Gamepad support.

| Endless portal falls (floor portal under ceiling portal) | Done | tests/portal_loop.cjs: player 63 loops at 42 m/s, cube 44 loops at 44 m/s, no errors |
| Ten generated levels per chapter (x-9 .. x-18, 180 levels), save format v7 | Done | solve_abandoned.cjs extra: ALL PASSED (180) on Brutal; campaign_smoke loads all 329 levels, no errors |
| Bonus chapter The Suction Lines (S-1 .. S-5): suction-gallery and relay-booth rooms | Done | solve_abandoned.cjs S: ALL PASSED (5) on Brutal |
