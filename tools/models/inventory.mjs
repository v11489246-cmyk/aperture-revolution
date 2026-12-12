// Writes the library inventory from what is actually on disk.
//   node tools/models/inventory.mjs
// Reads public/models/underground_aperture/manifest.json (from export.mjs) and preview-report.json
// (from preview.cjs, which loads every GLB in a browser with three's GLTFLoader), checks each model's
// files, and writes:
//   docs/MODEL_LIBRARY.md            full per-model table, grouped by folder, plus a requirement checklist
//   ASSET_INVENTORY.md               summary section between the model-library markers (rest untouched)
// A model is listed as "complete" only if its GLB, collision file and preview image exist, the browser
// loaded it without error, and the triangle count the browser saw matches the exporter's.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const LIB = path.join(root, 'public/models/underground_aperture');
const man = JSON.parse(fs.readFileSync(path.join(LIB, 'manifest.json'), 'utf8'));
const rep = JSON.parse(fs.readFileSync(path.join(LIB, 'preview-report.json'), 'utf8'));

const FOLDERS = ['architecture', 'concrete_structures', 'walls_and_panels', 'floors_and_ceilings', 'doors_and_elevators', 'industrial_machinery', 'pump_stations', 'pipes_and_valves', 'cables_and_electrical', 'old_offices', 'laboratory_equipment', 'testing_equipment', 'gel_equipment', 'pneumatic_systems', 'transportation', 'storage_cubes', 'buttons_and_switches', 'lasers_and_puzzle_devices', 'turrets_and_cameras', 'lighting', 'environmental_props', 'salt_mine', 'rock_and_caverns', 'observation_rooms', 'signage', 'companion_core'];

