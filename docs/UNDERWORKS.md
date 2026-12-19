# Chapter 4 · The Underworks

The underworks are an original section of the campaign: the abandoned service levels, offices and test tracks
under the Annex, sealed decades ago. They sit between The Relay (chapter 3) and the Founders' Wing (chapter 5).
WREN's way out of KESTREL's locked-down Annex goes down before it goes up, and the deep lift at the bottom of
the underworks runs to the founders' labs.

All geometry, layouts, textures (procedural canvas), sounds (WebAudio synthesis), characters and dialogue are
original. No assets, maps, names or recordings from any other game are used, and no reference screenshots of
other games are stored in this repository.

Source: `src/levels/chapter_deep.js`. Scripted solves: `tests/solve_deep.cjs`. Screenshots: `docs/underworks/`.

## Areas and levels

Each level is a separate map with its own layout, start, objective, puzzle, props and sound sources. Every level
except 4-5 opens with the arrival lift; every exit is a service lift that rides **down** (deeper each level).

| Id | Name | Area | Layout | Puzzle | Story and secrets |
|---|---|---|---|---|---|
| 4-1 | Lift Graveyard | Entrance / lift complex | 20 × 30 m lobby, 12 m high; dead lift shafts, west balcony (5 m), exit ledge (4 m) | Walk-in aperture: low pale panel on the east wall, high one over the balcony. Bring the cube down to the plate; it powers the freight lift to the exit ledge | Out-of-service notices; tape 09 (lift seven) on the balcony |
| 4-2 | First Tests | Early test facility | 18 × 28 m chamber, exit ledge at 3 m, storeroom off the west wall, old observation window | The cube is locked in a storeroom: crouch through the vent, the door switch is inside. Carry the cube through a walk-in aperture up to the ledge plate | Storeroom notices |
| 4-3 | Observation Deck | Offices / observation rooms | Hall with three side offices (west, east, north), a gallery window, a crawlway to a hidden store | The emitter is in the west office, the redirection cube in the east office and the receiver in the north office. Set the cube where the doorways line up, power the emitter, turn the beam: it crosses three rooms | Tape 20; **secret** supervisor's store (crawl) |
| 4-4 | Service Ducts | Maintenance corridors | 12 m wide, 6 m high, 34 m long duct with a condemned grating over a pit | Carry the energy cell past two timed steam lines, close the valve on the third (bay 2), cross the grating (it falls), seat the cell to power the door | Tape 31; **secret** maintenance cupboard (crawl) |
| 4-5 | Condemned Chambers | Abandoned test chamber | Balcony 10 m up, no floor but a coolant strip, a tilted panel, a broken grating | Momentum: drop from the balcony into a floor aperture, fling out of the tilted panel over the coolant, then run the falling grating | Condemned notices |
| 4-6 | Damaged Labs | Damaged labs / deep works | Lab half fallen into a coolant pit, press line in front of the door | Power cell into the projector socket, bend the hard-light bridge across with apertures, carry the cube over to the plate, time the press | Fallen lab benches, broken panels |
| 4-7 | Pneumatic Exchange | Pneumatic transport / machinery | Sorting hall split by a coolant channel; a sorting office on a 5 m mezzanine; a records room | Passenger tube up to the office; cargo-pump switch; post the office cube into cargo tube 1 (it drops on the west plate) and the floor cube into cargo tube 2 (east plate); passenger tube over the channel | Tape 40; **secret** records room |
| 4-8 | The Test Track | Testing tracks / final area | 48 m track hall over a 10 m pit, a 12 m lift shaft, a vent tunnel at the bottom | Start the track car, ride it over the pit with the cube, plate powers the shaft lift, ride it down, time two steam lines to the deep lift | Last tape (the deep lift) |

Tuned to be very hard: steam lines cycle every 2.0–2.4 s with half of each cycle live, a third leak cuts across bay 2 in 4-4, the 4-2 store door shuts 5 s after the switch (less on Hard and Very Hard), gratings drop after 0.45–0.5 s, the 4-6 press cycles every 2.3 s, a steam line crosses the 4-8 track car's path and the car and the shaft lift wait only 1.5–2 s. On the default Very Hard setting hazards also do double damage and healing waits 3 s.

Difficulty rises through the chapter: one mechanic in 4-1, three to four chained mechanics by 4-7 and 4-8, timed
hazards from 4-4, and an arrival crusher in the corridor from 4-3 on.

## New systems

| System | File | What it does |
|---|---|---|
| Pneumatic tubes | `src/tubes.js` | Polyline glass tubes with brass collars, an intake bell and an outlet bell, and a power lamp. Walk into a passenger tube's mouth (or drop a cube into a cargo tube's) and you are carried along the line at 9–12 m/s and thrown out of the outlet. Options: `requires` (power signal), `signal` (pulses when a cube is delivered), `cargo` (cubes only). They are visual only, so they can run through walls and floors |
| Steam jets | `src/traps.js` `SteamJet` | A ruptured line vents on a cycle (with a sputter warning). It burns at 70 hp/s (×1.5 on Hard) and can be shut for good by a valve signal |
| Lifts that ride down | `src/elevator.js` (`down: true`) | Exit lifts in the underworks descend through a glass shaft with the chamber view built below |
| Wall notices | `builder.notice` | Printed warning signs and maintenance notes (up to four lines) |
| Ambient sound sources | `builder.ambient` | Positional loops: machinery rumble through the walls, motors, fans, wind, dripping |
| Theme `deep` | `src/themes.js`, `src/textures.js` | Stained concrete panels, rusted bolted metal, wet cracked concrete floor, dark fog, heavy flicker, dust |
| Foreman's tapes | `src/story.js` | New archive voice, FOREMAN HALE; five tapes (logs) |

## Test results

`node tests/solve_deep.cjs` plays every level from the arrival lift to the exit lift using only player actions
(walking, crouching, firing apertures, carrying, using switches, riding platforms and tubes). All eight pass. The
chapter is also in `tests/campaign_smoke.cjs` (all 72 levels build without console errors) and `tests/ruins.cjs`
(arrival crusher counts: none in 4-2, one in 4-3).

## Performance (Low preset)

The underworks use the same budget as the rest of the game: no shadows on Low, point lights capped by the quality
preset (`maxLights`), procedural 256 px textures cached per theme, low-poly props. Since the quality pass:

- Static props (columns, beams, pipes, furniture...) are merged per material when a chamber is built
  (`Builder.flushProps`), in every chapter. Moving props (pistons, gears, beacons) stay separate.
- Each pneumatic tube is two meshes (all glass, all collars) instead of one mesh per segment and collar.
- Steam is a faint plume core plus rising billboard puffs (one `Points` draw per jet).

Measured at 1280x720 on Low (SwiftShader, `renderer.info`, wide view of each level):

| Level | Draw calls before | After | Triangles |
|---|---|---|---|
| 4-1 | 191 | 122 | 58k |
| 4-2 | 189 | 132 | 51k |
| 4-3 | 175 | 118 | 44k |
| 4-4 | 216 | 149 | 42k |
| 4-5 | 97 | 61 | 35k |
| 4-6 | 163 | 115 | 47k |
| 4-7 | 399 | 211 | 73k |
| 4-8 | 197 | 139 | 49k |

For comparison, older chapters measure 51-68 calls. The underworks are still the heaviest rooms in the game (more
props and lights per room); 4-7 is the worst case. Not measured on real Chromebook hardware.

## Known limits

- The tubes have no colliders, so you can walk through the glass. They only take you when you walk into the mouth.
- No human play-testing yet: the scripted solves prove each level can be finished, not that it is well paced.
