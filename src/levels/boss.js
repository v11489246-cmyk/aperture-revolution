// 18-18 The Core Chamber: final boss. KESTREL, in the central chassis, hangs from a ceiling gantry over a
// 40 x 44 m arena. Every surface - walls, floor, ceiling, ledges - is white and takes apertures.
// (src/boss.js has the fight; tests/solve_levels.cjs '4-8' plays it end to end.)
//
//   Stun     - KESTREL throws bombs. Bombs are drawn into open apertures; one that comes out of the
//              other aperture with KESTREL in front of it homes onto the core and stuns it.
//   Cores    - a stunned KESTREL sags to the floor and a corrupted core drops in: carry it over and it
//              latches on. Eight corrupted cores, eight stuns. Attacks speed up with each one.
//   Overload - the eighth core seizes KESTREL up. The north door opens on the override run: a corridor
//              that goes north, east and back south, packed with crushers, steam vents and a floor
//              that drops into a pit, to a control room with a glass wall onto the arena. The override
//              stands in a ring of spring plates. Pressing it puts EVELYN back in her chassis and throws
//              KESTREL out of it.
//   Collapse - the grid is too far gone and the facility starts to explode. WREN blows the way into
//              the service tunnel behind the control room; you have 36 s (Very Hard) to get down it
//              before it all goes up. Reaching the tunnel's end runs the ending.
const PI = Math.PI;
const CP = { pos: [0, 0, -3], yaw: 0 };
const W = 'white';

