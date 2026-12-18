// Browser stand-ins for the handful of Node APIs the game server uses, so the
// exact same server code (server/index.js) can run inside the page for the
// single-file offline build. Storage goes to localStorage.
const LS = 'sublevel.fs:';
export const fs = {
  existsSync: (p) => localStorage.getItem(LS + p) != null,
  readFileSync: (p) => { const v = localStorage.getItem(LS + p); if (v == null) throw new Error('ENOENT ' + p); return v; },
  writeFileSync: (p, d) => localStorage.setItem(LS + p, String(d)),
  renameSync: (a, b) => { const v = localStorage.getItem(LS + a); if (v != null) { localStorage.setItem(LS + b, v); localStorage.removeItem(LS + a); } },
  mkdirSync: () => {}, statSync: () => ({ isDirectory: () => false }),
  createReadStream: () => ({ pipe: (res) => res.end?.() }),
};
export default fs;
