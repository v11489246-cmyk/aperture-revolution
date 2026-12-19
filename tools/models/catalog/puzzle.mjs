// Puzzle devices, turrets and cameras, lighting and the companion core.
// Sizes match the game's working entities (src/props.js, src/mechanics.js), so these GLBs can replace
// their procedural meshes without touching the physics: cube 0.64 m, sentry 0.40 x 0.90 x 0.34 m,
// floor button 1.56 m across, pedestal 1.0 m, laser emitter 0.7 m, receiver 0.9 m, bridge emitter 2.2 m.
// All designs are original.
import { box, cyl, sphere, torus, lathe, extrude, tube, pipe, bolts, grille, ring, spin, swing, slide, clip, PI } from '../lib.mjs';

const H = 0.32;   // cube half size
// shared cube body: rounded core, eight corner bumpers, edge rails; returns nothing (adds to kit)
function cubeBody(k, face = 'plastic_white', trim = 'metal_dark') {
  box(k, [H * 2 - 0.04, H * 2 - 0.04, H * 2 - 0.04], [0, 0, 0], face, { r: 0.03 });
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) box(k, [0.16, 0.16, 0.16], [x * (H - 0.07), y * (H - 0.07), z * (H - 0.07)], trim, { r: 0.02 });
  for (const a of [0, 1, 2]) for (const s of [-1, 1]) for (const t of [-1, 1]) {
    const p = [0, 0, 0], sz = [0.04, 0.04, 0.04]; sz[a] = H * 2 - 0.34;
    p[(a + 1) % 3] = s * (H - 0.02); p[(a + 2) % 3] = t * (H - 0.02);
    box(k, sz, p, trim);
  }
}
// something on each of the six faces: f(pos, rot) with rot turning +Z onto the face normal
const FACES = [[[0, 0, 1], [0, 0, 0]], [[0, 0, -1], [0, PI, 0]], [[1, 0, 0], [0, PI / 2, 0]], [[-1, 0, 0], [0, -PI / 2, 0]], [[0, 1, 0], [-PI / 2, 0, 0]], [[0, -1, 0], [PI / 2, 0, 0]]];
function eachFace(f) { for (const [n, r] of FACES) f(n.map(v => v * (H - 0.015)), r, n); }
// rotation that turns a cylinder's Y axis onto a face normal
const cylRot = n => n[0] ? [0, 0, PI / 2] : n[1] ? [0, 0, 0] : [PI / 2, 0, 0];

const storage_cubes = {
  weighted_cube: {
    title: 'Weighted storage cube', desc: '0.64 m test cube: off-white rounded core, eight dark corner bumpers, edge rails, and on every face a recessed square panel with a blue status ring and four screw heads.', use: 'The standard cube: buttons, stacking, throwing, flinging.',
    interactive: 'Replaces the procedural mesh of the game\'s Cube (type standard); physics collider is the game\'s 0.32 half-extent cuboid.',
    build(k) {
      cubeBody(k);
      eachFace((p, rot, n) => {
        const o = p.map((v, i) => v + n[i] * 0.016);
        box(k, [0.34, 0.34, 0.03], p, 'paint_grey', { rot });
        torus(k, 0.08, 0.012, o, 'light_blue', { rot, seg: 16, tseg: 4 });
        cyl(k, 0.05, 0.05, 0.035, p, 'metal_dark', { rot: cylRot(n), seg: 12, detail: true });
        for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const q = o.map((v, i) => v + (n[i] ? 0 : 0)); const t = [0, 0, 0]; const ax = n[0] ? [1, 2] : n[1] ? [0, 2] : [0, 1]; t[ax[0]] = a * 0.13; t[ax[1]] = b * 0.13; sphere(k, 0.012, q.map((v, i) => v + t[i]), 'metal_steel', { seg: 6, rings: 3, detail: true }); }
      });
      k.collide({ type: 'box', min: [-H, -H, -H], max: [H, H, H] });
    },
  },
  companion_cube: {
    title: 'Companion cube', desc: '0.64 m cube with the same body as the weighted cube but warm rose trim, and on each face an original emblem: three nested rose rings around a solid dot, like a target drawn by hand.', use: 'The cube the player is asked to look after.',
    interactive: 'Replaces the game\'s Cube mesh (any cube flagged as the companion variant).',
    build(k) {
      cubeBody(k, 'plastic_white', 'salt_pink');
      eachFace((p, rot, n) => {
        box(k, [0.34, 0.34, 0.03], p, 'paint_offwhite', { rot });
        const o = p.map((v, i) => v + n[i] * 0.016);
        for (const r of [0.13, 0.09]) torus(k, r, 0.012, o, 'salt_pink', { rot, seg: 20, tseg: 4 });
        cyl(k, 0.045, 0.045, 0.06, p, 'paint_red', { rot: cylRot(n), seg: 14 });
      });
      k.collide({ type: 'box', min: [-H, -H, -H], max: [H, H, H] });
    },
  },
  laser_redirection_cube: {
    title: 'Laser redirection cube', desc: '0.64 m cube with a glass prism core: lens rings on two opposite faces (entry and exit), a visible crystal through a glass window on top, and amber trim.', use: 'Redirecting lasers into receivers.',
    interactive: 'Replaces the game\'s Cube mesh for type "redirect" (the game already bends the beam).',
    build(k) {
      cubeBody(k, 'plastic_white', 'paint_yellow');
      for (const s of [-1, 1]) { torus(k, 0.14, 0.025, [0, 0, s * (H - 0.01)], 'metal_steel', { seg: 22, tseg: 5 }); cyl(k, 0.12, 0.12, 0.02, [0, 0, s * (H - 0.01)], 'glass', { rot: [PI / 2, 0, 0], seg: 20 }); }
      lathe(k, [[0.001, -0.15], [0.12, 0], [0.001, 0.15]], [0, 0, 0], 'hardlight', { seg: 6, rot: [PI / 2, 0, 0] });
      box(k, [0.3, 0.02, 0.3], [0, H - 0.01, 0], 'glass');
      for (const s of [-1, 1]) box(k, [0.03, 0.3, 0.3], [s * (H - 0.015), 0, 0], 'paint_grey');
      k.collide({ type: 'box', min: [-H, -H, -H], max: [H, H, H] });
    },
  },
};

