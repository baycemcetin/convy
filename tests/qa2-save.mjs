// QA2-2: with 3 files all converted, the stage's main Save must give the file whose name the stage shows. N runs x EN/TR.
// Usage: N=5 node tests/qa2-save.mjs [chromium|firefox|webkit]  (preview on :4321). Exit 1 on any mismatch.
import { launch, open } from './qa2-lib.mjs';
const name = process.argv[2] || 'chromium', N = +(process.env.N || 5), b = await launch(name); const R = [];
const files = [['sample.png', 'JPG'], ['sample.wav', 'MP3'], ['alpha.webp', 'JPG']]; // the image pick applies to both images (batch), so two picks cover three files
const picks = [files[0], files[1]];
for (const lang of ['en', 'tr']) for (let i = 0; i < N; i++) {
  const ctx = await b.newContext({ acceptDownloads: true }); const p = await open(ctx, lang);
  await p.setInputFiles('[data-testid=pick]', files.map(([f]) => 'tests/fixtures/' + f));
  for (let k = 0; k < picks.length; k++) {
    await p.locator('.stage .tpick').waitFor(); const c = p.locator('.stage .tpick .chip', { hasText: new RegExp(`^${picks[k][1]}$`) });
    if (await c.count()) await c.click(); else await p.locator('.stage .tpick select').selectOption(picks[k][1]);
    if (k < picks.length - 1) { await p.locator('[data-testid=sec]').click(); await p.waitForTimeout(300); }
  }
  await p.click('#sg-act');
  await p.waitForFunction((n) => document.querySelectorAll('[data-st=done]').length === n, files.length, { timeout: 120000 });
  await p.waitForTimeout(4000);
  const shown = (await p.locator('.stage .sg-name').first().innerText()).trim(), act = (await p.textContent('#sg-act')).trim();
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }).catch(() => null), p.click('#sg-act')]);
  R.push({ lang, i, shown, act, got: dl?.suggestedFilename() ?? null, ok: !!dl && shown.replace(/\s/g, '').includes(dl.suggestedFilename().replace(/\s/g, '')) });
  await ctx.close();
}
await b.close(); const bad = R.filter((r) => !r.ok);
console.log(JSON.stringify({ browser: name, runs: R.length, bad, sample: R.slice(0, 2).concat(R.slice(-1)) }, null, 1)); process.exit(bad.length ? 1 : 0);
