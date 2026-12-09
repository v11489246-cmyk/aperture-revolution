// The Archive Vault (3-8: free WREN) and Chapter 4 · Lockdown (4-1 .. 4-7). After the betrayal
// KESTREL has locked the Annex down and rides its ceiling rails after you; WREN, the archive core
// you free in the vault, comes along. These levels chain two or three mechanics each and get
// harder towards the core chamber (4-8, boss.js). Every one has a scripted solve in
// tests/solve_levels.cjs. Same data vocabulary as the other chapter files (builder.js).
const PI = Math.PI;
// chapter 4: KESTREL is hostile, keeps its distance on the rails and hangs higher
const HUNT = { companionMood: 'hostile', companionOpts: { dist: 4.5, lift: 2.4 }, wren: true };

// ---------------------------------------------------------------- 3-8 Archive Vault
// WREN is shut in a shuttered vault. The shutter blows when the laser lands in the north receiver
// (turn it with the redirection cube) AND the plate holds the cube from the high east shelf
// (aperture up to it from the south wall).
const vault = {
  name: 'Archive Vault',
  theme: 'finale',
  companion: false,
  ops: [
    ['arrival', 0, 0, 4, 7],
    ['hall', { x: [-10, 10], y: [0, 10], z: [-30, 4], gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }], n: [{ c: 0, w: 2.4, y0: 0, y1: 3 }] } }],
    // the high shelf with the plate cube
    ['box', [6, 0, -22], [10, 5, -16], 'floor'],
    ['box', [9.9, 5, -21], [10, 9, -17], 'white'],
    ['box', [-9, 0, 3.9], [-5, 4, 4], 'white'],
    ['cube', [8, 5.4, -19]],
    ['dropper', [8, 9.3, -19]],
    ['button', [-3, 0, -13], 'vB'],
    // laser + redirection cube -> north receiver
    ['laser', [-9.65, 0.4, -6], [1, 0, 0]],
    ['receiver', [3, 0.5, -29.6], [0, 0, 1], 'vA'],
    ['cube', [4, 0.4, 0], { type: 'redirect' }],
    ['dropper', [4, 9.3, 0]],
    ['logic', { op: 'latch', inputs: ['vA'], output: 'vAL' }],
    ['logic', { op: 'and', inputs: ['vAL', 'vB'], output: 'vaultOpen' }],
    // WREN's vault: glass sides and roof, a shutter facing the room
    ['box', [-10, 0, -26.2], [-6, 4.2, -26], 'glass'],
    ['box', [-10, 0, -22], [-6, 4.2, -21.8], 'glass'],
    ['box', [-10, 4, -26.2], [-6, 4.2, -21.8], 'glass'],
    ['breachWall', [-6.2, 0, -26], [-6, 4, -22], 'vaultOpen'],
    ['wren', [-8, 1.6, -24], { follow: false, mood: 'sad' }],
    ['light', [-8, 3.6, -24], 0x6ab8ff, 6, 6],
    ['door', [0, 0, -30.25], { axis: 'x', requires: ['vaultOpen'] }],
    ['departure', 0, 0, -30, 7],
    // light and dressing
    ['light', [0, 8.5, -4], 0xffb49a, 30, 22], ['light', [0, 8.5, -22], 0xffa48a, 28, 22],
    ['lamp', -5, 10, -6, 2.4, 0.5], ['lamp', 5, 10, -6, 2.4, 0.5], ['lamp', 0, 10, -22, 2.4, 0.5],
    ['decor', 'serverRack', [-9.4, 0, -10], PI / 2, { collide: [0.35, 1.0, 0.5] }],
    ['decor', 'serverRack', [-9.4, 0, -12], PI / 2, { collide: [0.35, 1.0, 0.5] }],
    ['decor', 'serverRack', [-9.4, 0, -14], PI / 2, { collide: [0.35, 1.0, 0.5] }],
    ['decor', 'controlPanel', [-5.2, 0, -27.5], -PI / 2],
    ['decor', 'cableRun', [0, 9.5, -14], 0, { args: [28, 1.2] }],
    ['decor', 'hangingWires', [5, 10, -8], 0],
    ['sign', [-1.9, 1.7, 3.99], 0],
    ['say', [-10, 0, -6], [10, 6, 4], 'c38_start'],
    ['when', 'vAL', { toast: 'VAULT LOCK 1 OF 2 RELEASED' }],
    ['when', 'vaultOpen', { event: 'freeWren', say: 'c38_free' }],
    ['say', [-1.6, 0, -37.5], [1.6, 3.4, -30.5], 'c38_done'],
  ],
};

