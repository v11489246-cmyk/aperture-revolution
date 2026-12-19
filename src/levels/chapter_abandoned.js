// Chapters 5-13: the abandoned area below the underworks. Nine chapters of eight levels, each
// level a run of puzzle rooms ("cells") laid end to end along -Z behind an arrival lift:
//
//   plate    carry a cube onto a plate to open the door            climb   portal up onto a block wall
//   steam    time your way between venting steam lines (+ valve)   crush   pass under cycling presses
//   laser    turn a redirection cube into a beam to a receiver      bridge  power a light bridge over a pit
//   tube     ride a passenger tube over a coolant pit               lift    switch on a shuttle and ride it
//   crumble  run a collapsing catwalk over a pit                    cargo   post a cube through a cargo tube
//   timed    hit a timed switch and sprint for the door             pair    two cubes, two plates
//
// Each cell is real geometry with real mechanics; nothing is scripted. Every cell is entered at x = 0
// through the door gap of the previous one and left through the gap in its own north wall (a door
// when the cell has a goal). The cell list is kept on the definition (`cells`) so the solve test
// (tests/solve_abandoned.cjs) can play every level from the lift to the exit lift.
const PI = Math.PI;
const T = 0.5;

// ---------------------------------------------------------------- dressing
// palettes per chapter: extra props that give each area its own character
const PALETTE = {
  flooded: ['puddle', 'puddle', 'barrel', 'pipeElbow', 'steamVent'],
  cold: ['cabinet', 'shelf', 'crate', 'crate', 'wallFan'],
  foundry: ['pistonRig', 'gearPair', 'conveyor', 'barrel', 'generator'],
  overgrown: ['vines', 'vines', 'debris', 'brokenPanel', 'crate'],
  vaults: ['serverRack', 'cabinet', 'shelf', 'desk', 'clipboard'],
  generator: ['generator', 'relayPylon', 'gearPair', 'controlPanel', 'wallFan'],
  sunken: ['puddle', 'debris', 'brokenPanel', 'barrel', 'hangingWires'],
  shaft: ['ladder', 'liftTube', 'controlPanel', 'crate', 'beacon'],
  salt: ['debris', 'barrel', 'crate', 'beacon', 'hangingWires'],
};
// Underground model library (src/library.js, 'lib:' decor): per area, the machines and furniture that
// stand against the walls, what is fixed to the walls, and what hangs from the ceiling.
// Floor items: [name, length along the wall, depth from the wall, height]
const LIBPAL = {
  flooded: { floor: [['pressure_tank', 2.2, 2.2, 5.1], ['pump_manifold', 4, 1.3, 1.7], ['storage_container', 1.25, 0.9, 0.95], ['transformer', 2.4, 1.9, 2.3]], wall: ['junction_box', 'red_warning_light', 'wall_mounted_lamp'], ceil: ['industrial_hanging_light', 'broken_light_fixture'], ground: ['puddle_leak'] },
  cold: { floor: [['specimen_tank', 1.5, 1.5, 3.2], ['shelf_unit', 1.8, 0.5, 2.0], ['filing_cabinet', 0.5, 0.7, 1.35], ['storage_container', 1.25, 0.9, 0.95]], wall: ['wall_clock', 'junction_box', 'speaker'], ceil: ['fluorescent_ceiling_light', 'fluorescent_ceiling_light'] },
  foundry: { floor: [['generator', 4.7, 1.6, 2.7], ['hydraulic_piston', 1.6, 1.2, 3.2], ['flywheel', 1.4, 2.4, 2.7], ['electric_motor', 1.6, 0.8, 0.9], ['conveyor', 4.1, 1.4, 1.1]], wall: ['breaker_panel', 'red_warning_light', 'junction_box'], ceil: ['industrial_lighting_housing', 'industrial_hanging_light'] },
  overgrown: { floor: [['debris_pile', 2.6, 2.4, 1.2], ['boulder_set', 2.8, 3.7, 1.3], ['shelf_unit', 1.8, 0.5, 2.0], ['storage_container', 1.25, 0.9, 0.95]], wall: ['wall_mounted_lamp', 'wall_poster'], ceil: ['broken_light_fixture', 'vines_hanging'] },
  vaults: { floor: [['old_computer', 1.0, 0.75, 2.0], ['filing_cabinet', 0.5, 0.7, 1.35], ['filing_boxes', 1.5, 0.9, 1.0], ['shelf_unit', 1.8, 0.5, 2.0], ['old_desk', 1.6, 0.8, 0.8]], wall: ['wall_clock', 'wall_poster', 'speaker'], ceil: ['fluorescent_ceiling_light', 'broken_light_fixture'] },
  generator: { floor: [['transformer', 2.4, 1.9, 2.3], ['generator', 4.7, 1.6, 2.7], ['control_panel_industrial', 1.8, 0.8, 1.6], ['electric_motor', 1.6, 0.8, 0.9]], wall: ['breaker_panel', 'junction_box', 'red_warning_light'], ceil: ['industrial_lighting_housing', 'industrial_lighting_housing'] },
  sunken: { floor: [['ore_cart', 2.0, 1.5, 1.4], ['debris_pile', 2.6, 2.4, 1.2], ['salt_formations', 2.7, 2.0, 1.8], ['boulder_set', 2.8, 3.7, 1.3]], wall: ['wall_mounted_lamp', 'red_warning_light'], ceil: ['industrial_hanging_light', 'stalactite_cluster'] },
  shaft: { floor: [['storage_container', 1.25, 0.9, 0.95], ['control_panel_industrial', 1.8, 0.8, 1.6], ['freight_cart', 3.5, 1.5, 1.6], ['transport_capsule', 1.7, 0.8, 0.8]], wall: ['junction_box', 'security_camera', 'red_warning_light'], ceil: ['industrial_lighting_housing', 'industrial_hanging_light'] },
  salt: { floor: [['salt_formations', 2.7, 2.0, 1.8], ['ore_cart', 2.0, 1.5, 1.4], ['boulder_set', 2.8, 3.7, 1.3], ['debris_pile', 2.6, 2.4, 1.2], ['storage_container', 1.25, 0.9, 0.95]], wall: ['wall_mounted_lamp', 'junction_box', 'red_warning_light'], ceil: ['stalactite_cluster', 'industrial_hanging_light', 'stalactite_cluster'] },
};
// every [x, y, z] point and box an op places (for keeping library props clear of the puzzle)
function opShapes(ops) {
  const pts = [], boxes = [];
  const walk = (v) => { if (!Array.isArray(v)) return; if (v.length === 3 && v.every(n => typeof n === 'number')) pts.push(v); else v.forEach(walk); };
  for (const o of ops) {
    if (o[0] === 'decor' && o[1] === 'pillar') { pts.push([o[2][0], 1, o[2][2]]); continue; }   // full-height columns
    if (o[0] === 'box' && o[3] !== 'floor') boxes.push([o[1], o[2]]);
    else if (o[0] === 'pit' || (o[0] === 'box' && o[3] === 'floor')) continue;
    else walk(o.slice(1));
    if (o[0] === 'tube') for (const p of o[1]) pts.push(p);
  }
  return { pts, boxes };
}
// where the floor is solid at y = 0 across the room: [dA, dB] depth ranges
function floorRanges(ops, z0) {
  return ops.filter(o => o[0] === 'box' && o[3] === 'floor' && o[2][1] === 0).map(o => [z0 - o[2][2], z0 - o[1][2]]);
}
function libDress(z0, L, w, h, seed, key, cellOps) {
  const P = LIBPAL[key]; if (!P) return [];
  const r = (k) => ((Math.sin(seed * 53.1 + k * 17.9) + 1) / 2), pick = (a, k) => a[Math.floor(r(k) * a.length) % a.length];
  const { pts, boxes } = opShapes(cellOps), floors = floorRanges(cellOps, z0), ops = [];
  // is the volume x0..x1, y0..y1, depth dA..dB (with a margin) clear of every puzzle point and box?
  const clear = (x0, x1, y0, y1, dA, dB, m = 0.6) => {
    const zA = z0 - dB - m, zB = z0 - dA + m;
    if (pts.some(([x, y, z]) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m && z > zA && z < zB)) return false;
    return !boxes.some(([a, b]) => a[0] < x1 + m && b[0] > x0 - m && a[1] < y1 && b[1] > y0 && a[2] < zB && b[2] > zA);
  };
  const onFloor = (dA, dB) => floors.some(([a, b]) => a <= dA - 0.2 && b >= dB + 0.2);
  // floor machines: against the east wall near the entrance, and in both corners at the far end
  const slots = [['e', 0.6], ['w', L - 0.6], ['e', L - 0.6]];
  let k = 20;
  const used = new Set();
  for (const [side, d0] of slots) {
    // start from a random palette entry and take the first one that fits here (each once per cell)
    const i0 = Math.floor(r(k++) * P.floor.length);
    for (let j = 0; j < P.floor.length; j++) {
      const [name, len, dep, ht] = P.floor[(i0 + j) % P.floor.length];
      if (used.has(name)) continue;
      const far = d0 > L / 2, dA = far ? d0 - len : d0, dB = far ? d0 : d0 + len;
      const x0 = side === 'e' ? w - 0.15 - dep : -w + 0.15, x1 = x0 + dep;
      if (dB > L - 0.3 || dA < 0.3 || dep > w - 2.4 || ht > h - 1.5 || !onFloor(dA, dB) || !clear(x0, x1, 0, ht, dA, dB)) continue;
      ops.push(['decor', 'lib:' + name, [(x0 + x1) / 2, 0, z0 - (dA + dB) / 2], side === 'e' ? -PI / 2 : PI / 2]);
      used.add(name); break;
    }
  }
  // fixed to the west wall, high enough to be clear of the notices at 1.8 m
  for (const [i, d] of [[0, L * 0.45], [1, L * 0.8]]) {
    const name = pick(P.wall, 40 + i);
    if (d > 1 && d < L - 1 && clear(-w, -w + 0.8, 2.6, 4.2, d - 0.5, d + 0.5)) ops.push(['decor', 'lib:' + name, [-w + 0.02, 3.2, z0 - d], PI / 2, { collide: false }]);
  }
  // hanging from the ceiling
  for (const [i, d] of [[0, L * 0.3], [1, L * 0.7]]) {
    const name = pick(P.ceil, 60 + i), x = (i ? 1 : -1) * w * 0.45;
    if (clear(x - 0.8, x + 0.8, h - 2.2, h, d - 0.8, d + 0.8, 0.4)) ops.push(['decor', 'lib:' + name, [x, h, z0 - d], r(70 + i) * PI, { collide: false }]);
  }
  if (P.ground) { const d = 0.6 + r(80) * 2.4; if (onFloor(d - 1, d + 1) && clear(-1.4, 1.4, 0, 0.3, d - 1, d + 1, 0.2)) ops.push(['decor', 'lib:' + P.ground[0], [0, 0, z0 - d], r(81) * PI, { collide: false }]); }
  return ops;
}
function dress(z0, L, w, h, seed, pal, door, cellOps = []) {
  const r = (k) => ((Math.sin(seed * 91.7 + k * 37.3) + 1) / 2);
  const zc = z0 - L / 2, ops = [
    ['light', [0, h - 1, zc], 0xd6f0e0, 18, Math.max(16, L)],
    ['lamp', 0, h, zc, 3, 0.6],
    ['decor', 'lightStrip', [-w * 0.45, h - 0.05, z0 - L * 0.3], 0], ['decor', 'lightStrip', [w * 0.45, h - 0.05, z0 - L * 0.75], PI / 2],
    ['decor', 'pipeBundle', [-w + 0.3, h - 0.8, zc], PI / 2, { args: [Math.max(4, Math.floor(L - 2))] }],
    ['decor', 'pipe', [w - 0.25, h - 1.4, zc], PI / 2, { args: [Math.max(4, Math.floor(L - 2)), 0.14, 'copper'] }],
    ['decor', 'cableRun', [-w * 0.3, h - 0.3, z0 - L * (0.3 + r(1) * 0.4)], 0, { args: [w * 1.2, 0.9] }],
    ['decor', 'hangingWires', [w * (r(2) - 0.5), h, z0 - L * (0.2 + r(3) * 0.5)], r(4) * 3],
    ['decor', 'vines', [-w + 0.1, h, z0 - L * (0.2 + r(5) * 0.3)], PI / 2],
    ['decor', 'ventGrille', [-w + 0.05, 2.6, z0 - L * 0.6], PI / 2],
    ['decor', 'brokenCeiling', [w * 0.35, h, z0 - L * (0.35 + r(9) * 0.3)], r(10) * 3],
  ];
  // columns along the side walls and beams across the ceiling
  for (let d = 2.5; d < L - 1.5; d += 6) {
    ops.push(['decor', 'pillar', [-w + 0.28, -9, z0 - d], 0, { args: [h + 9] }], ['decor', 'pillar', [w - 0.28, -9, z0 - d], 0, { args: [h + 9] }]);
    ops.push(['decor', 'ibeam', [0, h - 0.3, z0 - d], 0, { args: [2 * w] }]);
  }
  // library machines and furniture for this area (libDress); where none fits, the two lighter
  // procedural palette props against the walls (visual only, clear of the walking line at x = 0)
  const key = Object.keys(PALETTE).find(k => PALETTE[k] === pal);
  const lib = libDress(z0, L, w, h, seed, key, [...cellOps, ...ops]);
  ops.push(...lib);
  if (!lib.some(o => o[1].startsWith('lib:') && o[2][1] === 0 && !o[4])) {
    const a = pal[Math.floor(r(11) * pal.length)], b = pal[Math.floor(r(12) * pal.length)];
    if (!['puddle', 'vines', 'hangingWires', 'debris'].includes(a)) ops.push(['decor', a, [-w + 0.9, 0, z0 - 1.2], PI / 2]);
    else ops.push(['decor', a, [-w + 1.2, a === 'vines' || a === 'hangingWires' ? h : 0, z0 - 1.5], PI / 2]);
    if (!['puddle', 'vines', 'hangingWires', 'debris'].includes(b)) ops.push(['decor', b, [w - 0.9, 0, z0 - 1.4], -PI / 2]);
    else ops.push(['decor', b, [w - 1.2, b === 'vines' || b === 'hangingWires' ? h : 0, z0 - 1.6], -PI / 2]);
  }
  if (door) ops.push(['decor', 'warnLight', [-1.9, 3.1, z0 - L + 0.15], 0], ['decor', 'hazardStrip', [0, 0, z0 - L + 0.5], 0, { args: [Math.min(2 * w, 12)] }]);
  return ops;
}

