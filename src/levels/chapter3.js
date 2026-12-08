// Chapter 3 - Light. The clean Test Track and its observation rooms: thermal lasers and hard light.
const PI = Math.PI;

// An observation booth set into a wall above a chamber: window frame, desks and monitors behind glass.
// x, y, z: centre of the window; yaw faces into the chamber.
const booth = (x, y, z, yaw) => [
  ['decor', 'windowFrame', [x, y, z], yaw, { args: [4, 1.6] }],
  ['decor', 'desk', [x - 0.9 * Math.cos(yaw), y - 0.8 - 0.75, z + 0.9 * Math.sin(yaw)], yaw + PI],
  ['decor', 'monitor', [x - 0.9 * Math.cos(yaw), y - 0.8, z + 0.9 * Math.sin(yaw)], yaw + PI],
];

export default {
  id: 3, title: 'Light', theme: 'clean', intro: 'ch3_intro',
  chambers: [
    // 3-1 Redirection: fetch the redirection cube from the shelf, bend the laser into the receiver.
    {
      id: '3-1', name: 'Redirection',
      ops: [
        ['arrival', 0, 0, 4, 7],
        ['hall', { x: [-9, 9], y: [0, 9], z: [-16, 4], w: [{ from: 0, to: 4.5, t: 'metal' }, { from: 4.5, to: 9, t: 'white' }], e: 'white',
          gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }], n: [{ c: 5, w: 2.4 }], w: [{ c: -13.5, w: 2, y0: 4.5, y1: 7 }] } }],
        ['box', [-9, 0, -12], [-5, 4.5, -6], 'metal'],
        // secret: a records alcove in the west wall, just past the end of the shelf
        ['box', [-9, 4, -14.5], [-8, 4.5, -12], 'metal'],
        ['hall', { x: [-11.5, -9], y: [4.5, 7], z: [-14.5, -12.5], e: null }],
        ['decor', 'cabinet', [-11.1, 4.5, -14.0], PI / 2],
        ['log', 'log_ch3', [-10.4, 4.5, -13.5]],
        ['secret', 'sec_3_1', [-11.5, 4.5, -14.5], [-9, 7, -12.5]],
        ['cube', [-7, 4.85, -9], { type: 'redirect' }],
        ['laser', [8.65, 0.36, -2], [-1, 0, 0]],
        ['receiver', [-3, 0.5, -15.8], [0, 0, 1], 'rcv'],
        ['door', [5, 0, -16.25], { axis: 'x', requires: ['rcv'] }],
        ['departure', 5, 0, -16, 8, { field: true }],
        ['lamp', -4, 9, -10, 2.2, 0.5], ['lamp', 4, 9, -10, 2.2, 0.5], ['lamp', -4, 9, -2, 2.2, 0.5], ['lamp', 4, 9, -2, 2.2, 0.5],
        ['light', [0, 7.5, -2], 0xdfe8ff, 30, 20],
        ['light', [0, 7.5, -11], 0xffd6c2, 22, 16],
        ['sign', [-1.9, 1.7, 3.99], 0],
        ['decor', 'shelf', [-8.6, 4.5, -11.2], PI / 2],
        ['decor', 'securityCamera', [8.6, 8.2, 3.6], -PI * 0.8],
        ['decor', 'pipe', [0, 8.5, -15.6], 0, { args: [17, 0.12] }],
        ['say', [-9, 0, -8], [9, 9, 4], 'c4_start'],
        ['say', [3.4, 0, -20], [6.6, 3, -16.5], 'c4_field'],
      ],
    },
    // 3-2 Hard Light: re-aim the bridge through portals, carry the cube across the coolant.
    {
      id: '3-2', name: 'Hard Light',
      ops: [
        ['arrival', 0, 0, 4, 7],
        ['hall', { x: [-8, 8], y: [-8, 8], z: [-26, 4], floor: null, s: [{ from: -8, to: 0, t: 'metal' }, { from: 0, to: 8, t: 'white' }],
          gaps: { s: [{ c: 0, w: 3.2, y0: 0, y1: 3.4 }], n: [{ c: 0, w: 2.4, y0: 0.3, y1: 3.3 }] } }],
        ['box', [-8.5, -8, -4], [8.5, 0, 4.5], 'floor'],
        ['box', [7.6, 0, -4], [8, 8, 4], 'white'],
        ['box', [-8.5, -8, -26.5], [8.5, 0.3, -18], 'floor'],
        ['box', [-8.5, -8.5, -18], [8.5, -8, -4], 'floor'],
        ['box', [-8, -8, -18], [8, -7.6, -4], 'dark', { noCollide: true }],
        ['hazard', [-8, -9, -18], [8, -4, -4]],
        ['bridge', [-7.7, 0.3, 0], [1, 0, 0], [0, 1, 0]],
        ['cube', [4, 0.4, 2.5]],
        ['button', [0, 0.3, -21.5], 'b5'],
        ['door', [0, 0.3, -26.25], { axis: 'x', requires: ['b5'] }],
        ['departure', 0, 0.3, -26, 7],
        ['lamp', 0, 8, -21, 3, 0.6], ['lamp', 0, 8, -11, 3, 0.6], ['lamp', 0, 8, -1, 3, 0.6],
        ['light', [0, 6.5, 0], 0xdfe8ff, 28, 18],
        ['light', [0, 6.5, -21], 0xdfe8ff, 26, 18],
        ['light', [0, 2, -11], 0x6fe0ff, 18, 16],
        ['sign', [-1.9, 1.7, 3.99], 0],
        ...booth(-7.7, 5.5, -11, PI / 2),
        ['decor', 'catwalk', [-6.6, 4.6, -11], PI / 2, { args: [4] }],
        ['say', [-8, 0, -4], [8, 6, 4], 'c5_start'],
        ['say', [-8, -2, -14], [8, 6, -8], 'c5_mid'],
        ['checkpoint', [-8, 0, -26], [8, 5, -18], { pos: [0, 0.3, -19], yaw: 0 }],
      ],
    },
    // 3-3 Prism Lab: bridge out to the island to fetch the redirection cube, carry it back over
    // the bridge, turn it to feed the receiver, then cross again to the exit on the island.
    {
      id: '3-3', name: 'Prism Lab',
      ops: [
        ['arrival', 0, 0, 4, 7],
        ['hall', { x: [-9, 9], y: [-8, 9], z: [-24, 4], floor: null, w: 'metal', e: 'metal', n: 'metal',
          s: [{ from: -8, to: 0, t: 'metal' }, { from: 0, to: 9, t: 'white' }],
          gaps: { s: [{ c: 0, w: 3.2, y0: 0, y1: 3.4 }], n: [{ c: -6, w: 2.4, y0: 0, y1: 3 }] } }],
        ['box', [-9.5, -8, -6], [9.5, 0, 4.5], 'floor'],                    // start floor
        ['box', [8.9, 0, -5.5], [9, 6, 3.6], 'white'],                       // east panel
        ['box', [-9.5, -8, -24.5], [-3, 0, -10], 'floor'],                   // the island
        ['box', [-3.1, -0.4, -24], [-3, 0.05, -10], 'hazard', { noCollide: true }],
        ['pit', [-3, 9], [-24, -6], -5],
        ['pit', [-9, -3], [-10, -6], -5],
        ['bridge', [-8.7, 0.3, 2], [1, 0, 0], [0, 1, 0]],
        ['cube', [-6, 0.4, -14], { type: 'redirect' }],
        ['dropper', [-6, 8.3, -14]],
        ['laser', [6, 0.4, 3.65], [0, 0, -1]],
        ['receiver', [8.8, 0.5, -1.5], [-1, 0, 0], 'prism'],
        ['door', [-6, 0, -24.25], { axis: 'x', requires: ['prism'] }],
        ['departure', -6, 0, -24, 7],
        ...booth(8.7, 5.5, -15, -PI / 2),
        ['decor', 'labBench', [-8.4, 0, -19], PI / 2, { collide: [0.4, 0.46, 1.2] }],
        ['decor', 'whiteboard', [-8.95, 0, -12], PI / 2],
        ['decor', 'pipe', [0, 8.4, -23.6], 0, { args: [17, 0.12] }],
        ['decor', 'securityCamera', [-8.6, 8, 3.6], PI * 0.8],
        ['lamp', -5, 9, -1, 2.2, 0.5], ['lamp', 5, 9, -1, 2.2, 0.5], ['lamp', -6, 9, -17, 2.2, 0.5], ['lamp', 3, 9, -15, 2.4, 0.6],
        ['light', [0, 7, 0], 0xdfe8ff, 28, 20],
        ['light', [-6, 7, -17], 0xdfe8ff, 24, 18],
        ['light', [4, 1, -15], 0x6fe0ff, 16, 16],
        ['sign', [-1.9, 1.7, 3.99], 0],
        ['say', [-9, 0, -6], [9, 6, 4], 'c33_start'],
        ['on', [-9, 0, -24], [-3, 4, -10], { say: 'c33_island', checkpoint: { pos: [-6, 0, -11], yaw: PI } }],
      ],
    },
  ],
};
