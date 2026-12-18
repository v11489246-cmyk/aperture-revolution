export const createServer = () => ({ listen: (port, cb) => { cb?.(); } });
export default { createServer };
