// Boots the real game server inside this page (offline / single-file build).
globalThis.process ||= { env: {}, on() {}, exit() {} };
Object.assign(globalThis.process.env, { QUIET: '1', ACCOUNTS_FILE: '/sublevel/accounts.json' });
globalThis.Buffer ||= { from: (s) => new TextEncoder().encode(String(s)) };
export async function startLocalServer() {
  await import('../../../server/index.js');
}
