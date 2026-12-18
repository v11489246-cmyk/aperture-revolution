import { createRequire } from 'node:module';
export const { chromium } = createRequire(import.meta.url)('playwright');
export const URL = process.env.URL || 'http://localhost:8080/';
export const sleep = (ms) => new Promise(r => setTimeout(r, ms));
export async function launch(extraArgs = []) {
  return chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', ...extraArgs] });
}
export async function client(browser, name, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 480, height: 300 }, permissions: opts.mic ? ['microphone'] : [] });
  const page = await ctx.newPage();
  page.errs = [];
  page.on('pageerror', (e) => page.errs.push('PAGEERROR ' + (e.stack || e.message)));
  page.on('console', (m) => { if (m.type() === 'error') page.errs.push('console: ' + m.text()); });
  // multi-client tests render on a CPU rasteriser: use the low tier unless a test asks otherwise
  await page.addInitScript(([n, q]) => { localStorage.setItem('sublevel.name', n); localStorage.setItem('sublevel.settings', JSON.stringify({ quality: q })); }, [name, opts.quality || process.env.QUALITY || 'low']);
  await page.goto(URL + (opts.query || ''));
  await page.waitForFunction(() => window.__game && window.__game.net.id && window.__game.account, null, { timeout: 30000 });
  await page.click('#desktop');
  page.name = name;
  return page;
}
export const g = (page, fn, arg) => page.evaluate(fn, arg);
export async function waitFor(page, fn, arg, timeout = 30000) { await page.waitForFunction(fn, arg, { timeout, polling: 200 }); }
export function check(cond, msg) { if (!cond) { console.log('FAIL:', msg); process.exitCode = 1; } else console.log('ok  :', msg); }
