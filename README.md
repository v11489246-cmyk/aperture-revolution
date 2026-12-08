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
| Reset to checkpoint | R |
| Pause (save / load, restart, settings) | Esc or P |

All keys can be rebound in Settings → Controls.

## The game

A campaign of **5 chapters and 15 test chambers**, linked by lifts. It has checkpoints, autosave, three manual save slots, chapter select with unlocks, five hidden rooms with archive logs, and a finale.

| Chapter | Area | Chambers | New mechanics |
| --- | --- | --- | --- |
| 1 Reactivation | Old Testing Wing | Awakening · Upper Landing · Timed Passage | portals, cubes, plates, timed pedestal switch |
| 2 Momentum | Damaged Laboratories | Momentum · Lift Shaft · Sentry Gallery | flings, latched lift, sentries |
| 3 Light | Test Track and observation booths | Redirection · Hard Light · Prism Lab | lasers, redirection cubes, purge field, hard-light bridges |
| 4 Undercurrent | Maintenance tunnels and the Undercroft Works | Conduit · Power Cell · Undercroft | gravity conduits (reversible), energy orbs and catchers, power-cell sockets |
| 5 Relay | Experimental Annex and Directorate Core | Calibration Annex · The Relay · Directorate Core | everything combined; the finale powers three pylons |

The story is original. LANTERN, the facility's lighting system, wakes you to reach the surface relay. THE DIRECTORATE, the oversight AI, tries to stop you. PELL is a maintenance robot. DR. VELDE is heard in archive logs. Dialogue is subtitled, and the voices are synthesized placeholders (Web Speech API, or tonal blips when speech is unavailable). No recordings or lines from any other game are used.

The portal device uses a user-supplied CAD model (`src/assets/models/device.glb`, converted from STEP by `tools/convert-device.py`). The original procedural rig is still available in Settings. See ASSET_INVENTORY.md for licensing notes.

## Testing

The tests drive the production build in headless Chromium through a small harness (`tests/helpers.cjs`).

```bash
npm run build
npx vite preview --port 4173 &   # the tests expect this server
node tests/campaign_smoke.cjs    # every chamber builds without errors
node tests/solve_new.cjs         # scripted playthroughs of 1-3, 2-2, 2-3, 3-3, 4-1, 4-2, 4-3, 5-1, 5-3
node tests/solve_new.cjs 5-3     # one scenario only
node tests/trav.cjs; node tests/logic.cjs; node tests/edge.cjs   # the remaining chambers and portal edge cases
node tests/ui.cjs; node tests/smoke.cjs                          # menus, pause, continue, rendering
```

Each of the 15 chambers has an automated solution run, from spawn to exit, or to the ending trigger in the finale. See MODULE_STATUS.md.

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
| `assets/` | Procedural low-poly model library (about 60 props) and shared materials |
| `world.js` | Scene, physics world, collider metadata, merged static meshes |
| `audio.js` | Procedural WebAudio sound effects, spatial loops, ambience and per-area music |
| `textures.js` | Procedural canvas textures |
| `story.js` | Characters, all dialogue and archive logs |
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

## Performance notes (Chromebook)

- The **Low** preset is the default: 0.7× render scale, half-resolution portal targets, recursion depth 1, no shadows, no anti-aliasing, at most 2 point lights per chamber.
- Medium and High raise these, and High adds shadows and recursion depth 3.
- Static geometry is merged into one mesh per material, so a typical frame is about 50 draw calls including both portal passes.
- Textures are 128–256 px canvases. Audio is synthesized, so there are no assets to download.
- Physics runs at a fixed 60 Hz with at most 5 catch-up steps per frame.

## Status

MODULE_STATUS.md lists every module, whether it is done, and how it was tested. ASSET_INVENTORY.md lists every asset.

`aperture-revolution-starter.zip` is the original uploaded prototype, kept for reference. Its code has been extracted and developed in `src/`.
