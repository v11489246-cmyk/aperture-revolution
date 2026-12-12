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
  network: ['liftTube', 'controlPanel', 'callPanel', 'crate', 'wallFan', 'generator'],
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
  network: { floor: [['cargo_delivery', 2.2, 5.9, 4.5], ['test_console', 2.6, 0.8, 1.4], ['measurement_station', 0.9, 0.7, 1.1], ['transport_capsule', 1.7, 0.8, 0.8], ['storage_container', 1.25, 0.9, 0.95]], wall: ['speaker', 'security_camera', 'wall_clock'], ceil: ['fluorescent_ceiling_light', 'industrial_hanging_light'] },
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
  // a long tube over a long pit. `shape` sets the ride:
  //   zigzag  swings wall to wall, rising and dipping        dive    plunges into the pit, then climbs out
  //   helix   corkscrews down the middle of the hall          ridge   runs high, just under the roof beams
  //   slalom  low and fast, weaving every few metres
  express(c, w, z0, sig, h) {
    const L = c.L || 34, p0 = 4, p1 = L - 6, mx = c.mx ?? -3, top = Math.min(h - 1.5, 7), end = c.end ?? 3, shape = c.shape || 'zigzag';
    const pts = [[mx, 0.95, z0 - 1.5], [mx, 0.95, z0 - 3]];
    const run = p1 - 2;   // the middle of the ride, d 3 .. p1 + 1
    if (shape === 'zigzag') {
      pts.push([mx, top, z0 - 3]);
      const n = Math.max(2, Math.floor((p1 - 4) / 5));
      for (let i = 1; i <= n; i++) pts.push([(i % 2 ? 1 : -1) * (w - 2), top - (i % 3 === 1 ? 2 : 0.5), z0 - (3 + run * i / (n + 1))]);
    } else if (shape === 'dive') {
      // down into the coolant pit (well above the coolant), along the bottom, and back up at the far end
      const low = -3.4, n = Math.max(2, Math.floor(run / 9));
      pts.push([mx, 0.95, z0 - 4.6], [mx * 0.5, low, z0 - 8.5]);
      for (let i = 1; i <= n; i++) pts.push([(i % 2 ? -1 : 1) * (w - 2.5), low + (i % 2) * 0.8, z0 - (8 + (run - 12) * i / (n + 1))]);
      pts.push([0, low, z0 - (p1 - 4)], [end, top, z0 - (p1 - 1)]);
    } else if (shape === 'helix') {
      const R = Math.min(w - 2, 3.4), yc = Math.max(3.2, top - 2.2), turns = Math.max(2, Math.round(run / 12)), steps = turns * 8;
      pts.push([mx, yc, z0 - 3]);
      for (let k = 1; k < steps; k++) {
        const a = (mx < 0 ? PI : 0) + k * PI / 4;
        pts.push([R * Math.cos(a), yc + R * 0.55 * Math.sin(a), z0 - (4 + (run - 4) * k / steps)]);
      }
    } else if (shape === 'ridge') {
      const hi = h - 2;   // tube crown just under the ceiling beams
      pts.push([mx, hi, z0 - 3]);
      const n = Math.max(2, Math.floor(run / 8));
      for (let i = 1; i <= n; i++) pts.push([mx * (1 - i / (n + 1)) + end * i / (n + 1), hi - (i % 2) * 0.6, z0 - (3 + run * i / (n + 1))]);
    } else {   // slalom
      pts.push([mx, 2.2, z0 - 3.5]);
      const n = Math.max(4, Math.floor(run / 3.2));
      for (let i = 1; i <= n; i++) pts.push([(i % 2 ? 1 : -1) * (w - 2), 1.8 + (i % 3) * 0.5, z0 - (3.5 + (run - 1) * i / (n + 1))]);
    }
    pts.push([end, top, z0 - (p1 + 1)], [end, 2, z0 - (p1 + 1)], [end, 2, z0 - (p1 + 2.5)]);
    const ops = [floorBox(w, z0, 0, p0), pitAt(w, z0, p0, p1), floorBox(w, z0, p1, L), ['tube', pts, { speed: c.speed || 10, ring: c.ring, ...(c.power ? { requires: sig } : {}) }]];
    if (c.power) ops.push(['switch', [3, 0, z0 - 2.5], sig, { toggle: true, yaw: 0 }]);
    if (shape === 'dive') ops.push(['light', [0, -2.5, z0 - L / 2], 0x5ad8ff, 14, L * 0.7]);
    ops.push(['notice', [-w + 0.01, 1.8, z0 - 2], PI / 2, ['EXPRESS LINE', { dive: 'SUBSURFACE RUN', helix: 'SPIRAL SECTION', ridge: 'HIGH LEVEL', slalom: 'LOW LEVEL', zigzag: 'KEEP ARMS IN' }[shape], '', '']]);
    return { L, req: [], mx, p1, shape, ops };
  },
  // a blower on a timer: the switch powers the line for a few seconds, and the mouth is down the platform
  rush(c, w, z0, sig, h) {
    const D = c.D || 16, L = c.L || D + 22, p1 = L - 6, m0 = D - 2, mx = c.mx ?? 3, top = Math.min(h - 1.5, 6.5);
    const walk = Math.hypot(mx + 3, m0 - 1.1 - 2) + 1;
    const dur = ((walk / 7.6 + 1.6) / 0.75 + 1).toFixed(1);   // a sprint on Very Hard, with time to step in
    const pts = [[mx, 0.95, z0 - m0], [mx, 0.95, z0 - m0 - 1.5], [mx, top, z0 - m0 - 1.5]];
    for (let d = m0 + 6, i = 0; d < p1 - 2; d += 6, i++) pts.push([(i % 2 ? 1 : -1) * (w - 2.5), top - 1 + (i % 2), z0 - d]);
    pts.push([0, top, z0 - (p1 + 1)], [0, 2, z0 - (p1 + 1)], [0, 2, z0 - (p1 + 2.5)]);
    return { L, req: [], D, m0, mx, p1, ops: [floorBox(w, z0, 0, D), pitAt(w, z0, D, p1), floorBox(w, z0, p1, L),
      ['tube', pts, { speed: 11, requires: sig, ring: c.ring }],
      ['switch', [-3, 0, z0 - 2], sig, { duration: +dur, yaw: 0 }],
      ['decor', 'warnLight', [mx - 1.6, 2.6, z0 - m0 + 0.6], 0],
      ['notice', [-w + 0.01, 1.8, z0 - 2], PI / 2, ['BLOWER TIMER', 'PRESS AND RUN', 'TO THE MOUTH', '']]] };
  },
  // a sunken gallery: dive tube down over the pit to a floor 4 m below, cross it (a vent on a cycle),
  // then a riser tube back up to the platform level
  drop(c, w, z0, sig, h) {
    const L = c.L || 32, lo = -4, mx = c.mx ?? -3, mB = c.mxB ?? 3, dA = 10.5, dB = L - 10;
    const ops = [floorBox(w, z0, 0, 4), pitAt(w, z0, 4, 8), ['box', [-w - T, -9, z0 - (L - 4)], [w + T, lo, z0 - 8], 'floor'], floorBox(w, z0, L - 4, L),
      ['tube', [[mx, 0.95, z0 - 1.5], [mx, 0.95, z0 - 3], [mx, -2, z0 - 6], [mx, lo + 2, z0 - (dA - 1.5)], [mx, lo + 2, z0 - dA]], { speed: 8, ring: c.ring }],
      ['tube', [[mB, lo + 0.95, z0 - dB], [mB, lo + 0.95, z0 - (dB + 1.5)], [mB, 3, z0 - (dB + 1.5)], [mB, 3, z0 - (L - 3)], [mB, 2, z0 - (L - 3)], [mB, 2, z0 - (L - 1.5)]], { speed: 8, ring: c.ring }],
      ['light', [0, lo + 3, z0 - (dA + dB) / 2], 0xff9a5a, 16, 18],
      ['decor', 'warnLight', [-w + 0.4, lo + 2.6, z0 - (dB - 1)], PI / 2],
      ['notice', [-w + 0.01, 1.8, z0 - 2], PI / 2, ['LOWER GALLERY', 'RISER AT', 'FAR END', '']],
      ['notice', [w - 0.01, lo + 1.8, z0 - (dB - 1)], -PI / 2, ['RISER', 'UP LINE', '', '']]];
    const jet = c.jet ? (dA + dB) / 2 + 0.5 : null;
    if (jet) ops.push(['steam', [-w, lo, z0 - jet - 1], [w, lo + 5, z0 - jet + 1], { period: 2.6, phase: 0, on: 0.5 }],
      ['decor', 'steamVent', [-w + 0.6, lo, z0 - jet], PI / 2], ['decor', 'steamVent', [w - 0.6, lo, z0 - jet], -PI / 2]);
    return { L, req: [], mx, mxB: mB, dA, dB, lo, jet, ops };
  },
  // a switchyard: two mouths side by side and one lever. Line A (lit until you pull the lever) is the
  // return loop that drops you back on this platform; line B, the through line, needs the lever
  switchyard(c, w, z0, sig, h) {
    const L = c.L || 32, p0 = 7, p1 = L - 6, top = Math.min(h - 1.5, 6.5), xa = -4, xr = -1.5, xb = 3;
    // the loop goes out along the west wall, turns over the pit and comes back to drop you east across the platform
    const loop = [[xa, 0.95, z0 - 1.5], [xa, 0.95, z0 - 3], [xa, top, z0 - 3], [-(w - 1.8), top, z0 - (p1 - 4)], [-(w - 1.8) + 1.2, top, z0 - (p1 - 1.5)],
      [xr, top - 0.6, z0 - (p1 - 3)], [xr, top - 1, z0 - 7.5], [xr, 2.2, z0 - 6.2], [xr + 1.5, 2.2, z0 - 6.2]];
    const thru = [[xb, 0.95, z0 - 1.5], [xb, 0.95, z0 - 3], [xb, top, z0 - 3], [w - 2, top - 1.5, z0 - (p1 * 0.5)], [1, top, z0 - (p1 - 1)],
      [1, top, z0 - (p1 + 1)], [1, 2, z0 - (p1 + 1)], [1, 2, z0 - (p1 + 2.5)]];
    return { L, req: [], p1, xb, ops: [floorBox(w, z0, 0, p0), pitAt(w, z0, p0, p1), floorBox(w, z0, p1, L),
      ['logic', { op: 'not', inputs: [sig], output: sig + 'n' }],
      ['tube', loop, { speed: 9, requires: sig + 'n', ring: 0x9a9a9a }],
      ['tube', thru, { speed: 10, requires: sig, ring: c.ring }],
      ['switch', [0.4, 0, z0 - 3.6], sig, { toggle: true, yaw: 0 }],
      ['notice', [-w + 0.01, 1.8, z0 - 2], PI / 2, ['SWITCHYARD', 'LEFT: LOOP LINE', 'RIGHT: THROUGH', 'LEVER SETS ROUTE']]] };
  },
  // two tubes with a concrete island between two pits: ride one, cross the island, ride the next
  relay(c, w, z0, sig, h) {
    const a = c.a || 8, p0 = 4, i0 = p0 + a, i1 = i0 + 9, p1 = i1 + a, L = p1 + 6, top = Math.min(h - 1.5, 6.5);
    const A = c.mxA ?? -3, B = c.mxB ?? 3;
    const ride = (x, d0, d1) => [[x, 0.95, z0 - d0], [x, 0.95, z0 - d0 - 1.5], [x, top, z0 - d0 - 1.5], [x, top, z0 - (d1 + 1)], [x, 2, z0 - (d1 + 1)], [x, 2, z0 - (d1 + 2.5)]];
    return { L, req: [], i0, i1, p1, mxA: A, mxB: B, ops: [floorBox(w, z0, 0, p0), pitAt(w, z0, p0, i0), floorBox(w, z0, i0, i1), pitAt(w, z0, i1, p1), floorBox(w, z0, p1, L),
      ['tube', ride(A, 1.5, i0), { ring: c.ring }], ['tube', ride(B, i0 + 7, p1), { ring: c.ring }],
      ['decor', 'callPanel', [B + 1.6, 0, z0 - (i0 + 7)], 0], ['decor', 'beacon', [-w + 1, 0, z0 - (i0 + 4.5)], 0]] };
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
  timed(c, w, z0, sig) {
    const L = c.L || 20;
    const dur = ((L + 1) / 7.6 + 1.6) / 0.75;   // a sprint on Very Hard (timers x0.75), with a second to spare
    return { L, req: [sig], ops: [floorBox(w, z0, 0, L), ['switch', [-3, 0, z0 - 2], sig, { duration: +dur.toFixed(1), yaw: 0 }],
      ['notice', [-w + 0.01, 1.8, z0 - 2], PI / 2, ['DOOR TIMER', 'RUN', '', '']]] };
  },
};

