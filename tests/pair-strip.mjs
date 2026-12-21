// Pair pages, category S strip (DS cx-banner--s) + the TR arrow rule. All 20 pairs x EN/TR: one strip, right after the tool and before the
// first section, category = the source format's, its motif symbol on the page (1 group + 1 symbol), figures = the home scene's for that
// category, no heading inside it, tap target >= 44; no visible "→" in TR static text (hub + pairs; the island's converting row excepted);
// overflow 320-1440. Four pairs (one per category with pages) x 1280/390 x EN/TR x light/dark: screenshot + axe on the whole page; hub axe.
// Usage: OUT=<dir> AXE=<path to axe.min.js> URL0=http://127.0.0.1:4321/ node tests/pair-strip.mjs   Exit 1 on any failed check.
import { chromium } from 'playwright-core';
import { readFileSync, readdirSync, mkdirSync } from 'node:fs';
const BASE = (process.env.URL0 || 'http://127.0.0.1:4321/').replace(/\/$/, ''), OUT = process.env.OUT || 'shots', AXE = readFileSync(process.env.AXE, 'utf8');
mkdirSync(OUT, { recursive: true });
const dist = new URL('../dist/', import.meta.url);
const pages = (dir) => readdirSync(new URL(dir, dist), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => `/${dir}${d.name}/`);
const EN = pages('convert/'), TR = pages('tr/donustur/');
const b = await chromium.launch(); const bad = [], log = [];
const fail = (m) => { bad.push(m); log.push('FAIL ' + m); };
const W = [320, 360, 375, 390, 414, 480, 600, 768, 900, 1024, 1280, 1366, 1440];

// reference figures: the home scene (a separate render path from the same format lists)
const ref = {};
for (const l of ['', 'tr/']) {
  const p = await b.newPage(); await p.goto(`${BASE}/${l}`);
  ref[l || 'en'] = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.cx-scene')].map((s) => [s.dataset.k, [...s.querySelectorAll('.cx-figs dd')].map((d) => d.textContent.trim()).join('/')])));
  await p.close();
}

const ax = async (p) => { await p.evaluate(AXE); return p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] })).violations.map((v) => `${v.id}(${v.nodes.length})`)); };