// ---------------------------------------------------------------- cells
// Each returns { L, ops, req } for a cell whose south wall is at z0. Depths (d) count north from z0.
const floorBox = (w, z0, dA, dB) => ['box', [-w - T, -9, z0 - dB], [w + T, 0, z0 - dA], 'floor'];
const pitAt = (w, z0, dA, dB) => ['pit', [-w, w], [z0 - dB, z0 - dA], -8];
const CELLS = {
  plate(c, w, z0, sig) {
    const L = c.L || 14, cube = c.cube || [-3, 4], btn = c.btn || [3, L - 3];
    return { L, req: [sig], ops: [floorBox(w, z0, 0, L), ['cube', [cube[0], 0.4, z0 - cube[1]]], ['button', [btn[0], 0, z0 - btn[1]], sig],
      ...(c.wall ? [['box', [-w, 0, z0 - c.wall - 0.4], [c.wall2 ?? 1.5, 2.2, z0 - c.wall], 'metal']] : []),
      ['notice', [-w + 0.01, 1.8, z0 - 2], PI / 2, ['DOOR CONTROL', 'WEIGHT PLATE', '', '']]] };
  },
  pair(c, w, z0, sig) {
    const L = c.L || 16;
    return { L, req: [sig + 'a', sig + 'b'], ops: [floorBox(w, z0, 0, L),
      ['cube', [-4, 0.4, z0 - 3]], ['cube', [4, 0.4, z0 - 5]],
      ['button', [-3, 0, z0 - (L - 3)], sig + 'a'], ['button', [3, 0, z0 - (L - 3)], sig + 'b'],
      ['notice', [-w + 0.01, 1.8, z0 - 2], PI / 2, ['TWO PLATE', 'INTERLOCK', '', '']]] };
  },
  // a block wall across the cell, H high: pale panel low on the east wall, another high on the west
  // wall above the block; step in low, come out on top, walk off the far side
  climb(c, w, z0, sig, h) {
    const L = c.L || 18, H = c.H || 4;
    const ops = [floorBox(w, z0, 0, L), ['box', [-w, 0, z0 - 13], [w, H, z0 - 6], 'metal'],
      ['box', [w - 0.1, 0, z0 - 4.5], [w, 3, z0 - 1.5], 'white'],
      ['box', [-w, H + 0.3, z0 - 10.5], [-w + 0.1, Math.min(h - 0.2, H + 4), z0 - 7.5], 'white'],
      ['decor', 'railing', [0, H, z0 - 6.1], 0, { args: [Math.floor(w)] }]];
    let req = [];
    if (c.carry) { ops.push(['cube', [-2, H + 0.4, z0 - 9.5]], ['button', [3, 0, z0 - (L - 2.5)], sig]); req = [sig]; }
    return { L, req, H, ops };
  },
  steam(c, w, z0, sig, h) {
    const L = c.L || 16, top = Math.min(h - 0.5, 6), ops = [floorBox(w, z0, 0, L)];
    for (const [d, period, phase, on] of c.jets) ops.push(['steam', [-w, 0, z0 - d - 1], [w, top, z0 - d + 1], { period, phase, on }]);
    if (c.valve) {
      ops.push(['steam', [-w, 0, z0 - c.valve - 1], [w, top, z0 - c.valve + 1], { on: 1, off: sig + 'v' }]);
      ops.push(['switch', [-3, 0, z0 - (c.valve - 2)], sig + 'v', { toggle: true, yaw: 0 }]);
      ops.push(['notice', [-w + 0.01, 1.8, z0 - (c.valve - 2)], PI / 2, ['LINE VALVE', 'CLOSE BEFORE', 'ENTERING', '']]);
    }
    for (const [d] of c.jets) ops.push(['decor', 'steamVent', [-w + 0.6, 0, z0 - d], PI / 2], ['decor', 'steamVent', [w - 0.6, 0, z0 - d], -PI / 2]);
    return { L, req: [], ops };
  },
  crush(c, w, z0) {
    const L = c.L || 14, ops = [floorBox(w, z0, 0, L)];
    for (const [d, period, phase] of c.cr) ops.push(['crusher', [-w, 0, z0 - d - 1], [w, 4.6, z0 - d + 1], { period, phase, height: 1.2 }],
      ['decor', 'hazardStrip', [0, 0, z0 - d + 1.2], 0, { args: [Math.min(2 * w, 12)] }]);
    return { L, req: [], ops };
  },
  // emitter low on the west wall (off until the switch north of the beam), receiver on the north
  // wall east of the door, the redirection cube by the east wall
  laser(c, w, z0, sig) {
    const L = c.L || 16, da = c.da || 6, rx = 3.5;
    return { L, req: [sig + 'L'], da, rx, ops: [floorBox(w, z0, 0, L),
      ['laser', [-w + 0.35, 0.35, z0 - da], [1, 0, 0], { requires: sig + 'p' }],
      ['receiver', [rx, 0.35, z0 - L + 0.4], [0, 0, 1], sig],
      ['logic', { op: 'latch', inputs: [sig], output: sig + 'L' }],
      ['cube', [w - 1.5, 0.4, z0 - 2.5], { type: 'redirect' }],
      ['switch', [-3, 0, z0 - (da + 4)], sig + 'p', { toggle: true, yaw: 0 }],
      ['notice', [-w + 0.01, 1.8, z0 - da + 1.6], PI / 2, ['OPTICS', 'BEAM ACTIVE', 'WHEN LIT', '']]] };
  },
  bridge(c, w, z0, sig) {
    const L = c.L || 17, p0 = 4, p1 = L - 5;
    return { L, req: [], ops: [floorBox(w, z0, 0, p0), pitAt(w, z0, p0, p1), floorBox(w, z0, p1, L),
      ['socket', [-3, 0, z0 - 2], sig], ['cube', [3, 0.4, z0 - 1.6], { type: 'cell' }],
      ['bridge', [0, 0.02, z0 - p0 + 0.1], [0, 0, -1], [0, 1, 0], { requires: sig }],
      ['notice', [-w + 0.01, 1.8, z0 - 2], PI / 2, ['PROJECTOR', 'POWER CELL', 'REQUIRED', '']]] };
  },
  tube(c, w, z0, sig, h) {
    const L = c.L || (c.wall ? 16 : 18), p0 = 4, p1 = c.wall ? 10 : L - 6, mx = c.mx ?? -3, top = Math.min(h - 1.5, 6.5);
    // over a coolant pit, or (wall) through a solid bulkhead that fills the cell
    const ops = c.wall ? [floorBox(w, z0, 0, L), ['box', [-w, 0, z0 - 9], [w, h, z0 - 8], 'metal']]
      : [floorBox(w, z0, 0, p0), pitAt(w, z0, p0, p1), floorBox(w, z0, p1, L)];
    ops.push(
      ['tube', [[mx, 0.95, z0 - 1.5], [mx, 0.95, z0 - 3], [mx, top, z0 - 3], [mx, top, z0 - (p1 + 1)], [mx, 2, z0 - (p1 + 1)], [mx, 2, z0 - (p1 + 2.5)]], { ring: c.ring, ...(c.power ? { requires: sig } : {}) }]);
    if (c.power) ops.push(['switch', [3, 0, z0 - 2.5], sig, { toggle: true, yaw: 0 }]);
    return { L, req: [], mx, p1, ops };
  },
  lift(c, w, z0, sig) {
    const L = c.L || 20, p0 = 4, p1 = L - 4;
    return { L, req: [], ops: [floorBox(w, z0, 0, p0), pitAt(w, z0, p0, p1), floorBox(w, z0, p1, L),
      ['platform', { points: [[0, -0.14, z0 - p0 - 1.6], [0, -0.14, z0 - p1 + 1.6]], size: [3, 0.3, 3], speed: c.speed || 2.6, wait: c.wait || 1.4, requires: sig }],
      ['switch', [-3, 0, z0 - 2.5], sig, { toggle: true, yaw: 0 }],
      ['decor', 'callPanel', [2.3, 0, z0 - p0 + 0.3], 0]] };
  },
  crumble(c, w, z0) {
    const n = c.n || 3, L = c.L || 4 + n * 2 + 4, p0 = 4, p1 = p0 + n * 2, ops = [floorBox(w, z0, 0, p0), pitAt(w, z0, p0, p1), floorBox(w, z0, p1, L)];
    for (let i = 0; i < n; i++) ops.push(['fallingFloor', [-1.5, -0.3, z0 - p0 - 2 * i - 2], [1.5, 0, z0 - p0 - 2 * i], { delay: c.delay || 0.8 }]);
    return { L, req: [], p1, ops };
  },
  // SALT MINE: an ore cart on a trestle track across a chasm; it runs only while the plate at the
  // loading bay holds a cube, so the cube goes on the plate first and then you ride
  cart(c, w, z0, sig) {
    const p0 = 7, L = c.L || 26, p1 = L - 5, y = -0.14;
    const ops = [floorBox(w, z0, 0, p0), pitAt(w, z0, p0, p1), floorBox(w, z0, p1, L),
      ['platform', { points: [[0, y, z0 - p0 - 1.7], [0, y, z0 - p1 + 1.7]], size: [2.4, 0.3, 3.2], speed: c.speed || 3, wait: c.wait || 1.6, requires: sig, look: 'cart' }],
      ['cube', [-3, 0.4, z0 - 2]], ['button', [3, 0, z0 - 4.5], sig],
      ['notice', [-w + 0.01, 1.8, z0 - 3], PI / 2, ['ORE LINE ' + (c.no || 3), 'CART RUNS WHILE', 'BAY PLATE IS', 'LOADED']]];
    // the track: rail sections on timber trestles down into the chasm
    for (let d = p0; d < p1 - 0.5; d += 4.2) {
      ops.push(['decor', 'lib:mine_track', [0, -0.95, z0 - Math.min(d + 2.1, p1 - 2.1)], 0, { collide: false }]);
      ops.push(['decor', 'lib:mine_support', [0, -4.51, z0 - Math.min(d + 2.1, p1 - 2.1)], 0, { collide: false }]);
    }
    return { L, req: [], p0, p1, ops };
  },
  // SALT MINE: brittle salt ledges, staggered left and right over a chasm; each gives way under you
  ledges(c, w, z0) {
    const n = c.n || 5, p0 = 4, p1 = p0 + n * 2, L = c.L || p1 + 4, ops = [floorBox(w, z0, 0, p0), pitAt(w, z0, p0, p1), floorBox(w, z0, p1, L)];
    const xs = [];
    for (let i = 0; i < n; i++) {
      const x = (i % 2 ? 1 : -1) * (c.off ?? 1.0); xs.push(x);
      ops.push(['fallingFloor', [x - 1.25, -0.3, z0 - p0 - 2 * i - 2], [x + 1.25, 0, z0 - p0 - 2 * i], { delay: c.delay || 0.75 }]);
    }
    ops.push(['decor', 'lib:salt_formations', [-w + 1.6, -8, z0 - (p0 + p1) / 2], 0.6, { collide: false }],
      ['decor', 'lib:rock_pillar', [w - 2.3, -8, z0 - p0 - 3], 1.2, { collide: false }]);
    return { L, req: [], p0, p1, xs, ops };
  },
  // SALT MINE: a hoist cage up a sheer salt face; switch the winder on, ride up, cross the top, drop down
  hoist(c, w, z0, sig, h) {
    const L = c.L || 18, H = c.H || 4.5, d = 4.2;
    const ops = [floorBox(w, z0, 0, L), ['box', [-w, 0, z0 - 13], [w, H, z0 - 6], 'metal'],
      ['platform', { points: [[0, -0.14, z0 - d], [0, H - 0.15, z0 - d]], size: [3, 0.3, 3], speed: c.speed || 1.6, wait: c.wait || 1.6, requires: sig, look: 'cage', cable: Math.max(1, h - 2.6) }],
      ['switch', [-3.5, 0, z0 - 2], sig, { toggle: true, yaw: 0 }],
      ['notice', [-w + 0.01, 1.8, z0 - 3.2], PI / 2, ['HOIST ' + (c.no || 2), 'WINDER SWITCH', 'RIDE TO TOP', 'STAND CLEAR']]];
    let req = [];
    if (c.carry) { ops.push(['cube', [-2.4, 0.4, z0 - 1.5]], ['button', [3, 0, z0 - (L - 2.5)], sig + 'b']); req = [sig + 'b']; }
    return { L, req, H, d, ops };
  },
  cargo(c, w, z0, sig, h) {
    const L = c.L || 16, top = Math.min(h - 1.5, 7);
    return { L, req: [], ops: [floorBox(w, z0, 0, L),
      // the sorting wall: a door that only the plate behind it opens
      ['box', [-w, 0, z0 - 9.5], [-1.2, h, z0 - 9]], ['box', [1.2, 0, z0 - 9.5], [w, h, z0 - 9]], ['box', [-1.2, 3, z0 - 9.5], [1.2, h, z0 - 9]],
      ['door', [0, 0, z0 - 9.25], { axis: 'x', requires: [sig] }],
      ['button', [3, 0, z0 - 12], sig],
      ['tube', [[5, 0.5, z0 - 5], [5, 0.5, z0 - 6.5], [5, top, z0 - 6.5], [5, top, z0 - 12], [3, top, z0 - 12], [3, 2.2, z0 - 12]], { cargo: true, speed: 12, exitSpeed: 1 }],
      ['cube', [-3, 0.4, z0 - 3]],
      ['notice', [-w + 0.01, 1.8, z0 - 4], PI / 2, ['CARGO POST', 'CUBES ONLY', '', '']]] };
  },
  // SUCTION LINES: a passenger tube lifts you onto a high gallery over a pit; the switch up there powers a
  // second tube that carries you over the rest of the pit. Fall off the gallery and it is a long way down.
  suction(c, w, z0, sig, h) {
    const L = c.L || 22, H = c.H || 4.5, p0 = 4, p1 = L - 5, mx = -3, top = Math.min(h - 1.2, H + 3.5);
    const ops = [floorBox(w, z0, 0, p0), pitAt(w, z0, p0, p1), floorBox(w, z0, p1, L),
      ['box', [-w, H - 0.4, z0 - 12], [0.5, H, z0 - 4.6], 'floor'],
      ['decor', 'railing', [0.4, H, z0 - 8.3], PI / 2, { args: [3] }],
      ['tube', [[mx, 0.95, z0 - 1.5], [mx, 0.95, z0 - 3], [mx, top, z0 - 3], [mx, top, z0 - 5.5], [mx, H + 1.4, z0 - 5.5], [mx, H + 1.4, z0 - 6.8]], { ring: c.ring }],
      ['switch', [-5.5, H, z0 - 9], sig, { toggle: true, yaw: 0 }],
      ['tube', [[mx, H + 0.95, z0 - 10], [mx, H + 0.95, z0 - 11.5], [mx, top, z0 - 11.5], [mx, top, z0 - (p1 + 1)], [mx, 2, z0 - (p1 + 1)], [mx, 2, z0 - (p1 + 2.5)]], { ring: c.ring, requires: sig }],
      ['notice', [-w + 0.01, H + 1.8, z0 - 8], PI / 2, ['GALLERY LINE', 'SWITCH ON', 'BEFORE BOARDING', '']]];
    for (let d = 6; d <= 11; d += 5) ops.push(['decor', 'pillar', [-w + 1.2, -9, z0 - d], 0, { args: [H + 8.6] }]);
    return { L, req: [], mx, H, p0, p1, ops };
  },
  // SUCTION LINES: the passenger tube through the bulkhead runs only while the plate in the sealed glass
  // booth holds a cube, and the only way into the booth is the cargo tube
  relay(c, w, z0, sig, h) {
    const L = c.L || 18, top = Math.min(h - 1.5, 6.5), mx = -2, gx = [1.4, 4.6], gz = [5.8, 8.6], gh = 3.2;
    return { L, req: [], mx, ops: [floorBox(w, z0, 0, L), ['box', [-w, 0, z0 - 10], [w, h, z0 - 9], 'metal'],
      ['button', [3, 0, z0 - 7.2], sig],
      ['box', [gx[0], 0, z0 - gz[1]], [gx[0] + 0.2, gh, z0 - gz[0]], 'glass'], ['box', [gx[1] - 0.2, 0, z0 - gz[1]], [gx[1], gh, z0 - gz[0]], 'glass'],
      ['box', [gx[0], 0, z0 - gz[0] - 0.2], [gx[1], gh, z0 - gz[0]], 'glass'], ['box', [gx[0], 0, z0 - gz[1]], [gx[1], gh, z0 - gz[1] + 0.2], 'glass'],
      ['box', [gx[0], gh, z0 - gz[1]], [gx[1], gh + 0.2, z0 - gz[0]], 'glass'],
      ['tube', [[-5, 0.5, z0 - 4], [-5, 0.5, z0 - 5.5], [-5, top, z0 - 5.5], [3, top, z0 - 5.5], [3, top, z0 - 7.2], [3, 1.6, z0 - 7.2]], { cargo: true, speed: 12, exitSpeed: 1 }],
      ['tube', [[mx, 0.95, z0 - 1.5], [mx, 0.95, z0 - 3], [mx, top, z0 - 3], [mx, top, z0 - 11], [mx, 2, z0 - 11], [mx, 2, z0 - 12.5]], { ring: c.ring, requires: sig }],
      ['cube', [4.5, 0.4, z0 - 2.5]],
      ['notice', [-w + 0.01, 1.8, z0 - 4], PI / 2, ['RELAY BOOTH', 'POST A CUBE', 'TO RUN THE LINE', '']]] };
  },
  timed(c, w, z0, sig) {
    const L = c.L || 20;
    const dur = ((L + 1) / 7.6 + 0.9) / 0.7;   // a flat-out sprint on Very Hard (timers x0.7), with under a second to spare
    return { L, req: [sig], ops: [floorBox(w, z0, 0, L), ['switch', [-3, 0, z0 - 2], sig, { duration: +dur.toFixed(1), yaw: 0 }],
      ['notice', [-w + 0.01, 1.8, z0 - 2], PI / 2, ['DOOR TIMER', 'RUN', '', '']]] };
  },
};

