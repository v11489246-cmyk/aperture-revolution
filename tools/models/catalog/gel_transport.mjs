// Gel equipment, pneumatic systems, elevators/doors, transportation, plus the two remaining
// industrial items (mechanical lift, rotating machinery). Gel colours match src/gels.js:
// blue = jump gel, orange = run gel, white = portal gel.
import { box, cyl, sphere, torus, lathe, extrude, tube, pipe, bolts, grille, ring, rock, spin, swing, slide, clip, PI } from '../lib.mjs';

const GEL = { blue: 'gel_blue', orange: 'gel_orange', white: 'gel_white' };
const LABEL = { blue: 'jump (blue)', orange: 'run (orange)', white: 'portal (white)' };

// upright gel tank: steel saddle frame, glass sight band showing the gel, top hatch, outlet valve
function gelTank(k, c) {
  const g = GEL[c];
  for (const [x, z] of ring(4, 0.95, (a, b) => [a, b])) { box(k, [0.12, 0.5, 0.12], [x, 0.25, z], 'metal_dark'); box(k, [0.3, 0.02, 0.3], [x, 0.01, z], 'metal_dark'); }
  cyl(k, 1.1, 1.1, 0.12, [0, 0.56, 0], 'metal_dark', { seg: 28 });
  cyl(k, 1.0, 1.0, 0.8, [0, 1.02, 0], 'paint_offwhite', { seg: 28 });
  cyl(k, 0.94, 0.94, 1.2, [0, 2.02, 0], g, { seg: 28 });
  cyl(k, 1.0, 1.0, 1.2, [0, 2.02, 0], 'glass', { seg: 28, open: true });
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; box(k, [0.08, 1.2, 0.06], [Math.cos(a) * 1.02, 2.02, Math.sin(a) * 1.02], 'metal_steel', { rot: [0, -a, 0] }); }
  for (const y of [1.42, 2.62]) torus(k, 1.02, 0.05, [0, y, 0], 'metal_steel', { rot: [PI / 2, 0, 0], seg: 32, tseg: 6 });
  lathe(k, [[1.0, 0], [0.95, 0.25], [0.7, 0.5], [0.3, 0.62], [0.001, 0.64]], [0, 2.62, 0], 'paint_offwhite', { seg: 28 });
  cyl(k, 0.25, 0.25, 0.2, [0, 3.3, 0], 'metal_dark', { seg: 16 }); torus(k, 0.18, 0.025, [0, 3.42, 0], 'metal_steel', { rot: [PI / 2, 0, 0], seg: 16, tseg: 5 });
  pipe(k, [0, 0.9, 0.9], [0, 0.9, 1.5], 0.12, 'paint_offwhite', { flange: 0.05, flangeMat: 'metal_dark' });
  cyl(k, 0.17, 0.17, 0.25, [0, 0.9, 1.35], g, { rot: [PI / 2, 0, 0], seg: 14 });
  pipe(k, [0, 1.05, 1.35], [0, 1.35, 1.35], 0.025, 'metal_steel', { seg: 6 }); torus(k, 0.12, 0.018, [0, 1.36, 1.35], 'paint_red', { rot: [PI / 2, 0, 0], seg: 14, tseg: 4 });
  box(k, [0.6, 0.18, 0.02], [0, 1.15, 1.005], g, { detail: true });
  box(k, [0.09, 1.1, 0.06], [0.6, 2.02, 0.82], 'metal_dark'); box(k, [0.04, 1.0, 0.02], [0.6, 2.02, 0.86], 'glass', { detail: true });
  for (let y = 0.7; y < 2.9; y += 0.3) box(k, [0.4, 0.03, 0.03], [-0.85, y, -0.55], 'metal_steel', { rot: [0, 0.57, 0], detail: true });
  for (const s of [-1, 1]) pipe(k, [-0.85 + s * 0.17 * 0.84, 0.6, -0.55 + s * 0.17 * 0.54], [-0.85 + s * 0.17 * 0.84, 3.0, -0.55 + s * 0.17 * 0.54], 0.02, 'metal_steel', { seg: 6 });
  k.collide({ type: 'cyl', r: 1.1, h: 3.5, pos: [0, 1.75, 0] });
}