// ---------------------------------------------------------------- 4-1 Lockdown
// The exit wants a cube on its plate AND a three-and-a-half-second switch on the high west ledge,
// a long sprint from the door. Two sentries guard the door; PELL hides from KESTREL.
const lockdown = {
  name: 'Lockdown',
  ...HUNT,
  ops: [
    ['arrival', 0, 0, 4, 7],
    ['hall', { x: [-10, 10], y: [0, 12], z: [-36, 4], gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }], n: [{ c: 0, w: 2.4, y0: 0, y1: 3 }] } }],
    ['box', [-10, 0, -34], [-5, 5, -22], 'floor'],                       // west ledge (top y = 5)
    ['box', [-10, 5, -30], [-9.9, 9, -26], 'white'],                     // panel above it
    ['box', [-9, 0, 3.9], [-5, 4, 4], 'white'],                          // walk-in panel on the south wall
    ['decor', 'railing', [-4.95, 5, -30.5], PI / 2, { args: [7] }],
    ['switch', [-7, 5, -24], 's1', { duration: 3.5, yaw: PI / 2 }],
    ['cube', [6, 0.4, 0]],
    ['dropper', [6, 11.3, 0]],
    ['button', [6, 0, -30], 'p1'],
    ['sentry', [-3.5, 0.5, -32.5], { yaw: 0, signal: 'k1' }],
    ['sentry', [3.5, 0.5, -32.5], { yaw: 0, signal: 'k2' }],
    ['door', [0, 0, -36.25], { axis: 'x', requires: ['p1', 's1'] }],
    ['departure', 0, 0, -36, 7],
    ['pell', [8, 0, -14], { hide: [8.6, 0, -2.5], yaw: -PI / 2 }],
    ['light', [0, 10, -4], 0xff9a8a, 30, 24], ['light', [0, 10, -26], 0xff8a7a, 30, 24],
    ['lamp', 0, 12, -4, 2.4, 0.6], ['lamp', 0, 12, -18, 2.4, 0.6], ['lamp', 0, 12, -30, 2.4, 0.6],
    ['decor', 'securityCamera', [9.6, 8, -34], -PI * 0.75],
    ['decor', 'debris', [3, 0, -12], 0.6],
    ['decor', 'hangingWires', [-2, 12, -14], 0],
    ['sign', [-1.9, 1.7, 3.99], 0],
    ['say', [-10, 0, -6], [10, 6, 4], 'c41l_start'],
    ['on', [-10, 5, -34], [-5, 9, -22], { checkpoint: { pos: [-7, 5, -27], yaw: 0 } }],
    ['when', 'p1', { say: 'c41l_plate' }],
    ['say', [-1.6, 0, -43.5], [1.6, 3.4, -36.5], 'c41l_done'],
  ],
};

