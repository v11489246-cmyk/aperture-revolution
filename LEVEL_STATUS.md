# Level Status

329 levels: 18 chapters of exactly 18 levels each, plus the 5-level bonus chapter The Suction Lines. The table lists levels x-1 to x-8 of each chapter; the 180 generated levels x-9 to x-18 and S-1 to S-5 are listed at the end. Generated from the live level list (`src/levels/index.js`) and the per-level test column of CAMPAIGN_STRUCTURE.md.

**Playable** means two things. The level loads without errors, and a scripted run has finished it from the arrival lift to the exit on Brutal (the default difficulty). The run uses only player actions. For the boss level, the run goes through to the credits. "Verified by" names the test file (`tests/`).

**Last full run:** see the summary at the end of this file.

## Not finished / known gaps

- **Uneven hardening.** The extra rooms and tighter room timing were only added to the generated abandoned-area chapters and the Salt Mine (chapters 5–13, 72 levels). The hand-built chapters (1–4 and 14–18) keep their layouts and lengths. They are harder only through the stronger Very Hard settings: damage, sentries, timers, floor collapse.
- **The Tube Network chapter is removed** at the owner's request, along with its five tube-line room types. Saves made inside it resume at the start of Founders' Wing (save v6 migration).
- **The Pump Station** from the master brief is not a separate chapter. Pump rooms appear in chapter 5 (The Flooded Galleries), 3-6's brine pumps and 12-4 (Brine Pumps).
- **The final boss** keeps the structure the owner designed earlier: bomb stun, then 8 corrupted cores, then collapse and escape. It does not follow the brief's four-phase pursuit/puzzle/environmental/final outline. See BOSS_STATUS.md.

## Chapter 1: Reactivation

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 1-1 | Awakening | old | Playable (layout after a fan Tinkercad blockout: glass entry pod; three staggered steam jets in the tapered corridor; carry the recovery-bay cube through the fixed apertures onto the plate that unlocks the stairs; a gallery switch opens the exit for 2.6 s, so sprint the gallery) | logic, trav, chamber_1_1 |
| 1-2 | Upper Landing | old | Playable | logic, edge, trav |
| 1-3 | Timed Passage | old | Playable | solve_new |
| 1-4 | Proving Hall | old | Playable | solve_levels |
| 1-5 | Momentum | damaged | Playable | trav, weapon |
| 1-6 | Lift Shaft | damaged | Playable | solve_new |
| 1-7 | Sentry Gallery | damaged | Playable | solve_new |
| 1-8 | The Shortcut | old | Playable | solve_levels |

## Chapter 2: Currents

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 2-1 | Redirection | clean | Playable | logic |
| 2-2 | Hard Light | clean | Playable | solve_new |
| 2-3 | Prism Lab | clean | Playable | solve_new |
| 2-4 | Light Foundry | clean | Playable | solve_levels |
| 2-5 | Conduit | maintenance | Playable | solve_new |
| 2-6 | Power Cell | industrial | Playable | solve_new |
| 2-7 | Undercroft | industrial | Playable | solve_new |
| 2-8 | Crosscurrent | clean | Playable | solve_levels |

## Chapter 3: The Relay

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 3-1 | Calibration Annex | experimental | Playable | logic |
| 3-2 | Launch Pads | experimental | Playable | solve_levels |
| 3-3 | The Relay | experimental | Playable | logic |
| 3-4 | Skyworks | experimental | Playable | solve_levels |
| 3-5 | Logic Hall | experimental | Playable | solve_levels |
| 3-6 | Directorate Core (circular arena, maintenance trap route, spring plates, head-ripping swap) | finale | Playable | solve_new (`5-3`) |
| 3-7 | The Breach | ruins | Playable | solve_levels |
| 3-8 | Archive Vault | ruins | Playable | solve_levels |

## Chapter 4: The Underworks

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 4-1 | Lift Graveyard | deep | Playable | solve_deep |
| 4-2 | First Tests | deep | Playable | solve_deep |
| 4-3 | Observation Deck | deep | Playable | solve_deep |
| 4-4 | Service Ducts | deep | Playable | solve_deep |
| 4-5 | Condemned Chambers | deep | Playable | solve_deep |
| 4-6 | Damaged Labs | deep | Playable | solve_deep |
| 4-7 | Pneumatic Exchange | deep | Playable | solve_deep |
| 4-8 | The Test Track | deep | Playable | solve_deep |

