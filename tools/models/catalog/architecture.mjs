// Architecture: walls, floors, ceilings, concrete structures, beams, bridges, catwalks, stairs, frames.
// Pivots: wall panels sit on y = 0 with their back face on z = 0 and face +Z; floor panels have their
// walking surface at y = 0; ceiling panels hang below y = 0; everything else stands on y = 0.
import { box, boxMM, cyl, sphere, torus, lathe, extrude, tube, pipe, bolts, grille, rock, ring, noise3, PI } from '../lib.mjs';

// a rectangular concrete panel with chamfered edges, form-tie holes and a recessed seam
function concretePanel(k, w, h, t, m = 'concrete', { ties = true, seam = true } = {}) {
  box(k, [w, h, t], [0, h / 2, t / 2], m, { r: 0.03 });
  if (seam) { box(k, [w * 0.96, 0.03, 0.02], [0, h * 0.5, t + 0.002], 'concrete_dark', { detail: true }); }
  if (ties) for (const x of [-w * 0.33, 0, w * 0.33]) for (const y of [h * 0.2, h * 0.75]) cyl(k, 0.035, 0.035, 0.03, [x, y, t - 0.005], 'concrete_dark', { rot: [PI / 2, 0, 0], seg: 8, detail: true });
  box(k, [w, 0.12, 0.05], [0, 0.06, t + 0.025], 'concrete_dark');           // kicker at the floor
}
// a jagged crack: thin dark slivers along a random walk across the face
function crack(k, x0, y0, len, seed, z, dir = -1) {
  let x = x0, y = y0, a = dir * 1.2;
  for (let i = 0; i < len; i++) {
    const n = noise3(seed, i * 0.7, 0) * 0.9; a += n * 0.6;
    const dx = Math.cos(a) * 0.22, dy = Math.sin(a) * 0.22;
    box(k, [0.24, 0.018 + Math.abs(n) * 0.02, 0.012], [x + dx / 2, y + dy / 2, z], 'concrete_dark', { rot: [0, 0, a], detail: true });
    x += dx; y += dy;
  }
}

