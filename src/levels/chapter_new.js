// Levels added to make every chapter exactly eight levels long (see CAMPAIGN_STRUCTURE.md).
// Same data vocabulary as the other chapter files (builder.js). Each has a scripted solve in
// tests/solve_levels.cjs.
const PI = Math.PI;

// ---------------------------------------------------------------- 1-4 Proving Hall (larger chamber)
// Two plates, two cubes. One cube sits on a raised gallery (aperture up to it); the other is
// shut in a roofless glass room, reachable only by firing into it from the gallery.
const provingHall = {
  name: 'Proving Hall',
  ops: [
    ['arrival', 0, 0, 4, 7],
    ['hall', { x: [-12, 12], y: [0, 10], z: [-26, 4], gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }], n: [{ c: 0, w: 2.4, y0: 0, y1: 3 }] } }],
    // gallery (west), with an aperture panel on the wall above it
    ['box', [-12, 0, -26], [-6, 5, -14], 'floor'],
    ['box', [-12, 5, -22.5], [-11.9, 9, -15.5], 'white'],
    ['decor', 'railing', [-6.05, 5, -23.5], PI / 2, { args: [5] }],
    ['cube', [-9, 5.4, -20]],
    // floor-level aperture panel on the east wall
    ['box', [11.9, 0, -12], [12, 4, -4], 'white'],
    // roofless glass room (south-east corner of the north end) with a pale back wall
    ['box', [6, 0, -26], [6.2, 3, -18], 'glass'],
    ['box', [6, 0, -18.2], [12, 3, -18], 'glass'],
    ['box', [11.9, 0, -25], [12, 4, -19], 'white'],
    ['cube', [9, 0.4, -22]],
    ['dropper', [9, 9.3, -22]],
    ['dropper', [-9, 9.3, -20]],
    // plates and the exit
    ['button', [-3, 0, -20], 'plateA'],
    ['button', [3, 0, -20], 'plateB'],
    ['door', [0, 0, -26.25], { axis: 'x', requires: ['plateA', 'plateB'] }],
    ['departure', 0, 0, -26, 7],
    // light and dressing
    ['light', [0, 8.5, -6], 0xdfe8ff, 34, 24], ['light', [0, 8.5, -20], 0xdfe8ff, 30, 22],
    ['lamp', -6, 10, -6, 2.4, 0.5], ['lamp', 6, 10, -6, 2.4, 0.5], ['lamp', 0, 10, -20, 2.4, 0.5],
    ['decor', 'observationWindow', [0, 6, 3.95], PI, { args: [5, 2] }],
    ['decor', 'labBench', [-9, 0, 1.5], 0, { collide: [1.2, 0.46, 0.4] }],
    ['decor', 'crate', [10.6, 0, 2.6], 0.4, { collide: [0.45, 0.45, 0.45] }],
    ['decor', 'hangingWires', [2, 10, -10], 0],
    ['sign', [-1.9, 1.7, 3.99], 0],
    // story / checkpoints
    ['say', [-12, 0, -14], [12, 6, 4], 'c14_start'],
    ['on', [-12, 5, -26], [-6, 9, -14], { say: 'c14_gallery', checkpoint: { pos: [-8, 5, -17], yaw: PI / 2 } }],
    ['say', [-1.6, 0, -33.5], [1.6, 3.4, -26.5], 'c14_done'],
  ],
};

