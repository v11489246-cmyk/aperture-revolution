// Runs the end-to-end suites against a running server (npm start) at $URL (default http://localhost:8080/).
import { spawnSync } from 'node:child_process';
let failed = 0;
for (const f of ['accounts.mjs', 'smoke.mjs', 'hunt.mjs', 'modes.mjs', 'extra.mjs', 'shapeshift.mjs', 'computer.mjs']) {
  console.log(`\n=== ${f}`);
  const r = spawnSync(process.execPath, [new URL(f, import.meta.url).pathname], { stdio: 'inherit', env: process.env });
  if (r.status !== 0) failed++;
}
console.log(failed ? `\n${failed} suite(s) failed` : '\nall suites passed');
process.exit(failed ? 1 : 0);
