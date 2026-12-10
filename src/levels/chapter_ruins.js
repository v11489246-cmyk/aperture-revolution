// The founders' wing: four chapters (4-7) deep under the Annex, after KESTREL drops you down the
// lift shaft in 3-6. Old, crumbling labs (theme 'ruins': shudders, falling ceiling, collapsing
// floors) and the three gels (gels.js): jump gel (blue), run gel (orange-red) and portal gel (pale
// silver). WREN travels with you; THE DIRECTORATE rides on your rig. Every level has a scripted
// solve in tests/solve_ruins.cjs. Same data vocabulary as the other chapter files (builder.js).
const PI = Math.PI;
const RUINS = { theme: 'ruins', companion: false, wren: true };

// The usual room: arrival from the south (spawn at z 10.1 facing -Z), hall x -w..w, z -d..4, floor at
// y 0 (fy < 0 extends the walls down for pits; floor: null for custom floors), exit corridor north at
// x = ex, y = ey. req: signals the exit door waits for.
function room({ w = 9, d = 26, h = 10, ex = 0, ey = 0, req = [], fy = 0, floor, walls = {}, light = 0xffc982 }) {
  const ops = [
    ['arrival', 0, 0, 4, 7],
    ['hall', { x: [-w, w], y: [fy, h], z: [-d, 4], ...(floor !== undefined ? { floor } : {}), ...walls,
      gaps: { s: [{ c: 0, w: 3.2, y0: 0, y1: 3.4 }], n: [{ c: ex, w: 2.4, y0: ey, y1: ey + 3 }] } }],
    ['departure', ex, ey, -d, 7],
    ['sign', [-1.9, 1.7, 3.99], 0],
    ['light', [0, h - 1, -d * 0.25], light, 26, 22], ['light', [0, h - 1, -d * 0.75], light, 26, 22],
    ['lamp', -3, h, -d * 0.25, 2.4, 0.5], ['lamp', 3, h, -d * 0.75, 2.4, 0.5],
    ['decor', 'hangingWires', [w - 2, h, -d / 2], 0],
    ['decor', 'debris', [-w + 1.5, fy < 0 ? 0 : fy, -2], 0, { args: [6] }],
  ];
  if (req.length) ops.push(['door', [ex, ey, -d - 0.25], { axis: 'x', requires: req }]);
  return ops;
}

// ================================================================ CHAPTER 4 · FOUNDERS' WING (jump gel)

// 4-1 Wreckage: carry the cube up onto the ledge by bouncing off the jump gel, set it on the plate.
const wreckage = {
  name: 'Wreckage', ...RUINS,
  ops: [
    ...room({ w: 8, d: 24, h: 9, ey: 2.4, req: ['p41'] }),
    ['box', [-8, 0, -24], [8, 2.4, -18], 'floor'],
    ['gel', 'jump', [-2.5, 0, -17.6], [2.5, 0, -13.5]],
    ['button', [3, 2.4, -21], 'p41'],
    ['cube', [-4, 0.4, -4]], ['dropper', [-4, 8.3, -4]],
    ['decor', 'brokenPanel', [7.9, 3, -8], -PI / 2],
    ['say', [-8, 0, -6], [8, 5, 4], 'r41_start'],
    ['when', 'p41', { say: 'r41_done' }],
  ],
};

// 4-2 Pipeworks: a jump-gel pipe pours onto the floor. Bounce up to the middle ledge, then put one
// aperture under the pipe and one on the white face of the top ledge: the gel shoots out over the
// middle ledge and paints it, so you can bounce up again.
const pipeworks = {
  name: 'Pipeworks', ...RUINS,
  ops: [
    ...room({ w: 10, d: 28, h: 12, ey: 5 }),
    ['box', [-10, 0, -28], [10, 2.4, -16], 'floor'],
    ['box', [-10, 2.4, -28], [10, 5, -23], 'floor'],
    ['box', [-3, 2.4, -23], [3, 5, -22.95], 'white'],
    ['box', [3.6, 0, -15], [6.8, 0.02, -10.6], 'wfloor'],
    ['gelPipe', 'jump', [5.2, 2.8, -12.8], [0, -1, 0], { rate: 10 }],
    ['decor', 'pipeBundle', [5.2, 11, -12.8], 0, { args: [8] }],
    ['say', [-10, 0, -6], [10, 5, 4], 'r42_start'],
    ['on', [-10, 2.4, -23], [10, 4.4, -16], { say: 'r42_mid' }],
  ],
};