const buttons_and_switches = {
  floor_button: {
    title: 'Floor button', desc: 'Heavy floor button 1.56 m across: stepped steel base ring, eight indicator lamps in the rim, and a domed pad that sinks 6 cm when pressed (animated).', use: 'Holding doors and devices open with a cube or the player.',
    interactive: 'Visual for the game\'s FloorButton (the press is detected by the game); play "press" or drive node pad.',
    build(k) {
      cyl(k, 0.78, 0.8, 0.08, [0, 0.04, 0], 'metal_dark', { seg: 32 }); cyl(k, 0.7, 0.74, 0.06, [0, 0.1, 0], 'paint_grey', { seg: 32 });
      for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; box(k, [0.08, 0.02, 0.04], [Math.cos(a) * 0.72, 0.135, Math.sin(a) * 0.72], 'light_blue', { rot: [0, -a, 0] }); }
      bolts(k, ring(16, 0.76, (a, b) => [a, 0.085, b]), 0.012, 0.02, 'metal_steel', { axis: 'y' });
      k.node('pad', [0, 0.13, 0]);
      cyl(k, 0.55, 0.58, 0.06, [0, 0.03, 0], 'plastic_white', { seg: 32 }); lathe(k, [[0.55, 0], [0.5, 0.03], [0.001, 0.045]], [0, 0.06, 0], 'plastic_white', { seg: 32 });
      torus(k, 0.4, 0.01, [0, 0.085, 0], 'paint_grey', { rot: [PI / 2, 0, 0], seg: 28, tseg: 3, detail: true });
      k.at('root'); k.collide({ type: 'cyl', r: 0.8, h: 0.2, pos: [0, 0.1, 0] });
      return { animations: [clip('press', [slide('pad', [0, 0.13, 0], [0, 0.07, 0], 2)])] };
    },
  },
  pedestal_button: {
    title: 'Pedestal button', desc: '1.0 m pedestal switch: weighted base with cable conduit, fluted column, a cap with a large red push button that dips when pressed (animated) and a ring of countdown pips.', use: 'Timed doors, droppers, one-shot devices.',
    interactive: 'Visual for the game\'s Pedestal / PedestalSwitch (the game handles the press and timer).',
    build(k) {
      cyl(k, 0.3, 0.34, 0.08, [0, 0.04, 0], 'metal_dark', { seg: 20 }); pipe(k, [0.25, 0.03, 0], [0.7, 0.03, 0], 0.03, 'rubber', { seg: 6 });
      lathe(k, [[0.12, 0.08], [0.1, 0.2], [0.09, 0.8], [0.14, 0.88]], [0, 0, 0], 'plastic_white', { seg: 18 });
      for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; box(k, [0.015, 0.6, 0.015], [Math.cos(a) * 0.098, 0.5, Math.sin(a) * 0.098], 'paint_grey', { detail: true }); }
      cyl(k, 0.2, 0.17, 0.1, [0, 0.93, 0], 'plastic_white', { seg: 20 });
      for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; sphere(k, 0.012, [Math.cos(a) * 0.185, 0.96, Math.sin(a) * 0.185], 'light_amber', { seg: 6, rings: 4, detail: true }); }
      k.node('cap', [0, 0.98, 0]); cyl(k, 0.1, 0.11, 0.04, [0, 0.02, 0], 'paint_red', { seg: 18 }); sphere(k, 0.1, [0, 0.04, 0], 'paint_red', { seg: 18, rings: 6, thetaLength: PI / 2, scl: [1, 0.35, 1] });
      k.at('root'); k.collide({ type: 'cyl', r: 0.2, h: 1.0, pos: [0, 0.5, 0] });
      return { animations: [clip('press', [slide('cap', [0, 0.98, 0], [0, 0.95, 0], 1.2)])] };
    },
  },
  wall_button: {
    title: 'Wall button', desc: 'Wall-mounted push switch: bolted backplate with hazard frame, a big square button that pushes in (animated), a status lamp and a stencilled arrow.', use: 'Doors and devices operated from a wall; good portal-through targets.',
    interactive: 'Natural press point for the game\'s switch op.',
    build(k) {
      box(k, [0.5, 0.6, 0.06], [0, 0, 0.03], 'paint_grey'); for (let i = 0; i < 6; i++) box(k, [0.5, 0.06, 0.065], [0, -0.27 + (i % 2) * 0.54, 0.03], i % 2 ? 'hazard' : 'hazard_black', { detail: true });
      bolts(k, [[-0.2, 0.22, 0.065], [0.2, 0.22, 0.065], [-0.2, -0.22, 0.065], [0.2, -0.22, 0.065]], 0.015, 0.015, 'metal_steel');
      box(k, [0.28, 0.28, 0.05], [0, -0.02, 0.07], 'metal_dark');
      k.node('button', [0, -0.02, 0.1]); box(k, [0.22, 0.22, 0.06], [0, 0, 0], 'paint_blue', { r: 0.02 }); k.at('root');
      sphere(k, 0.03, [0, 0.19, 0.07], 'light_green', { seg: 8, rings: 5 });
      return { animations: [clip('press', [slide('button', [0, -0.02, 0.1], [0, -0.02, 0.07], 0.8)])] };
    },
  },
  pressure_plate: {
    title: 'Pressure plate', desc: 'Flush 1.2 m square pressure plate: hazard-striped frame, ribbed steel tread plate that sinks 4 cm (animated), and corner indicator lamps.', use: 'Floor triggers for traps, gates and timed events.',
    interactive: 'Pair with the game\'s trigger or FloorButton op.',
    build(k) {
      for (const s of [-1, 1]) { box(k, [1.4, 0.04, 0.1], [0, 0.02, s * 0.65], 'hazard'); box(k, [0.1, 0.04, 1.2], [s * 0.65, 0.02, 0], 'hazard'); }
      for (let i = 0; i < 12; i++) box(k, [0.05, 0.042, 0.1], [-0.6 + i * 0.11, 0.02, 0.65], 'hazard_black', { rot: [0, 0.6, 0], detail: true });
      for (const [x, z] of [[-0.65, -0.65], [0.65, -0.65], [-0.65, 0.65], [0.65, 0.65]]) cyl(k, 0.04, 0.04, 0.045, [x, 0.025, z], 'light_red', { seg: 10 });
      k.node('plate', [0, 0.03, 0]); box(k, [1.18, 0.06, 1.18], [0, 0, 0], 'metal_steel'); for (let i = 0; i < 10; i++) box(k, [0.04, 0.01, 1.1], [-0.5 + i * 0.11, 0.035, 0], 'metal_galv', { detail: true });
      k.at('root'); k.collide({ type: 'box', min: [-0.7, 0, -0.7], max: [0.7, 0.06, 0.7] });
      return { animations: [clip('press', [slide('plate', [0, 0.03, 0], [0, -0.01, 0], 1.5)])] };
    },
  },
  lever_switch: {
    title: 'Lever switch', desc: 'Old knife-style lever on a floor post: cast housing, a long lever arm with a rubber grip that throws through 90° (animated), and two lamps for on and off.', use: 'Manual switches in the old facility.',
    interactive: 'Natural press point for the game\'s switch op.',
    build(k) {
      box(k, [0.3, 0.05, 0.3], [0, 0.025, 0], 'metal_dark'); box(k, [0.14, 1.0, 0.14], [0, 0.55, 0], 'paint_green'); box(k, [0.3, 0.3, 0.22], [0, 1.15, 0], 'paint_green', { r: 0.03 });
      for (const [x, m] of [[-0.09, 'light_red'], [0.09, 'light_dead']]) sphere(k, 0.03, [x, 1.25, 0.11], m, { seg: 8, rings: 5 });
      k.node('lever', [0, 1.1, 0.12]); box(k, [0.04, 0.04, 0.06], [0, 0, 0], 'metal_steel'); box(k, [0.03, 0.45, 0.03], [0, 0.22, 0.03], 'metal_steel'); cyl(k, 0.03, 0.03, 0.12, [0, 0.45, 0.03], 'rubber', { seg: 10 });
      k.at('root'); k.collide({ type: 'box', min: [-0.15, 0, -0.15], max: [0.15, 1.3, 0.15] });
      return { animations: [clip('throw', [swing('lever', 'x', 0.75, 3)])] };
    },
  },
};

