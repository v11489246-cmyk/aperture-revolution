// Old-facility props: offices, laboratory, testing equipment, signage, observation rooms, environmental clutter.
// Period: mid-century research facility. All designs and lettering are original (no real company marks).
import { box, boxMM, cyl, sphere, torus, lathe, extrude, tube, pipe, bolts, grille, ring, rock, spin, swing, slide, clip, PI } from '../lib.mjs';

// block letters made of thin boxes, 5x7 grid font for a few characters used on signs
const FONT = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], B: ['11110', '10001', '11110', '10001', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'], D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '11110', '10000', '10000', '10000', '11111'], F: ['11111', '10000', '11110', '10000', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01111'], H: ['10001', '10001', '11111', '10001', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'], K: ['10001', '10010', '11100', '10010', '10001', '10001', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'], M: ['10001', '11011', '10101', '10001', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'], O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'], R: ['11110', '10001', '10001', '11110', '10010', '10001', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'], V: ['10001', '10001', '10001', '10001', '01010', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'], X: ['10001', '01010', '00100', '00100', '00100', '01010', '10001'],
  Y: ['10001', '01010', '00100', '00100', '00100', '00100', '00100'], 0: ['01110', '10011', '10101', '10101', '10101', '11001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'], 2: ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'], 4: ['10010', '10010', '10010', '11111', '00010', '00010', '00010'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'], '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
};
// text on the XY plane facing +Z, centred at pos; each row of a glyph is merged into runs to keep triangles low
function text(k, str, px, pos, m, { depth = 0.006, detail = false } = {}) {
  const W = str.length * 6 * px;
  [...str].forEach((ch, ci) => {
    const g = FONT[ch]; if (!g) return;
    g.forEach((row, ri) => {
      let x0 = -1;
      for (let c = 0; c <= 5; c++) {
        if (row[c] === '1' && x0 < 0) x0 = c;
        if ((row[c] !== '1') && x0 >= 0) { const len = c - x0; box(k, [len * px, px, depth], [pos[0] - W / 2 + (ci * 6 + x0 + len / 2) * px, pos[1] + (3 - ri) * px, pos[2]], m, { detail }); x0 = -1; }
      }
    });
  });
}

