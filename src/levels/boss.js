// 3-8 The Core Chamber: final boss. KESTREL hangs over a 40 x 44 m arena, drawing power through
// four relay struts. It cannot be shot. Each phase is won with a portal puzzle that overloads one
// strut (see src/boss.js for the boss logic; tests/solve_levels.cjs '3-8' solves it end to end).
//
//   Phase 1 Chase   - west ledge (top y 6). Aperture panel low on the south wall (x -16) and high
//                     on the west wall above the ledge (z -24): walk in, drop out onto the ledge,
//                     press the overload switch (strutA).
//   Phase 2 Puzzle  - the east laser (z -10, heading -x) comes on. West wall panel at z -10 catches
//                     it; the south wall panel at x 12 sends it north into receiver strutB.
//   Phase 3 Attack  - the orb cannon on the north wall (x -10, heading +z) opens. South wall panel at
//                     x -10 takes the orb; the west wall panel at z -34.5 sends it east into the
//                     catcher strutC.
//   Phase 4 Final   - the core drops and opens its intake. A power cell appears on the east ledge
//                     (reach it like the west ledge: south panel x -16 -> east wall panel z -24).
//                     Seat it in the intake socket under the core (coreIntake): KESTREL goes down.
//   Escape          - emergency power brings it back. WREN blows the plug out of the east wall (z -6)
//                     and leads you down a tunnel too narrow for the core; its rails end at the wall.
//                     Reaching the tunnel's end runs the ending.
const PI = Math.PI;
const CP = { pos: [0, 0, -3], yaw: 0 };

export default {
  name: 'The Core Chamber',
  theme: 'finale',
  companion: false,
  intro: 'boss_arrive',
  ops: [
    ['arrival', 0, 0, 0, 7],
    ['hall', { x: [-20, 20], y: [0, 20], z: [-44, 0], ceil: 'dark', gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }], e: [{ c: -6, w: 2.4, y0: 0, y1: 2.8 }] } }],
    // ---- the escape: a plugged hole in the east wall and the narrow tunnel behind it
    ['breachWall', [20, 0, -7.2], [20.5, 2.8, -4.8], 'breach'],
    ['hall', { x: [20.5, 36], y: [0, 3.4], z: [-7.5, -4.5], w: null }],
    ['light', [28, 2.9, -6], 0xffa060, 10, 10],
    ['lamp', 25, 3.4, -6, 1.2, 0.4], ['lamp', 30, 3.4, -6, 1.2, 0.4],
    ['decor', 'liftTube', [34.4, 0, -6], 0],
    ['decor', 'pipeBundle', [27, 3.0, -4.75], 0, { args: [12] }],
    ['on', [32, 0, -7.5], [36, 3.4, -4.5], { event: 'escape' }],
    // PELL works by the north wall and hides behind the generator whenever KESTREL is about
    ['pell', [-6, 0, -38], { hide: [-18.6, 0, -43.2], yaw: PI, range: 16 }],

    // ---- ledges (west: strut A switch; east: phase 4 power cell)
    ['box', [-20, 0, -30], [-14, 6, -18], 'floor'],
    ['box', [14, 0, -30], [20, 6, -18], 'floor'],
    ['decor', 'railing', [-13.95, 6, -29], PI / 2, { args: [10] }],
    ['decor', 'railing', [13.95, 6, -29], PI / 2, { args: [10] }],

    // ---- aperture panels (white = takes an aperture; each is just larger than one)
    ['box', [-17, 0, -0.1], [-15, 2.6, 0], 'white'],          // south, x -16: ledge access (walk in)
    ['box', [-20, 6.05, -25], [-19.9, 8.45, -23], 'white'],   // west, above the west ledge
    ['box', [19.9, 6.05, -25], [20, 8.45, -23], 'white'],     // east, above the east ledge
    ['box', [-20, 0.3, -11], [-19.9, 2.7, -9], 'white'],      // west, z -10: laser intake
    ['box', [11, 0.3, -0.1], [13, 2.7, 0], 'white'],          // south, x 12: laser out
    ['box', [-11, 0.3, -0.1], [-9, 2.7, 0], 'white'],         // south, x -10: orb intake
    ['box', [-20, 0.3, -35.5], [-19.9, 2.7, -33.5], 'white'], // west, z -34.5: orb out

    // ---- phase hardware
    ['switch', [-17, 6, -21], 'strutA', { duration: 0, yaw: PI / 2 }],
    ['laser', [19.6, 1.5, -10], [-1, 0, 0], { requires: 'phase2' }],
    ['receiver', [12, 1.5, -43.6], [0, 0, 1], 'strutB'],
    ['orb', [-10, 2, -43.6], [0, 0, 1], { requires: 'phase3', speed: 9, life: 20 }],
    ['catcher', [19.6, 2, -34.5], [-1, 0, 0], 'strutC'],
    ['socket', [0, 0, -18], 'coreIntake'],

    // ---- the boss and the fight trigger (checkpoint: the arena mouth)
    ['boss', {
      home: [0, 11, -24],
      struts: { A: [-17, 6, -28], B: [12, 0, -41.5], C: [17.6, 0, -37], D: [0, 0, -20.5] },
      cell: [17, 6.6, -24],
      socket: 'coreIntake',
      checkpoints: { 1: CP, 2: CP, 3: CP, 4: { pos: [0, 0, -8], yaw: 0 } },
      breach: { x: 20.25, z: -6 },
    }],
    ['on', [-20, 0, -44], [20, 20, -1.5], { event: 'bossBegin' }],

    // ---- light and dressing
    ['light', [0, 16, -10], 0xff8a7a, 40, 34], ['light', [0, 16, -34], 0xff8a7a, 40, 34],
    ['light', [-17, 9, -24], 0x8fd8ff, 16, 14], ['light', [17, 9, -24], 0x8fd8ff, 16, 14],
    ['lamp', -10, 20, -12, 3, 0.6], ['lamp', 10, 20, -12, 3, 0.6], ['lamp', -10, 20, -34, 3, 0.6], ['lamp', 10, 20, -34, 3, 0.6],
    ['decor', 'observationWindow', [0, 12, -43.95], 0, { args: [12, 4] }],
    ['decor', 'observationWindow', [-12, 13, 3.95], PI, { args: [6, 2.5] }],
    ['decor', 'armRig', [-18, 14, -40], PI / 4],
    ['decor', 'armRig', [18, 14, -40], -PI / 4],
    ['decor', 'cableRun', [-19.8, 15, -22], PI / 2, { args: [40] }],
    ['decor', 'cableRun', [19.8, 15, -22], -PI / 2, { args: [40] }],
    ['decor', 'generator', [-17.5, 0, -41], 0.3, { collide: [1.1, 1, 0.9] }],
    ['decor', 'serverRack', [17.8, 0, -41], -PI / 2, { collide: [0.4, 1.1, 0.6] }],
    ['decor', 'serverRack', [17.8, 0, -42.6], -PI / 2, { collide: [0.4, 1.1, 0.6] }],
    ['decor', 'debris', [6, 0, -14], 1.2],
    ['decor', 'debris', [-7, 0, -30], 0.4],
    ['decor', 'hangingWires', [-6, 20, -20], 0],
    ['decor', 'hangingWires', [7, 20, -28], 0.8],
    ['decor', 'securityCamera', [19.6, 10, -2], -PI / 2],
  ],
};
