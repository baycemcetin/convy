// QA-1 (denetim 2026-12-17): with the service worker controlling the page, conversions must finish (Firefox hung on every job).
// Usage: node tests/sw-convert.mjs [firefox|chromium|webkit]   (preview on :4321; B=<base url> to override)
import { chromium, firefox, webkit } from 'playwright-core';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pickTarget } from './qa2-lib.mjs';
const name = process.argv[2] || 'firefox', B = process.env.B || 'http://127.0.0.1:4321/';
const ctx = await { chromium, firefox, webkit }[name].launchPersistentContext(mkdtempSync(join(tmpdir(), 'swc-' + name + '-')), {});
const p = await ctx.newPage(); const errs = [];
p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 200))); p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
await p.goto(B); await p.waitForFunction(() => !!navigator.serviceWorker?.controller, null, { timeout: 30000 }).catch(() => p.reload());
await p.waitForFunction(() => !!navigator.serviceWorker?.controller && window.__convyReady, null, { timeout: 30000 });
let bad = 0;
for (const [f, to] of [['sample.png', 'JPG'], ['sample.wav', 'MP3'], ['sample.md', 'DOCX'], ['sample.pdf', 'TXT']]) {
  await p.goto(B); await p.waitForFunction(() => window.__convyReady);
  const t0 = Date.now();
  await p.setInputFiles('[data-testid=pick]', `tests/fixtures/${f}`); await pickTarget(p, to);
  await p.waitForFunction(() => document.getElementById('sg-act')?.getAttribute('aria-disabled') !== 'true'); await p.click('#sg-act');
  const ok = await p.waitForFunction(() => /Save|Kaydet/.test(document.getElementById('sg-act')?.textContent || ''), null, { timeout: 60000 }).then(() => true, () => false);
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} SW-controlled ${f} -> ${to} ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}
if (errs.length) console.log('console errors:\n  ' + [...new Set(errs)].join('\n  '));
await ctx.close(); process.exit(bad ? 1 : 0);