const gel_equipment = {
  gel_tank_blue: { title: 'Jump gel tank (blue)', desc: 'Storage tank for blue jump gel: steel legs, glass sight band showing the gel, dished lid with hatch, outlet valve, ladder rungs and level gauge. 2.2 m dia x 3.5 m.', use: 'Gel plants, beside dispensers on the same line.', build(k) { gelTank(k, 'blue'); } },
  gel_tank_orange: { title: 'Run gel tank (orange)', desc: 'Storage tank for orange run gel (same body as the blue tank, orange contents and valve).', use: 'Gel plants.', build(k) { gelTank(k, 'orange'); } },
  gel_tank_white: { title: 'Portal gel tank (white)', desc: 'Storage tank for white portal gel.', use: 'Gel plants.', build(k) { gelTank(k, 'white'); } },
  gel_pipe: {
    title: 'Gel pipe with sight window', desc: '3 m gel line: thick-walled pipe with flanges, a glass window section showing the gel inside, and two wall clamps. Built with blue gel; re-tint the gel material for other colours.', use: 'Ceilings and walls of gel plants, feeding dispensers.',
    build(k) {
      pipe(k, [-1.5, 0, 0], [-0.4, 0, 0], 0.18, 'paint_offwhite', { flange: 0.06, flangeMat: 'metal_dark' });
      pipe(k, [0.4, 0, 0], [1.5, 0, 0], 0.18, 'paint_offwhite', { flange: 0.06, flangeMat: 'metal_dark' });
      cyl(k, 0.15, 0.15, 0.8, [0, 0, 0], 'gel_blue', { rot: [0, 0, PI / 2], seg: 14 });
      cyl(k, 0.18, 0.18, 0.8, [0, 0, 0], 'glass', { rot: [0, 0, PI / 2], seg: 14, open: true });
      for (let i = 0; i < 4; i++) box(k, [0.8, 0.03, 0.03], [0, Math.sin(i * PI / 2) * 0.19, Math.cos(i * PI / 2) * 0.19], 'metal_steel');
      for (const x of [-1.0, 1.0]) { torus(k, 0.2, 0.025, [x, 0, 0], 'metal_dark', { rot: [0, PI / 2, 0], seg: 16, tseg: 4 }); box(k, [0.06, 0.5, 0.06], [x, 0.4, 0], 'metal_dark'); box(k, [0.25, 0.03, 0.25], [x, 0.66, 0], 'metal_dark'); }
      k.collide({ type: 'box', min: [-1.5, -0.25, -0.25], max: [1.5, 0.25, 0.25] });
    },
  },
  gel_dispenser: {
    title: 'Gel dispenser', desc: 'Ceiling-mounted gel dispenser: feed pipe, motorised valve housing with status lamp, conical hopper and a fan-shaped nozzle with three outlets.', use: 'Above gel puzzle areas; drop the game\'s gel op under it.',
    interactive: 'Visual for the game\'s gel dispenser (src/gels.js): place it where a gel source op pours, mouth at y = 0.',
    build(k) {
      pipe(k, [0, 2.0, 0], [0, 3.2, 0], 0.16, 'paint_offwhite', { flange: 0.06, flangeMat: 'metal_dark' });
      box(k, [0.8, 0.6, 0.8], [0, 1.65, 0], 'paint_offwhite', { r: 0.05 }); box(k, [0.82, 0.08, 0.82], [0, 1.4, 0], 'metal_dark');
      cyl(k, 0.06, 0.06, 0.04, [0.41, 1.75, 0], 'light_green', { rot: [0, 0, PI / 2], seg: 10 });
      box(k, [0.3, 0.2, 0.15], [-0.25, 1.65, 0.45], 'plastic_dark', { detail: true });
      lathe(k, [[0.36, 0.6], [0.36, 0.5], [0.12, 0.08], [0.12, 0]], [0, 0.75, 0], 'metal_steel', { seg: 18, both: true });
      cyl(k, 0.34, 0.34, 0.06, [0, 1.36, 0], 'metal_dark', { seg: 18 });
      box(k, [0.5, 0.12, 0.16], [0, 0.66, 0], 'metal_dark', { r: 0.03 });
      for (const x of [-0.16, 0, 0.16]) { cyl(k, 0.05, 0.035, 0.1, [x, 0.55, 0], 'metal_steel', { seg: 10 }); cyl(k, 0.03, 0.03, 0.04, [x, 0.49, 0], 'gel_blue', { seg: 8, detail: true }); }
      bolts(k, ring(8, 0.3, (a, b) => [a, 1.37, b]), 0.02, 0.03, 'metal_steel', { axis: 'y' });
      k.collide({ type: 'box', min: [-0.4, 0.5, -0.4], max: [0.4, 3.2, 0.4] });
    },
  },
  gel_nozzle: {
    title: 'Gel nozzle', desc: 'Wall-mounted spray nozzle: mounting plate, swivel joint and a flared nozzle that sweeps side to side (animated).', use: 'Spraying gel onto walls and floors.',
    build(k) {
      box(k, [0.4, 0.4, 0.06], [0, 0, 0.03], 'metal_dark'); bolts(k, [[-0.15, -0.15, 0.07], [0.15, -0.15, 0.07], [-0.15, 0.15, 0.07], [0.15, 0.15, 0.07]], 0.02, 0.02, 'metal_steel');
      sphere(k, 0.1, [0, 0, 0.12], 'metal_steel', { seg: 14, rings: 8 });
      k.node('head', [0, 0, 0.12]);
      cyl(k, 0.06, 0.06, 0.25, [0, 0, 0.15], 'paint_offwhite', { rot: [PI / 2, 0, 0], seg: 12 });
      lathe(k, [[0.06, 0], [0.08, 0.05], [0.14, 0.14], [0.12, 0.15]], [0, 0, 0.27], 'metal_steel', { rot: [PI / 2, 0, 0], seg: 14, both: true });
      cyl(k, 0.11, 0.11, 0.005, [0, 0, 0.42], 'gel_blue', { rot: [PI / 2, 0, 0], seg: 14, detail: true });
      return { animations: [clip('sweep', [swing('head', 'y', 0.5, 3)])] };
    },
  },
  gel_valve: {
    title: 'Gel valve', desc: 'Inline gel valve with a coloured lever handle that swings between open and closed (animated), position flag and flanged ends.', use: 'On gel lines; works as a lever switch that stops a gel pour.',
    interactive: 'Natural press point for the game\'s switch op wired to a gel dispenser.',
    build(k) {
      pipe(k, [-0.5, 0, 0], [0.5, 0, 0], 0.13, 'paint_offwhite', { flange: 0.05, flangeMat: 'metal_dark' });
      sphere(k, 0.22, [0, 0, 0], 'paint_offwhite', { seg: 16, rings: 10 });
      cyl(k, 0.05, 0.05, 0.15, [0, 0.27, 0], 'metal_steel', { seg: 8 });
      k.node('lever', [0, 0.34, 0]);
      box(k, [0.08, 0.04, 0.05], [0, 0, 0], 'metal_dark'); box(k, [0.5, 0.04, 0.05], [0.25, 0.0, 0], 'gel_blue'); box(k, [0.12, 0.06, 0.07], [0.5, 0, 0], 'rubber');
      k.at('root'); box(k, [0.1, 0.06, 0.005], [0, 0.18, 0.2], 'light_green', { detail: true });
      k.collide({ type: 'box', min: [-0.5, -0.22, -0.22], max: [0.5, 0.4, 0.22] });
      return { animations: [clip('toggle', [swing('lever', 'y', PI / 4, 4)])] };
    },
  },
  gel_junction: {
    title: 'Gel flow junction', desc: 'Three-way gel mixing junction: central glass bowl showing three gel colours meeting, three flanged inlets each with a coloured band, and a bottom outlet.', use: 'Gel plant hubs, where lines split or merge.',
    build(k) {
      sphere(k, 0.45, [0, 0, 0], 'glass', { seg: 20, rings: 12 });
      sphere(k, 0.4, [0, 0, 0], 'gel_white', { seg: 16, rings: 10, thetaLength: PI * 0.55, rot: [PI, 0, 0] });
      torus(k, 0.45, 0.04, [0, 0, 0], 'metal_dark', { rot: [PI / 2, 0, 0], seg: 28, tseg: 6 });
      [['gel_blue', 0], ['gel_orange', 2 * PI / 3], ['gel_white', 4 * PI / 3]].forEach(([g, a]) => {
        const x = Math.cos(a), z = Math.sin(a);
        pipe(k, [x * 0.4, 0, z * 0.4], [x * 1.2, 0, z * 1.2], 0.14, 'paint_offwhite', { flange: 0.05, flangeMat: 'metal_dark' });
        torus(k, 0.145, 0.03, [x * 0.8, 0, z * 0.8], g, { rot: [0, -a + PI / 2, 0], seg: 16, tseg: 4 });
      });
      pipe(k, [0, -0.4, 0], [0, -1.1, 0], 0.14, 'paint_offwhite', { flange: 0.05, flangeMat: 'metal_dark' });
      for (const a of [0.5, 2.6, 4.7]) box(k, [0.08, 1.1, 0.08], [Math.cos(a) * 0.6, -0.65, Math.sin(a) * 0.6], 'metal_dark');
      k.collide({ type: 'box', min: [-1.2, -1.2, -1.2], max: [1.2, 0.5, 1.2] });
    },
  },
  gel_reservoir: {
    title: 'Gel reservoir', desc: '5 m open concrete vat of blue gel with a steel rim, inspection walkway on one side with railing, agitator paddle on a gantry (animated) and an overflow pipe.', use: 'Large gel halls; the open surface reads well from catwalks above.',
    build(k) {
      const W = 5, D = 3.5, H = 1.4;
      for (const s of [-1, 1]) { box(k, [W, H, 0.25], [0, H / 2, s * (D / 2)], 'concrete_stained'); box(k, [0.25, H, D], [s * (W / 2), H / 2, 0], 'concrete_stained'); }
      box(k, [W, 0.15, D], [0, 0.075, 0], 'concrete_dark');
      box(k, [W - 0.25, 0.04, D - 0.25], [0, H - 0.2, 0], 'gel_blue');
      for (let i = 0; i < 6; i++) sphere(k, 0.12 + (i % 3) * 0.05, [-1.8 + i * 0.7, H - 0.2, (i % 2 ? 0.6 : -0.7)], 'gel_blue', { seg: 10, rings: 5, thetaLength: PI / 2, scl: [1, 0.35, 1], detail: true });
      for (const s of [-1, 1]) { box(k, [W + 0.1, 0.06, 0.32], [0, H + 0.03, s * D / 2], 'metal_steel'); box(k, [0.32, 0.06, D], [s * W / 2, H + 0.03, 0], 'metal_steel'); }
      box(k, [W, 0.08, 1.0], [0, H + 0.04, D / 2 + 0.6], 'metal_galv');
      for (let x = -W / 2; x <= W / 2; x += 1.25) box(k, [0.05, 1.0, 0.05], [x, H + 0.5, D / 2 + 1.08], 'paint_yellow');
      for (const y of [H + 0.55, H + 1.0]) box(k, [W, 0.05, 0.05], [0, y, D / 2 + 1.08], 'paint_yellow');
      for (const x of [-0.8, 0.8]) box(k, [0.12, 2.2, 0.12], [x, H + 1.1, 0], 'paint_grey'); box(k, [1.8, 0.2, 0.3], [0, H + 2.2, 0], 'paint_grey');
      box(k, [0.4, 0.4, 0.4], [0, H + 1.95, 0], 'paint_blue');
      k.node('paddle', [0, H + 1.75, 0]);
      cyl(k, 0.05, 0.05, 1.9, [0, -0.95, 0], 'metal_steel', { seg: 8 });
      for (const a of [0, PI / 2]) box(k, [1.4, 0.3, 0.04], [0, -1.75, 0], 'metal_steel', { rot: [0, a, 0] });
      k.at('root'); pipe(k, [W / 2, H - 0.3, 0], [W / 2 + 0.8, H - 0.3, 0], 0.1, 'paint_offwhite', { flange: 0.04, flangeMat: 'metal_dark' });
      k.collide({ type: 'box', min: [-W / 2, 0, -D / 2], max: [W / 2, H, D / 2] }); k.collide({ type: 'box', min: [-W / 2, H, D / 2 + 0.1], max: [W / 2, H + 0.08, D / 2 + 1.1] });
      return { animations: [clip('stir', [spin('paddle', 'y', 0.25)])] };
    },
  },
  gel_surface: {
    title: 'Gel-covered surface patches', desc: 'Set of three gel splat decals (blue, orange, white), each a lumpy puddle with droplets, 0.01 m proud of the surface so they sit on any floor or wall.', use: 'Dressing floors and walls where gel has been spilled. The game paints real gel itself; these are static decoration.',
    collision: 'none',
    build(k) {
      [['gel_blue', -1.4], ['gel_orange', 0], ['gel_white', 1.4]].forEach(([g, x], j) => {
        const pts = []; for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2, r = 0.45 + 0.12 * Math.sin(a * 3 + j) + 0.07 * Math.sin(a * 7 + j * 2); pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
        extrude(k, pts, 0.012, [x, 0.012, 0], g, { rot: [-PI / 2, 0, 0], bevel: 0.006 });
        for (let i = 0; i < 4; i++) { const a = i * 1.7 + j; sphere(k, 0.05, [x + Math.cos(a) * 0.65, 0.005, Math.sin(a) * 0.65], g, { seg: 8, rings: 4, thetaLength: PI / 2, scl: [1, 0.35, 1], detail: true }); }
      });
    },
  },
  gel_collector: {
    title: 'Gel collection drain', desc: 'Floor collector for spent gel: 1.2 m square grated sump with a funnel below, a return pipe and a small sump pump with a running impeller cover (animated).', use: 'Under dispensers to "catch" gel; floors of gel plants.',
    build(k) {
      box(k, [1.4, 0.1, 1.4], [0, -0.05, 0], 'metal_dark');
      grille(k, 1.2, 1.2, 0, 12, 0.03, 'metal_galv', { flat: true, pos: [0, 0.005, 0], detail: false });
      lathe(k, [[0.6, 0], [0.55, -0.1], [0.15, -0.7], [0.15, -0.9]], [0, 0, 0], 'metal_steel', { seg: 4, rot: [0, PI / 4, 0] });
      box(k, [1.1, 0.02, 1.1], [0, -0.15, 0], 'gel_blue', { detail: true });
      pipe(k, [0, -0.9, 0], [1.2, -0.9, 0], 0.1, 'paint_offwhite');
      cyl(k, 0.2, 0.2, 0.35, [0.95, 0.17, 0.9], 'paint_blue', { seg: 16 });
      k.node('impeller', [0.95, 0.36, 0.9]); cyl(k, 0.15, 0.15, 0.04, [0, 0, 0], 'metal_steel', { seg: 6 }); k.at('root');
      pipe(k, [0.95, 0, 0.9], [0.95, -0.9, 0.9], 0.05, 'paint_offwhite', { seg: 8 });
      return { animations: [clip('run', [spin('impeller', 'y', 2)])] };
    },
  },
};