## Chapter 5: The Flooded Galleries

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 5-1 | Wet Intake | flooded | Playable | solve_abandoned |
| 5-2 | Pump Room Nine | flooded | Playable | solve_abandoned |
| 5-3 | Overflow Channel | flooded | Playable | solve_abandoned |
| 5-4 | Silt Gallery | flooded | Playable | solve_abandoned |
| 5-5 | Sluice Gate | flooded | Playable | solve_abandoned |
| 5-6 | Drowned Offices | flooded | Playable | solve_abandoned |
| 5-7 | Turbine Well | flooded | Playable | solve_abandoned |
| 5-8 | Floodgate Control | flooded | Playable | solve_abandoned |

## Chapter 6: Cold Storage

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 6-1 | Freezer Lobby | cold | Playable | solve_abandoned |
| 6-2 | Sample Racks | cold | Playable | solve_abandoned |
| 6-3 | Thaw Line | cold | Playable | solve_abandoned |
| 6-4 | Cold Room Twelve | cold | Playable | solve_abandoned |
| 6-5 | Frost Shaft | cold | Playable | solve_abandoned |
| 6-6 | Specimen Vault | cold | Playable | solve_abandoned |
| 6-7 | Compressor Hall | cold | Playable | solve_abandoned |
| 6-8 | Deep Freeze | cold | Playable | solve_abandoned |

## Chapter 7: The Foundry

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 7-1 | Slag Run | foundry | Playable | solve_abandoned |
| 7-2 | Casting Floor | foundry | Playable | solve_abandoned |
| 7-3 | Mould Store | foundry | Playable | solve_abandoned |
| 7-4 | Crucible Lift | foundry | Playable | solve_abandoned |
| 7-5 | Quench Tanks | foundry | Playable | solve_abandoned |
| 7-6 | Press Line | foundry | Playable | solve_abandoned |
| 7-7 | Pattern Shop | foundry | Playable | solve_abandoned |
| 7-8 | Blast Furnace | foundry | Playable | solve_abandoned |

## Chapter 8: The Overgrowth

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 8-1 | Root Cellar | overgrown | Playable | solve_abandoned |
| 8-2 | Trellis Hall | overgrown | Playable | solve_abandoned |
| 8-3 | Seed Bank | overgrown | Playable | solve_abandoned |
| 8-4 | Canopy Walk | overgrown | Playable | solve_abandoned |
| 8-5 | Fungus Lab | overgrown | Playable | solve_abandoned |
| 8-6 | Greenhouse Four | overgrown | Playable | solve_abandoned |
| 8-7 | Pollen Ducts | overgrown | Playable | solve_abandoned |
| 8-8 | The Wild Atrium | overgrown | Playable | solve_abandoned |

## Chapter 9: The Records Vaults

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 9-1 | Index Room | vaults | Playable | solve_abandoned |
| 9-2 | Card Catalogue | vaults | Playable | solve_abandoned |
| 9-3 | Microfilm Stacks | vaults | Playable | solve_abandoned |
| 9-4 | Sorting Office | vaults | Playable | solve_abandoned |
| 9-5 | Restricted Files | vaults | Playable | solve_abandoned |
| 9-6 | Archive Lift | vaults | Playable | solve_abandoned |
| 9-7 | Shredder Hall | vaults | Playable | solve_abandoned |
| 9-8 | Hale's Office | vaults | Playable | solve_abandoned |

## Chapter 10: The Generator Halls

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 10-1 | Switchgear | generator | Playable | solve_abandoned |
| 10-2 | Busbar Gallery | generator | Playable | solve_abandoned |
| 10-3 | Cooling Loop | generator | Playable | solve_abandoned |
| 10-4 | Turbine Floor | generator | Playable | solve_abandoned |
| 10-5 | Capacitor Bank | generator | Playable | solve_abandoned |
| 10-6 | Relay Room | generator | Playable | solve_abandoned |
| 10-7 | Dynamo Pit | generator | Playable | solve_abandoned |
| 10-8 | Main Breaker | generator | Playable | solve_abandoned |

