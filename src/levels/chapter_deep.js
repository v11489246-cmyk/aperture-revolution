// The Underworks (chapter 4): the abandoned service levels under the Annex, on WREN's route down
// to the founders' wing. Ten areas in eight levels, each a little deeper and harder than the last:
//   4-1 lift graveyard (entrance / elevator complex)   4-5 condemned test chambers
//   4-2 first tests (early testing facility)           4-6 damaged labs and the deep works
//   4-3 observation offices                            4-7 pneumatic exchange (transport tubes)
//   4-4 service ducts (maintenance corridors)          4-8 the test track, and the lift down
// Theme 'deep' (themes.js): raw concrete, rust, water, failing strip lights, distant machinery.
// New here: pneumatic tubes (tubes.js), steam jets (traps.js SteamJet), wall notices, ambient
// machinery sound sources, service lifts that go down. Every level has a scripted start-to-finish
// solve in tests/solve_deep.cjs. Same data vocabulary as the other chapter files (builder.js).
const PI = Math.PI;
const DEEP = { theme: 'deep', companion: false, wren: true };

// Standard room: arrival from the south (spawn z 10.1 facing -Z), hall x -w..w, z -d..4, exit
// corridor north at x = ex, y = ey; extra wall gaps per side; req: signals the exit door waits for.
function room({ w = 9, d = 26, h = 9, ex = 0, ey = 0, req = [], fy = 0, floor, gaps = {}, seed = 1, exit, clear = [] }) {
  const ops = [
    ['arrival', 0, 0, 4, 7],
    ['hall', { x: [-w, w], y: [fy, h], z: [-d, 4], ...(floor !== undefined ? { floor } : {}),
      gaps: { s: [{ c: 0, w: 3.2, y0: 0, y1: 3.4 }], n: [{ c: ex, w: 2.4, y0: ey, y1: ey + 3 }, ...(gaps.n || [])], w: gaps.w || [], e: gaps.e || [] } }],
    ['departure', ex, ey, -d, 7, { exit: { down: true, ...(exit || {}) } }],
    ['sign', [-1.9, 1.7, 3.99], 0],
    ...grime(w, d, h, seed, fy),
    ...structure(w, d, h, fy, gaps, clear),
  ];
  if (req.length) ops.push(['door', [ex, ey, -d - 0.25], { axis: 'x', requires: req }]);
  return ops;
}

// Structure: concrete-cased columns along both side walls every 6 m and steel beams across the
// ceiling, skipping wall gaps and `clear` z ranges (pale panels, balconies). Visual only.
function structure(w, d, h, fy, gaps, clear) {
  const ops = [], base = fy < 0 ? fy : 0;
  const blocked = (side, z) => (gaps[side] || []).some(g => Math.abs(z - g.c) < g.w / 2 + 0.8) || clear.some(([a, b]) => z > Math.min(a, b) - 0.8 && z < Math.max(a, b) + 0.8);
  for (let z = -3; z > -d + 2; z -= 6) {
    if (!blocked('w', z)) ops.push(['decor', 'pillar', [-w + 0.28, base, z], 0, { args: [h - base] }]);
    if (!blocked('e', z)) ops.push(['decor', 'pillar', [w - 0.28, base, z], 0, { args: [h - base] }]);
    ops.push(['decor', 'ibeam', [0, h - 0.3, z], 0, { args: [2 * w] }]);
  }
  return ops;
}

// Abandonment dressing shared by every room: dead and flickering strip lights, pipe runs and cable
// sags along the walls, water, creeping growth, rubble, and machinery heard through the walls.
function grime(w, d, h, seed, fy = 0) {
  const r = (k) => ((Math.sin(seed * 91.7 + k * 37.3) + 1) / 2);
  return [
    ['light', [0, h - 1, -d * 0.25], 0xd6f0e0, 22, 20], ['light', [0, h - 1, -d * 0.75], 0xd6f0e0, 20, 20],
    ['decor', 'lightStrip', [-w * 0.4, h - 0.05, -d * 0.25], 0], ['decor', 'lightStrip', [w * 0.4, h - 0.05, -d * 0.7], PI / 2],
    ['decor', 'lightCage', [w - 0.4, h * 0.6, -d * 0.5], 0],
    ['decor', 'pipeBundle', [-w + 0.3, h - 0.8, -d / 2], PI / 2, { args: [Math.max(4, Math.floor(d - 2))] }],
    ['decor', 'pipe', [w - 0.25, h - 1.4, -d / 2], PI / 2, { args: [Math.max(4, Math.floor(d - 2)), 0.14, 'copper'] }],
    ['decor', 'cableRun', [-w * 0.3, h - 0.3, -d * (0.3 + r(1) * 0.4)], 0, { args: [w * 1.2, 0.9] }],
    ['decor', 'hangingWires', [w * (r(2) - 0.5), h, -d * (0.2 + r(3) * 0.5)], r(4) * 3],
    ['decor', 'vines', [-w + 0.1, h, -d * (0.2 + r(5) * 0.3)], PI / 2],
    ['decor', 'vines', [w - 0.1, h, -d * (0.5 + r(6) * 0.3)], -PI / 2],
    ['decor', 'puddle', [w * (r(7) - 0.5) * 1.2, fy < 0 ? 0 : fy, -d * (0.1 + r(8) * 0.15)], 0],
    ['decor', 'debris', [-w + 1.4, fy < 0 ? 0 : fy, -2.5], 0, { args: [3 + seed] }],
    ['decor', 'ventGrille', [-w + 0.05, 2.6, -d * 0.6], PI / 2],
    ['decor', 'brokenCeiling', [w * 0.35, h, -d * (0.35 + r(9) * 0.3)], r(10) * 3],
    ['decor', 'warnLight', [-1.9, fy < 0 ? 3.1 : fy + 3.1, -d + 0.15], 0],
    ['decor', 'hazardStrip', [0, fy < 0 ? 0 : fy, -d + 0.5], 0, { args: [Math.min(2 * w, 16)] }],
    ['decor', 'gearPair', [-w + 0.08, h * 0.55, -d * 0.82], PI / 2],
    ['ambient', 'rumble', [w + 6, 2, -d * 0.5], 0.35, 30],
    ['ambient', 'drip', [-w + 1, h - 1, -d * 0.3], 0.08, 10],
  ];
}