const old_offices = {
  old_desk: {
    title: 'Old steel desk', desc: 'Mid-century steel office desk 1.6 m: linoleum top with metal edge strip, pedestal of three drawers with handles, modesty panel, a blotter, pen tray and a scatter of papers.', use: 'Offices, observation rooms, records rooms.',
    build(k) {
      box(k, [1.6, 0.04, 0.8], [0, 0.74, 0], 'fabric', { r: 0.01 }); box(k, [1.62, 0.03, 0.82], [0, 0.71, 0], 'metal_steel');
      box(k, [0.45, 0.7, 0.75], [0.55, 0.35, 0], 'paint_green'); for (let i = 0; i < 3; i++) { box(k, [0.41, 0.2, 0.02], [0.55, 0.58 - i * 0.22, 0.38], 'paint_green'); box(k, [0.14, 0.025, 0.03], [0.55, 0.6 - i * 0.22, 0.4], 'metal_steel', { detail: true }); }
      box(k, [0.04, 0.7, 0.75], [-0.78, 0.35, 0], 'paint_green'); box(k, [1.1, 0.4, 0.02], [-0.2, 0.45, -0.36], 'paint_green');
      box(k, [0.6, 0.006, 0.4], [-0.25, 0.763, 0.1], 'leather'); box(k, [0.4, 0.004, 0.3], [-0.25, 0.768, 0.1], 'paper', { rot: [0, 0.08, 0], detail: true });
      box(k, [0.22, 0.03, 0.08], [0.3, 0.775, -0.25], 'bakelite'); for (let i = 0; i < 3; i++) cyl(k, 0.004, 0.004, 0.15, [0.25 + i * 0.04, 0.795, -0.25], i ? 'plastic_dark' : 'paint_red', { rot: [0, 0, PI / 2], seg: 5, detail: true });
      for (let i = 0; i < 4; i++) box(k, [0.21, 0.002, 0.297], [0.45 + (i % 2) * 0.05, 0.763 + i * 0.002, 0.15 - i * 0.02], 'paper', { rot: [0, i * 0.3 - 0.4, 0], detail: true });
      k.collide({ type: 'box', min: [-0.8, 0, -0.4], max: [0.8, 0.76, 0.4] });
    },
  },
  office_chair: {
    title: 'Office swivel chair', desc: 'Old swivel chair: five-star base with casters, gas column, padded leather seat and tilting backrest, armrests. The seat swivels (animated).', use: 'At desks and consoles.',
    build(k) {
      for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; box(k, [0.32, 0.04, 0.05], [Math.cos(a) * 0.16, 0.08, Math.sin(a) * 0.16], 'metal_dark', { rot: [0, -a, 0] }); sphere(k, 0.035, [Math.cos(a) * 0.3, 0.035, Math.sin(a) * 0.3], 'rubber', { seg: 8, rings: 5 }); }
      cyl(k, 0.03, 0.03, 0.3, [0, 0.25, 0], 'metal_steel', { seg: 8 });
      k.node('seat', [0, 0.42, 0]);
      box(k, [0.48, 0.08, 0.46], [0, 0.04, 0], 'leather', { r: 0.03 });
      box(k, [0.44, 0.5, 0.07], [0, 0.38, -0.24], 'leather', { r: 0.03, rot: [-0.12, 0, 0] }); box(k, [0.05, 0.3, 0.04], [0, 0.15, -0.26], 'metal_dark');
      for (const s of [-1, 1]) { box(k, [0.04, 0.2, 0.04], [s * 0.25, 0.14, 0.05], 'metal_dark'); box(k, [0.06, 0.03, 0.3], [s * 0.25, 0.25, 0.02], 'plastic_dark'); }
      k.at('root'); k.collide({ type: 'box', min: [-0.3, 0, -0.3], max: [0.3, 0.95, 0.3] });
      return { animations: [clip('swivel', [swing('seat', 'y', 0.35, 6)])] };
    },
  },
  filing_cabinet: {
    title: 'Filing cabinet', desc: 'Four-drawer steel filing cabinet 1.35 m: drawer fronts with label frames and cup handles, top drawer half open with folders inside (animated slide), dented side.', use: 'Offices and records rooms; tip one over for a ruined look.',
    build(k) {
      box(k, [0.5, 1.35, 0.65], [0, 0.675, 0], 'paint_grey', { r: 0.01 });
      for (let i = 1; i < 4; i++) { const y = 0.17 + (i - 1) * 0.33; box(k, [0.46, 0.3, 0.02], [0, y, 0.33], 'paint_grey'); box(k, [0.12, 0.025, 0.03], [0, y + 0.05, 0.35], 'metal_steel', { detail: true }); box(k, [0.08, 0.04, 0.005], [0, y + 0.1, 0.342], 'paper', { detail: true }); }
      k.node('drawer', [0, 1.16, 0.33]);
      box(k, [0.46, 0.3, 0.02], [0, 0, 0], 'paint_grey'); box(k, [0.12, 0.025, 0.03], [0, 0.05, 0.02], 'metal_steel'); box(k, [0.42, 0.26, 0.55], [0, -0.01, -0.28], 'paint_grey', { r: 0.005 });
      for (let i = 0; i < 8; i++) box(k, [0.36, 0.24, 0.006], [0, 0.02, -0.08 - i * 0.055], i % 3 ? 'paper' : 'paint_cream', { rot: [0.05 * (i % 3), 0, 0], detail: true });
      k.at('root'); k.collide({ type: 'box', min: [-0.25, 0, -0.33], max: [0.25, 1.35, 0.34] });
      return { animations: [clip('open', [slide('drawer', [0, 1.16, 0.33], [0, 1.16, 0.75], 4)])] };
    },
  },
  crt_monitor: {
    title: 'CRT monitor', desc: 'Boxy cream-coloured CRT terminal monitor: deep tapered case with vents, curved green phosphor screen showing lines of text, brightness knobs and a swivel foot.', use: 'Desks, consoles, observation rooms.',
    build(k) {
      box(k, [0.42, 0.36, 0.25], [0, 0.26, 0.06], 'plastic_white', { r: 0.03 }); box(k, [0.32, 0.28, 0.22], [0, 0.26, -0.15], 'plastic_white', { r: 0.03 });
      box(k, [0.34, 0.26, 0.02], [0, 0.27, 0.185], 'screen');
      for (let i = 0; i < 6; i++) box(k, [0.12 + ((i * 7) % 5) * 0.03, 0.01, 0.003], [-0.12 + (0.06 + ((i * 7) % 5) * 0.015), 0.36 - i * 0.03, 0.196], 'light_green', { detail: true });
      for (const x of [0.15, 0.18]) cyl(k, 0.01, 0.01, 0.015, [x, 0.11, 0.19], 'plastic_dark', { rot: [PI / 2, 0, 0], seg: 8, detail: true });
      for (let i = 0; i < 5; i++) box(k, [0.006, 0.12, 0.004], [0.161, 0.3, -0.08 - i * 0.03], 'plastic_dark', { detail: true });
      cyl(k, 0.13, 0.15, 0.04, [0, 0.02, 0], 'plastic_white', { seg: 16 }); box(k, [0.12, 0.06, 0.1], [0, 0.07, 0], 'plastic_white');
      k.collide({ type: 'box', min: [-0.21, 0, -0.3], max: [0.21, 0.44, 0.2] });
    },
  },
  keyboard: {
    title: 'Terminal keyboard', desc: 'Heavy wedge keyboard: 60 individual keys in four rows, a space bar, function row and a coiled cable.', use: 'In front of CRT monitors and old computers.', collision: 'none',
    build(k) {
      box(k, [0.46, 0.035, 0.18], [0, 0.03, 0], 'plastic_white', { rot: [0.08, 0, 0], r: 0.01 });
      for (let r = 0; r < 4; r++) for (let c = 0; c < 14 - (r === 3 ? 1 : 0); c++) box(k, [0.024, 0.016, 0.024], [-0.19 + c * 0.029 + r * 0.007, 0.055 - r * 0.0, 0.05 - r * 0.03], r === 0 && c > 10 ? 'paint_cream' : 'plastic_white', { detail: true });
      box(k, [0.18, 0.016, 0.024], [0, 0.055, -0.075], 'plastic_white');
      for (let i = 0; i < 10; i++) box(k, [0.022, 0.012, 0.018], [-0.18 + i * 0.03, 0.06, 0.075], 'plastic_dark', { detail: true });
      tube(k, [[0, 0.03, -0.09], [0.02, 0.02, -0.15], [-0.03, 0.01, -0.2], [0.02, 0.008, -0.26]], 0.006, 'plastic_dark', { seg: 4, tseg: 12, detail: true });
    },
  },
  telephone: {
    title: 'Rotary telephone', desc: 'Bakelite desk telephone: sloped body, rotary dial with finger holes, handset in the cradle and a curly cord.', use: 'Desks, reception counters, wall alcoves.', collision: 'none',
    build(k) {
      lathe(k, [[0.11, 0], [0.11, 0.02], [0.09, 0.09], [0.05, 0.11], [0.001, 0.11]], [0, 0, 0], 'bakelite', { seg: 4, rot: [0, PI / 4, 0] });
      cyl(k, 0.055, 0.055, 0.01, [0, 0.075, 0.06], 'paint_offwhite', { rot: [0.9, 0, 0], seg: 18 });
      for (let i = 0; i < 10; i++) { const a = -0.6 + i * 0.5; cyl(k, 0.008, 0.008, 0.012, [Math.cos(a) * 0.04, 0.075 + Math.sin(a) * 0.04 * 0.6, 0.06 + Math.sin(a) * 0.04 * -0.78 * 0.0 + 0.003], 'bakelite', { rot: [0.9, 0, 0], seg: 6, detail: true }); }
      for (const s of [-1, 1]) box(k, [0.02, 0.04, 0.03], [s * 0.06, 0.12, -0.02], 'bakelite');
      box(k, [0.2, 0.03, 0.035], [0, 0.15, -0.02], 'bakelite', { r: 0.012 }); for (const s of [-1, 1]) cyl(k, 0.03, 0.025, 0.04, [s * 0.09, 0.13, -0.02], 'bakelite', { seg: 10 });
      tube(k, Array.from({ length: 16 }, (_, i) => [-0.12 - i * 0.012, 0.02 + Math.sin(i * 1.6) * 0.012, Math.cos(i * 1.6) * 0.012]), 0.004, 'bakelite', { seg: 4, tseg: 40, detail: true });
    },
  },
  radio: {
    title: 'Valve radio', desc: 'Wooden cabinet radio with an arched top, cloth speaker grille behind fretwork, a lit tuning dial and three knobs.', use: 'Desks, shelves, break rooms.',
    build(k) {
      box(k, [0.45, 0.28, 0.2], [0, 0.14, 0], 'wood', { r: 0.02 }); cyl(k, 0.225, 0.225, 0.2, [0, 0.28, 0], 'wood', { rot: [PI / 2, 0, 0], seg: 20, thetaStart: PI / 2, thetaLength: PI });
      box(k, [0.3, 0.2, 0.01], [-0.04, 0.27, 0.1], 'fabric'); for (let i = 0; i < 5; i++) box(k, [0.01, 0.2, 0.012], [-0.16 + i * 0.06, 0.27, 0.104], 'wood_dark', { detail: true });
      box(k, [0.3, 0.05, 0.01], [-0.04, 0.1, 0.101], 'light_warm'); box(k, [0.002, 0.04, 0.003], [0.01, 0.1, 0.107], 'paint_red', { detail: true });
      for (const x of [0.16, 0.16, -0.16]) cyl(k, 0.025, 0.025, 0.025, [x, x > 0 ? 0.22 : 0.05, 0.11], 'bakelite', { rot: [PI / 2, 0, 0], seg: 12 });
      cyl(k, 0.025, 0.025, 0.025, [0.16, 0.1, 0.11], 'bakelite', { rot: [PI / 2, 0, 0], seg: 12 });
      k.collide({ type: 'box', min: [-0.23, 0, -0.1], max: [0.23, 0.5, 0.1] });
    },
  },
  microphone: {
    title: 'Desk microphone', desc: 'Chrome broadcast microphone: weighted round base, stand, sprung yoke and a ribbed capsule with grille, cable to the base.', use: 'Announcer booths, observation rooms, the overseer\'s desk.', collision: 'none',
    build(k) {
      cyl(k, 0.09, 0.1, 0.03, [0, 0.015, 0], 'metal_dark', { seg: 20 }); cyl(k, 0.012, 0.012, 0.25, [0, 0.15, 0], 'metal_steel', { seg: 8 });
      torus(k, 0.06, 0.008, [0, 0.33, 0], 'metal_steel', { seg: 16, tseg: 4, arc: PI, rot: [0, 0, PI] });
      lathe(k, [[0.001, -0.07], [0.04, -0.065], [0.05, -0.03], [0.05, 0.03], [0.04, 0.065], [0.001, 0.07]], [0, 0.33, 0], 'metal_steel', { rot: [PI / 2, 0, 0], seg: 16 });
      for (let i = 0; i < 6; i++) torus(k, 0.051, 0.003, [0, 0.33, -0.05 + i * 0.02], 'metal_dark', { seg: 16, tseg: 3, detail: true });
      tube(k, [[0, 0.03, -0.09], [0.05, 0.01, -0.2], [0.15, 0.005, -0.3]], 0.006, 'rubber', { seg: 4 });
    },
  },
  paper_documents: {
    title: 'Paper documents', desc: 'A loose spill of typed reports, folders with tabs, a stapled memo and a curled sheet, 1 m across.', use: 'Scatter on desks and floors.', collision: 'none',
    build(k) {
      for (let i = 0; i < 14; i++) { const a = i * 2.39, r = 0.08 + (i % 5) * 0.08; box(k, [0.21, 0.002, 0.297], [Math.cos(a) * r, 0.002 + i * 0.0015, Math.sin(a) * r], i % 4 ? 'paper' : 'paint_cream', { rot: [0, a * 1.7, 0] }); }
      for (let i = 0; i < 3; i++) { box(k, [0.24, 0.006, 0.31], [-0.25 + i * 0.12, 0.03 + i * 0.006, 0.2], ['paint_cream', 'paint_blue', 'paint_red'][i], { rot: [0, 0.3 * i, 0] }); box(k, [0.06, 0.006, 0.02], [-0.25 + i * 0.12 + 0.05, 0.03 + i * 0.006, 0.37], ['paint_cream', 'paint_blue', 'paint_red'][i], { rot: [0, 0.3 * i, 0], detail: true }); }
      cyl(k, 0.04, 0.04, 0.21, [0.3, 0.04, -0.2], 'paper', { rot: [0, 0.4, PI / 2], seg: 10, open: true, thetaLength: PI * 1.5 });
    },
  },
  clipboard: {
    title: 'Clipboard', desc: 'Hardboard clipboard with a steel spring clip, a test checklist sheet and a pencil on a string.', use: 'Hung on hooks beside test equipment, on desks.', collision: 'none',
    build(k) {
      box(k, [0.23, 0.32, 0.005], [0, 0.16, 0], 'wood', { r: 0.002 }); box(k, [0.21, 0.28, 0.002], [0, 0.145, 0.004], 'paper');
      for (let i = 0; i < 9; i++) { box(k, [0.012, 0.012, 0.001], [-0.085, 0.25 - i * 0.026, 0.0055], 'plastic_dark', { detail: true }); box(k, [0.1 + (i % 3) * 0.02, 0.004, 0.001], [0.0, 0.25 - i * 0.026, 0.0055], 'plastic_dark', { detail: true }); }
      box(k, [0.1, 0.03, 0.015], [0, 0.31, 0.008], 'metal_steel', { r: 0.005 }); torus(k, 0.012, 0.003, [0, 0.33, 0.01], 'metal_steel', { seg: 10, tseg: 3 });
      cyl(k, 0.004, 0.004, 0.16, [0.1, 0.15, 0.012], 'paint_yellow', { seg: 6 });
    },
  },
  shelf_unit: {
    title: 'Steel shelving unit', desc: '1.8 x 2 m bolted angle-iron shelving with five shelves stocked with binders, boxes, jars and a spare monitor.', use: 'Storerooms, labs, records rooms; fill corridors with rows.',
    build(k) {
      for (const x of [-0.88, 0.88]) for (const z of [-0.23, 0.23]) box(k, [0.04, 2.0, 0.04], [x, 1.0, z], 'paint_grey');
      for (let i = 0; i < 5; i++) { const y = 0.1 + i * 0.45; box(k, [1.8, 0.025, 0.5], [0, y, 0], 'paint_grey'); for (let x = -0.8; x <= 0.8; x += 0.4) bolts(k, [[x, y - 0.015, 0.25]], 0.006, 0.01, 'metal_steel'); }
      for (let i = 0; i < 9; i++) box(k, [0.06, 0.3, 0.25], [-0.8 + i * 0.065, 0.715, 0], ['paint_blue', 'paint_red', 'paint_green', 'paint_cream'][i % 4], { rot: [0, 0, i === 8 ? 0.3 : 0] });
      for (let i = 0; i < 3; i++) box(k, [0.4, 0.3, 0.35], [-0.5 + i * 0.5, 0.27, 0], 'paint_cream', { r: 0.01 });
      for (let i = 0; i < 5; i++) cyl(k, 0.06, 0.06, 0.15, [0.2 + i * 0.13, 0.69, 0.05], i % 2 ? 'glass_dirty' : 'glass', { seg: 10 });
      for (let i = 0; i < 4; i++) box(k, [0.35, 0.22, 0.3], [-0.6 + i * 0.42, 1.24, 0], i % 2 ? 'wood' : 'paint_cream', { r: 0.01 });
      box(k, [0.4, 0.3, 0.35], [0.5, 1.68, 0], 'plastic_white', { r: 0.02 }); box(k, [0.3, 0.22, 0.01], [0.5, 1.69, 0.18], 'screen_off', { detail: true });
      k.collide({ type: 'box', min: [-0.9, 0, -0.25], max: [0.9, 2.0, 0.25] });
    },
  },
  old_computer: {
    title: 'Mainframe cabinet', desc: 'A 2 m tall tape-drive computer cabinet: two reel-to-reel tape decks behind glass (reels turn, animated), rows of indicator lamps, toggle switches and a vented lower panel.', use: 'Computer rooms, records vaults, control rooms; line several up.',
    build(k) {
      box(k, [1.0, 2.0, 0.7], [0, 1.0, 0], 'paint_cream', { r: 0.02 }); box(k, [0.9, 0.7, 0.02], [0, 1.45, 0.36], 'metal_dark');
      box(k, [0.9, 0.7, 0.01], [0, 1.45, 0.375], 'glass');
      [['reel_a', -0.22], ['reel_b', 0.22]].forEach(([n, x]) => { k.node(n, [x, 1.5, 0.37]); cyl(k, 0.16, 0.16, 0.02, [0, 0, 0], 'metal_steel', { rot: [PI / 2, 0, 0], seg: 20 }); cyl(k, 0.11, 0.11, 0.022, [0, 0, 0], 'rubber', { rot: [PI / 2, 0, 0], seg: 18 }); for (let i = 0; i < 3; i++) box(k, [0.02, 0.12, 0.024], [0, 0, 0], 'metal_dark', { rot: [0, 0, i * PI / 3] }); k.at('root'); });
      for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) sphere(k, 0.012, [-0.39 + c * 0.07, 0.98 - r * 0.06, 0.355], (r * 5 + c * 3) % 7 < 3 ? 'light_amber' : (r + c) % 5 ? 'light_dead' : 'light_red', { seg: 6, rings: 4, detail: r > 1 });
      for (let c = 0; c < 10; c++) { box(k, [0.02, 0.03, 0.02], [-0.32 + c * 0.07, 0.72, 0.36], 'metal_dark'); box(k, [0.008, 0.04, 0.008], [-0.32 + c * 0.07, 0.75, 0.375], 'metal_steel', { rot: [c % 2 ? 0.4 : -0.4, 0, 0], detail: true }); }
      grille(k, 0.8, 0.45, 0, 12, 0.02, 'metal_dark', { pos: [0, 0.32, 0.355] });
      k.collide({ type: 'box', min: [-0.5, 0, -0.35], max: [0.5, 2.0, 0.36] });
      return { animations: [clip('run', [spin('reel_a', 'z', 0.5), spin('reel_b', 'z', 0.5)])] };
    },
  },
  recording_equipment: {
    title: 'Reel-to-reel recorder', desc: 'Portable tape recorder in a leather-cornered case with lid open: two reels (turning, animated), tape path over heads, VU meters, piano keys and a headphone set.', use: 'Desks in labs and observation rooms; the source of old test recordings.', collision: 'none',
    build(k) {
      box(k, [0.45, 0.14, 0.36], [0, 0.07, 0], 'leather', { r: 0.01 }); box(k, [0.43, 0.01, 0.34], [0, 0.145, 0], 'metal_steel');
      box(k, [0.45, 0.36, 0.04], [0, 0.32, -0.2], 'leather', { rot: [-0.25, 0, 0], r: 0.01 });
      [['reel_l', -0.12], ['reel_r', 0.12]].forEach(([n, x]) => { k.node(n, [x, 0.16, -0.05]); cyl(k, 0.09, 0.09, 0.008, [0, 0, 0], 'plastic_dark', { seg: 18 }); cyl(k, 0.055, 0.055, 0.01, [0, 0, 0], 'paint_red', { seg: 14 }); for (let i = 0; i < 3; i++) cyl(k, 0.018, 0.018, 0.011, [Math.cos(i * 2.1) * 0.06, 0, Math.sin(i * 2.1) * 0.06], 'metal_steel', { seg: 6, detail: true }); k.at('root'); });
      box(k, [0.22, 0.004, 0.006], [0, 0.155, 0.05], 'paint_red'); box(k, [0.06, 0.02, 0.03], [0, 0.16, 0.06], 'metal_dark');
      for (const x of [-0.12, 0.12]) { box(k, [0.08, 0.04, 0.01], [x, 0.16, 0.14], 'paint_cream'); box(k, [0.002, 0.03, 0.002], [x + 0.01, 0.165, 0.146], 'plastic_dark', { rot: [0, 0, 0.4], detail: true }); }
      for (let i = 0; i < 6; i++) box(k, [0.03, 0.015, 0.05], [-0.1 + i * 0.04, 0.15, 0.17], i === 2 ? 'paint_red' : 'plastic_white', { detail: true });
      torus(k, 0.08, 0.008, [0.3, 0.06, 0.1], 'plastic_dark', { arc: PI, seg: 12, tseg: 4, rot: [0, 0.3, 0] });
      return { animations: [clip('play', [spin('reel_l', 'y', 0.4), spin('reel_r', 'y', 0.4)])] };
    },
  },
  speaker: {
    title: 'Wall speaker', desc: 'Public-address speaker: horn-shaped steel housing with mounting bracket, protective mesh and a cable gland.', use: 'High on walls and pillars: where the facility voice comes from.', collision: 'none',
    build(k) {
      box(k, [0.1, 0.25, 0.05], [0, 0, 0.025], 'metal_dark'); box(k, [0.05, 0.05, 0.2], [0, 0, 0.12], 'metal_dark');
      lathe(k, [[0.06, 0], [0.08, 0.08], [0.14, 0.2], [0.18, 0.26], [0.17, 0.27]], [0, -0.04, 0.22], 'paint_grey', { rot: [PI / 2, 0, 0], seg: 18, both: true });
      cyl(k, 0.1, 0.1, 0.12, [0, -0.04, 0.17], 'paint_grey', { rot: [PI / 2, 0, 0], seg: 14 });
      grille(k, 0.24, 0.24, 0, 8, 0.008, 'metal_dark', { pos: [0, -0.04, 0.48] });
      pipe(k, [0, -0.04, 0.11], [0, -0.3, 0.11], 0.012, 'rubber', { seg: 5 });
    },
  },
  wall_poster: {
    title: 'Wall posters (set of three)', desc: 'Three original period posters on the wall plane, slightly curled and torn: a safety poster with a stick-figure hazard pictogram, a "WORK SAFE" lettered notice, and a faded staff-bulletin grid.', use: 'Office and corridor walls.', collision: 'none', grime: 0.7,
    build(k) {
      box(k, [0.6, 0.85, 0.004], [-0.8, 1.5, 0.002], 'paint_cream');
      box(k, [0.5, 0.06, 0.005], [-0.8, 1.83, 0.004], 'paint_red'); extrude(k, [[-0.18, -0.15], [0.18, -0.15], [0, 0.17]], 0.004, [-0.8, 1.52, 0.004], 'hazard');
      box(k, [0.04, 0.12, 0.004], [-0.8, 1.5, 0.009], 'hazard_black'); box(k, [0.04, 0.04, 0.004], [-0.8, 1.41, 0.009], 'hazard_black');
      for (let i = 0; i < 4; i++) box(k, [0.4, 0.015, 0.004], [-0.8, 1.25 - i * 0.04, 0.004], 'plastic_dark', { detail: true });
      box(k, [0.6, 0.85, 0.004], [0, 1.5, 0.002], 'paper'); text(k, 'WORK', 0.016, [0, 1.75, 0.006], 'paint_blue'); text(k, 'SAFE', 0.016, [0, 1.6, 0.006], 'paint_blue');
      sphere(k, 0.12, [0, 1.35, 0.004], 'paint_yellow', { seg: 16, rings: 6, scl: [1, 1, 0.05] }); box(k, [0.08, 0.015, 0.004], [0, 1.31, 0.012], 'plastic_dark'); for (const s of [-1, 1]) box(k, [0.015, 0.03, 0.004], [s * 0.04, 1.38, 0.012], 'plastic_dark');
      box(k, [0.6, 0.85, 0.004], [0.8, 1.5, 0.002], 'paint_offwhite', { rot: [0, 0, 0.03] }); for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) box(k, [0.15, 0.1, 0.004], [0.62 + c * 0.18, 1.78 - r * 0.12, 0.005], (r + c) % 3 ? 'paper' : 'paint_cream', { detail: true });
      extrude(k, [[0, 0], [0.12, 0], [0, 0.18]], 0.003, [1.04, 1.09, 0.004], 'paint_offwhite', { detail: true });
      for (const x of [-1.05, -0.55, -0.25, 0.25, 0.55, 1.05]) cyl(k, 0.008, 0.008, 0.01, [x, 1.9, 0.008], 'paint_red', { rot: [PI / 2, 0, 0], seg: 6, detail: true });
    },
  },
  wall_clock: {
    title: 'Wall clock', desc: '0.35 m institutional wall clock: steel bezel, numbered dial, hour and minute hands and a sweeping red second hand (animated).', use: 'Offices, test-room control booths.', collision: 'none',
    build(k) {
      cyl(k, 0.18, 0.18, 0.05, [0, 0, 0.025], 'metal_steel', { rot: [PI / 2, 0, 0], seg: 28 });
      cyl(k, 0.165, 0.165, 0.052, [0, 0, 0.026], 'paint_offwhite', { rot: [PI / 2, 0, 0], seg: 28 });
      for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; box(k, [0.008, i % 3 ? 0.02 : 0.035, 0.002], [Math.sin(a) * 0.14, Math.cos(a) * 0.14, 0.053], 'plastic_dark', { rot: [0, 0, -a] }); }
      box(k, [0.012, 0.08, 0.002], [0.02, 0.03, 0.055], 'plastic_dark', { rot: [0, 0, -0.6] }); box(k, [0.008, 0.12, 0.002], [-0.04, 0.04, 0.057], 'plastic_dark', { rot: [0, 0, 0.9] });
      k.node('second', [0, 0, 0.059]); box(k, [0.003, 0.14, 0.002], [0, 0.05, 0], 'paint_red'); cyl(k, 0.01, 0.01, 0.004, [0, 0, 0], 'paint_red', { rot: [PI / 2, 0, 0], seg: 8 });
      k.at('root'); cyl(k, 0.17, 0.17, 0.01, [0, 0, 0.06], 'glass', { rot: [PI / 2, 0, 0], seg: 28 });
      return { animations: [clip('tick', [spin('second', 'z', -1 / 60, { duration: 60 })])] };
    },
  },
  filing_boxes: {
    title: 'Archive box stack', desc: 'Stack of seven cardboard archive boxes with lids, handle holes and labels, one lid off and spilling folders.', use: 'Records rooms, corridors, under desks.',
    build(k) {
      const B = [[0, 0.15, 0, 0], [0.42, 0.15, 0.02, 0.1], [-0.42, 0.15, -0.03, -0.05], [0.02, 0.45, 0, 0.05], [0.4, 0.45, 0, -0.08], [-0.4, 0.45, 0.03, 0.02], [0.1, 0.75, 0.02, 0.2]];
      B.forEach(([x, y, z, r], i) => { box(k, [0.4, 0.3, 0.32], [x, y, z], 'paint_cream', { rot: [0, r, 0], r: 0.005 }); if (i !== 6) box(k, [0.41, 0.06, 0.33], [x, y + 0.13, z], 'paint_cream', { rot: [0, r, 0] }); box(k, [0.1, 0.03, 0.005], [x, y + 0.06, z + 0.161], 'plastic_dark', { detail: true }); box(k, [0.15, 0.08, 0.004], [x, y - 0.03, z + 0.162], 'paper', { detail: true }); });
      box(k, [0.41, 0.06, 0.33], [0.6, 0.03, 0.4], 'paint_cream', { rot: [0, 0.6, 0] });
      for (let i = 0; i < 4; i++) box(k, [0.24, 0.01, 0.31], [0.15 + i * 0.03, 0.91 + i * 0.012, 0.02], i % 2 ? 'paper' : 'paint_blue', { rot: [0.1, 0.2 + i * 0.1, 0] });
      k.collide({ type: 'box', min: [-0.62, 0, -0.2], max: [0.62, 0.9, 0.2] });
    },
  },
  storage_container: {
    title: 'Steel storage crate', desc: 'Ribbed steel storage crate 1.2 m with corner castings, stencilled number, hinged lid with latches and forklift slots.', use: 'Storerooms, freight halls, cover in large rooms; stack them.',
    build(k) {
      box(k, [1.2, 0.8, 0.8], [0, 0.48, 0], 'paint_blue', { r: 0.01 });
      for (let x = -0.45; x <= 0.45; x += 0.15) for (const s of [-1, 1]) box(k, [0.04, 0.7, 0.02], [x, 0.48, s * 0.41], 'paint_blue', { detail: true });
      for (const x of [-0.57, 0.57]) for (const z of [-0.37, 0.37]) for (const y of [0.1, 0.86]) box(k, [0.08, 0.08, 0.08], [x, y, z], 'metal_dark');
      box(k, [1.2, 0.08, 0.8], [0, 0.04, 0], 'metal_dark'); for (const x of [-0.3, 0.3]) box(k, [0.2, 0.06, 0.82], [x, 0.04, 0], 'rubber');
      box(k, [1.22, 0.04, 0.82], [0, 0.9, 0], 'paint_blue'); for (const x of [-0.35, 0.35]) box(k, [0.06, 0.1, 0.03], [x, 0.86, 0.42], 'metal_steel');
      text(k, '27', 0.025, [0, 0.55, 0.415], 'paint_offwhite');
      k.collide({ type: 'box', min: [-0.61, 0, -0.41], max: [0.61, 0.92, 0.41] });
    },
  },
};

