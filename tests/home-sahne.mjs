// Home, Yön 2 "Sahne": screenshots (1280x800, 390x844 · EN/TR · light/dark), axe on the whole page (wcag2a/aa/21a/21aa/22aa),
// horizontal overflow 320-1440, and the JS-free picker (a click on a tab shows that scene, one scene visible at a time).
// Usage: OUT=<dir> node tests/home-sahne.mjs   (preview on :4321; AXE=<path to axe.min.js>). Exit 1 on any failed check.
import { chromium } from 'playwright-core';
import { readFileSync, mkdirSync } from 'node:fs';
const BASE = process.env.URL0 || 'http://127.0.0.1:4321/', OUT = process.env.OUT || 'shots', AXE = readFileSync(process.env.AXE, 'utf8');
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch(); const bad = []; const log = [];
const url = (l) => BASE + (l === 'tr' ? 'tr/' : '');
for (const [w, h] of [[1280, 800], [390, 844]]) for (const l of ['en', 'tr']) for (const t of ['light', 'dark']) {
  const p = await b.newPage({ viewport: { width: w, height: h }, colorScheme: t });
  await p.goto(url(l)); await p.evaluate(() => document.fonts.ready);
  const n = `${w}-${l}-${t}`;
  await p.screenshot({ path: `${OUT}/home-${n}.png` }); await p.screenshot({ path: `${OUT}/home-${n}-tam.png`, fullPage: true });
  const m = await p.evaluate(() => { const r = (s) => document.querySelector(s)?.getBoundingClientRect(); const sc = [...document.querySelectorAll('.cx-scene')].filter((e) => getComputedStyle(e).display !== 'none');
    const band = sc[0]?.querySelector('.cx-banner')?.getBoundingClientRect(); return { scenes: sc.length, bandTop: band && Math.round(band.top), bandBot: band && Math.round(band.bottom), sw: document.documentElement.scrollWidth, vw: innerWidth }; });
  await p.evaluate(AXE);
  const ax = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] })).violations.map((v) => `${v.id}(${v.nodes.length})`));
  const vis = m.bandBot ? Math.max(0, Math.min(m.bandBot, h) - m.bandTop) / (m.bandBot - m.bandTop) : 0;
  log.push(`${n} scenes=${m.scenes} band ${m.bandTop}-${m.bandBot} first-screen ${(vis * 100).toFixed(0)}% overflow ${m.sw - m.vw} axe ${ax.length ? ax.join(' ') : 0}`);
  if (m.scenes !== 1 || m.sw > m.vw || ax.length) bad.push(n);
  await p.close();
}
// picker: click each tab, its scene (and only it) shows; keyboard arrows move the radio
const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); await p.goto(url('en'));
for (const k of ['audio', 'video', 'document', 'pdf', 'image']) {
  await p.locator(`.cx-tab:has(input[value="${k}"])`).click(); await p.waitForTimeout(250);
  const v = await p.evaluate(() => [...document.querySelectorAll('.cx-scene')].filter((e) => getComputedStyle(e).display !== 'none').map((e) => e.dataset.k));
  log.push(`pick ${k}: visible ${v.join(',')}`); if (v.join() !== k) bad.push('pick ' + k);
}
await p.keyboard.press('ArrowRight'); const kb = await p.evaluate(() => document.querySelector('.cx-rail :checked').value); log.push(`keyboard ArrowRight -> ${kb}`); if (kb !== 'audio') bad.push('keyboard');
await p.close();
// overflow sweep 320-1440, EN/TR
for (const w of [320, 360, 390, 414, 600, 768, 900, 1023, 1024, 1100, 1280, 1366, 1440]) for (const l of ['en', 'tr']) {
  const q = await b.newPage({ viewport: { width: w, height: 900 } }); await q.goto(url(l)); await q.evaluate(() => document.fonts.ready); await q.waitForTimeout(300);
  const o = await q.evaluate(() => [document.documentElement.scrollWidth - innerWidth, [...document.querySelectorAll('main *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5).slice(0, 3).map((e) => e.tagName + '.' + (e.getAttribute('class') || ''))]);
  if (o[0] > 0) { bad.push(`overflow ${w} ${l} ${o[0]}`); log.push(`overflow ${w} ${l} +${o[0]} ${o[1].join(' ')}`); }
  await q.close();
}
log.push(`sweep 13 widths x EN/TR: ${bad.filter((x) => x.startsWith('overflow')).length} overflow`);
await b.close(); console.log(log.join('\n')); console.log(bad.length ? 'FAIL ' + bad.join(' | ') : 'PASS'); process.exit(bad.length ? 1 : 0);