// ================================================================ 4-1 LIFT GRAVEYARD
// The old lift lobby. The service lift to the exit ledge needs power from the plate; the only
// cube sits on the west balcony. Walk into an aperture low on the east wall and out of one high
// above the balcony, bring the cube down, power the lift and ride it up.
const liftGraveyard = {
  name: 'Lift Graveyard', ...DEEP,
  ops: [
    ...room({ w: 10, d: 26, h: 12, ey: 4, seed: 1, clear: [[-12, -6]] }),
    ['box', [-10, 0, -26], [10, 4, -20], 'floor'],                       // exit ledge
    ['platform', { points: [[6, -0.14, -18.5], [6, 3.86, -18.5]], size: [3, 0.3, 3], speed: 1.4, wait: 1.6, requires: 'p41' }],
    ['box', [-10, 0, -12], [-6, 5, -6], 'floor'],                        // west balcony
    ['box', [-10, 5.5, -10.5], [-9.9, 8.5, -7.5], 'white'],             // high panel above it
    ['box', [9.9, 0, -11], [10, 3, -7], 'white'],                       // low panel, east wall
    ['cube', [-8, 5.4, -9]],
    ['button', [0, 0, -14], 'p41'],
    // the graveyard: dead lift shafts along the east wall, a car stuck between floors
    ['decor', 'liftTube', [7.5, 0, -2], 0], ['decor', 'liftTube', [7.5, 0, 1.6], 0],
    ['decor', 'liftTube', [-7.5, 0, -16], 0],
    ['decor', 'hatch', [-3, 11.95, -8], 0, { rot: [PI / 2, 0, 0] }],
    ['decor', 'railing', [-5.95, 5, -9], PI / 2, { args: [6] }],
    ['decor', 'railing', [0, 4, -19.95], 0, { args: [18] }],
    ['decor', 'crate', [-8.6, 5, -11.2], 0.2], ['decor', 'barrel', [-9.3, 5, -6.8], 0],
    ['decor', 'controlPanel', [8.6, 4, -24], -PI / 2],
    ['decor', 'callPanel', [7.9, 0, -19.9], PI], ['decor', 'warnLight', [4.4, 0, -19.6], 0], ['decor', 'hazardStrip', [6, 0, -16.8], 0, { args: [3] }],
    ['notice', [7.5, 2.0, -0.4], 0, ['LIFT 3', 'OUT OF SERVICE', 'DO NOT RIDE', 'UNDERWORKS SVC']],
    ['notice', [-9.95, 2.0, -15], PI / 2, ['LIFT 7', 'CABLE FAILURE', 'SHAFT SEALED', 'BY ORDER']],
    ['notice', [3, 5.8, -25.99], 0, ['FREIGHT LIFT', 'POWER: PLATE 1', 'MAX LOAD', '2 PERSONS']],
    ['log', 'log_u41', [-7.6, 5, -6.8]],
    ['ambient', 'hum', [6, 2, -18.5], 0.3, 12],
    ['say', [-10, 0, -4], [10, 5, 4], 'u41_start'],
    ['on', [-10, 5, -12], [-6, 8, -6], { say: 'u41_balcony' }],
    ['when', 'p41', { say: 'u41_lift' }],
  ],
};