const laboratory_equipment = {
  lab_table: {
    title: 'Laboratory bench', desc: '2.4 m lab bench: black resin top with raised lip, steel frame and cupboards, a reagent shelf, sink with gooseneck tap, gas tap, and glassware (flasks, beakers, test tube rack).', use: 'Labs, testing prep rooms.',
    build(k) {
      box(k, [2.4, 0.04, 0.8], [0, 0.9, 0], 'plastic_dark'); box(k, [2.4, 0.86, 0.75], [0, 0.45, -0.02], 'paint_cream', { r: 0.01 });
      for (let i = 0; i < 4; i++) { box(k, [0.56, 0.7, 0.02], [-0.9 + i * 0.6, 0.45, 0.36], 'paint_cream'); box(k, [0.02, 0.1, 0.02], [-0.66 + i * 0.6, 0.6, 0.38], 'metal_steel', { detail: true }); }
      box(k, [0.5, 0.02, 0.4], [-0.6, 0.91, 0.05], 'metal_steel'); box(k, [0.44, 0.15, 0.34], [-0.6, 0.84, 0.05], 'metal_steel');
      tube(k, [[-0.6, 0.92, -0.25], [-0.6, 1.25, -0.25], [-0.6, 1.3, -0.05], [-0.6, 1.2, 0.02]], 0.012, 'metal_steel', { seg: 6 });
      for (const x of [-1.05, 1.05]) for (const z of [-0.3]) box(k, [0.04, 0.7, 0.04], [x, 1.25, z], 'metal_steel'); box(k, [2.2, 0.02, 0.25], [0, 1.4, -0.3], 'metal_steel');
      for (let i = 0; i < 8; i++) cyl(k, 0.035, 0.035, 0.12, [-0.9 + i * 0.25, 1.47, -0.3], i % 3 ? 'glass_dirty' : 'paint_cream', { seg: 10 });
      lathe(k, [[0.001, 0], [0.08, 0.01], [0.08, 0.06], [0.025, 0.16], [0.025, 0.22]], [0.3, 0.92, 0.05], 'glass', { seg: 12 }); cyl(k, 0.07, 0.07, 0.04, [0.3, 0.95, 0.05], 'light_green', { seg: 10 });
      cyl(k, 0.05, 0.05, 0.12, [0.55, 0.98, 0.1], 'glass', { seg: 12, open: true }); cyl(k, 0.045, 0.045, 0.06, [0.55, 0.95, 0.1], 'gel_orange', { seg: 10 });
      box(k, [0.25, 0.08, 0.08], [0.9, 0.96, 0.1], 'wood'); for (let i = 0; i < 6; i++) cyl(k, 0.01, 0.01, 0.14, [0.8 + i * 0.04, 1.0, 0.1], 'glass', { seg: 6, detail: true });
      cyl(k, 0.02, 0.02, 0.08, [1.0, 0.96, -0.25], 'brass', { seg: 6 }); box(k, [0.04, 0.01, 0.01], [1.0, 1.0, -0.23], 'paint_red', { detail: true });
      k.collide({ type: 'box', min: [-1.2, 0, -0.4], max: [1.2, 0.92, 0.4] });
    },
  },
  fume_hood: {
    title: 'Fume hood', desc: 'Laboratory fume hood 1.5 m: steel cabinet, sliding glass sash (raises and lowers, animated), interior lamp, airflow gauge and exhaust duct.', use: 'Chemistry and gel labs.',
    build(k) {
      box(k, [1.5, 0.9, 0.8], [0, 0.45, 0], 'paint_cream'); box(k, [1.5, 0.04, 0.85], [0, 0.92, 0.02], 'plastic_dark');
      for (const s of [-1, 1]) box(k, [0.08, 1.2, 0.8], [s * 0.71, 1.54, 0], 'paint_cream'); box(k, [1.5, 0.3, 0.8], [0, 2.29, 0], 'paint_cream'); box(k, [1.42, 1.2, 0.04], [0, 1.54, -0.38], 'paint_offwhite');
      box(k, [1.2, 0.04, 0.1], [0, 2.12, -0.1], 'light_white'); pipe(k, [0, 2.44, 0], [0, 3.2, 0], 0.15, 'metal_galv');
      cyl(k, 0.05, 0.05, 0.02, [0.55, 2.29, 0.41], 'paint_offwhite', { rot: [PI / 2, 0, 0], seg: 12 });
      k.node('sash', [0, 1.7, 0.36]); box(k, [1.36, 0.8, 0.02], [0, 0, 0], 'glass'); box(k, [1.36, 0.05, 0.04], [0, -0.4, 0.01], 'metal_steel'); for (const s of [-1, 1]) box(k, [0.03, 0.8, 0.03], [s * 0.67, 0, 0], 'metal_steel');
      k.at('root'); k.collide({ type: 'box', min: [-0.75, 0, -0.4], max: [0.75, 2.44, 0.4] });
      return { animations: [clip('sash', [slide('sash', [0, 1.7, 0.36], [0, 1.25, 0.36], 6)])] };
    },
  },
  specimen_tank: {
    title: 'Specimen tank', desc: 'Upright glass specimen cylinder 2 m tall filled with cloudy green fluid, bubbles rising, brass end caps, feed hoses and a status panel.', use: 'Research labs, the founders\' wing, eerie corridors.',
    build(k) {
      cyl(k, 0.55, 0.6, 0.3, [0, 0.15, 0], 'brass', { seg: 22 }); cyl(k, 0.6, 0.55, 0.3, [0, 2.15, 0], 'brass', { seg: 22 });
      cyl(k, 0.48, 0.48, 1.7, [0, 1.15, 0], 'glass', { seg: 22, open: true }); cyl(k, 0.46, 0.46, 1.5, [0, 1.05, 0], 'screen', { seg: 18 });
      k.node('bubbles', [0, 0.4, 0]); for (let i = 0; i < 8; i++) sphere(k, 0.03 + (i % 3) * 0.01, [Math.cos(i * 2.2) * 0.25, i * 0.18, Math.sin(i * 2.2) * 0.25], 'glass', { seg: 6, rings: 4 }); k.at('root');
      for (const a of [0.3, 1.2]) tube(k, [[Math.cos(a) * 0.55, 2.3, Math.sin(a) * 0.55], [Math.cos(a) * 0.8, 2.6, Math.sin(a) * 0.8], [Math.cos(a) * 0.9, 3.2, Math.sin(a) * 0.9]], 0.04, 'rubber', { seg: 6 });
      box(k, [0.3, 0.2, 0.06], [0, 0.6, 0.6], 'metal_dark'); for (let i = 0; i < 3; i++) sphere(k, 0.02, [-0.08 + i * 0.08, 0.62, 0.635], i ? 'light_green' : 'light_amber', { seg: 6, rings: 4 });
      k.collide({ type: 'cyl', r: 0.6, h: 2.3, pos: [0, 1.15, 0] });
      return { animations: [clip('bubble', [slide('bubbles', [0, 0.4, 0], [0, 0.65, 0], 2)])] };
    },
  },
};