const lasers_and_puzzle_devices = {
  laser_emitter: {
    title: 'Laser emitter', desc: '0.7 m wall-mounted laser housing: finned body, angled front with a lens barrel and red-hot focusing ring, status lights and a power conduit. Faces +Z.', use: 'Laser puzzles.',
    interactive: 'Visual for the game\'s LaserEmitter (the game casts the beam from the lens along +Z).',
    build(k) {
      box(k, [0.7, 0.7, 0.35], [0, 0, -0.17], 'paint_grey', { r: 0.03 }); for (let i = 0; i < 6; i++) box(k, [0.72, 0.03, 0.25], [0, -0.25 + i * 0.1, -0.2], 'metal_dark', { detail: true });
      lathe(k, [[0.32, 0], [0.3, 0.08], [0.2, 0.18], [0.16, 0.2]], [0, 0, 0], 'plastic_white', { rot: [PI / 2, 0, 0], seg: 20, both: true });
      cyl(k, 0.12, 0.13, 0.15, [0, 0, 0.27], 'metal_dark', { rot: [PI / 2, 0, 0], seg: 16 }); torus(k, 0.11, 0.02, [0, 0, 0.35], 'laser', { seg: 18, tseg: 4 }); cyl(k, 0.08, 0.08, 0.01, [0, 0, 0.35], 'laser', { rot: [PI / 2, 0, 0], seg: 12 });
      for (const x of [-0.25, 0.25]) sphere(k, 0.025, [x, 0.26, 0.02], 'light_red', { seg: 8, rings: 5 });
      pipe(k, [0.2, -0.35, -0.2], [0.2, -0.8, -0.2], 0.04, 'rubber', { seg: 6 });
      k.collide({ type: 'box', min: [-0.35, -0.35, -0.35], max: [0.35, 0.35, 0.36] });
    },
  },
  laser_receiver: {
    title: 'Laser receiver', desc: '0.9 m wall receiver: square plate with a hemispherical collector dome in a cage, eight segment lights that light up around it, and cooling slots. Faces +Z.', use: 'Laser puzzles; opens doors when hit.',
    interactive: 'Visual for the game\'s LaserReceiver; the segment lights can be swapped to a lit material when powered.',
    build(k) {
      box(k, [0.9, 0.9, 0.15], [0, 0, 0.075], 'paint_grey', { r: 0.03 }); box(k, [0.6, 0.6, 0.05], [0, 0, 0.17], 'metal_dark');
      sphere(k, 0.22, [0, 0, 0.19], 'glass_dirty', { seg: 18, rings: 8, thetaLength: PI / 2, rot: [PI / 2, 0, 0] }); sphere(k, 0.12, [0, 0, 0.19], 'laser', { seg: 12, rings: 6, thetaLength: PI / 2, rot: [PI / 2, 0, 0] });
      for (let i = 0; i < 4; i++) torus(k, 0.235, 0.01, [0, 0, 0.19], 'metal_steel', { rot: [0, 0, i * PI / 4], arc: PI, seg: 12, tseg: 3 });
      for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; box(k, [0.1, 0.04, 0.02], [Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.16], 'light_dead', { rot: [0, 0, a] }); }
      for (let i = 0; i < 5; i++) box(k, [0.02, 0.15, 0.01], [-0.4 + 0, -0.35 + i * 0.0, 0.155], 'metal_dark', { detail: true });
      k.collide({ type: 'box', min: [-0.45, -0.45, 0], max: [0.45, 0.45, 0.3] });
    },
  },
  hardlight_bridge_emitter: {
    title: 'Hard-light bridge emitter', desc: '2.2 m wide floor-edge emitter: angled housing with a glowing emission slot, side end caps with conduits, and a translucent 4 m bridge segment (show or hide the "bridge" node).', use: 'Light bridges across pits; walls of light that block or carry.',
    interactive: 'Visual for the game\'s BridgeEmitter; node "bridge" is the light surface (the game builds the real collider and length).',
    build(k) {
      box(k, [2.2, 0.35, 0.5], [0, 0.175, -0.25], 'plastic_white', { r: 0.04 }); box(k, [2.0, 0.05, 0.06], [0, 0.3, 0.0], 'hardlight');
      for (const s of [-1, 1]) { box(k, [0.15, 0.45, 0.6], [s * 1.12, 0.22, -0.25], 'metal_dark', { r: 0.03 }); pipe(k, [s * 1.12, 0.1, -0.5], [s * 1.12, 0.1, -1.0], 0.05, 'rubber', { seg: 6 }); }
      for (let i = 0; i < 9; i++) box(k, [0.04, 0.2, 0.01], [-0.8 + i * 0.2, 0.17, 0.005], 'metal_dark', { detail: true });
      k.node('bridge', [0, 0.3, 0]); box(k, [2.0, 0.03, 4.0], [0, 0, 2.0], 'hardlight'); for (let i = 1; i < 8; i++) box(k, [2.0, 0.032, 0.02], [0, 0, i * 0.5], 'light_blue', { detail: true });
      k.at('root'); k.collide({ type: 'box', min: [-1.2, 0, -0.55], max: [1.2, 0.45, 0.05] }); k.collide({ type: 'box', min: [-1, 0.285, 0], max: [1, 0.315, 4], node: 'bridge' });
    },
  },
  excursion_funnel_emitter: {
    title: 'Gravity conduit emitter', desc: 'Wall ring emitter 2.4 m across: a thick housing ring with coolant ribs, three counter-rotating inner rings (animated), and a translucent beam sleeve showing the tractor field. Faces +Z.', use: 'Carrying the player and objects through the air (the game\'s gravity conduit).',
    interactive: 'Visual for the game\'s GravityConduit; the game moves bodies along its axis and can reverse it.',
    build(k) {
      torus(k, 1.05, 0.18, [0, 0, 0.1], 'plastic_white', { seg: 36, tseg: 10 }); box(k, [2.6, 2.6, 0.12], [0, 0, -0.06], 'paint_grey');
      for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; box(k, [0.08, 0.3, 0.3], [Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0.05], 'metal_dark', { rot: [0, 0, a], detail: true }); }
      ['ring_a', 'ring_b', 'ring_c'].forEach((n, i) => { k.node(n, [0, 0, 0.1 + i * 0.06]); torus(k, 0.85 - i * 0.15, 0.035, [0, 0, 0], i === 1 ? 'light_blue' : 'metal_steel', { seg: 30, tseg: 5 }); for (let j = 0; j < 4; j++) box(k, [0.12, 0.05, 0.05], [Math.cos(j * PI / 2) * (0.85 - i * 0.15), Math.sin(j * PI / 2) * (0.85 - i * 0.15), 0], 'metal_dark', { detail: true }); k.at('root'); });
      cyl(k, 0.95, 0.95, 3, [0, 0, 1.7], 'hardlight', { rot: [PI / 2, 0, 0], seg: 24, open: true, detail: true });
      k.collide({ type: 'box', min: [-1.3, -1.3, -0.12], max: [1.3, 1.3, 0.3] });
      return { animations: [clip('flow', [spin('ring_a', 'z', 0.3), spin('ring_b', 'z', -0.5), spin('ring_c', 'z', 0.8)])] };
    },
  },
  energy_pellet_emitter: {
    title: 'Energy orb launcher', desc: 'Wall launcher for bouncing energy orbs: square housing with a flared barrel, a caged glowing orb ready in the chamber (pulsing, animated), and warning stripes. Fires along +Z.', use: 'Orb puzzles: bounce orbs off portals into catchers.',
    interactive: 'Visual for the game\'s OrbLauncher.',
    build(k) {
      box(k, [0.8, 0.8, 0.4], [0, 0, 0.2], 'paint_grey', { r: 0.04 }); for (let i = 0; i < 8; i++) box(k, [0.1, 0.04, 0.41], [-0.35 + i * 0.1, 0.38, 0.2], i % 2 ? 'hazard_black' : 'hazard', { detail: true });
      lathe(k, [[0.2, 0], [0.22, 0.15], [0.3, 0.28], [0.28, 0.3]], [0, 0, 0.4], 'metal_dark', { rot: [PI / 2, 0, 0], seg: 20, both: true });
      for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; pipe(k, [Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0.4], [Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0.68], 0.008, 'metal_steel', { seg: 4 }); }
      k.node('orb', [0, 0, 0.55]); sphere(k, 0.12, [0, 0, 0], 'light_amber', { seg: 14, rings: 10 }); sphere(k, 0.15, [0, 0, 0], 'glass', { seg: 14, rings: 8 });
      k.at('root'); k.collide({ type: 'box', min: [-0.4, -0.4, 0], max: [0.4, 0.4, 0.7] });
      return { animations: [clip('pulse', [spin('orb', 'y', 1.5)])] };
    },
  },
  energy_pellet_catcher: {
    title: 'Energy orb catcher', desc: 'Wall socket that catches orbs: deep funnel mouth with a three-jaw clamp that closes when an orb arrives (animated), receiver coil and status ring.', use: 'Orb puzzles; powers devices when it catches an orb.',
    interactive: 'Visual for the game\'s OrbCatcher.',
    build(k) {
      box(k, [0.9, 0.9, 0.2], [0, 0, 0.1], 'paint_grey', { r: 0.04 });
      lathe(k, [[0.38, 0.0], [0.36, 0.08], [0.18, 0.3], [0.16, 0.32]], [0, 0, 0.5], 'plastic_white', { rot: [-PI / 2, 0, 0], seg: 20, both: true });
      for (let i = 0; i < 5; i++) torus(k, 0.14, 0.012, [0, 0, 0.2 + i * 0.03], 'copper', { seg: 16, tseg: 3, detail: true });
      torus(k, 0.4, 0.02, [0, 0, 0.21], 'light_amber', { seg: 28, tseg: 4 });
      for (let i = 0; i < 3; i++) { const n = 'jaw' + i, a = i / 3 * PI * 2; k.node(n, [Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.5]); box(k, [0.06, 0.12, 0.08], [0, 0, 0], 'metal_dark', { rot: [0, 0, a] }); k.at('root'); }
      k.collide({ type: 'box', min: [-0.45, -0.45, 0], max: [0.45, 0.45, 0.5] });
      return { animations: [clip('clamp', [0, 1, 2].map(i => { const a = i / 3 * PI * 2; return slide('jaw' + i, [Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.5], [Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.5], 2); }))] };
    },
  },
  catapult: {
    title: 'Launch plate (catapult)', desc: 'Floor catapult 1.6 m: armoured base with hydraulic rams, a hinged launch plate that snaps up 60° (animated) and springs back, arrow lights showing the launch direction.', use: 'Throwing the player or cubes along an arc to a target.',
    interactive: 'Visual for the game\'s LaunchPad; the game applies the launch velocity.',
    build(k) {
      box(k, [1.6, 0.18, 1.6], [0, 0.09, 0], 'metal_dark', { r: 0.03 }); for (const s of [-1, 1]) box(k, [0.1, 0.2, 1.6], [s * 0.8, 0.1, 0], 'paint_yellow');
      for (let i = 0; i < 3; i++) extrude(k, [[-0.12, 0], [0.12, 0], [0, 0.15]], 0.01, [0, 0.185, -0.4 + i * 0.25], 'light_orange', { rot: [-PI / 2, 0, 0], detail: true });
      for (const x of [-0.45, 0.45]) { cyl(k, 0.07, 0.07, 0.5, [x, 0.3, 0.15], 'paint_red', { rot: [0.9, 0, 0], seg: 10 }); }
      k.node('plate', [0, 0.2, 0.7]); box(k, [1.4, 0.06, 1.4], [0, 0.03, -0.7], 'plastic_white', { r: 0.02 }); box(k, [1.2, 0.065, 0.1], [0, 0.03, -1.3], 'hazard', { detail: true });
      for (const x of [-0.5, 0, 0.5]) cyl(k, 0.04, 0.04, 0.2, [x, 0, 0], 'metal_steel', { rot: [0, 0, PI / 2], seg: 8 });
      k.at('root'); k.collide({ type: 'box', min: [-0.8, 0, -0.8], max: [0.8, 0.26, 0.8] });
      return { animations: [clip('launch', [swing('plate', 'x', 0.52, 2)])] };
    },
  },
  pneumatic_device: {
    title: 'Pneumatic cube dropper', desc: 'Ceiling dropper: 1.2 m glass tube with brass bands holding a cube, a ribbed collar and a five-leaf iris hatch at the bottom that opens (animated).', use: 'Delivering cubes and objects from the ceiling.',
    interactive: 'Visual for the game\'s Dropper (the game spawns and drops the object).',
    build(k) {
      cyl(k, 0.62, 0.62, 1.2, [0, 0.6, 0], 'glass', { seg: 20, open: true });
      for (const y of [0.15, 0.6, 1.05]) torus(k, 0.64, 0.04, [0, y, 0], 'brass', { rot: [PI / 2, 0, 0], seg: 22, tseg: 4 });
      cyl(k, 0.8, 0.8, 0.3, [0, 1.35, 0], 'paint_grey', { seg: 20 }); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; box(k, [0.06, 0.3, 0.1], [Math.cos(a) * 0.8, 1.35, Math.sin(a) * 0.8], 'metal_dark', { rot: [0, -a, 0], detail: true }); }
      torus(k, 0.66, 0.08, [0, 0, 0], 'metal_dark', { rot: [PI / 2, 0, 0], seg: 22, tseg: 5 });
      for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; k.node('leaf' + i, [Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3]); extrude(k, [[-0.3, -0.05], [0.3, -0.05], [0.1, 0.4], [-0.1, 0.4]], 0.02, [0, 0, 0], 'metal_steel', { rot: [-PI / 2, 0, -a - PI / 2] }); k.at('root'); }
      k.collide({ type: 'cyl', r: 0.8, h: 1.5, pos: [0, 0.75, 0] });
      return { animations: [clip('open', [0, 1, 2, 3, 4].map(i => { const a = i / 5 * PI * 2; return slide('leaf' + i, [Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3], [Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62], 3); }))] };
    },
  },
  emancipation_field_emitter: {
    title: 'Purge field emitter', desc: 'Doorway field frame 3 x 3.2 m: two emitter posts with blue emitter strips and vent caps, a lintel conduit, and a shimmering translucent field plane that wavers (animated). Destroys carried objects that pass.', use: 'Chamber exits: the player passes, cubes and portals do not.',
    interactive: 'Visual for the game\'s PurgeField (the game handles fizzling).',
    build(k) {
      for (const s of [-1, 1]) { box(k, [0.25, 3.2, 0.35], [s * 1.6, 1.6, 0], 'plastic_white', { r: 0.03 }); box(k, [0.04, 2.9, 0.12], [s * 1.47, 1.6, 0], 'light_blue'); cyl(k, 0.14, 0.18, 0.15, [s * 1.6, 3.27, 0], 'metal_dark', { seg: 12 }); for (let i = 0; i < 6; i++) box(k, [0.27, 0.02, 0.37], [s * 1.6, 0.4 + i * 0.5, 0], 'metal_dark', { detail: true }); }
      box(k, [3.45, 0.2, 0.25], [0, 3.3, 0], 'metal_dark');
      k.node('field', [0, 1.6, 0]); box(k, [2.9, 2.9, 0.01], [0, 0, 0], 'hardlight'); for (let i = 0; i < 6; i++) box(k, [2.9, 0.02, 0.012], [0, -1.25 + i * 0.5, 0], 'light_blue', { detail: true });
      k.at('root'); for (const s of [-1, 1]) k.collide({ type: 'box', min: [s * 1.6 - 0.13, 0, -0.18], max: [s * 1.6 + 0.13, 3.2, 0.18] });
      return { animations: [clip('shimmer', [slide('field', [0, 1.6, 0], [0, 1.62, 0.02], 0.6)])] };
    },
  },
  puzzle_door: {
    title: 'Mechanical chamber door', desc: '2.6 x 3 m chamber door: thick frame with status lights, three interlocking panels that retract (top up, two sides out, animated), hazard edging and a central locking hub that turns.', use: 'Chamber entrances and exits, gates between puzzle stages.',
    interactive: 'Visual for the game\'s Door; play "open" when the game opens it.',
    build(k) {
      for (const s of [-1, 1]) box(k, [0.35, 3.3, 0.6], [s * 1.48, 1.65, 0], 'plastic_white', { r: 0.03 }); box(k, [3.3, 0.4, 0.6], [0, 3.2, 0], 'plastic_white', { r: 0.03 });
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(k, [0.05, 0.25, 0.02], [s * 1.32, 0.6 + i * 0.6, 0.3], 'light_dead', { detail: i > 1 });
      k.node('top', [0, 2.2, 0]); box(k, [2.6, 1.6, 0.18], [0, 0.0, 0], 'paint_grey'); box(k, [2.6, 0.1, 0.19], [0, -0.75, 0], 'hazard', { detail: true }); k.at('root');
      for (const [n, s] of [['left', -1], ['right', 1]]) { k.node(n, [s * 0.65, 0.7, 0]); box(k, [1.3, 1.4, 0.16], [0, 0, 0], 'paint_grey'); box(k, [0.08, 1.4, 0.17], [-s * 0.61, 0, 0], 'hazard_black', { detail: true }); k.at('root'); }
      k.node('hub', [0, 1.4, 0.12]); cyl(k, 0.35, 0.35, 0.1, [0, 0, 0], 'metal_dark', { rot: [PI / 2, 0, 0], seg: 20 }); for (let i = 0; i < 4; i++) box(k, [0.6, 0.08, 0.04], [0, 0, 0.06], 'metal_steel', { rot: [0, 0, i * PI / 4] }); k.at('root');
      for (const s of [-1, 1]) k.collide({ type: 'box', min: [s * 1.48 - 0.18, 0, -0.3], max: [s * 1.48 + 0.18, 3.3, 0.3] });
      k.collide({ type: 'box', min: [-1.3, 0, -0.1], max: [1.3, 3.0, 0.1], note: 'door leaf (remove when open)' });
      return { animations: [clip('open', [slide('top', [0, 2.2, 0], [0, 3.6, 0], 4), slide('left', [-0.65, 0.7, 0], [-2.0, 0.7, 0], 4), slide('right', [0.65, 0.7, 0], [2.0, 0.7, 0], 4), spin('hub', 'z', 0.25, { duration: 4 })])] };
    },
  },
};

