# Underworks QA checklist (chapter 4)

Status as of the quality pass. "Yes" means it was checked by an automated test or by looking at the screenshots;
nothing here has been play-tested by a person yet. Screenshots: `docs/underworks/level_4_N_{entrance,wide,machinery,puzzle,gameplay}.png`
(regenerate with `node tests/shots_deep.cjs`, preview server running).

Legend: **Solve** = `tests/solve_deep.cjs` plays the level from the lift to the exit lift using only player actions,
on Very Hard. **Shots** = 5 screenshots taken and reviewed.

| Level | Solve | Shots | Mechanics used | Known issues |
|---|---|---|---|---|
| 4-1 Lift Graveyard | Yes | Yes | portals, cube, plate, freight lift | none known |
| 4-2 First Tests | Yes | Yes | crawlway, timed store door, portals, plate | none known |
| 4-3 Observation Deck | Yes | Yes | laser, redirection cube, switch, latch | beam costs health if you stand in it (intended) |
| 4-4 Service Ducts | Yes | Yes | steam jets, valve, power cell, collapsing grating | none known |
| 4-5 Condemned Chambers | Yes | Yes | portal fling, coolant, collapsing slabs | the fling must be lined up well; hard on purpose |
| 4-6 Damaged Labs | Yes | Yes | power cell, light bridge through portals, plate, press | stepping onto the bridge at an angle can catch its edge (test now lines up square) |
| 4-7 Pneumatic Exchange | Yes | Yes | passenger and cargo tubes, pump switch, two plates | heaviest level for draw calls (211 on Low) |
| 4-8 The Test Track | Yes | Yes | track car, lift platform, steam over track and tunnel | none known |

Systems checked in this pass:

| System | Status | How it was checked |
|---|---|---|
| Object throwing (G) | Works | `solve_deep.cjs` "Throw": a carried cube flies 5.3 m and lands on the floor |
| Column/beam architecture | Works | all 8 solves still pass with the new geometry; screenshots |
| Steam visuals | Reworked | puffs + faint core; screenshots of 4-4 |
| Brighter theme lighting | Done | screenshots |
| Static prop batching | Works | full suite passes; draw-call table in UNDERWORKS.md |

Not done / honest gaps:

- No human play-test; pacing and difficulty are judged only by the scripted solves and the health they lose.
- Not measured on a real Celeron Chromebook; numbers come from SwiftShader in the test container.
- Props are original low-poly primitives, not sculpted models.