// ---------------------------------------------------------------- pneumatic
const TR = 0.9;   // tube radius, matching src/tubes.js
function tubeRings(k, pts, n) { for (let i = 0; i <= n; i++) { const t = i / n, p = pts(t); torus(k, TR + 0.05, 0.06, p.pos, 'brass', { rot: p.rot, seg: 24, tseg: 5 }); } }
const pneumatic_systems = {
  pneumatic_tube_straight: {
    title: 'Pneumatic transport tube, straight 6 m', desc: 'Glass passenger tube 1.8 m bore with brass rings every 1.5 m, two hanger saddles and a stencilled line band. Same bore as the game\'s working tubes.', use: 'Tile to build tube runs; the game\'s Tube system supplies the airflow.',
    collision: 'none', interactive: 'Ride-able when used through the game\'s tube op (src/tubes.js); the GLB is the shell.',
    build(k) {
      cyl(k, TR, TR, 6, [0, 0, 0], 'glass', { rot: [0, 0, PI / 2], seg: 24, open: true });
      tubeRings(k, t => ({ pos: [-3 + t * 6, 0, 0], rot: [0, PI / 2, 0] }), 4);
      for (const x of [-1.5, 1.5]) { torus(k, TR + 0.12, 0.05, [x, 0, 0], 'metal_dark', { rot: [0, PI / 2, 0], seg: 24, tseg: 4, arc: PI }); box(k, [0.08, 1.2, 0.08], [x, TR + 0.7, 0], 'metal_dark'); }
      torus(k, TR + 0.01, 0.07, [0, 0, 0], 'paint_blue', { rot: [0, PI / 2, 0], seg: 24, tseg: 3, detail: true });
    },
  },
  pneumatic_tube_bend: {
    title: 'Pneumatic tube bend 90°', desc: 'Curved glass tube section, 3 m bend radius, with brass rings.', use: 'Turning tube runs.', collision: 'none',
    build(k) {
      torus(k, 3, TR, [0, 0, 0], 'glass', { arc: PI / 2, seg: 18, tseg: 22 });
      for (let i = 0; i <= 4; i++) { const a = i / 4 * PI / 2; torus(k, TR + 0.05, 0.06, [Math.cos(a) * 3, Math.sin(a) * 3, 0], 'brass', { rot: [PI / 2, a, 0], seg: 24, tseg: 5 }); }
    },
  },
  tube_junction: {
    title: 'Tube junction', desc: 'Pneumatic tube switching hub: a brass-banded drum with three tube sockets, a rotating diverter vane visible through the glass top (animated), and an air manifold with gauges.', use: 'Where tube lines meet; the game\'s switchyard rooms.',
    build(k) {
      cyl(k, 1.6, 1.6, 2.2, [0, 1.1, 0], 'paint_cream', { seg: 32 });
      for (const y of [0.1, 2.1]) torus(k, 1.62, 0.07, [0, y, 0], 'brass', { rot: [PI / 2, 0, 0], seg: 32, tseg: 5 });
      cyl(k, 1.5, 1.5, 0.05, [0, 2.22, 0], 'glass', { seg: 32 });
      for (const a of [0, 2.1, 4.2]) { const x = Math.cos(a), z = Math.sin(a); cyl(k, TR + 0.1, TR + 0.1, 0.6, [x * 1.7, 1.1, z * 1.7], 'brass', { rot: [0, -a, PI / 2], seg: 24, open: true }); torus(k, TR + 0.1, 0.06, [x * 2.0, 1.1, z * 2.0], 'metal_dark', { rot: [0, -a + PI / 2, 0], seg: 24, tseg: 4 }); }
      k.node('vane', [0, 1.1, 0]); box(k, [2.6, 1.9, 0.08], [0, 0, 0], 'metal_steel'); cyl(k, 0.15, 0.15, 2.1, [0, 0, 0], 'metal_dark', { seg: 10 }); k.at('root');
      pipe(k, [0, 2.2, 0], [0, 3.2, 0], 0.2, 'metal_dark', { flange: 0.06 }); box(k, [1.4, 0.3, 0.3], [0, 3.3, 0], 'metal_dark');
      for (const x of [-0.5, 0.5]) { cyl(k, 0.1, 0.1, 0.04, [x, 3.3, 0.17], 'metal_steel', { rot: [PI / 2, 0, 0], seg: 14 }); cyl(k, 0.085, 0.085, 0.042, [x, 3.3, 0.17], 'paint_offwhite', { rot: [PI / 2, 0, 0], seg: 14, detail: true }); }
      k.collide({ type: 'cyl', r: 1.6, h: 2.2, pos: [0, 1.1, 0] });
      return { animations: [clip('switch', [swing('vane', 'y', 1.05, 6)])] };
    },
  },
  transport_capsule: {
    title: 'Transport capsule', desc: '1.4 m cargo capsule for the tube system: brass-banded canister with felt bumper rings, latched door, handle and an amber status lamp.', use: 'Riding the tubes (the game\'s tube traffic), stacked at delivery stations, as throwable props.',
    build(k) {
      cyl(k, 0.32, 0.32, 1.0, [0, 0, 0], 'paint_cream', { rot: [0, 0, PI / 2], seg: 20 });
      for (const s of [-1, 1]) { sphere(k, 0.32, [s * 0.5, 0, 0], 'brass', { seg: 20, rings: 8, thetaLength: PI / 2, rot: [0, 0, -s * PI / 2] }); torus(k, 0.33, 0.04, [s * 0.36, 0, 0], 'fabric', { rot: [0, PI / 2, 0], seg: 20, tseg: 5 }); }
      for (const x of [-0.15, 0.15]) torus(k, 0.325, 0.015, [x, 0, 0], 'brass', { rot: [0, PI / 2, 0], seg: 20, tseg: 4, detail: true });
      box(k, [0.4, 0.02, 0.3], [0, 0.32, 0], 'paint_cream', { detail: true }); box(k, [0.25, 0.04, 0.04], [0, 0.35, 0], 'metal_dark');
      for (const x of [-0.12, 0.12]) box(k, [0.04, 0.05, 0.08], [x, 0.33, 0.14], 'brass', { detail: true });
      sphere(k, 0.04, [0.32, 0.25, 0], 'light_amber', { seg: 8, rings: 5 });
      k.collide({ type: 'capsule', r: 0.33, h: 1.38, axis: 'x', pos: [0, 0, 0] });
    },
  },
  cargo_delivery: {
    title: 'Cargo delivery station', desc: 'Pneumatic receiving station: tube drops vertically into a brass catch bell, capsule rack with three capsules, a counter with a ledger, ticket printer and a call bell, signal lamps.', use: 'Station platforms, sorting offices, end of tube lines.',
    build(k) {
      cyl(k, TR, TR, 3, [0, 3.0, 0], 'glass', { seg: 24, open: true });
      for (const y of [1.8, 2.8, 3.8]) torus(k, TR + 0.05, 0.06, [0, y, 0], 'brass', { rot: [PI / 2, 0, 0], seg: 24, tseg: 5 });
      lathe(k, [[1.1, 0], [1.1, 0.3], [0.95, 0.8], [TR, 1.5]], [0, 0, 0], 'brass', { seg: 24, both: true });
      box(k, [1.4, 0.06, 0.8], [0, 0.85, 0], 'metal_dark', { detail: true });
      box(k, [2.0, 1.0, 0.7], [2.2, 0.5, 0], 'wood_dark', { r: 0.02 }); box(k, [2.1, 0.05, 0.8], [2.2, 1.02, 0], 'wood');
      box(k, [0.5, 0.03, 0.35], [2.6, 1.06, 0.05], 'paper', { rot: [0, 0.2, 0] }); box(k, [0.3, 0.18, 0.25], [1.7, 1.13, 0], 'paint_grey');
      cyl(k, 0.08, 0.1, 0.04, [2.95, 1.07, -0.2], 'metal_dark', { seg: 12 }); sphere(k, 0.07, [2.95, 1.1, -0.2], 'brass', { seg: 12, rings: 6, thetaLength: PI / 2 });
      for (let i = 0; i < 3; i++) { const z = -0.6 + i * 0.6; for (const s of [-1, 1]) box(k, [0.05, 0.05, 0.5], [-2.0 + s * 0.4, 0.5 + i * 0.0, z], 'metal_dark'); cyl(k, 0.25, 0.25, 0.8, [-2.0, 0.78, z], 'paint_cream', { rot: [0, 0, PI / 2], seg: 16 }); for (const s of [-1, 1]) sphere(k, 0.25, [-2.0 + s * 0.4, 0.78, z], 'brass', { seg: 12, rings: 6, thetaLength: PI / 2, rot: [0, 0, -s * PI / 2] }); }
      for (const x of [-2.4, -1.6]) box(k, [0.06, 0.5, 1.6], [x, 0.25, 0], 'metal_dark');
      for (const [x, m] of [[-0.4, 'light_green'], [0.4, 'light_red']]) { box(k, [0.2, 0.2, 0.15], [x, 2.0, 0.95], 'metal_dark'); sphere(k, 0.07, [x, 2.0, 1.03], m, { seg: 10, rings: 6 }); }
      k.collide({ type: 'cyl', r: 1.1, h: 1.5, pos: [0, 0.75, 0] }); k.collide({ type: 'box', min: [1.2, 0, -0.4], max: [3.2, 1.05, 0.4] }); k.collide({ type: 'box', min: [-2.5, 0, -0.9], max: [-1.5, 1.05, 0.9] });
    },
  },
  pneumatic_intake: {
    title: 'Pneumatic intake', desc: 'Floor-standing tube mouth: flared brass intake on a riveted collar, ring of warning lamps, a loading grille and a mesh guard, with the tube rising out of the top.', use: 'Start of a ride-able tube (matches the intake the game draws).',
    interactive: 'Visual for a tube intake; the game\'s tube op supplies the suction.',
    build(k) {
      lathe(k, [[1.5, 0], [1.4, 0.15], [1.1, 0.6], [TR + 0.1, 1.2], [TR + 0.1, 1.6]], [0, 0, 0], 'brass', { seg: 28, both: true });
      cyl(k, 1.6, 1.6, 0.12, [0, 0.06, 0], 'metal_dark', { seg: 28 });
      bolts(k, ring(16, 1.52, (a, b) => [a, 0.13, b]), 0.03, 0.03, 'metal_steel', { axis: 'y' });
      for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; sphere(k, 0.06, [Math.cos(a) * 1.25, 0.45, Math.sin(a) * 1.25], 'light_amber', { seg: 8, rings: 5, detail: true }); }
      cyl(k, TR, TR, 2.5, [0, 2.85, 0], 'glass', { seg: 24, open: true }); torus(k, TR + 0.05, 0.06, [0, 2.6, 0], 'brass', { rot: [PI / 2, 0, 0], seg: 24, tseg: 5 }); torus(k, TR + 0.05, 0.06, [0, 3.8, 0], 'brass', { rot: [PI / 2, 0, 0], seg: 24, tseg: 5 });
      grille(k, 1.3, 1.3, 0, 10, 0.03, 'metal_dark', { flat: true, pos: [0, 0.2, 0] });
      k.collide({ type: 'cyl', r: 1.6, h: 0.2, pos: [0, 0.1, 0] });
    },
  },
};

