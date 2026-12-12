// 18-8 The Core Chamber: final boss. KESTREL, in the central chassis, hangs from a ceiling gantry over a
// 40 x 44 m arena. Every surface - walls, floor, ceiling, ledges - is white and takes apertures.
// (src/boss.js has the fight; tests/solve_levels.cjs '4-8' plays it end to end.)
//
//   Stun     - KESTREL throws bombs. Bombs are drawn into open apertures; one that comes out of the
//              other aperture with KESTREL in front of it homes onto the core and stuns it.
//   Cores    - a stunned KESTREL sags to the floor and a corrupted core drops in: carry it over and it
//              latches on. Eight corrupted cores, eight stuns. Attacks speed up with each one.
//   Collapse - the eighth core overloads it and the facility starts to explode. WREN blows the plug
//              out of the east wall (z -6); you have 45 s to get down the tunnel (too narrow for the
//              chassis) before the arena goes up. Reaching the tunnel's end runs the ending.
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
    ['hall', { x: [-20, 20], y: [0, 34], z: [-44, 0], floor: W, ceil: W, n: W, s: W, w: W, e: W, gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }], e: [{ c: -6, w: 2.4, y0: 0, y1: 2.8 }] } }],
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

    // ---- ledges either side (white too: high ground, and more surfaces to work with)
    ['box', [-20, 0, -30], [-14, 6, -18], W],
    ['box', [14, 0, -30], [20, 6, -18], W],
    ['decor', 'railing', [-13.95, 6, -29], PI / 2, { args: [10] }],
    ['decor', 'railing', [13.95, 6, -29], PI / 2, { args: [10] }],

    // ---- the boss and the fight trigger (checkpoint: the arena mouth)
    ['boss', {
      home: [0, 8, -24],
      checkpoints: { fight: CP, collapse: { pos: [12, 0, -8], yaw: -PI / 2 } },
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
  ],
};