// ---------------------------------------------------------------- level assembly
// ---------------------------------------------------------------- challenge
// Every level is hardened on top of its hand-written room list:
//  - tighter timing in every room: steam lines and presses cycle faster and vent longer, shuttles,
//    carts and hoists wait less, timed doors leave almost nothing to spare
//  - extra rooms before the last room (two in chapters 5-7, three in 8-10, four in 11-13), drawn from
//    staggered press lines, three-jet steam runs, long collapsing walkways, long timed sprints, a cube carried
//    down off a portal-climb wall, two-cube plate pairs, laser routing and long shuttle crossings
// Every level is still played start to finish by tests/solve_abandoned.cjs on Very Hard.
const HARD_ROOMS = [
  ['crush', { cr: [[3, 2.4, 0], [7, 2.4, 0.33], [11, 2.4, 0.66]], L: 14 }],
  ['steam', { jets: [[3, 2.0, 0, 0.55], [7, 2.0, 0.33, 0.55], [11, 2.0, 0.66, 0.55]], L: 14 }],
  ['ledges', { n: 7, delay: 0.65 }],
  ['timed', { L: 24 }],
  ['crumble', { n: 6, delay: 0.65 }],
  ['steam', { jets: [[3, 2.2, 0, 0.55], [6.5, 2.2, 0.5, 0.55]], valve: 11.5, L: 15 }],
  ['crush', { cr: [[3, 2.6, 0], [7, 2.6, 0.5], [11, 2.6, 0], [15, 2.6, 0.5]], L: 18 }],
  ['climb', { carry: true }],
  ['pair', { L: 16 }],
  ['laser', { L: 18 }],
  ['lift', { L: 26, speed: 3, wait: 1.0 }],
];
function harden([type, c = {}]) {
  c = { ...c };
  if (type === 'steam') c.jets = c.jets.map(([d, period, phase, on]) => [d, +(period * 0.85).toFixed(2), phase, Math.min(0.6, on + 0.05)]);
  if (type === 'crush') c.cr = c.cr.map(([d, period, phase]) => [d, +(period * 0.85).toFixed(2), phase]);
  if (type === 'lift' || type === 'cart' || type === 'hoist') { c.wait = Math.max(1.0, (c.wait || (type === 'cart' || type === 'hoist' ? 1.6 : 1.4)) * 0.75); c.speed = (c.speed || (type === 'hoist' ? 1.6 : type === 'cart' ? 3 : 2.6)) * 1.15; }
  if (type === 'crumble') c.delay = Math.max(0.6, (c.delay || 0.8) * 0.85);
  return [type, c];
}
function challenge(cells, seed, extraRooms, banned = []) {
  const tier = Math.floor((seed - 1) / 8), extra = extraRooms ?? (tier < 3 ? 2 : tier < 6 ? 3 : 4);
  const out = cells.map(harden), add = [], pool = HARD_ROOMS.filter(r => !banned.includes(r[0]));
  for (let j = 0, k = seed * 5; add.length < extra; j++, k += 3) {
    const r = pool[k % pool.length];
    if (add.some(a => a === r) || (j < 20 && out[out.length - 2]?.[0] === r[0] && !add.length)) continue;
    add.push(r);
  }
  out.splice(out.length - 1, 0, ...add.map(([t, c]) => [t, { ...c }]));
  return out;
}

