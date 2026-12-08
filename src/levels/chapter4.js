// Chapter 4 - Undercurrent. Maintenance tunnels and the Undercroft Works below the test track:
// gravity conduits, energy orbs, power cells.
const PI = Math.PI;

// Industrial dressing: pipe runs and ducts along a wall at height y, from x0 to x1 at depth z.
const pipesAlongX = (x0, x1, y, z) => [
  ['decor', 'pipeBundle', [(x0 + x1) / 2, y, z], 0, { args: [Math.abs(x1 - x0)] }],
  ['decor', 'duct', [(x0 + x1) / 2, y + 1.1, z + (z > 0 ? -0.2 : 0.2)], 0, { args: [Math.abs(x1 - x0)] }],
];

export default {
  id: 4, title: 'Undercurrent', theme: 'maintenance', intro: 'ch4_intro',
  chambers: [
    // 4-1 Conduit: re-aim a gravity conduit across the shaft with apertures and float over,
    // bringing a cube for the far plate.
    {
      id: '4-1', name: 'Conduit', theme: 'maintenance',
      ops: [
        ['arrival', 0, 0, 4, 7],
        ['hall', { x: [-8, 8], y: [-8, 8], z: [-26, 4], floor: null, s: [{ from: -8, to: 0, t: 'metal' }, { from: 0, to: 8, t: 'white' }],
          gaps: { s: [{ c: 0, w: 3.2, y0: 0, y1: 3.4 }], n: [{ c: 0, w: 2.4, y0: 0, y1: 3 }] } }],
        ['box', [-8.5, -8, -4], [8.5, 0, 4.5], 'floor'],
        ['box', [7.9, 0, -3.6], [8, 4, 3.6], 'white'],                       // east panel
        ['box', [-8.5, -8, -26.5], [8.5, 0, -20], 'floor'],                  // far landing
        ['pit', [-8, 8], [-20, -4], -6],
        ['conduit', [-7.6, 1.6, 0], [1, 0, 0]],
        ['cube', [3, 0.4, -2]],
        ['dropper', [3, 7.3, -2]],
        ['button', [3, 0, -23], 'p41'],
        ['door', [0, 0, -26.25], { axis: 'x', requires: ['p41'] }],
        ['departure', 0, 0, -26, 7],
        ...pipesAlongX(-8, 8, 5.8, -25.6),
        ['decor', 'pipe', [-7.6, 6.5, -11], PI / 2, { args: [30, 0.14, 'rust'] }],
        ['decor', 'catwalk', [6.4, 4.8, -12], PI / 2, { args: [14] }],
        ['decor', 'steamVent', [-5, -6, -10], 0],
        ['decor', 'steamVent', [4, -6, -15], 0],
        ['decor', 'toolbox', [-6.5, 0, 2.8], 0.4],
        ['decor', 'barrel', [-7.2, 0, -2.6], 0, { collide: [0.3, 0.45, 0.3] }],
        ['decor', 'wallFan', [7.9, 6, -23], -PI / 2],
        ['decor', 'pell', [-5.5, 0, -24], 0.6],
        ['lamp', 0, 8, -1, 2.2, 0.5], ['lamp', 0, 8, -12, 2.2, 0.5], ['lamp', 0, 8, -23, 2.2, 0.5],
        ['decor', 'lightCage', [-7.5, 4, -6], 0], ['decor', 'lightCage', [7.5, 4, -18], 0],
        ['light', [0, 6.5, 0], 0xdfe8ff, 26, 18],
        ['light', [0, 6.5, -23], 0xdfe8ff, 24, 16],
        ['light', [0, -3, -12], 0x5cc8ff, 16, 16],
        ['sign', [-1.9, 1.7, 3.99], 0],
        ['say', [-8, 0, -4], [8, 6, 4], 'c41_start'],
        ['on', [-8, 0, -26], [8, 5, -20], { say: 'c41_far', checkpoint: { pos: [0, 0, -21], yaw: 0 } }],
      ],
    },
    // 4-2 Power Cell: route an energy orb into its catcher (narrow aperture panels keep the shot
    // honest) to unlock the cell cage, then seat the power cell to open the exit.
    {
      id: '4-2', name: 'Power Cell', theme: 'industrial',
      ops: [
        ['arrival', 0, 0, 4, 7],
        ['hall', { x: [-10, 10], y: [0, 9], z: [-20, 4], gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }], n: [{ c: -5, w: 2.4 }], e: [{ c: -11.5, w: 5, y0: 4.2, y1: 7 }] } }],
        ['box', [4.2, 0, 3.9], [5.8, 3, 4], 'white'],                        // south panel (narrow)
        ['box', [9.9, 0, -6.8], [10, 3, -5.2], 'white'],                     // east panel (narrow)
        ['orb', [-9.6, 1.5, -6], [1, 0, 0]],
        ['catcher', [5, 1.5, -19.6], [0, 0, 1], 'orb42'],
        // cell cage
        ['box', [6, 0, -14.5], [10, 3.4, -14], 'metal'],
        ['box', [6, 0, -9], [10, 3.4, -8.5], 'metal'],
        ['box', [6, 3.4, -14.5], [10, 3.8, -8.5], 'metal'],
        ['box', [5.75, 0, -14], [6.25, 3.4, -13.1], 'metal'],
        ['box', [5.75, 0, -9.9], [6.25, 3.4, -9], 'metal'],
        ['door', [6, 0, -11.5], { axis: 'z', width: 2.4, height: 3.4, requires: ['orb42'] }],
        ['cube', [8.4, 0.4, -11.5], { type: 'cell' }],
        ['socket', [-2, 0, -16], 'cell42'],
        ['door', [-5, 0, -20.25], { axis: 'x', requires: ['cell42'] }],
        ['departure', -5, 0, -20, 7],
        ['decor', 'generator', [-7.5, 0, -16.5], 0, { collide: [1.1, 1.0, 0.8] }],
        ['decor', 'controlPanel', [-9.4, 0, 1.5], PI / 2],
        ['decor', 'serverRack', [-9.3, 0, -1.2], PI / 2, { collide: [0.5, 1.0, 0.35] }],
        ['decor', 'crate', [8.6, 0, 2.6], 0.2, { collide: [0.45, 0.45, 0.45] }],
        ['decor', 'crate', [8.6, 0.9, 2.6], -0.3],
        ['decor', 'barrel', [7.2, 0, 3.1], 0, { collide: [0.3, 0.45, 0.3] }],
        ...pipesAlongX(-10, 10, 6.5, -19.6),
        ['decor', 'ibeam', [0, 8.6, -6], 0, { args: [20] }],
        ['decor', 'ibeam', [0, 8.6, -14], 0, { args: [20] }],
        ['decor', 'beacon', [6.2, 3.8, -11.5], 0],
        ['lamp', -5, 9, -2, 2.2, 0.5], ['lamp', 5, 9, -2, 2.2, 0.5], ['lamp', -5, 9, -14, 2.2, 0.5], ['lamp', 2, 9, -16, 2.2, 0.5],
        ['light', [0, 7, -3], 0xdfe8ff, 28, 20],
        ['light', [-2, 7, -15], 0xdfe8ff, 24, 18],
        ['light', [8, 2.8, -11.5], 0x6dff9c, 8, 6],
        ['sign', [-1.9, 1.7, 3.99], 0],
        ['say', [-10, 0, -3], [10, 6, 4], 'c42_start'],
        ['on', [-10, 0, -20], [10, 6, -12], { say: 'c42_cell' }],
        // secret: a crawlspace above the cage; its pale back wall is visible from the floor
        ['box', [10, 3.8, -14], [13, 4.2, -9], 'metal'],
        ['hall', { x: [10, 13], y: [4.2, 7], z: [-14, -9], w: null, floor: null, e: 'white' }],
        ['log', 'log_ch4', [12, 4.2, -11.5]],
        ['secret', 'sec_4_2', [10.2, 4.2, -14], [13, 7, -9]],
      ],
    },
    // 4-3 Undercroft: reverse the conduit to ride it (cube in hand) across the works, weigh down the
    // plate, then bounce the orb through high apertures into its catcher. Both open the exit.
    {
      id: '4-3', name: 'Undercroft', theme: 'industrial',
      ops: [
        ['arrival', 0, 0, 4, 7],
        ['hall', { x: [-10, 10], y: [-8, 10], z: [-26, 4], floor: null, gaps: { s: [{ c: 0, w: 3.2, y0: 0, y1: 3.4 }], n: [{ c: 0, w: 2.4, y0: 0, y1: 3 }] } }],
        ['box', [-10.5, -8, -4], [10.5, 0, 4.5], 'floor'],
        ['box', [-10.5, -8, -26.5], [10.5, 0, -18], 'floor'],
        ['pit', [-10, 10], [-18, -4], -6],
        ['conduit', [-5, 1.6, -25.6], [0, 0, 1], { reverse: 'rev43' }],
        ['switch', [-8, 0, 1.5], 'rev43', { toggle: true, yaw: PI / 2 }],
        ['cube', [4, 0.4, 1]],
        ['dropper', [4, 9.3, 1]],
        ['button', [3, 0, -20.5], 'p43'],
        ['orb', [9.6, 2.4, -22], [-1, 0, 0], { life: 18 }],
        ['box', [-10, 1.6, -22.8], [-9.9, 4.6, -21.2], 'white'],            // west panel (narrow, high)
        ['box', [4.2, 1.6, -26], [5.8, 4.6, -25.9], 'white'],               // north panel (narrow, high)
        ['catcher', [5, 2.6, 3.6], [0, 0, -1], 'orb43'],
        ['logic', { op: 'and', inputs: ['p43', 'orb43'], output: 'exit43' }],
        ['door', [0, 0, -26.25], { axis: 'x', requires: ['p43', 'orb43'] }],
        ['departure', 0, 0, -26, 7],
        ['decor', 'generator', [7.5, 0, -24.5], PI, { collide: [1.1, 1.0, 0.8] }],
        ['decor', 'pipe', [-9.6, 7, -11], PI / 2, { args: [30, 0.16, 'rust'] }],
        ['decor', 'pipe', [9.6, 6, -11], PI / 2, { args: [30, 0.12, 'copper'] }],
        ['decor', 'catwalk', [8.6, 6.5, -11], PI / 2, { args: [14] }],
        ['decor', 'railing', [8, 6.5, -11], PI / 2, { args: [14] }],
        ['decor', 'truss', [0, 9.4, -11], PI / 2, { args: [30] }],
        ['decor', 'steamVent', [0, -6, -8], 0], ['decor', 'steamVent', [-6, -6, -14], 0],
        ['decor', 'crate', [-9, 0, -24.5], 0.4, { collide: [0.45, 0.45, 0.45] }],
        ['decor', 'pell', [-7, 0, -20], -0.8],
        ['decor', 'wallFan', [9.9, 7, 1], -PI / 2],
        ['lamp', -4, 10, 0, 2.2, 0.5], ['lamp', 4, 10, 0, 2.2, 0.5], ['lamp', -4, 10, -22, 2.2, 0.5], ['lamp', 4, 10, -22, 2.2, 0.5],
        ['light', [0, 8, 0], 0xdfe8ff, 30, 22],
        ['light', [0, 8, -22], 0xdfe8ff, 28, 20],
        ['light', [0, -3, -11], 0xff9a3c, 18, 18],
        ['sign', [-1.9, 1.7, 3.99], 0],
        ['say', [-10, 0, -4], [10, 6, 4], 'c43_start'],
        ['on', [-10, 0, -26], [10, 6, -18], { say: 'c43_far', checkpoint: { pos: [0, 0, -19], yaw: 0 } }],
      ],
    },
  ],
};
