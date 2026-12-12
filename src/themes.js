// Visual/audio identity of each facility area. A chamber picks a theme; the theme decides
// surface textures, fog, light colours, ambient particles, flicker and music mood.
export const THEMES = {
  clean: {
    label: 'Test Track', fog: [0x20282e, 22, 70], sky: 0xf2f6fa, ground: 0x7d8a93, hemi: 2.1,
    key: 0xf4f8ff, keyI: 1.3, lamp: 0xe8f0ff, particles: null, flicker: 0, music: 'calm',
  },
  old: {
    label: 'Old Testing Wing', fog: [0x2a2418, 12, 44], sky: 0xf2e2c0, ground: 0x6d6250, hemi: 1.6,
    key: 0xffd9a0, keyI: 0.9, lamp: 0xffd6a0, particles: 'dust', flicker: 0.15, music: 'nostalgic',
  },
  damaged: {
    label: 'Damaged Laboratories', fog: [0x1a1d1c, 10, 40], sky: 0xc9d4d0, ground: 0x4a5250, hemi: 1.45,
    key: 0xe8f0ff, keyI: 0.8, lamp: 0xcfe0ff, particles: 'dust', flicker: 0.35, music: 'uneasy',
  },
  maintenance: {
    label: 'Maintenance Tunnels', fog: [0x16130f, 8, 34], sky: 0xffcf96, ground: 0x3d342a, hemi: 1.35,
    key: 0xffb870, keyI: 0.7, lamp: 0xffb870, particles: 'steam', flicker: 0.2, music: 'industrial',
  },
  industrial: {
    label: 'Undercroft Works', fog: [0x1e130d, 12, 50], sky: 0xffb37a, ground: 0x3b2a20, hemi: 1.4,
    key: 0xff9e5c, keyI: 0.9, lamp: 0xffa060, particles: 'embers', flicker: 0.1, music: 'industrial',
  },
  experimental: {
    label: 'Experimental Annex', fog: [0x121a26, 18, 64], sky: 0xe4f1ff, ground: 0x34465f, hemi: 2.0,
    key: 0xcfe6ff, keyI: 1.1, lamp: 0xbfe2ff, particles: 'motes', flicker: 0, music: 'tense',
  },
  // the founders' wing, decades older than the Annex, far below it: cream paint, rust, terrazzo,
  // failing lights; it shudders and sheds ceiling (traps.js Crumble runs in every ruins chamber)
  ruins: {
    label: "Founders' Wing", fog: [0x231d14, 10, 42], sky: 0xf0dcb4, ground: 0x5a4c38, hemi: 1.5,
    key: 0xffcf8a, keyI: 0.85, lamp: 0xffc982, particles: 'dust', flicker: 0.4, music: 'nostalgic', crumble: true,
  },
  // the underworks: service levels, offices and test tracks between the Annex and the founders'
  // wing, abandoned for decades. Raw concrete, rust, water, dead strip lights, distant machinery
  deep: {
    label: 'The Underworks', fog: [0x1b2221, 9, 46], sky: 0xc4d0d0, ground: 0x3a4240, hemi: 1.6,
    key: 0xd8e4dc, keyI: 0.85, lamp: 0xd6f0e0, particles: 'dust', flicker: 0.5, music: 'uneasy',
  },
  // chapters 5-12, the abandoned area below the underworks (chapter_abandoned.js)
  flooded: { label: 'The Flooded Galleries', fog: [0x14222a, 9, 44], sky: 0xbcd8e4, ground: 0x2a3a40, hemi: 1.6, key: 0xc8e4f0, keyI: 0.85, lamp: 0xc8ecff, particles: 'dust', flicker: 0.4, music: 'uneasy' },
  cold: { label: 'Cold Storage', fog: [0x1c2630, 10, 48], sky: 0xe4f0ff, ground: 0x46525e, hemi: 1.75, key: 0xe8f4ff, keyI: 0.9, lamp: 0xe0f0ff, particles: 'dust', flicker: 0.3, music: 'uneasy' },
  foundry: { label: 'The Foundry', fog: [0x24170e, 9, 44], sky: 0xffcf9a, ground: 0x3e2a1c, hemi: 1.55, key: 0xffb870, keyI: 0.9, lamp: 0xffb070, particles: 'embers', flicker: 0.35, music: 'industrial' },
  overgrown: { label: 'The Overgrowth', fog: [0x16221a, 9, 44], sky: 0xcce8c0, ground: 0x2e3e2a, hemi: 1.6, key: 0xe0f0c8, keyI: 0.85, lamp: 0xd8f8c0, particles: 'dust', flicker: 0.4, music: 'nostalgic' },
  vaults: { label: 'The Records Vaults', fog: [0x221d14, 10, 46], sky: 0xf0dcb0, ground: 0x4a4030, hemi: 1.6, key: 0xffe0a8, keyI: 0.85, lamp: 0xffe4b0, particles: 'dust', flicker: 0.25, music: 'nostalgic' },
  generator: { label: 'The Generator Halls', fog: [0x101e22, 10, 48], sky: 0xb0f0f0, ground: 0x24383c, hemi: 1.6, key: 0xc0fff4, keyI: 0.9, lamp: 0x9ff8ff, particles: 'dust', flicker: 0.5, music: 'industrial' },
  sunken: { label: 'The Sunken Arena', fog: [0x0e1a26, 9, 44], sky: 0xa8c8e8, ground: 0x223040, hemi: 1.55, key: 0xb8d4f4, keyI: 0.8, lamp: 0xb0d8ff, particles: 'dust', flicker: 0.45, music: 'uneasy' },
  shaft: { label: 'The Great Shaft', fog: [0x1e2022, 12, 52], sky: 0xdcdcd4, ground: 0x404240, hemi: 1.7, key: 0xf0ece0, keyI: 0.95, lamp: 0xf0e8d8, particles: 'dust', flicker: 0.3, music: 'uneasy' },
  salt: { label: 'The Salt Mine', fog: [0x2a2422, 10, 50], sky: 0xf6ebe4, ground: 0x6e625a, hemi: 1.8, key: 0xfff0e2, keyI: 0.95, lamp: 0xffdcb8, particles: 'dust', flicker: 0.35, music: 'uneasy' },
  finale: {
    label: 'Directorate Core', fog: [0x120a0a, 12, 48], sky: 0xffd0c8, ground: 0x3a1a1a, hemi: 1.5,
    key: 0xff7a6a, keyI: 0.9, lamp: 0xff9080, particles: 'embers', flicker: 0.25, music: 'finale',
  },
};
// 3-6's arena: EVELYN's chamber, bright and warm (chapter 18 keeps the dark red 'finale' look)
THEMES.core = {
  label: 'Directorate Core', fog: [0x3a3630, 34, 100], sky: 0xfff6ea, ground: 0x9a948a, hemi: 2.4,
  key: 0xfff0d8, keyI: 1.35, lamp: 0xffe6b8, particles: 'motes', flicker: 0, music: 'finale',
};
// the final arena: every surface white and brightly lit, so any of it reads as an aperture surface
THEMES.arena = {
  label: 'The Core Chamber', fog: [0x8a9098, 40, 120], sky: 0xffffff, ground: 0xd8dce0, hemi: 2.4,
  key: 0xffffff, keyI: 1.4, lamp: 0xf4f8ff, particles: 'motes', flicker: 0, music: 'finale',
};
export function theme(name) { return THEMES[name] || THEMES.clean; }