// ================================================================ 4-2 FIRST TESTS
// The underworks' first test chamber. The cube is locked in a storeroom; the only way in is a
// crawl vent (crouch). The storeroom switch opens its door from the inside. The plate and the exit
// are up on the north ledge: a walk-in aperture on the east wall, a high one over the ledge.
const firstTests = {
  name: 'First Tests', ...DEEP,
  ops: [
    ...room({ w: 9, d: 24, h: 8, ey: 3, req: ['p42'], seed: 2, clear: [[-7, -3], [-23, -20]],
      gaps: { w: [{ c: -6, w: 1.4, y0: 0, y1: 1.15 }, { c: -11, w: 2.4, y0: 0, y1: 3 }] } }),
    // storeroom west of the hall (shares the hall's west wall)
    ['hall', { x: [-14, -9.5], y: [0, 3.4], z: [-13, -4], e: null }],
    ['door', [-9.25, 0, -11], { axis: 'z', requires: ['closet42'] }],
    ['switch', [-13.2, 0, -8], 'closet42', { duration: 5, yaw: PI / 2 }],   // the store door shuts again after 5 s (less on harder settings)
    ['cube', [-12.2, 0.4, -11.5]],
    ['light', [-12, 2.9, -8.5], 0xffd9a0, 6, 8],
    ['decor', 'shelf', [-13.6, 0, -5], PI / 2], ['decor', 'cabinet', [-13.6, 0, -12.2], PI / 2],
    ['decor', 'crate', [-8.2, 0, -7.4], 0.1], ['decor', 'crate', [-8.3, 0, -4.6], -0.2], ['decor', 'barrel', [-8.4, 0, -3.6], 0],
    ['notice', [-9.0 + 0.01, 1.9, -6.0], PI / 2, ['VENT V-2', 'DO NOT BLOCK', '', '']],
    ['notice', [-13.99, 2.0, -9.5], PI / 2, ['STORE 2', 'TEST STOCK', 'DOOR: SWITCH', 'INSIDE ONLY']],
    // exit ledge and the two pale panels
    ['box', [-9, 0, -24], [9, 3, -19], 'floor'],
    ['box', [-9, 3, -23], [-8.9, 6, -20], 'white'],
    ['box', [8.9, 0, -7], [9, 3, -3], 'white'],
    ['button', [3, 3, -22], 'p42'],
    ['decor', 'railing', [0, 3, -18.95], 0, { args: [16] }],
    // the old observation booth above the entrance
    ['decor', 'observationWindow', [5, 4.4, 3.8], PI, { args: [4, 1.6] }],
    ['decor', 'whiteboard', [-5, 0, 3.7], PI],
    ['decor', 'securityCamera', [8.6, 7, -18], -PI * 0.75],
    ['say', [-9, 0, -4], [9, 5, 4], 'u42_start'],
    ['on', [-14, 0, -13], [-9.5, 3, -4], { say: 'u42_closet' }],
    ['when', 'p42', { say: 'u42_done' }],
  ],
};

// ================================================================ 4-3 OBSERVATION DECK
// The office block. A laser in the west office, a receiver in the north office, the redirection
// cube in the east office: power the emitter, set the cube in the hall to turn the beam north
// through the second doorway. The beam crosses three rooms. A crawlway behind the north office
// hides the supervisor's store.
const observation = {
  name: 'Observation Deck', ...DEEP,
  ops: [
    ...room({ w: 10, d: 28, h: 10, ex: 4, req: ['r43L'], seed: 3, clear: [[-11, -9]],
      gaps: { w: [{ c: -12, w: 2.4, y0: 0, y1: 2.8 }], e: [{ c: -12, w: 2.4, y0: 0, y1: 2.8 }], n: [{ c: -6, w: 2.4, y0: 0, y1: 2.8 }] } }),
    // west office (laser)
    ['hall', { x: [-16, -10.5], y: [0, 3.4], z: [-15, -9], e: null }],
    ['laser', [-15.65, 0.35, -12], [1, 0, 0], { requires: 'pow43' }],
    ['decor', 'desk', [-14.4, 0, -10], 0], ['decor', 'crt', [-14.6, 0.76, -10], 0], ['decor', 'chair', [-14.2, 0, -9.4], 2.6],
    ['decor', 'cabinet', [-11.2, 0, -14.6], 0], ['decor', 'clipboard', [-13.9, 0.77, -10.1], 0.4],
    ['light', [-13, 3, -12], 0xffe0b0, 6, 8],
    // east office (cube)
    ['hall', { x: [10.5, 16], y: [0, 3.4], z: [-15, -9], w: null }],
    ['cube', [13.5, 0.4, -13.2], { type: 'redirect' }],
    ['decor', 'desk', [14.9, 0, -10], PI / 2], ['decor', 'monitor', [15.0, 0.76, -10], -PI / 2], ['decor', 'keyboard', [14.6, 0.76, -10], -PI / 2],
    ['decor', 'chair', [14.0, 0, -10.2], 0.4], ['decor', 'mug', [15.1, 0.76, -9.5], 0],
    ['decor', 'whiteboard', [15.95, 0, -13], -PI / 2],
    ['log', 'log_u43', [11.4, 0, -14.2]],
    ['light', [13, 3, -12], 0xffe0b0, 6, 8],
    // north office (receiver), and the crawlway to the supervisor's store
    ['hall', { x: [-9, -3], y: [0, 3.4], z: [-36, -28.5], s: null, gaps: { w: [{ c: -33, w: 1.4, y0: 0, y1: 1.15 }] } }],
    ['receiver', [-6, 0.35, -35.6], [0, 0, 1], 'r43'],
    ['logic', { op: 'latch', inputs: ['r43'], output: 'r43L' }],
    ['decor', 'serverRack', [-3.6, 0, -34.5], -PI / 2], ['decor', 'serverRack', [-3.6, 0, -32.8], -PI / 2],
    ['decor', 'controlPanel', [-8.4, 0, -30], PI / 2],
    ['hall', { x: [-13, -9.5], y: [0, 2.4], z: [-35, -31], e: null }],
    ['secret', 'sec_u43', [-13, 0, -35], [-9.5, 2.4, -31]],
    ['decor', 'toolbox', [-12.3, 0, -34.2], 0.6], ['decor', 'crate', [-12.2, 0, -31.8], 0.3],
    ['notice', [-12.99, 1.4, -33], PI / 2, ['SUPERVISOR', 'STORE', 'KEEP OUT', '']],
    // the observation gallery over the hall
    ['decor', 'observationWindow', [0, 5.6, -27.8], 0, { args: [8, 2] }],
    ['decor', 'catwalk', [-9.0, 5.2, -14], PI / 2, { args: [12] }],
    ['switch', [-3, 0, -7], 'pow43', { toggle: true, yaw: 0 }],
    ['notice', [-10.5 + 0.01, 1.8, -10.0], PI / 2, ['OPTICS LAB', 'BEAM ACTIVE', 'WHEN LIT', '']],
    ['say', [-10, 0, -4], [10, 5, 4], 'u43_start'],
    ['when', 'r43L', { say: 'u43_done' }],
  ],
};