const testing_equipment = {
  test_console: {
    title: 'Test observation console', desc: 'Long sloped control console: three CRT bays, rows of buttons and dials, a microphone gooseneck, a big red abort button under a flip cover, and a logbook.', use: 'Observation rooms looking down into test chambers.',
    interactive: 'Works as a switch with the game\'s switch op (the abort button).',
    build(k) {
      box(k, [2.6, 0.75, 0.7], [0, 0.375, 0], 'paint_grey'); box(k, [2.6, 0.06, 0.65], [0, 0.85, 0.02], 'paint_grey', { rot: [-0.45, 0, 0] });
      box(k, [2.6, 0.45, 0.35], [0, 1.1, -0.25], 'paint_grey');
      for (const x of [-0.85, 0, 0.85]) { box(k, [0.6, 0.38, 0.05], [x, 1.12, -0.06], 'plastic_dark'); box(k, [0.5, 0.3, 0.02], [x, 1.12, -0.03], 'screen'); }
      for (let r = 0; r < 2; r++) for (let c = 0; c < 18; c++) cyl(k, 0.018, 0.018, 0.02, [-1.1 + c * 0.13, 0.84 - r * 0.06, 0.08 + r * 0.12], (c + r) % 4 ? 'plastic_white' : 'paint_blue', { rot: [-0.45 + PI / 2, 0, 0], seg: 8, detail: true });
      for (let c = 0; c < 6; c++) cyl(k, 0.035, 0.035, 0.03, [-1.0 + c * 0.25, 0.95, -0.1], 'bakelite', { rot: [-0.45 + PI / 2, 0, 0], seg: 10, detail: true });
      cyl(k, 0.07, 0.07, 0.03, [1.05, 0.8, 0.22], 'paint_red', { rot: [-0.45 + PI / 2, 0, 0], seg: 14 }); box(k, [0.18, 0.12, 0.003], [1.05, 0.87, 0.12], 'glass', { rot: [-1.3, 0, 0] });
      tube(k, [[0.4, 0.9, 0.05], [0.42, 1.1, 0.1], [0.4, 1.25, 0.25]], 0.008, 'metal_steel', { seg: 5 }); cyl(k, 0.025, 0.03, 0.08, [0.4, 1.27, 0.28], 'metal_dark', { rot: [1.0, 0, 0], seg: 10 });
      box(k, [0.3, 0.03, 0.22], [-0.5, 0.83, 0.2], 'paint_red', { rot: [-0.45, 0, 0.05] }); box(k, [0.28, 0.01, 0.2], [-0.5, 0.85, 0.2], 'paper', { rot: [-0.45, 0, 0.05], detail: true });
      k.collide({ type: 'box', min: [-1.3, 0, -0.42], max: [1.3, 1.32, 0.36] });
    },
  },
  test_dummy_rig: {
    title: 'Impact test rig', desc: 'Old impact test stand: a gantry with a swinging pendulum weight (animated), a target plate with scuffed paint and a measuring scale.', use: 'Testing labs, backgrounds of old test rooms.',
    build(k) {
      for (const s of [-1, 1]) { box(k, [0.15, 2.6, 0.15], [s * 0.9, 1.3, 0], 'paint_yellow'); box(k, [0.5, 0.05, 0.5], [s * 0.9, 0.025, 0], 'metal_dark'); }
      box(k, [2.0, 0.15, 0.2], [0, 2.6, 0], 'paint_yellow');
      k.node('pendulum', [0, 2.5, 0]); pipe(k, [0, 0, 0], [0, -1.6, 0], 0.02, 'metal_steel', { seg: 6 }); sphere(k, 0.22, [0, -1.75, 0], 'metal_dark', { seg: 16, rings: 10 }); k.at('root');
      box(k, [0.6, 0.9, 0.05], [0, 0.75, -1.2], 'paint_grey'); for (let i = 0; i < 9; i++) box(k, [i % 2 ? 0.1 : 0.2, 0.01, 0.01], [0.2, 0.4 + i * 0.1, -1.17], 'plastic_dark', { detail: true });
      k.collide({ type: 'box', min: [-1.0, 0, -0.1], max: [1.0, 2.7, 0.1] });
      return { animations: [clip('swing', [swing('pendulum', 'x', 0.7, 2.6)])] };
    },
  },
  measurement_station: {
    title: 'Measurement station', desc: 'Wheeled instrument trolley: oscilloscope with a green trace, a chart recorder whose paper scrolls (animated), signal generator and coiled probe leads.', use: 'Beside test elements, in labs and maintenance rooms.',
    build(k) {
      box(k, [0.9, 0.04, 0.6], [0, 0.8, 0], 'metal_steel'); box(k, [0.9, 0.04, 0.6], [0, 0.25, 0], 'metal_steel');
      for (const x of [-0.42, 0.42]) for (const z of [-0.27, 0.27]) { box(k, [0.03, 0.8, 0.03], [x, 0.45, z], 'metal_steel'); sphere(k, 0.04, [x, 0.04, z], 'rubber', { seg: 8, rings: 5 }); }
      box(k, [0.4, 0.3, 0.4], [-0.2, 0.97, 0], 'paint_blue', { r: 0.02 }); box(k, [0.2, 0.16, 0.01], [-0.26, 1.0, 0.205], 'screen'); tube(k, Array.from({ length: 9 }, (_, i) => [-0.34 + i * 0.03, 1.0 + Math.sin(i * 1.4) * 0.04, 0.212]), 0.003, 'light_green', { seg: 3, tseg: 30, detail: true });
      for (let i = 0; i < 4; i++) cyl(k, 0.015, 0.015, 0.02, [-0.07, 1.06 - i * 0.04, 0.205], 'plastic_dark', { rot: [PI / 2, 0, 0], seg: 8, detail: true });
      box(k, [0.35, 0.18, 0.35], [0.24, 0.91, 0], 'paint_cream', { r: 0.02 }); k.node('paper', [0.24, 1.0, 0.1]); cyl(k, 0.04, 0.04, 0.3, [0, 0, 0], 'paper', { rot: [0, 0, PI / 2], seg: 10 }); for (let i = 0; i < 4; i++) box(k, [0.002, 0.01, 0.06], [-0.1 + i * 0.07, 0.04, 0], 'paint_red', { rot: [0.3 * i, 0, 0], detail: true }); k.at('root');
      box(k, [0.6, 0.15, 0.4], [0, 0.35, 0], 'paint_grey', { r: 0.01 }); for (let i = 0; i < 5; i++) cyl(k, 0.02, 0.02, 0.02, [-0.2 + i * 0.1, 0.35, 0.205], i % 2 ? 'paint_red' : 'plastic_dark', { rot: [PI / 2, 0, 0], seg: 8 });
      tube(k, [[-0.1, 0.95, 0.2], [0.0, 0.7, 0.35], [0.2, 0.6, 0.4], [0.35, 0.45, 0.32]], 0.006, 'paint_red', { seg: 4 });
      k.collide({ type: 'box', min: [-0.45, 0, -0.3], max: [0.45, 1.12, 0.3] });
      return { animations: [clip('record', [spin('paper', 'x', 0.1)])] };
    },
  },
};

