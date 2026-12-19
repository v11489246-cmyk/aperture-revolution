// Salt mine and caverns: rock surfaces are displaced grids (noise3 from lib), so every piece is
// irregular but tiles at its straight edges; formations are noisy icospheres and lathed spikes.
import { THREE, box, cyl, sphere, torus, lathe, extrude, tube, pipe, bolts, ring, rock, noise3, xf, spin, swing, clip, PI } from '../lib.mjs';

// displaced grid in the XY plane (facing +Z), size w x h, amp = how far the surface bulges toward +Z.
// Edges are pinned flat so neighbouring sections line up.
function rockFace(k, w, h, amp, pos, m, { seed = 1, seg = 18, rot, edge = true, freq = 0.9 } = {}) {
  const g = new THREE.PlaneGeometry(w, h, seg, Math.max(4, Math.round(seg * h / w)));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const ex = edge ? Math.min(1, (w / 2 - Math.abs(x)) / (w * 0.12)) : 1, ey = edge ? Math.min(1, (h / 2 - Math.abs(y)) / (h * 0.12)) : 1;
    const n = noise3(x * freq + seed, y * freq, seed * 0.7) * 0.7 + noise3(x * freq * 3 + seed, y * freq * 3, 2) * 0.25 + noise3(x * freq * 8, y * freq * 8 + seed, 5) * 0.08;
    p.setZ(i, (0.45 + n) * amp * Math.max(0, Math.min(ex, ey)));
  }
  g.computeVertexNormals();
  return k.add(xf(g, pos, rot), m);
}
// a crystal: a hexagonal spike, lathed with 6 segments
const crystal = (k, h, r, pos, rot, m = 'salt') => lathe(k, [[0.001, 0], [r, h * 0.12], [r * 0.85, h * 0.8], [0.001, h]], pos, m, { rot, seg: 6 });