let LEVEL_SEED = 1;
function level(name, { w: W0 = 7, h: H0 = 9, cells: given, pal, say, down = true, seed: fixedSeed, extra, banned }) {
  const seed = fixedSeed ?? LEVEL_SEED++;
  const cells = challenge(given, seed, extra, banned);
  const ops = [['arrival', 0, 0, 4, 7], ['sign', [-1.9, 1.7, 3.99], 0]];
  const meta = [];
  let z0 = 4, pw = W0, ph = H0;
  cells.forEach(([type, c = {}], i) => {
    const sig = `ab${seed}_${i}`, w = c.rw || W0, h = c.rh || H0;
    const cell = CELLS[type](c, w, z0, sig, h);
    const last = i === cells.length - 1, zN = z0 - cell.L;
    // a room bigger than the one before it closes the step in size with a wall ring round the opening
    const ring = i > 0 && (w > pw || h > ph) ? [{ c: 0, w: 2 * (Math.min(w, pw) + T), y0: -9, y1: ph + T }] : null;
    ops.push(['hall', { x: [-w, w], y: [-9, h], z: [zN, z0], floor: null, s: i === 0 || ring ? 'metal' : null,
      gaps: { s: i === 0 ? [{ c: 0, w: 3.2, y0: 0, y1: 3.4 }] : ring || [], n: [{ c: 0, w: 2.4, y0: 0, y1: 3 }] } }]);
    ops.push(...cell.ops);
    if (cell.req.length) ops.push(['door', [0, 0, zN - 0.25], { axis: 'x', requires: cell.req }]);
    ops.push(...dress(z0, cell.L, w, h, seed * 7 + i, pal, cell.req.length > 0, cell.ops));
    if (i > 0) ops.push(['checkpoint', [-1.2, 0, z0 - 1.6], [1.2, 3, z0 + 0.2], { pos: [0, 0, z0 - 1], yaw: 0 }]);
    meta.push({ type, z0, sig, w, h, ...c, ...cell, ops: undefined });
    z0 = zN - T; pw = w; ph = h;
    if (last) ops.push(['departure', 0, 0, zN, 7, { exit: { down } }]);
  });
  const key = `ab_${seed}`;
  ops.push(['say', [-W0, 0, 0], [W0, 5, 11], key]);
  ops.push(['ambient', 'rumble', [W0 + 6, 2, -10], 0.3, 30], ['ambient', 'drip', [-W0 + 1, H0 - 1, -6], 0.08, 10]);
  LINES_OUT[key] = say;
  return { name, theme: undefined, companion: false, wren: true, cells: meta, end: z0 + T, ops };
}
export const LINES_OUT = {};