// ---------------------------------------------------------------- 1-8 Shortcut (chapter 1 finale)
// KESTREL's "shortcut" is a dead end. The real way: drop from the balcony into a floor aperture
// and fly off the angled panel over the coolant; tip the sentry guarding the ledge from behind;
// the pedestal opens the exit gate for eight seconds.
const shortcut = {
  name: 'The Shortcut',
  ops: [
    ['arrival', 0, 10, 14, 7],
    ['hall', { x: [-6, 6], y: [0, 15], z: [-22, 14], floor: null, gaps: { s: [{ c: 0, w: 3.2, y0: 10, y1: 13.4 }], n: [{ c: 0, w: 2.4, y0: 3, y1: 6 }] } }],
    ['box', [-6.5, 0, 8], [6.5, 10, 14.5], 'floor'],                         // balcony (top y = 10)
    ['decor', 'railing', [0, 10, 7.95], 0, { args: [12] }],
    ['box', [-6.5, -0.5, -2], [6.5, 0, 8], 'wfloor'],                        // pale floor under the balcony
    ['rbox', [0, 0.68, 5], [4.6, 0.5, 3.4], [-PI / 6, 0, 0], 'white'],      // angled launch panel
    // coolant pit
    ['box', [-6, -5.5, -7], [6, -5, -2], 'floor'],
    ['box', [-6, -5, -7], [6, -4.6, -2], 'dark', { noCollide: true }],
    ['hazard', [-6, -6, -7], [6, -2.2, -2]],
    ['box', [-6.5, -5, -7], [-6, 0, -2], 'metal'], ['box', [6, -5, -7], [6.5, 0, -2], 'metal'],
    ['box', [-6, -5, -2], [6, 0, -1.6], 'metal'],
    ['box', [-6.5, -5, -22.5], [6.5, 3, -7], 'floor'],                       // far ledge (top y = 3)
    // the "shortcut": a hatch in the balcony's west wall that opens onto solid rock
    ['decor', 'hatch', [-5.95, 11.5, 11], PI / 2],
    ['decor', 'brokenPanel', [-5.9, 11, 12.6], PI / 2],
    // far ledge: sentry watching the pedestal, gate, exit
    ['sentry', [3, 3.5, -17.5], { yaw: -PI / 2 }],
    ['switch', [-3, 3, -17.5], 'gate', { duration: 8, yaw: PI / 2 }],
    ['door', [0, 3, -22.25], { axis: 'x', requires: ['gate'] }],
    ['departure', 0, 3, -22, 7],
    // light and dressing
    ['light', [0, 13, 8], 0xdfe8ff, 30, 22], ['light', [0, 12, -12], 0xffd6c8, 30, 22],
    ['lamp', 0, 15, 4, 2.4, 0.6], ['lamp', 0, 15, -12, 2.4, 0.6],
    ['decor', 'steamVent', [-4, -5, -4.5], 0],
    ['decor', 'hangingWires', [3, 15, -3], 0],
    ['decor', 'securityCamera', [5.6, 9, -21.6], -PI * 0.75],
    ['decor', 'debris', [-3, 3, -9], 0, { args: [6] }],
    // story / checkpoints
    ['say', [-6, 10, 8], [6, 14, 14.5], 'c18_start'],
    ['say', [-6, 10, 10], [-4.5, 13, 13], 'c18_shortcut'],
    ['checkpoint', [-6, 10, 8], [6, 14, 14.5], { pos: [0, 10, 12], yaw: 0 }],
    ['on', [-6, 3, -21], [6, 8, -7], { say: 'c18_ledge', checkpoint: { pos: [0, 3, -9], yaw: 0 } }],
    ['say', [-1.6, 3, -29.5], [1.6, 6.4, -22.5], 'c18_done'],
  ],
};