const architecture = {
  support_beam: {
    title: 'Support beam (I-beam)', desc: 'Steel I-beam 6 m long with web stiffeners and bolted end plates.', use: 'Ceiling beams, bridge stringers, frame members.',
    build(k) {
      const L = 6, H = 0.42, W = 0.26;
      box(k, [W, 0.03, L], [0, H - 0.015, 0], 'paint_grey'); box(k, [W, 0.03, L], [0, 0.015, 0], 'paint_grey'); box(k, [0.02, H - 0.06, L], [0, H / 2, 0], 'paint_grey');
      for (let z = -L / 2 + 0.5; z < L / 2; z += 1) { box(k, [0.01, H - 0.06, 0.012], [0.06, H / 2, z], 'paint_grey', { detail: true }); box(k, [0.01, H - 0.06, 0.012], [-0.06, H / 2, z], 'paint_grey', { detail: true }); }
      for (const s of [-1, 1]) { box(k, [W + 0.06, H + 0.06, 0.025], [0, H / 2, s * (L / 2 - 0.012)], 'metal_dark'); bolts(k, ring(4, 0.12, (x, y) => [x, H / 2 + y, s * (L / 2 + 0.005)]), 0.018, 0.02, 'metal_steel'); }
      k.collide({ type: 'box', min: [-W / 2, 0, -L / 2], max: [W / 2, H, L / 2] });
    },
  },
  railing: {
    title: 'Railing section', desc: '2 m safety railing: posts with base plates, top rail, mid rail and kick plate.', use: 'Edges of catwalks, galleries and pits.',
    build(k) {
      const L = 2;
      for (const x of [-L / 2 + 0.05, L / 2 - 0.05]) { cyl(k, 0.025, 0.025, 1.05, [x, 0.525, 0], 'paint_yellow', { seg: 10 }); box(k, [0.12, 0.01, 0.12], [x, 0.005, 0], 'metal_dark'); bolts(k, ring(4, 0.04, (a, b) => [x + a, 0.012, b]), 0.008, 0.01, 'metal_steel', { axis: 'y' }); }
      pipe(k, [-L / 2, 1.06, 0], [L / 2, 1.06, 0], 0.024, 'paint_yellow');
      pipe(k, [-L / 2, 0.55, 0], [L / 2, 0.55, 0], 0.018, 'paint_yellow');
      box(k, [L, 0.12, 0.008], [0, 0.07, 0], 'paint_yellow');
      k.collide({ type: 'box', min: [-L / 2, 0, -0.04], max: [L / 2, 1.1, 0.04] });
    },
  },
  ladder: {
    title: 'Wall ladder', desc: '4 m steel ladder with stand-off brackets and a safety cage over the top half.', use: 'Maintenance access, shaft walls.',
    build(k) {
      const H = 4;
      for (const x of [-0.22, 0.22]) box(k, [0.05, H, 0.012], [x, H / 2, 0.18], 'paint_grey');
      for (let y = 0.3; y < H; y += 0.3) cyl(k, 0.014, 0.014, 0.44, [0, y, 0.18], 'metal_steel', { rot: [0, 0, PI / 2], seg: 8 });
      for (const y of [0.4, H / 2, H - 0.3]) for (const x of [-0.22, 0.22]) box(k, [0.04, 0.04, 0.18], [x, y, 0.09], 'metal_dark');
      for (let y = H / 2; y <= H; y += 0.6) torus(k, 0.36, 0.012, [0, y, 0.42], 'paint_grey', { rot: [PI / 2, 0, 0], arc: PI, seg: 14, tseg: 5 });
      for (const a of [0.2, 0.9, 1.6, 2.4, 2.95]) pipe(k, [Math.cos(a) * 0.36, H / 2, 0.42 + Math.sin(a) * 0.36 - 0.0], [Math.cos(a) * 0.36, H, 0.42 + Math.sin(a) * 0.36], 0.01, 'paint_grey', { seg: 6 });
      k.collide({ type: 'box', min: [-0.25, 0, 0.1], max: [0.25, H, 0.25] });
    },
  },
  stairs: {
    title: 'Steel stairs', desc: 'Open steel stair, 12 treads rising 2.4 m over 3 m, checker-plate treads, stringers and handrails.', use: 'Between gallery levels.',
    build(k) {
      const n = 12, rise = 0.2, run = 0.25, W = 1.1;
      for (const s of [-1, 1]) {
        const pts = [[0, 0], [n * run, n * rise], [n * run, n * rise - 0.3], [0.3, -0.0], [0, 0]];
        extrude(k, pts.map(([z, y]) => [z, y]), 0.02, [s * W / 2, 0, 0], 'paint_grey', { rot: [0, PI / 2, 0] });
        for (let i = 0; i <= n; i += 3) cyl(k, 0.02, 0.02, 0.95, [s * (W / 2 + 0.02), i * rise + 0.5, -i * run], 'paint_yellow', { seg: 8 });
        tube(k, [[s * (W / 2 + 0.02), 0.98, 0.1], [s * (W / 2 + 0.02), n * rise + 0.98, -n * run - 0.1]], 0.022, 'paint_yellow', { seg: 8, tseg: 4 });
      }
      for (let i = 0; i < n; i++) {
        box(k, [W, 0.03, run + 0.02], [0, (i + 1) * rise - 0.015, -(i + 0.5) * run], 'metal_galv');
        for (let j = -2; j <= 2; j++) box(k, [0.18, 0.006, 0.02], [j * 0.2, (i + 1) * rise + 0.003, -(i + 0.5) * run], 'metal_galv', { detail: true, rot: [0, 0.5, 0] });
      }
      // collision: a ramp of steps
      for (let i = 0; i < n; i++) k.collide({ type: 'box', min: [-W / 2, 0, -(i + 1) * run], max: [W / 2, (i + 1) * rise, -i * run] });
    },
  },
  catwalk: {
    title: 'Catwalk section', desc: '4 m grated catwalk 1.2 m wide on two channel stringers, with railings both sides and hanger rods.', use: 'Over pits and machinery, between galleries.',
    build(k) {
      const L = 4, W = 1.2;
      for (const s of [-1, 1]) { box(k, [0.06, 0.18, L], [s * W / 2, -0.09, 0], 'paint_grey'); box(k, [0.1, 0.02, L], [s * (W / 2 - 0.02), -0.17, 0], 'paint_grey'); }
      for (let z = -L / 2 + 0.05; z < L / 2; z += 0.05) box(k, [W, 0.03, 0.008], [0, -0.015, z], 'metal_galv', { detail: z % 0.2 > 0.05 });
      for (let x = -W / 2 + 0.1; x < W / 2; x += 0.2) box(k, [0.008, 0.03, L], [x, -0.015, 0], 'metal_galv');
      for (const s of [-1, 1]) {
        for (const z of [-L / 2 + 0.05, 0, L / 2 - 0.05]) { cyl(k, 0.022, 0.022, 1.05, [s * W / 2, 0.525, z], 'paint_yellow', { seg: 8 }); pipe(k, [s * W / 2, 1.05, z], [s * W / 2, 3.5, z], 0.01, 'metal_steel', { seg: 6 }); }
        pipe(k, [s * W / 2, 1.06, -L / 2], [s * W / 2, 1.06, L / 2], 0.022, 'paint_yellow');
        pipe(k, [s * W / 2, 0.55, -L / 2], [s * W / 2, 0.55, L / 2], 0.016, 'paint_yellow');
        box(k, [0.006, 0.1, L], [s * W / 2, 0.05, 0], 'paint_yellow');
      }
      k.collide({ type: 'box', min: [-W / 2, -0.2, -L / 2], max: [W / 2, 0, L / 2] });
      k.collide({ type: 'box', min: [-W / 2 - 0.03, 0, -L / 2], max: [-W / 2 + 0.03, 1.1, L / 2] });
      k.collide({ type: 'box', min: [W / 2 - 0.03, 0, -L / 2], max: [W / 2 + 0.03, 1.1, L / 2] });
    },
  },
  bridge_industrial: {
    title: 'Industrial bridge', desc: '10 m truss bridge, 2.4 m deck of checker plate on cross-beams, Warren trusses both sides with gusset plates.', use: 'Spanning shafts, flooded halls and mine galleries.',
    build(k) {
      const L = 10, W = 2.4, H = 1.4, bays = 5;
      box(k, [W, 0.05, L], [0, -0.025, 0], 'metal_galv');
      for (let z = -L / 2; z <= L / 2; z += L / bays) box(k, [W + 0.2, 0.22, 0.14], [0, -0.16, z], 'paint_grey');
      for (const s of [-1, 1]) {
        const x = s * (W / 2 + 0.08);
        box(k, [0.16, 0.18, L], [x, 0.04, 0], 'paint_grey'); box(k, [0.16, 0.14, L], [x, H, 0], 'paint_grey');
        for (let i = 0; i <= bays; i++) { const z = -L / 2 + i * L / bays; box(k, [0.12, H, 0.12], [x, H / 2, z], 'paint_grey'); box(k, [0.02, 0.35, 0.35], [x + s * 0.07, 0.15, z], 'metal_dark', { detail: true }); }
        for (let i = 0; i < bays; i++) { const z0 = -L / 2 + i * L / bays, z1 = z0 + L / bays; pipe(k, [x, 0.1, i % 2 ? z0 : z1], [x, H - 0.05, i % 2 ? z1 : z0], 0.05, 'paint_grey', { seg: 6 }); }
        pipe(k, [s * W / 2, 1.0, -L / 2], [s * W / 2, 1.0, L / 2], 0.025, 'paint_yellow');
      }
      for (let z = -L / 2 + 0.3; z < L / 2; z += 0.6) for (let x = -W / 2 + 0.15; x < W / 2; x += 0.3) box(k, [0.12, 0.006, 0.02], [x, 0.003, z], 'metal_galv', { rot: [0, (x + z) % 0.6 > 0.3 ? 0.6 : -0.6, 0], detail: true });
      k.collide({ type: 'box', min: [-W / 2, -0.3, -L / 2], max: [W / 2, 0, L / 2] });
      for (const s of [-1, 1]) k.collide({ type: 'box', min: [s * W / 2 - 0.1, 0, -L / 2], max: [s * W / 2 + 0.25, H + 0.1, L / 2] });
    },
  },
  door_frame_chamber: {
    title: 'Large chamber door frame', desc: '4 x 4.5 m reinforced portal frame for a chamber door: stepped steel jambs, lintel with a status lamp bar, hazard-striped sill and anchor bolts.', use: 'Around chamber exits and big doors.',
    build(k) {
      const W = 4, H = 4.5, t = 0.5;
      for (const s of [-1, 1]) { box(k, [0.5, H, t], [s * (W / 2 + 0.25), H / 2, 0], 'paint_grey', { r: 0.03 }); box(k, [0.12, H - 0.2, t + 0.12], [s * (W / 2 + 0.06), (H - 0.2) / 2, 0], 'metal_dark'); bolts(k, Array.from({ length: 6 }, (_, i) => [s * (W / 2 + 0.3), 0.4 + i * 0.75, t / 2 + 0.01]), 0.03, 0.03, 'metal_steel'); }
      box(k, [W + 1, 0.7, t], [0, H + 0.35, 0], 'paint_grey', { r: 0.03 });
      box(k, [W, 0.12, t + 0.12], [0, H - 0.06, 0], 'metal_dark');
      box(k, [W * 0.6, 0.08, 0.06], [0, H + 0.4, t / 2 + 0.03], 'light_green');
      box(k, [W + 1, 0.06, 0.8], [0, 0.03, 0], 'metal_dark');
      for (let i = 0; i < 10; i++) box(k, [0.22, 0.008, 0.78], [-W / 2 - 0.3 + i * 0.5, 0.062, 0], i % 2 ? 'hazard_black' : 'hazard', { rot: [0, 0.6, 0], detail: true });
      for (const s of [-1, 1]) k.collide({ type: 'box', min: [s > 0 ? W / 2 : -W / 2 - 0.5, 0, -t / 2], max: [s > 0 ? W / 2 + 0.5 : -W / 2, H + 0.7, t / 2] });
      k.collide({ type: 'box', min: [-W / 2 - 0.5, H, -t / 2], max: [W / 2 + 0.5, H + 0.7, t / 2] });
    },
  },
};