// 4-3 Stepping Stones: bounce from stone to stone across the acid with the cube in your hands.
const stepping = {
  name: 'Stepping Stones', ...RUINS,
  ops: [
    ...room({ w: 8, d: 30, h: 12, fy: -4.5, floor: null, req: ['p43'] }),
    ['box', [-8.5, -4.5, -6], [8.5, 0, 4.5], 'floor'],
    ['box', [-8.5, -4.5, -30.5], [8.5, 0, -24], 'floor'],
    ['pit', [-8, 8], [-24, -6], -4],
    ['box', [-1.6, -4.5, -12.5], [1.6, 0, -9.5], 'floor'],
    ['box', [-1.6, -4.5, -19.5], [1.6, 0, -16.5], 'floor'],
    ['gel', 'jump', [-1.6, 0, -6], [1.6, 0, -4]],
    ['gel', 'jump', [-1.6, 0, -12.5], [1.6, 0, -9.5]],
    ['gel', 'jump', [-1.6, 0, -19.5], [1.6, 0, -16.5]],
    ['cube', [3, 0.4, -2]], ['dropper', [3, 11.3, -2]],
    ['button', [3, 0, -27], 'p43'],
    ['say', [-8, 0, -6], [8, 5, 4], 'r43_start'],
  ],
};

// 4-4 Assembly Hall: two cubes for two plates. One waits on the west balcony (bounce onto the step,
// and from the step's gel onto the balcony); the other sits on a tall pillar by the east wall
// (walk-in aperture: low panel on the south wall, high panel above the pillar).
const assembly = {
  name: 'Assembly Hall', ...RUINS,
  ops: [
    ...room({ w: 12, d: 34, h: 12, req: ['p44a', 'p44b'] }),
    ['box', [-12, 0, -22], [-8, 4.6, -12], 'floor'],
    ['box', [-8, 0, -22], [-5, 2.3, -12], 'floor'],
    ['gel', 'jump', [-5, 0, -18], [-2.4, 0, -16]],
    ['gel', 'jump', [-8, 2.3, -18], [-5, 2.3, -16]],
    ['cube', [-10.5, 5, -17]], ['dropper', [-10.5, 11.3, -17]],
    ['box', [8, 0, -10], [12, 5, -6], 'floor'],
    ['box', [11.9, 5, -9.2], [12, 8.4, -6.8], 'white'],
    ['box', [5, 0, 3.9], [9, 3.6, 4], 'white'],
    ['cube', [10, 5.4, -8]], ['dropper', [10, 11.3, -8]],
    ['button', [-3, 0, -31], 'p44a'], ['button', [3, 0, -31], 'p44b'],
    ['decor', 'railing', [-7.95, 4.6, -17], PI / 2, { args: [10] }],
    ['say', [-12, 0, -6], [12, 5, 4], 'r44_start'],
  ],
};

// 4-5 Crumbling Bridge: the bridge slabs give way a moment after you step on them. Run, then bounce
// up to the exit ledge.
const bridgeSlabs = [];
for (let i = 0; i < 8; i++) bridgeSlabs.push(['fallingFloor', [-1.5, -0.4, -6 - (i + 1) * 2 + 0.04], [1.5, 0, -6 - i * 2 - 0.04], { delay: 0.7 }]);
const crumbling = {
  name: 'Crumbling Bridge', ...RUINS,
  ops: [
    ...room({ w: 8, d: 32, h: 12, ey: 2.4, fy: -4.5, floor: null }),
    ['box', [-8.5, -4.5, -6], [8.5, 0, 4.5], 'floor'],
    ['box', [-8.5, -4.5, -32.5], [8.5, 0, -22], 'floor'],
    ['box', [-8.5, 0, -32.5], [8.5, 2.4, -26], 'floor'],
    ['pit', [-8, 8], [-22, -6], -4],
    ...bridgeSlabs,
    ['gel', 'jump', [-1.5, 0, -25.6], [1.5, 0, -23.4]],
    ['say', [-8, 0, -6], [8, 5, 4], 'r45_start'],
    ['checkpoint', [-8, 0, -26], [8, 4, -22], { pos: [0, 0, -23.5], yaw: 0 }],
  ],
};