// ---------------------------------------------------------------- the chapters
const W = (t) => ['wren', t], D = (t) => ['directorate', t], H = (t) => ['hale', t];
const ch = (theme, list) => list.map(l => Object.assign(l, { theme }));

// CHAPTER 5 · THE FLOODED GALLERIES: water came in through the old pump rooms; steam lines and tubes
const flooded = ch('flooded', [
  level('Wet Intake', { pal: PALETTE.flooded, cells: [['plate', {}], ['steam', { jets: [[5, 2.8, 0, 0.45]], L: 10 }]],
    say: [W('Below the underworks. The galleries flooded when the pumps stopped. Stay on the dry concrete.'), D('One plate, one door, one steam line. Start gently.')] }),
  level('Pump Room Nine', { pal: PALETTE.flooded, cells: [['tube', {}], ['plate', { cube: [3, 3], btn: [-3, 11] }]],
    say: [H('Pump room nine. If you are hearing this, the gallery is wet again. Use the tube over the sump.')] }),
  level('Overflow Channel', { pal: PALETTE.flooded, cells: [['bridge', {}], ['steam', { jets: [[4, 2.6, 0, 0.5], [9, 2.6, 0.5, 0.5]], L: 13 }]],
    say: [W('The overflow channel. The bridge projector needs a cell, and there is one by the socket.')] }),
  level('Silt Gallery', { pal: PALETTE.flooded, w: 8, cells: [['pair', {}], ['crumble', { n: 3 }]],
    say: [D('Two plates. Two cubes. The catwalk after it is held up by rust and habit.')] }),
  level('Sluice Gate', { pal: PALETTE.flooded, cells: [['climb', {}], ['timed', { L: 18 }]],
    say: [W('The sluice gate. Up over the wall with apertures, then a timed door. Run.')] }),
  level('Drowned Offices', { pal: PALETTE.flooded, cells: [['cargo', {}], ['steam', { jets: [[4, 2.4, 0, 0.5]], valve: 9, L: 12 }]],
    say: [H('Offices four through nine are under water. Post your cube through the cargo line, not by hand.')] }),
  level('Turbine Well', { pal: PALETTE.flooded, h: 10, cells: [['lift', {}], ['crush', { cr: [[5, 3.0, 0]], L: 10 }], ['plate', { cube: [-3, 3], btn: [3, 10] }]],
    say: [W('The turbine well. Shuttle across, under the press, then the plate.')] }),
  level('Floodgate Control', { pal: PALETTE.flooded, h: 10, cells: [['climb', { carry: true }], ['tube', { power: true }], ['steam', { jets: [[4, 2.2, 0, 0.5], [8, 2.2, 0.5, 0.5]], L: 12 }]],
    say: [D('Floodgate control. The cube is on top of the wall: bring it down. Then switch the tube on and ride it over the sump.'), W('The way down continues past the gates.')] }),
]);

// CHAPTER 6 · COLD STORAGE: the deep freezers; long rooms, presses and timed doors
const cold = ch('cold', [
  level('Freezer Lobby', { pal: PALETTE.cold, cells: [['timed', { L: 16 }], ['plate', {}]],
    say: [W('Cold storage. Most of the freezers failed decades ago. The doors still keep time.')] }),
  level('Sample Racks', { pal: PALETTE.cold, cells: [['laser', {}], ['crush', { cr: [[4, 3.2, 0], [9, 3.2, 0.5]], L: 13 }]],
    say: [D('A beam to the receiver, then the racking presses. They were for crushing ice. Mostly ice.')] }),
  level('Thaw Line', { pal: PALETTE.cold, cells: [['steam', { jets: [[4, 2.6, 0, 0.5], [8, 2.6, 0.33, 0.5], [12, 2.6, 0.66, 0.5]], L: 15 }], ['bridge', {}]],
    say: [H('Thaw line is live. Walk it between bursts. Do not touch the pipes. Do not lick the pipes.')] }),
  level('Cold Room Twelve', { pal: PALETTE.cold, w: 8, cells: [['pair', {}], ['timed', { L: 18 }]],
    say: [W('Two plates for the inner door, then a timer for the outer.')] }),
  level('Frost Shaft', { pal: PALETTE.cold, h: 10, cells: [['climb', { H: 4.5 }], ['lift', { speed: 3 }]],
    say: [D('Over the frost wall, then the shuttle over the shaft.')] }),
  level('Specimen Vault', { pal: PALETTE.cold, cells: [['cargo', {}], ['laser', {}]],
    say: [W('The vault door opens from the inside. Post the cube in, then bend the beam.')] }),
  level('Compressor Hall', { pal: PALETTE.cold, cells: [['crush', { cr: [[4, 2.8, 0], [8, 2.8, 0.45]], L: 12 }], ['crumble', { n: 4 }], ['plate', { cube: [3, 4] }]],
    say: [H('Compressor hall. Number two press runs fast. The catwalk past it is condemned. Use it anyway, I did.')] }),
  level('Deep Freeze', { pal: PALETTE.cold, h: 10, cells: [['tube', { power: true }], ['steam', { jets: [[4, 2.2, 0, 0.5]], valve: 9, L: 12 }], ['timed', { L: 20 }]],
    say: [D('The deep freeze. Tube, valve, timer.'), W('Then the foundry. You will feel it before you see it.')] }),
]);

// CHAPTER 7 · THE FOUNDRY: presses, steam and heat
const foundry = ch('foundry', [
  level('Slag Run', { pal: PALETTE.foundry, cells: [['crush', { cr: [[5, 3.2, 0]], L: 10 }], ['plate', {}]],
    say: [W('The foundry. They cast cube shells down here. The presses never got the order to stop.')] }),
  level('Casting Floor', { pal: PALETTE.foundry, cells: [['steam', { jets: [[4, 2.4, 0, 0.5], [8, 2.4, 0.5, 0.5]], L: 12 }], ['crush', { cr: [[4, 3.0, 0], [8, 3.0, 0.5]], L: 12 }]],
    say: [H('Casting floor. Steam first, presses second. You do the timing, the timing will not do you.')] }),
  level('Mould Store', { pal: PALETTE.foundry, w: 8, cells: [['pair', {}], ['bridge', {}]],
    say: [D('Two moulds, two plates. Then a bridge over the slag pit.')] }),
  level('Crucible Lift', { pal: PALETTE.foundry, h: 10, cells: [['lift', { speed: 2.4 }], ['climb', {}]],
    say: [W('Ride the crucible shuttle, then go up over the bund wall.')] }),
  level('Quench Tanks', { pal: PALETTE.foundry, cells: [['tube', {}], ['steam', { jets: [[4, 2.2, 0.2, 0.55]], valve: 9, L: 12 }], ['plate', { cube: [3, 3] }]],
    say: [H('Quench tanks. The main line will not stop unless you close it. So close it.')] }),
  level('Press Line', { pal: PALETTE.foundry, cells: [['crush', { cr: [[3, 2.6, 0], [7, 2.6, 0.3], [11, 2.6, 0.6]], L: 14 }], ['timed', { L: 16 }]],
    say: [D('Three presses in step with each other, not with you. Then a timed door.')] }),
  level('Pattern Shop', { pal: PALETTE.foundry, cells: [['laser', {}], ['cargo', {}]],
    say: [W('The pattern shop. Beam first, then post a cube through to the far plate.')] }),
  level('Blast Furnace', { pal: PALETTE.foundry, h: 10, cells: [['climb', { carry: true }], ['crush', { cr: [[4, 2.8, 0], [8, 2.8, 0.5]], L: 12 }], ['crumble', { n: 4, delay: 0.7 }]],
    say: [D('The furnace hall. Bring the cube down off the wall, pass the presses and run the catwalk.'), W('Past the furnace the old greenhouses start. They did not stay greenhouses.')] }),
]);

// CHAPTER 8 · THE OVERGROWTH: hydroponics gone wild; bridges, tubes and long falls
const overgrown = ch('overgrown', [
  level('Root Cellar', { pal: PALETTE.overgrown, cells: [['bridge', {}], ['plate', {}]],
    say: [W('The hydroponics wing. Something kept growing after the people left.')] }),
  level('Trellis Hall', { pal: PALETTE.overgrown, h: 10, cells: [['climb', { H: 4.5 }], ['steam', { jets: [[5, 2.6, 0, 0.5]], L: 10 }]],
    say: [H('Trellis hall. The irrigation line vents on a timer. The vines love it. You will not.')] }),
  level('Seed Bank', { pal: PALETTE.overgrown, cells: [['cargo', {}], ['crumble', { n: 3 }]],
    say: [D('The seed bank only accepts deliveries. Post the cube.')] }),
  level('Canopy Walk', { pal: PALETTE.overgrown, w: 8, cells: [['lift', {}], ['tube', {}]],
    say: [W('A shuttle, then a tube. Do not look down. The roots go a long way.')] }),
  level('Fungus Lab', { pal: PALETTE.overgrown, cells: [['laser', {}], ['steam', { jets: [[4, 2.4, 0, 0.5], [8, 2.4, 0.5, 0.5]], L: 12 }]],
    say: [D('The fungus lab. The beam still works. The fungus would like you to know it also still works.')] }),
  level('Greenhouse Four', { pal: PALETTE.overgrown, w: 8, cells: [['pair', {}], ['climb', {}]],
    say: [H('Greenhouse four. Two plates on the door. And the wall, because someone ordered a wall.')] }),
  level('Pollen Ducts', { pal: PALETTE.overgrown, cells: [['steam', { jets: [[4, 2.2, 0, 0.5]], valve: 9, L: 12 }], ['tube', { power: true }], ['plate', { cube: [-3, 3], btn: [3, 10] }]],
    say: [W('The pollen ducts. Close the line, power the tube, find the plate.')] }),
  level('The Wild Atrium', { pal: PALETTE.overgrown, h: 10, cells: [['crumble', { n: 4 }], ['bridge', {}], ['climb', { carry: true }]],
    say: [D('The atrium. Everything here wants to fall, grow or both.'), W('The records vaults are next. Hale kept his tapes there.')] }),
]);