const turrets_and_cameras = {
  turret: {
    title: 'Sentry turret', desc: 'Original sentry design 0.9 m tall: a slim upright capsule body in off-white with a dark visor band, a single amber sensor eye that scans (animated), two slatted gun pods that slide out from the sides (animated), and three thin splayed legs with pad feet.', use: 'Guarding rooms; can be knocked over or carried.',
    interactive: 'Visual for the game\'s Sentry (collider 0.40 x 0.90 x 0.34 m, centre at 0.45 m).',
    build(k) {
      for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2 + PI / 2; tube(k, [[Math.cos(a) * 0.05, 0.3, Math.sin(a) * 0.04], [Math.cos(a) * 0.16, 0.15, Math.sin(a) * 0.13], [Math.cos(a) * 0.19, 0.02, Math.sin(a) * 0.15]], 0.015, 'metal_dark', { seg: 5, tseg: 8 }); cyl(k, 0.04, 0.045, 0.02, [Math.cos(a) * 0.19, 0.01, Math.sin(a) * 0.15], 'rubber', { seg: 8 }); }
      lathe(k, [[0.001, 0.26], [0.1, 0.28], [0.15, 0.38], [0.16, 0.55], [0.14, 0.75], [0.08, 0.86], [0.001, 0.9]], [0, 0, 0], 'plastic_white', { seg: 20 });
      box(k, [0.24, 0.1, 0.1], [0, 0.62, 0.12], 'plastic_dark', { r: 0.03 });
      k.node('eye', [0, 0.62, 0.165]); sphere(k, 0.03, [0, 0, 0], 'light_amber', { seg: 10, rings: 6 }); box(k, [0.08, 0.01, 0.01], [0, 0, 0.02], 'light_amber', { detail: true }); k.at('root');
      for (const [n, s] of [['pod_l', -1], ['pod_r', 1]]) { k.node(n, [s * 0.1, 0.52, 0]); box(k, [0.08, 0.22, 0.2], [0, 0, 0], 'plastic_white', { r: 0.02 }); for (let i = 0; i < 4; i++) box(k, [0.082, 0.015, 0.18], [0, -0.08 + i * 0.05, 0], 'plastic_dark', { detail: true }); for (const y of [-0.05, 0.05]) cyl(k, 0.012, 0.012, 0.06, [s * 0.02, y, 0.11], 'metal_dark', { rot: [PI / 2, 0, 0], seg: 6 }); k.at('root'); }
      sphere(k, 0.02, [0, 0.82, -0.08], 'light_red', { seg: 6, rings: 4, detail: true });
      k.collide({ type: 'box', min: [-0.2, 0, -0.17], max: [0.2, 0.9, 0.17] });
      return { animations: [clip('scan', [swing('eye', 'y', 0.4, 3)]), clip('deploy', [slide('pod_l', [-0.1, 0.52, 0], [-0.17, 0.52, 0], 1.5), slide('pod_r', [0.1, 0.52, 0], [0.17, 0.52, 0], 1.5)])] };
    },
  },
  security_camera: {
    title: 'Security camera', desc: 'Wall-mounted surveillance camera: bracket and swivel arm, a boxy weatherproof housing with sun hood, a lens with a red tally light, panning back and forth (animated).', use: 'Watching the player from walls and ceilings (the overseer\'s eyes).',
    interactive: 'Node "head" can be aimed at the player by game code.',
    build(k) {
      box(k, [0.16, 0.22, 0.04], [0, 0, 0.02], 'metal_dark'); box(k, [0.05, 0.05, 0.25], [0, 0, 0.16], 'metal_dark');
      k.node('head', [0, -0.05, 0.3]); sphere(k, 0.04, [0, 0.03, 0], 'metal_dark', { seg: 8, rings: 5 });
      box(k, [0.14, 0.13, 0.32], [0, -0.04, 0.12], 'plastic_white', { r: 0.02, rot: [0.3, 0, 0] }); box(k, [0.17, 0.015, 0.36], [0, 0.03, 0.13], 'plastic_white', { rot: [0.3, 0, 0] });
      cyl(k, 0.045, 0.045, 0.03, [0, -0.1, 0.28], 'plastic_dark', { rot: [PI / 2 + 0.3, 0, 0], seg: 14 }); cyl(k, 0.035, 0.035, 0.032, [0, -0.1, 0.28], 'glass', { rot: [PI / 2 + 0.3, 0, 0], seg: 14 });
      sphere(k, 0.01, [0.05, -0.04, 0.29], 'light_red', { seg: 6, rings: 4 });
      k.at('root');
      return { animations: [clip('pan', [swing('head', 'y', 0.7, 8)])] };
    },
  },
};

