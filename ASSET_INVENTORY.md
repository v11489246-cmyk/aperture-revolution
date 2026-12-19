# Asset Inventory

Every asset the game uses, where it lives, how complete it is, and which chambers use it.

**Sources.** Every asset is original, generated in code at runtime, except one: the portal device mesh, a user-supplied textured model (see the licensing note below). Nothing was extracted or copied from Portal, Portal 2, Portal: Revolution or any other game. Designs follow the general "clinical test facility" genre: pale panels, dark metal, hazard trim, glowing emitters. They do not reproduce any specific proprietary model, texture or logo.

**Format.** Props are procedural low-poly models built from Three.js primitives in `src/assets/models.js`. Each is built once, cached, and cloned per use, so the library is reusable rather than duplicated per level. Some have a low-detail `THREE.LOD` level, and some have animated parts (fans, arms, lights). The device mesh is a glTF binary (`.glb`). Collision for interactive props comes from the gameplay entity (Rapier colliders in `props.js` and `mechanics.js`). Decorative props get box colliders through the level op `collide: [hx, hy, hz]` where the player could bump into them.

**Level ids in "Used in".** Rows written before the campaign was restructured use the *original* chamber ids (1-1 … 5-3). New rows use the current chapter-level ids and are marked "(new id)". CAMPAIGN_STRUCTURE.md maps the two: for example, original 2-1 is now 1-5 and original 5-3 is now 3-6.

**Completion legend**

| Level | Meaning |
| --- | --- |
| Complete | Final detail for the low-spec target: proper scale, materials, used in levels |
| Basic | Recognisable and functional, but would benefit from more detail or a hand-made glTF |
| Library only | Built and available, but not yet placed in any chamber |

## 1. Facility architecture

| Asset | File | Source | Completion | Used in |
| --- | --- | --- | --- | --- |
| Portal-compatible walls: pale square tiles (0.5 m) with thin grooves, mottling, groove normal map | `src/textures.js` (`drawTiles`, `tileHeight`) | Original procedural texture | Complete | all (re-tinted per area) |
| Non-portal walls: dark quilted, padded cushions (1 m) with pinched creases, baked sheen and a normal map | `src/textures.js` (`drawPadded`, `padHeight`) | Original procedural texture | Complete | all (re-tinted per area) |
| Floors: grate and white tile | `src/textures.js` (`floor`, `whiteFloor`) | Original | Complete | all |
| Ceiling lamps | `builder.lamp` (light material) | Original | Complete | all |
| Glass partitions | `world.box(..., 'glass')` | Original | Complete | 2-2, 5-3, 3-x booths |
| Observation window frame | `models.js` `windowFrame` | Original | Basic | Chapter 3 |
| Doors and frames, with requirement lamps | `props.js` `Door` | Original | Complete | all chambers with exits |
| Lift / elevator tube (arrival) | `models.js` `liftTube` | Original | Basic | 1-2 to 5-3 |
| Exit lift, triggers the transition | `props.js` exit + `builder.departure` | Original | Complete | all |
| Pillars, I-beams, trusses | `pillar`, `ibeam`, `truss` | Original | Basic | 2-2, 4-2, 4-3 (`pillar` library only) |
| Catwalks and railings | `catwalk`, `railing` | Original | Basic | Chapters 1–5 |
| Ventilation: grilles, ducts, wall fans (animated) | `ventGrille`, `duct`, `wallFan` | Original | Basic | most chambers |
| Pipes, elbows, pipe bundles, cable runs | `pipe`, `pipeElbow`, `pipeBundle`, `cableRun` | Original | Basic | most chambers |
| Ladder, hatch | `ladder`, `hatch` | Original | Library only | none |
| Damaged panels, debris, hanging wires, puddles, vines | `brokenPanel`, `debris`, `hangingWires`, `puddle`, `vines` | Original | Basic | Chapters 1–2 |
| Coolant pits | `builder.pit` | Original | Complete | 2-1, 3-2, 4-1, 4-3, 5-1, 5-2 |