// 4-6 Signal Tower: the door wants the laser in the north receiver AND a cube on the plate. Carry the
// redirection cube up the jump gel onto the ledge and turn it into the beam.
const signal = {
  name: 'Signal Tower', ...RUINS,
  ops: [
    ...room({ w: 11, d: 30, h: 12, req: ['r46L', 'p46'] }),
    ['box', [3, 0, -30], [11, 2.4, -20], 'floor'],
    ['gel', 'jump', [4, 0, -19.8], [8, 0, -16.6]],
    ['laser', [-10.65, 2.75, -25], [1, 0, 0]],
    ['receiver', [7, 2.75, -29.6], [0, 0, 1], 'r46'],
    ['cube', [-4, 0.4, -6], { type: 'redirect' }], ['dropper', [-4, 11.3, -6]],
    ['cube', [-6, 0.4, -2]], ['dropper', [-6, 11.3, -2]],
    ['button', [-4, 0, -24], 'p46'],
    ['logic', { op: 'latch', inputs: ['r46'], output: 'r46L' }],
    ['say', [-11, 0, -6], [11, 5, 4], 'r46_start'],
  ],
};

// 4-7 Sentry Bounce: two sentries cover the exit. Bounce onto the west walkway (its parapet hides you),
// drop down behind them at the far end and tip them over.
const sentryBounce = {
  name: 'Sentry Bounce', ...RUINS,
  ops: [
    ...room({ w: 10, d: 30, h: 11, req: ['k47a', 'k47b'] }),
    ['box', [-10, 0, -28], [-7, 2.6, -6], 'floor'],
    ['box', [-7.2, 2.6, -26], [-7, 4.4, -6], 'metal'],
    ['gel', 'jump', [-10, 0, -4.6], [-7.2, 0, -1.4]],
    ['sentry', [-3, 0.5, -22], { yaw: 0, signal: 'k47a' }],
    ['sentry', [3, 0.5, -22], { yaw: 0, signal: 'k47b' }],
    ['say', [-10, 0, -2], [10, 5, 4], 'r47_start'],
  ],
};

// 4-8 Founders' Atrium: three tiers to the exit and a cube for the plate at the top. Start the
// jump-gel pump, and keep re-aiming the stream with apertures to paint each tier in turn.
const atrium = {
  name: "Founders' Atrium", ...RUINS,
  ops: [
    ...room({ w: 12, d: 40, h: 16, ey: 7.8, req: ['p48'] }),
    ['box', [-12, 0, -40], [12, 2.6, -24], 'floor'],
    ['box', [-12, 2.6, -40], [12, 5.2, -30], 'floor'],
    ['box', [-12, 5.2, -40], [12, 7.8, -37], 'floor'],
    ['box', [-3, 2.6, -30], [3, 5.2, -29.95], 'white'],
    ['box', [-3, 5.2, -37], [3, 7.8, -36.95], 'white'],
    ['box', [4.4, 0, -23.4], [7.6, 0.02, -18.6], 'wfloor'],
    ['switch', [9, 0, -14], 'pump', { toggle: true, yaw: -PI / 2 }],
    ['gelPipe', 'jump', [6, 3.0, -21], [0, -1, 0], { rate: 10, requires: 'pump' }],
    ['decor', 'pipeBundle', [6, 15, -21], 0, { args: [12] }],
    ['cube', [-6, 0.4, -6]], ['dropper', [-6, 15.3, -6]],
    ['button', [-6, 7.8, -38.5], 'p48'],
    ['say', [-12, 0, -6], [12, 5, 4], 'r48_start'],
    ['when', 'pump', { say: 'r48_pump' }],
    ['when', 'p48', { say: 'r48_done' }],
  ],
};

export const CH4 = [wreckage, pipeworks, stepping, assembly, crumbling, signal, sentryBounce, atrium];
// ================================================================ CHAPTER 5 · THE SPEEDWORKS (run gel)
// Run gel: almost no friction and a top speed of about 17 m/s. Speed survives a jump, a bounce and
// an aperture, but bleeds away within a few metres of plain floor.