// ---------------------------------------------------------------- level assembly
// tube network stations: each tube room belongs to a coloured line, with bands along both walls, a
// tinted lamp, a platform board and (some rooms) a background line with canisters running along it
const LINE_HEX = { red: 0xff5a46, blue: 0x4aa8ff, green: 0x4ee07a, amber: 0xffb23a, violet: 0xc07cff };
const LINE_NO = { red: 1, blue: 2, green: 3, amber: 4, violet: 5 };
const STOPS = ['NORTH YARD', 'PUMP CROSS', 'FILING', 'BLOWER ROW', 'KILN GATE', 'CANAL STREET', 'EAST LOOP', 'SOUTH SIDING', 'DEPOT', 'QUARRY',
  'BELLOWS', 'LAMPWORKS', 'COPPER LANE', 'SLUICE', 'OLD MARKET', 'VALVE HOUSE', 'RECORDS', 'FURNACE END', 'GLASSWORKS', 'HALE STREET'];
function station(z0, L, w, h, line, n, traffic) {
  const col = LINE_HEX[line], mat = 'line_' + line;
  const ops = [
    ['box', [-w, 2.45, z0 - L + 0.4], [-w + 0.04, 2.62, z0 - 0.4], mat, { noCollide: true }],
    ['box', [w - 0.04, 2.45, z0 - L + 0.4], [w, 2.62, z0 - 0.4], mat, { noCollide: true }],
    ['box', [-w, 0.02, z0 - 3.9], [w, 0.04, z0 - 3.7], mat, { noCollide: true }],
    ['light', [0, Math.min(h - 2, 6), z0 - Math.min(6, L * 0.3)], col, 9, 16],
    ['notice', [w - 0.01, 2.0, z0 - 1.6], -PI / 2, [`LINE ${LINE_NO[line]} \u00b7 ${line.toUpperCase()}`, STOPS[n % STOPS.length], `PLATFORM ${(n % 4) + 1}`, 'NORTHBOUND']],
  ];
  if (traffic) ops.push(['tube', [[w - 1.3, h - 1.3, z0 - 0.3], [w - 1.3, h - 1.3, z0 - L + 0.3]], { decor: true, traffic: Math.max(2, Math.round(L / 18)), ring: col, radius: 0.42, trafficSpeed: 14 }]);
  return ops;
}