const signage = {
  sign_set: {
    title: 'Facility signs (set of six)', desc: 'Six original wall signs with raised block lettering on enamel plates: EXIT (lit), DANGER, TEST 04, LEVEL B2, NO ENTRY and a blank arrow plate.', use: 'Corridors, doors, test entrances (split by mesh, or place the whole board).', collision: 'none',
    build(k) {
      const S = [['EXIT', 'light_green', 'paint_offwhite', -1.5, 2.2], ['DANGER', 'paint_red', 'paint_offwhite', 0, 2.2], ['TEST 04', 'paint_offwhite', 'plastic_dark', 1.6, 2.2], ['LEVEL B2', 'paint_offwhite', 'paint_blue', -1.5, 1.6], ['NO ENTRY', 'paint_offwhite', 'paint_red', 0, 1.6]];
      for (const [t, bg, fg, x, y] of S) { const w = t.length * 6 * 0.018 + 0.12; box(k, [w, 0.22, 0.02], [x, y, 0.01], bg, { r: 0.008 }); text(k, t, 0.018, [x, y - 0.003, 0.022], fg); for (const s of [-1, 1]) cyl(k, 0.01, 0.01, 0.006, [x + s * (w / 2 - 0.03), y + 0.07, 0.022], 'metal_steel', { rot: [PI / 2, 0, 0], seg: 6, detail: true }); }
      box(k, [0.7, 0.22, 0.02], [1.6, 1.6, 0.01], 'paint_yellow', { r: 0.008 }); extrude(k, [[-0.25, -0.03], [0.12, -0.03], [0.12, -0.08], [0.25, 0], [0.12, 0.08], [0.12, 0.03], [-0.25, 0.03]], 0.008, [1.6, 1.6, 0.02], 'hazard_black');
      box(k, [0.6, 0.06, 0.06], [-1.5, 2.36, 0.03], 'metal_dark');
    },
  },
  hazard_sign_board: {
    title: 'Hazard warning board', desc: 'Free-standing warning board on a weighted base: diagonal hazard stripes, a triangular pictogram of a falling figure, and a flashing amber beacon on top (animated).', use: 'Edges of pits, broken floors, closed areas.',
    build(k) {
      box(k, [0.6, 0.06, 0.4], [0, 0.03, 0], 'rubber'); for (const s of [-1, 1]) box(k, [0.04, 1.3, 0.04], [s * 0.35, 0.68, 0], 'metal_steel');
      box(k, [0.9, 0.7, 0.02], [0, 1.0, 0], 'paint_offwhite');
      for (let i = 0; i < 9; i++) box(k, [0.06, 0.25, 0.022], [-0.4 + i * 0.1, 0.78, 0], i % 2 ? 'hazard_black' : 'hazard', { rot: [0, 0, 0.6] });
      extrude(k, [[-0.18, -0.15], [0.18, -0.15], [0, 0.16]], 0.006, [0, 1.15, 0.012], 'paint_red'); extrude(k, [[-0.14, -0.12], [0.14, -0.12], [0, 0.11]], 0.008, [0, 1.15, 0.013], 'paint_offwhite');
      sphere(k, 0.025, [0.02, 1.2, 0.022], 'plastic_dark', { seg: 8, rings: 5 }); box(k, [0.02, 0.07, 0.01], [0, 1.15, 0.022], 'plastic_dark', { rot: [0, 0, 0.5] }); box(k, [0.09, 0.012, 0.01], [-0.02, 1.07, 0.022], 'plastic_dark');
      cyl(k, 0.06, 0.07, 0.05, [0, 1.38, 0], 'plastic_dark', { seg: 12 });
      k.node('beacon', [0, 1.45, 0]); sphere(k, 0.07, [0, 0, 0], 'light_amber', { seg: 12, rings: 8 }); box(k, [0.1, 0.03, 0.03], [0, 0, 0.05], 'metal_steel', { detail: true });
      k.at('root'); k.collide({ type: 'box', min: [-0.45, 0, -0.2], max: [0.45, 1.52, 0.2] });
      return { animations: [clip('flash', [spin('beacon', 'y', 1)])] };
    },
  },
};