// ================================================================ 4-4 SERVICE DUCTS
// Maintenance corridor. The exit door has no power: carry the energy cell from the pipe housing
// past two venting steam lines (time them), shut the third with the valve in bay 2, cross the
// condemned grating (it drops behind you) and seat the cell by the door.
const ductBridge = [];
for (let i = 0; i < 3; i++) ductBridge.push(['fallingFloor', [-1.5, -0.4, -23 - (i + 1) * 2 + 0.04], [1.5, 0, -23 - i * 2 - 0.04], { delay: 0.8 }]);
const serviceDucts = {
  name: 'Service Ducts', ...DEEP,
  ops: [
    ...room({ w: 6, d: 34, h: 6, req: ['cell44'], fy: -4.5, floor: null, seed: 4, clear: [[-10, -8.4]],
      gaps: { e: [{ c: -16, w: 1.4, y0: 0, y1: 1.15 }] } }),
    ['box', [-6.5, -4.5, -23], [6.5, 0, 4.5], 'floor'],
    ['box', [-6.5, -4.5, -34.5], [6.5, 0, -29], 'floor'],
    ['pit', [-6, 6], [-29, -23], -4],
    ...ductBridge,
    ['box', [-6, 0, -3], [-3.5, 1.0, 0], 'metal'],                    // pipe housing
    ['cube', [-4.75, 1.4, -1.5], { type: 'cell' }],
    ['steam', [-6, 0, -8], [6, 5.5, -6], { period: 2.4, phase: 0, on: 0.55 }],
    ['steam', [-6, 0, -14], [6, 5.5, -12], { period: 2.4, phase: 0.5, on: 0.55 }],
    ['steam', [-6, 0, -10.6], [-1, 5.5, -9.4], { period: 1.8, phase: 0.2, on: 0.5 }],   // a leak across the west half of bay 2
    ['steam', [-6, 0, -20], [6, 5.5, -18], { on: 1, off: 'valve44' }],
    ['switch', [5, 0, -10], 'valve44', { toggle: true, yaw: -PI / 2 }],
    ['socket', [-3, 0, -31.5], 'cell44'],
    ['decor', 'steamVent', [0, 0, -7], 0], ['decor', 'steamVent', [0, 0, -13], 0], ['decor', 'steamVent', [0, 0, -19], 0],
    ['decor', 'pipe', [0, 5.6, -7], 0, { args: [12, 0.2, 'steel'] }], ['decor', 'pipe', [0, 5.6, -13], 0, { args: [12, 0.2, 'steel'] }], ['decor', 'pipe', [0, 5.6, -19], 0, { args: [12, 0.2, 'steel'] }],
    ['decor', 'duct', [3.8, 5.3, -26], PI / 2, { args: [8] }],
    ['decor', 'generator', [4.5, 0, -32.5], 0],
    ['decor', 'wallFan', [-5.9, 3, -26], PI / 2],
    ['notice', [5.99, 1.9, -9.2], -PI / 2, ['BAY 2', 'STEAM LINE 7', 'VALVE', 'TURN TO CLOSE']],
    ['notice', [-5.99, 1.9, -31.5], PI / 2, ['DOOR POWER', 'CELL MISSING', 'SEE STORES', '']],
    ['notice', [0, 2.2, -22.9], 0, ['GRATING', 'CONDEMNED', 'ONE AT A TIME', '']],
    // a maintenance cupboard behind a low hatch (secret)
    ['hall', { x: [6.5, 9], y: [0, 2], z: [-17, -15], w: null }],
    ['secret', 'sec_u44', [6.5, 0, -17], [9, 2, -15]],
    ['log', 'log_u44', [8, 0, -16]],
    ['say', [-6, 0, -4], [6, 4, 4], 'u44_start'],
    ['when', 'valve44', { say: 'u44_valve' }],
    ['when', 'cell44', { say: 'u44_done' }],
    ['checkpoint', [-6, 0, -34], [6, 4, -29.2], { pos: [0, 0, -30.5], yaw: 0 }],
  ],
};

