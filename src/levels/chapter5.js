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
    // 5-3 Directorate Core (finale): a big circular arena. EVELYN, the Directorate, hangs over its
    // middle in her chassis, her yellow eye following you. Under her the transfer cradle is open: put
    // KESTREL in it. That opens the maintenance door in the entry corridor: the way to the override runs
    // west and north through her traps (crushers, steam vents, a floor that drops into a pit) to a control
    // room with a glass wall onto the arena. The override stands in a ring of spring plates: a plate you
    // step on throws you back out, and lies flat while it re-cocks, so take the hit and run straight back
    // in over it. Press the override and watch through the glass as the ripper does the swap.
    {
      id: '5-3', name: 'Directorate Core', theme: 'core',
      ops: [
        ['arrival', 0, 0, 4, 7, { w: [{ c: 8, w: 2.6, y1: 3.0 }] }],
        // the arena: floor, ceiling and a ring wall of portal panels and metal, 24 m across the middle
        ['box', [-26, -0.5, -46], [26, 0, 6], 'floor'],
        ['box', [-26, 14, -46], [26, 14.5, 6], 'metal'],
        ['arenaRing', [0, 0, -20], { r: 24, h: 14, n: 40, gaps: [[0, 3.2], [Math.PI, 2.4], [-Math.PI / 2, 6]], detail: true }],
        // close the ring round the two doors
        ['box', [-2.6, 0, 3.8], [-1.6, 14, 4.8], 'metal'], ['box', [1.6, 0, 3.8], [2.6, 14, 4.8], 'metal'], ['box', [-2.6, 3.4, 3.8], [2.6, 14, 4.8], 'metal'],
        ['box', [-2.6, 0, -44.8], [-1.2, 14, -43.8], 'metal'], ['box', [1.2, 0, -44.8], [2.6, 14, -43.8], 'metal'], ['box', [-2.6, 3, -44.8], [2.6, 14, -43.8], 'metal'],
        // EVELYN: the hanging chassis right above the cradle; she watches you and does not shoot
        ['directorateArm', [-4.343, 14, -20.143], { track: true, cores: 0 }],
        ['logic', { op: 'not', inputs: ['never'], output: 'cradleOpen' }],
        ['cradle', [0, 0, -20], { signal: 'cradleOpen', trigger: 'override', then: { say: 'betrayal', event: 'swapped' } }],
        // ---- the maintenance route: opens once KESTREL is in the cradle
        ['door', [-1.85, 0, 8], { axis: 'z', requires: ['kestrelSeated'] }],
        ['hall', { x: [-38, -2.1], y: [0, 4.5], z: [5.6, 9.4], e: null, floor: null, gaps: { n: [{ c: -36, w: 4, y1: 4.5 }] } }],
        ['box', [-24, -0.5, 5.1], [-2.1, 0, 9.9], 'floor'], ['box', [-38.5, -0.5, 5.1], [-30, 0, 9.9], 'floor'],
        ['crusher', [-8, 0, 5.6], [-6, 4.4, 9.4], { period: 2.4, phase: 0 }],
        ['crusher', [-12, 0, 5.6], [-10, 4.4, 9.4], { period: 2.4, phase: 0.5 }],
        ['steam', [-17, 0, 5.6], [-15, 4.4, 9.4], { period: 2.6, on: 0.55, phase: 0 }],
        ['steam', [-22, 0, 5.6], [-20, 4.4, 9.4], { period: 2.6, on: 0.55, phase: 0.5 }],
        ['box', [-30, -6.5, 5.6], [-24, -6, 9.4], 'floor'], ['box', [-30, -6, 5.1], [-24, 0, 5.6], 'metal'], ['box', [-30, -6, 9.4], [-24, 0, 9.9], 'metal'],
        ['hazard', [-30, -6, 5.6], [-24, -2.2, 9.4]],
        ['fallingFloor', [-26, -0.3, 5.6], [-24, 0, 9.4], { delay: 0.5 }], ['fallingFloor', [-28, -0.3, 5.6], [-26, 0, 9.4], { delay: 0.5 }], ['fallingFloor', [-30, -0.3, 5.6], [-28, 0, 9.4], { delay: 0.5 }],
        ['hall', { x: [-38, -34], y: [0, 4.5], z: [-25.6, 5.1], s: null, gaps: { e: [{ c: -20, w: 2.6, y1: 3.0 }] } }],
        ['crusher', [-38, 0, -1], [-34, 4.4, 1], { period: 2.2, phase: 0 }],
        ['crusher', [-38, 0, -6], [-34, 4.4, -4], { period: 2.2, phase: 0.5 }],
        ['steam', [-38, 0, -12], [-34, 4.4, -10], { period: 2.4, on: 0.55, phase: 0 }],
        ['steam', [-38, 0, -17], [-34, 4.4, -15], { period: 2.4, on: 0.55, phase: 0.5 }],
        // the control room, with a glass wall onto the arena (and a door through it, for after the swap)
        ['hall', { x: [-33.5, -23.1], y: [0, 5], z: [-25.6, -14.4], w: null, e: null }],
        ['box', [-23.4, 0, -25.6], [-23.1, 5, -17.2], 'glass'], ['box', [-23.4, 0, -14.8], [-23.1, 5, -14.4], 'glass'], ['box', [-23.4, 3, -17.2], [-23.1, 5, -14.8], 'glass'],
        ['box', [-24.7, 5, -25.7], [-23.1, 14, -14.3], 'metal'],
        ['door', [-23.25, 0, -16], { axis: 'z', requires: ['swapDone'] }],
        ['springRing', [-28.5, 0, -20], { n: 10, r0: 1.5, r1: 3.4, recharge: 2.6 }],
        ['switch', [-28.5, 0, -20], 'override', { yaw: -PI / 2, toggle: true }],
        ['checkpoint', [-6, 0, 5.6], [-2.1, 4, 9.4], { pos: [-3.5, 0, 7.5], yaw: PI / 2 }],
        ['checkpoint', [-38, 0, 2], [-34, 4, 5.1], { pos: [-36, 0, 3.5], yaw: 0 }],
        ['checkpoint', [-33.5, 0, -22], [-32, 4, -18], { pos: [-32.8, 0, -20], yaw: -PI / 2 }],
        ['say', [-6, 0, 5.6], [-2.1, 4, 9.4], 'c53_traps'],
        ['say', [-38, 0, -6.5], [-34, 4, -6], 'c53_gauntlet'],
        ['when', 'kestrelSeated', { toast: 'MAINTENANCE DOOR OPEN · ENTRY CORRIDOR' }],
        ['when', 'override', { toast: 'OVERRIDE PRESSED · TRANSFER STARTED' }],
        ['when', 'cradleReady', { say: 'c53_cradle' }],
        ['say', [-3, 0, -3], [3, 4, 1], 'c53_start'],
        // ---- after the swap the north lift opens. Step in: KESTREL has other plans for it.
        ['door', [0, 0, -44.25], { axis: 'x', requires: ['swapDone'] }],
        ['departure', 0, 0, -44, 7, { exit: { plunge: true, requires: 'swapDone' } }],
        // light and dressing
        ['light', [0, 11, -20], 0xffe6b0, 55, 36],
        ['light', [-13, 9, -12], 0xfff2dc, 22, 22], ['light', [13, 9, -12], 0xfff2dc, 22, 22], ['light', [-13, 9, -30], 0xfff2dc, 22, 22], ['light', [13, 9, -30], 0xfff2dc, 22, 22],
        ['light', [-28.5, 4.5, -20], 0xffe0a8, 14, 14], ['light', [-20, 4, 7.5], 0xffd0a0, 10, 14], ['light', [-36, 4, -6], 0xffd0a0, 10, 14],
        ['lamp', -28.5, 5, -20, 2.4, 0.6], ['lamp', -10, 4.5, 7.5, 1.2, 0.4], ['lamp', -27, 4.5, 7.5, 1.2, 0.4], ['lamp', -36, 4.5, -2, 1.2, 0.4], ['lamp', -36, 4.5, -13, 1.2, 0.4],
        ['lamp', -8, 14, -12, 2.4, 0.6], ['lamp', 8, 14, -12, 2.4, 0.6], ['lamp', -8, 14, -28, 2.4, 0.6], ['lamp', 8, 14, -28, 2.4, 0.6],
        ['decor', 'cableRun', [-6, 13.5, -20], PI / 2, { args: [20, 1.5] }],
        ['decor', 'cableRun', [6, 13.5, -20], PI / 2, { args: [20, 1.5] }],
        ['decor', 'securityCamera', [16, 9, -3], -PI * 0.75],
        ['decor', 'securityCamera', [-16, 9, -37], PI * 0.25],
        ['sign', [-2.1, 1.7, 3.79], 0],
      ],
    },
  ],
};