// ---------------------------------------------------------------- 4-2 Coolant
// The plate cube is on a high shelf (climb to it by aperture), then the same two apertures have to
// be moved to send the laser across the pit into the receiver that powers the bridge. Carry the
// cube over the bridge to the far plate.
const coolant = {
  name: 'Coolant',
  ...HUNT,
  ops: [
    ['arrival', 0, 0, 4, 7],
    ['hall', { x: [-10, 10], y: [0, 12], z: [-40, 4], floor: null, gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }], n: [{ c: 0, w: 2.4, y0: 0, y1: 3 }] } }],
    ['box', [-10.5, -0.5, -8], [10.5, 0, 4.5], 'floor'],
    ['box', [-10.5, -0.5, -40.5], [10.5, 0, -28], 'floor'],
    ['box', [-10, -5.5, -28], [10, -5, -8], 'floor'],
    ['box', [-10, -5, -28], [10, -4.6, -8], 'dark', { noCollide: true }],
    ['hazard', [-10, -6, -28], [10, -2.2, -8]],
    ['box', [-10, -5, -8.4], [10, 0, -8], 'metal'], ['box', [-10, -5, -28], [10, 0, -27.6], 'metal'],
    // shelf with the cube (south-east corner), climb panels
    ['box', [5, 0, -0.5], [10, 5, 4], 'floor'],
    ['box', [9.9, 5, 0], [10, 9, 3.5], 'white'],
    ['box', [-10, 0, -1], [-9.9, 4, 3], 'white'],
    ['cube', [8, 5.4, 2]],
    ['dropper', [8, 11.3, 2]],
    // laser: west wall -> east panel ... far west panel -> far east receiver -> bridge
    ['laser', [-9.65, 1.5, -6], [1, 0, 0]],
    ['box', [9.9, 0.3, -7], [10, 2.7, -5], 'white'],
    ['box', [-10, 0.3, -35], [-9.9, 2.7, -33], 'white'],
    ['receiver', [9.6, 1.5, -34], [-1, 0, 0], 'bpow'],
    // once the beam has landed the bridge stays (walking through the beam would otherwise drop it)
    ['logic', { op: 'latch', inputs: ['bpow'], output: 'bLatched' }],
    ['bridge', [0, -0.05, -8.5], [0, 0, -1], [0, 1, 0], { requires: 'bLatched' }],
    ['button', [-5, 0, -31], 'plate'],
    ['door', [0, 0, -40.25], { axis: 'x', requires: ['plate'] }],
    ['departure', 0, 0, -40, 7],
    ['light', [0, 10, -2], 0xffe2c8, 30, 22], ['light', [0, 10, -32], 0xffd6c0, 28, 20],
    ['lamp', -4, 12, -2, 2.4, 0.6], ['lamp', 0, 12, -18, 2.4, 0.6], ['lamp', 0, 12, -33, 2.4, 0.6],
    ['decor', 'steamVent', [5, -5, -14], 0], ['decor', 'steamVent', [-5, -5, -22], 0],
    ['decor', 'pipeBundle', [-9.6, 10, -18], PI / 2, { args: [18] }],
    ['decor', 'wallFan', [9.9, 8, -18], -PI / 2],
    ['sign', [-1.9, 1.7, 3.99], 0],
    ['say', [-10, 0, -8], [10, 6, 4], 'c42l_start'],
    ['when', 'bpow', { say: 'c42l_bridge' }],
    ['on', [-10, 0, -40], [10, 6, -28], { checkpoint: { pos: [0, 0, -30], yaw: 0 } }],
  ],
};