## Chapter 11: The Sunken Arena

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 11-1 | Spectator Ramp | sunken | Playable | solve_abandoned |
| 11-2 | Flooded Stalls | sunken | Playable | solve_abandoned |
| 11-3 | Broadcast Booth | sunken | Playable | solve_abandoned |
| 11-4 | Arena Floor | sunken | Playable | solve_abandoned |
| 11-5 | Scoreboard Gantry | sunken | Playable | solve_abandoned |
| 11-6 | Green Room | sunken | Playable | solve_abandoned |
| 11-7 | Undercroft | sunken | Playable | solve_abandoned |
| 11-8 | Grand Finale Stage | sunken | Playable | solve_abandoned |

## Chapter 12: The Salt Mine

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 12-1 | Mine Head | salt | Playable | solve_abandoned |
| 12-2 | Hoist Station | salt | Playable | solve_abandoned |
| 12-3 | Crystal Gallery | salt | Playable | solve_abandoned |
| 12-4 | Brine Pumps | salt | Playable | solve_abandoned |
| 12-5 | Collapsed Drift | salt | Playable | solve_abandoned |
| 12-6 | Storage Caverns | salt | Playable | solve_abandoned |
| 12-7 | The Deep Seam | salt | Playable | solve_abandoned |
| 12-8 | Salt Cathedral | salt | Playable | solve_abandoned |

## Chapter 13: The Great Shaft

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 13-1 | Shaft Foot | shaft | Playable | solve_abandoned |
| 13-2 | Ring Gallery One | shaft | Playable | solve_abandoned |
| 13-3 | Counterweight Room | shaft | Playable | solve_abandoned |
| 13-4 | Ring Gallery Two | shaft | Playable | solve_abandoned |
| 13-5 | Cable Vault | shaft | Playable | solve_abandoned |
| 13-6 | Ring Gallery Three | shaft | Playable | solve_abandoned |
| 13-7 | Winding House | shaft | Playable | solve_abandoned |
| 13-8 | Headframe | shaft | Playable | solve_abandoned |

## Chapter 14: Founders' Wing

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 14-1 | Wreckage | ruins | Playable | solve_ruins |
| 14-2 | Pipeworks | ruins | Playable | solve_ruins |
| 14-3 | Stepping Stones | ruins | Playable | solve_ruins |
| 14-4 | Assembly Hall | ruins | Playable | solve_ruins |
| 14-5 | Crumbling Bridge | ruins | Playable | solve_ruins |
| 14-6 | Signal Tower | ruins | Playable | solve_ruins |
| 14-7 | Sentry Bounce | ruins | Playable | solve_ruins |
| 14-8 | Founders' Atrium | ruins | Playable | solve_ruins |

## Chapter 15: The Speedworks

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 15-1 | Long Jump | ruins | Playable | solve_ruins |
| 15-2 | Outrun | ruins | Playable | solve_ruins |
| 15-3 | High Arc | ruins | Playable | solve_ruins |
| 15-4 | Paint the Runway | ruins | Playable | solve_ruins |
| 15-5 | Dash and Carry | ruins | Playable | solve_ruins |
| 15-6 | Express Lane | ruins | Playable | solve_ruins |
| 15-7 | Breakneck | ruins | Playable | solve_ruins |
| 15-8 | The Speedworks | ruins | Playable | solve_ruins |

## Chapter 16: The Mirror Labs

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 16-1 | First Coat | ruins | Playable | solve_ruins |
| 16-2 | Paint Job | ruins | Playable | solve_ruins |
| 16-3 | Across the Divide | ruins | Playable | solve_ruins |
| 16-4 | Beam Splitter | ruins | Playable | solve_ruins |
| 16-5 | Shelf Life | ruins | Playable | solve_ruins |
| 16-6 | Fling Coat | ruins | Playable | solve_ruins |
| 16-7 | Silver Backs | ruins | Playable | solve_ruins |
| 16-8 | The Mirror Gallery | ruins | Playable | solve_ruins |