// ---------------------------------------------------------------- 2-4 Light Foundry (larger chamber)
// Two lasers, two receivers, one bridge. The west laser needs the redirection cube to reach the
// south receiver; the far laser runs high over the coolant and only reaches the west receiver
// through an aperture pair. Both lit at once switch on the bridge over the coolant.
const foundry = {
  name: 'Light Foundry',
  ops: [
    ['arrival', 0, 0, 4, 7],
    ['hall', { x: [-14, 14], y: [0, 11], z: [-32, 4], floor: null, gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }], n: [{ c: 0, w: 2.4, y0: 0, y1: 3 }] } }],
    ['box', [-14.5, -0.5, -14], [14.5, 0, 4.5], 'floor'],
    ['box', [-14.5, -0.5, -32.5], [14.5, 0, -22], 'floor'],
    ['box', [-14, -5.5, -22], [14, -5, -14], 'floor'],
    ['box', [-14, -5, -22], [14, -4.6, -14], 'dark', { noCollide: true }],
    ['hazard', [-14, -6, -22], [14, -2.2, -14]],
    ['box', [-14.5, -5, -22], [-14, 0, -14], 'metal'], ['box', [14, -5, -22], [14.5, 0, -14], 'metal'],
    ['box', [-14, -5, -14.4], [14, 0, -14], 'metal'], ['box', [-14, -5, -22], [14, 0, -21.6], 'metal'],
    // west laser -> redirection cube -> south receiver; a pillar blocks the straight shot
    ['laser', [-13.65, 0.4, -6], [1, 0, 0]],
    ['box', [5, 0, -7], [7, 3, -5], 'dark'],
    ['receiver', [-8, 0.5, 3.6], [0, 0, -1], 'rA'],
    ['cube', [8, 0.4, -1], { type: 'redirect' }],
    ['dropper', [8, 10.3, -1]],
    // far laser high over the far floor, the far west panel it crosses, the near east panel
    ['laser', [13.65, 6, -26], [-1, 0, 0]],
    ['box', [-14, 4.8, -27], [-13.9, 7.2, -25], 'white'],                     // barely bigger than an aperture: the beam's exit point hardly varies
    ['box', [13.9, 0.15, -11], [14, 2.55, -9], 'white'],
    ['receiver', [-13.6, 1.35, -10], [1, 0, 0], 'rB'],
    ['logic', { op: 'and', inputs: ['rA', 'rB'], output: 'bridgeOn' }],
    ['bridge', [0, -0.05, -14.45], [0, 0, -1], [0, 1, 0], { requires: 'bridgeOn' }],
    ['departure', 0, 0, -32, 7],
    // light and dressing
    ['light', [0, 9, -4], 0xdfe8ff, 34, 24], ['light', [0, 9, -26], 0xcfe0ff, 30, 22],
    ['lamp', -7, 11, -4, 2.4, 0.5], ['lamp', 7, 11, -4, 2.4, 0.5], ['lamp', 0, 11, -26, 2.4, 0.5],
    ['decor', 'observationWindow', [-8, 6, 3.95], PI, { args: [5, 2] }],
    ['decor', 'pipeBundle', [13.5, 10, -10], 0, { args: [20] }],
    ['decor', 'generator', [-11.5, 0, -27], PI / 2],
    ['decor', 'labBench', [10, 0, 2.5], PI, { collide: [1.2, 0.46, 0.4] }],
    ['sign', [-1.9, 1.7, 3.99], 0],
    ['say', [-14, 0, -14], [14, 6, 4], 'c24_start'],
    ['when', 'rA', { say: 'c24_one' }],
    ['when', 'bridgeOn', { say: 'c24_done' }],
    ['checkpoint', [-14, 0, -32], [14, 6, -22], { pos: [0, 0, -24], yaw: 0 }],
  ],
};

