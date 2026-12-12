// Chapter 5 - Relay. The Experimental Annex and the Directorate Core: everything at once.
const PI = Math.PI;

export default {
  id: 5, title: 'Relay', theme: 'experimental', intro: 'ch5_intro',
  chambers: [
    // 5-1 Annex: steer an energy orb through apertures into the sentry guarding the far landing
    // (knocking it down), then into the catcher that powers the shuttle platform. Ride across.
    {
      id: '5-1', name: 'Calibration Annex',
      ops: [
        ['arrival', 0, 0, 4, 7],
        ['hall', { x: [-9, 9], y: [-8, 9], z: [-28, 4], floor: null, gaps: { s: [{ c: 0, w: 3.2, y0: 0, y1: 3.4 }], n: [{ c: 0, w: 2.4, y0: 0, y1: 3 }] } }],
        ['box', [-9.5, -8, -4], [9.5, 0, 4.5], 'floor'],
        ['box', [-9.5, -8, -28.5], [9.5, 0, -20], 'floor'],
        ['pit', [-9, 9], [-20, -4], -6],
        ['orb', [-8.6, 2.0, 2], [1, 0, 0]],
        ['box', [8.9, 1.6, 1.2], [9, 4.4, 2.8], 'white'],                   // east panel (high, narrow)
        ['box', [-4.8, 0, -28], [-3.2, 3, -27.9], 'white'],                // north panel A (behind the sentry)
        ['box', [3.2, 0, -28], [4.8, 3, -27.9], 'white'],                  // north panel B
        ['catcher', [4, 0.5, 3.6], [0, 0, -1], 'orb51'],
        ['sentry', [-4, 0.5, -23], { yaw: 0, signal: 'sentry51' }],
        ['platform', { points: [[0, -0.14, -5.0], [0, -0.14, -19.0]], size: [3, 0.3, 3], speed: 2.2, wait: 1.6, requires: 'orb51' }],
        ['door', [0, 0, -28.25], { axis: 'x', requires: ['orb51'] }],
        ['departure', 0, 0, -28, 7],
        ['decor', 'armRig', [6, 8.7, -12], 0],
        ['decor', 'armRig', [-6, 8.7, -10], 1.2],
        ['decor', 'labBench', [-6.5, 0, 2.9], PI, { collide: [1.2, 0.46, 0.4] }],
        ['decor', 'monitor', [-6.2, 0.95, 3.0], PI],
        ['decor', 'serverRack', [8.4, 0, -26.5], -PI / 2, { collide: [0.35, 1.0, 0.5] }],
        ['decor', 'serverRack', [8.4, 0, -24.8], -PI / 2, { collide: [0.35, 1.0, 0.5] }],
        ['decor', 'securityCamera', [-8.6, 8, -27.6], PI * 0.2],
        ['lamp', -4, 9, 0, 2.2, 0.5], ['lamp', 4, 9, 0, 2.2, 0.5], ['lamp', 0, 9, -24, 2.4, 0.6],
        ['light', [0, 7, 0], 0xdfe8ff, 28, 20],
        ['light', [0, 7, -24], 0xdfe8ff, 26, 18],
        ['light', [0, -3, -12], 0xc58bff, 16, 18],
        ['sign', [-1.9, 1.7, 3.99], 0],
        ['say', [-9, 0, -4], [9, 6, 4], 'c51_start'],
        ['on', [-9, 0, -28], [9, 5, -20], { say: 'c51_far', checkpoint: { pos: [0, 0, -21], yaw: 0 } }],
      ],
    },
    // 5-2 The Relay: bridge across, then redirect the laser to open the relay door.
    {
      id: '5-2', name: 'The Relay',
      ops: [
        ['arrival', 0, 0, 4, 7],
        ['hall', { x: [-10, 10], y: [-8, 9], z: [-28, 4], floor: null, w: 'white', s: [{ from: -8, to: 0, t: 'metal' }, { from: 0, to: 9, t: 'white' }],
          gaps: { s: [{ c: 0, w: 3.2, y0: 0, y1: 3.4 }], n: [{ c: -5, w: 2.4, y0: 0.3, y1: 3.3 }] } }],
        ['box', [-10.5, -8, -4], [10.5, 0, 4.5], 'floor'],
        ['box', [-10.5, -8, -28.5], [10.5, 0.3, -17], 'floor'],
        ['box', [-10.5, -8.5, -17], [10.5, -8, -4], 'floor'],
        ['box', [-10, -8, -17], [10, -7.6, -4], 'dark', { noCollide: true }],
        ['hazard', [-10, -9, -17], [10, -4, -4]],
        ['box', [-10, -8, -17], [-9.6, 9, -4], 'metal'],
        ['box', [-10, 0.3, -28], [-9.6, 9, -17], 'metal'],
        ['bridge', [9.7, 0.3, 2], [-1, 0, 0], [0, 1, 0]],
        ['cube', [-4, 0.4, -2], { type: 'redirect' }],
        ['laser', [9.65, 0.66, -21], [-1, 0, 0]],
        ['receiver', [-5, 0.8, -27.8], [0, 0, 1], 'r6'],
        ['door', [-5, 0.3, -28.25], { axis: 'x', requires: ['r6'] }],
        ['departure', -5, 0.3, -28, 8],
        ['lamp', 0, 9, -22, 3, 0.6], ['lamp', 0, 9, -11, 3, 0.6], ['lamp', 0, 9, -1, 3, 0.6],
        ['light', [0, 7, 0], 0xdfe8ff, 28, 20],
        ['light', [0, 7, -22], 0xffd0b8, 26, 20],
        ['decor', 'armRig', [5, 8.7, -10], 0.4],
        ['decor', 'relayPylon', [7.5, 0.3, -26], 0],
        ['decor', 'cableRun', [2, 8, -27.5], 0, { args: [10, 1.2] }],
        ['decor', 'securityCamera', [9.6, 8, 3.6], -PI * 0.8],
        ['sign', [-1.9, 1.7, 3.99], 0],
        ['say', [-10, 0, -4], [10, 6, 4], 'c6_start'],
        ['say', [-6.6, 0.3, -30], [-3.4, 3.3, -28.6], 'c6_open'],
        ['checkpoint', [-10, 0.3, -28], [10, 5, -17], { pos: [0, 0.3, -18.5], yaw: 0 }],
        // secret: an observation niche high on the white south wall, above the entrance
        ['hall', { x: [-6, -3], y: [6, 8.6], z: [4.5, 7], n: null }],
        ['box', [-6, 5.5, 4], [-3, 6, 4.5], 'metal'],
        ['log', 'log_ch5', [-4.5, 6, 6]],
        ['secret', 'sec_5_2', [-6, 6, 4.4], [-3, 8.6, 7]],
      ],
    },
    // 5-3 Directorate Core (finale): EVELYN, the Directorate, hangs over the room in her chassis and
    // tries to kill you. Her head follows you; she fires bolts from her eye. Catch a bolt in an aperture
    // and send it back at her to blow one of her ten backup cores loose, then burn it in the incinerator
    // on the west wall. Three relay pylons (laser, orb, power cell) drop the shield round the transfer
    // cradle. With all ten burned the cradle opens: seat KESTREL in it, then press the override in the
    // trapped maintenance room through the east door, and the swap puts KESTREL in her body.
    {
      id: '5-3', name: 'Directorate Core', theme: 'finale',
      ops: [
        ['arrival', 0, 0, 4, 7],
        ['hall', { x: [-14, 14], y: [0, 14], z: [-30, 4], gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }], e: [{ c: -20, w: 2.4, y0: 0, y1: 3 }], n: [{ c: 0, w: 2.4, y0: 0, y1: 3 }] } }],
        // central shield: glass box with a door facing south
        ['box', [-3.5, 0, -19.5], [3.5, 5, -19.2], 'glass'],
        ['box', [-3.5, 0, -12.8], [-1.2, 5, -12.5], 'glass'],
        ['box', [1.2, 0, -12.8], [3.5, 5, -12.5], 'glass'],
        ['box', [-1.2, 3, -12.8], [1.2, 5, -12.5], 'glass'],
        ['box', [-3.8, 0, -19.5], [-3.5, 5, -12.5], 'glass'],
        ['box', [3.5, 0, -19.5], [3.8, 5, -12.5], 'glass'],
        ['box', [-3.8, 5, -19.5], [3.8, 5.3, -12.5], 'glass'],                // glass roof: the Directorate's arm hangs above
        ['door', [0, 0, -12.65], { axis: 'x', width: 2.4, height: 3, requires: ['pyl1', 'pyl2', 'pyl3'] }],
        // EVELYN: the hanging chassis right above the transfer cradle, hostile, ten backup cores on her body
        ['directorateArm', [-4.343, 14, -16.143], { hostile: true, cores: 10, arena: { x: [-14, 14], z: [-30, 4] },
          keepOut: { x: [-4.3, 4.3], z: [-20, -12] }, avoid: [{ x: [-14, -8.5], z: [-24.5, -15.5] }],
          boss: { checkpoint: { pos: [0, 0, 2.5], yaw: 0 }, startZ: 2 } }],
        ['cradle', [0, 0, -16], { signal: 'cores10', trigger: 'override', then: { say: 'betrayal', event: 'swapped' } }],
        // white floor panels for catching her bolts in one aperture and sending them back at her from another
        ['box', [-12, 0, -3.5], [-8.5, 0.02, 1], 'white'],
        ['box', [3, 0, -3], [7, 0.02, 1], 'white'],
        ['box', [-2.5, 0, -11.2], [2.5, 0.02, -8.8], 'white'],
        ['box', [6, 0, -18], [10, 0.02, -13.5], 'white'],
        ['box', [-8.5, 0, -14], [-5, 0.02, -10], 'white'],
        // the incinerator for her backup cores, in the west wall
        ['incinerator', [-14, 0, -12], { normal: [1, 0, 0], need: 10, signal: 'cores10' }],
        ['when', 'cores10', { toast: 'ALL TEN BACKUP CORES INCINERATED · THE CRADLE IS OPENING', say: 'c53_burned' }],
        // pylon 1: laser
        ['laser', [13.65, 0.4, -4], [-1, 0, 0]],
        ['receiver', [-8, 0.5, -29.8], [0, 0, 1], 'pyl1'],
        ['cube', [6, 0.4, 1.5], { type: 'redirect' }],
        ['dropper', [6, 13.3, 1.5]],
        ['decor', 'relayPylon', [-10, 0, -28], 0],
        // pylon 2: orb
        ['orb', [-13.6, 2.0, -9], [1, 0, 0]],
        ['box', [13.9, 1.6, -9.8], [14, 4.4, -8.2], 'white'],
        ['box', [7.2, 0, -30], [8.8, 3, -29.9], 'white'],
        ['catcher', [8, 0.5, 3.6], [0, 0, -1], 'pyl2'],
        ['decor', 'relayPylon', [11, 0, 2.5], 0],
        // pylon 3: power cell from the high west ledge (aperture up), seated in the socket
        ['box', [-14, 0, -24], [-9, 5, -16], 'floor'],
        ['box', [-14, 5, -24], [-13.9, 11, -16], 'white'],
        ['decor', 'railing', [-9.05, 5, -20], PI / 2, { args: [8], collide: [4, 0.55, 0.05] }],
        ['cube', [-11.5, 5.4, -22], { type: 'cell' }],
        ['sentry', [-10, 5.5, -18], { yaw: PI / 2 }],
        ['socket', [-6, 0, -6], 'pyl3'],
        ['decor', 'relayPylon', [-6, 0, -8.4], 0],
        // white panels for getting around
        ['box', [-14, 0, -8], [-13.9, 4, -2], 'white'],
        ['box', [8, 0, 3.9], [12, 4, 4], 'white'],
        // the relay console inside the shield
        ['decor', 'controlPanel', [2.6, 0, -14], PI],
        // ---- the maintenance room through the east door (it opens once KESTREL is in the cradle), rigged
        // with traps: three crushers over the only walkway (acid either side), then a sentry guarding the
        // override button that runs the swap. A wall hides a passage along the north side so you can come
        // at the sentry from behind.
        ['door', [14.25, 0, -20], { axis: 'z', width: 2.4, height: 3, requires: ['kestrelSeated'] }],
        ['hall', { x: [14.5, 36], y: [0, 7], z: [-26, -14], floor: null, w: null }],
        ['box', [14, -0.5, -22], [24, 0, -18], 'floor'],                      // walkway
        ['box', [24, -0.5, -26.5], [36.5, 0, -13.5], 'floor'],                 // far floor
        ['pit', [14.5, 24], [-26, -22], -3], ['pit', [14.5, 24], [-18, -14], -3],
        ['box', [14.5, -3, -22.1], [24, 0, -22], 'metal'], ['box', [14.5, -3, -18], [24, 0, -17.9], 'metal'],
        ['crusher', [16, 0, -22], [17.6, 4.2, -18], { period: 3, phase: 0, stopOn: 'override' }],
        ['crusher', [19.2, 0, -22], [20.8, 4.2, -18], { period: 3, phase: 0.33, stopOn: 'override' }],
        ['crusher', [22.4, 0, -22], [24, 4.2, -18], { period: 3, phase: 0.66, stopOn: 'override' }],
        ['box', [24.6, 0, -22.6], [25.1, 7, -16.5], 'metal'],                   // cover wall at the walkway's end
        ['box', [25.1, 0, -23.2], [31.5, 7, -22.7], 'metal'],                   // hides the north passage
        ['sentry', [32.4, 0.5, -19.6], { yaw: -PI / 2 }],                       // faces the walkway (west)
        ['switch', [35, 0, -19.6], 'override', { yaw: -PI / 2 }],
        ['light', [20, 6, -20], 0xffb060, 14, 14], ['light', [31, 6, -20], 0xff6050, 14, 14],
        ['lamp', 20, 7, -20, 2, 0.5], ['lamp', 31, 7, -24.5, 2, 0.5],
        ['decor', 'hangingWires', [28, 7, -16], 0],
        ['decor', 'debris', [34, 0, -15], 0, { args: [5] }],
        ['say', [14.5, 0, -22], [17, 4, -18], 'c53_traps'],
        ['when', 'override', { toast: 'OVERRIDE PRESSED · TRANSFER STARTED' }],
        ['when', 'cradleReady', { say: 'c53_cradle' }],
        // ---- after the swap the north lift opens. Step in: KESTREL has other plans for it.
        ['door', [0, 0, -30.25], { axis: 'x', requires: ['swapDone'] }],
        ['departure', 0, 0, -30, 7, { exit: { plunge: true, requires: 'swapDone' } }],
        // dressing
        ['decor', 'pipeBundle', [0, 12, -29.6], 0, { args: [28] }],
        ['decor', 'cableRun', [-7, 12.5, -12], PI / 2, { args: [16, 1.5] }],
        ['decor', 'cableRun', [7, 12.5, -12], PI / 2, { args: [16, 1.5] }],
        ['decor', 'serverRack', [13.3, 0, -26], -PI / 2, { collide: [0.35, 1.0, 0.5] }],
        ['decor', 'serverRack', [13.3, 0, -24.4], -PI / 2, { collide: [0.35, 1.0, 0.5] }],
        ['decor', 'serverRack', [13.3, 0, -22.8], -PI / 2, { collide: [0.35, 1.0, 0.5] }],
        ['decor', 'securityCamera', [13.6, 9, 3.6], -PI * 0.8],
        ['decor', 'securityCamera', [-13.6, 9, -29.6], PI * 0.2],
        ['lamp', -8, 14, -6, 2.4, 0.6], ['lamp', 8, 14, -6, 2.4, 0.6], ['lamp', -8, 14, -24, 2.4, 0.6], ['lamp', 8, 14, -24, 2.4, 0.6],
        ['light', [0, 10, -4], 0xdfe8ff, 34, 26],
        ['light', [0, 8, -22], 0xff5a4a, 30, 24],
        ['light', [-11, 9, -20], 0xdfe8ff, 18, 14],
        ['sign', [-1.9, 1.7, 3.99], 0],
        ['on', [-14, 5, -24], [-9, 9, -16], { say: 'c53_ledge' }],
        ['on', [-3.4, 0, -12.5], [3.4, 4, -11], { say: 'c53_open' }],
      ],
    },
  ],
};
