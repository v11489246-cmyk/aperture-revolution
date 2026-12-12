// Industrial machinery, pump stations, pipes and valves, cables and electrical.
// Moving parts are separate nodes with their pivot on the axis they turn about, and carry looping
// glTF animations (the game plays them with an AnimationMixer, or drives the nodes directly).
import { box, boxMM, cyl, sphere, torus, lathe, extrude, tube, pipe, bolts, grille, ring, spin, swing, slide, clip, PI } from '../lib.mjs';

// a spur gear outline (teeth on a circle) for extrusion
function gearShape(r, teeth, depth = 0.08) {
  const pts = [];
  for (let i = 0; i < teeth; i++) {
    const a = i / teeth * PI * 2, w = PI / teeth * 0.5;
    for (const [da, rr] of [[-w * 1.2, r], [-w * 0.6, r + depth], [w * 0.6, r + depth], [w * 1.2, r]]) pts.push([Math.cos(a + da) * rr, Math.sin(a + da) * rr]);
  }
  return pts;
}
const circle = (r, n = 16, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => [cx + Math.cos(-i / n * PI * 2) * r, cy + Math.sin(-i / n * PI * 2) * r]);
// a horizontal motor body along X: ribbed cylinder, end bells, foot plate, terminal box
function motor(k, L, R, pos, m = 'paint_blue') {
  const [x, y, z] = pos;
  cyl(k, R, R, L, [x, y, z], m, { rot: [0, 0, PI / 2], seg: 20 });
  for (let i = 0; i < 10; i++) box(k, [L * 0.8, 0.03, 0.04], [x, y + Math.sin(i / 10 * PI * 2) * (R + 0.015), z + Math.cos(i / 10 * PI * 2) * (R + 0.015)], m, { rot: [i / 10 * PI * 2, 0, 0], detail: true });
  for (const s of [-1, 1]) lathe(k, [[R, 0], [R * 0.95, 0.06], [R * 0.6, 0.12], [R * 0.25, 0.14]], [x + s * L / 2, y, z], m, { rot: [0, 0, -s * PI / 2], seg: 20 });
  box(k, [L * 0.9, 0.06, R * 2.2], [x, y - R - 0.03, z], 'metal_dark');
  box(k, [R * 0.7, R * 0.5, R * 0.6], [x, y + R + R * 0.2, z], m); box(k, [R * 0.5, 0.02, R * 0.4], [x, y + R + R * 0.46, z], 'metal_steel', { detail: true });
}
const gauge = (k, pos, rot, r = 0.08) => {
  cyl(k, r, r, 0.04, pos, 'metal_steel', { rot, seg: 16 });
  const [rx] = rot; const face = [pos[0], pos[1], pos[2]];
  cyl(k, r * 0.86, r * 0.86, 0.042, face, 'paint_offwhite', { rot, seg: 16, detail: true });
};