// ---------------------------------------------------------------- 2-8 Crosscurrent (chapter 2 finale)
// Route the laser through an aperture pair to power the conduit over the long coolant pit. Two
// seconds after it powers up, KESTREL "accidentally" flips it to push you back. Climb to the
// ledge switch by aperture to flip it again, restore the laser, then ride across with the cube.
const crosscurrent = {
  name: 'Crosscurrent',
  ops: [
    ['arrival', 0, 0, 4, 7],
    ['hall', { x: [-8, 8], y: [0, 12], z: [-34, 4], floor: null, gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }], n: [{ c: 0, w: 2.4, y0: 0, y1: 3 }] } }],
    ['box', [-8.5, -0.5, -6], [8.5, 0, 4.5], 'floor'],
    ['box', [-8.5, -0.5, -34.5], [8.5, 0, -26], 'floor'],
    ['box', [-8, -5.5, -26], [8, -5, -6], 'floor'],
    ['box', [-8, -5, -26], [8, -4.6, -6], 'dark', { noCollide: true }],
    ['hazard', [-8, -6, -26], [8, -2.2, -6]],
    ['box', [-8.5, -5, -26], [-8, 0, -6], 'metal'], ['box', [8, -5, -26], [8.5, 0, -6], 'metal'],
    ['box', [-8, -5, -6.4], [8, 0, -6], 'metal'], ['box', [-8, -5, -26], [8, 0, -25.6], 'metal'],
    // laser -> near east panel ... far west panel -> receiver powers the conduit
    ['laser', [-7.65, 1.5, 0], [1, 0, 0]],
    ['box', [7.9, 0.3, -1], [8, 2.7, 1], 'white'],                       // both laser panels barely bigger than an aperture
    ['box', [-8, 0.3, -31], [-7.9, 2.7, -29], 'white'],
    ['box', [3.5, 0, 3.9], [7.5, 4, 4], 'white'],                         // south wall panel (for the climb)
    ['receiver', [7.6, 1.5, -30], [-1, 0, 0], 'power'],
    // conduit from the far wall; reversed = pulls north. KESTREL flips it two seconds after power-up.
    ['conduit', [3, 1.6, -33.6], [0, 0, 1], { requires: 'power', reverse: 'rev' }],
    ['logic', { op: 'delay', inputs: ['power'], output: 'kflip', seconds: 2 }],
    ['logic', { op: 'latch', inputs: ['kflip'], output: 'kflipped' }],
    ['logic', { op: 'not', inputs: ['kflipped'], output: 'nk' }],
    ['logic', { op: 'xor', inputs: ['nk', 'sw'], output: 'rev' }],
    // west ledge with the switch, and the aperture panel above it
    ['box', [-8, 0, -6], [-4, 5, -2], 'floor'],
    ['box', [-8, 5, -5.5], [-7.9, 9, -2.5], 'white'],
    ['switch', [-6, 5, -4], 'sw', { toggle: true, yaw: PI / 2 }],
    // cube for the far plate, plate and exit
    ['cube', [6.5, 0.4, 2]],
    ['dropper', [6.5, 11.3, 2]],
    ['button', [-4, 0, -30], 'farPlate'],
    ['door', [0, 0, -34.25], { axis: 'x', requires: ['farPlate'] }],
    ['departure', 0, 0, -34, 7],
    // light and dressing
    ['light', [0, 10, -2], 0xffe2c8, 30, 22], ['light', [0, 10, -28], 0xffd6c0, 28, 20],
    ['lamp', 0, 12, -2, 2.4, 0.6], ['lamp', 0, 12, -16, 2.4, 0.6], ['lamp', 0, 12, -29, 2.4, 0.6],
    ['decor', 'pipeBundle', [-7.6, 10, -16], 0, { args: [18] }],
    ['decor', 'steamVent', [5, -5, -12], 0], ['decor', 'steamVent', [-5, -5, -20], 0],
    ['decor', 'wallFan', [7.9, 8, -16], -PI / 2],
    ['decor', 'pell', [6.5, 0, -32], -PI * 0.7],
    ['say', [-8, 0, -6], [8, 6, 4], 'c28_start'],
    ['when', 'kflipped', { say: 'c28_flip', companionMood: 'suspicious' }],
    ['on', [-8, 5, -6], [-4, 9, -2], { checkpoint: { pos: [-5, 5, -3], yaw: PI / 2 } }],
    ['on', [-8, 0, -34], [8, 6, -26], { checkpoint: { pos: [0, 0, -28], yaw: 0 } }],
    ['say', [-1.6, 0, -41.5], [1.6, 3.4, -34.5], 'c28_done'],
  ],
};

