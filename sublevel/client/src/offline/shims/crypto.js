// Not for security: the offline server is single-machine. Deterministic hash
// (two cyrb53 lanes -> 32 hex chars) stands in for sha256.
function cyrb(str, seed) { let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed; for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0'); }
export const randomBytes = (n) => { const b = crypto.getRandomValues(new Uint8Array(n)); return { toString: () => [...b].map(x => x.toString(16).padStart(2, '0')).join('') }; };
export const createHash = () => { let s = ''; const h = { update: (x) => { s += x; return h; }, digest: () => cyrb(s, 1) + cyrb(s, 2) }; return h; };
export const timingSafeEqual = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
export default { randomBytes, createHash, timingSafeEqual };