// ---------------------------------------------------------------- doors and elevators
const doors_and_elevators = {
  elevator_car: {
    title: 'Elevator car', desc: '2.4 x 2.4 x 3 m glass-walled elevator: steel floor and roof, four corner posts, glass panels, handrail, ceiling light, control panel, and two sliding doors that open and close (animated).', use: 'Level transitions, service shafts. The game\'s own elevator (src/elevator.js) is a separate working system; this is the library version.',
    interactive: 'Doors are nodes door_l / door_r; play "doors" or drive their x position.',
    build(k) {
      const S = 2.4, H = 3;
      box(k, [S, 0.15, S], [0, 0.075, 0], 'metal_dark'); grille(k, S - 0.2, S - 0.2, 0, 20, 0.02, 'metal_galv', { flat: true, pos: [0, 0.16, 0] });
      box(k, [S, 0.25, S], [0, H, 0], 'paint_offwhite'); box(k, [1.2, 0.04, 0.4], [0, H - 0.14, 0], 'light_white');
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(k, [0.12, H, 0.12], [x * (S / 2 - 0.06), H / 2, z * (S / 2 - 0.06)], 'metal_steel');
      for (const s of [-1, 1]) box(k, [0.03, H - 0.4, S - 0.2], [s * (S / 2 - 0.06), H / 2, 0], 'glass');
      box(k, [S - 0.2, H - 0.4, 0.03], [0, H / 2, -(S / 2 - 0.06)], 'glass');
      for (const s of [-1, 1]) pipe(k, [s * (S / 2 - 0.15), 1.0, -1.0], [s * (S / 2 - 0.15), 1.0, 1.0], 0.025, 'metal_steel', { seg: 8 });
      box(k, [0.25, 0.5, 0.05], [S / 2 - 0.2, 1.3, S / 2 - 0.3], 'metal_steel'); for (let i = 0; i < 4; i++) cyl(k, 0.03, 0.03, 0.02, [S / 2 - 0.2, 1.45 - i * 0.1, S / 2 - 0.27], i ? 'light_amber' : 'light_green', { rot: [PI / 2, 0, 0], seg: 8, detail: true });
      box(k, [S, 0.1, 0.15], [0, H - 0.2, S / 2 - 0.02], 'metal_dark');
      for (const [n, s] of [['door_l', -1], ['door_r', 1]]) { k.node(n, [s * 0.55, 1.4, S / 2 - 0.04]); box(k, [1.1, 2.6, 0.05], [0, 0, 0], 'metal_steel'); box(k, [0.9, 1.6, 0.052], [0, 0.2, 0], 'glass'); box(k, [1.1, 0.06, 0.06], [0, -0.8, 0], 'hazard', { detail: true }); k.at('root'); }
      k.collide({ type: 'box', min: [-S / 2, 0, -S / 2], max: [S / 2, 0.15, S / 2] }); k.collide({ type: 'box', min: [-S / 2, H - 0.12, -S / 2], max: [S / 2, H + 0.12, S / 2] });
      return { animations: [clip('doors', [slide('door_l', [-0.55, 1.4, S / 2 - 0.04], [-1.5, 1.4, S / 2 - 0.04], 5), slide('door_r', [0.55, 1.4, S / 2 - 0.04], [1.5, 1.4, S / 2 - 0.04], 5)])] };
    },
  },
  elevator_doors: {
    title: 'Elevator landing doors', desc: 'Landing door set in a 3.6 m wide concrete surround: two-leaf steel doors that slide apart (animated), floor sill, indicator lamps and call button.', use: 'Shaft landings in every underground level.',
    interactive: 'door_l / door_r nodes; pair with the game\'s door or trigger op.',
    build(k) {
      for (const s of [-1, 1]) box(k, [0.8, 3.2, 0.4], [s * 1.4, 1.6, 0], 'concrete');
      box(k, [3.6, 0.6, 0.4], [0, 3.5, 0], 'concrete'); box(k, [2.2, 0.06, 0.5], [0, 0.03, 0.05], 'metal_galv');
      box(k, [2.1, 0.08, 0.12], [0, 3.15, 0.14], 'metal_dark');
      for (const [x, m] of [[-0.3, 'light_amber'], [0.3, 'light_dead']]) { cyl(k, 0.08, 0.08, 0.05, [x, 3.5, 0.22], m, { rot: [PI / 2, 0, 0], seg: 12 }); }
      box(k, [0.18, 0.3, 0.04], [1.4, 1.3, 0.21], 'metal_steel'); cyl(k, 0.05, 0.05, 0.03, [1.4, 1.35, 0.235], 'light_green', { rot: [PI / 2, 0, 0], seg: 10 });
      for (const [n, s] of [['door_l', -1], ['door_r', 1]]) { k.node(n, [s * 0.5, 1.55, 0.1]); box(k, [1.0, 3.0, 0.06], [0, 0, 0], 'paint_grey'); for (const y of [-0.8, 0, 0.8]) box(k, [0.9, 0.04, 0.065], [0, y, 0], 'metal_dark', { detail: true }); box(k, [0.04, 3.0, 0.07], [-s * 0.48, 0, 0], 'rubber', { detail: true }); k.at('root'); }
      for (const s of [-1, 1]) k.collide({ type: 'box', min: [s * 1.4 - 0.4, 0, -0.2], max: [s * 1.4 + 0.4, 3.2, 0.2] });
      return { animations: [clip('open', [slide('door_l', [-0.5, 1.55, 0.1], [-1.45, 1.55, 0.1], 5), slide('door_r', [0.5, 1.55, 0.1], [1.45, 1.55, 0.1], 5)])] };
    },
  },
  lift_cables: {
    title: 'Lift cable head', desc: 'Shaft-top winding head: steel beams, a 1.4 m grooved sheave (animated), counterweight guide rails, four hoist cables dropping 6 m, and a brake drum.', use: 'Top of elevator shafts and mine lifts.',
    build(k) {
      for (const s of [-1, 1]) box(k, [3, 0.3, 0.2], [0, 6.2, s * 0.6], 'paint_grey');
      for (const s of [-1, 1]) box(k, [0.4, 0.8, 0.12], [0, 6.65, s * 0.35], 'metal_dark');
      k.node('sheave', [0, 7.0, 0]);
      cyl(k, 0.7, 0.7, 0.4, [0, 0, 0], 'metal_dark', { rot: [PI / 2, 0, 0], seg: 28 });
      for (let i = 0; i < 4; i++) torus(k, 0.68, 0.02, [0, 0, -0.15 + i * 0.1], 'metal_steel', { seg: 28, tseg: 4, detail: true });
      for (let i = 0; i < 6; i++) box(k, [0.08, 0.9, 0.08], [0, 0, 0.22], 'metal_steel', { rot: [0, 0, i * PI / 6] });
      k.at('root');
      for (let i = 0; i < 4; i++) { const z = -0.15 + i * 0.1; pipe(k, [-0.7, 7, z], [-0.7, 0, z], 0.015, 'metal_steel', { seg: 5 }); pipe(k, [0.7, 7, z], [0.7, 2.5, z], 0.015, 'metal_steel', { seg: 5 }); }
      box(k, [0.5, 1.2, 0.5], [0.7, 1.9, 0], 'metal_dark'); for (let y = 1.4; y < 2.5; y += 0.2) box(k, [0.52, 0.02, 0.52], [0.7, y, 0], 'hazard', { detail: true });
      for (const s of [-1, 1]) box(k, [0.08, 6, 0.08], [0.7, 3, s * 0.35], 'metal_galv');
      cyl(k, 0.35, 0.35, 0.3, [-1.1, 6.6, 0], 'paint_red', { rot: [PI / 2, 0, 0], seg: 18 }); box(k, [0.15, 0.6, 0.4], [-1.5, 6.6, 0], 'metal_dark');
      k.collide({ type: 'box', min: [-1.5, 6.05, -0.7], max: [1.5, 7.7, 0.7] });
      return { animations: [clip('wind', [spin('sheave', 'z', 0.4)])] };
    },
  },
};