// ---------------------------------------------------------------- 3-2 Launch Pads (new mechanic)
// Pad one throws you over the coolant to the middle platform. Pad two throws you at the east wall:
// put an aperture there and its partner on the pale wall at the end of the high exit ledge.
const launchPads = {
  name: 'Launch Pads',
  ops: [
    ['arrival', 0, 0, 4, 7],
    ['hall', { x: [-8, 8], y: [0, 14], z: [-36, 4], floor: null, gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }], n: [{ c: -4.2, w: 2.4, y0: 5, y1: 8 }] } }],
    ['box', [-8.5, -0.5, -8], [8.5, 0, 4.5], 'floor'],
    ['box', [-3, -0.5, -28], [8.5, 0, -20], 'floor'],                     // middle platform
    ['box', [-8.5, -5.5, -36.5], [8.5, -5, -8], 'floor'],
    ['box', [-8, -5, -36], [8, -4.6, -8], 'dark', { noCollide: true }],
    ['hazard', [-8, -6, -36], [8, -2.2, -8]],
    ['box', [-8, -5, -8.4], [8, 0, -8], 'metal'],
    ['box', [-8, 0, -36], [-3, 5, -10], 'floor'],                         // high exit ledge (top y = 5)
    ['box', [-8, 5, -36], [-6, 9, -35.9], 'white'],                       // pale panel at its north end, facing down the ledge
    ['box', [7.9, 1, -27], [8, 4, -21], 'white'],                         // east wall panel the pad aims at
    ['launchPad', [0, 0, -5.5], [0, 0, -23], { apex: 3 }],
    ['launchPad', [2, 0, -24], [7.7, 1.65, -24], { apex: 1.2 }],
    ['departure', -4.2, 5, -36, 7],
    ['light', [0, 12, -4], 0xdfe8ff, 30, 22], ['light', [0, 12, -24], 0xdfe8ff, 30, 24],
    ['lamp', 0, 14, -4, 2.4, 0.6], ['lamp', 2, 14, -24, 2.4, 0.6], ['lamp', -5.5, 14, -30, 2.4, 0.6],
    ['decor', 'railing', [-2.95, 5, -23], PI / 2, { args: [26] }],
    ['decor', 'observationWindow', [5, 8, -35.95], 0, { args: [4, 2] }],
    ['decor', 'hangingWires', [3, 14, -14], 0],
    ['sign', [-1.9, 1.7, 3.99], 0],
    ['say', [-8, 0, -8], [8, 6, 4], 'c32_start'],
    ['on', [-3, 0, -28], [8, 6, -20], { say: 'c32_mid', checkpoint: { pos: [0, 0, -26], yaw: 0 } }],
  ],
};

// ---------------------------------------------------------------- 3-4 Skyworks (larger chamber)
// Fetch the redirection cube from the high shelf by aperture, ride the pad to the island carrying
// it, turn the laser north into the receiver, and the bridge carries you to the exit gantry.
const skyworks = {
  name: 'Skyworks',
  ops: [
    ['arrival', 0, 0, 4, 7],
    ['hall', { x: [-14, 14], y: [0, 16], z: [-40, 4], floor: null, gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }], n: [{ c: -4, w: 2.4, y0: 0, y1: 3 }] } }],
    ['box', [-14.5, -0.5, -6], [14.5, 0, 4.5], 'floor'],                  // start platform
    ['box', [-6, -0.5, -26], [2, 0, -18], 'floor'],                       // island
    ['box', [-14.5, -0.5, -40.5], [14.5, 0, -32], 'floor'],               // exit gantry
    ['box', [-14.5, -5.5, -40.5], [14.5, -5, -6], 'floor'],
    ['box', [-14, -5, -32], [14, -4.6, -6], 'dark', { noCollide: true }],
    ['hazard', [-14, -6, -32], [14, -2.2, -6]],
    ['box', [-14, -5, -6.4], [14, 0, -6], 'metal'], ['box', [-14, -5, -32], [14, 0, -31.6], 'metal'],
    // high shelf with the cube (east), aperture panels above it and on the west wall
    ['box', [8, 0, -5], [14, 5, 1], 'floor'],
    ['box', [13.9, 5, -4.5], [14, 9, 0.5], 'white'],
    ['box', [-14, 0, -4], [-13.9, 4, 2], 'white'],
    ['cube', [11, 5.4, -2], { type: 'redirect' }],
    ['dropper', [11, 15.3, -2]],
    ['launchPad', [-2, 0, -3.5], [-2, 0, -21], { apex: 3 }],
    // laser across the island; receiver on the gantry's south face; bridge from the island
    ['laser', [13.65, 0.4, -22], [-1, 0, 0]],
    ['receiver', [-2, 0.5, -31.4], [0, 0, 1], 'sky'],
    ['bridge', [-4, -0.05, -26.1], [0, 0, -1], [0, 1, 0], { requires: 'sky' }],
    ['door', [-4, 0, -40.25], { axis: 'x', requires: ['sky'] }],
    ['departure', -4, 0, -40, 7],
    ['light', [0, 13, -2], 0xdfe8ff, 32, 24], ['light', [-2, 12, -22], 0xdfe8ff, 30, 22], ['light', [0, 12, -36], 0xcfe0ff, 28, 20],
    ['lamp', -6, 16, -2, 2.4, 0.6], ['lamp', 6, 16, -2, 2.4, 0.6], ['lamp', -2, 16, -22, 2.4, 0.6], ['lamp', 0, 16, -36, 2.4, 0.6],
    ['decor', 'observationWindow', [6, 9, -39.95], 0, { args: [6, 2.4] }],
    ['decor', 'observationWindow', [-13.95, 9, -20], PI / 2, { args: [6, 2.4] }],
    ['decor', 'truss', [0, 14, -20], 0, { args: [28] }],
    ['sign', [-1.9, 1.7, 3.99], 0],
    ['say', [-14, 0, -6], [14, 6, 4], 'c34_start'],
    ['on', [-6, 0, -26], [2, 6, -18], { checkpoint: { pos: [-2, 0, -20], yaw: 0 } }],
    ['when', 'sky', { say: 'c34_done' }],
  ],
};

