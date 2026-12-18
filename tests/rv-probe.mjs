// R1 probe: result scene with preview tile, measure overlap of .sg-meter children vs .pv.tile at widths x langs x themes; optional shots
import { chromium } from 'playwright-core';
const URL0 = process.env.URL0 || 'http://localhost:4321/';
const SHOT = process.env.SHOT || ''; const widths = (process.env.W || '1024,1280,1440,390').split(',').map(Number);
const b = await chromium.launch(); let bad = 0;
for (const lang of ['', 'tr/']) for (const w of widths) for (const scheme of (SHOT ? ['light', 'dark'] : ['light'])) {
  const ctx = await b.newContext({ viewport: { width: w, height: w < 600 ? 844 : 900 }, colorScheme: scheme }); const p = await ctx.newPage();
  await p.goto(URL0 + lang); await p.waitForFunction(() => window.__convyReady);
  await p.setInputFiles('[data-testid=pick]', 'tests/fixtures/photo12mp.jpg');
  await p.locator('.stage .tpick .chip', { hasText: /^PNG$/ }).click(); await p.locator('#sg-act').click();
  await p.locator('.pv.tile img.ok').waitFor({ timeout: 60000 }); await p.waitForTimeout(700);
  const fake = process.env.FAKE; // edge value e.g. "999.9"
  const m = await p.evaluate((fake) => {
    const main = document.querySelector('.sg-main'); const tile = main.querySelector('.pv.tile'); const met = main.querySelector('.sg-meter:not([inert])');
    if (fake) { const f = met.querySelector('.fig'); f.firstChild.textContent = fake; const fr = met.querySelector('.from'); fr.textContent = fr.textContent.replace(/[\d.,]+/, fake); }
    const T = tile.getBoundingClientRect(); const r = (e) => e.getBoundingClientRect();
    const hit = [...met.children, met.querySelector('.from')].filter(Boolean).map((e) => { const R = r(e); const ox = Math.min(R.right, T.right) - Math.max(R.left, T.left), oy = Math.min(R.bottom, T.bottom) - Math.max(R.top, T.top); return ox > 0 && oy > 0 ? Math.round(ox) : 0; });
    const M = r(main), MR = r(met); return { over: Math.max(...hit), tileL: Math.round(T.left), metR: Math.round(MR.right), out: Math.round(MR.right - M.right), sw: document.documentElement.scrollWidth, from: met.querySelector('.from')?.textContent };
  }, fake);
  const pass = m.over === 0 && m.out <= 0 && m.sw <= w; if (!pass) bad++;
  console.log(pass ? 'ok ' : 'BAD', lang || 'en/', w, scheme, JSON.stringify(m));
  if (SHOT) await p.screenshot({ path: `${SHOT}-${w}-${lang ? 'tr' : 'en'}-${scheme}.png`, fullPage: false });
  await ctx.close();
}
await b.close(); process.exit(bad ? 1 : 0);