const salt_mine = {
  rock_wall: {
    title: 'Rock wall section', desc: '6 x 5 m rough rock face with veins of salt, pinned flat at its edges so sections tile into long cavern walls. Up to 0.9 m relief.', use: 'Cavern and mine walls (tile side by side, rotate 180° for variety).',
    build(k) {
      rockFace(k, 6, 5, 0.9, [0, 2.5, 0], 'rock', { seed: 3, seg: 22 });
      for (let i = 0; i < 9; i++) { const x = -2.2 + (i * 1.7) % 4.4, y = 0.6 + (i * 1.3) % 3.8; rock(k, 0.12 + (i % 3) * 0.06, [x, y, 0.35 + 0.35 * (0.45 + noise3(x * 0.9 + 3, y * 0.9, 2.1))], 'salt', { seed: 100 + i, detail: 0, squash: [1.6, 0.6, 0.5] }); }
      k.collide({ type: 'box', min: [-3, 0, 0], max: [3, 5, 0.5] });
    },
  },
  salt_formations: {
    title: 'Salt crystal formations', desc: 'Cluster of white and pink salt crystals (hexagonal spikes up to 1.4 m) growing from a crusted rock base, with smaller crystals around.', use: 'Cavern floors, ledges and corners; light them from below.',
    build(k) {
      rock(k, 0.9, [0, 0.1, 0], 'rock_dark', { seed: 7, detail: 2, squash: [1.4, 0.35, 1.1] });
      const C = [[0, 1.4, 0.18, 0, 0], [0.4, 1.0, 0.14, 0.3, 0.2], [-0.35, 1.1, 0.15, -0.25, -0.1], [0.15, 0.7, 0.1, 0.5, -0.45], [-0.5, 0.6, 0.1, -0.6, 0.35], [0.6, 0.5, 0.09, 0.2, 0.6], [-0.1, 0.8, 0.11, -0.2, 0.4]];
      C.forEach(([x, h, r, rx, rz], i) => crystal(k, h, r, [x, 0.15, (i % 3 - 1) * 0.3], [rx, i, rz], i % 3 === 1 ? 'salt_pink' : 'salt'));
      for (let i = 0; i < 10; i++) { const a = i * 2.3; crystal(k, 0.25 + (i % 3) * 0.08, 0.04, [Math.cos(a) * 0.95, 0.05, Math.sin(a) * 0.75], [Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6], 'salt'); }
      k.collide({ type: 'cyl', r: 0.9, h: 1.2, pos: [0, 0.6, 0] });
    },
  },
  mine_support: {
    title: 'Mine support set', desc: 'Three-piece timber mine set: two splayed posts on sill blocks, a cap beam with steel strap plates and wedges, lagging boards above, and a hanging lamp hook.', use: 'Every 2-3 m along mine tunnels; standalone in caverns.',
    build(k) {
      for (const s of [-1, 1]) { box(k, [0.3, 3.2, 0.3], [s * 1.75, 1.6, 0], 'wood_dark', { rot: [0, 0, s * 0.08] }); box(k, [0.6, 0.2, 0.5], [s * 1.85, 0.1, 0], 'wood'); box(k, [0.34, 0.25, 0.34], [s * 1.62, 3.05, 0], 'metal_rust', { detail: true }); }
      box(k, [4.0, 0.35, 0.35], [0, 3.32, 0], 'wood_dark');
      for (const s of [-1, 1]) for (const x of [-0.8, 0.8]) box(k, [0.3, 0.37, 0.02], [x, 3.32, s * 0.18], 'metal_rust', { detail: true });
      for (let i = 0; i < 7; i++) box(k, [0.22, 0.05, 1.4], [-1.5 + i * 0.5, 3.53, 0], 'wood', { rot: [0, 0, (i % 2 - 0.5) * 0.04] });
      for (const s of [-1, 1]) box(k, [0.15, 0.12, 0.3], [s * 1.5, 3.12, 0], 'wood', { rot: [0, 0, s * 0.4], detail: true });
      torus(k, 0.06, 0.012, [0.3, 3.08, 0], 'metal_dark', { seg: 8, tseg: 4, detail: true });
      for (const s of [-1, 1]) k.collide({ type: 'box', min: [s * 1.75 - 0.2, 0, -0.2], max: [s * 1.75 + 0.2, 3.3, 0.2] });
      k.collide({ type: 'box', min: [-2, 3.15, -0.2], max: [2, 3.5, 0.2] });
    },
  },
  mine_tunnel: {
    title: 'Mine tunnel segment', desc: '4 m long hand-cut tunnel, 4 m wide x 3.8 m high: rough rock walls and roof, gravel floor, two timber sets, a cable on hooks, a track bed and a wall lamp.', use: 'Chain end to end (+Z to -Z) for mine galleries.',
    build(k) {
      for (const s of [-1, 1]) rockFace(k, 4, 3.4, 0.5, [s * 2.2, 1.7, 0], 'rock', { seed: 11 + s, rot: [0, -s * PI / 2, 0], seg: 14 });
      rockFace(k, 4.6, 4, 0.6, [0, 3.85, 0], 'rock_dark', { seed: 5, rot: [PI / 2, 0, 0], seg: 14 });
      rockFace(k, 4.4, 4, 0.12, [0, 0, 0], 'dirt', { seed: 9, rot: [-PI / 2, 0, 0], seg: 10 });
      for (const z of [-1.2, 1.2]) { for (const s of [-1, 1]) box(k, [0.22, 3.2, 0.22], [s * 1.75, 1.6, z], 'wood_dark'); box(k, [3.8, 0.26, 0.26], [0, 3.3, z], 'wood_dark'); }
      for (let i = 0; i < 8; i++) box(k, [0.2, 0.08, 1.2], [-1.5 + i * 0.43, 3.48, 0], 'wood', { detail: true });
      tube(k, [[-1.7, 2.9, 2], [-1.75, 2.75, 1.2], [-1.7, 2.9, 0], [-1.75, 2.75, -1.2], [-1.7, 2.9, -2]], 0.03, 'rubber', { seg: 5, tseg: 16 });
      for (let z = -1.6; z <= 1.6; z += 0.55) box(k, [1.6, 0.1, 0.2], [0, 0.08, z], 'wood_dark', { detail: true });
      for (const s of [-1, 1]) box(k, [0.06, 0.12, 4], [s * 0.5, 0.18, 0], 'metal_rust');
      box(k, [0.2, 0.3, 0.2], [1.6, 2.4, -1.2], 'metal_dark'); sphere(k, 0.1, [1.6, 2.2, -1.2], 'light_warm', { seg: 10, rings: 6 });
      for (const s of [-1, 1]) k.collide({ type: 'box', min: [s * 2.1 - 0.15, 0, -2], max: [s * 2.1 + 0.15, 3.8, 2] });
      k.collide({ type: 'box', min: [-2.2, -0.2, -2], max: [2.2, 0.05, 2] }); k.collide({ type: 'box', min: [-2.2, 3.6, -2], max: [2.2, 4.0, 2] });
    },
  },
  ore_cart: {
    title: 'Ore cart', desc: 'Tipping mine cart: tapered riveted steel tub full of salt rock, pivot frame, four flanged wheels turning (animated), coupling hooks and a brake lever.', use: 'On mine tracks; can be a pushable prop.',
    build(k) {
      box(k, [1.4, 0.12, 0.8], [0, 0.42, 0], 'metal_dark');
      const tub = [[-0.7, 0], [0.7, 0], [0.85, 0.7], [-0.85, 0.7]];
      for (const s of [-1, 1]) extrude(k, tub, 0.05, [0, 0.5, s * 0.45 - (s > 0 ? 0.05 : 0)], 'metal_rust');
      for (const s of [-1, 1]) box(k, [0.05, 0.72, 0.95], [s * 0.78, 0.85, 0], 'metal_rust', { rot: [0, 0, -s * 0.2] });
      box(k, [1.4, 0.05, 0.9], [0, 0.52, 0], 'metal_rust');
      for (const x of [-0.5, 0, 0.5]) for (const s of [-1, 1]) for (const y of [0.6, 0.85, 1.1]) cyl(k, 0.015, 0.015, 0.02, [x, y, s * 0.48], 'metal_dark', { rot: [PI / 2, 0, 0], seg: 6, detail: true });
      torus(k, 0.88, 0.03, [0, 1.2, 0], 'metal_dark', { rot: [PI / 2, 0, 0], seg: 4, tseg: 4, detail: true });
      for (let i = 0; i < 7; i++) rock(k, 0.2 + (i % 3) * 0.05, [-0.5 + (i % 4) * 0.33, 1.12, (i % 2 - 0.5) * 0.35], i % 2 ? 'salt' : 'rock', { seed: i, detail: 0 });
      for (const s of [-1, 1]) { box(k, [0.18, 0.05, 0.05], [s * 0.85, 0.42, 0], 'metal_dark'); torus(k, 0.05, 0.012, [s * 0.95, 0.42, 0], 'metal_dark', { seg: 8, tseg: 4, detail: true }); }
      box(k, [0.04, 0.5, 0.04], [0.55, 0.62, 0.48], 'metal_dark', { rot: [0, 0, 0.3] });
      [-0.45, 0.45].forEach((x, i) => { k.node('axle' + i, [x, 0.2, 0]); cyl(k, 0.03, 0.03, 0.9, [0, 0, 0], 'metal_steel', { rot: [PI / 2, 0, 0], seg: 8 }); for (const s of [-1, 1]) { cyl(k, 0.18, 0.18, 0.06, [0, 0, s * 0.35], 'metal_dark', { rot: [PI / 2, 0, 0], seg: 14 }); cyl(k, 0.21, 0.21, 0.02, [0, 0, s * 0.31], 'metal_dark', { rot: [PI / 2, 0, 0], seg: 14 }); box(k, [0.3, 0.03, 0.02], [0, 0, s * 0.385], 'metal_steel', { detail: true }); } k.at('root'); });
      k.collide({ type: 'box', min: [-0.85, 0, -0.5], max: [0.85, 1.25, 0.5] });
      return { animations: [clip('roll', [spin('axle0', 'z', -1), spin('axle1', 'z', -1)])] };
    },
  },
  mine_track: {
    title: 'Mine track, straight 4 m', desc: '0.7 m gauge mine railway: two steel rails with fishplates at the joints, timber sleepers with spikes, ballast bed.', use: 'Tile along mine galleries; the ore cart sits on it at y 0.2.',
    build(k) {
      box(k, [1.4, 0.08, 4], [0, 0.04, 0], 'dirt');
      for (let z = -1.8; z <= 1.8; z += 0.45) { box(k, [1.2, 0.1, 0.2], [0, 0.11, z], 'wood_dark', { rot: [0, (z * 7 % 1) * 0.06, 0] }); for (const s of [-1, 1]) for (const d of [-0.06, 0.06]) box(k, [0.025, 0.03, 0.025], [s * 0.35 + d, 0.17, z], 'metal_dark', { detail: true }); }
      for (const s of [-1, 1]) { box(k, [0.05, 0.08, 4], [s * 0.35, 0.2, 0], 'metal_steel'); box(k, [0.11, 0.02, 4], [s * 0.35, 0.165, 0], 'metal_rust'); for (const z of [-1.95, 1.95]) box(k, [0.13, 0.06, 0.3], [s * 0.35, 0.2, z], 'metal_rust', { detail: true }); }
      for (let i = 0; i < 16; i++) rock(k, 0.05, [((i * 37) % 13 / 13 - 0.5) * 1.3, 0.09, -1.9 + i * 0.25], 'rock', { seed: i, detail: 0 });
      k.collide({ type: 'box', min: [-0.7, 0, -2], max: [0.7, 0.24, 2] });
    },
  },
  suspended_bridge: {
    title: 'Suspended bridge', desc: '10 m suspension footbridge across a chasm: two steel A-frame towers each end, main cables, hanger rods every metre, a plank deck on steel stringers that sags gently, rope handrails. Sways slightly (animated).', use: 'Crossing chasms in caverns and salt mines.',
    build(k) {
      const L = 10, sag = 0.35, dy = x => -sag * (1 - (2 * x / L) ** 2);
      for (const x of [-L / 2, L / 2]) for (const s of [-1, 1]) { box(k, [0.15, 2.6, 0.15], [x, 1.3, s * 0.85], 'paint_grey'); box(k, [0.15, 0.15, 1.85], [x, 2.6, 0], 'paint_grey'); box(k, [0.5, 0.08, 0.5], [x, 0.04, s * 0.85], 'metal_dark'); }
      k.node('deck', [0, 0, 0]);
      for (let i = 0; i < 40; i++) { const x = -L / 2 + 0.125 + i * 0.25; box(k, [0.22, 0.05, 1.4], [x, dy(x) + 0.03, 0], 'wood', { rot: [0, 0, (i % 3 - 1) * 0.015] }); }
      for (const s of [-1, 1]) tube(k, Array.from({ length: 11 }, (_, i) => { const x = -L / 2 + i; return [x, dy(x) - 0.05, s * 0.6]; }), 0.04, 'metal_dark', { seg: 5, tseg: 30 });
      for (const s of [-1, 1]) {
        tube(k, Array.from({ length: 11 }, (_, i) => { const x = -L / 2 + i; return [x, 2.55 - 1.4 * (1 - (2 * x / L) ** 2), s * 0.85]; }), 0.035, 'metal_steel', { seg: 5, tseg: 40 });
        tube(k, Array.from({ length: 11 }, (_, i) => { const x = -L / 2 + i; return [x, dy(x) + 1.0, s * 0.72]; }), 0.025, 'fabric', { seg: 5, tseg: 30 });
        for (let i = 1; i < L; i++) { const x = -L / 2 + i; pipe(k, [x, dy(x) + 0.02, s * 0.72], [x, 2.55 - 1.4 * (1 - (2 * x / L) ** 2), s * 0.85], 0.01, 'metal_steel', { seg: 4 }); }
      }
      k.at('root'); k.collide({ type: 'box', min: [-L / 2, -sag - 0.05, -0.7], max: [L / 2, 0.05, 0.7], note: 'deck (sags 0.35 m at mid-span; use a low ramp or several boxes for exact fit)' });
      return { animations: [clip('sway', [swing('deck', 'x', 0.015, 5)])] };
    },
  },
  cavern_platform: {
    title: 'Cavern platform', desc: 'Natural rock ledge 5 x 4 m with a flattened top and rough underside tapering into the dark, a bolted steel deck extension with railing on one edge, and a ladder down.', use: 'Platforms in big caverns; portal targets on their flat faces.',
    build(k) {
      rock(k, 2.6, [0, -1.0, 0], 'rock', { seed: 17, detail: 3, squash: [1.0, 0.55, 0.8], rough: 0.22 });
      box(k, [4.2, 0.2, 3.4], [0, 0.1, 0], 'rock', { r: 0.08 });
      box(k, [2.0, 0.12, 2.2], [2.9, 0.14, 0], 'metal_galv'); for (const z of [-0.8, 0.8]) box(k, [2.6, 0.18, 0.15], [2.6, 0.0, z], 'metal_dark', { rot: [0, 0, 0.15] });
      for (const z of [-1.05, 0, 1.05]) box(k, [0.05, 1.0, 0.05], [3.85, 0.7, z], 'paint_yellow'); box(k, [0.05, 0.05, 2.2], [3.85, 1.2, 0], 'paint_yellow');
      for (const s of [-1, 1]) box(k, [0.05, 3, 0.05], [-2.1, -1.4, s * 0.25], 'metal_dark'); for (let y = -2.8; y < 0; y += 0.3) box(k, [0.04, 0.04, 0.5], [-2.1, y, 0], 'metal_steel', { detail: true });
      k.collide({ type: 'box', min: [-2.1, -1.5, -1.7], max: [2.1, 0.2, 1.7] }); k.collide({ type: 'box', min: [1.9, 0.08, -1.1], max: [3.9, 0.2, 1.1] });
    },
  },
  large_rock_formation: {
    title: 'Large rock formation', desc: 'An 8 m tall cluster of three leaning rock spires with salt crust bands and a boulder apron.', use: 'Set dressing in caverns; landmarks across large spaces.',
    build(k) {
      rock(k, 1.8, [0, 3.6, 0], 'rock', { seed: 21, detail: 3, squash: [0.9, 2.2, 0.9] });
      rock(k, 1.3, [1.8, 2.4, 0.6], 'rock_dark', { seed: 22, detail: 2, squash: [0.9, 2.0, 0.8], rot: [0.1, 0, -0.2] });
      rock(k, 1.0, [-1.6, 1.8, -0.4], 'rock', { seed: 23, detail: 2, squash: [0.9, 1.9, 0.9], rot: [0, 0, 0.25] });
      for (let i = 0; i < 10; i++) { const a = i * 2.3, y = 0.8 + (i * 0.9) % 5.5; rock(k, 0.2 + (i % 3) * 0.08, [Math.cos(a) * 1.5, y, Math.sin(a) * 1.4], 'salt', { seed: 120 + i, detail: 0, squash: [1, 0.6, 1] }); }
      for (let i = 0; i < 7; i++) { const a = i * 0.9; rock(k, 0.35 + (i % 3) * 0.15, [Math.cos(a) * 2.6, 0.2, Math.sin(a) * 2.2], i % 2 ? 'rock_dark' : 'rock', { seed: 30 + i, detail: 1 }); }
      k.collide({ type: 'cyl', r: 1.7, h: 7.5, pos: [0, 3.7, 0] }); k.collide({ type: 'cyl', r: 1.1, h: 5, pos: [1.8, 2.4, 0.6] });
    },
  },
  underground_water: {
    title: 'Underground water pool', desc: '8 x 6 m still pool: translucent dark water surface over a sloping rock basin, rocky rim, a few salt-crusted stones breaking the surface, and a drip column.', use: 'Cavern floors; the water is visual (pair with a death plane or slow-zone in game).',
    build(k) {
      const pts = []; for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2, r = 1 + 0.12 * Math.sin(a * 3) + 0.06 * Math.sin(a * 7); pts.push([Math.cos(a) * 4 * r, Math.sin(a) * 3 * r]); }
      lathe(k, [[0.001, -1.2], [2.5, -1.0], [3.4, -0.5], [3.6, 0]], [0, 0, 0], 'rock_dark', { seg: 24 });
      extrude(k, pts, 0.02, [0, -0.12, 0], 'water', { rot: [-PI / 2, 0, 0] });
      for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; rock(k, 0.5 + (i % 3) * 0.2, [Math.cos(a) * 4.1, 0.05, Math.sin(a) * 3.1], i % 4 ? 'rock' : 'rock_dark', { seed: 40 + i, detail: 1, squash: [1, 0.5, 1] }); }
      for (const [x, z] of [[0.8, 0.4], [-1.5, -0.6], [1.9, -1.2]]) rock(k, 0.3, [x, -0.1, z], 'salt', { seed: x * 10, detail: 1, squash: [1, 0.6, 1] });
      lathe(k, [[0.001, 0], [0.12, 0.3], [0.08, 1.0], [0.001, 1.3]], [-0.5, -0.1, 1.2], 'salt', { seg: 7 });
      k.collide({ type: 'box', min: [-4, -1.2, -3], max: [4, -0.12, 3], note: 'pool floor under the water surface' });
    },
  },
  distant_industrial_structure: {
    title: 'Distant industrial structure', desc: 'Low-detail 30 m backdrop silhouette: a lattice headframe tower with a sheave wheel, a boxy processing plant with stacks and lit windows, and conveyor gantries between them. Meant to be seen across a cavern.', use: 'Far backgrounds in salt mine caverns (no collision; keep 40 m+ from the player).',
    collision: 'none', grime: 0.3,
    build(k) {
      for (const [x, z] of [[-14, -1.5], [-11, -1.5], [-14, 1.5], [-11, 1.5]]) pipe(k, [x, 0, z], [x + (x < -12 ? 1 : -1), 26, z * 0.6], 0.2, 'metal_dark', { seg: 5 });
      for (let y = 3; y < 26; y += 4) box(k, [3.2, 0.25, 3.2], [-12.5, y, 0], 'metal_dark');
      torus(k, 2.2, 0.25, [-12.5, 27.5, 0], 'metal_dark', { seg: 16, tseg: 4 });
      box(k, [16, 14, 10], [5, 7, -3], 'concrete_dark'); box(k, [10, 6, 8], [8, 17, -3], 'concrete_dark');
      for (const x of [1, 4]) cyl(k, 0.8, 1.0, 14, [x, 21, -5], 'concrete_dark', { seg: 8 });
      for (let x = -2; x <= 12; x += 2) for (const y of [4, 8, 12]) if ((x * 3 + y) % 5) box(k, [1.0, 1.4, 0.1], [x, y, 2.05], (x + y) % 3 ? 'light_warm' : 'light_dead');
      box(k, [14, 1.2, 1.2], [-4.5, 18, 0], 'metal_rust', { rot: [0, 0, 0.35] });
      for (const [x, m] of [[-12.5, 'light_red'], [1, 'light_red'], [4, 'light_red']]) sphere(k, 0.4, [x, x < 0 ? 28.8 : 28.2, x < 0 ? 0 : -5], m, { seg: 8, rings: 4 });
    },
  },
};