// ---------------------------------------------------------------- 3-5 Logic Hall (advanced)
// The door needs the laser receiver AND the orb catcher. The orb launcher only runs while the
// receiver is dark (a NOT gate), so the orb has to be caught first.
const logicHall = {
  name: 'Logic Hall',
  companionMood: 'suspicious',
  ops: [
    ['arrival', 0, 0, 4, 7],
    ['hall', { x: [-12, 12], y: [0, 10], z: [-28, 4], gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }], n: [{ c: 0, w: 2.4, y0: 0, y1: 3 }] } }],
    // orb: east launcher -> west panel ... south panel -> north catcher
    ['logic', { op: 'not', inputs: ['rL'], output: 'orbPower' }],
    ['orb', [11.6, 2, -14], [-1, 0, 0], { requires: 'orbPower', speed: 7, life: 16 }],
    ['box', [-12, 0, -17], [-11.9, 4, -11], 'white'],
    ['box', [-9, 0, 3.9], [-3, 4, 4], 'white'],
    ['catcher', [-6, 2, -27.6], [0, 0, 1], 'cO'],
    // laser + redirection cube -> north receiver
    ['laser', [-11.65, 0.4, -21], [1, 0, 0]],
    ['receiver', [6, 0.5, -27.6], [0, 0, 1], 'rL'],
    ['cube', [8, 0.4, 0], { type: 'redirect' }],
    ['dropper', [8, 9.3, 0]],
    // once the beam has landed the receiver latches, so walking through the beam on the way out
    // doesn't slam the door
    ['logic', { op: 'latch', inputs: ['rL'], output: 'rLatched' }],
    ['door', [0, 0, -28.25], { axis: 'x', requires: ['rLatched', 'cO'] }],
    ['departure', 0, 0, -28, 7],
    ['light', [0, 8.5, -4], 0xdfe8ff, 32, 22], ['light', [0, 8.5, -20], 0xdfe8ff, 30, 22],
    ['lamp', -6, 10, -6, 2.4, 0.5], ['lamp', 6, 10, -6, 2.4, 0.5], ['lamp', 0, 10, -20, 2.4, 0.5],
    ['decor', 'serverRack', [11.4, 0, -4], -PI / 2, { collide: [0.35, 1.0, 0.5] }],
    ['decor', 'serverRack', [11.4, 0, -6], -PI / 2, { collide: [0.35, 1.0, 0.5] }],
    ['decor', 'controlPanel', [-10.8, 0, -3], PI / 2],
    ['decor', 'cableRun', [0, 9.5, -14], 0, { args: [28, 1.2] }],
    ['sign', [-1.9, 1.7, 3.99], 0],
    ['say', [-12, 0, -24], [12, 6, 4], 'c35_start'],
    ['when', 'cO', { toast: 'CATCHER LATCHED' }],
    ['say', [-1.6, 0, -35.5], [1.6, 3.4, -28.5], 'c35_done'],
  ],
};

