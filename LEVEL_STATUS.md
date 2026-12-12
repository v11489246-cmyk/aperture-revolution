# Level Status

161 levels in 19 chapters: 18 chapters of exactly 8 levels, plus chapter 14 (The Tube Network), a bonus chapter of 17 very long levels. Generated from the live level list (`src/levels/index.js`) and the per-level test column of CAMPAIGN_STRUCTURE.md.

**Playable** means the level loads without errors and a scripted run has finished it from the arrival lift to the exit, on the Very Hard difficulty. The run uses only player actions. For the boss level, the run goes through to the credits. "Verified by" names the test file (`tests/`).

**Last full run:** see the summary at the end of this file.

## Not finished / known gaps

- **Chapter 14 (The Tube Network)** has 17 levels, not 8. It is kept as a bonus chapter because the owner asked for those levels earlier. Every other chapter has exactly 8, and `index.js` enforces this.
- **The Pump Station** from the master brief is not a separate chapter. Pump rooms appear in chapter 5 (The Flooded Galleries), 3-6's brine pumps and 12-4 (Brine Pumps).
- **The final boss** keeps the structure the owner designed earlier: bomb stun, then 8 corrupted cores, then collapse and escape. It does not follow the brief's four-phase pursuit/puzzle/environmental/final outline. See BOSS_STATUS.md.

## Chapter 1: Reactivation

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 1-1 | Awakening | old | Playable | logic, trav |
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
| 3-6 | Directorate Core | finale | Playable | solve_new (`5-3`) |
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

## Chapter 14: The Tube Network (bonus, 17 levels)

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 14-1 | Central Exchange | network | Playable | solve_abandoned |
| 14-2 | Line One Northbound | network | Playable | solve_abandoned |
| 14-3 | Mail Room | network | Playable | solve_abandoned |
| 14-4 | Line Two Express | network | Playable | solve_abandoned |
| 14-5 | Pressure Station | network | Playable | solve_abandoned |
| 14-6 | Sorting Junction | network | Playable | solve_abandoned |
| 14-7 | Line Three Loop | network | Playable | solve_abandoned |
| 14-8 | Canister Works | network | Playable | solve_abandoned |
| 14-9 | The Long Haul | network | Playable | solve_abandoned |
| 14-10 | Blower House | network | Playable | solve_abandoned |
| 14-11 | Dead Letter Office | network | Playable | solve_abandoned |
| 14-12 | Line Four Southbound | network | Playable | solve_abandoned |
| 14-13 | Signal Box | network | Playable | solve_abandoned |
| 14-14 | Flooded Line | network | Playable | solve_abandoned |
| 14-15 | Interchange | network | Playable | solve_abandoned |
| 14-16 | Terminus Approach | network | Playable | solve_abandoned |
| 14-17 | Grand Terminus | network | Playable | solve_abandoned |

## Chapter 15: Founders' Wing

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 15-1 | Wreckage | ruins | Playable | solve_ruins |
| 15-2 | Pipeworks | ruins | Playable | solve_ruins |
| 15-3 | Stepping Stones | ruins | Playable | solve_ruins |
| 15-4 | Assembly Hall | ruins | Playable | solve_ruins |
| 15-5 | Crumbling Bridge | ruins | Playable | solve_ruins |
| 15-6 | Signal Tower | ruins | Playable | solve_ruins |
| 15-7 | Sentry Bounce | ruins | Playable | solve_ruins |
| 15-8 | Founders' Atrium | ruins | Playable | solve_ruins |

## Chapter 16: The Speedworks

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 16-1 | Long Jump | ruins | Playable | solve_ruins |
| 16-2 | Outrun | ruins | Playable | solve_ruins |
| 16-3 | High Arc | ruins | Playable | solve_ruins |
| 16-4 | Paint the Runway | ruins | Playable | solve_ruins |
| 16-5 | Dash and Carry | ruins | Playable | solve_ruins |
| 16-6 | Express Lane | ruins | Playable | solve_ruins |
| 16-7 | Breakneck | ruins | Playable | solve_ruins |
| 16-8 | The Speedworks | ruins | Playable | solve_ruins |

## Chapter 17: The Mirror Labs

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 17-1 | First Coat | ruins | Playable | solve_ruins |
| 17-2 | Paint Job | ruins | Playable | solve_ruins |
| 17-3 | Across the Divide | ruins | Playable | solve_ruins |
| 17-4 | Beam Splitter | ruins | Playable | solve_ruins |
| 17-5 | Shelf Life | ruins | Playable | solve_ruins |
| 17-6 | Fling Coat | ruins | Playable | solve_ruins |
| 17-7 | Silver Backs | ruins | Playable | solve_ruins |
| 17-8 | The Mirror Gallery | ruins | Playable | solve_ruins |

## Chapter 18: The Long Climb

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 18-1 | Mixed Coats | ruins | Playable | solve_ruins |
| 18-2 | Coated Express | ruins | Playable | solve_ruins |
| 18-3 | Bounce House | ruins | Playable | solve_ruins |
| 18-4 | Crusher Sprint | ruins | Playable | solve_ruins |
| 18-5 | Silver Pipeworks | ruins | Playable | solve_ruins |
| 18-6 | Long Way Round | ruins | Playable | solve_ruins |
| 18-7 | Up and Over | ruins | Playable | solve_ruins |
| 18-8 | The Long Climb | ruins | Playable | solve_ruins |

## Chapter 19: Lockdown

| Id | Name | Theme | Status | Verified by |
|---|---|---|---|---|
| 19-1 | Lockdown | finale | Playable | solve_levels |
| 19-2 | Coolant | finale | Playable | solve_levels |
| 19-3 | Orbital | finale | Playable | solve_levels |
| 19-4 | Twin Plates | finale | Playable | solve_levels |
| 19-5 | Firewall | finale | Playable | solve_levels |
| 19-6 | Countdown | finale | Playable | solve_levels |
| 19-7 | Gauntlet | finale | Playable | solve_levels |
| 19-8 | The Core Chamber | arena | Playable | solve_levels (`4-8`, `4-8-attacks`: run labels from before the renumbering; loaded by name) |

## Last full run (2026-12-12, production build, Very Hard, SwiftShader)

| Suite | Covers | Result |
|---|---|---|
| solve_levels | Chapters 1–3 carried-over levels, 19-1 – 19-7, final boss (19-8) to the credits | LEVELS PASS |
| solve_new | New levels in chapters 1–3, including 3-6 EVELYN boss fight | pass |
| solve_deep | Chapter 4 (8 levels) + throw check | ALL PASSED (4 consecutive runs after the fixes below) |
| solve_abandoned | Chapters 5–14 (89 levels, salt mine included) | ALL PASSED (89) |
| solve_ruins | Chapters 15–18 | pass (2 consecutive runs after the fix below) |
| campaign_smoke | Loads all 161 levels | no errors |
| ruins, edge, logic, weapon, elevator, smoke, ui | Collapse, portal edge cases, logic gates and saves, device, lifts, title/continue | pass |

**Test reliability fixes in this pass.**
- **Seeded randomness.** The test harness now seeds `Math.random` per level load. Gel spray is random, which made a few gel and timing solves fail on some runs and not others; now a failure can be reproduced.
- **Solver fixes:**
  - The 4-6 solver steps out of the lift mouth before heading for the cell.
  - The 4-8 solver waits at the bay edge for a fresh car arrival.
  - The 15-8 solver re-grabs the cube if the last bounce shakes it loose.
- **Game fix.** A skipped arrival lift could close its door if the player was not yet standing in it on its first tick, which would trap them inside. The door is now always open in that case (`src/elevator.js`).