const walls = {
  concrete_wall_panel: {
    title: 'Concrete wall panel', desc: '4 x 4 m cast concrete wall panel, 0.3 m thick: chamfered edges, form-tie holes, cold joint and floor kicker.', use: 'Plain walls of old test areas, shafts and machinery rooms.',
    build(k) { concretePanel(k, 4, 4, 0.3); k.collide({ type: 'box', min: [-2, 0, 0], max: [2, 4, 0.3] }); },
  },
  concrete_wall_cracked: {
    title: 'Cracked concrete wall section', desc: '4 x 4 m concrete panel with three branching cracks, water staining and a spalled patch.', use: 'Ageing walls; mix with plain panels to break repetition.',
    grime: 0.9,
    build(k) {
      concretePanel(k, 4, 4, 0.3, 'concrete_stained');
      crack(k, -1.6, 3.7, 14, 3, 0.305); crack(k, 1.2, 3.9, 10, 7, 0.305); crack(k, -0.2, 0.3, 9, 11, 0.305, 1);
      for (let i = 0; i < 5; i++) box(k, [0.18 + i * 0.03, 0.12, 0.04], [1.1 + i * 0.05, 1.2 - i * 0.06, 0.29], 'concrete_dark', { rot: [0, 0, i * 0.4], detail: true });
      k.collide({ type: 'box', min: [-2, 0, 0], max: [2, 4, 0.3] });
    },
  },
  concrete_wall_damaged: {
    title: 'Damaged concrete wall', desc: '4 x 4 m concrete wall with a broken-out corner and hole: jagged edges, exposed bent rebar mesh and rubble at the foot.', use: 'Collapsed areas, breach points, ruined offices.',
    grime: 1,
    build(k) {
      // outline with a bite out of the top right and a hole low on the left
      const out = [[-2, 0], [2, 0], [2, 2.1], [1.7, 2.3], [1.85, 2.7], [1.3, 2.9], [1.1, 3.5], [0.6, 3.6], [0.4, 4], [-2, 4]];
      const hole = [[-1.3, 0.7], [-0.6, 0.6], [-0.4, 1.1], [-0.55, 1.7], [-1.0, 1.9], [-1.45, 1.4]];
      extrude(k, out, 0.3, [0, 0, 0.15], 'concrete_stained', { holes: [hole] });
      box(k, [2.4, 0.12, 0.05], [-0.8, 0.06, 0.325], 'concrete_dark');
      for (let i = 0; i < 7; i++) { const x = 0.5 + i * 0.22; tube(k, [[x, 2.1 + (i % 3) * 0.2, 0.15], [x + 0.05, 3.2 - i * 0.12, 0.2], [x + 0.18, 3.6 - i * 0.15, 0.4 + (i % 2) * 0.2]], 0.012, 'metal_rust', { seg: 5, tseg: 8 }); }
      for (let i = 0; i < 4; i++) tube(k, [[0.4, 2.6 + i * 0.3, 0.15], [1.4, 2.6 + i * 0.3 - 0.1, 0.17], [1.9, 2.5 + i * 0.25, 0.35]], 0.01, 'metal_rust', { seg: 5, tseg: 8 });
      for (let i = 0; i < 4; i++) tube(k, [[-1.3, 0.8 + i * 0.3, 0.15], [-0.9, 0.85 + i * 0.28, 0.3], [-0.6, 0.9 + i * 0.25, 0.45]], 0.01, 'metal_rust', { seg: 5, tseg: 6 });
      for (let i = 0; i < 9; i++) rock(k, 0.12 + (i % 4) * 0.06, [0.6 + (i % 5) * 0.35 - 0.4, 0.06, 0.6 + Math.floor(i / 5) * 0.35], 'concrete', { seed: i * 3.1, detail: 0, squash: [1, 0.6, 1] });
      k.collide({ type: 'box', min: [-2, 0, 0], max: [2, 2.1, 0.3] }); k.collide({ type: 'box', min: [-2, 2.1, 0], max: [0.4, 4, 0.3] });
    },
  },
  portal_wall_panel: {
    title: 'Aperture-ready wall panel', desc: '2 x 2 m pale matte panel on a steel sub-frame, inset 4 cm, with gap lines and corner fixings: the surface apertures will take.', use: 'Tile it to make portalable walls (pair with the game\'s "white" surface type).',
    build(k) {
      box(k, [2, 2, 0.1], [0, 1, 0.05], 'metal_dark');
      box(k, [1.94, 1.94, 0.06], [0, 1, 0.11], 'portal_panel', { r: 0.015 });
      for (const [x, y] of [[-0.9, 0.1], [0.9, 0.1], [-0.9, 1.9], [0.9, 1.9]]) cyl(k, 0.02, 0.02, 0.01, [x, y, 0.145], 'metal_steel', { rot: [PI / 2, 0, 0], seg: 8, detail: true });
      k.collide({ type: 'box', min: [-1, 0, 0], max: [1, 2, 0.14] });
    },
  },
  metal_wall_panel: {
    title: 'Riveted metal wall panel', desc: '2 x 3 m painted steel wall panel with stiffener ribs, rivet rows and a louvred vent.', use: 'Non-portalable walls in machinery rooms and stations.',
    build(k) {
      box(k, [2, 3, 0.06], [0, 1.5, 0.03], 'paint_green');
      for (const y of [0.05, 1.5, 2.95]) box(k, [2, 0.08, 0.04], [0, y, 0.08], 'paint_green');
      for (const y of [0.05, 1.5, 2.95]) for (let x = -0.95; x <= 0.95; x += 0.1) sphere(k, 0.012, [x, y, 0.1], 'metal_steel', { seg: 5, rings: 3, detail: true });
      box(k, [0.6, 0.4, 0.04], [0.5, 2.2, 0.08], 'metal_dark'); for (let i = 0; i < 6; i++) box(k, [0.56, 0.02, 0.05], [0.5, 2.05 + i * 0.06, 0.1], 'paint_green', { rot: [-0.5, 0, 0], detail: true });
      k.collide({ type: 'box', min: [-1, 0, 0], max: [1, 3, 0.1] });
    },
  },
};