// every item named in the request, mapped to the model(s) that cover it
const REQUIRED = {
  'Architecture': { 'Concrete wall panels': 'concrete_wall_panel', 'Damaged concrete walls': 'concrete_wall_damaged', 'Cracked wall sections': 'concrete_wall_cracked', 'Concrete floor panels': 'concrete_floor_panel', 'Metal floor panels': 'metal_floor_panel', 'Ceiling panels': 'ceiling_panel', 'Metal grates': 'metal_grate', 'Structural pillars': 'pillar_concrete', 'Support beams': 'support_beam', 'Large arches': 'arch_large', 'Industrial bridges': 'bridge_industrial', 'Catwalks': 'catwalk', 'Railings': 'railing', 'Ladders': 'ladder', 'Stairs': 'stairs', 'Observation windows': 'observation_window', 'Maintenance tunnels': 'tunnel_maintenance', 'Underground shafts': 'shaft_section', 'Large chamber door frames': 'door_frame_chamber', 'Portalable wall panels': 'portal_wall_panel', 'Broken ceiling sections': 'ceiling_broken' },
  'Industrial': { 'Giant pumps': 'giant_pump', 'Pressure tanks': 'pressure_tank', 'Generators': 'generator', 'Turbines': 'turbine', 'Electric motors': 'electric_motor', 'Hydraulic pistons': 'hydraulic_piston', 'Mechanical arms': 'mechanical_arm', 'Gear assemblies': 'gear_assembly', 'Rotating machinery': 'rotating_machinery flywheel', 'Conveyors': 'conveyor', 'Industrial fans': 'industrial_fan', 'Ventilation units': 'ventilation_unit', 'Mechanical lifts': 'mechanical_lift', 'Large cable systems': 'large_cable_system cable_tray cable_bundle', 'Industrial control panels': 'control_panel_industrial', 'Pressure gauges': 'pressure_gauge', 'Valve assemblies': 'valve_assembly valve_wheel', 'Pipe junctions': 'pipe_tee_junction pipe_cross_junction pipe_elbow pipe_straight pipe_rack pump_manifold', 'Industrial support frames': 'support_frame' },
  'Old facility props': { 'Old desks': 'old_desk', 'Office chairs': 'office_chair', 'Filing cabinets': 'filing_cabinet', 'CRT monitors': 'crt_monitor', 'Keyboards': 'keyboard', 'Telephones': 'telephone', 'Radios': 'radio', 'Microphones': 'microphone', 'Paper documents': 'paper_documents', 'Clipboards': 'clipboard', 'Shelves': 'shelf_unit', 'Laboratory tables': 'lab_table fume_hood specimen_tank', 'Old computers': 'old_computer', 'Recording equipment': 'recording_equipment', 'Speakers': 'speaker', 'Wall posters': 'wall_poster', 'Signs': 'sign_set hazard_sign_board', 'Clocks': 'wall_clock', 'Filing boxes': 'filing_boxes', 'Storage containers': 'storage_container' },
  'Puzzle': { 'Weighted storage cube': 'weighted_cube', 'Companion cube': 'companion_cube', 'Pedestal button': 'pedestal_button', 'Floor button': 'floor_button', 'Wall button': 'wall_button lever_switch', 'Laser redirection cube': 'laser_redirection_cube', 'Laser emitter': 'laser_emitter', 'Laser receiver': 'laser_receiver', 'Turret': 'turret', 'Camera': 'security_camera', 'Hard-light bridge emitter': 'hardlight_bridge_emitter', 'Excursion funnel emitter': 'excursion_funnel_emitter', 'Energy pellet emitter': 'energy_pellet_emitter', 'Energy pellet catcher': 'energy_pellet_catcher', 'Catapult': 'catapult', 'Pneumatic device': 'pneumatic_device', 'Emancipation field emitter': 'emancipation_field_emitter', 'Mechanical puzzle door': 'puzzle_door', 'Pressure plate': 'pressure_plate', 'Gel dispenser': 'gel_dispenser' },
  'Gel system': { 'Blue repulsion gel tank': 'gel_tank_blue', 'Orange propulsion gel tank': 'gel_tank_orange', 'White conversion gel tank': 'gel_tank_white', 'Gel pipes': 'gel_pipe', 'Gel dispensers': 'gel_dispenser', 'Gel nozzles': 'gel_nozzle', 'Gel valves': 'gel_valve', 'Gel flow junctions': 'gel_junction', 'Gel reservoirs': 'gel_reservoir', 'Gel-covered surfaces': 'gel_surface', 'Gel collection equipment': 'gel_collector' },
  'Transportation': { 'Pneumatic transport tubes': 'pneumatic_tube_straight pneumatic_tube_bend pneumatic_intake', 'Tube junctions': 'tube_junction', 'Transport capsules': 'transport_capsule', 'Cargo delivery systems': 'cargo_delivery', 'Elevators': 'elevator_car', 'Lift platforms': 'lift_platform', 'Elevator doors': 'elevator_doors', 'Mechanical lift cables': 'lift_cables', 'Underground freight systems': 'freight_cart', 'Conveyor platforms': 'conveyor_platform' },
  'Salt mine': { 'Rock walls': 'rock_wall', 'Salt formations': 'salt_formations', 'Mine supports': 'mine_support', 'Rock pillars': 'rock_pillar', 'Cavern floors': 'cavern_floor', 'Mine tunnels': 'mine_tunnel', 'Ore carts': 'ore_cart', 'Mine tracks': 'mine_track', 'Suspended bridges': 'suspended_bridge', 'Cavern platforms': 'cavern_platform', 'Large rock formations': 'large_rock_formation stalactite_cluster boulder_set', 'Underground water areas': 'underground_water', 'Distant industrial structures': 'distant_industrial_structure' },
  'Lighting': { 'Fluorescent ceiling lights': 'fluorescent_ceiling_light', 'Industrial hanging lights': 'industrial_hanging_light', 'Emergency lights': 'emergency_light', 'Red warning lights': 'red_warning_light', 'Blue indicator lights': 'blue_indicator_light', 'Ceiling spotlights': 'ceiling_spotlight', 'Broken light fixtures': 'broken_light_fixture', 'Wall-mounted lamps': 'wall_mounted_lamp', 'Industrial lighting housings': 'industrial_lighting_housing' },
  'Companion core': { 'Companion personality core': 'companion_core' },
};

