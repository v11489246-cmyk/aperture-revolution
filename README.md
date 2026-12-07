# Aperture Revolution

An original first-person portal puzzle game for the browser, built with **Three.js**, **Rapier** physics and **Vite**. It targets Chrome on low-powered Chromebooks (Intel Celeron, 4 GB RAM).

It is inspired by the portal puzzle genre. All chambers, story, dialogue, textures and sounds are original and generated in the browser. It contains no code, maps, models, textures, voice recordings or dialogue from Portal, Portal 2 or Portal: Revolution.

## Run

```bash
npm install
npm run dev        # development server
npm run build      # production build in dist/
npm run preview    # serve the production build
```

## Controls

| Action | Input |
| --- | --- |
| Move / look | WASD (or arrows) / mouse |
| Jump / crouch | Space / Ctrl or C |
| Blue / orange portal | Left / right click (or Q / F on a touchpad) |
| Pick up / drop | E |
| Reset to checkpoint | R |
| Pause | Esc or P |

## The game

Six connected test chambers, linked by lifts, with checkpoints and saved progress:

1. **Awakening**: walk through pre-placed portals and collect the Displacement Rig.
2. **Upper Landing**: portal onto a ledge and carry a cube through a portal to a floor button.
3. **Momentum**: drop into a floor portal and launch off an angled panel across a coolant pit.
4. **Redirection**: fetch a redirection cube and bend a laser into a receiver. A purge field guards the exit.
5. **Hard Light**: send a light bridge through your portals and carry a cube across.
6. **The Relay**: combine the bridge, a redirection cube and a laser, then reach the surface relay.

The facility AI, LANTERN, speaks through subtitles and synthesized tones (there are no voice recordings).

## Architecture (`src/`)

| File | Responsibility |
| --- | --- |
| `main.js` | Bootstrap, fixed 60 Hz simulation loop with an interpolated camera, chamber flow, UI, save |
| `player.js` | Kinematic character controller: Source-style acceleration and air control (keeps flings), crouch with headroom check, roll correction after a portal |
| `portals.js` | Portal placement (fit/bump onto one flat surface, overlap avoidance, settling onto the floor), rendering, traversal helpers |
| `props.js` | Cubes (standard/redirection), buttons, doors, lasers, receivers, bridges, purge fields, hazards, triggers, lifts |
| `levels.js` | Level builder (batched static geometry) and the six chamber definitions |
| `world.js` | Scene, physics world, collider metadata, merged static meshes |
| `audio.js` | Procedural WebAudio sound effects and ambience |
| `textures.js` | Procedural canvas textures |
| `story.js` | Dialogue and chamber names |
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

## Development plan / status

- [x] Stage 1: movement, mouse look, jumping, crouching, collision
- [x] Stage 2: portal placement on valid surfaces, rendering, momentum-preserving traversal (player and cubes)
- [x] Stage 3: cubes, buttons, doors, lasers, light bridges, purge fields
- [x] Stage 4: six connected chambers, checkpoints, progression
- [x] Stage 5: original environments, lighting, synthesized sound, original story
- [x] Stage 6: title screen, pause menu, settings, save/continue, chamber select
- [ ] Next: measure on real Celeron hardware, then add more chambers, aerial faith plates, gels, and gamepad support

`aperture-revolution-starter.zip` is the original uploaded prototype, kept for reference. Its code has been extracted and developed in `src/`.