// pit helper: acid trench across the room between z0 (south edge) and z1 (north edge), floor at y 0
const trench = (w, z0, z1, d) => [
  ['box', [-w - 0.5, -4.5, z0], [w + 0.5, 0, 4.5], 'floor'],
  ['box', [-w - 0.5, -4.5, -d - 0.5], [w + 0.5, 0, z1], 'floor'],
  ['pit', [-w, w], [z1, z0], -4],
];

// 5-1 Long Jump: ten metres of acid. Walking jumps reach four. Run gel to the edge, jump.
const longJump = {
  name: 'Long Jump', ...RUINS,
  ops: [
    ...room({ w: 8, d: 34, h: 10, fy: -4.5, floor: null }),
    ...trench(8, -12, -22, 34),
    ['gel', 'speed', [-1.5, 0, -12], [1.5, 0, -3]],
    ['say', [-8, 0, -4], [8, 5, 4], 'r51_start'],
    ['on', [-8, 0, -34], [8, 5, -22], { say: 'r51_done' }],
  ],
};

// 5-2 Outrun: the switch holds the far door open for three seconds. It is forty metres away.
const outrun = {
  name: 'Outrun', ...RUINS,
  ops: [
    ...room({ w: 8, d: 48, h: 9, req: ['gate52'] }),
    ['switch', [2.4, 0, -4], 'gate52', { duration: 3, yaw: -PI / 2 }],
    ['gel', 'speed', [-1.5, 0, -46], [1.5, 0, -6]],
    ['decorRow', 'pillar', [-5, 0, -10], [-5, 0, -42], 5, 0, { args: [9] }],
    ['decorRow', 'pillar', [5, 0, -10], [5, 0, -42], 5, 0, { args: [9] }],
    ['say', [-8, 0, -4], [8, 5, 4], 'r52_start'],
  ],
};

// 5-3 High Arc: run gel straight into a strip of jump gel throws you clear across the trench and
// up onto the far ledge. Either gel alone drops you in the acid.
const highArc = {
  name: 'High Arc', ...RUINS,
  ops: [
    ...room({ w: 8, d: 40, h: 14, ey: 2.4, fy: -4.5, floor: null }),
    ...trench(8, -10, -24, 40),
    ['box', [-8.5, 0, -40.5], [8.5, 2.4, -24], 'floor'],
    ['gel', 'speed', [-1.5, 0, -8.6], [1.5, 0, -2]],
    ['gel', 'jump', [-1.5, 0, -10], [1.5, 0, -8.6]],
    ['say', [-8, 0, -2], [8, 5, 4], 'r53_start'],
  ],
};

// 5-4 Paint the Runway: the orange pipe pours onto a pale floor patch. Put one aperture under it and
// the other on the panel facing the trench, and the gel sprays down the runway to the edge.
const paintRunway = {
  name: 'Paint the Runway', ...RUINS,
  ops: [
    ...room({ w: 10, d: 36, h: 12, fy: -4.5, floor: null }),
    ...trench(10, -14, -21, 36),
    ['box', [4.4, 0, -2.6], [7.6, 0.02, 0.6], 'wfloor'],
    ['gelPipe', 'speed', [6, 4.5, -1], [0, -1, 0], { rate: 12 }],
    ['decor', 'pipeBundle', [6, 12, -1], 0, { args: [7] }],
    ['box', [-3, 0, -8.8], [3, 3, -8.6], 'white'],
    ['say', [-10, 0, -4], [10, 5, 4], 'r54_start'],
  ],
};

// 5-5 Dash and Carry: the cube is across the trench and the plate is on this side.
const dashCarry = {
  name: 'Dash and Carry', ...RUINS,
  ops: [
    ...room({ w: 8, d: 40, h: 10, fy: -4.5, floor: null, req: ['p55'] }),
    ...trench(8, -12, -22, 40),
    ['gel', 'speed', [-1.5, 0, -12], [1.5, 0, -4]],
    ['gel', 'speed', [-1.5, 0, -32], [1.5, 0, -22]],
    ['button', [4, 0, -3], 'p55'],
    ['cube', [3, 0.4, -27]], ['dropper', [3, 9.3, -27]],
    ['say', [-8, 0, -4], [8, 5, 4], 'r55_start'],
    ['checkpoint', [-8, 0, -40], [8, 4, -22], { pos: [-4, 0, -26], yaw: PI }],
  ],
};