const industrial_machinery = {
  generator: {
    title: 'Diesel generator set', desc: 'Skid-mounted generator: engine block with rocker covers and exhaust stack, alternator drum, radiator with fan guard, control box and fuel lines. 4.2 x 2.4 x 1.6 m.', use: 'Generator halls, emergency power rooms.',
    build(k) {
      box(k, [4.2, 0.2, 1.6], [0, 0.1, 0], 'metal_dark');
      for (const s of [-1, 1]) box(k, [4.2, 0.2, 0.12], [0, 0.1, s * 0.74], 'paint_yellow');
      box(k, [1.8, 1.1, 1.0], [-0.6, 0.75, 0], 'paint_green', { r: 0.05 });
      for (const s of [-1, 1]) box(k, [1.6, 0.18, 0.3], [-0.6, 1.39, s * 0.25], 'paint_green', { r: 0.04 });
      for (let i = 0; i < 6; i++) pipe(k, [-1.3 + i * 0.28, 1.1, 0.5], [-1.3 + i * 0.28, 0.9, 0.62], 0.035, 'metal_rust', { seg: 8 });
      tube(k, [[-1.3, 0.9, 0.62], [0.2, 0.9, 0.65], [0.35, 1.5, 0.6], [0.4, 2.4, 0.55]], 0.08, 'metal_rust', { seg: 10 });
      cyl(k, 0.1, 0.1, 0.3, [0.4, 2.5, 0.55], 'metal_dark', { seg: 10 });
      cyl(k, 0.6, 0.6, 1.2, [1.1, 0.8, 0], 'paint_green', { rot: [0, 0, PI / 2], seg: 24 });
      for (let i = 0; i < 8; i++) box(k, [1.0, 0.04, 0.05], [1.1, 0.8 + Math.sin(i / 8 * PI * 2) * 0.61, Math.cos(i / 8 * PI * 2) * 0.61], 'paint_green', { rot: [i / 8 * PI * 2, 0, 0], detail: true });
      box(k, [0.25, 1.3, 1.4], [-1.85, 0.85, 0], 'metal_dark'); grille(k, 1.3, 1.2, 0, 16, 0.02, 'metal_steel', { pos: [-1.98, 0.85, 0], vertical: true });
      box(k, [0.5, 0.7, 0.3], [1.6, 1.6, -0.55], 'paint_grey'); box(k, [0.3, 0.2, 0.02], [1.6, 1.75, -0.39], 'screen');
      for (let i = 0; i < 4; i++) cyl(k, 0.025, 0.025, 0.03, [1.48 + i * 0.08, 1.5, -0.39], i % 2 ? 'light_green' : 'light_red', { rot: [PI / 2, 0, 0], seg: 8, detail: true });
      tube(k, [[1.6, 1.25, -0.55], [1.5, 0.95, -0.6], [1.2, 0.9, -0.62]], 0.03, 'rubber', { seg: 6 });
      k.collide({ type: 'box', min: [-2.1, 0, -0.8], max: [2.1, 1.6, 0.8] });
    },
  },
  turbine: {
    title: 'Steam turbine', desc: 'Horizontal steam turbine 5 m long: split casing with bolted flange, steam inlet and governor valve, exposed shaft coupling and a turning rotor disc (animated).', use: 'Turbine floors, generator halls.',
    build(k) {
      lathe(k, [[0.5, 0], [0.9, 0.4], [1.0, 2.4], [0.8, 3.4], [0.45, 3.8]], [-1.9, 1.3, 0], 'paint_grey', { rot: [0, 0, -PI / 2], seg: 28 });
      box(k, [3.8, 0.08, 2.15], [0, 1.3, 0], 'metal_dark');
      bolts(k, Array.from({ length: 14 }, (_, i) => [-1.7 + i * 0.26, 1.35, 1.07]), 0.03, 0.04, 'metal_steel', { axis: 'y' });
      bolts(k, Array.from({ length: 14 }, (_, i) => [-1.7 + i * 0.26, 1.35, -1.07]), 0.03, 0.04, 'metal_steel', { axis: 'y' });
      for (const x of [-1.6, 1.6]) box(k, [0.5, 1.0, 1.6], [x, 0.5, 0], 'concrete_dark');
      pipe(k, [-0.8, 2.2, 0], [-0.8, 3.4, 0], 0.22, 'metal_rust', { flange: 0.08, flangeMat: 'metal_dark' });
      cyl(k, 0.3, 0.3, 0.5, [-0.8, 2.6, 0.35], 'paint_red', { rot: [PI / 2, 0, 0], seg: 14 });
      torus(k, 0.25, 0.025, [-0.8, 2.6, 0.65], 'paint_red', { seg: 18, tseg: 6 });
      cyl(k, 0.12, 0.12, 0.8, [2.3, 1.3, 0], 'metal_steel', { rot: [0, 0, PI / 2], seg: 14 });
      cyl(k, 0.3, 0.3, 0.2, [2.7, 1.3, 0], 'metal_dark', { rot: [0, 0, PI / 2], seg: 18 });
      k.node('rotor', [2.95, 1.3, 0]);
      cyl(k, 0.7, 0.7, 0.12, [0, 0, 0], 'metal_steel', { rot: [0, 0, PI / 2], seg: 28 });
      for (let i = 0; i < 12; i++) box(k, [0.14, 0.5, 0.05], [0.06, Math.sin(i / 12 * PI * 2) * 0.45, Math.cos(i / 12 * PI * 2) * 0.45], 'metal_dark', { rot: [i / 12 * PI * 2, 0.4, 0] });
      k.collide({ type: 'box', min: [-2.4, 0, -1.1], max: [3.1, 2.4, 1.1] });
      return { animations: [clip('run', [spin('rotor', 'x', 1.5)])] };
    },
  },
  electric_motor: {
    title: 'Electric motor', desc: '1.2 m induction motor on a bedplate: ribbed cooling fins, end bells, terminal box, and a coupling that turns (animated).', use: 'Next to pumps, fans and conveyors.',
    build(k) {
      motor(k, 1.0, 0.32, [0, 0.42, 0]);
      for (const s of [-1, 1]) box(k, [0.9, 0.08, 0.1], [0, 0.04, s * 0.3], 'metal_dark');
      bolts(k, [[-0.4, 0.09, 0.3], [0.4, 0.09, 0.3], [-0.4, 0.09, -0.3], [0.4, 0.09, -0.3]], 0.025, 0.03, 'metal_steel', { axis: 'y' });
      k.node('coupling', [0.72, 0.42, 0]);
      cyl(k, 0.05, 0.05, 0.3, [0, 0, 0], 'metal_steel', { rot: [0, 0, PI / 2], seg: 10 });
      cyl(k, 0.13, 0.13, 0.1, [0.12, 0, 0], 'paint_yellow', { rot: [0, 0, PI / 2], seg: 16 });
      for (let i = 0; i < 4; i++) box(k, [0.11, 0.04, 0.04], [0.12, Math.sin(i * PI / 2) * 0.1, Math.cos(i * PI / 2) * 0.1], 'metal_dark', { detail: true });
      k.collide({ type: 'box', min: [-0.7, 0, -0.36], max: [0.9, 0.95, 0.36] });
      return { animations: [clip('run', [spin('coupling', 'x', 3)])] };
    },
  },
  hydraulic_piston: {
    title: 'Hydraulic press piston', desc: 'Vertical hydraulic ram 3 m tall: cylinder barrel with tie rods and hoses, chrome rod and a press head that strokes up and down (animated).', use: 'Presses, crushers, lift jacks.',
    build(k) {
      box(k, [1.2, 0.2, 1.2], [0, 3.1, 0], 'metal_dark');
      cyl(k, 0.32, 0.32, 1.4, [0, 2.3, 0], 'paint_red', { seg: 20 });
      for (const y of [1.6, 3.0]) cyl(k, 0.4, 0.4, 0.1, [0, y, 0], 'metal_dark', { seg: 20 });
      for (const [x, z] of ring(4, 0.36, (a, b) => [a, b])) pipe(k, [x, 1.6, z], [x, 3.0, z], 0.025, 'metal_steel', { seg: 6 });
      tube(k, [[0.38, 2.8, 0], [0.7, 2.9, 0.1], [0.9, 3.3, 0.3]], 0.04, 'rubber', { seg: 6 });
      tube(k, [[0.38, 1.8, 0.1], [0.75, 1.9, 0.2], [0.95, 3.25, 0.45]], 0.04, 'rubber', { seg: 6 });
      k.node('ram', [0, 1.55, 0]);
      cyl(k, 0.14, 0.14, 1.2, [0, -0.6, 0], 'metal_steel', { seg: 16 });
      box(k, [1.0, 0.25, 1.0], [0, -1.25, 0], 'metal_dark');
      for (let i = 0; i < 10; i++) for (const s of [-1, 1]) box(k, [0.1, 0.12, 0.012], [-0.45 + i * 0.1, -1.25, s * 0.506], i % 2 ? 'hazard_black' : 'hazard', { detail: true });
      k.collide({ type: 'box', min: [-0.6, 0, -0.6], max: [0.6, 3.2, 0.6] });
      return { animations: [clip('press', [slide('ram', [0, 1.55, 0], [0, 0.9, 0], 3)])] };
    },
  },
  mechanical_arm: {
    title: 'Mechanical arm', desc: 'Ceiling-capable industrial arm: turntable base, shoulder, upper arm, forearm, wrist and two-finger gripper, hydraulic lines along the links. Shoulder and elbow sway (animated).', use: 'Assembly lines, test-equipment handlers, cube factories.',
    build(k) {
      cyl(k, 0.45, 0.5, 0.25, [0, 0.125, 0], 'metal_dark', { seg: 20 });
      k.node('turret', [0, 0.25, 0]);
      cyl(k, 0.35, 0.38, 0.35, [0, 0.175, 0], 'paint_yellow', { seg: 20 });
      box(k, [0.4, 0.5, 0.5], [0, 0.55, 0], 'paint_yellow', { r: 0.05 });
      k.node('shoulder', [0, 0.75, 0], 'turret');
      cyl(k, 0.2, 0.2, 0.55, [0, 0, 0], 'metal_dark', { rot: [0, 0, PI / 2], seg: 16 });
      box(k, [0.26, 1.5, 0.26], [0, 0.75, 0], 'paint_yellow', { r: 0.04 });
      tube(k, [[0.15, 0.1, 0.1], [0.18, 0.8, 0.12], [0.15, 1.45, 0.1]], 0.025, 'rubber', { seg: 6 });
      k.node('elbow', [0, 1.5, 0], 'shoulder');
      cyl(k, 0.16, 0.16, 0.45, [0, 0, 0], 'metal_dark', { rot: [0, 0, PI / 2], seg: 16 });
      box(k, [0.2, 0.2, 1.2], [0, 0, 0.6], 'paint_yellow', { r: 0.04 });
      cyl(k, 0.1, 0.12, 0.25, [0, 0, 1.3], 'metal_dark', { rot: [PI / 2, 0, 0], seg: 12 });
      for (const s of [-1, 1]) { box(k, [0.04, 0.05, 0.25], [s * 0.07, 0, 1.5], 'metal_steel'); box(k, [0.06, 0.05, 0.04], [s * 0.05, 0, 1.62], 'metal_steel'); }
      k.collide({ type: 'cyl', r: 0.5, h: 0.6, pos: [0, 0.3, 0] });
      return { animations: [clip('work', [swing('turret', 'y', 0.8, 6), swing('shoulder', 'x', 0.3, 4), swing('elbow', 'x', 0.45, 3)])] };
    },
  },
  gear_assembly: {
    title: 'Gear assembly', desc: 'Open gear train on a wall plate: a large spur gear driving a pinion and an idler, with hubs, keys and a guard rail. Gears turn in mesh (animated).', use: 'Lift winding rooms, lock mechanisms, decorative machinery walls.',
    build(k) {
      box(k, [3.2, 2.4, 0.12], [0, 1.2, 0], 'paint_grey');
      bolts(k, [[-1.5, 0.1, 0.07], [1.5, 0.1, 0.07], [-1.5, 2.3, 0.07], [1.5, 2.3, 0.07]], 0.03, 0.03, 'metal_steel');
      const g = (name, x, y, r, teeth, m) => {
        k.node(name, [x, y, 0.2]);
        extrude(k, gearShape(r, teeth, 0.07), 0.1, [0, 0, 0], m, { holes: [circle(0.06, 12)] });
        cyl(k, 0.12, 0.12, 0.16, [0, 0, 0], 'metal_dark', { rot: [PI / 2, 0, 0], seg: 14 });
        for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; extrude(k, circle(r * 0.15, 10, Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55), 0.11, [0, 0, 0], 'metal_dark', { detail: true }); }
        k.at('root'); cyl(k, 0.04, 0.04, 0.3, [x, y, 0.15], 'metal_steel', { rot: [PI / 2, 0, 0], seg: 8 });
      };
      g('gear_big', -0.5, 1.2, 0.8, 30, 'brass');
      g('gear_pinion', 0.62, 1.55, 0.35, 13, 'metal_steel');
      g('gear_idler', 0.55, 0.55, 0.3, 11, 'metal_steel');
      k.at('root'); pipe(k, [-1.5, 2.2, 0.4], [1.5, 2.2, 0.4], 0.02, 'paint_yellow');
      k.collide({ type: 'box', min: [-1.6, 0, 0], max: [1.6, 2.4, 0.35] });
      return { animations: [clip('turn', [spin('gear_big', 'z', 0.2, { duration: 5 }), spin('gear_pinion', 'z', -0.2 * 30 / 13, { duration: 5 }), spin('gear_idler', 'z', -0.2 * 30 / 11, { duration: 5 })])] };
    },
  },
  flywheel: {
    title: 'Flywheel', desc: '2.4 m spoked cast-iron flywheel on pedestal bearings with a belt pulley, turning slowly (animated).', use: 'Old winding houses, pump stations, generator halls.',
    build(k) {
      for (const s of [-1, 1]) { box(k, [0.4, 1.4, 0.5], [0, 0.7, s * 0.45], 'paint_green'); cyl(k, 0.16, 0.16, 0.5, [0, 1.45, s * 0.45], 'metal_dark', { rot: [PI / 2, 0, 0], seg: 14 }); }
      box(k, [1.2, 0.15, 1.4], [0, 0.075, 0], 'concrete_dark');
      k.node('wheel', [0, 1.45, 0]);
      torus(k, 1.1, 0.1, [0, 0, 0], 'metal_dark', { seg: 36, tseg: 8 });
      cyl(k, 0.18, 0.18, 0.3, [0, 0, 0], 'metal_dark', { rot: [PI / 2, 0, 0], seg: 16 });
      for (let i = 0; i < 6; i++) box(k, [0.09, 1.0, 0.06], [Math.sin(i / 6 * PI * 2) * 0.6, Math.cos(i / 6 * PI * 2) * 0.6, 0], 'metal_dark', { rot: [0, 0, -i / 6 * PI * 2] });
      cyl(k, 0.08, 0.08, 1.2, [0, 0, 0], 'metal_steel', { rot: [PI / 2, 0, 0], seg: 10 });
      cyl(k, 0.35, 0.35, 0.2, [0, 0, 0.6], 'paint_red', { rot: [PI / 2, 0, 0], seg: 18 });
      k.collide({ type: 'box', min: [-1.25, 0, -0.7], max: [1.25, 2.65, 0.7] });
      return { animations: [clip('turn', [spin('wheel', 'z', 0.3)])] };
    },
  },
  conveyor: {
    title: 'Belt conveyor', desc: '4 m roller belt conveyor at waist height: side frames, legs with cross-bracing, rollers that turn (animated), drive motor and guard rails.', use: 'Cube factories, cargo halls, the sorting office. The game moves objects on it.',
    interactive: 'Pair with a surface-velocity trigger: objects on the belt are carried along +X.',
    build(k) {
      const L = 4, W = 0.9, Hh = 0.85;
      for (const s of [-1, 1]) { box(k, [L, 0.2, 0.06], [0, Hh - 0.05, s * W / 2], 'paint_yellow'); box(k, [L, 0.04, 0.04], [0, Hh + 0.22, s * (W / 2 + 0.02)], 'paint_yellow'); }
      for (const x of [-L / 2 + 0.15, 0, L / 2 - 0.15]) for (const s of [-1, 1]) { box(k, [0.06, Hh - 0.15, 0.06], [x, (Hh - 0.15) / 2, s * (W / 2 - 0.02)], 'paint_grey'); box(k, [0.15, 0.02, 0.15], [x, 0.01, s * (W / 2 - 0.02)], 'metal_dark'); }
      for (const x of [-L / 2 + 0.15, L / 2 - 0.15]) pipe(k, [x, 0.25, -W / 2], [x, 0.6, W / 2], 0.015, 'paint_grey', { seg: 6 });
      box(k, [L - 0.1, 0.02, W - 0.1], [0, Hh + 0.07, 0], 'rubber');
      box(k, [L - 0.1, 0.02, W - 0.1], [0, Hh - 0.08, 0], 'rubber');
      for (let i = 0; i < 9; i++) { const x = -L / 2 + 0.25 + i * (L - 0.5) / 8; k.node('roller' + i, [x, Hh, 0]); cyl(k, 0.06, 0.06, W - 0.12, [0, 0, 0], 'metal_steel', { rot: [PI / 2, 0, 0], seg: 10 }); box(k, [0.02, 0.1, 0.02], [0, 0, W / 2 - 0.08], 'metal_dark', { detail: true }); k.at('root'); }
      motor(k, 0.4, 0.14, [L / 2 - 0.3, 0.45, W / 2 + 0.25]);
      k.collide({ type: 'box', min: [-L / 2, 0, -W / 2], max: [L / 2, Hh + 0.08, W / 2] });
      return { animations: [clip('run', Array.from({ length: 9 }, (_, i) => spin('roller' + i, 'z', -1.2)))] };
    },
  },
  industrial_fan: {
    title: 'Industrial wall fan', desc: '1.6 m extraction fan: square housing with shroud, five-blade rotor on a hub (animated), wire guard and motor pod.', use: 'Ventilation walls, steam rooms, tunnels.',
    build(k) {
      box(k, [1.8, 1.8, 0.35], [0, 0.9, 0], 'paint_grey');
      torus(k, 0.78, 0.05, [0, 0.9, 0.18], 'metal_dark', { seg: 32, tseg: 6 });
      for (let i = 0; i < 4; i++) box(k, [0.06, 0.06, 0.4], [(i % 2 ? 0.82 : -0.82), (i < 2 ? 0.08 : 1.72), 0.05], 'metal_dark', { detail: true });
      cyl(k, 0.18, 0.2, 0.4, [0, 0.9, -0.05], 'paint_blue', { rot: [PI / 2, 0, 0], seg: 16 });
      for (let i = 0; i < 4; i++) box(k, [1.56, 0.03, 0.03], [0, 0.9, 0.26], 'metal_steel', { rot: [0, 0, i * PI / 4], detail: true });
      for (const r of [0.3, 0.55, 0.75]) torus(k, r, 0.012, [0, 0.9, 0.26], 'metal_steel', { seg: 28, tseg: 4, detail: true });
      k.node('rotor', [0, 0.9, 0.12]);
      cyl(k, 0.14, 0.14, 0.12, [0, 0, 0], 'metal_dark', { rot: [PI / 2, 0, 0], seg: 14 });
      for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; extrude(k, [[0.1, -0.06], [0.72, -0.14], [0.74, 0.12], [0.1, 0.05]], 0.015, [0, 0, 0], 'metal_galv', { rot: [0.35, 0, a] }); }
      k.collide({ type: 'box', min: [-0.9, 0, -0.18], max: [0.9, 1.8, 0.3] });
      return { animations: [clip('run', [spin('rotor', 'z', 2.5)])] };
    },
  },
  ventilation_unit: {
    title: 'Air handling unit', desc: 'Floor-standing ventilation unit 2.4 m long: filter section with access doors and handles, fan section with louvres, rectangular duct rising to the ceiling and flexible connector.', use: 'Plant rooms, offices, observation decks.',
    build(k) {
      box(k, [2.4, 1.4, 1.2], [0, 0.75, 0], 'paint_cream', { r: 0.03 }); box(k, [2.4, 0.1, 1.2], [0, 0.05, 0], 'metal_dark');
      for (const x of [-0.7, 0.1]) { box(k, [0.7, 1.1, 0.02], [x, 0.78, 0.61], 'paint_cream'); box(k, [0.05, 0.2, 0.04], [x + 0.28, 0.8, 0.63], 'metal_steel', { detail: true }); for (const y of [0.4, 1.2]) box(k, [0.08, 0.06, 0.03], [x - 0.33, y, 0.62], 'metal_dark', { detail: true }); }
      grille(k, 0.6, 0.9, 0, 14, 0.025, 'metal_dark', { pos: [0.85, 0.8, 0.615] });
      box(k, [0.9, 0.18, 0.7], [0.6, 1.54, 0], 'rubber');
      box(k, [0.8, 2.0, 0.6], [0.6, 2.63, 0], 'metal_galv');
      for (let y = 1.8; y < 3.6; y += 0.6) box(k, [0.84, 0.04, 0.64], [0.6, y, 0], 'metal_galv', { detail: true });
      box(k, [0.3, 0.2, 0.02], [-1.0, 1.25, 0.61], 'paint_offwhite', { detail: true });
      k.collide({ type: 'box', min: [-1.2, 0, -0.6], max: [1.2, 1.45, 0.6] }); k.collide({ type: 'box', min: [0.2, 1.45, -0.3], max: [1.0, 3.63, 0.3] });
    },
  },
  control_panel_industrial: {
    title: 'Industrial control panel', desc: 'Free-standing control desk 1.8 m wide: sloped face with gauges, rotary switches, push buttons, lit annunciator tiles, a small CRT and a mushroom emergency stop.', use: 'Plant rooms, pump stations, control rooms. Works as a switch in the game.',
    interactive: 'Use with the game\'s switch op (the E-stop is the press point).',
    build(k) {
      box(k, [1.8, 0.9, 0.7], [0, 0.45, 0], 'paint_grey', { r: 0.02 });
      box(k, [1.8, 0.06, 0.75], [0, 1.0, 0.0], 'paint_grey', { rot: [-0.5, 0, 0] });
      box(k, [1.8, 0.6, 0.25], [0, 1.3, -0.25], 'paint_grey', { r: 0.02 });
      for (let i = 0; i < 4; i++) gauge(k, [-0.66 + i * 0.44, 1.38, -0.115], [PI / 2, 0, 0], 0.09);
      for (let i = 0; i < 8; i++) cyl(k, 0.035, 0.04, 0.04, [-0.75 + i * 0.2, 1.06, 0.12], i % 3 ? 'paint_red' : 'paint_blue', { rot: [-0.5 + PI / 2, 0, 0], seg: 10 });
      for (let i = 0; i < 6; i++) box(k, [0.1, 0.06, 0.02], [-0.5 + i * 0.2, 1.17, -0.112], ['light_amber', 'light_green', 'light_red'][i % 3], { detail: true });
      box(k, [0.34, 0.26, 0.2], [0.6, 1.18, -0.05], 'plastic_dark'); box(k, [0.26, 0.19, 0.02], [0.6, 1.18, 0.06], 'screen');
      cyl(k, 0.06, 0.06, 0.06, [-0.75, 0.98, 0.25], 'paint_yellow', { rot: [-0.5 + PI / 2, 0, 0], seg: 12 }); sphere(k, 0.06, [-0.75, 1.02, 0.28], 'paint_red', { seg: 12, rings: 6, thetaLength: PI / 2, rot: [-0.5, 0, 0] });
      for (let i = 0; i < 3; i++) { cyl(k, 0.04, 0.04, 0.05, [0.0 + i * 0.15, 0.98, 0.25], 'plastic_dark', { rot: [-0.5 + PI / 2, 0, 0], seg: 10 }); box(k, [0.012, 0.012, 0.07], [0.0 + i * 0.15, 1.0, 0.27], 'plastic_white', { rot: [-0.5, 0, i * 0.7], detail: true }); }
      k.collide({ type: 'box', min: [-0.9, 0, -0.4], max: [0.9, 1.6, 0.4] });
    },
  },
  support_frame: {
    title: 'Industrial support frame', desc: '3 x 3 x 3 m steel equipment frame: H-section posts on base plates, braced bays, a grated top deck and lifting lugs.', use: 'Raising tanks and machines; mezzanine bays; pipe supports.',
    build(k) {
      const S = 3;
      for (const x of [-S / 2, S / 2]) for (const z of [-S / 2, S / 2]) { box(k, [0.2, S, 0.2], [x, S / 2, z], 'paint_grey'); box(k, [0.4, 0.02, 0.4], [x, 0.01, z], 'metal_dark'); bolts(k, ring(4, 0.15, (a, b) => [x + a, 0.03, z + b]), 0.02, 0.03, 'metal_steel', { axis: 'y' }); }
      for (const y of [0.3, S]) for (const s of [-1, 1]) { box(k, [S, 0.2, 0.15], [0, y - 0.1, s * S / 2], 'paint_grey'); box(k, [0.15, 0.2, S], [s * S / 2, y - 0.1, 0], 'paint_grey'); }
      for (const s of [-1, 1]) { pipe(k, [-S / 2, 0.3, s * S / 2], [S / 2, S - 0.2, s * S / 2], 0.04, 'paint_grey', { seg: 6 }); pipe(k, [s * S / 2, 0.3, -S / 2], [s * S / 2, S - 0.2, S / 2], 0.04, 'paint_grey', { seg: 6 }); }
      for (let z = -S / 2 + 0.1; z < S / 2; z += 0.1) box(k, [S, 0.03, 0.01], [0, S + 0.015, z], 'metal_galv', { detail: true });
      box(k, [S, 0.03, S], [0, S + 0.015, 0], 'metal_galv', { detail: false });
      for (const [x, z] of [[-1.2, -1.2], [1.2, 1.2]]) torus(k, 0.08, 0.02, [x, S + 0.1, z], 'metal_dark', { seg: 10, tseg: 4, detail: true });
      k.collide({ type: 'box', min: [-S / 2, S - 0.2, -S / 2], max: [S / 2, S + 0.03, S / 2] });
      for (const x of [-S / 2, S / 2]) for (const z of [-S / 2, S / 2]) k.collide({ type: 'box', min: [x - 0.1, 0, z - 0.1], max: [x + 0.1, S, z + 0.1] });
    },
  },
};