// ================================================================ 4-5 CONDEMNED CHAMBERS
// A test chamber nobody finished. Its floor is gone: drop off the balcony into a floor aperture
// and come out of the tilted panel fast enough to clear the coolant, then cross the last broken
// grating before it gives way.
const condemnedSlabs = [];
for (let i = 0; i < 3; i++) condemnedSlabs.push(['fallingFloor', [13 + i + 0.04, 2.6, -1.5], [14 + i - 0.04, 3, 1.5], { delay: 0.45 }]);
const condemned = {
  name: 'Condemned Chambers', ...DEEP,
  spawn: { pos: [-18.5, 10, 0], yaw: -PI / 2 },
  ops: [
    ['hall', { x: [-20, -14.5], y: [10, 13.4], z: [-1.6, 1.6], e: null }],
    ['lamp', -17, 13.4, 0, 2, 0.5],
    ['hall', { x: [-14, 24], y: [0, 15], z: [-6, 6], floor: null, n: 'metal', s: [{ from: 0, to: 9.5, t: 'metal' }, { from: 9.5, to: 15, t: 'white' }],
      gaps: { w: [{ c: 0, w: 3.2, y0: 10, y1: 13.4 }] } }],
    ['box', [-14.5, -0.5, -6.5], [-8, 0, 6.5], 'floor'],
    ['box', [-8, -0.5, -6.5], [2, 0, 6.5], 'wfloor'],
    ['box', [-14, 0, -6], [-8, 10, 6], 'floor'],
    ['box', [-14, 10, 5.9], [-8.4, 15, 6], 'white'],
    ['rbox', [-5.0, 0.68, 0], [3.4, 0.5, 4.6], [0, 0, -PI / 6], 'white'],
    ['box', [2, -5.5, -6.5], [4, -5, 6.5], 'floor'],
    ['box', [2, -5, -6.5], [4, 0, -6], 'metal'],
    ['box', [2, -5, 6], [4, 0, 6.5], 'metal'],
    ['box', [2, -5, -6], [4, -4.6, 6], 'dark', { noCollide: true }],
    ['hazard', [2, -6, -6], [4, -2.2, 6]],
    ['box', [1.6, -5, -6], [2, 0, 6], 'metal'],
    ['box', [4, -5, -6.5], [13, 3, 6.5], 'floor'],
    ['pit', [13, 16], [-6, 6], -2],
    ...condemnedSlabs,
    ['box', [16, -5, -6.5], [24.5, 3, 6.5], 'floor'],
    ['field', [18.4, 3, -6], [18.6, 15, 6]],
    ['exit', [21, 3, 0], { yaw: PI / 2, shaftFrom: 12, down: true }],
    ['light', [-4, 12, 0], 0xd6f0e0, 34, 26],
    ['light', [14, 10, 0], 0xd6f0e0, 26, 22],
    ['lamp', -4, 15, 0, 2.4, 0.6], ['lamp', 16, 15, 0, 2.4, 0.6],
    ['sign', [-13.99, 11.6, -2.6], PI / 2],
    ['decor', 'railing', [-8.05, 10, 0], PI / 2, { args: [12] }],
    ['decor', 'brokenPanel', [23.6, 5, -3], -PI / 2], ['decor', 'brokenPanel', [-2, 9, -5.9], 0],
    ['decor', 'hangingWires', [4.5, 15, 2], 0], ['decor', 'vines', [10, 15, -5.9], 0], ['decor', 'vines', [-12, 15, 5.9], PI],
    ['decor', 'steamVent', [3, -5, -4], 0],
    ['decor', 'debris', [11, 3, 4], 0, { args: [8] }], ['decor', 'debris', [-12, 10, -4.5], 0, { args: [4] }],
    ['decor', 'truss', [5, 14.4, 0], 0, { args: [12] }],
    ...[-4, 4, 12, 20].map(x => ['decor', 'ibeam', [x, 14.7, 0], PI / 2, { args: [12] }]),
    ...[8, 14, 20].flatMap(x => [['decor', 'pillar', [x, 3, -5.72], 0, { args: [12] }], ['decor', 'pillar', [x, 3, 5.72], 0, { args: [12] }]]),
    ['decor', 'securityCamera', [23.7, 9, 5.6], -PI * 0.75],
    ['notice', [-13.99, 11.8, 2.6], PI / 2, ['CHAMBER 19', 'CONDEMNED', 'FLOOR UNSAFE', 'NO TESTING']],
    ['notice', [12.5, 4.6, 5.99], PI, ['GRATING', 'WILL NOT HOLD', '', '']],
    ['ambient', 'wind', [5, -3, 0], 0.25, 18], ['ambient', 'rumble', [30, 0, 0], 0.35, 30],
    ['say', [-14.5, 10, -1.6], [-8, 13, 1.6], 'u45_start'],
    ['checkpoint', [-14, 10, -6], [-8, 13, 6], { pos: [-11, 10, 0], yaw: -PI / 2 }],
    ['on', [4, 3, -6], [13, 8, 6], { say: 'u45_land', checkpoint: { pos: [9, 3, 0], yaw: -PI / 2 } }],
  ],
};