const lighting = {
  fluorescent_ceiling_light: {
    title: 'Fluorescent ceiling light', desc: '1.25 m recessed twin-tube fluorescent troffer: steel tray, two glowing tubes with end caps, and a louvred diffuser grid. Hangs from y = 0 downward.', use: 'Offices, corridors, labs (add a RectAreaLight or point light in game).', collision: 'none',
    build(k) {
      box(k, [1.25, 0.08, 0.32], [0, -0.04, 0], 'paint_offwhite');
      for (const z of [-0.07, 0.07]) { cyl(k, 0.016, 0.016, 1.15, [0, -0.09, z], 'light_white', { rot: [0, 0, PI / 2], seg: 8 }); for (const s of [-1, 1]) box(k, [0.03, 0.04, 0.04], [s * 0.59, -0.08, z], 'metal_steel', { detail: true }); }
      for (let i = 0; i < 12; i++) box(k, [0.006, 0.04, 0.3], [-0.55 + i * 0.1, -0.11, 0], 'metal_steel', { detail: true }); box(k, [1.2, 0.04, 0.006], [0, -0.11, 0], 'metal_steel', { detail: true });
    },
  },
  industrial_hanging_light: {
    title: 'Industrial pendant lamp', desc: 'Enamelled dome pendant on a 1.5 m chain: green outside, white inside, a cage guard over the bulb, swaying gently (animated). Hangs from y = 0.', use: 'Workshops, mines, pump halls.', collision: 'none',
    build(k) {
      cyl(k, 0.08, 0.08, 0.03, [0, -0.015, 0], 'metal_dark', { seg: 12 });
      k.node('lamp', [0, -0.03, 0]);
      for (let i = 0; i < 14; i++) torus(k, 0.025, 0.006, [0, -0.04 - i * 0.1, 0], 'metal_dark', { rot: [0, (i % 2) * PI / 2, 0], seg: 8, tseg: 3 });
      lathe(k, [[0.05, 0], [0.06, -0.06], [0.2, -0.15], [0.3, -0.25], [0.31, -0.27]], [0, -1.45, 0], 'paint_green', { seg: 22 });
      lathe(k, [[0.3, -0.255], [0.19, -0.14], [0.055, -0.055]], [0, -1.452, 0], 'paint_offwhite', { seg: 22 });
      sphere(k, 0.07, [0, -1.66, 0], 'light_warm', { seg: 12, rings: 8 });
      for (let i = 0; i < 4; i++) torus(k, 0.09, 0.005, [0, -1.66, 0], 'metal_dark', { rot: [0, i * PI / 4, 0], arc: PI, seg: 10, tseg: 3, detail: true });
      return { animations: [clip('sway', [swing('lamp', 'z', 0.05, 4)])] };
    },
  },
  emergency_light: {
    title: 'Emergency beacon', desc: 'Rotating emergency beacon: wall bracket, base with a spinning reflector (animated) behind an amber dome, and a twin-head floodlight unit with battery box below.', use: 'Corridors, alarm sequences, power-failure areas.', collision: 'none',
    build(k) {
      box(k, [0.4, 0.25, 0.12], [0, 0, 0.06], 'paint_red', { r: 0.02 }); for (const s of [-1, 1]) { cyl(k, 0.05, 0.06, 0.1, [s * 0.12, -0.05, 0.15], 'plastic_dark', { rot: [PI / 2 + 0.4, 0, 0], seg: 12 }); cyl(k, 0.045, 0.045, 0.01, [s * 0.12, -0.07, 0.2], 'light_white', { rot: [PI / 2 + 0.4, 0, 0], seg: 12 }); }
      box(k, [0.08, 0.15, 0.15], [0, 0.2, 0.08], 'metal_dark'); cyl(k, 0.09, 0.09, 0.06, [0, 0.3, 0.1], 'plastic_dark', { seg: 14 });
      k.node('reflector', [0, 0.38, 0.1]); box(k, [0.11, 0.06, 0.02], [0, 0, 0.03], 'metal_steel'); sphere(k, 0.02, [0, 0, 0], 'light_amber', { seg: 6, rings: 4 }); k.at('root');
      sphere(k, 0.085, [0, 0.33, 0.1], 'glass', { seg: 14, rings: 8, thetaLength: PI / 2 }); cyl(k, 0.085, 0.085, 0.06, [0, 0.36, 0.1], 'light_amber', { seg: 14, open: true });
      return { animations: [clip('spin', [spin('reflector', 'y', 1.5)])] };
    },
  },
  red_warning_light: {
    title: 'Red warning light', desc: 'Caged red warning lamp: round wall base, a ribbed red glass lens behind a wire guard, and a small label plate.', use: 'Beside doors, hazards, test-element alarms.', collision: 'none',
    build(k) {
      cyl(k, 0.1, 0.11, 0.04, [0, 0, 0.02], 'metal_dark', { rot: [PI / 2, 0, 0], seg: 16 });
      lathe(k, [[0.08, 0], [0.085, 0.05], [0.07, 0.11], [0.001, 0.13]], [0, 0, 0.04], 'light_red', { rot: [PI / 2, 0, 0], seg: 16 });
      for (let i = 0; i < 4; i++) torus(k, 0.095, 0.005, [0, 0, 0.04], 'metal_dark', { rot: [0, PI / 2, i * PI / 4], arc: PI, seg: 10, tseg: 3 });
      box(k, [0.1, 0.025, 0.005], [0, -0.14, 0.003], 'brass', { detail: true });
    },
  },
  blue_indicator_light: {
    title: 'Blue indicator light strip', desc: 'Wall indicator: a 0.6 m housing with five square blue lamps in a row and a dotted connector rail (the classic "wire" that tells the player what a button powers).', use: 'Between buttons and the devices they power; along walls.', collision: 'none',
    build(k) {
      box(k, [0.6, 0.12, 0.04], [0, 0, 0.02], 'paint_grey', { r: 0.01 });
      for (let i = 0; i < 5; i++) box(k, [0.07, 0.07, 0.02], [-0.22 + i * 0.11, 0, 0.045], 'light_blue');
      for (let i = 0; i < 10; i++) box(k, [0.04, 0.02, 0.01], [-1.0 + i * 0.08 + (i > 4 ? 1.2 : 0), 0, 0.005], 'light_blue', { detail: true });
    },
  },
  ceiling_spotlight: {
    title: 'Ceiling spotlight', desc: 'Adjustable stage-style spotlight on a ceiling yoke: cylindrical can with cooling fins, barn doors and a bright lens; tilts on the yoke (animated). Hangs from y = 0.', use: 'Pooling light on puzzle elements, test chambers, observation decks.', collision: 'none',
    build(k) {
      box(k, [0.2, 0.04, 0.2], [0, -0.02, 0], 'metal_dark'); cyl(k, 0.03, 0.03, 0.15, [0, -0.11, 0], 'metal_dark', { seg: 8 });
      torus(k, 0.17, 0.015, [0, -0.2, 0], 'metal_dark', { arc: PI, rot: [0, 0, PI], seg: 14, tseg: 4 });
      k.node('can', [0, -0.35, 0]);
      cyl(k, 0.13, 0.13, 0.3, [0, 0, 0], 'plastic_dark', { rot: [PI / 2, 0, 0], seg: 16 }); for (let i = 0; i < 5; i++) torus(k, 0.135, 0.008, [0, 0, -0.1 + i * 0.04], 'metal_dark', { seg: 16, tseg: 3, detail: true });
      cyl(k, 0.11, 0.11, 0.01, [0, 0, 0.155], 'light_white', { rot: [PI / 2, 0, 0], seg: 16 });
      for (let i = 0; i < 4; i++) box(k, [0.18, 0.08, 0.005], [Math.cos(i * PI / 2) * 0.13, Math.sin(i * PI / 2) * 0.13, 0.19], 'metal_dark', { rot: [0, 0, i * PI / 2 + PI / 2], detail: true });
      return { animations: [clip('tilt', [swing('can', 'x', 0.3, 7)])] };
    },
  },
  broken_light_fixture: {
    title: 'Broken light fixture', desc: 'A fluorescent fixture torn from the ceiling: one end still bolted, the other hanging by its cables at an angle, one tube shattered, sparking contact (dangles, animated). Hangs from y = 0.', use: 'Ruined offices and corridors.', collision: 'none', grime: 0.8,
    build(k) {
      box(k, [0.2, 0.06, 0.32], [-0.55, -0.03, 0], 'paint_offwhite');
      k.node('fixture', [-0.55, -0.05, 0]);
      box(k, [1.25, 0.08, 0.32], [0.6, -0.04, 0], 'paint_offwhite', { rot: [0, 0, -0.75] });
      cyl(k, 0.016, 0.016, 1.15, [0.6, -0.1, -0.07], 'light_dead', { rot: [0, 0, PI / 2 - 0.75], seg: 8 }); cyl(k, 0.016, 0.016, 0.4, [0.25, 0.05, 0.07], 'light_dead', { rot: [0, 0, PI / 2 - 0.75], seg: 8 });
      sphere(k, 0.03, [0.45, -0.25, 0.07], 'light_white', { seg: 6, rings: 4 });
      k.at('root'); for (const z of [-0.1, 0.1]) tube(k, [[0.6, -0.02, z], [0.7, -0.3, z], [0.85, -0.6, z * 1.5]], 0.006, 'rubber', { seg: 4 });
      return { animations: [clip('dangle', [swing('fixture', 'z', 0.08, 2.5)])] };
    },
  },
  wall_mounted_lamp: {
    title: 'Wall bulkhead lamp', desc: 'Cast-iron bulkhead lamp: oval body with a glass lens behind an eyelid grille, wall plate and conduit entry.', use: 'Tunnels, stairwells, mine galleries, outside doors.', collision: 'none',
    build(k) {
      box(k, [0.3, 0.2, 0.03], [0, 0, 0.015], 'metal_dark'); sphere(k, 0.13, [0, 0, 0.03], 'metal_dark', { seg: 16, rings: 8, scl: [1.2, 0.8, 0.5] });
      sphere(k, 0.11, [0, 0, 0.05], 'light_warm', { seg: 14, rings: 8, scl: [1.15, 0.7, 0.5] });
      for (let i = 0; i < 3; i++) box(k, [0.24, 0.012, 0.03], [0, -0.04 + i * 0.04, 0.1], 'metal_dark', { detail: true });
      pipe(k, [0, 0.1, 0.03], [0, 0.4, 0.03], 0.015, 'metal_galv', { seg: 6 });
    },
  },
  industrial_lighting_housing: {
    title: 'High-bay light housing', desc: 'Large high-bay industrial luminaire: finned aluminium heat-sink driver, a deep 0.6 m reflector bowl, glass cover and a safety chain. Hangs from y = 0.', use: 'Tall halls, pump stations, freight bays.', collision: 'none',
    build(k) {
      cyl(k, 0.04, 0.04, 0.3, [0, -0.15, 0], 'metal_galv', { seg: 8 });
      cyl(k, 0.18, 0.18, 0.2, [0, -0.4, 0], 'metal_galv', { seg: 16 }); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; box(k, [0.06, 0.2, 0.01], [Math.cos(a) * 0.2, -0.4, Math.sin(a) * 0.2], 'metal_galv', { rot: [0, -a + PI / 2, 0], detail: true }); }
      lathe(k, [[0.15, 0], [0.2, -0.1], [0.28, -0.3], [0.3, -0.38]], [0, -0.5, 0], 'metal_steel', { seg: 22 });
      cyl(k, 0.29, 0.29, 0.01, [0, -0.87, 0], 'light_white', { seg: 22 });
      tube(k, [[0.15, -0.5, 0], [0.25, -0.2, 0.02], [0.2, 0, 0]], 0.006, 'metal_dark', { seg: 4, detail: true });
    },
  },
};