const observation_rooms = {
  observation_booth: {
    title: 'Observation booth', desc: 'Raised 4 x 3 m observation booth: concrete shell with a slanted 3-pane window, door, steel stairs up, interior test console, chair, filing cabinet and a ceiling lamp.', use: 'Overlooking test chambers and halls (stand it on the floor; its floor is at y = 2).',
    build(k) {
      for (const [x, z] of [[-1.9, -1.4], [1.9, -1.4], [-1.9, 1.4], [1.9, 1.4]]) box(k, [0.25, 2, 0.25], [x, 1, z], 'concrete');
      box(k, [4.2, 0.25, 3.2], [0, 2.1, 0], 'concrete'); box(k, [4.2, 0.25, 3.2], [0, 4.85, 0], 'concrete');
      box(k, [4.2, 2.5, 0.2], [0, 3.48, -1.5], 'concrete'); for (const s of [-1, 1]) box(k, [0.2, 2.5, 3.2], [s * 2.0, 3.48, 0], 'concrete');
      box(k, [4.0, 0.9, 0.2], [0, 2.68, 1.5], 'concrete');
      for (let i = 0; i < 3; i++) { box(k, [1.25, 1.55, 0.03], [-1.3 + i * 1.3, 3.9, 1.5], 'glass_dirty', { rot: [-0.18, 0, 0] }); }
      for (let i = 0; i < 4; i++) box(k, [0.06, 1.6, 0.08], [-1.95 + i * 1.3, 3.9, 1.5], 'metal_dark', { rot: [-0.18, 0, 0] });
      box(k, [0.9, 2.1, 0.05], [1.4, 3.27, -1.6], 'paint_grey'); box(k, [0.08, 0.15, 0.06], [1.05, 3.2, -1.65], 'metal_steel', { detail: true });
      for (let i = 0; i < 9; i++) box(k, [0.9, 0.04, 0.26], [1.4, 0.2 + i * 0.22, -1.75 - (8 - i) * 0.24], 'metal_galv');
      for (const x of [0.95, 1.85]) pipe(k, [x, 0.9, -3.8], [x, 2.9, -1.75], 0.025, 'paint_yellow', { seg: 6 });
      box(k, [2.4, 0.7, 0.55], [-0.4, 2.58, 1.05], 'paint_grey'); box(k, [2.4, 0.05, 0.5], [-0.4, 2.96, 1.05], 'paint_grey', { rot: [-0.4, 0, 0] });
      for (let i = 0; i < 3; i++) { box(k, [0.45, 0.32, 0.35], [-1.2 + i * 0.8, 3.15, 1.15], 'plastic_white', { r: 0.02 }); box(k, [0.36, 0.25, 0.01], [-1.2 + i * 0.8, 3.16, 1.32], 'screen'); }
      box(k, [0.48, 0.08, 0.46], [-0.4, 2.65, 0.4], 'leather'); box(k, [0.44, 0.5, 0.07], [-0.4, 2.95, 0.15], 'leather');
      box(k, [0.5, 1.35, 0.65], [-1.6, 2.9, -1.05], 'paint_grey');
      box(k, [1.2, 0.08, 0.3], [0, 4.68, 0], 'metal_dark'); box(k, [1.1, 0.03, 0.2], [0, 4.63, 0], 'light_white');
      k.collide({ type: 'box', min: [-2.1, 1.97, -1.6], max: [2.1, 2.22, 1.6] }); k.collide({ type: 'box', min: [-2.1, 2.2, -1.6], max: [2.1, 4.9, -1.4] });
      for (const s of [-1, 1]) k.collide({ type: 'box', min: [s * 2.0 - 0.1, 2.2, -1.6], max: [s * 2.0 + 0.1, 4.9, 1.6] });
      k.collide({ type: 'box', min: [-2.1, 2.2, 1.4], max: [2.1, 4.9, 1.6], note: 'window (glass is solid)' });
      k.collide({ type: 'box', min: [0.95, 0, -4.0], max: [1.85, 2.1, -1.6], note: 'stair ramp' });
    },
  },
};