const pump_stations = {
  giant_pump: {
    title: 'Giant centrifugal pump', desc: '3.5 m volute pump: spiral casing with suction and discharge flanges, bearing housing, coupling guard, 2 m drive motor and a turning shaft (animated) on a concrete plinth.', use: 'Pump stations, flood control, coolant plants.',
    build(k) {
      box(k, [5.4, 0.4, 2.2], [0.6, 0.2, 0], 'concrete_dark');
      const vol = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * PI * 2, r = 0.8 + 0.35 * i / 40; vol.push([Math.cos(a) * r, Math.sin(a) * r]); }
      vol.push([1.15, -0.3], [1.15, 0]);
      extrude(k, vol, 0.7, [-1.2, 1.55, 0], 'paint_blue', { rot: [0, PI / 2, 0] });
      cyl(k, 0.85, 0.85, 0.75, [-1.2, 1.55, 0], 'paint_blue', { rot: [0, 0, PI / 2], seg: 28 });
      pipe(k, [-1.2, 1.55, 1.15], [-1.2, 3.2, 1.15], 0.35, 'paint_blue', { flange: 0.12, flangeMat: 'metal_dark' });
      pipe(k, [-1.6, 1.55, 0], [-2.6, 1.55, 0], 0.45, 'paint_blue', { flange: 0.14, flangeMat: 'metal_dark' });
      bolts(k, ring(12, 0.53, (a, b) => [-2.6, 1.55 + a, b]), 0.03, 0.05, 'metal_steel', { axis: 'x' });
      box(k, [0.7, 1.0, 0.9], [-0.35, 0.9, 0], 'paint_blue', { r: 0.05 });
      box(k, [0.9, 0.5, 0.6], [0.4, 1.4, 0], 'paint_yellow', { r: 0.03 });
      motor(k, 2.0, 0.6, [1.9, 1.15, 0], 'paint_green');
      gauge(k, [-1.2, 2.6, 1.55], [PI / 2, 0, 0], 0.12);
      k.node('shaft', [0.4, 1.4, 0]);
      cyl(k, 0.08, 0.08, 0.9, [0, 0, 0], 'metal_steel', { rot: [0, 0, PI / 2], seg: 10 });
      for (let i = 0; i < 4; i++) box(k, [0.85, 0.03, 0.03], [0, Math.sin(i * PI / 2) * 0.1, Math.cos(i * PI / 2) * 0.1], 'metal_dark', { detail: true });
      k.collide({ type: 'box', min: [-2.8, 0, -1.1], max: [3.0, 2.0, 1.1] }); k.collide({ type: 'box', min: [-1.6, 1.4, 0.75], max: [-0.8, 3.3, 1.55] });
      return { animations: [clip('run', [spin('shaft', 'x', 4)])] };
    },
  },
  pressure_tank: {
    title: 'Pressure tank', desc: 'Vertical pressure vessel 4.5 m tall: dished heads, four legs with base plates, manway with bolted cover, relief valve, sight glass, gauge and nameplate.', use: 'Pump stations, steam plants, gel storage (re-tint).',
    build(k) {
      lathe(k, [[0.001, 0.9], [0.6, 1.0], [0.9, 1.25], [1.0, 1.6], [1.0, 3.9], [0.9, 4.25], [0.6, 4.5], [0.001, 4.6]], [0, 0, 0], 'paint_cream', { seg: 28 });
      for (const y of [1.6, 2.75, 3.9]) torus(k, 1.0, 0.03, [0, y, 0], 'paint_cream', { rot: [PI / 2, 0, 0], seg: 32, tseg: 4, detail: true });
      for (const [x, z] of ring(4, 0.82, (a, b) => [a, b])) { pipe(k, [x, 0, z], [x * 0.95, 1.4, z * 0.95], 0.08, 'paint_grey', { seg: 8 }); box(k, [0.3, 0.03, 0.3], [x, 0.015, z], 'metal_dark'); }
      cyl(k, 0.32, 0.32, 0.25, [0, 2.4, 1.05], 'paint_cream', { rot: [PI / 2, 0, 0], seg: 18 });
      cyl(k, 0.38, 0.38, 0.06, [0, 2.4, 1.2], 'metal_dark', { rot: [PI / 2, 0, 0], seg: 18 });
      bolts(k, ring(12, 0.34, (a, b) => [a, 2.4 + b, 1.24]), 0.02, 0.03, 'metal_steel');
      pipe(k, [0, 4.55, 0], [0, 5.0, 0], 0.07, 'metal_dark', { flange: 0.04 }); cyl(k, 0.1, 0.12, 0.25, [0, 5.1, 0], 'paint_red', { seg: 12 });
      box(k, [0.08, 1.2, 0.08], [0.7, 2.6, 0.75], 'metal_dark'); box(k, [0.04, 1.1, 0.02], [0.7, 2.6, 0.795], 'glass');
      gauge(k, [-0.6, 3.2, 0.85], [PI / 2, 0, -0.6], 0.1);
      box(k, [0.35, 0.22, 0.02], [-0.45, 2.0, 0.92], 'brass', { rot: [0, -0.45, 0], detail: true });
      k.collide({ type: 'cyl', r: 1.0, h: 4.6, pos: [0, 2.3, 0] });
    },
  },
  pump_manifold: {
    title: 'Pump manifold', desc: 'Header pipe 4 m long with three branch valves, flanged spools, pipe supports and a pressure gauge per branch.', use: 'Behind pumps, between tanks and pump rooms.',
    build(k) {
      pipe(k, [-2, 1.2, 0], [2, 1.2, 0], 0.22, 'paint_green', { flange: 0.08, flangeMat: 'metal_dark' });
      for (const x of [-1.6, 1.6]) { box(k, [0.12, 1.0, 0.5], [x, 0.5, 0], 'paint_grey'); torus(k, 0.24, 0.03, [x, 1.2, 0], 'metal_dark', { rot: [0, PI / 2, 0], seg: 18, tseg: 5 }); }
      for (const x of [-1, 0, 1]) {
        pipe(k, [x, 1.2, 0], [x, 1.2, 0.9], 0.12, 'paint_green', { flange: 0.05, flangeMat: 'metal_dark' });
        cyl(k, 0.18, 0.18, 0.3, [x, 1.2, 0.55], 'metal_dark', { rot: [PI / 2, 0, 0], seg: 12 });
        pipe(k, [x, 1.38, 0.55], [x, 1.65, 0.55], 0.03, 'metal_steel', { seg: 6 });
        torus(k, 0.16, 0.02, [x, 1.66, 0.55], 'paint_red', { rot: [PI / 2, 0, 0], seg: 16, tseg: 5 });
        gauge(k, [x + 0.25, 1.45, 0.2], [PI / 2, 0, 0], 0.07);
      }
      k.collide({ type: 'box', min: [-2, 0, -0.3], max: [2, 1.5, 1.0] });
    },
  },
};