// ---------------------------------------------------------------- 4-3 Orbital
// One orb launcher, two catchers. Route the orb into the east catcher to power the lift conduit,
// then move an aperture and route it into the west catcher, which opens the exit. Ride the conduit
// up to the exit ledge, where two sentries wait.
const orbital = {
  name: 'Orbital',
  ...HUNT,
  ops: [
    ['arrival', 0, 0, 4, 7],
    ['hall', { x: [-10, 10], y: [0, 14], z: [-36, 4], gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }], n: [{ c: 0, w: 2.4, y0: 8, y1: 11 }] } }],
    ['box', [-10.5, 0, -36.5], [10.5, 8, -26], 'floor'],                  // exit ledge (top y = 8)
    ['orb', [9.6, 2, -12], [-1, 0, 0], { speed: 7, life: 16, repeat: true }],
    ['box', [-10, 0, -15], [-9.9, 4, -9], 'white'],
    ['box', [3, 0, 3.9], [9, 4, 4], 'white'],
    ['box', [-9, 0, 3.9], [-3, 4, 4], 'white'],
    ['catcher', [6, 2, -25.6], [0, 0, 1], 'cA'],
    ['catcher', [-6, 2, -25.6], [0, 0, 1], 'cB'],
    ['conduit', [0, 0.05, -24.4], [0, 1, 0], { requires: 'cA' }],
    ['sentry', [-4, 8.5, -32], { yaw: 0, signal: 'k1' }],
    ['sentry', [4, 8.5, -32], { yaw: 0, signal: 'k2' }],
    ['door', [0, 8, -36.25], { axis: 'x', requires: ['cB'] }],
    ['departure', 0, 8, -36, 7],
    ['pell', [-7, 0, -6], { hide: [-8.8, 0, 2.6], yaw: PI / 2 }],
    ['light', [0, 12, -6], 0xc8b0ff, 30, 24], ['light', [0, 12, -24], 0xb8a0ff, 30, 22], ['light', [0, 12, -32], 0xff8a7a, 22, 16],
    ['lamp', 0, 14, -6, 2.4, 0.6], ['lamp', 0, 14, -20, 2.4, 0.6], ['lamp', 0, 14, -32, 2.4, 0.6],
    ['decor', 'observationWindow', [0, 11, 3.95], PI, { args: [6, 2.4] }],
    ['decor', 'cableRun', [9.8, 10, -14], -PI / 2, { args: [24] }],
    ['decor', 'brokenPanel', [-9.9, 6, -20], PI / 2],
    ['sign', [-1.9, 1.7, 3.99], 0],
    ['say', [-10, 0, -6], [10, 6, 4], 'c43l_start'],
    ['when', 'cA', { say: 'c43l_lift' }],
    ['when', 'cB', { toast: 'EXIT RELEASED' }],
    ['on', [-10, 8, -36], [10, 12, -26], { checkpoint: { pos: [0, 8, -28], yaw: 0 } }],
  ],
};

// ---------------------------------------------------------------- 4-4 Twin Plates
// Carry a cube through the air on the first launch pad to the island plate; that plate powers the
// second pad, which throws you to the far gantry. The gantry plate's cube is on a high shelf.
const twinPlates = {
  name: 'Twin Plates',
  ...HUNT,
  ops: [
    ['arrival', 0, 0, 4, 7],
    ['hall', { x: [-12, 12], y: [0, 14], z: [-42, 4], floor: null, gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }], n: [{ c: 0, w: 2.4, y0: 0, y1: 3 }] } }],
    ['box', [-12.5, -0.5, -8], [12.5, 0, 4.5], 'floor'],                  // start platform
    ['box', [-4, -5, -26], [4, 0, -18], 'floor'],                         // island
    ['box', [-12.5, -0.5, -42.5], [12.5, 0, -32], 'floor'],               // far gantry
    ['box', [-12.5, -5.5, -42.5], [12.5, -5, -8], 'floor'],
    ['box', [-12, -5, -32], [12, -4.6, -8], 'dark', { noCollide: true }],
    ['hazard', [-12, -6, -32], [12, -2.2, -8]],
    ['box', [-12, -5, -8.4], [12, 0, -8], 'metal'], ['box', [-12, -5, -32], [12, 0, -31.6], 'metal'],
    ['cube', [-6, 0.4, -2]],
    ['dropper', [-6, 13.3, -2]],
    ['launchPad', [0, 0, -5.5], [0, 0, -21], { apex: 3 }],
    ['button', [2.2, 0, -20], 'p1'],
    ['launchPad', [0, 0, -24.4], [0, 0, -36], { apex: 3, requires: 'p1' }],
    // gantry: shelf with the second cube, climb panels
    ['box', [6, 0, -42], [12, 5, -35], 'floor'],
    ['box', [11.9, 5, -41], [12, 9, -36], 'white'],
    ['box', [-12, 0, -40], [-11.9, 4, -34], 'white'],
    ['cube', [9, 5.4, -38.5]],
    ['dropper', [9, 13.3, -38.5]],
    ['button', [-5, 0, -35], 'p2'],
    ['door', [0, 0, -42.25], { axis: 'x', requires: ['p1', 'p2'] }],
    ['departure', 0, 0, -42, 7],
    ['light', [0, 12, -2], 0xdfe8ff, 32, 24], ['light', [0, 12, -22], 0xdfe8ff, 30, 22], ['light', [0, 12, -37], 0xcfe0ff, 30, 22],
    ['lamp', -6, 14, -2, 2.4, 0.6], ['lamp', 6, 14, -2, 2.4, 0.6], ['lamp', 0, 14, -22, 2.4, 0.6], ['lamp', 0, 14, -37, 2.4, 0.6],
    ['decor', 'truss', [0, 13, -20], 0, { args: [28] }],
    ['decor', 'observationWindow', [-12 + 0.05, 9, -20], PI / 2, { args: [6, 2.4] }],
    ['sign', [-1.9, 1.7, 3.99], 0],
    ['say', [-12, 0, -8], [12, 6, 4], 'c44l_start'],
    ['on', [-4, 0, -26], [4, 6, -18], { checkpoint: { pos: [-2, 0, -22], yaw: 0 } }],
    ['on', [-12, 0, -42], [12, 6, -32], { say: 'c44l_far', checkpoint: { pos: [0, 0, -34], yaw: 0 } }],
  ],
};