export default {
  name: 'The Core Chamber',
  theme: 'arena',
  companion: false,
  intro: 'boss_arrive',
  ops: [
    ['arrival', 0, 0, 0, 7],
    ['hall', { x: [-20, 20], y: [0, 34], z: [-44, 0], floor: W, ceil: W, n: W, s: W, w: W, e: W, gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }], n: [{ c: 0, w: 2.6, y1: 3.2 }], e: [{ c: -6, w: 2.4, y0: 0, y1: 2.8 }, { c: -13.25, w: 7.5, y0: 1, y1: 6 }] } }],
    ['box', [20, 1, -17], [20.5, 6, -9.5], 'glass'],                    // the control room's window onto the arena
    // ---- the escape: a plugged hole in the east wall and the narrow tunnel behind it
    ['breachWall', [20, 0, -7.2], [20.5, 2.8, -4.8], 'breach'],
    ['hall', { x: [20.5, 36], y: [0, 3.4], z: [-7.5, -4.5], w: null, gaps: { n: [{ c: 29, w: 2.6, y1: 3.0 }] } }],
    ['light', [28, 2.9, -6], 0xffa060, 10, 10],
    ['lamp', 25, 3.4, -6, 1.2, 0.4], ['lamp', 30, 3.4, -6, 1.2, 0.4],
    ['decor', 'liftTube', [34.4, 0, -6], 0],
    ['decor', 'pipeBundle', [27, 3.0, -4.75], 0, { args: [12] }],
    ['on', [32, 0, -7.5], [36, 3.4, -4.5], { event: 'escape' }],
    // ---- the override run (opens when KESTREL overloads). N1 north, N2 east, S south, then the control room.
    ['door', [0, 0, -44.25], { axis: 'x', requires: ['kOverload'] }],
    ['hall', { x: [-1.8, 1.8], y: [0, 4.5], z: [-57, -44.5], s: null, gaps: { e: [{ c: -54.5, w: 5, y1: 4.5 }] } }],
    ['crusher', [-1.8, 0, -48], [1.8, 4.4, -46], { period: 1.8, phase: 0 }],
    ['crusher', [-1.8, 0, -52], [1.8, 4.4, -50], { period: 1.8, phase: 0.5 }],
    ['hall', { x: [2.3, 31.5], y: [0, 4.5], z: [-57, -52], w: null, floor: null, gaps: { s: [{ c: 29.5, w: 4, y1: 4.5 }] } }],
    ['box', [1.8, -0.5, -57.5], [18, 0, -51.5], 'floor'], ['box', [26, -0.5, -57.5], [32, 0, -51.5], 'floor'],
    ['steam', [5, 0, -57], [7, 4.4, -52], { period: 2.0, on: 0.6, phase: 0 }],
    ['steam', [9.5, 0, -57], [11.5, 4.4, -52], { period: 2.0, on: 0.6, phase: 0.33 }],
    ['steam', [14, 0, -57], [16, 4.4, -52], { period: 2.0, on: 0.6, phase: 0.66 }],
    ['box', [18, -6.5, -57], [26, -6, -52], 'floor'], ['box', [18, -6, -57.5], [26, 0, -57], 'metal'], ['box', [18, -6, -52], [26, 0, -51.5], 'metal'],
    ['hazard', [18, -6, -57], [26, -2.2, -52]],
    ['fallingFloor', [18, -0.3, -57], [20, 0, -52], { delay: 0.45 }], ['fallingFloor', [20, -0.3, -57], [22, 0, -52], { delay: 0.45 }],
    ['fallingFloor', [22, -0.3, -57], [24, 0, -52], { delay: 0.45 }], ['fallingFloor', [24, -0.3, -57], [26, 0, -52], { delay: 0.45 }],
    ['hall', { x: [27.5, 31.5], y: [0, 4.5], z: [-51.5, -21], n: null, s: null }],
    ['crusher', [27.5, 0, -47], [31.5, 4.4, -45], { period: 1.7, phase: 0 }],
    ['crusher', [27.5, 0, -43], [31.5, 4.4, -41], { period: 1.7, phase: 0.3 }],
    ['crusher', [27.5, 0, -39], [31.5, 4.4, -37], { period: 1.7, phase: 0.6 }],
    ['steam', [27.5, 0, -34], [31.5, 4.4, -32], { period: 1.8, on: 0.62, phase: 0 }],
    ['steam', [27.5, 0, -29], [31.5, 4.4, -27], { period: 1.8, on: 0.62, phase: 0.5 }],
    ['hall', { x: [20.5, 33], y: [0, 5], z: [-20.5, -8], w: null, s: null, floor: 'floor', ceil: 'metal', gaps: { n: [{ c: 29.5, w: 4, y1: 4.5 }] } }],
    ['springRing', [27, 0, -14], { n: 12, r0: 1.5, r1: 3.6, delay: 0.1, recharge: 2.1, damage: 14, push: 11, lift: 7 }],
    ['switch', [27, 0, -14], 'restore', { yaw: 0, toggle: true }],
    ['door', [29, 0, -7.75], { axis: 'x', requires: ['breach'] }],
    ['checkpoint', [2.3, 0, -57], [5, 4, -52], { pos: [3.5, 0, -54.5], yaw: -PI / 2 }],
    ['checkpoint', [27.5, 0, -51.5], [31.5, 4, -48.5], { pos: [29.5, 0, -50.5], yaw: PI }],
    ['checkpoint', [27.5, 0, -24], [31.5, 4, -21], { pos: [29.5, 0, -22], yaw: PI }],
    ['say', [2.3, 0, -57], [6, 4, -52], 'boss_gauntlet'],
    ['when', 'restore', { toast: 'OVERRIDE PRESSED' }],
    ['lamp', 0, 4.5, -50, 1.2, 0.4], ['lamp', 10, 4.5, -54.5, 1.2, 0.4], ['lamp', 22, 4.5, -54.5, 1.2, 0.4], ['lamp', 29.5, 4.5, -36, 1.2, 0.4], ['lamp', 29.5, 4.5, -25, 1.2, 0.4], ['lamp', 27, 5, -14, 2.4, 0.6],
    // PELL works by the north wall and hides behind the generator whenever KESTREL is about
    ['pell', [-6, 0, -38], { hide: [-18.6, 0, -43.2], yaw: PI, range: 16 }],

    // ---- ledges either side (white too: high ground, and more surfaces to work with)
    ['box', [-20, 0, -30], [-14, 6, -18], W],
    ['box', [14, 0, -30], [20, 6, -18], W],
    ['decor', 'railing', [-13.95, 6, -29], PI / 2, { args: [10] }],
    ['decor', 'railing', [13.95, 6, -29], PI / 2, { args: [10] }],

    // ---- the boss and the fight trigger (checkpoint: the arena mouth)
    ['boss', {
      home: [0, 8, -24],
      checkpoints: { fight: CP, gauntlet: { pos: [0, 0, -45.6], yaw: 0 }, collapse: { pos: [29, 0, -10], yaw: PI } },
      breach: { x: 20.25, z: -6 },
    }],
    ['on', [-20, 0, -44], [20, 34, -1.5], { event: 'bossBegin' }],

    // ---- light and dressing
    ['light', [0, 16, -10], 0xeef0ff, 40, 34], ['light', [0, 16, -34], 0xeef0ff, 40, 34],
    ['light', [-17, 9, -24], 0xeef4ff, 16, 14], ['light', [17, 9, -24], 0xeef4ff, 16, 14],
    ['lamp', -10, 34, -12, 3, 0.6], ['lamp', 10, 34, -12, 3, 0.6], ['lamp', -10, 34, -34, 3, 0.6], ['lamp', 10, 34, -34, 3, 0.6],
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
    ['decor', 'hangingWires', [-6, 34, -20], 0],
    ['decor', 'hangingWires', [7, 34, -28], 0.8],
    ['decor', 'securityCamera', [19.6, 10, -2], -PI / 2],
    ['light', [0, 4, -51], 0xffd0a0, 10, 12], ['light', [16, 4, -54.5], 0xffd0a0, 12, 16], ['light', [29.5, 4, -36], 0xffd0a0, 12, 18], ['light', [27, 4.6, -14], 0xffe6b0, 14, 14],
  ],
};