// 5-6 Express Lane: run west along the lane into an aperture low on the west wall; come out of one
// high on the same wall, over the acid, and fly east onto the far ledge. Without the gel you fall short.
const expressLane = {
  name: 'Express Lane', ...RUINS,
  ops: [
    ...room({ w: 12, d: 32, h: 14, ex: 7, fy: -4.5, floor: null }),
    ['box', [-12.5, -4.5, -8], [12.5, 0, 4.5], 'floor'],
    ['box', [0, -4.5, -32.5], [12.5, 0, -16], 'floor'],
    ['pit', [-12, 0], [-32, -8], -4], ['pit', [0, 12], [-16, -8], -4],
    ['gel', 'speed', [-11.6, 0, -4], [10, 0, -2]],
    ['box', [-12, 0, -5], [-11.95, 3, -1], 'white'],
    ['box', [-12, 7.2, -27], [-11.95, 11, -21], 'white'],
    ['say', [-12, 0, -6], [12, 5, 4], 'r56_start'],
  ],
};

// 5-7 Breakneck: run, jump the trench onto the jump-gel pad, and let the speed carry you up onto
// the ledge. Carry the cube; the plate is up there.
const breakneck = {
  name: 'Breakneck', ...RUINS,
  ops: [
    ...room({ w: 8, d: 42, h: 14, ey: 2.6, fy: -4.5, floor: null, req: ['p57'] }),
    ...trench(8, -12, -20, 42),
    ['box', [-8.5, 0, -42.5], [8.5, 2.6, -31], 'floor'],
    ['gel', 'speed', [-1.5, 0, -12], [1.5, 0, -4]],
    ['gel', 'jump', [-2, 0, -29.6], [2, 0, -20]],
    ['cube', [-4, 0.4, -2]], ['dropper', [-4, 13.3, -2]],
    ['button', [3, 2.6, -36], 'p57'],
    ['say', [-8, 0, -4], [8, 5, 4], 'r57_start'],
    ['checkpoint', [-8, 0, -31], [8, 4, -20], { pos: [-5, 0, -24], yaw: 0 }],
  ],
};

// 5-8 The Speedworks: everything at once. Jump the trench, paint your way up the ledge with the blue
// pipe, then hit the timed switch and outrun the door.
const speedworks = {
  name: 'The Speedworks', ...RUINS,
  ops: [
    ...room({ w: 10, d: 58, h: 14, ey: 2.6, fy: -4.5, floor: null, req: ['gate58'] }),
    ...trench(10, -10, -20, 58),
    ['box', [-10.5, 0, -58.5], [10.5, 2.6, -30], 'floor'],
    ['gel', 'speed', [-1.5, 0, -10], [1.5, 0, -3]],
    ['box', [4.4, 0, -25.6], [7.6, 0.02, -22.4], 'wfloor'],
    ['box', [-10, 0, -28.6], [-9.95, 3.4, -25.4], 'white'],      // west-wall panel near the ledge
    ['gelPipe', 'jump', [6, 3.4, -24], [0, -1, 0], { rate: 10 }],
    ['decor', 'pipeBundle', [6, 13, -24], 0, { args: [9] }],
    ['switch', [3, 2.6, -33], 'gate58', { duration: 3, yaw: -PI / 2 }],
    ['gel', 'speed', [-1.5, 2.6, -56], [1.5, 2.6, -34]],
    ['say', [-10, 0, -3], [10, 5, 4], 'r58_start'],
    ['checkpoint', [-10, 0, -30], [10, 4, -20], { pos: [0, 0, -22], yaw: 0 }],
    ['on', [-10, 2.6, -40], [10, 6, -30], { say: 'r58_top', checkpoint: { pos: [0, 2.6, -31.5], yaw: 0 } }],
  ],
};

export const CH5 = [longJump, outrun, highArc, paintRunway, dashCarry, expressLane, breakneck, speedworks];
export default { CH4, CH5 };