// ---------------------------------------------------------------- 3-7 Breach (after the plunge)
// You land in the founders' wing, far below the Annex, with THE DIRECTORATE clipped to your rig.
// KESTREL runs the facility now and has followed you down with its sentries. Get behind its two sentries by aperture and tip them over, cross
// its purge field, send an orb into the catcher to power the lift conduit, ride up to the exit
// ledge and beat the three-second door it keeps slamming.
const breach = {
  name: 'The Breach',
  theme: 'ruins',
  companion: false,
  ops: [
    ['landing', 0, 0, 0],
    ['hall', { x: [-10, 10], y: [0, 14], z: [-44, 4], gaps: { n: [{ c: 0, w: 2.4, y0: 8, y1: 11 }] } }],
    // part 1: sentries guarding the divider door
    ['box', [-10, 0, -18.5], [-1.2, 8, -18], 'metal'],
    ['box', [1.2, 0, -18.5], [10, 8, -18], 'metal'],
    ['box', [-1.2, 3, -18.5], [1.2, 8, -18], 'metal'],
    ['box', [-8, 3, -18.1], [-5, 6, -18], 'white'],                       // pale panel behind the sentries
    ['box', [-9, 0, 3.9], [-5, 4, 4], 'white'],                           // pale panel on the south wall
    ['sentry', [-4, 0.5, -16.5], { yaw: 0, signal: 's1' }],
    ['sentry', [4, 0.5, -16.5], { yaw: 0, signal: 's2' }],
    ['door', [0, 0, -18.25], { axis: 'x', requires: ['s1', 's2'] }],
    // part 2: purge field, orb -> catcher powers the vertical conduit
    ['field', [-10, 0, -20.6], [10, 8, -20.4]],
    ['orb', [9.6, 2, -26], [-1, 0, 0], { speed: 7, life: 16 }],
    ['box', [-10, 0, -29], [-9.9, 4, -23], 'white'],
    ['box', [3, 0, -18.6], [9, 4, -18.5], 'white'],
    ['box', [-10.5, 0, -44.5], [10.5, 8, -30], 'floor'],                  // exit ledge (top y = 8)
    ['catcher', [6, 2, -29.6], [0, 0, 1], 'cpow'],
    ['conduit', [0, 0.05, -28.4], [0, 1, 0], { requires: 'cpow' }],
    // part 3: the slamming door
    ['switch', [3, 8, -36], 'kdoor', { duration: 3, yaw: PI }],
    ['door', [0, 8, -44.25], { axis: 'x', requires: ['kdoor'] }],
    ['departure', 0, 8, -44, 7],
    // an old observation window: KESTREL watches through the camera behind it
    ['decor', 'observationWindow', [0, 9.4, -43.9], 0, { args: [6, 3] }],
    ['light', [0, 12, -6], 0xff8a7a, 30, 24], ['light', [0, 12, -26], 0xff7a6a, 30, 22], ['light', [0, 12, -38], 0x9affb0, 24, 18],
    ['lamp', 0, 14, -6, 2.4, 0.6], ['lamp', 0, 14, -26, 2.4, 0.6], ['lamp', 0, 14, -38, 2.4, 0.6],
    ['decor', 'debris', [6, 0, -4], 0, { args: [8] }],
    ['decor', 'brokenPanel', [9.9, 4, -8], -PI / 2],
    ['decor', 'hangingWires', [-4, 14, -24], 0],
    ['decor', 'securityCamera', [9.6, 10, -19], -PI * 0.75],
    ['when', 'landedSig', { say: 'c37_start' }],
    ['when', 's1', { companionMood: 'furious' }],
    ['on', [-10, 0, -30], [10, 8, -19], { say: 'c37_door', checkpoint: { pos: [0, 0, -22], yaw: 0 } }],
    ['on', [-10, 8, -44], [10, 12, -30], { checkpoint: { pos: [0, 8, -32], yaw: 0 } }],
    ['say', [-1.6, 8, -51.5], [1.6, 11.4, -44.5], 'c37_done'],
  ],
};

export default { provingHall, shortcut, foundry, crosscurrent, launchPads, skyworks, logicHall, breach };