## Chapter 17: The Long Climb

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 17-1 | Mixed Coats | ruins | Playable | solve_ruins |
| 17-2 | Coated Express | ruins | Playable | solve_ruins |
| 17-3 | Bounce House | ruins | Playable | solve_ruins |
| 17-4 | Crusher Sprint | ruins | Playable | solve_ruins |
| 17-5 | Silver Pipeworks | ruins | Playable | solve_ruins |
| 17-6 | Long Way Round | ruins | Playable | solve_ruins |
| 17-7 | Up and Over | ruins | Playable | solve_ruins |
| 17-8 | The Long Climb | ruins | Playable | solve_ruins |

## Chapter 18: Lockdown

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 18-1 | Lockdown | finale | Playable | solve_levels |
| 18-2 | Coolant | finale | Playable | solve_levels |
| 18-3 | Orbital | finale | Playable | solve_levels |
| 18-4 | Twin Plates | finale | Playable | solve_levels |
| 18-5 | Firewall | finale | Playable | solve_levels |
| 18-6 | Countdown | finale | Playable | solve_levels |
| 18-7 | Gauntlet | finale | Playable | solve_levels |
| 18-18 | The Core Chamber (8 cores, override trap run, EVELYN restored, escape) | arena | Playable | solve_levels (`4-8`, `4-8-attacks`: run labels from before the renumbering; loaded by name) |

## Last full run (2026-12-12, production build, Very Hard, SwiftShader)

| Suite | Covers | Result |
|---|---|---|
| solve_levels | Chapters 1–3 carried-over levels, 18-1 – 18-7, final boss (18-18) to the credits on the new Very Hard boss tuning | LEVELS PASS (KESTREL: 8 stuns in 11 tries, 3 missed) |
| solve_new | New levels in chapters 1–3, including the 3-6 EVELYN boss fight on the new Very Hard tuning | pass |
| solve_deep | Chapter 4 (8 levels) + throw check | ALL PASSED |
| solve_abandoned | Chapters 5–13 (72 levels, hardened, salt mine included) | ALL PASSED (72) |
| solve_ruins | Chapters 14–17 | pass |
| campaign_smoke | Loads all 329 levels | no errors |
| ruins, edge, logic, weapon, elevator, smoke, ui, trav | Collapse, portal edge cases, logic gates and saves, device, lifts, title/continue, traversal | pass |

All of the above were run with the architecture detail pass (`src/detail.js`) on every level.

**Fixes in this pass.**
- **Boss test (18-18).** On Very Hard a stun can be missed; the solver now retries (up to 20 tries) and checks that 8 stuns landed, as a player would.
- **Steam timing (test helper).** The steam-crossing helper took the square root of a negative distance when the player stood within 0.4 m of the steam. The resulting NaN made every window look clear. Fixed in solve_abandoned and solve_deep.
- **Timed sprints (test helper).** The solver now stops 1 m past a timed door rather than 2.6 m. A hardened level can put a press line straight after the door, and the old stopping point was under the first press.
- **Press-line spacing (level change).** Presses in the extra rooms are 4 m apart. At 3.5 m, finishing one crossing left the player under the next press as it came down.
- **Crumble test bound.** The crumble damage bound is raised to 90 to match the new Very Hard damage multiplier.

## Generated levels x-9 to x-18 and the bonus chapter

Every chapter has ten generated levels after its first eight; in chapter 18 they come before the boss (18-18). Each has three rooms picked for its chapter plus hard rooms on top: one in chapter 1, two in chapters 2–4, three in chapters 5–10 and four in chapters 11–18. They use the chapter's theme and props, and the chapter's guide speaks in them (KESTREL in chapters 1–2, WREN from chapter 3). Chapter 1's use the blue-only device and never need two portals. The bonus chapter The Suction Lines (S-1 Intake, S-2 Up the Line, S-3 Sorting Office, S-4 Express, S-5 Main Exchange) sits between chapters 4 and 5.

| Levels | Status | Test |
|---|---|---|
| x-9 to x-18, all 18 chapters (180 levels) | Playable | `solve_abandoned.cjs extra` (Brutal): ALL PASSED (180) |
| S-1 to S-5 | Playable | `solve_abandoned.cjs S` (Brutal): ALL PASSED (5) |