// CHAPTER 9 · THE RECORDS VAULTS: lasers, sorting tubes and timed doors
const vaults = ch('vaults', [
  level('Index Room', { pal: PALETTE.vaults, cells: [['laser', {}], ['plate', {}]],
    say: [W('The records vaults. Every test ever run in the old facility, on paper, in order.')] }),
  level('Card Catalogue', { pal: PALETTE.vaults, cells: [['cargo', {}], ['timed', { L: 16 }]],
    say: [H('Catalogue room. Post your cube, wait for the plate, then run the gate.')] }),
  level('Microfilm Stacks', { pal: PALETTE.vaults, cells: [['crush', { cr: [[4, 3.0, 0], [9, 3.0, 0.5]], L: 13 }], ['laser', {}]],
    say: [D('The compactor shelves still close on anything between them. Then one beam.')] }),
  level('Sorting Office', { pal: PALETTE.vaults, cells: [['tube', {}], ['cargo', {}]],
    say: [W('The sorting office. You go by tube, the cube goes by post.')] }),
  level('Restricted Files', { pal: PALETTE.vaults, w: 8, cells: [['pair', {}], ['steam', { jets: [[4, 2.4, 0, 0.5], [8, 2.4, 0.5, 0.5]], L: 12 }]],
    say: [H('Restricted. Two keys, two plates. The fire suppression vents steam, which tells you how old it is.')] }),
  level('Archive Lift', { pal: PALETTE.vaults, h: 10, cells: [['lift', { speed: 3 }], ['laser', {}]],
    say: [D('Shuttle over the stacks, then the beam to the receiver.')] }),
  level('Shredder Hall', { pal: PALETTE.vaults, cells: [['crush', { cr: [[3, 2.6, 0], [7, 2.6, 0.5]], L: 10 }], ['crumble', { n: 3 }], ['timed', { L: 18 }]],
    say: [W('The shredders. Then the catwalk. Then the door, before it shuts.')] }),
  level("Hale's Office", { pal: PALETTE.vaults, h: 10, cells: [['climb', { carry: true }], ['laser', {}], ['bridge', {}]],
    say: [H('My office. If you got this far you are better at this than I was. The generators are next. Keep them running.')] }),
]);

// CHAPTER 10 · THE GENERATOR HALLS: power switches, shuttles and tubes
const generator = ch('generator', [
  level('Switchgear', { pal: PALETTE.generator, cells: [['lift', {}], ['plate', {}]],
    say: [W('The generator halls. Everything down here needs power, and most of it still has some.')] }),
  level('Busbar Gallery', { pal: PALETTE.generator, cells: [['tube', { power: true }], ['laser', {}]],
    say: [D('Power the tube. Then power the beam.')] }),
  level('Cooling Loop', { pal: PALETTE.generator, cells: [['steam', { jets: [[4, 2.2, 0, 0.5], [8, 2.2, 0.33, 0.5], [12, 2.2, 0.66, 0.5]], L: 15 }], ['lift', { speed: 3.2 }]],
    say: [H('The cooling loop vents in sequence. Watch the sequence.')] }),
  level('Turbine Floor', { pal: PALETTE.generator, w: 8, cells: [['crush', { cr: [[4, 2.8, 0], [8, 2.8, 0.5]], L: 12 }], ['pair', {}]],
    say: [W('The turbine floor. The governors still slam. Then two plates.')] }),
  level('Capacitor Bank', { pal: PALETTE.generator, cells: [['bridge', {}], ['timed', { L: 18 }]],
    say: [D('A cell for the bridge, then a timed door.')] }),
  level('Relay Room', { pal: PALETTE.generator, h: 10, cells: [['climb', {}], ['cargo', {}]],
    say: [W('Over the relay wall. Then post the cube.')] }),
  level('Dynamo Pit', { pal: PALETTE.generator, cells: [['lift', { speed: 2.4, wait: 1.0 }], ['crumble', { n: 4 }], ['steam', { jets: [[4, 2.2, 0, 0.5]], valve: 9, L: 12 }]],
    say: [H('The dynamo pit. A shuttle, a catwalk and a line you should close.')] }),
  level('Main Breaker', { pal: PALETTE.generator, h: 10, cells: [['tube', { power: true }], ['laser', {}], ['crush', { cr: [[4, 2.6, 0], [8, 2.6, 0.5]], L: 12 }]],
    say: [D('The main breaker. Everything at once.'), W('Below this is the arena they flooded on purpose.')] }),
]);

// CHAPTER 11 · THE SUNKEN ARENA: the old demonstration arena, half under coolant
const sunken = ch('sunken', [
  level('Spectator Ramp', { pal: PALETTE.sunken, cells: [['crumble', { n: 3 }], ['plate', {}]],
    say: [W('The demonstration arena. They showed tests to investors here. Then they flooded it.')] }),
  level('Flooded Stalls', { pal: PALETTE.sunken, cells: [['bridge', {}], ['tube', {}]],
    say: [H('The stalls are under. Use the projector and the tube, and never swim in coolant.')] }),
  level('Broadcast Booth', { pal: PALETTE.sunken, cells: [['laser', {}], ['timed', { L: 18 }]],
    say: [D('The broadcast booth. A beam, then the door they used to run through on camera.')] }),
  level('Arena Floor', { pal: PALETTE.sunken, w: 8, h: 10, cells: [['lift', {}], ['pair', {}]],
    say: [W('The arena floor. A shuttle across the pool, then two plates.')] }),
  level('Scoreboard Gantry', { pal: PALETTE.sunken, h: 10, cells: [['climb', { H: 4.5 }], ['crush', { cr: [[4, 2.6, 0], [8, 2.6, 0.5]], L: 12 }]],
    say: [H('Scoreboard gantry. Up and over, then the stamping line they used for the finale.')] }),
  level('Green Room', { pal: PALETTE.sunken, cells: [['cargo', {}], ['steam', { jets: [[4, 2.2, 0, 0.5], [8, 2.2, 0.5, 0.5]], L: 12 }]],
    say: [D('The green room. Deliveries only, then two vents.')] }),
  level('Undercroft', { pal: PALETTE.sunken, cells: [['tube', { power: true }], ['crumble', { n: 4, delay: 0.7 }], ['laser', {}]],
    say: [W('The undercroft. Tube, catwalk, beam.')] }),
  level('Grand Finale Stage', { pal: PALETTE.sunken, h: 10, cells: [['climb', { carry: true }], ['lift', { speed: 3 }], ['steam', { jets: [[4, 2.0, 0, 0.5]], valve: 9, L: 12 }]],
    say: [D('The finale stage. Bring the cube down, ride the shuttle, close the line.'), W('After this there is only the great shaft, and it goes up.')] }),
]);

// CHAPTER 12 · THE SALT MINE: the founders cut storage caverns into the rock salt under the arena.
// Ore carts on trestle track over the old workings, hoist cages up the salt faces, ledges that crumble
const S = PALETTE.salt;
const salt = ch('salt', [
  level('Mine Head', { pal: S, cells: [['plate', {}], ['cart', { no: 1 }]],
    say: [W('Below the arena there is a salt mine. The founders hollowed it out for storage and never filled it.'), D('The carts still run on the old line. They only move when the bay plate is loaded. Load it.')] }),
  level('Hoist Station', { pal: S, h: 10, cells: [['hoist', {}], ['ledges', { n: 4 }]],
    say: [H('Hoist station two. The winder switch is on the left. Ride up, step off at the top, and do not lean on the salt.')] }),
  level('Crystal Gallery', { pal: S, w: 8, cells: [['cart', { no: 2, L: 28 }], ['laser', {}], ['ledges', { n: 5 }]],
    say: [W('The crystal gallery. The ledges are salt crust over nothing. Keep moving and they hold long enough.')] }),
  level('Brine Pumps', { pal: S, h: 10, cells: [['steam', { jets: [[4, 2.4, 0, 0.5], [8, 2.4, 0.5, 0.5]], L: 12 }], ['hoist', { carry: true, no: 4 }], ['cart', { no: 4, speed: 3.4, wait: 1.2 }]],
    say: [D('The brine pumps vent on a schedule. After them, take a cube up the hoist with you. The plate is on the far side.')] }),
  level('Collapsed Drift', { pal: S, cells: [['ledges', { n: 6, delay: 0.7 }], ['crush', { cr: [[4, 2.8, 0], [8, 2.8, 0.5]], L: 12 }], ['climb', {}]],
    say: [H('Drift six came down in the second winter. We shored what we could. The presses are the shoring.')] }),
  level('Storage Caverns', { pal: S, h: 10, cells: [['cargo', {}], ['hoist', { carry: true, H: 5, no: 6 }], ['bridge', {}]],
    say: [W('The storage caverns. Whatever they kept down here, they took it with them.'), D('Or it took itself. Post the cube, then carry the next one up.')] }),
  level('The Deep Seam', { pal: S, cells: [['cart', { no: 7, L: 30, speed: 3.4 }], ['ledges', { n: 6, delay: 0.7 }], ['timed', { L: 18 }]],
    say: [H('The deep seam. Last cart out, last ledge standing, and a door that does not wait.')] }),
  level('Salt Cathedral', { pal: S, h: 10, cells: [['hoist', { H: 5, no: 8 }], ['cart', { no: 8, L: 30 }], ['ledges', { n: 6, delay: 0.7 }], ['laser', {}]],
    say: [W('The salt cathedral. The biggest cavern they cut. The great shaft starts on the far side.'), D('[quiet] It is almost beautiful. Do not tell anyone I said that.')] }),
]);