const environmental_props = {
  debris_pile: {
    title: 'Debris pile', desc: 'Collapse rubble: broken concrete slabs with bent rebar, crumbled chunks, a snapped ceiling tile, a twisted pipe and dust.', use: 'Under broken ceilings, blocking doors, corners of ruined rooms.',
    build(k) {
      for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.2 + (i % 4) * 0.3; rock(k, 0.25 + (i % 3) * 0.15, [Math.cos(a) * r, 0.15, Math.sin(a) * r], i % 3 ? 'concrete' : 'concrete_dark', { seed: 140 + i, detail: 1, squash: [1.3, 0.6, 1], rough: 0.4 }); }
      box(k, [1.2, 0.15, 0.8], [0.3, 0.4, -0.2], 'concrete', { rot: [0.3, 0.4, 0.25] }); box(k, [0.9, 0.12, 0.7], [-0.5, 0.3, 0.4], 'concrete_dark', { rot: [-0.2, 1.2, 0.35] });
      for (let i = 0; i < 6; i++) tube(k, [[0.3 + i * 0.12, 0.45, -0.2], [0.4 + i * 0.15, 0.7 + (i % 2) * 0.2, -0.1], [0.6 + i * 0.1, 0.9, 0.1 * i]], 0.012, 'metal_rust', { seg: 4, tseg: 8, detail: true });
      box(k, [0.6, 0.02, 0.6], [-0.8, 0.12, -0.6], 'paint_offwhite', { rot: [0.2, 0.3, 0.1] });
      tube(k, [[-1.2, 0.1, 0.8], [-0.7, 0.25, 0.9], [-0.4, 0.15, 1.2]], 0.06, 'paint_green', { seg: 8 });
      k.collide({ type: 'box', min: [-1.0, 0, -0.9], max: [1.0, 0.55, 0.9] });
    },
  },
  vines_hanging: {
    title: 'Hanging overgrowth', desc: 'Curtain of hanging vines and roots, 3 m wide and up to 2.5 m long, with leaf clusters; hangs from y = 0 downward.', use: 'Ruined areas where the surface breaks through: ceilings, broken ducts, wall tops.', collision: 'none',
    build(k) {
      for (let i = 0; i < 14; i++) { const x = -1.5 + i * 0.22, L = 1.0 + ((i * 7) % 6) * 0.25; tube(k, [[x, 0, 0], [x + 0.05, -L * 0.3, 0.06], [x - 0.04, -L * 0.7, 0.02], [x + 0.02, -L, 0.05]], 0.012, 'wood_dark', { seg: 4, tseg: 10 }); for (let j = 0; j < 4; j++) sphere(k, 0.06, [x + (j % 2 ? 0.05 : -0.04), -L * (0.2 + j * 0.22), 0.05], 'fabric', { seg: 6, rings: 4, scl: [1.4, 0.6, 0.4], detail: j > 1 }); }
      box(k, [3.2, 0.12, 0.3], [0, 0.03, 0], 'dirt');
    },
  },
  puddle_leak: {
    title: 'Leak and puddle', desc: 'A drip from a cracked ceiling pipe stain into a shallow floor puddle with a rust ring and a fallen bucket.', use: 'Corridors and offices; under pipes.', collision: 'none',
    build(k) {
      const pts = []; for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2, r = 0.8 + 0.2 * Math.sin(a * 3) + 0.1 * Math.sin(a * 5); pts.push([Math.cos(a) * r, Math.sin(a) * r * 0.7]); }
      extrude(k, pts, 0.005, [0, 0.006, 0], 'water', { rot: [-PI / 2, 0, 0] }); extrude(k, pts.map(([x, y]) => [x * 1.08, y * 1.08]), 0.002, [0, 0.002, 0], 'metal_rust', { rot: [-PI / 2, 0, 0] });
      lathe(k, [[0.12, 0], [0.15, 0.3], [0.14, 0.3]], [0.9, 0.15, 0.3], 'metal_galv', { rot: [0, 0, PI / 2 - 0.1], seg: 14 });
      for (let i = 0; i < 3; i++) sphere(k, 0.02, [0, 0.4 + i * 0.6, 0], 'water', { seg: 6, rings: 4, scl: [1, 1.6, 1], detail: true });
    },
  },
};

export default { old_offices, laboratory_equipment, testing_equipment, signage, observation_rooms, environmental_props };