## 2. Portal and testing equipment

| Asset | File | Source | Completion | Used in |
| --- | --- | --- | --- | --- |
| Portal device (default) | `src/assets/models/device.glb`, from `tools/convert-hd-gun.py` (source: "HD Portal Gun.blend") | **User-supplied fan-made model, see note** | Complete: one 9,167-polygon PBR mesh (colour, normal, packed metalness/roughness maps, 1024 px JPEG) plus a glass core that glows in the last portal colour; lit by a small generated room environment in the viewmodel only; about 0.9 MB | first-person view, all |
| Portal device (previous CAD conversion) | `tools/convert-device.py` from `Portal_Gun.STEP` | User-supplied CAD | Superseded; the loader still accepts this older untextured format | not shipped |
| Portal device ("Original rig" setting) | `src/main.js` procedural rig | Original | Complete | optional setting |
| Portal surfaces: animated interior, wobbling rim, open animation | `src/portals.js` shaders | Original | Complete | all |
| Purge field (emancipation-style equivalent) | `props.js` field + `fieldPost` | Original design | Complete | 3-1 |
| Laser emitter and receiver | `laserEmitter`, `laserReceiver` | Original | Complete | 3-1, 3-3, 5-2, 5-3 |
| Hard-light bridge projector and bridge | `bridgeProjector` + `props.js` bridge | Original | Complete | 3-2, 3-3, 5-2 |
| Gravity conduit projector and swirl beam | `funnelProjector` + `mechanics.js` | Original | Complete | 4-1, 4-3 |
| Energy orb launcher, catcher, orb | `orbLauncher`, `orbCatcher` | Original | Complete | 4-2, 4-3, 5-1, 5-3 |
| Floor buttons / pressure plates: octagonal collar, three pistons, ribbed red pad that sinks, status lights blue→green | `floorButton` + `props.js` `FloorButton` | Original | Complete | 1-2, 2-2, 3-2, 4-1, 4-3 |
| Pedestal switch (timed / toggle): footed base, tapered square column, angled red push-button, amber→green status strip | `pedestal` + `mechanics.js` `PedestalSwitch` | Original | Complete | 1-1, 1-3, 4-3 |
| Power-cell socket | `socket` | Original | Complete | 4-2, 5-3 |
| Cube dropper | `dropper` | Original | Basic | 1-2, 2-2, 3-3, 4-1, 4-3, 5-3 |
| Moving platform / lift deck | `mechanics.js` platform mesh | Original | Complete | 2-2, 5-1 |
| Relay pylon | `relayPylon` | Original | Basic | 5-2, 5-3; boss struts in 4-8 |
| Launch pad (animated plate, ballistic launch) | `launchPad` + `mechanics.js` `LaunchPad` | Original | Complete | 3-2, 3-4 (new id) |
| Observation window (sized frame with glass) | `observationWindow` | Original | Basic | 1-4, 3-7, 4-8 and others |
| Boss strut cables and health HUD | `src/boss.js` | Original | Complete | 4-8 |
| Boss ceiling gantry: roof rails, bridge beam, trolley with warning lamp, telescoping arm; slam ring | `src/boss.js` `buildGantry` | Original | Complete | 4-8 |
| Companion ceiling rail (beam, hazard stripe, end blocks), one per large roofed hall | `src/companion.js` `buildRails` | Original | Complete | all chambers with large halls |
| Portal energy shot: tapering banded trail, glowing bolt, two spinning field rings in flight, sparks on impact (no ring on the wall) | `src/main.js` `Effects.shot` | Original | Complete | every shot |
| Chamber sign with number and progress pips | `sign` | Original | Complete | all |

## 3. Carryable objects