const floors = {
  concrete_floor_panel: {
    title: 'Concrete floor panel', desc: '4 x 4 m floor slab with sawn control joints, a drain grate and worn walking lines.', use: 'Floors of halls, offices and pump rooms.',
    build(k) {
      box(k, [4, 0.2, 4], [0, -0.1, 0], 'concrete', { r: 0.02 });
      box(k, [4, 0.01, 0.02], [0, 0.002, 0], 'concrete_dark', { detail: true }); box(k, [0.02, 0.01, 4], [0, 0.002, 0], 'concrete_dark', { detail: true });
      box(k, [0.5, 0.012, 0.5], [1.2, 0.003, 1.2], 'metal_dark'); grille(k, 0.44, 0.44, 0, 9, 0.02, 'metal_steel', { flat: true, vertical: true, pos: [1.2, 0.01, 1.2] });
      k.collide({ type: 'box', min: [-2, -0.2, -2], max: [2, 0, 2] });
    },
  },
  metal_floor_panel: {
    title: 'Checker-plate floor panel', desc: '2 x 2 m steel checker plate with raised diamond pattern, countersunk screws and worn edges.', use: 'Plant rooms, gantries, lift floors.',
    build(k) {
      box(k, [2, 0.03, 2], [0, -0.015, 0], 'metal_galv');
      for (let z = -0.9; z <= 0.9; z += 0.15) for (let x = -0.9; x <= 0.9; x += 0.15) box(k, [0.08, 0.006, 0.018], [x + ((z * 10) % 2 ? 0.075 : 0), 0.003, z], 'metal_galv', { rot: [0, (Math.round(z / 0.15) % 2) ? 0.7 : -0.7, 0], detail: true });
      for (const [x, z] of [[-0.95, -0.95], [0.95, -0.95], [-0.95, 0.95], [0.95, 0.95], [0, -0.95], [0, 0.95]]) cyl(k, 0.012, 0.012, 0.004, [x, 0.002, z], 'metal_dark', { seg: 6 });
      k.collide({ type: 'box', min: [-1, -0.03, -1], max: [1, 0, 1] });
    },
  },
  metal_grate: {
    title: 'Floor grating', desc: '2 x 1 m open bar grating with bearing bars, cross rods and a binding frame. See-through.', use: 'Walkways over pits and ducts; drain covers.',
    build(k) {
      for (const s of [-1, 1]) { box(k, [2, 0.04, 0.02], [0, -0.02, s * 0.49], 'metal_galv'); box(k, [0.02, 0.04, 1], [s * 0.99, -0.02, 0], 'metal_galv'); }
      for (let z = -0.45; z <= 0.45; z += 0.03) box(k, [1.96, 0.035, 0.004], [0, -0.0175, z], 'metal_galv');
      for (let x = -0.9; x <= 0.9; x += 0.1) box(k, [0.006, 0.006, 0.98], [x, -0.003, 0], 'metal_galv', { detail: true });
      k.collide({ type: 'box', min: [-1, -0.04, -0.5], max: [1, 0, 0.5] });
    },
  },
  ceiling_panel: {
    title: 'Suspended ceiling panel', desc: '2 x 2 m ceiling module: T-bar grid with four acoustic tiles, one tile missing to show the duct above.', use: 'Office and corridor ceilings (hangs below y = 0).',
    collision: 'none',
    build(k) {
      for (const s of [-1, 0, 1]) { box(k, [2, 0.03, 0.025], [0, -0.015, s], 'paint_offwhite'); box(k, [0.025, 0.03, 2], [s, -0.015, 0], 'paint_offwhite'); }
      for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5]]) box(k, [0.97, 0.015, 0.97], [x, -0.02, z], 'paint_cream', { r: 0.004 });
      pipe(k, [0.5, 0.25, -1], [0.5, 0.25, 1], 0.16, 'metal_galv', { seg: 10 });
      for (const x of [-1, 0, 1]) pipe(k, [x, 0, 0], [x, 0.6, 0], 0.004, 'metal_steel', { seg: 4 });
    },
  },
  ceiling_broken: {
    title: 'Broken ceiling section', desc: '3 x 3 m collapsed ceiling: snapped T-bar grid hanging down, dangling tiles, cut cables and a torn duct.', use: 'Hangs below a ceiling in ruined rooms.',
    collision: 'none', grime: 0.9,
    build(k) {
      box(k, [3, 0.03, 0.025], [0, -0.015, -1.5], 'paint_offwhite'); box(k, [0.025, 0.03, 3], [-1.5, -0.015, 0], 'paint_offwhite');
      box(k, [1.6, 0.03, 0.025], [0.4, -0.5, 0], 'paint_offwhite', { rot: [0, 0.2, -0.55] });
      box(k, [0.97, 0.015, 0.97], [-0.9, -0.02, -0.9], 'paint_cream');
      box(k, [0.97, 0.015, 0.97], [0.6, -0.8, 0.4], 'paint_cream', { rot: [0.9, 0.2, 0.3] });
      box(k, [0.6, 0.015, 0.5], [-0.4, -1.1, 0.7], 'paint_cream', { rot: [1.3, 0.4, 0] });
      tube(k, [[1.2, 0.3, -1.2], [1.1, -0.6, -0.9], [0.9, -1.4, -0.95]], 0.012, 'rubber', { seg: 5 });
      tube(k, [[1.25, 0.3, -1.2], [1.3, -0.8, -1.0], [1.45, -1.2, -0.8]], 0.01, 'paint_red', { seg: 5 });
      pipe(k, [-1.4, 0.3, 1.2], [0.2, 0.3, 1.2], 0.18, 'metal_galv', { seg: 10 });
      tube(k, [[0.2, 0.3, 1.2], [0.5, 0.0, 1.25], [0.6, -0.4, 1.4]], 0.16, 'metal_galv', { seg: 10 });
      for (const [x, z] of [[-1.5, -1.5], [0, -1.5], [-1.5, 0]]) pipe(k, [x, 0, z], [x, 0.6, z], 0.004, 'metal_steel', { seg: 4 });
    },
  },
};

