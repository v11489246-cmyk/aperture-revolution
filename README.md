# Aperture Revolution — browser prototype

An original browser-based 3D portal-puzzle prototype using Three.js, Rapier and Vite. It is inspired by the broad mechanics and atmosphere of Portal-style games; it does not contain Portal: Revolution's proprietary code, maps, models, textures, dialogue or recordings.

## Requirements
- Node.js 20+
- A modern browser with WebGL 2
- A computer with enough memory to run Node and Chrome

## Run locally
```bash
npm install
npm run dev
```
Open the local URL printed by Vite.

## Controls
- Click **Enter Test Chamber** to capture the mouse
- WASD: move
- Mouse: look
- Space: jump
- 1 / 2: select blue/orange portal
- Left click: attempt to place the selected portal on a supported wall

## Current prototype status
This is an initial milestone scaffold, not a finished game. Portal placement and traversal are experimental and need iterative testing, especially around portal camera rendering, wall validation, player collision, and physics edge cases. The first version uses original procedural geometry and materials.

## Next milestones
1. Correct portal surface validation and portal camera rendering.
2. Robust swept collision and momentum-preserving traversal.
3. Cube/button/door puzzle state machine.
4. Low-end Chromebook profiling and quality settings.
5. Original chapter and chamber design, dialogue, audio and save system.