| Asset | File | Source | Completion | Used in |
| --- | --- | --- | --- | --- |
| Weighted test cube: supplied mesh (corner blocks, recessed face panels, a disc on every face carrying the glowing iris emblem, plus a glowing cyan ring at the disc edge); the original textured cube is kept as the far LOD (7 m+) | `src/assets/models/cube.bin` from `tools/convert-stl.mjs` (source: weighted_stoarge_cube_modern.stl from "Aperture Weighted Test Cube" by TheMoongladeForgee, Thingiverse 6855361, CC BY-SA); `props.js` `Cube.makeMesh`; far LOD `cubeGeometry('standard')` | **Fan-made model, CC BY-SA, credited** | Complete: 7,096 triangles, 4 colour groups, 65 KB | 1-2, 2-2, 3-2, 4-1, 4-3 and others |
| Redirection cube (lens) | same supplied mesh, tinted, with red emblem rings and the lens; far LOD `cubeGeometry('redirect')` | User-supplied mesh + original lens | Complete | 3-1, 3-3, 5-2, 5-3 |
| Power cell | `cubeGeometry('cell')` | Original | Complete | 4-2, 5-3 |
| Archive data slate (collectible) | `dataSlate` | Original | Complete | 1-3, 2-2, 3-1, 4-2, 5-2 |

## 4. Props and furniture

| Asset | File | Completion | Used in |
| --- | --- | --- | --- |
| Desk, chair | `desk`, `chair` | Basic | 1-3, 3-3 |
| Lab bench | `labBench` | Basic | 2-1, 2-2, 3-3, 5-1 |
| CRT terminal, monitor | `crt`, `monitor` | Basic | 1-1, 1-3, 2-2, 5-1 |
| Keyboard, mug, clipboard | `keyboard`, `mug`, `clipboard` | Library only | none |
| Whiteboard | `whiteboard` | Basic | 1-3, 3-3 |
| Filing cabinet, shelf | `cabinet`, `shelf` | Basic | 1-1, 1-3, 2-3, 3-1 |
| Server rack | `serverRack` | Basic | 2-2, 4-2, 5-1, 5-3 |
| Control panel | `controlPanel` | Basic | 4-2, 5-3 |
| Generator (animated fan) | `generator` | Basic | 4-2, 4-3 |
| Crates, barrels, toolbox | `crate`, `barrel`, `toolbox` | Basic | Chapters 1, 2, 4 |
| Security camera | `securityCamera` | Basic | 8 chambers |
| Steam vent (with particles) | `steamVent` | Basic | 2-1, 4-1, 4-3 |
| Warning beacon (animated) | `beacon` | Basic | 4-2 |
| Light cage, light strip | `lightCage`, `lightStrip` | Basic / library only | 1-3, 4-1 |

## 5. Characters and mechanical entities