const companion_core = {
  companion_core: {
    title: 'Companion personality core', desc: 'Original 0.62 m spherical personality core: an off-white shell split into upper and lower plates over a dark mechanical band, a recessed eye socket with a green illuminated eye, a pixelated iris built from a grid of square cells, a rectangular dark pupil, top and bottom carry handles (mechanical supports), and side attachment ports. The eye looks around and the shell plates open slightly when it talks (animated). Named nodes for game code: eye, pupil, lid_top, lid_bottom, handle_top, handle_bottom, attach_left, attach_right, attach_back.', use: 'The player\'s companion (WREN / the green-eyed adventurer core), plug-in sockets, rail transport.',
    interactive: 'Rig for the game\'s companion: drive "eye" (yaw/pitch) to look at things, "pupil" scale to dilate, lid_top/lid_bottom to emote; plug it into sockets via attach_back.',
    build(k) {
      const R = 0.31;
      sphere(k, R * 0.96, [0, 0, 0], 'metal_dark', { seg: 24, rings: 16 });
      torus(k, R * 0.97, 0.025, [0, 0, 0], 'rubber', { rot: [PI / 2, 0, 0], seg: 32, tseg: 5 });
      for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; if (Math.abs(Math.sin(a)) < 0.3 && Math.cos(a) > 0) continue; box(k, [0.04, 0.03, 0.06], [Math.sin(a) * R * 0.98, 0, Math.cos(a) * R * 0.98], 'metal_steel', { rot: [0, a, 0], detail: true }); }
      // shell plates: upper and lower caps leaving a front opening for the eye
      k.node('lid_top', [0, 0.02, 0]);
      sphere(k, R, [0, 0, 0], 'plastic_white', { seg: 28, rings: 10, thetaLength: PI * 0.42, phiStart: PI * 0.62 - PI / 2 + PI / 2, phiLength: PI * 1.76 });
      sphere(k, R, [0, 0, 0], 'plastic_white', { seg: 12, rings: 6, thetaLength: PI * 0.2 });
      for (let i = 0; i < 6; i++) { const a = PI * 0.75 + i * PI * 0.3; bolts(k, [[Math.sin(a) * R * 0.7, R * 0.72, Math.cos(a) * R * 0.7]], 0.012, 0.01, 'metal_steel', { axis: 'y' }); }
      k.at('root'); k.node('lid_bottom', [0, -0.02, 0]);
      sphere(k, R, [0, 0, 0], 'plastic_white', { seg: 28, rings: 10, thetaStart: PI * 0.58, thetaLength: PI * 0.42, phiStart: PI * 0.62 - PI / 2 + PI / 2, phiLength: PI * 1.76 });
      sphere(k, R, [0, 0, 0], 'plastic_white', { seg: 12, rings: 6, thetaStart: PI * 0.8, thetaLength: PI * 0.2 });
      k.at('root');
      // eye socket ring
      torus(k, 0.15, 0.03, [0, 0, R * 0.86], 'plastic_white', { seg: 30, tseg: 6 });
      torus(k, 0.13, 0.012, [0, 0, R * 0.9], 'metal_steel', { seg: 30, tseg: 4, detail: true });
      // the eye: a lit disc with a pixel-grid iris and a rectangular pupil, on its own node so it can look around
      k.node('eye', [0, 0, R * 0.72]);
      sphere(k, 0.135, [0, 0, 0], 'eye_dark', { seg: 22, rings: 10, thetaLength: PI / 2, rot: [PI / 2, 0, 0] });
      cyl(k, 0.12, 0.12, 0.01, [0, 0, 0.1], 'eye_green', { rot: [PI / 2, 0, 0], seg: 28 });
      const C = 0.026;
      for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) {
        const d = Math.hypot(x, y); if (d > 3.3 || (Math.abs(x) <= 0 && Math.abs(y) <= 1)) continue;
        box(k, [C * 0.82, C * 0.82, 0.008], [x * C, y * C, 0.108], d < 2.2 ? 'light_green' : 'eye_green', { detail: d > 2.9 });
      }
      k.node('pupil', [0, 0, 0.113], 'eye'); box(k, [0.022, 0.06, 0.006], [0, 0, 0], 'eye_dark');
      k.at('eye'); cyl(k, 0.125, 0.125, 0.004, [0, 0, 0.125], 'glass', { rot: [PI / 2, 0, 0], seg: 28 });
      // carry handles (mechanical supports)
      k.at('root');
      for (const [n, s] of [['handle_top', 1], ['handle_bottom', -1]]) {
        k.node(n, [0, s * R * 0.95, 0]);
        torus(k, 0.12, 0.022, [0, s * 0.02, -0.02], 'plastic_white', { arc: PI, rot: [0, 0, s > 0 ? 0 : PI], seg: 18, tseg: 6 });
        for (const x of [-0.12, 0.12]) cyl(k, 0.035, 0.035, 0.05, [x, 0, -0.02], 'metal_dark', { seg: 12 });
        k.at('root');
      }
      // attachment ports
      for (const [n, s] of [['attach_left', -1], ['attach_right', 1]]) { k.node(n, [s * R * 0.97, 0, 0]); cyl(k, 0.06, 0.07, 0.04, [0, 0, 0], 'metal_dark', { rot: [0, 0, PI / 2], seg: 14 }); cyl(k, 0.03, 0.03, 0.045, [0, 0, 0], 'light_green', { rot: [0, 0, PI / 2], seg: 10, detail: true }); k.at('root'); }
      k.node('attach_back', [0, 0, -R * 0.97]); cyl(k, 0.09, 0.1, 0.05, [0, 0, 0], 'metal_dark', { rot: [PI / 2, 0, 0], seg: 16 }); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; cyl(k, 0.012, 0.012, 0.06, [Math.cos(a) * 0.06, Math.sin(a) * 0.06, -0.01], 'brass', { rot: [PI / 2, 0, 0], seg: 6, detail: true }); }
      k.at('root');
      k.collide({ type: 'sphere', r: R, pos: [0, 0, 0] });
      return {
        animations: [
          clip('look_around', [swing('eye', 'y', 0.35, 5)]),
          clip('nod', [swing('eye', 'x', 0.15, 3)]),
          clip('talk', [slide('lid_top', [0, 0.02, 0], [0, 0.035, 0], 0.5), slide('lid_bottom', [0, -0.02, 0], [0, -0.035, 0], 0.5)]),
          clip('idle_bob', [swing('handle_top', 'z', 0.06, 4)]),
        ],
      };
    },
  },
};

export default { storage_cubes, buttons_and_switches, lasers_and_puzzle_devices, turrets_and_cameras, lighting, companion_core };