let LEVEL_SEED = 1;
function level(name, { w: W0 = 7, h: H0 = 9, cells, pal, say, down = true }) {
  const seed = LEVEL_SEED++;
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
    if (c.line) ops.push(...station(z0, cell.L, w, h, c.line, seed * 3 + i, c.traffic));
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
    say: [D('The headframe. The tube network runs from the top of the shaft.'), W('The terminus is under the founders\' wing. We ride the rest of the way.')] }),
]);

// CHAPTER 14 · THE TUBE NETWORK (bonus, 17 levels): the old facility's pneumatic transit system,
// every level a long run of tube lines, relays and posts across pits and bulkheads
const P = PALETTE.network;
// Every tube level is extended: its express lines run 25% longer (up to 60 m), and six more tube rooms go in
// before its last room. To keep the long runs from blurring together:
//  - express rides take turns between five shapes (zigzag, dive, helix, ridge, slalom), never the same twice running
//  - every level gets two of the three set-piece rooms (a timed blower, a sunken gallery, a switchyard)
//  - every tube room is a station on a coloured line, with its own width, height, lamp colour and board,
//    and every other one has a background line with canisters running past
const SHAPES = ['zigzag', 'dive', 'helix', 'ridge', 'slalom'];
const LINE_ORDER = ['red', 'blue', 'green', 'amber', 'violet'];
const TUBEY = new Set(['tube', 'express', 'relay', 'rush', 'drop', 'switchyard']);
let NET_N = 0;
const net = (name, cells, say, o = {}) => {
  const k = NET_N++;
  let si = k * 2;
  const shape = () => SHAPES[si++ % SHAPES.length];
  const longer = cells.map(([t, c]) => (t === 'express' ? [t, { ...c, L: Math.min(60, Math.round((c.L || 34) * 1.25)), shape: shape() }] : [t, { ...c }]));
  const set = [['rush', {}], ['drop', { jet: true }], ['switchyard', {}]];
  const extra = [
    ['express', { L: 52, shape: shape() }],
    set[k % 3],
    ['relay', { a: 12, ...(k % 2 ? { mxA: 3, mxB: -3 } : {}) }],
    ['express', { L: 56, mx: 3, end: -3, shape: shape(), power: k % 3 === 1 }],
    set[(k + 1) % 3],
    k % 2 ? ['tube', { wall: true, power: true }] : ['express', { L: 44, shape: shape() }],
  ].map(([t, c]) => [t, { ...c }]);
  const all = [...longer.slice(0, -1), ...extra, longer[longer.length - 1]];
  // stations: line colour, room size and background traffic for every tube room
  let n = 0;
  for (const [t, c] of all) {
    if (!TUBEY.has(t)) continue;
    const r = (j) => (Math.sin((k + 1) * 12.9898 + n * 78.233 + j * 37.719) * 43758.5453 % 1 + 1) % 1;
    c.line = LINE_ORDER[(k + n) % LINE_ORDER.length];
    c.ring = LINE_HEX[c.line];
    c.rw = [6.5, 7, 8, 9][Math.floor(r(1) * 4)];
    if (t === 'switchyard' || t === 'relay') c.rw = Math.max(7, c.rw);
    c.rh = c.shape === 'ridge' ? 13 : [9, 10, 12, 14][Math.floor(r(2) * 4)];
    c.traffic = n % 2 === 0;
    n++;
  }
  return level(name, { pal: P, w: 7, h: 10, cells: all, say, down: false, ...o });
};
const network = ch('network', [
  net('Central Exchange', [['tube', {}], ['plate', {}], ['express', { L: 30 }], ['steam', { jets: [[4, 2.6, 0, 0.5]], L: 8 }], ['relay', {}], ['cargo', {}], ['express', { L: 34, end: -3 }], ['timed', { L: 16 }]],
    [W('The tube network. Every department down here was joined up by pneumatic line, and most of the lines still blow.'), H('Central exchange. Keep your arms in and your mouth shut, the lines are older than you.')]),
  net('Line One Northbound', [['express', { L: 36 }], ['tube', { wall: true }], ['crush', { cr: [[4, 3.0, 0]], L: 8 }], ['relay', { a: 10 }], ['plate', { cube: [3, 3], btn: [-3, 10] }], ['express', { L: 40, mx: 3, end: -3 }], ['crumble', { n: 4 }], ['tube', { power: true }]],
    [W('Line one runs north for most of a kilometre. We take all of it.')]),
  net('Mail Room', [['cargo', {}], ['tube', {}], ['cargo', {}], ['express', { L: 32 }], ['pair', {}], ['relay', {}], ['cargo', {}], ['tube', { wall: true, power: true }], ['plate', {}]],
    [H('The mail room. Cubes go by cargo post, people go by tube, and nobody goes by foot.')]),
  net('Line Two Express', [['express', { L: 44 }], ['express', { L: 40, mx: 3, end: -3 }], ['steam', { jets: [[4, 2.4, 0, 0.5], [8, 2.4, 0.5, 0.5]], L: 12 }], ['express', { L: 44, power: true }], ['timed', { L: 18 }], ['express', { L: 38 }]],
    [D('Line two was the express. Four long runs, end to end. Try not to count the bends.')]),
  net('Pressure Station', [['tube', { power: true }], ['steam', { jets: [[4, 2.2, 0, 0.5]], valve: 9, L: 12 }], ['relay', { a: 9 }], ['crush', { cr: [[4, 2.8, 0], [8, 2.8, 0.5]], L: 12 }], ['express', { L: 34, power: true }], ['laser', {}], ['tube', { wall: true }], ['plate', { cube: [-3, 3], btn: [3, 11] }]],
    [H('Pressure station. Switch the blowers on before you climb in. Close the steam line, it is not a feature.')]),
  net('Sorting Junction', [['relay', {}], ['cargo', {}], ['relay', { a: 10, mxA: 3, mxB: -3 }], ['cargo', {}], ['express', { L: 36 }], ['bridge', {}], ['relay', {}], ['timed', { L: 16 }]],
    [W('The sorting junction. Relay, post, relay, post. Then the long line.')]),
  net('Line Three Loop', [['tube', { wall: true }], ['express', { L: 38 }], ['tube', { wall: true, power: true }], ['crumble', { n: 4 }], ['express', { L: 42, mx: 3, end: -3 }], ['tube', { wall: true }], ['lift', {}], ['express', { L: 36 }], ['plate', {}]],
    [D('Line three loops through three bulkheads. You go through, the walls stay.')]),
  net('Canister Works', [['plate', {}], ['cargo', {}], ['pair', {}], ['express', { L: 32 }], ['cargo', {}], ['steam', { jets: [[4, 2.4, 0, 0.5], [8, 2.4, 0.33, 0.5], [12, 2.4, 0.66, 0.5]], L: 15 }], ['relay', {}], ['laser', {}], ['tube', {}]],
    [H('Canister works. We made the canisters here and tested them on the line outside. Some of them came back.')]),
  net('The Long Haul', [['express', { L: 46 }], ['relay', { a: 11 }], ['express', { L: 46, mx: 3, end: -3 }], ['relay', { a: 11, mxA: 3, mxB: -3 }], ['express', { L: 46 }], ['timed', { L: 20 }]],
    [W('The long haul. Three express lines and two relays. Hold on.')]),
  net('Blower House', [['tube', { power: true }], ['express', { L: 34, power: true }], ['crush', { cr: [[4, 2.6, 0], [8, 2.6, 0.5]], L: 12 }], ['tube', { power: true, wall: true }], ['steam', { jets: [[4, 2.2, 0, 0.5]], valve: 9, L: 12 }], ['relay', {}], ['express', { L: 36, power: true }], ['plate', { cube: [3, 3] }]],
    [D('The blower house. Every line here needs its blower switched on first.')]),
  net('Dead Letter Office', [['cargo', {}], ['climb', { carry: true }], ['cargo', {}], ['relay', {}], ['laser', {}], ['express', { L: 34 }], ['cargo', {}], ['crumble', { n: 4 }], ['tube', { wall: true }]],
    [H('Dead letter office. Everything that went nowhere ended up here. Including, nearly, me.')]),
  net('Line Four Southbound', [['express', { L: 40, mx: 3, end: -3 }], ['bridge', {}], ['express', { L: 40 }], ['crush', { cr: [[3, 2.4, 0], [7, 2.4, 0.5]], L: 10 }], ['express', { L: 40, power: true }], ['lift', { speed: 3 }], ['express', { L: 40, mx: 3, end: -3 }], ['plate', {}]],
    [W('Line four. Long runs, short breaks.')]),
  net('Signal Box', [['laser', {}], ['tube', { power: true }], ['laser', {}], ['relay', {}], ['timed', { L: 18 }], ['express', { L: 36 }], ['laser', {}], ['tube', { wall: true }]],
    [D('The signal box. Three beams to route, three lines to ride.')]),
  net('Flooded Line', [['tube', {}], ['relay', { a: 10 }], ['steam', { jets: [[4, 2.2, 0, 0.5], [8, 2.2, 0.5, 0.5]], L: 12 }], ['express', { L: 42 }], ['crumble', { n: 5 }], ['relay', { a: 10, mxA: 3, mxB: -3 }], ['bridge', {}], ['express', { L: 38 }]],
    [H('This line flooded in the big leak. The tubes are sealed, the pits are not.')]),
  net('Interchange', [['relay', {}], ['express', { L: 34 }], ['cargo', {}], ['tube', { wall: true, power: true }], ['pair', {}], ['express', { L: 36, mx: 3, end: -3 }], ['crush', { cr: [[4, 2.6, 0], [8, 2.6, 0.5]], L: 12 }], ['relay', { a: 9 }], ['timed', { L: 18 }], ['plate', {}]],
    [W('The interchange. Every line meets here. So do we.')]),
  net('Terminus Approach', [['express', { L: 44, power: true }], ['climb', {}], ['express', { L: 44 }], ['steam', { jets: [[4, 2.0, 0, 0.5]], valve: 9, L: 12 }], ['relay', { a: 11 }], ['laser', {}], ['express', { L: 44, mx: 3, end: -3 }], ['crumble', { n: 5, delay: 0.7 }], ['tube', { wall: true }]],
    [D('The approach to the terminus. The longest lines are the last ones.')]),
  net('Grand Terminus', [['tube', { power: true }], ['express', { L: 46 }], ['relay', { a: 11 }], ['cargo', {}], ['express', { L: 46, mx: 3, end: -3 }], ['crush', { cr: [[3, 2.4, 0], [7, 2.4, 0.5]], L: 10 }], ['relay', { a: 11, mxA: 3, mxB: -3 }], ['laser', {}], ['express', { L: 46, power: true }], ['timed', { L: 20 }]],
    [W('The grand terminus. Every line ends here, and the founders\' wing starts right above it.'), H('Last stop. Mind the gap. There was always a gap.')]),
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
  { id: 14, title: 'The Tube Network', theme: 'network', intro: 'ch_ab13_intro', bonus: true, desc: 'Bonus chapter: seventeen very long levels across the old pneumatic transit network.', chambers: network },
];

// chapter intros (spoken over the chapter card)
Object.assign(LINES_OUT, {
  ch_ab5_intro: [W('Chapter five. Below the underworks: the flooded galleries.'), D('[dry] Ten more chapters of abandoned facility. Someone built a great deal of it.')],
  ch_ab6_intro: [W('Chapter six. Cold storage.'), H('Freezers one through forty. Thirty-nine are broken. Guess which one works.')],
  ch_ab7_intro: [W('Chapter seven. The foundry.'), D('Mind the presses. They have had sixty years of practice.')],
  ch_ab8_intro: [W('Chapter eight. The overgrowth.'), H('Hydroponics. We grew lunch. Lunch grew back.')],
  ch_ab9_intro: [W('Chapter nine. The records vaults.'), D('Every failure they ever had, filed in triplicate.')],
  ch_ab10_intro: [W('Chapter ten. The generator halls.'), H('If the lights are on down here, thank the halls. If they are off, blame them.')],
  ch_ab11_intro: [W('Chapter eleven. The sunken arena.'), D('Their showroom. The investors did not stay for the flood.')],
  ch_salt_intro: [W('Chapter twelve. The salt mine.'), H('We cut these caverns to store things nobody wanted upstairs. Mind the carts, they have right of way.')],
  ch_ab12_intro: [W('Chapter thirteen. The great shaft. Up, finally.'), D('The founders\' wing is at the top. So is KESTREL\'s blind spot.')],
  ch_ab13_intro: [W('Chapter fourteen. The tube network. Seventeen lines, and every one of them is long.'), D('[dry] The founders liked to travel. They did not like to walk.')],
});