// ================================================================ 4-6 DAMAGED LABS
// A lab half fallen into the coolant. Seat the energy cell to wake the hard-light projector, bend
// the bridge across with apertures, carry the cube over to the plate, then get past the press.
const damagedLabs = {
  name: 'Damaged Labs', ...DEEP,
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
    ['socket', [-5, 0, -1.5], 'cell46'],
    ['cube', [-6, 0.4, 2.5], { type: 'cell' }],
    ['bridge', [-7.7, 0.3, 0], [1, 0, 0], [0, 1, 0], { requires: 'cell46' }],
    ['cube', [4, 0.4, 2.5]],
    ['button', [0, 0.3, -21.5], 'p46'],
    // the press line in front of the door: walls either side, one crusher
    ['box', [-8, 0.3, -25.9], [-3, 8, -23], 'metal'], ['box', [3, 0.3, -25.9], [8, 8, -23], 'metal'],
    ['crusher', [-3, 0.3, -25.6], [3, 4.6, -23.4], { period: 2.3, phase: 0, height: 1.2 }],
    ['door', [0, 0.3, -26.25], { axis: 'x', requires: ['p46'] }],
    ['departure', 0, 0.3, -26, 7, { exit: { down: true } }],
    ['lamp', 0, 8, -21, 3, 0.6], ['lamp', 0, 8, -1, 3, 0.6],
    ['light', [0, 6.5, 0], 0xd6f0e0, 24, 18],
    ['light', [0, 6.5, -21], 0xd6f0e0, 22, 18],
    ['light', [0, -5, -11], 0x6fe0ff, 16, 16],
    ['sign', [-1.9, 1.7, 3.99], 0],
    ['decor', 'labBench', [-5.5, 0.3, -20], 0, { collide: [1.2, 0.46, 0.4] }],
    ['decor', 'labBench', [5.5, 0.3, -19.5], 0.1, { collide: [1.2, 0.46, 0.4] }],
    ['decor', 'labBench', [-3, -8, -9], 0.9, { rot: [0.5, 0.9, 0.3] }],      // fell in with the floor
    ['decor', 'brokenPanel', [-7.9, 4, -12], PI / 2], ['decor', 'brokenPanel', [7.9, 5, -15], -PI / 2],
    ['decor', 'debris', [5, 0, -2], 0, { args: [5] }], ['decor', 'debris', [-6, 0.3, -24.5], 0, { args: [9] }],
    ['decor', 'generator', [6.2, 0, 1.6], -PI / 2],
    ['decor', 'pistonRig', [-6.6, 0.3, -21.6], 0, { args: [3] }], ['decor', 'pistonRig', [6.6, 0.3, -21.4], 0, { args: [3] }],
    ['decor', 'warnLight', [3.3, 4.6, -23.2], 0], ['decor', 'warnLight', [-3.3, 4.6, -23.2], 0],
    ['decor', 'hazardStrip', [0, 0.3, -23.2], 0, { args: [6] }],
    ['decor', 'hangingWires', [-2, 8, -12], 0], ['decor', 'vines', [-7.9, 8, -6], PI / 2], ['decor', 'vines', [7.9, 8, -20], -PI / 2],
    ['decor', 'pipeBundle', [-7.6, 6.8, -11], PI / 2, { args: [14] }],
    ...[-3, -9, -15, -21].map(z => ['decor', 'ibeam', [0, 7.7, z], 0, { args: [16] }]),
    ...[-7, -13].flatMap(z => [['decor', 'pillar', [-7.72, -8, z], 0, { args: [16] }], ['decor', 'pillar', [7.72, -8, z], 0, { args: [16] }]]),
    ['notice', [-7.99, 1.8, 1.6], PI / 2, ['PROJECTOR B', 'POWER CELL', 'REQUIRED', '']],
    ['notice', [3.2, 2.0, -22.99], PI, ['PRESS LINE', 'KEEP CLEAR', 'WHEN CYCLING', '']],
    ['ambient', 'motor', [0, 3, -24.5], 0.3, 14], ['ambient', 'rumble', [0, -12, -11], 0.4, 26],
    ['say', [-8, 0, -4], [8, 6, 4], 'u46_start'],
    ['when', 'cell46', { say: 'u46_bridge' }],
    ['checkpoint', [-8, 0.3, -22.8], [8, 5, -18], { pos: [0, 0.3, -19], yaw: 0 }],
  ],
};

