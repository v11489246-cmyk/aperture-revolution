# Puzzle Systems

Every system below is a working entity with physics and signals, placed by level definitions through `src/levels/builder.js`. Signals (`world.signals`) connect them: a button, receiver, catcher or switch sets a signal; doors, bridges, platforms, fields and logic read it. "Tested by" names the automated runs that use the system to finish real levels.

| System | What it does | Source | Tested by |
|---|---|---|---|
| Portal device | Two linked apertures (blue and red), fired as a projectile onto portal-able surfaces; recursion-rendered views; players, cubes, lasers, orbs, bolts and gel pass through with momentum kept. A **placement preview** (oval outline) shows where the next aperture would open, computed by the same `PortalSystem.aim()` that `fire()` uses | `src/portals.js`, `src/weapon.js`, `src/main.js` (`updatePortalPreview`) | weapon, edge, every solve suite |
| Cubes | Standard, redirection (turns a laser), power cell, sentry-shell, corrupted and backup cores; carry, rotate, drop, throw. Thrown or dropped cubes are funnelled into a portal they nearly hit, and slide into a floor portal they rest on the rim of | `src/props.js` `Cube` | all solve suites |
| Floor buttons / plates | Pressed by a cube or the player; set a signal | `FloorButton` | all solve suites |
| Doors | Open while their required signals are on | `Door` | all solve suites |
| Lasers and receivers | Beam hurts the player, bends through redirection cubes and portals; receiver sets a signal (kept on with a `latch` logic gate where a level needs it) | `LaserEmitter`, `LaserReceiver` | solve_levels, solve_new, solve_abandoned (laser rooms) |
| Hard-light bridges | Bridge projected along a direction while powered; continues through portals | `BridgeEmitter` | solve_levels, solve_abandoned (bridge rooms) |
| Gravity conduits (funnels) | Beam volume that carries player and objects; reversible by signal | `GravityConduit` | solve_levels |
| Launch pads (faith plates) | Throw the player or a cube along a ballistic arc to a target | `LaunchPad` | solve_new, solve_levels |
| Energy orbs (pellets) | Bounce off surfaces, travel through portals, latch catchers | `OrbLauncher`, `OrbCatcher` | solve_levels |
| Purge fields (fizzlers) | Dissolve any cube inside them; walking through one closes both your apertures; can switch off on a signal | `PurgeField` | solve_levels |
| Gels | Jump (blue), run (orange) and portal (silver) gel, from pipes and dispensers, routed through portals | `src/gels.js` | solve_ruins |
| Crushers / presses | Cycling presses that kill on contact | `src/traps.js` `Crusher` | solve_abandoned (crush rooms) |
| Steam jets | Timed vents that hurt; some closed by a valve switch | `SteamJet` | solve_abandoned, solve_deep |
| Collapsing floors | Slabs that give way after a delay (shorter on harder difficulties) | `FallingFloor` | solve_abandoned (crumble, ledges), solve_ruins |
| Moving platforms | Shuttles, lifts, track cars; `look` option gives an **ore cart** or a **hoist cage** body | `src/mechanics.js` `MovingPlatform` | solve_deep, solve_abandoned (lift, cart, hoist) |
| Pneumatic tubes | Passenger tubes (ride them) and cargo tubes (post cubes) | `src/tubes.js` | solve_deep, solve_abandoned |
| Switches / timed switches | Pedestal switches, toggles and countdown switches | `PedestalSwitch` | all solve suites |
| Logic | AND / OR / latch / delay of signals | `Logic` | solve_levels, logic |
| Sentries | Turrets that lock on and fire; can be knocked over | `Sentry` | solve_levels |
| Sockets, cradles, incinerator | Power sockets; KESTREL's cradle in 3-6; the incinerator that burns EVELYN's backup cores | `Socket`, `src/directorate.js` | solve_new 5-3 |
| Arrival and exit lifts | Animated lifts at both ends of each level | `src/elevator.js` | elevator, every solve suite |

## Salt mine room types (new)

Defined in `src/levels/chapter_abandoned.js` (`CELLS`), solved in `tests/solve_abandoned.cjs`:

- **cart**: an ore cart on trestle track across a chasm. It runs only while a cube sits on the loading-bay plate, so the cube goes on the plate before you ride.
- **hoist**: a hoist cage up a sheer 4.5–5 m face. Turn the winder switch on, ride up, cross the top and drop down. The `carry` variant makes you take a cube up with you for the plate on the far side.
- **ledges**: staggered salt ledges over a chasm. Each one gives way under you, so cross in one unbroken sprint.

## Puzzle rules kept everywhere

- Every exit is reachable. Each level is played from its arrival lift to its exit lift by a scripted solve on **Very Hard**, using only player actions: walking, sprinting, firing apertures, carrying, dropping and switching.
- Checkpoints sit at each room door. Hazards reset on respawn: floors come back, bolts clear, and cubes return.

## Endless portal falls

A floor portal directly under a ceiling portal makes an endless fall. The player keeps terminal speed (42 m/s) through every pass: the invisible tunnel behind an aperture never counts as ground, so the frame where the feet reach it does not zero the fall (`player.js`, after `computedGrounded`). Cubes are capped at 44 m/s so a long loop cannot speed one up until it tunnels through walls (`props.js` Cube.tick). Test: `tests/portal_loop.cjs` (player and cube, 900 ticks each, 60+ loops).

## Suction-line rooms (bonus chapter S-1 to S-5)

Two room types in `src/levels/chapter_abandoned.js`, both played by `tests/solve_abandoned.cjs S`:

- **suction**: a passenger tube lifts you onto a gallery 4.5–5 m up over a pit. A switch on the gallery powers the second tube, which carries you over the rest of the pit to the far floor. Falling off the gallery means falling into the pit.
- **relay**: a solid bulkhead fills the room. The passenger tube through it runs only while the plate in a sealed glass booth holds a cube. The booth has no door: the cube has to go in through the cargo tube.

## Exact portal placement

A portal opens centred exactly where the shot lands (`portals.js` fit). It only slides, by the shortest way, when its opening would hang off the surface or overlap the other portal. Wall portals no longer drop to the floor below the shot. A wall portal aimed at eye height therefore has its lower rim off the floor: walking or running into one whose rim is up to 0.8 m above your feet lifts you over it and slides you sideways just enough to fit (`player.js` stepIntoPortal), from the ground or just off a ledge, never in mid-jump or mid-bounce. Tests: `tests/portal_exact.cjs`; every solve suite on the new behaviour (solve_abandoned: ALL PASSED, 257 levels).
