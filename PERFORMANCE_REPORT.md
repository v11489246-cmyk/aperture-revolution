# Performance Report

Target: low-end Celeron Chromebooks (integrated GPU, 4 GB RAM, Chrome OS).

## How it was measured

Measurements come from headless Chromium using **SwiftShader**, a software renderer, against the production build (`npx vite build` + `npx vite preview`).

- **Draw calls and triangles** are counted over a whole frame: every pass, portal views and the gun overlay included (`renderer.info` with `autoReset` off).
- **Simulation and render time** in SwiftShader is far slower than any real GPU. It is only useful for comparing levels with each other.
- **No measurement on a physical Chromebook was possible from here.** The frame rate on your machine is not verified. The in-game FPS counter (Settings) shows it.

## Quality presets (`src/settings.js`)

| Preset | Render scale | Portal texture scale | Portal recursion | Shadows | Antialias | Pixel-ratio cap | Max lights |
|---|---|---|---|---|---|---|---|
| **Low (default)** | 0.70 | 0.50 | 1 | off | off | 1 | 2 |
| Medium | 0.85 | 0.65 | 2 | off | off | 1 | 4 |
| High | 1.00 | 1.00 | 3 | on | on | 1.5 | 8 |

## Per-level cost

Each level was measured with the player standing in its first room, looking down it. These are whole-frame counts on the default Low preset.

| Level | Draw calls | Triangles | Entities |
|---|---|---|---|
| 1-1 Awakening | 238 | 55.5k | 8 |
| 2-4 Light Foundry | 107 | 44.8k | 16 |
| **3-6 Directorate Core** (EVELYN fight) | 343 | 174k (was 261k) | 28 |
| 4-8 The Test Track | 177 | 49.8k | 20 |
| 5-8 Floodgate Control | 150 | 56.9k | 16 |
| 9-6 Archive Lift | 161 | 50.3k | 16 |
| 11-8 Grand Finale Stage | 146 | 48.7k | 17 |
| **12-1 Mine Head** (salt mine) | 166 | 61.4k | 13 |
| **12-3 Crystal Gallery** (salt mine) | 151 | 45.3k | 23 |
| **12-8 Salt Cathedral** (salt mine) | 150 | 45.3k | 27 |
| 13-8 Headframe | 165 | 49.9k | 18 |
| 14-17 Grand Terminus (longest level, 621 m) | 125 | 68.9k | 78 |
| 15-1 Wreckage | 106 | 44.9k | 11 |
| 17-8 The Mirror Gallery | 91 | 93.5k | 13 |
| 19-1 Lockdown | 149 | 108.7k | 13 |
| 19-8 The Core Chamber (final boss) | 110 | 51.3k | 7 |

**Load check.** `tests/campaign_smoke.cjs` loads all 161 levels, runs 120 ticks in each and renders. It found no errors. That run counts only the last render pass, so it is a load check, not a cost figure.

## What keeps it cheap

- **Low preset by default:**
  - 0.7 render scale
  - half-size portal textures
  - one portal recursion level
  - no shadows, no antialiasing, pixel ratio capped at 1
- **Static batching.** Props with no moving parts are merged per material when a level is built (`builder.js`), so a room of dressing costs a few draw calls.
- **Textures:**
  - Shared, cached materials and textures per theme. All are procedural 256 px canvases, with no texture downloads.
  - Library models are glTF with LODs (`src/library.js`).
- **Pooled effects:**
  - Drips, ripples and sparks are pooled, with 10 drops on Low and 24 otherwise. Nothing allocates per frame.
  - The portal preview outline is recomputed every 4th frame.
- **One level in memory at a time.** Level geometry and entities are disposed on load.
- **Generated audio.** Music and ambient loops are synthesized in WebAudio, with no audio files to stream.
- **Reduced core shells.** EVELYN's ten backup cores and the knocked-off backup cubes use a reduced shell: 3,504 triangles instead of 12,130, made by vertex clustering in `meshGeometry(name, lite)`, keeping its colour bands. This cut 3-6's triangle count by a third.

## Known costs and risks

- **3-6 (EVELYN)** is still the most expensive level at about 340 draw calls. The ten mounted cores are separate small models with eyes and clamps. If 3-6 stutters on your Chromebook, Low quality with portal recursion 1 is the setting to keep.
- **19-1 and 17-8** run around 100k triangles. The library machines and the mirror-lab geometry account for most of that.
- **Single-file build.** `release/aperture-revolution.html` is about 7 MB because every asset is embedded. It loads once and then runs offline.