const rock_and_caverns = {
  rock_pillar: {
    title: 'Rock pillar', desc: 'Floor-to-ceiling natural pillar 7 m tall: a waisted rock column with flared base and capital, salt crust bands.', use: 'Holding up cavern roofs; breaking up big open spaces.',
    build(k) {
      const prof = []; for (let i = 0; i <= 14; i++) { const t = i / 14, y = t * 7, r = 1.0 + 0.9 * (Math.pow(1 - t, 4) + Math.pow(t, 4)) + 0.08 * Math.sin(t * 19); prof.push([r, y]); }
      const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 16), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + noise3(x * 1.3, y * 0.8, z * 1.3) * 0.25 + noise3(x * 4, y * 3, z * 4) * 0.06; p.setXYZ(i, x * n, y, z * n); }
      g.deleteAttribute('normal'); g.deleteAttribute('uv'); k.add(g, 'rock');
      for (let i = 0; i < 8; i++) { const a = i * 2.1, y = 1.4 + (i * 0.73) % 4.2; rock(k, 0.15 + (i % 3) * 0.05, [Math.cos(a) * 1.05, y, Math.sin(a) * 1.05], 'salt', { seed: 110 + i, detail: 0, squash: [0.8, 1.4, 0.8] }); }
      for (let i = 0; i < 5; i++) { const a = i * 1.3; rock(k, 0.3 + (i % 2) * 0.15, [Math.cos(a) * 2, 0.1, Math.sin(a) * 2], 'rock_dark', { seed: 50 + i, detail: 1 }); }
      k.collide({ type: 'cyl', r: 1.2, h: 7, pos: [0, 3.5, 0] });
    },
  },
  cavern_floor: {
    title: 'Cavern floor tile', desc: '8 x 8 m uneven rock floor with gentle relief (0.3 m), scattered stones and a salt-crusted patch; edges pinned level so tiles join.', use: 'Tiling cavern floors.',
    build(k) {
      rockFace(k, 8, 8, 0.3, [0, 0, 0], 'rock', { seed: 61, seg: 20, rot: [-PI / 2, 0, 0], freq: 0.5 });
      const pts = []; for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2, r = 1.2 + 0.3 * Math.sin(a * 3); pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
      extrude(k, pts, 0.03, [1.5, 0.18, -1], 'salt', { rot: [-PI / 2, 0, 0], detail: true });
      for (let i = 0; i < 12; i++) rock(k, 0.12 + (i % 4) * 0.08, [((i * 53) % 70 / 10 - 3.5), 0.15, ((i * 29) % 70 / 10 - 3.5)], i % 3 ? 'rock' : 'rock_dark', { seed: 70 + i, detail: 0 });
      k.collide({ type: 'box', min: [-4, -0.2, -4], max: [4, 0.12, 4] });
    },
  },
  stalactite_cluster: {
    title: 'Stalactite cluster', desc: 'Ceiling cluster of nine dripping salt-and-rock stalactites up to 2.5 m long on a rock boss.', use: 'Cavern ceilings (hang from y = 0, points down).',
    collision: 'none',
    build(k) {
      rock(k, 1.0, [0, 0, 0], 'rock_dark', { seed: 80, detail: 2, squash: [1.4, 0.4, 1.2] });
      for (let i = 0; i < 9; i++) { const a = i * 2.4, r = (i % 3) * 0.35 + 0.2, h = 0.8 + ((i * 7) % 5) * 0.4; lathe(k, [[0.001, -h], [0.08, -h * 0.75], [0.14 + (i % 2) * 0.05, -h * 0.3], [0.22, 0]], [Math.cos(a) * r, -0.15, Math.sin(a) * r], i % 3 ? 'rock' : 'salt', { seg: 7 }); }
    },
  },
  boulder_set: {
    title: 'Boulder set', desc: 'Five loose boulders, 0.4 to 1.4 m, as one model laid out in a rockfall spread.', use: 'Blocking tunnels, rockfalls, cover.',
    build(k) {
      const B = [[0, 0.6, 0, 1.4, 90], [1.5, 0.4, 0.6, 0.9, 91], [-1.2, 0.35, 0.8, 0.8, 92], [0.6, 0.25, -1.2, 0.55, 93], [-0.8, 0.2, -1.0, 0.4, 94]];
      B.forEach(([x, y, z, r, s], i) => { rock(k, r * 0.6, [x, y, z], i % 2 ? 'rock_dark' : 'rock', { seed: s, detail: 2, squash: [1, 0.75, 1] }); k.collide({ type: 'sphere', r: r * 0.55, pos: [x, y, z] }); });
    },
  },
};

export default { salt_mine, rock_and_caverns };