for (const u of [...EN, ...TR]) {
  const tr = u.startsWith('/tr/'), p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.goto(BASE + u); await p.evaluate(() => document.fonts.ready);
  const m = await p.evaluate(() => {
    const s = [...document.querySelectorAll('.cx-banner--s')], st = s[0], first = document.querySelector('section.cx'), tool = document.querySelector('.stage');
    const k = st?.querySelector('.cx-bn-id')?.getAttribute('href')?.split('#')[1], use = st?.querySelector('.cx-mo use')?.getAttribute('href');
    const sp = document.querySelectorAll('.mo-sprite');
    const txt = (n) => { const c = n.cloneNode(true); c.querySelectorAll('script, style, dl.readout').forEach((e) => e.remove()); return c.textContent; };
    return { n: s.length, k, use, sym: !!document.getElementById(`mo-${k}-s`), grp: !!document.getElementById(`mo-${k}-g`), sprites: sp.length, gs: sp[0]?.querySelectorAll('g').length, syms: sp[0]?.querySelectorAll('symbol').length,
      order: !!(st && first && tool && (tool.compareDocumentPosition(st) & 4) && (st.compareDocumentPosition(first) & 4)),
      figs: st ? [...st.querySelectorAll('.cx-figs dd')].map((d) => d.textContent.trim()).join('/') : '', head: st?.querySelector('h1,h2,h3,h4,h5,h6') ? 1 : 0, h1: document.querySelectorAll('h1').length,
      tap: Math.round(st?.querySelector('.cx-bn-id')?.getBoundingClientRect().height || 0), arrow: txt(document.body).includes('→'), canon: document.querySelector('link[rel=canonical]')?.href || '' };
  });
  const want = ref[tr ? 'tr/' : 'en'][m.k];
  log.push(`${u} strip=${m.n} k=${m.k} figs=${m.figs} (home ${want}) sprite=${m.sprites}:${m.gs}g/${m.syms}s order=${m.order} h1=${m.h1} tap=${m.tap}${tr ? ' arrow=' + m.arrow : ''}`);
  if (m.n !== 1 || !m.k || m.use !== `#mo-${m.k}-s` || !m.sym || !m.grp || m.sprites !== 1 || m.gs !== 1 || m.syms !== 1) fail(`${u} strip/motif ${JSON.stringify(m)}`);
  if (!m.order) fail(`${u} strip not between the tool and the first section`);
  if (m.figs !== want) fail(`${u} figures ${m.figs} != home ${want}`);
  if (m.head || m.h1 !== 1 || !m.canon.endsWith(u)) fail(`${u} headings/canonical h1=${m.h1} head=${m.head} canon=${m.canon}`);
  if (m.tap < 44) fail(`${u} strip link ${m.tap}px < 44`);
  if (tr && m.arrow) fail(`${u} visible → in static text`);
  for (const w of W) { // overflow: the page never scrolls sideways; nothing inside the strip leaves it
    await p.setViewportSize({ width: w, height: 800 }); await p.waitForTimeout(60);
    const o = await p.evaluate(() => { const st = document.querySelector('.cx-banner--s').getBoundingClientRect();
      return { sw: document.documentElement.scrollWidth - document.documentElement.clientWidth, out: [...document.querySelectorAll('.cx-banner--s *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > st.right + 0.5 || r.left < st.left - 0.5); }).length }; });
    if (o.sw > 0 || o.out) fail(`${u} @${w} overflow page ${o.sw} strip ${o.out}`);
  }
  await p.close();
}
// hub (TR arrow rule + axe)
for (const [u, t] of [['/convert/', 'light'], ['/tr/donustur/', 'dark']]) {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, colorScheme: t }); await p.goto(BASE + u); await p.evaluate(() => document.fonts.ready);
  const arrow = await p.evaluate(() => { const c = document.body.cloneNode(true); c.querySelectorAll('script, style, dl.readout').forEach((e) => e.remove()); return c.textContent.includes('→'); });
  const a = await ax(p); log.push(`hub ${u} ${t} arrow=${arrow} axe ${a.length ? a.join(' ') : 0}`); if (a.length || (u.startsWith('/tr/') && arrow)) fail(`hub ${u}`);
  await p.close();
}
// screenshots + axe: one pair per category that has pages
const PICK = [['heic-to-jpg', 'heic-jpg'], ['wav-to-mp3', 'wav-mp3'], ['mov-to-mp4', 'mov-mp4'], ['pdf-to-jpg', 'pdf-jpg']];
for (const [en, tr] of PICK) for (const [w, h] of [[1280, 800], [390, 844]]) for (const l of ['en', 'tr']) for (const t of ['light', 'dark']) {
  const p = await b.newPage({ viewport: { width: w, height: h }, colorScheme: t });
  await p.goto(BASE + (l === 'en' ? `/convert/${en}/` : `/tr/donustur/${tr}/`)); await p.evaluate(() => document.fonts.ready);
  const n = `${en}-${w}-${l}-${t}`;
  await p.evaluate(() => { const r = document.querySelector('.cx-banner--s').getBoundingClientRect(); scrollTo(0, scrollY + r.top - innerHeight / 2 + r.height / 2); });
  await p.screenshot({ path: `${OUT}/pair-${n}.png` });
  const a = await ax(p); log.push(`${n} axe ${a.length ? a.join(' ') : 0}`); if (a.length) fail(`${n} axe ${a.join(' ')}`);
  await p.close();
}
await b.close();
console.log(log.join('\n')); console.log(bad.length ? `FAIL ${bad.length}` : `PASS (${EN.length + TR.length} pages x ${W.length} widths, ${PICK.length * 8} screenshots + axe, hub x2)`);
process.exit(bad.length ? 1 : 0);
