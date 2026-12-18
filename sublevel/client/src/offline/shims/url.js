export const fileURLToPath = (u) => String(u).replace(/^file:\/\//, '').replace(/^[a-z]+:\/\/[^/]*/, '') || '/';
export default { fileURLToPath };