const kb = f => { try { return Math.round(fs.statSync(path.join(LIB, f)).size / 1024); } catch { return null; } };
const models = Object.values(man.models);
const rows = [];
for (const m of models) {
  const base = m.file.replace(/\.glb$/, '');
  const r = rep.models[m.name];
  const checks = {
    glb: kb(m.file) !== null, png: kb(base + '.png') !== null,
    collision: m.collision === 'none' || kb(base + '.collision.json') !== null,
    lod: !m.lod1 || kb(m.lod1.file) !== null,
    loaded: !!r && !rep.errors.some(e => String(e).includes(m.name)),
    tris: !!r && r.tris === m.tris,
  };
  const ok = Object.values(checks).every(Boolean);
  rows.push({ ...m, base, size_kb: kb(m.file), r, checks, ok });
}
const byName = Object.fromEntries(rows.map(r => [r.name, r]));

// ------------------------------------------------------------------ docs/MODEL_LIBRARY.md
const L = [];
const done = rows.filter(r => r.ok).length;
const tris = rows.reduce((a, r) => a + r.tris, 0), kbs = rows.reduce((a, r) => a + (r.size_kb || 0), 0);
L.push('# Underground Model Library', '',
  `Generated by \`node tools/models/inventory.mjs\` from the files on disk. **${rows.length} models** in ${new Set(rows.map(r => r.folder)).size} folders; ${done} pass every check below. ${(kbs / 1024).toFixed(1)} MB of GLB, ${tris.toLocaleString('en')} triangles at full detail.`, '',
  '## How the library is made', '',
  '- **Source:** every model is code in `tools/models/catalog/*.mjs` (architecture, industrial, gel_transport, salt_mine, props, puzzle). That code is the editable source: change a dimension and re-export.',
  '- **Build:** `node tools/models/export.mjs [folder ...]` writes `public/models/underground_aperture/<folder>/<name>.glb`, `<name>_lod1.glb` (only for models over 1500 triangles with removable detail), `<name>.collision.json` and `manifest.json`.',
  '- **Inspect:** `node tools/models/preview.cjs [folder ...]` loads every GLB in Chromium with three\'s GLTFLoader, renders `<name>.png` beside it and writes `preview-report.json` (load errors, triangles, meshes, animation clips). Contact sheets go to `tools/models/sheets/` (not committed).',
  '- **Inventory:** `node tools/models/inventory.mjs` (this file).',
  '- **Original work:** all geometry is built from primitives in code; no meshes, textures or sounds were taken from any game. No logos; lettering uses a small built-in block font.',
  '- **Materials:** one shared palette of ' + new Set(rows.flatMap(r => r.materials)).size + ' named materials (`tools/models/lib.mjs`), so every model reuses the same few dozen materials. Colour variation and grime are baked into 8-bit vertex colours; there are no texture files to download. UVs are stripped.',
  '- **Collision:** simple primitives (box, cylinder, sphere, capsule) in each `<name>.collision.json` and in the GLB scene extras, never the render mesh. `none` marks decoration the player should walk through or never reach.',
  '- **Animation:** moving parts are separate named nodes with their pivot on their axis; looping clips are stored in the GLB.',
  '- **Units:** metres, Y up, models stand on y = 0 unless the description says they hang from y = 0.', '',
  '### Checks behind "complete"', '',
  'GLB exists · preview PNG exists · collision file exists (unless collision is `none`) · LOD1 file exists if declared · the browser loaded it with no error · the triangle count the browser saw equals the exporter\'s.', '');