// ---------------------------------------------------------------- 4-5 Firewall
// A purge field fills the only gap in the divider; it switches off while the laser lands in the
// receiver beside it. Route the laser with both apertures (the cube is needed on the far plate),
// keeping the beam clear of the path you carry the cube along.
const firewall = {
  name: 'Firewall',
  ...HUNT,
  ops: [
    ['arrival', 0, 0, 4, 7],
    ['hall', { x: [-10, 10], y: [0, 10], z: [-36, 4], gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }], n: [{ c: 0, w: 2.4, y0: 0, y1: 3 }] } }],
    // divider with one gap (x -7..-3) and the field in it
    ['box', [-10, 0, -20.5], [-7, 10, -20], 'metal'],
    ['box', [-3, 0, -20.5], [10, 10, -20], 'metal'],
    ['box', [-7, 3.4, -20.5], [-3, 10, -20], 'metal'],
    ['field', [-7, 0, -21.2], [-3, 3.4, -21], { unless: 'r1' }],
    // laser: east wall -> west panel ... south panel -> receiver on the divider
    ['laser', [9.65, 1.5, -6], [-1, 0, 0]],
    ['box', [-10, 0.3, -7], [-9.9, 2.7, -5], 'white'],
    ['box', [6, 0.3, 3.9], [8, 2.7, 4], 'white'],
    ['receiver', [7, 1.5, -19.6], [0, 0, 1], 'r1'],
    ['cube', [-7, 0.4, -2]],
    ['dropper', [-7, 9.3, -2]],
    ['button', [5, 0, -28], 'p1'],
    ['sentry', [-6, 0.5, -31], { yaw: 0, signal: 'k1' }],
    ['sentry', [2, 0.5, -33], { yaw: 0, signal: 'k2' }],
    ['door', [0, 0, -36.25], { axis: 'x', requires: ['p1'] }],
    ['departure', 0, 0, -36, 7],
    ['pell', [8, 0, -10], { hide: [8.8, 0, -18.6], yaw: -PI / 2 }],
    ['light', [0, 8.5, -6], 0xff9a8a, 30, 22], ['light', [0, 8.5, -28], 0xff8a7a, 28, 20],
    ['lamp', -5, 10, -8, 2.4, 0.5], ['lamp', 5, 10, -8, 2.4, 0.5], ['lamp', 0, 10, -28, 2.4, 0.5],
    ['decor', 'serverRack', [9.4, 0, -25], -PI / 2, { collide: [0.35, 1.0, 0.5] }],
    ['decor', 'serverRack', [9.4, 0, -27], -PI / 2, { collide: [0.35, 1.0, 0.5] }],
    ['decor', 'controlPanel', [-9.2, 0, -14], PI / 2],
    ['sign', [-1.9, 1.7, 3.99], 0],
    ['say', [-10, 0, -6], [10, 6, 4], 'c45l_start'],
    ['when', 'r1', { toast: 'FIREWALL DOWN WHILE THE BEAM HOLDS' }],
    ['on', [-10, 0, -36], [10, 6, -21.5], { checkpoint: { pos: [-5, 0, -23], yaw: 0 } }],
  ],
};

