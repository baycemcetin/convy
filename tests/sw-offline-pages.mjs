// PF-2/QA-4 (denetim 2026-12-17): offline, the core pages and every page opened before still open; an unsaved page gets the offline page.
// "Offline" = the server is stopped (Playwright Firefox setOffline does not cover service-worker fetches, so it would leak to the network).
// Usage: node tests/sw-offline-pages.mjs [chromium|firefox|webkit]   (needs a built dist/; starts its own server on :4329)
import { chromium, firefox, webkit } from 'playwright-core';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const name = process.argv[2] || 'chromium', B = 'http://127.0.0.1:4329';
const srv = spawn('node', ['scripts/serve.mjs', '--port', '4329'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 800));
const ctx = await { chromium, firefox, webkit }[name].launchPersistentContext(mkdtempSync(join(tmpdir(), 'swo-' + name + '-')), {});
const p = await ctx.newPage(); let bad = 0;
const ck = (k, ok, info = '') => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${k}${ok ? '' : ' ' + info}`); };
await p.goto(B + '/'); await p.waitForFunction(() => !!navigator.serviceWorker?.controller, null, { timeout: 30000 }).catch(() => p.reload());
await p.waitForFunction(() => !!navigator.serviceWorker?.controller, null, { timeout: 30000 });
await p.goto(B + '/convert/heic-to-jpg/'); await p.goto(B + '/tr/donustur/heic-jpg/'); await p.waitForTimeout(500); // visited online -> runtime cache
srv.kill(); await new Promise((r) => setTimeout(r, 300));
const h1 = async (path) => { try { await p.goto(B + path); return (await p.locator('h1').first().textContent({ timeout: 5000 }))?.trim(); } catch (e) { return 'ERROR ' + String(e).split('\n')[0].slice(0, 90); } };
for (const path of ['/', '/tr/', '/faq/', '/tr/sss/', '/privacy/', '/tr/nasil-calisir/']) { const t = await h1(path); ck(`precached ${path}`, !!t && !/^ERROR|offline|Çevrimdışı/i.test(t), t); }
for (const path of ['/convert/heic-to-jpg/', '/tr/donustur/heic-jpg/']) { const t = await h1(path); ck(`visited ${path}`, !!t && !/^ERROR|offline|Çevrimdışı/i.test(t), t); }
ck('unsaved EN page -> offline page', (await h1('/convert/avif-to-png/')) === "You're offline");
ck('unsaved TR page -> TR offline page', (await h1('/tr/donustur/avif-png/')) === 'Çevrimdışısın');
await ctx.close(); process.exit(bad ? 1 : 0);
