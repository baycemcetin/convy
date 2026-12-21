// QA tur 2 (birlesik dal 2026-12-17): sw | mobile | broken . Usage: node tests/qa2-round.mjs <sw|mobile|broken> [chromium|firefox|webkit]   (preview on :4321, serve.mjs = CF 307 emulation)
import { chromium, firefox, webkit, devices } from 'playwright-core';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pickTarget } from './qa2-lib.mjs';
const mode = process.argv[2], name = process.argv[3] || 'chromium', B = 'http://127.0.0.1:4321/';
const T = { chromium, firefox, webkit }[name]; let bad = 0;
const ok = (id, pass, note = '') => { if (!pass) bad++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${name} ${id}${note ? ' | ' + String(note).slice(0, 300) : ''}`); };
const act = (p) => p.evaluate(() => document.getElementById('sg-act')?.textContent?.trim());
const waitSave = (p, t = 90000) => p.waitForFunction(() => /^(Save|Kaydet)/.test(document.getElementById('sg-act')?.textContent?.trim() || ''), null, { timeout: t }).then(() => true, () => false);
async function ctxFor(opts = {}) { return T.launchPersistentContext(mkdtempSync(join(tmpdir(), 'qa2-' + name + '-')), { acceptDownloads: true, ...opts }); }
async function download(p) { const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), p.click('#sg-act')]); const b = await (await dl.createReadStream()).toArray(); return { n: dl.suggestedFilename(), len: Buffer.concat(b).length }; }

if (mode === 'sw') {
  const ctx = await ctxFor(); const p = await ctx.newPage(); const errs = [];
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 160))); p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  await p.goto(B); await p.waitForFunction(() => !!navigator.serviceWorker?.controller, null, { timeout: 30000 }).catch(() => p.reload());
  await p.waitForFunction(() => !!navigator.serviceWorker?.controller && window.__convyReady, null, { timeout: 30000 });
  ok('SW controlling', true);
  for (const [f, to] of [['sample.png', 'JPG'], ['sample.wav', 'MP3'], ['sample.md', 'DOCX'], ['sample.pdf', 'PNG']]) {
    await p.goto(B); await p.waitForFunction(() => window.__convyReady); const t0 = Date.now();
    await p.setInputFiles('[data-testid=pick]', `tests/fixtures/${f}`); await pickTarget(p, to);
    await p.waitForFunction(() => document.getElementById('sg-act')?.getAttribute('aria-disabled') !== 'true'); await p.click('#sg-act');
    const done = await waitSave(p); let d = {}; if (done) d = await download(p);
    ok(`SW ${f} -> ${to}`, done && d.len > 100, `${((Date.now() - t0) / 1000).toFixed(1)}s ${d.n} ${d.len}B`);
  }
  if (errs.length) console.log('console errors: ' + [...new Set(errs)].join(' || '));
  await ctx.close();
}

if (mode === 'mobile') {
  for (const lang of ['en', 'tr']) {
    const ctx = await T.launch().then((b) => b.newContext({ ...(name === 'firefox' ? {} : { isMobile: true }), hasTouch: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, acceptDownloads: true }));
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
    await p.goto(B + (lang === 'tr' ? 'tr/' : '')); await p.waitForFunction(() => window.__convyReady);
    const L = `${lang}390`; const sw = () => p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    await p.setInputFiles('[data-testid=pick]', ['tests/fixtures/sample.png', 'tests/fixtures/sample.wav']);
    await p.locator('.stage .tpick').waitFor();
    await p.locator('.stage .tpick .chip', { hasText: /^JPG$/ }).tap(); await p.waitForTimeout(1500);
    const nb = p.locator('[data-testid=sec]'); ok(`${L} next-file button visible`, await nb.isVisible(), await nb.textContent().catch(() => ''));
    await nb.tap(); await p.waitForTimeout(500);
    await p.locator('.stage .tpick .chip', { hasText: /^MP3$/ }).tap();
    await p.waitForFunction(() => document.getElementById('sg-act')?.getAttribute('aria-disabled') !== 'true'); await p.locator('#sg-act').tap();
    ok(`${L} convert both -> Save`, await waitSave(p, 120000), await act(p));
    await p.waitForFunction(() => [...document.querySelectorAll('[data-testid=item]')].every((r) => r.dataset.st === 'done'), null, { timeout: 60000 }).catch(() => {});
    const st = await p.evaluate(() => [...document.querySelectorAll('[data-testid=item]')].map((r) => r.dataset.st)); ok(`${L} rows done`, st.length === 2 && st.every((s) => s === 'done'), st);
    const d = await download(p).catch((e) => ({ n: String(e).slice(0, 60), len: 0 })); ok(`${L} save`, d.len > 100, `${d.n} ${d.len}B`);
    // convert to another format (file 1 stage -> PNG/WEBP)
    const ag = p.locator('[data-testid=sec]'); ok(`${L} Another format button`, await ag.count() === 1, await ag.textContent().catch(() => '')); await ag.tap().catch(() => {}); await p.waitForTimeout(600);
    const chips = await p.locator('.stage .tpick .chip').allTextContents(); const other = chips.find((c) => /^(PNG|WEBP|WAV|FLAC)$/.test(c.trim()));
    ok(`${L} re-pick other format available`, !!other, chips.join(','));
    if (other) { await p.locator('.stage .tpick .chip', { hasText: new RegExp(`^${other.trim()}$`) }).tap(); await p.waitForTimeout(500); const a = await act(p); ok(`${L} act after re-pick`, !/disabled/.test(a), a);
      await p.locator('#sg-act').tap().catch(() => {}); ok(`${L} second convert -> Save`, await waitSave(p, 90000), await act(p)); }
    const [a, b] = await sw(); ok(`${L} no h-overflow`, a <= b, `${a}/${b}`);
    // theme persistence
    const tb = p.locator('[data-theme-toggle]').first();
    if (await tb.count()) { const t0 = await p.evaluate(() => document.documentElement.dataset.theme); await tb.tap(); await p.waitForTimeout(300); const t1 = await p.evaluate(() => document.documentElement.dataset.theme);
      await p.reload(); await p.waitForFunction(() => window.__convyReady); const t2 = await p.evaluate(() => document.documentElement.dataset.theme); ok(`${L} theme toggles+persists`, t0 !== t1 && t1 === t2, `${t0}>${t1}>${t2}`); } else ok(`${L} theme button found`, false);
    if (errs.length) console.log('pageerrors: ' + errs.join(' || '));
    await ctx.close();
  }
  // 320 overflow, EN+TR, home + pair + faq, light/dark
  const b = await T.launch(); const ctx = await b.newContext({ viewport: { width: 320, height: 640 } }); const p = await ctx.newPage();
  for (const u of ['', 'tr/', 'png-to-jpg/', 'tr/png-jpg-donustur/', 'faq/', 'tr/sss/', 'about/', 'privacy/']) {
    const r = await p.goto(B + u); if (r.status() >= 400) { console.log(`skip ${u} ${r.status()}`); continue; }
    await p.waitForTimeout(400); const [a, c] = await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]); ok(`320 overflow /${u}`, a <= c, `${a}/${c}`);
  }
  await ctx.close(); await b.close();
}

if (mode === 'broken') {
  const dir = mkdtempSync(join(tmpdir(), 'qa2-bad-')); const png = readFileSync('tests/fixtures/sample.png'); const sig = png.subarray(0, 8);
  const rnd = Buffer.from(Array.from({ length: 3000 }, (_, i) => (i * 131 + 7) & 255));
  const mid = Buffer.from(png); for (let i = 120; i < Math.min(mid.length - 20, 4000); i++) mid[i] ^= 0xa5;       // valid header, trashed IDAT
  const ihdr = Buffer.concat([sig, png.subarray(8, 33), rnd.subarray(0, 40)]);                                   // IHDR only + junk, no IDAT/IEND
  const files = { 'bad-sig-random.png': Buffer.concat([sig, rnd]), 'bad-trashed-idat.png': mid, 'bad-ihdr-junk.png': ihdr };
  for (const [k, v] of Object.entries(files)) writeFileSync(join(dir, k), v);
  for (const lang of ['en', 'tr']) {
    const ctx = await ctxFor(); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
    await p.goto(B + (lang === 'tr' ? 'tr/' : '')); await p.waitForFunction(() => window.__convyReady);
    for (const k of Object.keys(files)) {
      await p.setInputFiles('[data-testid=pick]', join(dir, k)).catch((e) => console.log('setInput', e.message.slice(0, 80)));
      await p.waitForTimeout(800); const has = await p.locator('.stage .tpick').count();
      if (has) { await pickTarget(p, 'JPG'); await p.waitForFunction(() => document.getElementById('sg-act')?.getAttribute('aria-disabled') !== 'true'); await p.click('#sg-act'); }
      await p.waitForFunction(() => document.querySelector('.stage .sg-say .err, .stage .sg-say') || /Try again|Yeniden/.test(document.getElementById('sg-act')?.textContent || ''), null, { timeout: 60000 }).catch(() => {});
      await p.waitForTimeout(1500);
      const s = await p.evaluate(() => ({ say: document.querySelector('.stage .sg-say')?.innerText || '', lbl: document.querySelector('.stage .sg-head .lbl')?.textContent, rows: [...document.querySelectorAll('[data-testid=item]')].map((r) => r.dataset.st), act: document.getElementById('sg-act')?.textContent?.trim() }));
      ok(`UX-15 ${lang} ${k}`, !!s.say && /couldn|can.?t|damag|read|dönüştür|okuy|bozuk|hasar/i.test(s.say), JSON.stringify(s).replace(/\s+/g, ' '));
      await p.screenshot({ path: `/tmp/qa2/ux15-${lang}-${k}.png` });
      await p.reload(); await p.waitForFunction(() => window.__convyReady);
    }
    if (errs.length) console.log('pageerrors: ' + errs.join(' || '));
    await ctx.close();
  }
}
process.exit(bad ? 1 : 0);
