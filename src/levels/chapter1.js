// Chapter 1 - Reactivation. The Old Testing Wing: dusty, warm-lit, half-abandoned.
// Teaches: fixed portals, the Displacement Rig, carrying cubes, plates, timed switches.
const PI = Math.PI;

export default {
  id: 1, title: 'Reactivation', theme: 'old', intro: 'ch1_intro',
  chambers: [
    // 1-1 Awakening: no device yet. Time the steam jets in the corridor, carry the cube from the
    // recovery bay through the fixed apertures onto the plate that unlocks the stairs, then hit the
    // gallery switch and sprint the length of the gallery before the exit door shuts again.
    // Layout follows a fan Tinkercad blockout (round entry tower, tapered corridor, square room,
    // tall hall north of it, exit lift high in the far corner), built from our own pieces: you rise
    // in the glass pod, follow the narrowing corridor into the recovery bay, cross the tall hall
    // through the two fixed apertures, climb the stairs to the gallery and take the lift.
    {
      id: '1-1', name: 'Awakening', gun: false,
      spawn: { pos: [-13, 0, 6.5], yaw: -PI / 2 },
      ops: [
        // round entry tower: the pod lifts you up into a lit drum with a glowing ceiling
        ['hall', { x: [-15.6, -10.4], y: [0, 4.6], z: [3.9, 9.1], ceil: 'light',
          w: [{ from: 0, to: 0.4, t: 'metal' }, { from: 0.4, to: 0.5, t: 'light' }, { from: 0.5, to: 3.6, t: 'white' }, { from: 3.6, to: 3.8, t: 'light' }, { from: 3.8, to: 4.6, t: 'metal' }],
          n: [{ from: 0, to: 0.4, t: 'metal' }, { from: 0.4, to: 0.5, t: 'light' }, { from: 0.5, to: 3.6, t: 'white' }, { from: 3.6, to: 3.8, t: 'light' }, { from: 3.8, to: 4.6, t: 'metal' }],
          s: [{ from: 0, to: 0.4, t: 'metal' }, { from: 0.4, to: 0.5, t: 'light' }, { from: 0.5, to: 3.6, t: 'white' }, { from: 3.6, to: 3.8, t: 'light' }, { from: 3.8, to: 4.6, t: 'metal' }],
          e: 'metal', gaps: { e: [{ c: 6.5, w: 2.4, y1: 3 }] } }],
        ['arrivalLift', [-13, 0, 6.5], { yaw: -PI / 2 }],
        // the drum's corners are chamfered so it reads round, with pillars between the panels
        ['box', [-15.6, 0, 3.9], [-14.8, 4.6, 4.7], 'metal'], ['box', [-15.6, 0, 8.3], [-14.8, 4.6, 9.1], 'metal'],
        ['box', [-11.2, 0, 3.9], [-10.4, 4.6, 4.7], 'metal'], ['box', [-11.2, 0, 8.3], [-10.4, 4.6, 9.1], 'metal'],
        ['box', [-14.85, 0.5, 4.65], [-14.75, 3.6, 4.75], 'light', { noCollide: true }], ['box', [-14.85, 0.5, 8.25], [-14.75, 3.6, 8.35], 'light', { noCollide: true }],
        ['box', [-11.25, 0.5, 4.65], [-11.15, 3.6, 4.75], 'light', { noCollide: true }], ['box', [-11.25, 0.5, 8.25], [-11.15, 3.6, 8.35], 'light', { noCollide: true }],
        ['decor', 'desk', [-14.6, 0, 8.2], PI / 2, { collide: [0.35, 0.4, 0.6] }],
        ['decor', 'crt', [-14.6, 0.78, 8.2], PI / 2],
        ['decor', 'securityCamera', [-15.3, 4.2, 4.3], PI * 0.25],
        ['decor', 'ventGrille', [-13, 4.2, 9.05], PI],
        // tapered corridor east: the walls step in twice and the ceiling drops, lit along each step
        ['hall', { x: [-10.4, -4], y: [0, 3.6], z: [4.5, 8.5], w: null, e: null, ceil: 'light' }],
        ['box', [-8.2, 0, 4.5], [-6.4, 3.6, 4.9], 'metal'], ['box', [-8.2, 0, 8.1], [-6.4, 3.6, 8.5], 'metal'],
        ['box', [-6.4, 0, 4.5], [-4, 3.6, 5.3], 'metal'], ['box', [-6.4, 0, 7.7], [-4, 3.6, 8.5], 'metal'],
        ['box', [-6.4, 3.0, 4.5], [-4, 3.6, 8.5], 'metal'],
        ['box', [-8.25, 0.05, 4.9], [-8.15, 3.5, 5.0], 'light', { noCollide: true }], ['box', [-8.25, 0.05, 8.0], [-8.15, 3.5, 8.1], 'light', { noCollide: true }],
        ['box', [-6.45, 0.05, 5.3], [-6.35, 2.95, 5.4], 'light', { noCollide: true }], ['box', [-6.45, 0.05, 7.6], [-6.35, 2.95, 7.7], 'light', { noCollide: true }],
        ['box', [-10.3, 0, 5.4], [-4.1, 0.02, 5.5], 'light', { noCollide: true }], ['box', [-10.3, 0, 7.5], [-4.1, 0.02, 7.6], 'light', { noCollide: true }],
        ['decor', 'pipeBundle', [-8.3, 3.1, 4.75], 0, { args: [4] }],
        ['decor', 'cableRun', [-8.3, 3.3, 8.2], 0],
        // three ruptured steam lines across the corridor, staggered: wait for each gap
        ['steam', [-10.0, 0, 4.5], [-9.0, 3.6, 8.5], { period: 2.4, on: 0.45, phase: 0 }],
        ['steam', [-7.9, 0, 4.9], [-6.9, 3.6, 8.1], { period: 2.4, on: 0.45, phase: 0.33 }],
        ['steam', [-5.6, 0, 5.3], [-4.6, 3.0, 7.7], { period: 2.4, on: 0.45, phase: 0.66 }],
        ['decor', 'steamVent', [-9.5, 3.3, 6.5], 0], ['decor', 'steamVent', [-7.4, 3.3, 6.5], 0], ['decor', 'steamVent', [-5.1, 2.7, 6.5], 0],
        ['decor', 'warnLight', [-10.3, 2.6, 4.6], PI / 2], ['decor', 'hazardStrip', [-7.4, 0.01, 6.5], PI / 2],
        ['notice', [-10.38, 1.7, 7.6], PI / 2, ['STEAM LINE', 'RUPTURED', 'WAIT FOR', 'THE HISS TO STOP'], 0.8],
        // recovery bay (the square room): bed, cabinet, a round floor hatch in the corner
        ['hall', { x: [-4, 4], y: [0, 5], z: [2.5, 10], n: null, w: 'white', e: 'white', s: 'white', floor: 'wfloor', ceil: 'white', gaps: { w: [{ c: 6.5, w: 2.4, y1: 3 }] } }],
        ['lamp', 0, 5, 6.5, 2.4, 0.6],
        ['light', [0, 4.4, 6.5], 0xffe9cf, 16, 12],
        ['box', [1.4, 0, 7.6], [3.6, 0.55, 9.8], 'trim'],
        ['box', [1.5, 0.55, 7.7], [3.5, 0.7, 9.7], 'white', { noCollide: true }],
        ['box', [1.3, 0.7, 9.5], [3.7, 1.6, 9.9], 'glass', { noCollide: true }],
        ['decor', 'cabinet', [-3.5, 0, 9.4], PI, { collide: [0.25, 0.65, 0.3] }],
        ['decor', 'hatch', [3.0, 0.01, 3.4], 0],
        ['cube', [-2.4, 0.4, 4.0]],
        ['decor', 'desk', [-3.3, 0, 6.6], PI / 2, { collide: [0.35, 0.4, 0.6] }],
        ['decor', 'monitor', [-3.3, 0.78, 6.4], PI / 2], ['decor', 'keyboard', [-3.1, 0.78, 6.9], PI / 2],
        ['decor', 'chair', [-2.5, 0, 6.7], -PI / 2], ['decor', 'mug', [-3.4, 0.78, 7.1], 0], ['decor', 'clipboard', [-3.2, 0.78, 6.0], 0.4],
        ['decor', 'shelf', [3.7, 0, 5.4], -PI / 2, { collide: [0.2, 0.9, 0.5] }],
        ['decor', 'wallFan', [3.95, 3.6, 8.6], -PI / 2],
        ['decor', 'pipe', [0, 4.7, 9.9], 0, { args: [7.6] }],
        ['notice', [-1.6, 1.7, 9.98], PI, ['RECOVERY BAY', 'SUBJECT MAY CARRY', 'ONE (1) CUBE', ''], 0.8],
        ['on', [-4, 0, 2.5], [4, 3, 10], { checkpoint: { pos: [0, 0, 7], yaw: 0 } }],
        ['decor', 'lightStrip', [-3.95, 4.2, 6.5], PI / 2],
        ['decor', 'lightStrip', [3.95, 4.2, 6.5], -PI / 2],
        ['decor', 'securityCamera', [-3.6, 4.6, 3.0], PI * 0.75],
        ['sign', [2.6, 1.8, 2.51], 0],
        // tall hall: glass across the middle, fixed apertures either side, gallery and stairs north
        ['hall', { x: [-8, 8], y: [0, 11], z: [-16, 2], w: 'white', e: 'white', n: 'white', s: 'white', ceil: 'white', floor: 'wfloor',
          gaps: { s: [{ c: 0, w: 2.4 }], n: [{ c: 5, w: 2.4, y0: 4, y1: 6.6 }] } }],
        ['door', [0, 0, 2.25], { axis: 'x', requires: ['wake'] }],
        ['box', [-8, 0, -7.25], [8, 11, -6.75], 'glass'],
        ['box', [-8, 0, -7.35], [8, 0.3, -6.65], 'trim'],
        ['lamp', -4, 11, -2, 2.4, 0.5], ['lamp', 4, 11, -2, 2.4, 0.5], ['lamp', -4, 11, -11, 2.4, 0.5], ['lamp', 4, 11, -11, 2.4, 0.5],
        ['companion', [-3.2, 2.2, -3.5], { follow: true, mood: 'confident' }],                // KESTREL greets you
        ['light', [0, 9, -2], 0xdfe8ff, 26, 20],
        ['light', [0, 9, -11], 0xdfe8ff, 26, 20],
        ['portal', 0, [-8, 1.17, -2], [1, 0, 0]],
        ['portal', 1, [8, 1.17, -11], [-1, 0, 0]],
        // the stairs are locked until the plate north of the glass is held down (by the cube: you
        // cannot stand on it and climb at the same time)
        ['button', [2, 0, -10.5], 'stairPlate'],
        ['door', [-6.8, 0, -8.25], { axis: 'x', requires: ['stairPlate'] }],
        ['decor', 'hazardStrip', [-6.8, 0.01, -7.9], 0],
        ['notice', [-4.6, 1.8, -7.22], 0, ['STAIR LOCK', 'WEIGHT ON PLATE', 'REQUIRED', ''], 0.8],
        ['decor', 'controlPanel', [3.6, 0, -9.0], -PI / 2],
        // stairs up the west wall (16 steps, 4 m) to a gallery along the north wall, lit nosings
        ...Array.from({ length: 16 }, (_, k) => ['box', [-8, 0, -8.5 - (k + 1) * 0.32], [-5.6, (k + 1) * 0.25, -8.5 - k * 0.32], 'trim']),
        ...Array.from({ length: 16 }, (_, k) => ['box', [-5.62, (k + 1) * 0.25 - 0.03, -8.5 - (k + 1) * 0.32], [-5.57, (k + 1) * 0.25 + 0.005, -8.5 - k * 0.32], 'light', { noCollide: true }]),
        // stepped glass balustrade along the open side of the stairs
        ...Array.from({ length: 16 }, (_, k) => ['box', [-5.6, (k + 1) * 0.25, -8.5 - (k + 1) * 0.32], [-5.52, (k + 1) * 0.25 + 1.0, -8.5 - k * 0.32], 'glass']),
        ['box', [-8, 3.6, -16], [8, 4, -13.6], 'trim'],
        ['box', [-5.6, 3.6, -13.62], [8, 3.64, -13.56], 'light', { noCollide: true }],
        ['decor', 'railing', [1.2, 4, -13.7], 0, { args: [13], collide: [6.8, 0.5, 0.05] }],
        ['box', [-2.2, 0, -15.4], [-1.8, 3.6, -15.0], 'metal'], ['box', [3.6, 0, -15.4], [4.0, 3.6, -15.0], 'metal'],
        ['box', [-1.85, 0.3, -15.05], [-1.75, 3.5, -14.95], 'light', { noCollide: true }], ['box', [3.95, 0.3, -15.05], [4.05, 3.5, -14.95], 'light', { noCollide: true }],
        ['decor', 'observationWindow', [0, 8, 1.95], PI],
        // the exit only opens for a moment: hit the switch at the far end of the gallery and sprint
        ['switch', [-7.3, 4, -15.2], 'exitRun', { duration: 2.6, yaw: -PI / 2 }],
        ['door', [5, 4, -16.25], { axis: 'x', requires: ['wake', 'exitRun'] }],
        ['decor', 'beacon', [5, 7.4, -15.95], 0], ['decor', 'callPanel', [6.7, 5.4, -15.95], 0],
        ['notice', [-5.5, 5.6, -15.96], 0, ['EXIT TIMER', '2.6 SECONDS', 'RUN', ''], 0.8],
        ['on', [-8, 3.9, -16], [-5.6, 6, -13.6], { checkpoint: { pos: [-6.8, 4, -14.6], yaw: -PI / 2 } }],
        // hall detail: pipe runs, cable trays, ducts, a lit strip under the gallery, desks below it
        ['decor', 'pipeBundle', [7.85, 9.2, -7], PI / 2, { args: [16] }],
        ['decor', 'cableRun', [-7.85, 9.6, -7], PI / 2],
        ['decor', 'duct', [0, 10.4, -7], PI / 2],
        ['decor', 'ibeam', [0, 10.8, -2], 0], ['decor', 'ibeam', [0, 10.8, -11], 0],
        ['box', [-5.6, 3.55, -13.75], [8, 3.6, -13.65], 'light', { noCollide: true }],
        ['decor', 'serverRack', [1.0, 0, -15.5], 0, { collide: [0.3, 1, 0.3] }],
        ['decor', 'desk', [6.4, 0, -15.3], 0, { collide: [0.6, 0.4, 0.35] }], ['decor', 'monitor', [6.4, 0.78, -15.4], 0],
        ['decor', 'warnLight', [-6.8, 3.3, -8.0], 0],
        ['decor', 'lightStrip', [7.95, 6.0, -2], -PI / 2], ['decor', 'lightStrip', [-7.95, 6.0, -11], PI / 2],
        ['decor', 'vines', [-7.9, 11, 0.5], PI / 2],
        ['decor', 'debris', [6.5, 0, 0.5], 0, { args: [3] }],
        ['decor', 'puddle', [-5, 0, -4.5], 0],
        ['decor', 'brokenPanel', [7.2, 1.2, -14.0], -PI / 2],
        ['decor', 'securityCamera', [7.6, 10.2, 1.6], -PI * 0.8],
        ['departure', 5, 4, -16, 8],
        // the supplied voice recording plays from the old monitor when you wake up (the door opens
        // straight away); KESTREL speaks once it has finished
        ['on', [-15.6, 0, 3.9], [-10.4, 4, 9.1], { signal: 'wake', clip: 'spawnVoice', at: [-14.6, 1.0, 8.2], then: { say: 'c1_wake' } }],
        ['say', [-8, 0, -6], [8, 7, 1.5], 'c1_hall'],
        ['say', [3.4, 4, -24], [6.6, 7, -17], 'c1_exit'],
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
