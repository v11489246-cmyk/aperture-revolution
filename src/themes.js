// Visual/audio identity of each facility area. A chamber picks a theme; the theme decides
// surface textures, fog, light colours, ambient particles, flicker and music mood.
export const THEMES = {
  clean: {
    label: 'Test Track', fog: [0x1b232a, 16, 52], sky: 0xe6eef4, ground: 0x93a5b1, hemi: 1.9,
    key: 0xfff2e0, keyI: 1.1, lamp: 0xdfe8ff, particles: null, flicker: 0, music: 'calm',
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
    label: 'Experimental Annex', fog: [0x0f1724, 14, 56], sky: 0xd8ecff, ground: 0x2e3f5a, hemi: 1.8,
    key: 0xcfe6ff, keyI: 1.1, lamp: 0xbfe2ff, particles: 'motes', flicker: 0, music: 'tense',
  },
  finale: {
    label: 'Directorate Core', fog: [0x120a0a, 12, 48], sky: 0xffd0c8, ground: 0x3a1a1a, hemi: 1.5,
    key: 0xff7a6a, keyI: 0.9, lamp: 0xff9080, particles: 'embers', flicker: 0.25, music: 'finale',
  },
};
export function theme(name) { return THEMES[name] || THEMES.clean; }