// ---------------------------------------------------------------- transportation
const transportation = {
  lift_platform: {
    title: 'Scissor lift platform', desc: '2.5 x 2 m scissor lift: base frame, two scissor stages, hydraulic ram, grated deck with hazard edges and railings, rising and falling (animated).', use: 'Moving platforms between levels; pair with the game\'s moving-platform op.',
    interactive: 'The deck node is the moving surface; the game\'s platform op moves the collider.',
    build(k) {
      box(k, [2.5, 0.15, 2.0], [0, 0.075, 0], 'paint_yellow'); for (const s of [-1, 1]) box(k, [2.5, 0.08, 0.1], [0, 0.04, s * 1.0], 'hazard_black', { detail: true });
      for (const s of [-1, 1]) for (const d of [-1, 1]) box(k, [2.3, 0.08, 0.06], [0, 0.65, s * 0.9], 'metal_dark', { rot: [0, 0, d * 0.42] });
      cyl(k, 0.08, 0.08, 0.9, [0.3, 0.6, 0], 'paint_red', { rot: [0, 0, 1.0], seg: 10 });
      k.node('deck', [0, 1.2, 0]);
      box(k, [2.5, 0.12, 2.0], [0, 0, 0], 'metal_galv'); grille(k, 2.3, 1.8, 0, 16, 0.02, 'metal_dark', { flat: true, pos: [0, 0.065, 0] });
      for (const s of [-1, 1]) { box(k, [2.5, 0.05, 0.05], [0, 1.0, s * 0.97], 'paint_yellow'); for (const x of [-1.2, 0, 1.2]) box(k, [0.05, 1.0, 0.05], [x, 0.5, s * 0.97], 'paint_yellow'); }
      box(k, [0.05, 0.05, 2.0], [-1.22, 1.0, 0], 'paint_yellow');
      k.collide({ type: 'box', min: [-1.25, 1.14, -1], max: [1.25, 1.26, 1], node: 'deck' });
      return { animations: [clip('lift', [slide('deck', [0, 1.2, 0], [0, 3.2, 0], 8)])] };
    },
  },
  freight_cart: {
    title: 'Underground freight cart', desc: 'Rail freight wagon 3 m long: steel tub with ribs, four flanged wheels on axles turning (animated), buffers, couplings and a load of crates.', use: 'Freight lines, salt mine tracks (pairs with the mine track model).',
    build(k) {
      box(k, [3, 0.2, 1.4], [0, 0.6, 0], 'metal_dark');
      for (const s of [-1, 1]) { box(k, [3, 0.9, 0.06], [0, 1.15, s * 0.68], 'paint_green'); box(k, [0.06, 0.9, 1.4], [s * 1.47, 1.15, 0], 'paint_green'); }
      for (let x = -1.2; x <= 1.2; x += 0.6) for (const s of [-1, 1]) box(k, [0.08, 0.9, 0.04], [x, 1.15, s * 0.72], 'metal_dark', { detail: true });
      for (const s of [-1, 1]) { cyl(k, 0.1, 0.1, 0.15, [s * 1.6, 0.6, 0.45], 'metal_dark', { rot: [0, 0, PI / 2], seg: 10 }); cyl(k, 0.1, 0.1, 0.15, [s * 1.6, 0.6, -0.45], 'metal_dark', { rot: [0, 0, PI / 2], seg: 10 }); box(k, [0.25, 0.08, 0.08], [s * 1.6, 0.5, 0], 'metal_steel'); }
      for (const [x, z, h] of [[-0.6, -0.2, 0.6], [0.3, 0.2, 0.5], [0.9, -0.25, 0.4]]) box(k, [0.55, h, 0.55], [x, 0.7 + h / 2, z], 'wood', { r: 0.02 });
      [-0.9, 0.9].forEach((x, i) => { k.node('axle' + i, [x, 0.3, 0]); cyl(k, 0.04, 0.04, 1.2, [0, 0, 0], 'metal_steel', { rot: [PI / 2, 0, 0], seg: 8 }); for (const s of [-1, 1]) { cyl(k, 0.28, 0.28, 0.1, [0, 0, s * 0.5], 'metal_dark', { rot: [PI / 2, 0, 0], seg: 18 }); cyl(k, 0.32, 0.32, 0.03, [0, 0, s * 0.45], 'metal_dark', { rot: [PI / 2, 0, 0], seg: 18 }); for (let j = 0; j < 4; j++) box(k, [0.04, 0.4, 0.02], [0, 0, s * 0.56], 'metal_steel', { rot: [0, 0, j * PI / 4], detail: true }); } k.at('root'); });
      k.collide({ type: 'box', min: [-1.5, 0, -0.7], max: [1.5, 1.6, 0.7] });
      return { animations: [clip('roll', [spin('axle0', 'z', -0.8), spin('axle1', 'z', -0.8)])] };
    },
  },
  conveyor_platform: {
    title: 'Conveyor platform', desc: 'Overhead-rail moving platform: 2 x 2 m pallet hanging from a trolley with four wheels, swinging on its hangers as it shuttles along a 6 m rail (animated).', use: 'Moving platforms across pits; freight halls.',
    interactive: 'Trolley node "carrier" moves; drive the game\'s platform op along the same path.',
    build(k) {
      box(k, [6.5, 0.25, 0.2], [0, 4, 0], 'paint_grey'); for (const x of [-3, 3]) box(k, [0.2, 0.8, 0.2], [x, 4.5, 0], 'paint_grey');
      k.node('carrier', [-2, 4, 0]);
      box(k, [0.6, 0.25, 0.5], [0, 0.25, 0], 'paint_yellow'); for (const s of [-1, 1]) for (const x of [-0.2, 0.2]) cyl(k, 0.1, 0.1, 0.05, [x, 0.13, s * 0.14], 'metal_dark', { rot: [PI / 2, 0, 0], seg: 12 });
      for (const s of [-1, 1]) for (const x of [-0.9, 0.9]) pipe(k, [0, 0, 0], [x, -2.5, s * 0.9], 0.02, 'metal_steel', { seg: 5 });
      box(k, [2, 0.15, 2], [0, -2.55, 0], 'wood_dark'); for (const x of [-0.8, 0, 0.8]) box(k, [0.12, 0.12, 2], [x, -2.67, 0], 'wood');
      for (const s of [-1, 1]) box(k, [2, 0.06, 0.06], [0, -2.45, s * 1.0], 'hazard', { detail: true });
      k.at('root'); k.collide({ type: 'box', min: [-1, 1.38, -1], max: [1, 1.52, 1], node: 'carrier' });
      return { animations: [clip('shuttle', [slide('carrier', [-2, 4, 0], [2, 4, 0], 10)])] };
    },
  },
};