| Asset | File | Completion | Used in |
| --- | --- | --- | --- |
| Sentry: supplied turret mesh (white egg body split down the middle, red eye at the front, side wings with dark gun pods, cables, three curved legs) | `src/assets/models/sentry.bin` from `tools/decimate-stl.py` + `tools/convert-stl.mjs` (source: Full_Sentry_turret.stl from "Portal Aperture Science Sentry turret" by swesen, Thingiverse 2963088, CC BY-NC; decimated from 380k to 24.9k triangles, left wing mirrored from the right); `models.js` `sentry` + `mechanics.js` `Sentry` | Complete (AI, aiming, damage, tipping) | 2-3, 5-1, 5-3 |
| PELL, maintenance robot (animated) | `pell` | Basic (decor; speaks in dialogue) | 4-1, 4-3 |
| Mechanical arm rig (animated) | `armRig` | Basic | 5-1, 5-2 |
| EVELYN (3-6) and KESTREL's boss body (18-18): hanging chassis, an original procedural design in white panels on near-black joints: a big stepped ceiling crown (lit rim and inner ring, bolts, ribs, cable glands, loose cable loops) with three jointed service arms (claw, lamp, probe) that sway on their own; a slim torso with a pinched waist, swept shoulder fins, a lit seam, vents and status lights; a long snake-like neck of 18 tapering vertebrae, each with a running light, side pistons, wires and ribbed hoses; the head is a smooth teardrop that tapers back into the neck, with a grey visor, a brow ridge, swept cheek fins with sensors, seams, a rear collar, tubes and vents, and a big eye (lens barrel, glowing ball, glowing lens ring, iris ring, eight-blade shutter, bolted bezel, bright halo). It sways slowly on layered motions, and her head tilts and nods while she speaks. EVELYN's eye is yellow, green once KESTREL takes over. Also the floor cradle and the ripper machine (telescoping claw) for the 3-6 swap, and a small screen clipped to the portal gun afterwards | `src/chassis.js` (built from primitives, ~45k triangles, 28 meshes), `src/directorate.js` (`DirectorateArm`, `CoreCradle`), `src/boss.js`; rig screen `makeRigCore()` in `main.js`. The earlier supplied chassis mesh (`chassis.bin`, `chassis_head.bin`, from a fan model) is no longer used or bundled | Complete (sway, thrash, droop, head tracking, talking tilt, arm sway, head rip, swap) | 3-6, 18-18 |
| Incinerator (3-6): wall chute with a heavy frame, hazard stripes, a glowing grille, flickering light and a row of ten counter lamps | `Incinerator` in `src/directorate.js` (procedural) | Complete | 3-6 |
| Salt mine ore cart (moving platform body): steel bed on four wheels, rusted side plates, front lamp | `makeCartMesh` in `src/mechanics.js` (procedural) | Complete | salt mine (chapter 12) |
| Salt mine hoist cage: deck with hazard trim, four corner posts, top frame, winding cable | `makeCageMesh` in `src/mechanics.js` (procedural) | Complete | salt mine (chapter 12) |
| Gel: blue jump, orange run and silver portal gel; splats and pre-painted patches (instanced discs), pipe dispensers with ballistic blobs | `src/gels.js` (procedural) | Complete | 4-1 to 7-8 |
| Traps: crushers, collapsing floor slabs, falling ceiling rubble | `src/traps.js` (procedural) | Complete | 3-6, 4-5, 7-4, every founders' wing level |
| Lift car: the supplied fan-made elevator model (a Tinkercad design, "Terrific Jaiks.stl", supplied by the project owner, who says its terms allow use): base ring, tread floor, pillars, hand rails, a back spine with pulleys and a thick roof cap; one of the file's two copies, quadric-simplified from 20.6k to 8k triangles (`tools/simplify-stl.py`), its front pillar and the rail across the doorway removed, and coloured in three classes (`tools/convert-elevator.mjs` -> `src/assets/models/elevator.bin`). Our own parts round it: glass round the back, curved sliding glass doors with rails, roof lamp and rim lights, sill light, undercarriage with lamp, roof hoist with cables and beacon; shaft with glow rings, cross-braces, cable runs, counterweight track and junction boxes; wrecked car in 3-7. Every exit is now a corridor, a stairwell of 10 lit steps down and a 14 x 15 x 10 m lift hall (pylons with light strips, gantry beams, lit footing ring) with the lift standing in the middle, white panel walls, a lit ceiling grid, light bands, pylons, consoles and a lit path; a thick hoist cable runs from the car roof up the shaft. Arrival rooms have a glowing ceiling, lit wall bands and lit floor edges | `src/elevator.js`, `src/levels/builder.js` (`departure`, `arrival`) | Complete | every level |
| Player body: the supplied figure scan ("homme-38.stl", supplied by the project owner): a man in a T-shirt and jeans, hands in his pockets; the display disc removed, quadric-simplified from 83.7k to 5.2k triangles and coloured in five classes (skin, hair, T-shirt, trousers, shoes) by `tools/convert-player.py` -> `src/assets/models/player.bin`. Seen through portals and as your co-op partner (the partner's T-shirt is orange) | `src/player.js` (`makePlayerModel`) | Complete | every level |
| VR hands: our own procedural hands (palm, heel, short wrist with no forearm, jointed fingers and thumb) in a fist round each controller, replacing the grey marker boxes; the index finger lifts off and curls with the trigger | `src/hands.js`, `src/vr.js` | Complete | VR only |
| Chamber 1-1 layout: a second supplied fan Tinkercad file ("Frantic Jofo.stl", supplied by the project owner) used only as a floor plan: round entry tower, tapered corridor, square room, tall hall, exit high in the far corner. No mesh from it is imported; the chamber is built from our own walls, boxes, props and lift | `src/levels/chapter1.js` (1-1) | Complete | 1-1 |
| KESTREL, companion core and final boss: supplied spherical core shell (off-white shell, grey bands, dark handles) with a round 16×16 LED eye (green) in the middle of the front opening, moving upper and lower eyelids (height and slant per mood: 13 expressions plus blinking), blades that slide out in hostile moods, thruster glow; the eye always turns to face the player | `src/companion.js` (runtime); shell `src/assets/models/core.bin` from `tools/decimate-stl.py` + `tools/convert-stl.mjs` (source: wheatley_hq_whole.stl from "Wheatley Homepod Mini V2" by ryanfiller, Thingiverse 6132847, CC BY; 140k → 12.1k triangles) | Complete for the low-spec target (procedural animation; no skeletal rig) | every level except 3-7 (behind glass) 3-8 (absent) and 4-8 (as the boss) |
| WREN, archive core: the same core shell, paler tint, yellow LED eye with the same eyelid expressions; free-flying, and the player can carry her (Use to pick up and set down) | `src/companion.js` `makeCompanionModel({ eye: 'yellow' })`, `Companion.pickUp/setDown`, `main.js` `use()` | Complete for the low-spec target | 3-8, chapter 4, 4-8 escape |
| Ceiling rail hanger for KESTREL (beam, trolley, lamp, telescoping shaft; fits each room's ceiling by ray cast) | `src/companion.js` `CeilingHanger` | Complete | every level with KESTREL |
| PELL as a living prop (hides, ducks, dims its eye, peeks) | `src/pell.js` using the `pell` model | Complete | 4-1, 4-3, 4-5, 4-8 |
| Emancipation grid at the end of every chamber with an exit lift (every `departure` corridor, plus 1-5's lift platform): closes portals, dissolves carried cubes | `src/props.js` `PurgeField`, `builder.departure` (field on by default) | Complete | all chambers except 3-6 (ends on the betrayal) and 4-8 (escape) |
| Breach plug: wall section that blows out (collider removed, debris, glowing rim) | `src/mechanics.js` `BreachPlug` | Complete | 3-8 (WREN's vault shutter), 4-8 (escape hole) |
| ~~LANTERN core~~ | removed and replaced by KESTREL | n/a | n/a |

## 6. Surface detail

| Detail | How it is done | Completion |
| --- | --- | --- |
| Wear, dirt, rust, scratches, stains | Per-theme procedural canvas textures (`themes.js` + `textures.js`) | Basic: tinting and noise, not hand-painted |
| Cracked / damaged panels | `brokenPanel` model; damaged theme | Basic |
| Exposed wiring | `hangingWires`, `cableRun` | Basic |
| Animated fans, warning lights, moving parts | `animateModels` (`spin`, `blink` userData) | Complete |
| Fog, dust, steam, embers, motes | `themes.js`, `fx.js` `AmbientParticles` | Complete |
| Rock-salt walls (banded pink-white strata, speckle, cracks; rust drips on metal) | `salt` entry in `textures.js` THEME_TEX | Basic: procedural |
| Drips, ripple rings, sparks | `src/ambience.js` `DamageFX` (pooled meshes) | Complete |

## 7. Audio

All sound effects, ambience and music are synthesized at runtime with WebAudio in `src/audio.js`. The one audio file is `src/assets/audio/spawn-voice.mp3`: a 17-second core announcement supplied by the project owner ("aperture_core_announcement_animated.wav", replacing their earlier 54-second recording), re-encoded mono 64 kbps (135 KB). It plays once from the old monitor in the 1-1 recovery room when you wake up, positioned in 3D so it fades as you walk away (`playClipAt`, action `{ clip }`). The exit door opens at once, and KESTREL's wake-up line follows when the recording ends.

| Asset | Completion |
| --- | --- |
| Effects: portal shots and opens, steps, jumps, landings, cube pick-up and drop, buttons, doors, lasers, orbs, sentries, secrets | Complete (procedural) |
| Spatial loops (laser hum, conduit, orb, platform motor) via PannerNode | Complete |
| Ambience per area | Complete (procedural) |
| Music: per-mood chord pad and arpeggio, original | Basic (procedural, short loops) |
| Voices | Placeholder: Web Speech API synthesis or tone blips. Replace with licensed recordings later. |

<!-- model-library:start -->
## Underground model library (`public/models/underground_aperture/`)

151 original models in 26 folders, 151 complete (built, loaded in a browser, previewed; see the checks in [docs/MODEL_LIBRARY.md](docs/MODEL_LIBRARY.md)). Requested items without a model: 0.

| Folder | Models | Triangles | GLB size |
|---|---|---|---|
| architecture | support_beam, railing, ladder, stairs, catwalk, bridge_industrial, door_frame_chamber | 8704 | 476 KB |
| concrete_structures | pillar_concrete, arch_large, tunnel_maintenance, shaft_section | 6036 | 229 KB |
| walls_and_panels | concrete_wall_panel, concrete_wall_cracked, concrete_wall_damaged, portal_wall_panel, metal_wall_panel | 4636 | 187 KB |
| floors_and_ceilings | concrete_floor_panel, metal_floor_panel, metal_grate, ceiling_panel, ceiling_broken | 4904 | 244 KB |
| doors_and_elevators | elevator_car, elevator_doors, lift_cables | 2456 | 150 KB |
| industrial_machinery | generator, turbine, electric_motor, hydraulic_piston, mechanical_arm, gear_assembly, flywheel, conveyor, industrial_fan, ventilation_unit, control_panel_industrial, support_frame, mechanical_lift, rotating_machinery | 21584 | 1078 KB |
| pump_stations | giant_pump, pressure_tank, pump_manifold | 6490 | 276 KB |
| pipes_and_valves | pipe_straight, pipe_elbow, pipe_tee_junction, pipe_cross_junction, valve_wheel, valve_assembly, pressure_gauge, pipe_rack | 7128 | 300 KB |
| cables_and_electrical | cable_tray, cable_bundle, large_cable_system, junction_box, breaker_panel, transformer | 9372 | 397 KB |
| old_offices | old_desk, office_chair, filing_cabinet, crt_monitor, keyboard, telephone, radio, microphone, paper_documents, clipboard, shelf_unit, old_computer, recording_equipment, speaker, wall_poster, wall_clock, filing_boxes, storage_container | 22028 | 973 KB |
| laboratory_equipment | lab_table, fume_hood, specimen_tank | 2828 | 137 KB |
| testing_equipment | test_console, test_dummy_rig, measurement_station | 4292 | 205 KB |
| gel_equipment | gel_tank_blue, gel_tank_orange, gel_tank_white, gel_pipe, gel_dispenser, gel_nozzle, gel_valve, gel_junction, gel_reservoir, gel_surface, gel_collector | 15012 | 630 KB |
| pneumatic_systems | pneumatic_tube_straight, pneumatic_tube_bend, tube_junction, transport_capsule, cargo_delivery, pneumatic_intake | 12368 | 390 KB |
| transportation | lift_platform, freight_cart, conveyor_platform | 2924 | 159 KB |
| storage_cubes | weighted_cube, companion_cube, laser_redirection_cube | 13224 | 395 KB |
| buttons_and_switches | floor_button, pedestal_button, wall_button, pressure_plate, lever_switch | 3710 | 190 KB |
| lasers_and_puzzle_devices | laser_emitter, laser_receiver, hardlight_bridge_emitter, excursion_funnel_emitter, energy_pellet_emitter, energy_pellet_catcher, catapult, pneumatic_device, emancipation_field_emitter, puzzle_door | 11882 | 467 KB |
| turrets_and_cameras | turret, security_camera | 2364 | 96 KB |
| lighting | fluorescent_ceiling_light, industrial_hanging_light, emergency_light, red_warning_light, blue_indicator_light, ceiling_spotlight, broken_light_fixture, wall_mounted_lamp, industrial_lighting_housing | 5730 | 239 KB |
| environmental_props | debris_pile, vines_hanging, puddle_leak | 4860 | 156 KB |
| salt_mine | rock_wall, salt_formations, mine_support, mine_tunnel, ore_cart, mine_track, suspended_bridge, cavern_platform, large_rock_formation, underground_water, distant_industrial_structure | 13762 | 531 KB |
| rock_and_caverns | rock_pillar, cavern_floor, stalactite_cluster, boulder_set | 3558 | 98 KB |
| observation_rooms | observation_window, observation_booth | 1692 | 87 KB |
| signage | sign_set, hazard_sign_board | 6044 | 313 KB |
| companion_core | companion_core | 5306 | 193 KB |

Per-model name, file, description, dimensions, materials, collision, animation and status are in [docs/MODEL_LIBRARY.md](docs/MODEL_LIBRARY.md).
<!-- model-library:end -->

## Licensing note: the portal device mesh

The current device is "HD Portal Gun.blend", uploaded by the user, who confirmed it is a fan-made model whose licence allows reuse. The file names no creator and contains no licence text; it was prepared for the Source engine (references to `.dmx` exports). Its colour map carried real-world trademark decals (two iris logos and a wordmark), which `tools/convert-hd-gun.py` paints out. **Add the creator's name to the credits when known, and confirm the licence before any public distribution.** If in doubt, switch the default to the original rig (Settings → Device model: Original rig) and remove `src/assets/models/device.glb`.

The earlier device was converted from `Portal_Gun.STEP` (author "ION", no licence stated); it is no longer shipped.

## What is still missing (the library is not complete)

- **Glossy, textured props.** The underground model library (151 original GLB models, see docs/MODEL_LIBRARY.md) replaces most procedural props underground, but it uses flat shared materials with baked vertex grime: there are no UV-unwrapped textures, normal maps or roughness maps.
- **Placement.** 67 library models are packed into the game (`src/assets/library/`, 992 KB) and dress the 64 abandoned-area chambers and tube network (81 levels, about 1,900 placements). The other 84 library models exist as files but are not placed in any chamber yet. The Underworks chapter, the main facility and the founders' wing still use the older procedural props.
- **Library puzzle entities (by decision, not missing).** The owner chose to keep the supplied models for the weighted cube, sentry turret, cores (KESTREL and WREN) and portal device. The library's own cube, turret and core are not used in the game and will not replace them.
- **Older procedural assets.** Library-only procedural props (ladder, hatch, pillar, keyboard, mug, clipboard, light strip) are still not placed in chambers.
- **Characters.** No skeletal-rigged characters. KESTREL is fully procedurally animated. PELL and EVELYN are static or simply animated props.
- **Voices.** No recorded voice acting; all voices are speech synthesis with a robotic filter.
- **Architecture.** The founders' wing reuses the facility kit with its own textures (cream tiles, rusty metal, terrazzo); it has no unique hand-made ruin props beyond procedural debris, wires and rubble.

The cube mesh is weighted_stoarge_cube_modern.stl from "Aperture Weighted Test Cube" by TheMoongladeForgee (https://www.thingiverse.com/thing:6855361, CC BY-SA). The project owner chose this variant, which carries the iris logo of the game it recreates (a trademark); for a version without it, convert Base_cube.stl from the same download instead. The sentry mesh is Full_Sentry_turret.stl from "Portal Aperture Science Sentry turret" by swesen (https://www.thingiverse.com/thing:2963088, CC BY-NC: **no commercial use**). Both are fan recreations of designs from a commercial game, so check before any commercial or wider public release. STL holds no colour, so colours are assigned per part by `tools/convert-stl.mjs`. Under CC BY-SA, changes to the cube mesh are shared under the same licence.