// CHAPTER 13 · THE GREAT SHAFT: the climb back up to the founders' wing
const shaft = ch('shaft', [
  level('Shaft Foot', { pal: PALETTE.shaft, cells: [['plate', {}], ['lift', {}]], down: false,
    say: [W('The great shaft. The service levels run all the way up to the founders\' wing.')] }),
  level('Ring Gallery One', { pal: PALETTE.shaft, h: 10, cells: [['climb', {}], ['steam', { jets: [[4, 2.4, 0, 0.5], [8, 2.4, 0.5, 0.5]], L: 12 }]], down: false,
    say: [H('Ring one. The vents still blow on the old schedule.')] }),
  level('Counterweight Room', { pal: PALETTE.shaft, cells: [['crush', { cr: [[4, 2.8, 0], [8, 2.8, 0.5]], L: 12 }], ['bridge', {}]], down: false,
    say: [D('The counterweights drop on a cycle. Then a bridge.')] }),
  level('Ring Gallery Two', { pal: PALETTE.shaft, cells: [['tube', { power: true }], ['pair', {}]], down: false,
    say: [W('Ring two. Tube, then two plates.')] }),
  level('Cable Vault', { pal: PALETTE.shaft, cells: [['laser', {}], ['crumble', { n: 4 }]], down: false,
    say: [H('The cable vault. Beam for the door, and the catwalk will not take your weight twice.')] }),
  level('Ring Gallery Three', { pal: PALETTE.shaft, h: 10, cells: [['cargo', {}], ['climb', { H: 4.5 }]], down: false,
    say: [D('Ring three. A delivery, then a wall.')] }),
  level('Winding House', { pal: PALETTE.shaft, cells: [['lift', { speed: 3.2, wait: 1.0 }], ['steam', { jets: [[4, 2.0, 0, 0.5]], valve: 9, L: 12 }], ['timed', { L: 18 }]], down: false,
    say: [W('The winding house. The shuttle, the valve, the timer. Nearly there.')] }),
  level('Headframe', { pal: PALETTE.shaft, h: 10, cells: [['climb', { carry: true }], ['crush', { cr: [[3, 2.4, 0], [7, 2.4, 0.5]], L: 10 }], ['laser', {}]], down: false,
    say: [D('The headframe. The founders\' wing is right above it.'), W('Last climb. Then the old labs, and then home.')] }),
]);

export const CHAPTERS_ABANDONED = [
  { id: 5, title: 'The Flooded Galleries', theme: 'flooded', intro: 'ch_ab5_intro', desc: 'Pump rooms and galleries under the underworks, half full of water.', chambers: flooded },
  { id: 6, title: 'Cold Storage', theme: 'cold', intro: 'ch_ab6_intro', desc: 'Failed freezers, ice presses and timed doors.', chambers: cold },
  { id: 7, title: 'The Foundry', theme: 'foundry', intro: 'ch_ab7_intro', desc: 'Where cube shells were cast. The presses never stopped.', chambers: foundry },
  { id: 8, title: 'The Overgrowth', theme: 'overgrown', intro: 'ch_ab8_intro', desc: 'Hydroponics that kept growing after everyone left.', chambers: overgrown },
  { id: 9, title: 'The Records Vaults', theme: 'vaults', intro: 'ch_ab9_intro', desc: 'Every old test on paper, behind beams and sorting tubes.', chambers: vaults },
  { id: 10, title: 'The Generator Halls', theme: 'generator', intro: 'ch_ab10_intro', desc: 'Switchgear, turbines and the main breaker.', chambers: generator },
  { id: 11, title: 'The Sunken Arena', theme: 'sunken', intro: 'ch_ab11_intro', desc: 'The demonstration arena, flooded on purpose.', chambers: sunken },
  { id: 12, title: 'The Salt Mine', theme: 'salt', intro: 'ch_salt_intro', desc: 'Storage caverns cut into the rock salt: ore carts, hoist cages and crumbling ledges.', chambers: salt },
  { id: 13, title: 'The Great Shaft', theme: 'shaft', intro: 'ch_ab12_intro', desc: 'The climb back up to the founders\' wing.', chambers: shaft },
];

// chapter intros (spoken over the chapter card)
Object.assign(LINES_OUT, {
  ch_ab5_intro: [W('Chapter five. Below the underworks: the flooded galleries.'), D('[dry] Nine more chapters of abandoned facility. Someone built a great deal of it.')],
  ch_ab6_intro: [W('Chapter six. Cold storage.'), H('Freezers one through forty. Thirty-nine are broken. Guess which one works.')],
  ch_ab7_intro: [W('Chapter seven. The foundry.'), D('Mind the presses. They have had sixty years of practice.')],
  ch_ab8_intro: [W('Chapter eight. The overgrowth.'), H('Hydroponics. We grew lunch. Lunch grew back.')],
  ch_ab9_intro: [W('Chapter nine. The records vaults.'), D('Every failure they ever had, filed in triplicate.')],
  ch_ab10_intro: [W('Chapter ten. The generator halls.'), H('If the lights are on down here, thank the halls. If they are off, blame them.')],
  ch_ab11_intro: [W('Chapter eleven. The sunken arena.'), D('Their showroom. The investors did not stay for the flood.')],
  ch_salt_intro: [W('Chapter twelve. The salt mine.'), H('We cut these caverns to store things nobody wanted upstairs. Mind the carts, they have right of way.')],
  ch_ab12_intro: [W('Chapter thirteen. The great shaft. Up, finally.'), D('The founders\' wing is at the top. So is KESTREL\'s blind spot.')],
});

