// MO-1 measurement: long animation frames around the signature moments (drop, pick format, Convert, done, remove) with 12 MP files.
// Usage: node tests/perf2-loaf.mjs [cpuRate=1] [files=photo12mp.png,photo12mp.jpg] [to=JPG,PNG]   (preview on URL0). Prints JSON per phase.
import { chromium } from 'playwright-core';
const URL0 = process.env.URL0 || 'http://localhost:4321/';
const rate = Number(process.argv[2] || 1);
const files = (process.argv[3] || 'photo12mp.png,photo12mp.jpg').split(',');
const tos = (process.argv[4] || 'JPG,PNG').split(',');
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true }); const page = await ctx.newPage();
await page.addInitScript(() => {
  window.__loaf = []; window.__t = {};
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__loaf.push({ start: e.startTime, dur: e.duration, block: e.blockingDuration, js: Math.round(e.renderStart - e.startTime), layout: Math.round(e.startTime + e.duration - (e.styleAndLayoutStart || e.renderStart)), pre: Math.round(e.renderStart - e.startTime), scripts: e.scripts.map((s) => ({ f: s.sourceFunctionName || s.invoker, inv: s.invokerType, d: Math.round(s.duration), u: (s.sourceURL || '').split('/').pop() })) }); }).observe({ type: 'long-animation-frame', buffered: true });
  window.__mark = (k) => (window.__t[k] = performance.now());
});
await page.goto(URL0); await page.waitForFunction(() => window.__convyReady);
// warm the engine first (fast network): the audit measured with a hot engine
await page.setInputFiles('[data-testid=pick]', 'tests/fixtures/sample.png'); await page.locator('.stage .tpick').waitFor();
await page.waitForTimeout(6000);
await page.reload(); await page.waitForFunction(() => window.__convyReady);
const cdp = await ctx.newCDPSession(page); if (rate > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate });
await page.evaluate(() => { window.__loaf.length = 0; });
const mark = (k) => page.evaluate((k) => window.__mark(k), k);
await mark('drop');
await page.setInputFiles('[data-testid=pick]', files.map((f) => `tests/fixtures/${f}`));
await page.locator('.stage .tpick').waitFor(); await page.waitForTimeout(1500);
await mark('pick');
const chip = page.locator('.stage .tpick .chip', { hasText: new RegExp(`^${tos[0]}$`) });
await chip.click(); await page.waitForTimeout(1500);
await mark('convert');
await page.locator('#sg-act').click();
await mark('running');
await page.waitForFunction(() => /Save|Kaydet/.test(document.getElementById('sg-act')?.textContent || ''), null, { timeout: 120000 });
await page.waitForTimeout(1500);
await mark('done');
// remove the first row
const rm = page.locator('button', { hasText: /^Remove$|^Kaldır$/ }).first();
if (await rm.count()) { await rm.click().catch(() => {}); await page.waitForTimeout(800); }
await mark('end');
const MIN = Number(process.env.MINMS || 50);
const out = await page.evaluate((MIN) => {
  const t = window.__t, order = ['drop', 'pick', 'convert', 'running', 'done', 'end'], r = {};
  for (let i = 0; i < order.length - 1; i++) {
    const a = t[order[i]], b = t[order[i + 1]];
    r[order[i]] = window.__loaf.filter((f) => f.start >= a - 5 && f.start < b).map((f) => ({ at: Math.round(f.start - a), dur: Math.round(f.dur), block: Math.round(f.block), toRender: f.js, styleLayoutPaint: f.layout, scripts: f.scripts.filter((s) => s.d >= 8) })).filter((f) => f.dur >= MIN);
  }
  return r;
}, MIN);
for (const [k, v] of Object.entries(out)) console.log(k.padEnd(8), v.length ? JSON.stringify(v) : `no frame >=${MIN} ms`);
await browser.close();