// ================================================================ 4-7 PNEUMATIC EXCHANGE
// The old sorting hall: a coolant channel splits it in two and the plates are on the far side.
// Ride the passenger tube up to the sorting office, switch the cargo pump on, post the cube there
// into its cargo tube (it drops onto the west plate), post the cube on the floor into the other
// cargo tube (east plate), and ride the crossing tube over the channel to the exit.
const pneumatic = {
  name: 'Pneumatic Exchange', ...DEEP,
  ops: [
    ...room({ w: 10, d: 36, h: 12, req: ['p47a', 'p47b'], fy: -4.5, floor: null, seed: 7, clear: [[-2.5, -1.5]], gaps: { w: [{ c: -7.5, w: 2.4, y0: 5, y1: 7.4 }] } }),
    ['box', [-10.5, -4.5, -12], [10.5, 0, 4.5], 'floor'],
    ['box', [-10.5, -4.5, -36.5], [10.5, 0, -22], 'floor'],
    ['pit', [-10, 10], [-22, -12], -4],
    // the sorting office, up on the south-west mezzanine
    ['box', [-10, 0, -12], [-4, 5, -4], 'floor'],
    ['decor', 'railing', [-3.95, 5, -8], PI / 2, { args: [8] }],
    ['cube', [-8, 5.4, -9.5]],
    ['switch', [-5, 5, -10.8], 'pump47', { toggle: true, yaw: -PI / 2 }],
    ['decor', 'desk', [-8.8, 5, -5], 0], ['decor', 'crt', [-9, 5.76, -5], 0], ['decor', 'chair', [-8.6, 5, -5.8], 2.8],
    ['decor', 'clipboard', [-8.4, 5.77, -5.1], 0.2],
    ['decor', 'shelf', [-12.6, 5, -8.6], 0], ['decor', 'cabinet', [-12.6, 5, -6.4], PI],
    ['light', [-7, 9, -8], 0xffe0b0, 10, 10],
    // passenger tube up to the office (intake on the floor, facing south)
    ['tube', [[-3, 0.95, 0], [-3, 0.95, -2], [-3, 7.0, -2], [-6, 7.0, -2], [-6, 7.0, -5]]],
    // passenger tube from the office over the channel to the far side
    ['tube', [[-4.6, 5.95, -8], [-1, 5.95, -8], [-1, 7.5, -8], [-1, 7.5, -26], [-1, 1.5, -26], [-1, 1.5, -27.5]]],
    // cargo tubes (cubes only): office -> west plate, hall floor -> east plate (needs the pump)
    ['tube', [[-9.2, 5.5, -11.2], [-9.2, 5.5, -12.5], [-9.2, 9.5, -12.5], [-9.2, 9.5, -30], [-4, 9.5, -30], [-4, 2.2, -30]], { cargo: true, speed: 12, exitSpeed: 1, signal: 'post47a' }],
    ['tube', [[6, 0.5, -8], [6, 0.5, -9.5], [6, 9, -9.5], [6, 9, -30], [4, 9, -30], [4, 2.2, -30]], { cargo: true, speed: 12, exitSpeed: 1, requires: 'pump47', signal: 'post47b' }],
    ['cube', [4, 0.4, -2]],
    ['button', [-4, 0, -30], 'p47a'], ['button', [4, 0, -30], 'p47b'],
    ['decor', 'generator', [8.5, 0, -6], -PI / 2], ['decor', 'wallFan', [9.9, 4, -2], -PI / 2],
    ['decor', 'conveyor', [-6, 0, -27], 0, { args: [6] }], ['decor', 'conveyor', [7, 0, -33.5], 0, { args: [5] }],
    ['decor', 'pistonRig', [8.4, 0, -24], 0, { args: [3] }], ['decor', 'crate', [-7.5, 0.95, -27], 0.3],
    ['decor', 'brokenCeiling', [-6, 5, -10], 1.1],
    ['decor', 'serverRack', [9.4, 0, -26], -PI / 2], ['decor', 'serverRack', [9.4, 0, -28], -PI / 2],
    ['decor', 'catwalk', [0, 9, -17], 0, { args: [6] }],
    ['notice', [-3, 2.4, 0.9], PI, ['PASSENGER', 'TUBE A', 'STEP IN', 'KEEP ARMS IN']],
    ['notice', [6, 1.9, -7.3], PI, ['CARGO 2', 'NO PERSONS', 'PUMP: OFFICE', '']],
    ['notice', [-6.8, 6.6, -11.95], 0, ['CARGO 1', 'TO DESPATCH', 'NO PERSONS', '']],
    // a records room through a doorway behind the office shelving (secret)
    ['hall', { x: [-13, -10.5], y: [5, 7.4], z: [-9, -6], e: null }],
    ['secret', 'sec_u47', [-13, 5, -9], [-10.5, 7.4, -6]],
    ['log', 'log_u47', [-12, 5, -7.5]],
    ['ambient', 'fan', [9.9, 4, -2], 0.3, 12], ['ambient', 'rumble', [0, -6, -17], 0.4, 26],
    ['say', [-10, 0, -4], [10, 5, 4], 'u47_start'],
    ['on', [-10, 5, -12], [-4, 8, -4], { say: 'u47_office' }],
    ['when', 'p47a', { say: 'u47_post' }],
    ['checkpoint', [-10, 0, -36], [10, 4, -22.5], { pos: [0, 0, -24], yaw: 0 }],
  ],
};