L.push('## Requirement checklist', '', 'Every item in the request, and the model that covers it.', '');
let missing = 0;
for (const [sec, items] of Object.entries(REQUIRED)) {
  L.push(`### ${sec}`, '', '| Requested | Model(s) | Status |', '|---|---|---|');
  for (const [item, names] of Object.entries(items)) {
    const ns = names.split(' '), have = ns.filter(n => byName[n]?.ok);
    if (!have.length) missing++;
    L.push(`| ${item} | ${ns.map(n => byName[n] ? `\`${byName[n].folder}/${n}\`` : `\`${n}\` (missing)`).join(', ')} | ${have.length === ns.length ? 'complete' : have.length ? 'partial' : '**missing**'} |`);
  }
  L.push('');
}
L.push(`Requested items without a finished model: **${missing}**.`, '');

L.push('## Models by folder', '');
for (const f of FOLDERS) {
  const rs = rows.filter(r => r.folder === f);
  L.push(`### ${f} (${rs.length})`, '');
  if (!rs.length) { L.push('_No models in this folder yet._', ''); continue; }
  L.push('| Model | File | Size (m) W×H×D | Triangles (LOD1) | Materials | Collision | Animation | Status |', '|---|---|---|---|---|---|---|---|');
  for (const r of rs) {
    const fails = Object.entries(r.checks).filter(([, v]) => !v).map(([k]) => k);
    L.push(`| **${r.title}**<br>${r.desc}<br>_Use:_ ${r.use}${r.interactive ? `<br>_In game:_ ${r.interactive}` : ''} | \`${r.file}\` (${r.size_kb} KB) | ${r.size.map(v => v.toFixed(2)).join(' × ')} | ${r.tris}${r.lod1 ? ` (${r.lod1.tris})` : ''} | ${r.materials.join(', ')} | ${r.collision} | ${r.animations.length ? r.animations.join(', ') + (r.nodes.length ? `<br>nodes: ${r.nodes.join(', ')}` : '') : '—'} | ${r.ok ? 'complete (built, loaded, previewed)' : 'FAILED: ' + fails.join(', ')} |`);
  }
  L.push('');
}
fs.writeFileSync(path.join(root, 'docs/MODEL_LIBRARY.md'), L.join('\n'));

// ------------------------------------------------------------------ ASSET_INVENTORY.md section
const A = path.join(root, 'ASSET_INVENTORY.md');
let inv = fs.readFileSync(A, 'utf8');
const S = '<!-- model-library:start -->', E = '<!-- model-library:end -->';
const sec = [S, '## Underground model library (`public/models/underground_aperture/`)', '',
  `${rows.length} original models in ${new Set(rows.map(r => r.folder)).size} folders, ${done} complete (built, loaded in a browser, previewed; see the checks in [docs/MODEL_LIBRARY.md](docs/MODEL_LIBRARY.md)). Requested items without a model: ${missing}.`, '',
  '| Folder | Models | Triangles | GLB size |', '|---|---|---|---|',
  ...FOLDERS.map(f => { const rs = rows.filter(r => r.folder === f); return `| ${f} | ${rs.map(r => r.name).join(', ') || '—'} | ${rs.reduce((a, r) => a + r.tris, 0)} | ${rs.reduce((a, r) => a + (r.size_kb || 0), 0)} KB |`; }),
  '', 'Per-model name, file, description, dimensions, materials, collision, animation and status are in [docs/MODEL_LIBRARY.md](docs/MODEL_LIBRARY.md).', E].join('\n');
inv = inv.includes(S) ? inv.replace(new RegExp(S + '[\\s\\S]*?' + E), sec) : inv.replace(/\n## Licensing note/, '\n' + sec + '\n\n## Licensing note');
fs.writeFileSync(A, inv);
console.log(`${rows.length} models, ${done} complete, ${missing} requested items missing; wrote docs/MODEL_LIBRARY.md and ASSET_INVENTORY.md`);
for (const r of rows.filter(r => !r.ok)) console.log('FAILED', r.name, r.checks);