const concrete = {
  pillar_concrete: {
    title: 'Structural pillar', desc: '0.8 m square concrete column, 6 m tall, with a flared capital, steel base collar, impact guard and painted height bands.', use: 'Halls, pump stations, mine galleries.',
    build(k) {
      const H = 6;
      box(k, [0.8, H - 0.6, 0.8], [0, (H - 0.6) / 2, 0], 'concrete', { r: 0.04 });
      lathe(k, [[0.4, 0], [0.4, 0.05], [0.75, 0.6]], [0, H - 0.6, 0], 'concrete', { seg: 4, rot: [0, PI / 4, 0] });
      box(k, [1.5, 0.1, 1.5], [0, H - 0.05, 0], 'concrete');
      box(k, [0.9, 0.5, 0.9], [0, 0.25, 0], 'paint_yellow'); for (let i = 0; i < 4; i++) box(k, [0.92, 0.08, 0.92], [0, 0.1 + i * 0.11, 0], i % 2 ? 'hazard_black' : 'hazard', { detail: true });
      box(k, [0.82, 0.06, 0.82], [0, 2.2, 0], 'paint_red', { detail: true });
      bolts(k, [[-0.42, 0.45, 0.3], [-0.42, 0.45, -0.3], [0.42, 0.45, 0.3], [0.42, 0.45, -0.3]], 0.02, 0.02, 'metal_steel', { axis: 'x' });
      k.collide({ type: 'box', min: [-0.45, 0, -0.45], max: [0.45, H, 0.45] });
    },
  },
  arch_large: {
    title: 'Large concrete arch', desc: '8 m wide, 7 m tall segmental arch with keystone, ribbed intrados and footing blocks.', use: 'Gateways between big halls, mine galleries, the transit concourse.',
    build(k) {
      const R = 4, t = 0.8, d = 1.2;
      const outer = [], inner = [];
      for (let i = 0; i <= 24; i++) { const a = PI * i / 24; outer.push([Math.cos(a) * (R + t), Math.sin(a) * (R + t) + 3]); inner.push([Math.cos(a) * R, Math.sin(a) * R + 3]); }
      const shape = [[R + t, 0], [R + t, 3], ...outer.slice(1), [-(R + t), 0], [-R, 0], ...inner.slice().reverse().slice(0, -1).reverse().map(p => p), [R, 3], [R, 0]];
      const ring2 = [[R + t, 0], ...outer, [-(R + t), 0], [-R, 0], [-R, 3], ...inner.slice().reverse(), [R, 3], [R, 0]];
      extrude(k, ring2, d, [0, 0, 0], 'concrete');
      for (let i = 1; i < 12; i++) { const a = PI * i / 12; box(k, [0.18, 0.16, d + 0.04], [Math.cos(a) * (R + 0.05), Math.sin(a) * (R + 0.05) + 3, 0], 'concrete_dark', { rot: [0, 0, a - PI / 2], detail: true }); }
      box(k, [0.9, 1.0, d + 0.1], [0, R + t + 3 - 0.45, 0], 'concrete', { r: 0.04 });
      for (const s of [-1, 1]) box(k, [t + 0.4, 0.6, d + 0.4], [s * (R + t / 2), 0.3, 0], 'concrete_dark', { r: 0.03 });
      for (const s of [-1, 1]) k.collide({ type: 'box', min: [s > 0 ? R : -R - t, 0, -d / 2], max: [s > 0 ? R + t : -R, 3.5, d / 2] });
      k.collide({ type: 'box', min: [-R - t, 6.2, -d / 2], max: [R + t, 7.8, d / 2] });
    },
  },
  tunnel_maintenance: {
    title: 'Maintenance tunnel section', desc: '4 m section of 2.6 m-wide arched service tunnel: concrete shell, walkway with drain channel, cable trays and a caged bulkhead lamp.', use: 'Connecting routes; chain sections end to end.',
    build(k) {
      const L = 4, W = 2.6, H = 2.2, r = W / 2;
      const shell = [[-r - 0.25, 0], [-r, 0], [-r, H - r * 0.5]];
      for (let i = 0; i <= 12; i++) { const a = PI - PI * i / 12; shell.push([Math.cos(a) * r, H - r * 0.5 + Math.sin(a) * r * 0.6]); }
      shell.push([r, 0], [r + 0.25, 0]);
      const outer = []; for (let i = 0; i <= 12; i++) { const a = PI * i / 12; outer.push([Math.cos(a) * (r + 0.25), H - r * 0.5 + Math.sin(a) * (r * 0.6 + 0.25)]); }
      extrude(k, [...shell, ...outer], L, [0, 0, 0], 'concrete', { rot: [0, 0, 0] });
      box(k, [W, 0.1, L], [0, -0.05, 0], 'concrete_dark');
      box(k, [0.3, 0.06, L], [r - 0.3, 0.0, 0], 'metal_dark'); grille(k, 0.26, L, 0, 40, 0.02, 'metal_steel', { flat: true, pos: [r - 0.3, 0.035, 0] });
      for (const y of [1.2, 1.5]) { box(k, [0.3, 0.04, L], [-r + 0.2, y, 0], 'metal_galv'); tube(k, [[-r + 0.15, y + 0.05, -L / 2], [-r + 0.2, y + 0.06, 0], [-r + 0.15, y + 0.05, L / 2]], 0.03, 'rubber', { seg: 6 }); }
      box(k, [0.25, 0.12, 0.4], [0, H + 0.05, 0], 'metal_dark'); box(k, [0.2, 0.04, 0.34], [0, H - 0.02, 0], 'light_warm');
      for (let i = 0; i < 4; i++) box(k, [0.22, 0.012, 0.012], [0, H - 0.04, -0.15 + i * 0.1], 'metal_steel', { detail: true });
      k.collide({ type: 'box', min: [-r - 0.25, -0.1, -L / 2], max: [r + 0.25, 0, L / 2] });
      for (const s of [-1, 1]) k.collide({ type: 'box', min: [s > 0 ? r : -r - 0.25, 0, -L / 2], max: [s > 0 ? r + 0.25 : -r, H + 0.6, L / 2] });
    },
  },
  shaft_section: {
    title: 'Underground shaft section', desc: '6 m tall, 6 m diameter shaft ring: segmented concrete lining with ring beams, a spiral of service pipes and a ladder track.', use: 'Stack sections for deep vertical shafts.',
    build(k) {
      const R = 3, H = 6, n = 16;
      for (let i = 0; i < n; i++) { const a = i / n * PI * 2; box(k, [2 * PI * R / n + 0.02, H, 0.35], [Math.cos(a) * (R + 0.17), H / 2, Math.sin(a) * (R + 0.17)], i % 5 ? 'concrete' : 'concrete_stained', { rot: [0, -a + PI / 2, 0] }); }
      for (const y of [0.2, H - 0.2]) torus(k, R - 0.05, 0.12, [0, y, 0], 'paint_grey', { rot: [PI / 2, 0, 0], seg: 32, tseg: 6 });
      tube(k, Array.from({ length: 13 }, (_, i) => [Math.cos(i * 0.4) * (R - 0.35), i * H / 12, Math.sin(i * 0.4) * (R - 0.35)]), 0.1, 'paint_green', { seg: 8, tseg: 60 });
      tube(k, Array.from({ length: 13 }, (_, i) => [Math.cos(i * 0.4 + 0.3) * (R - 0.3), i * H / 12, Math.sin(i * 0.4 + 0.3) * (R - 0.3)]), 0.06, 'copper', { seg: 6, tseg: 60 });
      for (const x of [-0.22, 0.22]) box(k, [0.05, H, 0.04], [x, H / 2, -R + 0.2], 'paint_grey');
      for (let y = 0.3; y < H; y += 0.3) cyl(k, 0.014, 0.014, 0.44, [0, y, -R + 0.2], 'metal_steel', { rot: [0, 0, PI / 2], seg: 6, detail: true });
      for (let i = 0; i < n; i++) { const a = i / n * PI * 2; k.collide({ type: 'box', min: [Math.cos(a) * (R + 0.17) - 0.65, 0, Math.sin(a) * (R + 0.17) - 0.65], max: [Math.cos(a) * (R + 0.17) + 0.65, H, Math.sin(a) * (R + 0.17) + 0.65] }); }
    },
  },
};

