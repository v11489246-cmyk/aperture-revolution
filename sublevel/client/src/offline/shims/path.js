const norm = (p) => { const out = []; for (const s of p.split('/')) { if (!s || s === '.') continue; if (s === '..') out.pop(); else out.push(s); } return '/' + out.join('/'); };
export const dirname = (p) => p.replace(/\/[^/]*$/, '') || '/';
export const extname = (p) => (p.match(/\.[^./]*$/) || [''])[0];
export const resolve = (...a) => norm(a.reduce((acc, s) => (s.startsWith('/') ? s : acc + '/' + s), ''));
export const join = (...a) => norm(a.join('/'));
export default { dirname, extname, resolve, join };