const pipes_and_valves = {
  pipe_straight: {
    title: 'Pipe, straight 3 m', desc: '0.4 m steel pipe 3 m long with bolted flanges, a weld seam band and a stencilled flow arrow.', use: 'Tile along walls and ceilings.',
    build(k) { pipe(k, [-1.5, 0, 0], [1.5, 0, 0], 0.2, 'paint_green', { flange: 0.07, flangeMat: 'metal_dark' }); for (const x of [-1.5, 1.5]) bolts(k, ring(8, 0.24, (a, b) => [x, a, b]), 0.015, 0.06, 'metal_steel', { axis: 'x' }); torus(k, 0.2, 0.01, [0.3, 0, 0], 'metal_dark', { rot: [0, PI / 2, 0], seg: 18, tseg: 4, detail: true }); extrude(k, [[-0.2, -0.05], [0.1, -0.05], [0.1, -0.1], [0.22, 0], [0.1, 0.1], [0.1, 0.05], [-0.2, 0.05]], 0.004, [-0.5, 0, 0.2], 'paint_offwhite', { detail: true }); k.collide({ type: 'box', min: [-1.5, -0.25, -0.25], max: [1.5, 0.25, 0.25] }); },
  },
  pipe_elbow: {
    title: 'Pipe elbow 90°', desc: '0.4 m long-radius elbow with flanges on both ends.', use: 'Turning pipe runs.',
    build(k) { torus(k, 0.6, 0.2, [0, 0, 0], 'paint_green', { arc: PI / 2, seg: 14, tseg: 12 }); cyl(k, 0.27, 0.27, 0.05, [0.6, 0, 0], 'metal_dark', { seg: 14 }); cyl(k, 0.27, 0.27, 0.05, [0, 0.6, 0], 'metal_dark', { rot: [0, 0, PI / 2], seg: 14 }); k.collide({ type: 'box', min: [-0.25, -0.25, -0.25], max: [0.85, 0.85, 0.25] }); },
  },
  pipe_tee_junction: {
    title: 'Pipe tee junction', desc: 'Equal tee with flanged branches, a drain plug and a reinforcing saddle.', use: 'Branching pipe runs.',
    build(k) { pipe(k, [-0.7, 0, 0], [0.7, 0, 0], 0.2, 'paint_green', { flange: 0.07, flangeMat: 'metal_dark' }); pipe(k, [0, 0, 0], [0, 0, 0.7], 0.2, 'paint_green', { flange: 0.07, flangeMat: 'metal_dark' }); cyl(k, 0.26, 0.26, 0.5, [0, 0, 0], 'paint_green', { rot: [0, 0, PI / 2], seg: 16 }); cyl(k, 0.04, 0.04, 0.06, [0, -0.22, 0], 'brass', { seg: 6, detail: true }); k.collide({ type: 'box', min: [-0.7, -0.27, -0.27], max: [0.7, 0.27, 0.7] }); },
  },
  pipe_cross_junction: {
    title: 'Pipe cross junction', desc: 'Four-way cross with flanged stubs and a central valve chest.', use: 'Pipe hubs in pump rooms.',
    build(k) { pipe(k, [-0.8, 0, 0], [0.8, 0, 0], 0.18, 'paint_red', { flange: 0.07, flangeMat: 'metal_dark' }); pipe(k, [0, 0, -0.8], [0, 0, 0.8], 0.18, 'paint_red', { flange: 0.07, flangeMat: 'metal_dark' }); box(k, [0.6, 0.5, 0.6], [0, 0, 0], 'paint_red', { r: 0.05 }); cyl(k, 0.04, 0.04, 0.4, [0, 0.45, 0], 'metal_steel', { seg: 8 }); torus(k, 0.18, 0.02, [0, 0.66, 0], 'metal_dark', { rot: [PI / 2, 0, 0], seg: 16, tseg: 5 }); k.collide({ type: 'box', min: [-0.8, -0.3, -0.8], max: [0.8, 0.7, 0.8] }); },
  },
  valve_wheel: {
    title: 'Gate valve with handwheel', desc: 'Flanged gate valve: bonnet, rising stem and a spoked handwheel that turns (animated).', use: 'On pipe runs; the game can use it as a valve switch.',
    interactive: 'Use with the game\'s switch op as a valve (steam lines take an "off" signal).',
    build(k) {
      pipe(k, [-0.45, 0, 0], [0.45, 0, 0], 0.15, 'paint_red', { flange: 0.07, flangeMat: 'metal_dark' });
      box(k, [0.4, 0.42, 0.36], [0, 0.05, 0], 'paint_red', { r: 0.04 });
      cyl(k, 0.12, 0.16, 0.35, [0, 0.4, 0], 'paint_red', { seg: 14 });
      cyl(k, 0.025, 0.025, 0.45, [0, 0.75, 0], 'metal_steel', { seg: 8 });
      k.node('wheel', [0, 0.92, 0]);
      torus(k, 0.25, 0.025, [0, 0, 0], 'paint_red', { rot: [PI / 2, 0, 0], seg: 24, tseg: 6 });
      for (let i = 0; i < 5; i++) box(k, [0.25, 0.025, 0.03], [Math.cos(i / 5 * PI * 2) * 0.125, 0, Math.sin(i / 5 * PI * 2) * 0.125], 'paint_red', { rot: [0, -i / 5 * PI * 2, 0] });
      cyl(k, 0.05, 0.05, 0.06, [0, 0, 0], 'metal_dark', { seg: 10 });
      k.collide({ type: 'box', min: [-0.45, -0.2, -0.25], max: [0.45, 0.95, 0.25] });
      return { animations: [clip('turn', [spin('wheel', 'y', 0.25)])] };
    },
  },
  valve_assembly: {
    title: 'Valve assembly', desc: 'Actuated butterfly valve set: pipe spool, valve body, pneumatic actuator with position indicator, solenoid box, air line and bypass with hand valve.', use: 'Process lines in pump stations and gel plants.',
    build(k) {
      pipe(k, [-1.2, 0.6, 0], [1.2, 0.6, 0], 0.18, 'paint_green', { flange: 0.07, flangeMat: 'metal_dark' });
      cyl(k, 0.3, 0.3, 0.2, [0, 0.6, 0], 'metal_dark', { rot: [0, 0, PI / 2], seg: 18 });
      box(k, [0.5, 0.25, 0.3], [0, 1.0, 0], 'paint_yellow', { r: 0.03 }); cyl(k, 0.08, 0.08, 0.06, [0, 1.15, 0], 'paint_red', { seg: 12 }); box(k, [0.12, 0.02, 0.03], [0, 1.19, 0], 'plastic_dark', { detail: true });
      box(k, [0.18, 0.14, 0.1], [0.32, 1.0, 0.12], 'plastic_dark'); tube(k, [[0.4, 1.0, 0.15], [0.7, 1.1, 0.2], [1.0, 1.3, 0.2]], 0.012, 'copper', { seg: 5 });
      tube(k, [[-0.8, 0.6, 0.15], [-0.8, 0.6, 0.6], [0.8, 0.6, 0.6], [0.8, 0.6, 0.15]], 0.07, 'paint_green', { seg: 8, curve: 'chordal' });
      cyl(k, 0.1, 0.1, 0.2, [0, 0.6, 0.6], 'paint_red', { rot: [0, 0, PI / 2], seg: 12 }); torus(k, 0.12, 0.015, [0, 0.85, 0.6], 'paint_red', { rot: [PI / 2, 0, 0], seg: 14, tseg: 4 });
      for (const x of [-1, 1]) box(k, [0.1, 0.55, 0.4], [x, 0.28, 0.2], 'paint_grey');
      k.collide({ type: 'box', min: [-1.2, 0, -0.3], max: [1.2, 1.2, 0.8] });
    },
  },
  pressure_gauge: {
    title: 'Pressure gauge', desc: '0.3 m dial gauge on a siphon loop and isolation cock: bezel, printed dial with red zone, glass and a needle that flickers (animated).', use: 'On tanks, pipes and panels.',
    collision: 'none',
    build(k) {
      pipe(k, [0, 0, 0], [0, 0.12, 0], 0.02, 'brass', { seg: 8 }); torus(k, 0.05, 0.012, [0, 0.17, 0], 'brass', { seg: 14, tseg: 4 }); pipe(k, [0, 0.22, 0], [0, 0.32, 0], 0.02, 'brass', { seg: 8 });
      cyl(k, 0.15, 0.15, 0.06, [0, 0.47, 0], 'metal_steel', { rot: [PI / 2, 0, 0], seg: 24 });
      cyl(k, 0.135, 0.135, 0.062, [0, 0.47, 0.001], 'paint_offwhite', { rot: [PI / 2, 0, 0], seg: 24 });
      cyl(k, 0.135, 0.135, 0.003, [0, 0.47, 0.031], 'paint_red', { rot: [PI / 2, 0, 0], seg: 24, thetaStart: -0.9, thetaLength: 0.7 });
      for (let i = 0; i <= 10; i++) { const a = -2.3 + i * 0.46; box(k, [0.004, 0.02, 0.002], [Math.sin(a) * 0.115, 0.47 + Math.cos(a) * 0.115, 0.033], 'plastic_dark', { rot: [0, 0, -a], detail: true }); }
      k.node('needle', [0, 0.47, 0.035]);
      box(k, [0.008, 0.11, 0.004], [0, 0.045, 0], 'paint_red'); cyl(k, 0.012, 0.012, 0.01, [0, 0, 0], 'plastic_dark', { rot: [PI / 2, 0, 0], seg: 8 });
      return { animations: [clip('flicker', [swing('needle', 'z', 0.15, 1.3)])] };
    },
  },
  pipe_rack: {
    title: 'Pipe rack', desc: '4 m wall-mounted pipe rack: three brackets carrying four pipes of different sizes and colours with U-bolt clamps and a cable tray on top.', use: 'Corridor walls, shafts, pump rooms (mount on a wall facing +Z).',
    build(k) {
      for (const x of [-1.8, 0, 1.8]) { box(k, [0.1, 1.6, 0.08], [x, 0.8, 0.04], 'paint_grey'); for (const y of [0.3, 0.75, 1.2]) box(k, [0.08, 0.06, 0.55], [x, y, 0.3], 'paint_grey'); }
      const P = [[0.3, 0.42, 0.14, 'paint_green'], [0.75, 0.25, 0.1, 'paint_red'], [0.75, 0.45, 0.06, 'copper'], [1.2, 0.35, 0.16, 'paint_blue']];
      for (const [y, z, r, m] of P) { pipe(k, [-2, y + r + 0.03, z], [2, y + r + 0.03, z], r, m, { seg: 12 }); for (const x of [-1.8, 0, 1.8]) torus(k, r + 0.01, 0.008, [x, y + r + 0.03, z], 'metal_steel', { rot: [0, PI / 2, 0], arc: PI, seg: 10, tseg: 4, detail: true }); }
      box(k, [4, 0.04, 0.5], [0, 1.6, 0.3], 'metal_galv'); for (const s of [0.06, 0.54]) box(k, [4, 0.1, 0.02], [0, 1.65, s], 'metal_galv');
      tube(k, [[-2, 1.66, 0.2], [0, 1.67, 0.22], [2, 1.66, 0.2]], 0.03, 'rubber', { seg: 6 }); tube(k, [[-2, 1.66, 0.35], [0, 1.67, 0.36], [2, 1.66, 0.34]], 0.025, 'paint_yellow', { seg: 6 });
      k.collide({ type: 'box', min: [-2, 0, 0], max: [2, 1.7, 0.6] });
    },
  },
};