// ---------------------------------------------------------------- 4-6 Countdown
// The ferry platform only crosses the pit while the nine-second switch runs: press it, sprint
// aboard and ride. On the far side, route the orb back over the pit into the catcher on the
// south wall to open the exit.
const countdown = {
  name: 'Countdown',
  ...HUNT,
  ops: [
    ['arrival', 0, 0, 4, 7],
    ['hall', { x: [-10, 10], y: [0, 12], z: [-42, 4], floor: null, gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }], n: [{ c: 0, w: 2.4, y0: 0, y1: 3 }] } }],
    ['box', [-10.5, -0.5, -8], [10.5, 0, 4.5], 'floor'],
    ['box', [-10.5, -0.5, -42.5], [10.5, 0, -28], 'floor'],
    ['box', [-10, -5.5, -28], [10, -5, -8], 'floor'],
    ['box', [-10, -5, -28], [10, -4.6, -8], 'dark', { noCollide: true }],
    ['hazard', [-10, -6, -28], [10, -2.2, -8]],
    ['box', [-10, -5, -8.4], [10, 0, -8], 'metal'], ['box', [-10, -5, -28], [10, 0, -27.6], 'metal'],
    ['switch', [-4, 0, -5], 'go', { duration: 9, yaw: PI }],
    // the ferry leaves two seconds after the press and heads home the moment the switch runs out
    ['logic', { op: 'delay', inputs: ['go'], output: 'ferry', seconds: 2 }],
    ['platform', { points: [[3, -0.15, -9.6], [3, -0.15, -26.4]], size: [3, 0.3, 3], speed: 4, mode: 'toggle', requires: 'ferry' }],
    // orb: far east wall -> far west panel ... north panel -> catcher on the south wall
    ['orb', [9.6, 2, -34], [-1, 0, 0], { speed: 7, life: 16 }],
    ['box', [-10, 0.3, -37], [-9.9, 3.7, -31], 'white'],
    ['box', [-8, 0.3, -42], [-4, 3.7, -41.9], 'white'],
    ['catcher', [-6, 2, 3.6], [0, 0, -1], 'cpow'],
    ['door', [0, 0, -42.25], { axis: 'x', requires: ['cpow'] }],
    ['departure', 0, 0, -42, 7],
    ['light', [0, 10, -2], 0xffd0a0, 30, 22], ['light', [0, 10, -18], 0xff9a6a, 24, 20], ['light', [0, 10, -35], 0xffd0a0, 28, 20],
    ['lamp', 0, 12, -2, 2.4, 0.6], ['lamp', 0, 12, -18, 2.4, 0.6], ['lamp', 0, 12, -35, 2.4, 0.6],
    ['decor', 'steamVent', [-5, -5, -14], 0], ['decor', 'steamVent', [6, -5, -22], 0],
    ['decor', 'truss', [0, 11, -18], 0, { args: [20] }],
    ['decor', 'securityCamera', [9.6, 9, -40], -PI * 0.75],
    ['sign', [-1.9, 1.7, 3.99], 0],
    ['say', [-10, 0, -8], [10, 6, 4], 'c46l_start'],
    ['on', [-10, 0, -42], [10, 6, -28], { say: 'c46l_far', checkpoint: { pos: [0, 0, -31], yaw: 0 } }],
  ],
};