// ---------------------------------------------------------------- remaining industrial
const industrial_machinery = {
  mechanical_lift: {
    title: 'Mechanical rack lift', desc: 'Goods lift: two lattice masts with toothed racks, a cage car with gate and motor pod, counterweight and a cable chain. The car travels 3 m (animated).', use: 'Moving cargo between gallery levels; works as an elevator with the game\'s platform op.',
    interactive: 'The car node carries a deck collider for the game\'s platform op.',
    build(k) {
      for (const s of [-1, 1]) { for (const z of [-0.25, 0.25]) box(k, [0.08, 5, 0.08], [s * 1.2, 2.5, z], 'paint_yellow'); for (let y = 0.4; y < 5; y += 0.5) box(k, [0.06, 0.06, 0.5], [s * 1.2, y, 0], 'paint_yellow', { detail: true }); for (let y = 0.1; y < 5; y += 0.12) box(k, [0.08, 0.05, 0.04], [s * 1.12, y, 0], 'metal_dark', { detail: true }); }
      box(k, [2.6, 0.15, 0.6], [0, 5, 0], 'paint_yellow');
      box(k, [0.4, 0.8, 0.4], [0, 3.5, -0.7], 'hazard_black'); pipe(k, [0, 5, -0.7], [0, 3.9, -0.7], 0.02, 'metal_steel', { seg: 5 });
      k.node('car', [0, 0.3, 0]);
      box(k, [2.0, 0.12, 1.8], [0, 0, 0.6], 'metal_galv');
      for (const x of [-1, 1]) box(k, [0.05, 2.0, 1.8], [x * 0.97, 1.0, 0.6], 'metal_galv', { detail: false });
      box(k, [2.0, 2.0, 0.05], [0, 1.0, -0.28], 'metal_galv');
      for (let x = -0.9; x <= 0.9; x += 0.15) box(k, [0.02, 1.0, 0.02], [x, 0.6, 1.48], 'metal_steel', { detail: true });
      box(k, [2.0, 0.05, 0.05], [0, 1.1, 1.48], 'paint_yellow');
      box(k, [0.4, 0.4, 0.35], [0.7, 2.2, -0.1], 'paint_blue');
      k.at('root'); k.collide({ type: 'box', min: [-1, 0.24, -0.3], max: [1, 0.36, 1.5], node: 'car' });
      return { animations: [clip('travel', [slide('car', [0, 0.3, 0], [0, 3.3, 0], 12)])] };
    },
  },
  rotating_machinery: {
    title: 'Rotating crusher drum', desc: 'Heavy rotating drum on trunnion rollers: 2 m riveted drum with lifting flights inside, girth gear, pinion and drive motor, feed chute. Drum turns (animated).', use: 'Salt processing, the mine works, any hall that needs big turning machinery.',
    build(k) {
      box(k, [4.6, 0.3, 2.6], [0, 0.15, 0], 'concrete_dark');
      for (const x of [-1.5, 1.5]) for (const z of [-0.7, 0.7]) { box(k, [0.4, 0.5, 0.3], [x, 0.55, z], 'metal_dark'); cyl(k, 0.2, 0.2, 0.2, [x, 0.75, z], 'metal_steel', { rot: [0, 0, PI / 2], seg: 14 }); }
      k.node('drum', [0, 1.75, 0]);
      cyl(k, 1.0, 1.0, 3.6, [0, 0, 0], 'metal_rust', { rot: [0, 0, PI / 2], seg: 28 });
      for (const x of [-1.5, 1.5]) torus(k, 1.03, 0.07, [x, 0, 0], 'metal_steel', { rot: [0, PI / 2, 0], seg: 28, tseg: 6 });
      extrude(k, Array.from({ length: 60 }, (_, i) => { const a = -i / 60 * PI * 2, r = i % 2 ? 1.2 : 1.12; return [Math.cos(a) * r, Math.sin(a) * r]; }), 0.15, [0.6, 0, 0], 'metal_dark', { rot: [0, PI / 2, 0], holes: [Array.from({ length: 20 }, (_, i) => [Math.cos(i / 20 * PI * 2) * 1.0, Math.sin(i / 20 * PI * 2) * 1.0])] });
      for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2; for (const x of [-1.0, 0, 1.0]) cyl(k, 0.025, 0.025, 0.02, [x, Math.sin(a) * 1.005, Math.cos(a) * 1.005], 'metal_dark', { rot: [a, 0, 0], seg: 6, detail: true }); }
      cyl(k, 0.95, 0.6, 0.2, [-1.85, 0, 0], 'metal_dark', { rot: [0, 0, PI / 2], seg: 24 });
      k.at('root');
      cyl(k, 0.25, 0.25, 0.2, [0.7, 0.55, 1.2], 'metal_dark', { rot: [0, 0, PI / 2], seg: 14 });
      box(k, [1.2, 0.6, 0.6], [1.4, 0.6, 1.5], 'paint_green');
      box(k, [0.8, 0.1, 1.2], [-2.5, 2.3, 0], 'metal_galv', { rot: [0, 0, -0.5] }); for (const s of [-1, 1]) box(k, [0.8, 0.4, 0.05], [-2.5, 2.45, s * 0.6], 'metal_galv', { rot: [0, 0, -0.5] });
      k.collide({ type: 'box', min: [-2.3, 0, -1.3], max: [2.3, 2.95, 1.3] });
      return { animations: [clip('turn', [spin('drum', 'x', 0.2)])] };
    },
  },
};

export default { gel_equipment, pneumatic_systems, doors_and_elevators, transportation, industrial_machinery };