const cables_and_electrical = {
  cable_tray: {
    title: 'Cable tray run', desc: '3 m ladder cable tray with rungs, a dozen cables of mixed sizes, cable ties and hanger brackets.', use: 'Ceilings and walls of tunnels, plant rooms and shafts.',
    collision: 'none',
    build(k) {
      for (const s of [-1, 1]) box(k, [3, 0.1, 0.02], [0, 0.05, s * 0.25], 'metal_galv');
      for (let x = -1.4; x <= 1.4; x += 0.3) box(k, [0.03, 0.02, 0.5], [x, 0.01, 0], 'metal_galv');
      for (let i = 0; i < 12; i++) { const z = -0.2 + (i % 6) * 0.08, y = 0.04 + Math.floor(i / 6) * 0.05, r = 0.012 + (i % 3) * 0.006; tube(k, [[-1.5, y, z], [-0.5, y + 0.01, z + 0.01], [0.5, y, z - 0.01], [1.5, y + 0.005, z]], r, ['rubber', 'paint_red', 'rubber', 'paint_yellow', 'rubber', 'paint_blue'][i % 6], { seg: 5, tseg: 12 }); }
      for (const x of [-1.2, 0, 1.2]) { box(k, [0.04, 0.6, 0.04], [x, 0.4, 0.27], 'metal_dark'); box(k, [0.04, 0.04, 0.6], [x, -0.01, 0], 'metal_dark'); }
    },
  },
  cable_bundle: {
    title: 'Hanging cable bundle', desc: 'Five heavy cables sagging between two wall cleats over 4 m, with a tagged junction splice.', use: 'Across ceilings and shafts; between equipment.',
    collision: 'none',
    build(k) {
      for (let i = 0; i < 5; i++) { const z = (i - 2) * 0.07, sag = 0.5 + i * 0.08; tube(k, [[-2, 0, z], [-1, -sag * 0.75, z], [0, -sag, z + 0.02], [1, -sag * 0.75, z], [2, 0, z]], 0.025 + (i % 2) * 0.01, i === 2 ? 'paint_red' : 'rubber', { seg: 6, tseg: 24 }); }
      for (const x of [-2, 2]) box(k, [0.12, 0.18, 0.45], [x, 0, 0], 'metal_dark');
      cyl(k, 0.08, 0.08, 0.3, [0.4, -0.62, 0], 'plastic_dark', { rot: [0, 0, PI / 2], seg: 10 }); box(k, [0.06, 0.1, 0.004], [0.4, -0.75, 0.05], 'paper', { detail: true });
    },
  },
  large_cable_system: {
    title: 'Large cable system', desc: 'Two lattice pylons 6 m tall carrying three heavy power cables with insulator strings across a 10 m span.', use: 'Over mine galleries, across big halls and shafts.',
    build(k) {
      for (const x of [-5, 5]) {
        for (const [a, b] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) pipe(k, [x + a * 1.4, 0, b * 1.4], [x + a * 0.6, 6, b * 0.6], 0.04, 'metal_galv', { seg: 6 });
        for (let y = 0.8; y < 6; y += 1.2) for (const s of [-1, 1]) { pipe(k, [x - 0.5, y, s * 0.45], [x + 0.5, y + 1.0, s * 0.42], 0.02, 'metal_galv', { seg: 4, detail: true }); pipe(k, [x + s * 0.45, y, -0.5], [x + s * 0.42, y + 1.0, 0.5], 0.02, 'metal_galv', { seg: 4, detail: true }); }
        box(k, [0.15, 0.15, 2.4], [x, 6, 0], 'metal_galv');
        for (const z of [-1, 0, 1]) { for (let i = 0; i < 4; i++) cyl(k, 0.07, 0.07, 0.04, [x, 5.85 - i * 0.07, z], 'glass_dirty', { seg: 10, detail: true }); }
        for (const z of [-0.6, 0.6]) box(k, [0.5, 0.02, 0.5], [x + (z > 0 ? 0.3 : -0.3), 0.01, z], 'metal_dark');
      }
      for (const z of [-1, 0, 1]) tube(k, [[-5, 5.6, z], [-2.5, 4.6, z], [0, 4.25, z], [2.5, 4.6, z], [5, 5.6, z]], 0.04, 'rubber', { seg: 6, tseg: 30 });
      for (const x of [-5, 5]) k.collide({ type: 'box', min: [x - 0.6, 0, -0.6], max: [x + 0.6, 6, 0.6] });
    },
  },
  junction_box: {
    title: 'Junction box', desc: 'Wall-mounted 0.6 x 0.8 m junction box: hinged door with latch and warning label, conduit entries top and bottom, earth strap.', use: 'Walls everywhere power runs.',
    build(k) {
      box(k, [0.6, 0.8, 0.22], [0, 0.4, 0.11], 'paint_grey', { r: 0.02 }); box(k, [0.56, 0.76, 0.02], [0, 0.4, 0.23], 'paint_grey');
      for (const y of [0.15, 0.65]) cyl(k, 0.02, 0.02, 0.06, [-0.29, y, 0.23], 'metal_dark', { seg: 8, detail: true });
      box(k, [0.04, 0.1, 0.03], [0.24, 0.4, 0.25], 'metal_dark');
      extrude(k, [[-0.06, -0.05], [0.06, -0.05], [0, 0.06]], 0.004, [0, 0.58, 0.242], 'hazard', { detail: true });
      for (const x of [-0.15, 0, 0.15]) { pipe(k, [x, 0.8, 0.11], [x, 1.4, 0.11], 0.025, 'metal_galv', { seg: 8 }); pipe(k, [x, 0, 0.11], [x, -0.4, 0.11], 0.02, 'metal_galv', { seg: 8 }); }
      k.collide({ type: 'box', min: [-0.3, 0, 0], max: [0.3, 0.8, 0.25] });
    },
  },
  breaker_panel: {
    title: 'Breaker panel', desc: 'Old electrical distribution board: steel cabinet with an open door, two rows of breakers with toggles, a main switch handle, labels and busbars behind.', use: 'Electrical rooms, offices; can be the switch for a lights-on puzzle.',
    interactive: 'The main handle is a natural press point for the game\'s switch op.',
    build(k) {
      box(k, [0.9, 1.4, 0.25], [0, 0.7, 0.125], 'paint_grey', { r: 0.02 });
      box(k, [0.82, 1.32, 0.02], [0, 0.7, 0.02], 'metal_dark');
      for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) { box(k, [0.07, 0.14, 0.08], [-0.3 + i * 0.086, 0.95 - r * 0.35, 0.18], 'plastic_dark'); box(k, [0.02, 0.05, 0.04], [-0.3 + i * 0.086, 0.97 - r * 0.35 + (i % 3 ? 0 : -0.03), 0.23], 'plastic_white', { detail: true }); box(k, [0.06, 0.02, 0.002], [-0.3 + i * 0.086, 0.85 - r * 0.35, 0.221], 'paper', { detail: true }); }
      box(k, [0.2, 0.25, 0.12], [0, 0.25, 0.2], 'plastic_dark'); box(k, [0.04, 0.18, 0.06], [0, 0.28, 0.28], 'paint_red');
      for (const x of [-0.35, -0.3, -0.25]) box(k, [0.015, 1.1, 0.01], [x, 0.7, 0.05], 'copper', { detail: true });
      k.node('door', [0.45, 0.7, 0.26]);
      box(k, [0.88, 1.38, 0.02], [-0.44, 0, 0], 'paint_grey', { rot: [0, 0, 0] });
      box(k, [0.3, 0.2, 0.004], [-0.44, 0.4, 0.012], 'paper', { detail: true });
      k.at('root'); k.collide({ type: 'box', min: [-0.45, 0, 0], max: [0.45, 1.4, 0.27] });
      return { animations: [clip('swing', [swing('door', 'y', 0.9, 8)])] };
    },
  },
  transformer: {
    title: 'Transformer', desc: 'Oil-filled transformer 2 m tall: corrugated tank with cooling fins, three porcelain bushings, conservator tank, valve and a fenced plinth.', use: 'Generator halls, substations in the mine.',
    build(k) {
      box(k, [2.4, 0.15, 1.8], [0, 0.075, 0], 'concrete_dark');
      box(k, [1.4, 1.5, 1.0], [0, 0.9, 0], 'paint_grey', { r: 0.03 });
      for (let i = 0; i < 12; i++) for (const s of [-1, 1]) box(k, [0.04, 1.3, 0.28], [-0.6 + i * 0.11, 0.85, s * 0.64], 'paint_grey', { detail: i % 2 === 1 });
      for (const x of [-0.4, 0, 0.4]) { for (let j = 0; j < 5; j++) cyl(k, 0.08 - j * 0.004, 0.08 - j * 0.004, 0.06, [x, 1.75 + j * 0.08, 0], 'plastic_white', { seg: 12 }); cyl(k, 0.02, 0.02, 0.12, [x, 2.2, 0], 'copper', { seg: 6 }); }
      cyl(k, 0.2, 0.2, 1.0, [0, 2.0, -0.4], 'paint_grey', { rot: [0, 0, PI / 2], seg: 14 }); pipe(k, [0, 1.65, -0.35], [0, 1.85, -0.4], 0.03, 'metal_dark', { seg: 6 });
      cyl(k, 0.06, 0.06, 0.15, [0.6, 0.3, 0.55], 'brass', { rot: [PI / 2, 0, 0], seg: 8 });
      for (const [a, b] of [[-1.2, -0.9], [1.2, -0.9], [-1.2, 0.9], [1.2, 0.9]]) cyl(k, 0.025, 0.025, 1.2, [a, 0.75, b], 'paint_yellow', { seg: 6 });
      for (const s of [-1, 1]) { pipe(k, [-1.2, 1.3, s * 0.9], [1.2, 1.3, s * 0.9], 0.02, 'paint_yellow', { seg: 6 }); pipe(k, [s * 1.2, 1.3, -0.9], [s * 1.2, 1.3, 0.9], 0.02, 'paint_yellow', { seg: 6 }); }
      k.collide({ type: 'box', min: [-1.2, 0, -0.9], max: [1.2, 2.3, 0.9] });
    },
  },
};

export default { industrial_machinery, pump_stations, pipes_and_valves, cables_and_electrical };
