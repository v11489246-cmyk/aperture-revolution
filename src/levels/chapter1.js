// Chapter 1 - Reactivation. The Old Testing Wing: dusty, warm-lit, half-abandoned.
// Teaches: fixed portals, the Displacement Rig, carrying cubes, plates, timed switches.
const PI = Math.PI;

export default {
  id: 1, title: 'Reactivation', theme: 'old', intro: 'ch1_intro',
  chambers: [
    // 1-1 Awakening: no device yet; walk through fixed portals to the exit.
    {
      id: '1-1', name: 'Awakening', gun: false,
      spawn: { pos: [0, 0, 8.4], yaw: 0 },
      ops: [
        // recovery room
        ['hall', { x: [-3, 3], y: [0, 3.2], z: [2.5, 10], n: null }],
        ['lamp', 0, 3.2, 6.5, 2, 0.6],
        ['light', [0, 2.8, 6.5], 0xffe2bd, 14, 10],
        ['box', [-2.6, 0, 7.6], [-0.9, 0.55, 9.8], 'trim'],
        ['box', [-2.5, 0.55, 7.7], [-1.0, 0.7, 9.7], 'white', { noCollide: true }],
        ['decor', 'cabinet', [2.4, 0, 9.2], PI, { collide: [0.25, 0.65, 0.3] }],
        ['decor', 'crt', [2.3, 0.0, 6.0], -PI / 2],
        ['decor', 'securityCamera', [-2.8, 2.9, 3.0], PI * 0.75],
        // main hall
        ['hall', { x: [-8, 8], y: [0, 7], z: [-16, 2], w: 'white', e: 'white', gaps: { s: [{ c: 0, w: 2.4 }], n: [{ c: 0, w: 2.4 }] } }],
        ['door', [0, 0, 2.25], { axis: 'x', requires: ['wake'] }],
        ['box', [-8, 0, -7.25], [8, 7, -6.75], 'glass'],
        ['lamp', -4, 7, -2, 2.2, 0.5], ['lamp', 4, 7, -2, 2.2, 0.5], ['lamp', -4, 7, -10, 2.2, 0.5], ['lamp', 4, 7, -10, 2.2, 0.5],
        ['companion', [-3.2, 2.2, -3.5], { follow: true, mood: 'confident' }],                // KESTREL greets you
        ['light', [0, 6, -2], 0xdfe8ff, 26, 18],
        ['light', [0, 6, -11], 0xdfe8ff, 26, 18],
        ['portal', 0, [-8, 1.17, -2], [1, 0, 0]],
        ['portal', 1, [8, 1.17, -11], [-1, 0, 0]],
        ['door', [0, 0, -16.25], { axis: 'x', requires: ['wake'] }],
        ['sign', [2.6, 1.8, 2.01], 0],
        ['decor', 'vines', [-7.9, 7, 0.5], PI / 2],
        ['decor', 'debris', [6.5, 0, 0.5], 0, { args: [3] }],
        ['decor', 'puddle', [-5, 0, -4.5], 0],
        ['decor', 'brokenPanel', [7.2, 1.2, -14.5], -PI / 2],
        ['decor', 'securityCamera', [7.6, 6.2, 1.6], -PI * 0.8],
        ['departure', 0, 0, -16, 8],
        // the supplied voice recording plays from the old monitor when you wake up (the door opens
        // straight away); KESTREL speaks once it has finished
        ['on', [-3, 0, 2.5], [3, 3, 10], { signal: 'wake', clip: 'spawnVoice', at: [2.2, 1.0, 6.0], then: { say: 'c1_wake' } }],
        ['say', [-8, 0, -6], [8, 7, 1.5], 'c1_hall'],
        ['say', [-1.6, 0, -24], [1.6, 3, -17], 'c1_exit'],
      ],
    },
    // 1-2 Upper Landing: take the device from its pedestal, portal onto a ledge, carry the cube, weigh down the plate.
    {
      id: '1-2', name: 'Upper Landing', gun: false,
      ops: [
        ['arrival', 0, 0, 4, 7],
        ['pedestal', [-2.5, 0, 0.5]],
        ['hall', { x: [-9, 9], y: [0, 9], z: [-14, 4], w: 'white', e: 'white', n: 'white', gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }], n: [{ c: 0, w: 2.4, y0: 4, y1: 7 }] } }],
        ['box', [-9, 0, -14], [9, 4, -6], 'floor'],
        ['cube', [5, 0.4, 0]],
        ['dropper', [5, 8.3, 0]],
        ['button', [0, 4, -9.5], 'plate'],
        ['door', [0, 4, -14.25], { axis: 'x', requires: ['plate'] }],
        ['departure', 0, 4, -14, 7],
        ['lamp', -5, 9, -10, 2.2, 0.5], ['lamp', 5, 9, -10, 2.2, 0.5], ['lamp', -5, 9, -2, 2.2, 0.5], ['lamp', 5, 9, -2, 2.2, 0.5],
        ['light', [0, 7.5, -1], 0xdfe8ff, 32, 22],
        ['light', [0, 7.5, -10], 0xdfe8ff, 22, 16],
        ['sign', [-1.9, 1.7, 3.99], 0],
        ['decor', 'crate', [-7.5, 0, 2.5], 0.3, { collide: [0.45, 0.45, 0.45] }],
        ['decor', 'barrel', [-6.4, 0, 3.2], 0, { collide: [0.3, 0.45, 0.3] }],
        ['decor', 'railing', [-5, 4, -6.1], 0, { args: [6] }],
        ['decor', 'railing', [5, 4, -6.1], 0, { args: [6] }],
        ['decor', 'hangingWires', [-3, 9, -3], 0],
        ['say', [-9, 0, -6], [9, 9, 4], 'c2_start'],
        ['on', [-9, 4, -14], [9, 8, -6], { checkpoint: { pos: [0, 4, -7.2], yaw: 0 }, say: 'c2_up' }],
        ['say', [-1.6, 4, -21.5], [1.6, 7.4, -14.5], 'c2_done'],
      ],
    },
    // 1-3 Timed Passage: a pedestal switch holds the exit open for a few seconds; the walk
    // around the divider is too long. Pre-place one aperture by the exit, then press and step through.
    // Secret: a storage ledge high on the west wall, reachable by aperture.
    {
      id: '1-3', name: 'Timed Passage',
      ops: [
        ['arrival', -5, 0, 4, 7],
        ['hall', { x: [-10, 10], y: [0, 7], z: [-16, 4], w: 'white', e: 'white', n: 'metal',
          gaps: { s: [{ c: -5, w: 3.2, y1: 3.4 }], n: [{ c: 5, w: 2.4 }] } }],
        ['box', [-0.25, 0, -16], [0.25, 7, 0], 'metal'],                  // divider, open only at the south end
        ['box', [-0.3, 2.6, -15.9], [0.3, 2.8, 0.1], 'trim', { noCollide: true }],
        ['switch', [-7.2, 0, -8], 'timer', { duration: 3.5, yaw: PI / 2 }],
        ['door', [5, 0, -16.25], { axis: 'x', requires: ['timer'] }],
        ['departure', 5, 0, -16, 7],
        // storage ledge (secret)
        ['box', [-10, 0, -16], [-6, 4, -13], 'floor'],
        ['decor', 'railing', [-6.05, 4, -14.5], PI / 2, { args: [3] }],
        ['decor', 'crate', [-9.2, 4, -15.2], 0.2],
        ['decor', 'shelf', [-8, 4, -15.6], 0],
        ['log', 'log_ch1', [-8.5, 4, -14]],
        ['secret', 'sec_1_3', [-10, 4, -16], [-6, 7, -13]],
        // dressing
        ['decor', 'desk', [-3, 0, 1.5], PI, { collide: [0.8, 0.4, 0.4] }],
        ['decor', 'crt', [-3.3, 0.77, 1.5], PI],
        ['decor', 'chair', [-3, 0, 0.6], 0.4],
        ['decor', 'whiteboard', [-9.95, 0, 1.5], PI / 2],
        ['decor', 'cabinet', [9.5, 0, 2.6], -PI / 2, { collide: [0.3, 0.65, 0.25] }],
        ['decor', 'vines', [9.9, 7, -4], -PI / 2],
        ['decor', 'debris', [3.5, 0, -3], 0, { args: [5] }],
        ['decor', 'puddle', [6, 0, -6], 0],
        ['decor', 'lightCage', [-5, 6.9, -8], 0], ['decor', 'lightCage', [5, 6.9, -8], 0],
        ['lamp', -5, 7, -2, 2.2, 0.5], ['lamp', 5, 7, -2, 2.2, 0.5], ['lamp', -5, 7, -12, 2.2, 0.5], ['lamp', 5, 7, -12, 2.2, 0.5],
        ['light', [-5, 6, -6], 0xdfe8ff, 26, 18],
        ['light', [5, 6, -8], 0xdfe8ff, 26, 18],
        ['sign', [-7.1, 1.7, 3.99], 0],
        ['say', [-10, 0, -4], [0, 7, 4], 'c13_start'],
        ['say', [0.3, 0, -16], [10, 7, -6], 'c13_east'],
      ],
    },
  ],
};