// ---------------------------------------------------------------- ten more levels per chapter
// Every chapter (1-18) gets ten more generated levels, x-9 .. x-18 (in chapter 18 they come before the
// KESTREL fight, which stays last). Each is three rooms picked for its chapter plus hard rooms from
// HARD_ROOMS (one in chapter 1, rising to four from chapter 11). Seeds 101-280 are fixed per level so
// the levels above keep theirs. Chapter 1 has the blue-only device: no room there needs two portals.
// tests/solve_abandoned.cjs plays every one of them from the arrival lift to the exit lift.
const EXTRA = {
  1: { theme: 'old', pal: 'vaults', who: 'k', names: ['Dusty Annex', 'Plate Room Two', 'The Old Press', 'Long Corridor', 'Valve Gallery', 'Cube Store', 'Night Shift', 'Second Wind', 'Cold Start', 'Wake-Up Run'],
    open: 'More rooms in the old wing! The lift took the scenic route. I approve.' },
  2: { theme: 'clean', pal: 'cold', who: 'k', names: ['Clean Room', 'Beam Line', 'Bright Lab', 'Projector Bay', 'Calibration', 'Field Test', 'Current Run', 'Polish', 'Steady State', 'Full Power'],
    open: 'A detour through the clean labs. Both colours of portal, and a great many rooms to use them in.' },
  3: { theme: 'experimental', pal: 'generator', who: 'w', names: ['Relay Annex', 'Signal Hall', 'Uplink', 'Spare Parts', 'Rewired', 'Static', 'Carrier Wave', 'Repeater', 'Handshake', 'Last Relay'],
    open: 'The relay has a service wing. It is the long way out, and the only way KESTREL is not watching.' },
  4: { theme: 'deep', pal: 'flooded', who: 'w', names: ['Lower Works', 'Drain Hall', 'Sump Pump', 'Boiler Row', 'Maintenance Run', 'Valve Station', 'Pressure Test', 'Back Passage', 'Dead Lift', 'Underpass'],
    open: 'The underworks go on further than the maps. Keep moving; the deep lift is past these rooms.' },
  5: { theme: 'flooded', pal: 'flooded', who: 'w', names: ['Bilge', 'Wet Stair', 'High Water', 'Storm Drain', 'Pump Room Ten', 'Seep', 'Weir', 'Tide Mark', 'Backwash', 'Dry Dock'],
    open: 'More flooded galleries. Watch the water line.' },
  6: { theme: 'cold', pal: 'cold', who: 'w', names: ['Freezer Forty', 'Frost Line', 'Thaw', 'Cold Room', 'Ice House', 'Rime', 'Chill Store', 'Permafrost', 'Defrost', 'Deep Freeze'],
    open: 'The rest of cold storage. Thirty-nine broken freezers, remember.' },
  7: { theme: 'foundry', pal: 'foundry', who: 'w', names: ['Mould Shop', 'Pour Line', 'Slag Run', 'Anneal', 'Casting Floor', 'Quench', 'Crucible', 'Die Press', 'Forge Gate', 'Cooling Bed'],
    open: 'The foundry runs further back than I thought. The presses are still keeping time.' },
  8: { theme: 'overgrown', pal: 'overgrown', who: 'w', names: ['Seed Bank', 'Root Cellar', 'Canopy', 'Greenhouse Nine', 'Moss Hall', 'Trellis', 'Bloom', 'Thicket', 'Compost', 'Harvest'],
    open: 'More hydroponics. Something in here is still growing. Do not touch it.' },
  9: { theme: 'vaults', pal: 'vaults', who: 'w', names: ['Index Room', 'Microfilm', 'Ledger Hall', 'Cross Reference', 'Archive B', 'Card Catalogue', 'Back Issues', 'Dead Files', 'Redacted', 'Appendix'],
    open: 'The vaults have an annexe. Every record in it is about a test that went wrong.' },
  10: { theme: 'generator', pal: 'generator', who: 'w', names: ['Switch Room', 'Busbar', 'Live Line', 'Breaker Row', 'Earth Fault', 'Turbine Two', 'Load Bank', 'Phase Three', 'Spinning Reserve', 'Main Feed'],
    open: 'The generator halls carry on underneath. Keep clear of anything that hums.' },
  11: { theme: 'sunken', pal: 'sunken', who: 'w', names: ['Lower Stands', 'Grandstand', 'Pit Lane', 'Show Floor', 'Flooded Box', 'Press Gallery', 'Undercroft', 'Spillway', 'Tunnel B', 'Final Heat'],
    open: 'Under the arena seating. The rooms they never showed the investors.' },
  12: { theme: 'salt', pal: 'salt', who: 'w', names: ['Brine Pool', 'Rock Face', 'Ore Chute', 'Gallery Six', 'Pillar Room', 'Salt Cathedral', 'Old Workings', 'Spoil Heap', 'Crosscut', 'Main Haulage'],
    open: 'The mine goes deeper. Carts, cages and ledges, and none of them maintained.' },
  13: { theme: 'shaft', pal: 'shaft', who: 'w', names: ['Inset', 'Landing Nine', 'Cage Road', 'Skip Way', 'Bell Signal', 'Winder Two', 'Pit Bottom', 'Collar', 'Sump Landing', 'Top Landing'], down: false,
    open: 'The shaft has side galleries all the way up. We climb through them.' },
  14: { theme: 'ruins', pal: 'overgrown', who: 'w', names: ['First Lab', 'Old Bench', 'Founders\' Hall', 'Prototype', 'Blueprint', 'Cornerstone', 'Workshop', 'Patent Office', 'Charter', 'Foundation'],
    open: 'The founders built more test rooms than they finished. Here are the rest.' },
  15: { theme: 'ruins', pal: 'foundry', who: 'w', names: ['Fast Track', 'Lap Time', 'Slipstream', 'Pace Room', 'Overtake', 'Sprint Hall', 'Stopwatch', 'Dash', 'Photo Finish', 'Top Speed'],
    open: 'More of the speed labs. They timed everything down here. Including you.' },
  16: { theme: 'ruins', pal: 'cold', who: 'w', names: ['Reflection', 'Silver Room', 'Glass Hall', 'Mirror Two', 'Polished', 'Bright Steel', 'Echo', 'Gleam', 'Lustre', 'Looking Glass'],
    open: 'The mirror labs continue. Bare metal everywhere, and a lot of it.' },
  17: { theme: 'ruins', pal: 'shaft', who: 'w', names: ['Switchback', 'Long Stair', 'Handhold', 'Upper Works', 'Ascent', 'Scaffold', 'High Road', 'Lookout', 'Summit Run', 'Top Floor'], down: false,
    open: 'The long climb has longer parts. Up, and up.' },
  18: { theme: 'finale', pal: 'generator', who: 'w', names: ['Sealed Ward', 'Emergency Stair', 'Bulkhead', 'Lockout', 'Containment', 'Red Alert', 'Shutdown', 'Override', 'Breakthrough', 'Core Approach'],
    open: 'KESTREL sealed the short route. We take every room the long way round.' },
};
const ROOM = {
  plate: () => ['plate', {}], plate2: () => ['plate', { cube: [3, 3], btn: [-3, 11] }], pair: () => ['pair', {}],
  steam: () => ['steam', { jets: [[4, 2.6, 0, 0.5], [9, 2.6, 0.5, 0.5]], L: 13 }], valve: () => ['steam', { jets: [[4, 2.4, 0, 0.5]], valve: 9, L: 12 }],
  crush: () => ['crush', { cr: [[4, 2.8, 0], [8, 2.8, 0.5]], L: 12 }], timed: () => ['timed', { L: 18 }], crumble: () => ['crumble', { n: 4 }],
  lift: () => ['lift', {}], cargo: () => ['cargo', {}], tube: () => ['tube', {}], tubeP: () => ['tube', { power: true }],
  laser: () => ['laser', {}], bridge: () => ['bridge', {}], climb: () => ['climb', {}], climbC: () => ['climb', { carry: true }],
  cart: () => ['cart', {}], ledges: () => ['ledges', { n: 5 }], hoist: () => ['hoist', {}], hoistC: () => ['hoist', { carry: true }],
};
const POOL = {
  early: ['plate', 'plate2', 'pair', 'steam', 'valve', 'crush', 'timed', 'crumble', 'lift', 'cargo', 'tube', 'tubeP'],
  all: ['plate', 'plate2', 'pair', 'steam', 'valve', 'crush', 'timed', 'crumble', 'lift', 'cargo', 'tube', 'tubeP', 'laser', 'bridge', 'climb', 'climbC'],
  salt: ['cart', 'ledges', 'hoist', 'hoistC', 'plate', 'valve', 'crush', 'climb', 'laser', 'cargo'],
};
const SAYS = { plate: 'a plate', pair: 'two plates', steam: 'steam lines', crush: 'presses', laser: 'a beam to turn', bridge: 'a bridge to power',
  tube: 'a tube ride', lift: 'a shuttle', crumble: 'a crumbling catwalk', cargo: 'a cargo post', timed: 'a timed door', climb: 'a wall to portal over',
  cart: 'an ore cart', ledges: 'salt ledges', hoist: 'a hoist cage' };
function speakAs(who, text) { return who === 'k' ? text : W(text); }
export const EXTRA_LEVELS = {};
for (const [cid, E] of Object.entries(EXTRA)) {
  const c = +cid, pool = POOL[c === 1 ? 'early' : c === 12 ? 'salt' : 'all'];
  const extra = c === 1 ? 1 : c <= 4 ? 2 : c <= 10 ? 3 : 4;
  EXTRA_LEVELS[c] = E.names.map((name, j) => {
    const seed = 100 + (c - 1) * 10 + j + 1;
    const r = (k) => ((Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1;
    const picks = [];
    for (let k = 0; picks.length < 3 && k < 60; k++) {
      const p = pool[Math.floor(r(k) * pool.length)], type = ROOM[p]()[0];
      if (picks.some(q => ROOM[q]()[0] === type)) continue;
      picks.push(p);
    }
    const cells = picks.map(p => ROOM[p]());
    const kinds = cells.map(([t]) => SAYS[t]);
    const say = [speakAs(E.who, `${name}. ${kinds[0][0].toUpperCase() + kinds[0].slice(1)}, ${kinds[1]} and ${kinds[2]}, and more behind them.`)];
    if (j === 0) say.unshift(speakAs(E.who, E.open));
    if (j === 9) say.push(speakAs(E.who, c === 18 ? 'That was the last of them. KESTREL is through the next door.' : 'Last room of this stretch. The lift is waiting.'));
    const lv = level(name, { pal: PALETTE[E.pal], cells, say, seed, extra, down: E.down ?? true, banned: c === 1 ? ['climb', 'laser'] : [] });
    lv.theme = E.theme; lv.extra = true;
    if (E.who === 'k') { delete lv.wren; delete lv.companion; lv.gunMode = c === 1 ? 'blue' : undefined; }
    return lv;
  });
}

// ---------------------------------------------------------------- the suction lines (bonus chapter)
// Five levels built round the pneumatic tubes, between the underworks and the flooded galleries.
const SUC = (name, cells, say, seed) => Object.assign(level(name, { pal: PALETTE.shaft, h: 9, cells, say, seed, extra: 1 }), { theme: 'deep', tubeLevel: true });
const SUCTION = [
  SUC('Intake', [['tube', {}], ['relay', {}], ['plate', {}]], [W('The suction lines. The old exchange moved people and paperwork by air. Mostly paperwork.'), H('Passengers keep arms and legs inside the tube at all times.')], 301),
  SUC('Up the Line', [['suction', { rh: 11 }], ['cargo', {}], ['steam', { jets: [[4, 2.4, 0, 0.5], [9, 2.4, 0.5, 0.5]], L: 13 }]], [W('This line goes up to a gallery over the pit. Switch the next tube on before you step in.')], 302),
  SUC('Sorting Office', [['relay', {}], ['suction', { rh: 11 }], ['pair', {}]], [H('Sorting office. Cubes go in the booth, staff go in the tube. Do not confuse the two.')], 303),
  SUC('Express', [['tube', { power: true }], ['suction', { rh: 11 }], ['crush', { cr: [[4, 2.8, 0], [8, 2.8, 0.5]], L: 12 }], ['cargo', {}]], [W('The express line. Three tubes and a press. Keep your head down.')], 304),
  SUC('Main Exchange', [['suction', { rh: 11 }], ['relay', {}], ['suction', { rh: 11, H: 5 }], ['timed', { L: 18 }]], [D('The main exchange. Every line in the old facility met here.'), W('Two galleries, one booth and a timed door. Then back to the deep lift.')], 305),
];
export const CHAPTER_SUCTION = { id: 'S', bonus: true, title: 'The Suction Lines', theme: 'deep', intro: 'ch_suction_intro', desc: 'Bonus chapter: five levels on the old pneumatic exchange. Ride the passenger tubes, post cubes through the cargo lines.', chambers: SUCTION };
LINES_OUT.ch_suction_intro = [W('A detour through the suction lines: the old pneumatic exchange.'), H('Mind the gap between the tube and the platform. There is a lot of gap.')];
