// Chapter 2 - Momentum. The Damaged Laboratories: cracked panels, flickering lamps, a lift shaft.
// Teaches: flinging, moving platforms, latches, sentries.
const PI = Math.PI;

export default {
  id: 2, title: 'Momentum', theme: 'damaged', intro: 'ch2_intro',
  chambers: [
    // 2-1 Momentum: drop into a floor portal, launch off the angled panel across the coolant.
    {
      id: '2-1', name: 'Momentum',
      spawn: { pos: [-18.5, 10, 0], yaw: -PI / 2 },
      ops: [
        ['hall', { x: [-20, -14.5], y: [10, 13.4], z: [-1.6, 1.6], e: null }],
        ['lamp', -17, 13.4, 0, 2, 0.5],
        ['hall', { x: [-14, 22], y: [0, 15], z: [-6, 6], floor: null, n: 'metal', s: [{ from: 0, to: 9.5, t: 'metal' }, { from: 9.5, to: 15, t: 'white' }],
          gaps: { w: [{ c: 0, w: 3.2, y0: 10, y1: 13.4 }] } }],
        ['box', [-14.5, -0.5, -6.5], [-8, 0, 6.5], 'floor'],
        ['box', [-8, -0.5, -6.5], [2, 0, 6.5], 'wfloor'],
        ['box', [-14, 0, -6], [-8, 10, 6], 'floor'],
        ['box', [-14, 10, 5.9], [-8.4, 15, 6], 'white'],
        ['rbox', [-5.0, 0.68, 0], [3.4, 0.5, 4.6], [0, 0, -PI / 6], 'white'],
        ['box', [2, -5.5, -6.5], [7, -5, 6.5], 'floor'],
        ['box', [2, -5, -6.5], [7, 0, -6], 'metal'],
        ['box', [2, -5, 6], [7, 0, 6.5], 'metal'],
        ['box', [2, -5, -6], [7, -4.6, 6], 'dark', { noCollide: true }],
        ['hazard', [2, -6, -6], [7, -2.2, 6]],
        ['box', [7, -5, -6.5], [22.5, 3, 6.5], 'floor'],
        ['box', [1.6, -5, -6], [2, 0, 6], 'metal'],
        ['field', [15.4, 3, -6], [15.6, 15, 6]],   // emancipation grid in front of the exit lift
        ['exit', [18, 3, 0], { yaw: PI / 2, shaftFrom: 12 }],
        ['light', [-4, 12, 0], 0xdfe8ff, 40, 26],
        ['light', [14, 10, 0], 0xcfe0ff, 30, 22],
        ['lamp', -4, 15, 0, 2.4, 0.6], ['lamp', 6, 15, 0, 2.4, 0.6], ['lamp', 16, 15, 0, 2.4, 0.6],
        ['sign', [-13.99, 11.6, -2.6], PI / 2],
        ['decor', 'railing', [-8.05, 10, 0], PI / 2, { args: [12] }],
        ['decor', 'brokenPanel', [21.6, 5, -3], -PI / 2],
        ['decor', 'hangingWires', [4.5, 15, 2], 0],
        ['decor', 'steamVent', [4.5, -5, -4], 0],
        ['decor', 'debris', [12, 3, 4], 0, { args: [7] }],
        ['decor', 'labBench', [14, 3, -5.4], 0, { collide: [1.2, 0.46, 0.4] }],
        ['decor', 'securityCamera', [21.7, 9, 5.6], -PI * 0.75],
        ['say', [-14.5, 10, -1.6], [-8, 13, 1.6], 'c3_start'],
        ['checkpoint', [-14, 10, -6], [-8, 13, 6], { pos: [-11, 10, 0], yaw: -PI / 2 }],
        ['on', [7, 3, -6], [22, 8, 6], { say: 'c3_land', checkpoint: { pos: [10, 3, 0], yaw: -PI / 2 } }],
      ],
    },
    // 2-2 Lift Shaft: the cube is locked in a glass cage (enter and leave it by aperture), a plate
    // latches the lift on, then ride the lift with the cube to the upper plate.
    {
      id: '2-2', name: 'Lift Shaft',
      ops: [
        ['arrival', 0, 0, 4, 7],
        ['hall', { x: [-8, 8], y: [0, 12], z: [-14, 4], gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }, { c: -5, w: 2.6, y0: 4.5, y1: 7 }], n: [{ c: 0, w: 2.4, y0: 8, y1: 11 }] } }],
        // secret: a dead technician's alcove above the entrance; its pale back wall faces the room
        ['hall', { x: [-6.3, -3.7], y: [4.5, 7], z: [4.5, 6.8], n: null, s: 'white' }],
        ['box', [-6.3, 4.0, 4.0], [-3.7, 4.5, 4.5], 'metal'],
        ['decor', 'toolbox', [-5.6, 4.5, 6.2], 0.3],
        ['log', 'log_ch2', [-4.6, 4.5, 5.8]],
        ['secret', 'sec_2_2', [-6.3, 4.5, 4.4], [-3.7, 7, 6.8]],
        ['box', [-8, 0, -14], [8, 8, -8], 'floor'],                         // upper landing (top y = 8)
        ['box', [-1.7, 7.7, -8.1], [1.7, 8.05, -7.9], 'hazard', { noCollide: true }],
        // glass cage holding the cube, with aperture panels inside and above it
        ['box', [5, 0, -8], [5.2, 2.6, 0], 'glass'],
        ['box', [5, 0, -0.2], [8, 2.6, 0], 'glass'],
        ['box', [7.9, 0, -6.6], [8, 2.6, -1.2], 'white'],
        ['box', [7.9, 3.0, -6.6], [8, 6.6, -1.2], 'white'],
        ['box', [-8, 0, -6.4], [-7.9, 3.2, -1.2], 'white'],                // west panel
        ['cube', [6.5, 0.4, -4]],
        ['dropper', [6.5, 11.3, -4]],
        // lift
        ['button', [-4, 0, -3], 'liftPlate'],
        ['logic', { op: 'latch', inputs: ['liftPlate'], output: 'liftOn' }],
        ['platform', { points: [[0, -0.14, -6.5], [0, 7.85, -6.5]], size: [3, 0.3, 3], speed: 1.6, wait: 3.0, requires: 'liftOn' }],
        ['decor', 'truss', [-1.7, 6, -5.0], PI / 2, { args: [12], rot: [0, 0, PI / 2] }],
        ['button', [0, 8, -11], 'topPlate'],
        ['door', [0, 8, -14.25], { axis: 'x', requires: ['topPlate'] }],
        ['departure', 0, 8, -14, 7],
        // damaged lab dressing
        ['decor', 'labBench', [-5.5, 0, 2.9], PI, { collide: [1.2, 0.46, 0.4] }],
        ['decor', 'monitor', [-5.2, 0.95, 3.0], PI],
        ['decor', 'brokenPanel', [-7.6, 4.5, 1], PI / 2],
        ['decor', 'hangingWires', [3, 12, 1], 0],
        ['decor', 'hangingWires', [-4, 12, -5], 0.7],
        ['decor', 'debris', [2.5, 0, 1.5], 0, { args: [11] }],
        ['decor', 'debris', [-5, 8, -12], 0, { args: [12] }],
        ['decor', 'serverRack', [-7.2, 8, -13.2], PI / 2, { collide: [0.35, 1.0, 0.5] }],
        ['decor', 'wallFan', [-7.9, 10, -11], PI / 2],
        ['decor', 'railing', [-5, 8, -8.05], 0, { args: [6] }],
        ['decor', 'railing', [5, 8, -8.05], 0, { args: [6] }],
        ['lamp', -4, 12, -2, 2.2, 0.5], ['lamp', 4, 12, -2, 2.2, 0.5], ['lamp', 0, 12, -11, 2.2, 0.5],
        ['light', [0, 10, -1], 0xdfe8ff, 32, 22],
        ['light', [0, 10.5, -11], 0xdfe8ff, 22, 16],
        ['light', [6.5, 2.3, -4], 0x9fe8ff, 8, 6],
        ['sign', [-1.9, 1.7, 3.99], 0],
        ['say', [-8, 0, -8], [8, 6, 4], 'c22_start'],
        ['on', [-8, 8, -14], [8, 11, -8], { checkpoint: { pos: [0, 8, -9], yaw: 0 }, say: 'c22_top' }],
      ],
    },
    // 2-3 Sentry Gallery: two sentries watch the length of the hall. Get behind them by aperture,
    // pick them up and set them down on their sides. The exit unlocks when both are off.
    {
      id: '2-3', name: 'Sentry Gallery',
      ops: [
        ['arrival', 0, 0, 4, 7],
        ['hall', { x: [-7, 7], y: [0, 6], z: [-26, 4], gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }], n: [{ c: 0, w: 2.4 }] } }],
        ['box', [-7, 0, -1.2], [-6.9, 3.4, 3.2], 'white'],                // south-west panel by the entrance
        ['box', [-5.6, 0, -26], [-2, 3.4, -25.9], 'white'],                // north panel behind the sentries
        ['box', [-7, 0, -14], [-3.5, 1.2, -13], 'metal'],                  // low cover
        ['box', [3.5, 0, -10], [7, 1.2, -9], 'metal'],
        ['sentry', [-2.5, 0.5, -18], { yaw: 0, signal: 's1off' }],
        ['sentry', [2.5, 0.5, -18], { yaw: 0, signal: 's2off' }],
        ['door', [0, 0, -26.25], { axis: 'x', requires: ['s1off', 's2off'] }],
        ['departure', 0, 0, -26, 7],
        ['decor', 'securityCamera', [6.6, 5.4, -25.5], -PI * 0.8],
        ['decor', 'securityCamera', [-6.6, 5.4, 3.4], PI * 0.2],
        ['decor', 'cabinet', [6.5, 0, 2.5], -PI / 2, { collide: [0.3, 0.65, 0.25] }],
        ['decor', 'brokenPanel', [6.6, 2.5, -18], -PI / 2],
        ['decor', 'debris', [-4.5, 0, -6], 0, { args: [13] }],
        ['decor', 'hangingWires', [0, 6, -12], 0],
        ['decor', 'puddle', [3, 0, -21], 0],
        ['lamp', 0, 6, -2, 2.2, 0.5], ['lamp', 0, 6, -12, 2.2, 0.5], ['lamp', 0, 6, -22, 2.2, 0.5],
        ['light', [0, 5, -4], 0xdfe8ff, 24, 16],
        ['light', [0, 5, -19], 0xffd0c0, 24, 16],
        ['sign', [-1.9, 1.7, 3.99], 0],
        ['say', [-7, 0, -2], [7, 6, 4], 'c23_start'],
        ['on', [-7, 0, -26], [7, 6, -20], { checkpoint: { pos: [-3.8, 0, -24.6], yaw: PI } }],
      ],
    },
  ],
};
