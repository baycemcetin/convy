// PF-3 measurement: how long "Convert" takes when the person presses it DWELL ms after dropping the file (cold engine cache, slow 4G + CPU 4x).
// Usage: node tests/perf2-convert.mjs <file> <TO> <dwellMs> [slow|fast] [bw=1] [nowarm]   (preview on URL0). Prints one JSON line.
// bw: the preview server sends engines uncompressed (Cloudflare sends brotli/gzip), so the throttle is scaled by raw/transfer (magick 2.9) to match the wire.
// nowarm: pretend Save-Data is on = the pre-PF-3 behaviour (A/B on one build).
import { chromium } from 'playwright-core';
const [file, to, dwell = '0', prof = 'slow', bw = '1', mode = ''] = process.argv.slice(2);
const URL0 = process.env.URL0 || 'http://localhost:4321/';
const browser = await chromium.launch();
const ctx = await browser.newContext({ acceptDownloads: true }); const page = await ctx.newPage();
if (mode === 'nowarm') await ctx.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }));
const cdp = await ctx.newCDPSession(page);
if (prof === 'slow') {
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: ((1.6 * 1024 * 1024) / 8) * Number(bw), uploadThroughput: (750 * 1024) / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
}
const engReq = []; page.on('response', (r) => { if (r.url().includes('/engines/')) engReq.push(r.url().split('/engines/')[1]); });
await page.goto(URL0); await page.waitForFunction(() => window.__convyReady);
const t0 = Date.now();
await page.setInputFiles('[data-testid=pick]', `tests/fixtures/${file}`);
await page.locator('.stage .tpick').waitFor();
const chip = page.locator('.stage .tpick .chip', { hasText: new RegExp(`^${to}$`) });
if (await chip.count()) await chip.click(); else await page.locator('.stage .tpick select').selectOption(to);
await page.waitForFunction(() => document.getElementById('sg-act')?.getAttribute('aria-disabled') !== 'true');
const pickedAt = Date.now() - t0;
await page.waitForTimeout(Math.max(0, Number(dwell) - pickedAt));
const beforeClick = engReq.length;
const t1 = Date.now();
await page.locator('#sg-act').click();
const done = page.locator('.stage .readout', { hasText: file.replace(/\.[^.]+$/, '.' + to.toLowerCase()) });
const failed = page.locator('.stage .sg-say .err');
await done.or(failed).first().waitFor({ timeout: 240000 });
const convertMs = Date.now() - t1;
console.log(JSON.stringify({ file, to, dwell, pickedAt, convertMs, failed: !!(await failed.count()), engReqBeforeClick: beforeClick, engReqTotal: engReq.length, engReq: [...new Set(engReq)].length }));
await browser.close();