const observation = {
  observation_window: {
    title: 'Observation window', desc: '3 x 1.6 m angled observation window: steel frame with mullion, dirty laminated glass, sloped sill and wiper-blind housing.', use: 'Set into walls above chambers; pairs with an observation room behind.',
    build(k) {
      const W = 3, H = 1.6;
      for (const s of [-1, 1]) box(k, [0.14, H, 0.3], [s * (W / 2 + 0.07), H / 2, 0], 'metal_dark');
      box(k, [W + 0.28, 0.14, 0.3], [0, H + 0.07, 0], 'metal_dark');
      box(k, [W + 0.28, 0.12, 0.5], [0, -0.06, 0.1], 'metal_dark', { rot: [0.25, 0, 0] });
      box(k, [0.08, H, 0.2], [0, H / 2, 0], 'metal_dark');
      for (const s of [-1, 1]) box(k, [W / 2 - 0.04, H - 0.04, 0.03], [s * W / 4, H / 2, 0.02], 'glass_dirty', { rot: [-0.12, 0, 0] });
      box(k, [W + 0.2, 0.18, 0.22], [0, H + 0.18, 0.12], 'paint_grey');
      bolts(k, Array.from({ length: 8 }, (_, i) => [-W / 2 + i * W / 7, H + 0.07, 0.16]), 0.015, 0.02, 'metal_steel');
      k.collide({ type: 'box', min: [-W / 2 - 0.14, -0.1, -0.15], max: [W / 2 + 0.14, H + 0.3, 0.2] });
    },
  },
};

export default { architecture, walls_and_panels: walls, floors_and_ceilings: floors, concrete_structures: concrete, observation_rooms: observation };