// ---------------------------------------------------------------- 4-7 Gauntlet
// Three stages. Turn the laser north with the redirection cube to power the bridge over the pit;
// route the orb from the south wall into the catcher that powers the lift conduit; on the exit
// ledge beat the three-second door past two sentries.
const gauntlet = {
  name: 'Gauntlet',
  ...HUNT,
  ops: [
    ['arrival', 0, 0, 4, 7],
    ['hall', { x: [-10, 10], y: [0, 14], z: [-48, 4], floor: null, gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }], n: [{ c: 0, w: 2.4, y0: 8, y1: 11 }] } }],
    ['box', [-10.5, -0.5, -14], [10.5, 0, 4.5], 'floor'],                 // start
    ['box', [-10.5, -0.5, -34], [10.5, 0, -24], 'floor'],                 // middle
    ['box', [-10.5, 0, -48.5], [10.5, 8, -34], 'floor'],                  // exit ledge (top y = 8)
    ['box', [-10, -5.5, -24], [10, -5, -14], 'floor'],
    ['box', [-10, -5, -24], [10, -4.6, -14], 'dark', { noCollide: true }],
    ['hazard', [-10, -6, -24], [10, -2.2, -14]],
    ['box', [-10, -5, -14.4], [10, 0, -14], 'metal'], ['box', [-10, -5, -24], [10, 0, -23.6], 'metal'],
    // stage 1: laser + redirection cube -> receiver on the ledge face -> bridge
    ['laser', [-9.65, 0.4, -4], [1, 0, 0]],
    ['cube', [6, 0.4, 0], { type: 'redirect' }],
    ['dropper', [6, 13.3, 0]],
    ['receiver', [3, 0.5, -33.6], [0, 0, 1], 'r1'],
    ['logic', { op: 'latch', inputs: ['r1'], output: 'r1L' }],
    ['bridge', [-3, -0.05, -14.5], [0, 0, -1], [0, 1, 0], { requires: 'r1L' }],
    // stage 2: orb east wall -> west panel ... south panel -> catcher -> conduit
    ['orb', [9.6, 2, -29], [-1, 0, 0], { speed: 7, life: 16 }],
    ['box', [-10, 0, -32], [-9.9, 4, -26], 'white'],
    ['box', [-9, 0, 3.9], [-3, 4, 4], 'white'],
    ['catcher', [-6, 2, -33.6], [0, 0, 1], 'cpow'],
    ['conduit', [0, 0.05, -32.4], [0, 1, 0], { requires: 'cpow' }],
    // stage 3: the three-second door
    ['switch', [3, 8, -40], 'kdoor', { duration: 3, yaw: PI }],
    ['sentry', [-6, 8.5, -45], { yaw: 0, signal: 'k1' }],
    ['sentry', [6, 8.5, -45], { yaw: 0, signal: 'k2' }],
    ['door', [0, 8, -48.25], { axis: 'x', requires: ['kdoor'] }],
    ['departure', 0, 8, -48, 7],
    ['light', [0, 12, -4], 0xff8a7a, 30, 24], ['light', [0, 12, -24], 0xff7a6a, 30, 22], ['light', [0, 13, -41], 0xff8a7a, 26, 20],
    ['lamp', 0, 14, -4, 2.4, 0.6], ['lamp', 0, 14, -24, 2.4, 0.6], ['lamp', 0, 14, -41, 2.4, 0.6],
    ['decor', 'debris', [-6, 0, -8], 0.3],
    ['decor', 'hangingWires', [4, 14, -20], 0],
    ['decor', 'securityCamera', [9.6, 12, -36], -PI * 0.75],
    ['decor', 'steamVent', [5, -5, -19], 0],
    ['sign', [-1.9, 1.7, 3.99], 0],
    ['say', [-10, 0, -8], [10, 6, 4], 'c47l_start'],
    ['when', 'r1', { say: 'c47l_bridge' }],
    ['on', [-10, 0, -34], [10, 6, -24], { checkpoint: { pos: [-3, 0, -26], yaw: 0 } }],
    ['on', [-10, 8, -48], [10, 12, -34], { say: 'c47l_top', checkpoint: { pos: [0, 8, -36], yaw: 0 } }],
  ],
};

export default { vault, lockdown, coolant, orbital, twinPlates, firewall, countdown, gauntlet };