// ================================================================ 4-8 THE TEST TRACK
// The old track hall and the deep lift. Start the track car, ride it over the pit with the cube,
// put the cube on the plate to wake the shaft lift, ride it down twelve metres and go through the
// vent tunnel (two steam lines) to the founders' lift.
const testTrack = {
  name: 'The Test Track', ...DEEP,
  ops: [
    ['arrival', 0, 0, 4, 7],
    ['hall', { x: [-8, 8], y: [-14, 10], z: [-44, 4], floor: null,
      gaps: { s: [{ c: 0, w: 3.2, y0: 0, y1: 3.4 }], n: [{ c: 0, w: 2.4, y0: -12, y1: -9 }] } }],
    ['box', [-8.5, -14, -4], [8.5, 0, 4.5], 'floor'],
    ['pit', [-8, 8], [-30, -4], -10],
    // north ledge with the lift shaft cut into it, and the tunnel north from the shaft bottom
    ['box', [-8.5, -14, -44.5], [-2, 0, -30], 'floor'], ['box', [2, -14, -44.5], [8.5, 0, -30], 'floor'],
    ['box', [-2, -14, -34], [2, 0, -30], 'floor'],
    ['box', [-2, -9, -44.5], [2, 0, -38], 'floor'],
    ['box', [-2, -14, -44.5], [2, -12, -34], 'floor'],
    ['platform', { points: [[0, -0.14, -5.6], [0, -0.14, -28.4]], size: [3, 0.3, 3], speed: 3.2, wait: 1.5, requires: 'track48' }],
    // the track runs under a steam line at mid-span: it fires while the car passes, crouch-free, so time your boarding
    ['steam', [-1.6, -0.2, -17.6], [1.6, 4, -16.4], { period: 4.0, phase: 0.1, on: 0.3 }],
    ['platform', { points: [[0, -0.14, -36], [0, -12.14, -36]], size: [3.6, 0.3, 3.6], speed: 2.4, wait: 2.0, requires: 'p48' }],
    ['switch', [-5, 0, -1], 'track48', { toggle: true, yaw: PI / 2 }],
    ['cube', [4, 0.4, 1]],
    ['button', [5, 0, -33], 'p48'],
    ['steam', [-2, -12, -40], [2, -9, -39], { period: 2.0, phase: 0, on: 0.5 }],
    ['steam', [-2, -12, -43], [2, -9, -42], { period: 2.0, phase: 0.5, on: 0.5 }],
    ['departure', 0, -12, -44, 7, { exit: { down: true } }],
    ['lamp', 0, 10, -2, 3, 0.6], ['lamp', 0, 10, -17, 3, 0.6], ['lamp', 0, 10, -34, 3, 0.6],
    ['light', [0, 7, -2], 0xd6f0e0, 22, 18], ['light', [0, 7, -18], 0xd6f0e0, 22, 22], ['light', [0, 6, -34], 0xd6f0e0, 18, 16],
    ['light', [0, -10, -41], 0xffb870, 8, 8],
    ['sign', [-1.9, 1.7, 3.99], 0],
    ['decor', 'ibeam', [-5.2, -0.2, -17], PI / 2, { args: [24] }], ['decor', 'ibeam', [5.2, -0.2, -17], PI / 2, { args: [24] }],
    ['decor', 'truss', [0, 9.4, -17], PI / 2, { args: [24] }],
    ...[-2, -10, -18, -26, -34, -42].map(z => ['decor', 'ibeam', [0, 9.7, z], 0, { args: [16] }]),
    ...[-8, -16, -24].flatMap(z => [['decor', 'pillar', [-7.72, -14, z], 0, { args: [24] }], ['decor', 'pillar', [7.72, -14, z], 0, { args: [24] }]]),
    ['decor', 'pillar', [-6, -10, -12], 0, { args: [10] }], ['decor', 'pillar', [6, -10, -22], 0, { args: [10] }],
    ['decor', 'beacon', [-7.5, 0, -30.5], 0], ['decor', 'beacon', [7.5, 0, -30.5], 0],
    ['decor', 'railing', [-2.05, 0, -36], PI / 2, { args: [4] }],
    ['decor', 'controlPanel', [-6.5, 0, -32], PI / 2],
    ['decor', 'callPanel', [-2.3, 0, -33.95], 0], ['decor', 'warnLight', [2.3, 0, -33.8], 0], ['decor', 'warnLight', [-2.3, 0, -38.2], 0],
    ['decor', 'hazardStrip', [0, 0, -33.9], 0, { args: [4] }], ['decor', 'hazardStrip', [0, 0, -4.15], 0, { args: [16] }],
    ['decor', 'pistonRig', [-6.5, 0, -40], 0, { args: [3] }], ['decor', 'gearPair', [7.9, 4, -36], -PI / 2],
    ['decor', 'vines', [-7.9, 10, -26], PI / 2], ['decor', 'vines', [7.9, 10, -10], -PI / 2],
    ['decor', 'hangingWires', [3, 10, -24], 0],
    ['decor', 'steamVent', [0, -12, -39.5], 0], ['decor', 'steamVent', [0, -12, -42.5], 0],
    ['notice', [-7.99, 2.0, 1.6], PI / 2, ['TEST TRACK 2', 'CAR CONTROL', 'STAND CLEAR', 'OF RAILS']],
    ['notice', [5, 2.0, -43.99], 0, ['SHAFT D', 'FOUNDERS LEVEL', 'BELOW', 'AUTHORISED ONLY']],
    ['notice', [1.99, -10.4, -36], -PI / 2, ['VENT TUNNEL', 'STEAM LINES', 'LIVE', '']],
    ['log', 'log_u48', [-6.5, 0, -42]],
    ['ambient', 'motor', [0, 0, -17], 0.25, 20], ['ambient', 'rumble', [0, -16, -36], 0.45, 30], ['ambient', 'wind', [0, -12, -36], 0.2, 14],
    ['say', [-8, 0, -4], [8, 5, 4], 'u48_start'],
    ['when', 'p48', { say: 'u48_lift' }],
    ['on', [-2, -12, -38], [2, -9, -34], { say: 'u48_bottom', checkpoint: { pos: [0, -12, -36], yaw: 0 } }],
    ['checkpoint', [-8, 0, -34], [8, 4, -30.2], { pos: [-4, 0, -31.5], yaw: 0 }],
  ],
};

export default { CH: [liftGraveyard, firstTests, observation, serviceDucts, condemned, damagedLabs, pneumatic, testTrack] };
