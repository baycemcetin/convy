// Hub cards (/convert/, /tr/donustur/; DS .cx-card, Aşama 4). Per language: 5 cards with the #image … anchors pair pages link to, in that
// order, H2 each, no link to their own category; figures + count = the home scene's (a separate render path from the same format lists),
// totals 80 unique / 29-17-18-20-4; sprite = 5 groups + 5 M symbols and every <use> resolves; chips = every published pair page (+ the ringtone maker in the audio card), each a
// built page; "+N" opens the full From / To lists (names = figures) and is a 44 px target; TR static text has no visible "→"; Volt <= 3 per
// screen; overflow 0 at 13 widths 320-1440 (closed and open); 1280/390 x EN/TR x light/dark x closed/open: screenshot + axe on the whole
// document. Review r6: open "+N" = close label only (first six not twice); heading name "Image, 29 formats"; sixth cell = link card to #main.
// Aşama 4d: head band figures = 80 unique names in the cards / 20 chips (= pair pages), one H1, #i-device on the page, note without the total.
// Review r7: N1 link card banner M (= the PDF card's, device icon); N2 note under the grid, full width, outside the link's hit area.
// Usage: OUT=<dir> AXE=<path to axe.min.js> URL0=http://127.0.0.1:4321/ node tests/hub-kartlari.mjs   Exit 1 on any failed check.
import { chromium } from 'playwright-core';
import { readFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
const BASE = (process.env.URL0 || 'http://127.0.0.1:4321/').replace(/\/$/, ''), OUT = process.env.OUT || 'shots', AXE = readFileSync(process.env.AXE, 'utf8');
mkdirSync(OUT, { recursive: true });
const dist = new URL('../dist/', import.meta.url);
const K = ['image', 'audio', 'video', 'document', 'pdf'], N = { image: 29, audio: 17, video: 18, document: 20, pdf: 5 }; // pdf 5: DOCX output (PDF → Word, 2026-12-21)
const W = [320, 360, 375, 390, 414, 480, 600, 768, 900, 1024, 1280, 1366, 1440];
const HUB = { en: '/convert/', tr: '/tr/donustur/' }, HOME = { en: '/', tr: '/tr/' };
const b = await chromium.launch(); const bad = [], log = [];
const fail = (m) => { bad.push(m); log.push('FAIL ' + m); };
const ax = async (p) => { await p.evaluate(AXE); return p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] })).violations.map((v) => `${v.id}(${v.nodes.length})`)); };
const RING = { en: '/ringtone-maker/', tr: '/tr/zil-sesi-yap/' };
const dirsOf = (l) => readdirSync(new URL(HUB[l].slice(1), dist), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => `${HUB[l]}${d.name}/`);

for (const l of ['en', 'tr']) {
  const hp = await b.newPage(); await hp.goto(BASE + HOME[l]);
  const ref = await hp.evaluate(() => Object.fromEntries([...document.querySelectorAll('.cx-scene')].map((s) => [s.dataset.k, [s.querySelector('h3 .lbl').textContent.trim(), [...s.querySelectorAll('.cx-figs dd')].map((d) => d.textContent.trim()).join('/')]])));
  await hp.close();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); await p.goto(BASE + HUB[l]); await p.evaluate(() => document.fonts.ready);
  const m = await p.evaluate((hub) => {
    const cards = [...document.querySelectorAll('.cx-hub > article.cx-card:not(.cx-card--link)')], lk = document.querySelector('.cx-hub > .cx-card--link');
    const txt = (n) => { const c = n.cloneNode(true); c.querySelectorAll('script, style, .sr').forEach((e) => e.remove()); return c.textContent; };
    return {
      h1: document.querySelectorAll('h1').length,
      cards: cards.map((c) => ({ id: c.id, h: c.querySelector(`#${c.getAttribute('aria-labelledby')}`)?.tagName, lbl: c.querySelector('h2 .lbl')?.textContent.trim(),
        figs: [...c.querySelectorAll('.cx-figs dd')].map((d) => d.textContent.trim()).join('/'),
        self: [...c.querySelectorAll('a')].filter((a) => { const u = new URL(a.href); return u.hash && (u.pathname === hub || u.pathname === location.pathname); }).length,
        uses: [...c.querySelectorAll('use')].map((u) => u.getAttribute('href')), chips: [...c.querySelectorAll('.cx-chips a')].map((a) => new URL(a.href).pathname),
        sum: c.querySelector('.cx-all > summary') ? Math.round(c.querySelector('.cx-all > summary').getBoundingClientRect().height) : null,
        lists: [...c.querySelectorAll('.cx-io dd')].map((d) => d.textContent.split(' · ').length).join('/') })),
      groups: [...document.querySelectorAll('svg defs g[id^="mo-"]')].map((g) => g.id), syms: [...document.querySelectorAll('symbol[id^="mo-"]')].map((s) => s.id),
      // head band (Aşama 4d): the .dhero carries the hub's figures; #i-device (link card icon) really is on the page
      band: [...document.querySelectorAll('header.dhero .cx-figs dd')].map((d) => +d.textContent.trim()), bandH1: document.querySelectorAll('header.dhero h1').length,
      device: document.getElementById('i-device')?.tagName || null,
      unique: (() => { document.querySelectorAll('.cx-all').forEach((d) => (d.open = true)); const n = new Set([...document.querySelectorAll('.cx-card .cx-io dd')].flatMap((d) => d.textContent.split(' · ').map((x) => x.trim())));
        document.querySelectorAll('.cx-card:not(:has(.cx-all)) .cx-fmt').forEach((f) => f.textContent.split(' · ').forEach((x) => n.add(x.trim()))); document.querySelectorAll('.cx-all').forEach((d) => (d.open = false)); return n.size; })(),
      note: document.querySelector('.cx-ft')?.textContent || '', arrow: txt(document.body).includes('→'),
      // accessible names: heading name keeps a separator between name and count ("Image, 29 formats")
      names: cards.map((c) => c.querySelector('h2').textContent), last: [...document.querySelectorAll('.cx-hub > .cx-card')].at(-1) === lk,
      // review r7: N1 the link card has the same banner M well (device icon); N2 the note is under the grid, full width, outside the link
      n1: lk && (() => { const bn = lk.querySelector('.cx-banner--m'), ref = document.querySelector('#pdf .cx-banner--m'); return { bn: bn && Math.round(bn.getBoundingClientRect().height), ref: Math.round(ref.getBoundingClientRect().height), icon: bn?.querySelector('use')?.getAttribute('href') }; })(),
      n2: (() => { const f = document.querySelector('.cx-ft'), g = document.querySelector('.cx-hub'); if (!f) return null; lk.scrollIntoView({ block: 'center' }); const r = f.getBoundingClientRect(), gr = g.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + 4, r.top + r.height / 2); const lr = lk.getBoundingClientRect(), mid = document.elementFromPoint(lr.left + lr.width / 2, lr.top + lr.height / 2);
        return { inLink: !!f.closest('a, .cx-card'), last: g.lastElementChild === f, full: getComputedStyle(f).gridColumnEnd === '-1' && Math.abs(r.left - gr.left) < 1, /* spans the grid (its text keeps the page measure) */ below: r.top >= lr.bottom, hitLink: !!hit?.closest('a'), cardHit: mid?.closest('a') === lk.querySelector('h2 a') }; })(),
      link: lk && { n: lk.querySelectorAll('a').length, href: new URL(lk.querySelector('h2 a').href).pathname + new URL(lk.querySelector('h2 a').href).hash, figs: lk.querySelectorAll('.cx-figs, dl').length, h: lk.querySelector('h2')?.textContent.trim() },
    };
  }, HUB[l]);
  log.push(`${HUB[l]} h1=${m.h1} cards=${m.cards.map((c) => `${c.id}:${c.h}:${c.lbl}:${c.figs}:chips${c.chips.length}:sum${c.sum}`).join(' ')} groups=${m.groups.length} syms=${m.syms.length}`);
  if (m.h1 !== 1) fail(`${l} h1 ${m.h1}`);
  if (m.cards.map((c) => c.id).join() !== K.join()) fail(`${l} card ids ${m.cards.map((c) => c.id)}`);
  for (const c of m.cards) {
    if (c.h !== 'H2') fail(`${l} ${c.id} heading ${c.h}`);
    if (!c.lbl?.startsWith(String(N[c.id]))) fail(`${l} ${c.id} count ${c.lbl} != ${N[c.id]}`);
    if (ref[c.id]?.[0] !== c.lbl || ref[c.id]?.[1] !== c.figs) fail(`${l} ${c.id} figures ${c.lbl} ${c.figs} != home ${ref[c.id]}`);
    if (c.self) fail(`${l} ${c.id} links to its own category (${c.self})`);
    if (!c.uses.includes(`#mo-${c.id}-m`) || !c.uses.includes(`#i-${c.id}`)) fail(`${l} ${c.id} banner uses ${c.uses}`);
    if (N[c.id] > 6 && (c.sum === null || c.sum < 44)) fail(`${l} ${c.id} +N target ${c.sum}`);
    for (const u of c.chips) if (!existsSync(new URL('.' + u + 'index.html', dist))) fail(`${l} ${c.id} chip ${u} not built`);
  }
  // the audio card's last chip is the ringtone maker: a tool page, not a pair page
  const audio = m.cards.find((c) => c.id === 'audio'); if (audio.chips.pop() !== RING[l]) fail(`${l} audio card has no ringtone chip`);
  const chips = m.cards.flatMap((c) => c.chips).sort(), dirs = dirsOf(l).sort();
  if (chips.join() !== dirs.join()) fail(`${l} chips ${chips.length} != pair pages ${dirs.length}`);
  if (m.groups.sort().join() !== K.map((k) => `mo-${k}-g`).sort().join() || m.syms.sort().join() !== K.map((k) => `mo-${k}-m`).sort().join()) fail(`${l} sprite ${m.groups} ${m.syms}`);
  // band: 80 = every format name in the cards counted once (= the cards' own data), 20 = every chip (= every built pair page); one H1
  const nChips = m.cards.flatMap((c) => c.chips).length;
  log.push(`${HUB[l]} band ${m.band.join('/')} (cards: ${m.unique} unique names, ${nChips} pair pages) h1-in-band ${m.bandH1} #i-device ${m.device} note "${m.note}"`);
  if (m.band.join('/') !== `${m.unique}/${nChips}` || m.unique !== 80 || nChips !== dirsOf(l).length || m.bandH1 !== 1) fail(`${l} band ${m.band} != ${m.unique}/${nChips}`);
  if (m.device !== 'symbol') fail(`${l} #i-device missing (${m.device})`);
  if (!m.note || /\d/.test(m.note)) fail(`${l} note "${m.note}" (the total lives in the band; the note only explains the overlap)`);
  if (l === 'tr' && m.arrow) fail('tr visible → in static text');
  for (const [i, t] of m.names.entries()) if (!/^\S.*, \d+ /.test(t)) fail(`${l} ${K[i]} heading name "${t}" (no separator)`);
  // sixth cell: one link card, last, to the converter (#main), no figures, no lists
  if (!m.link || !m.last || m.link.n !== 1 || m.link.href !== HOME[l] + '#main' || m.link.figs) fail(`${l} link card ${JSON.stringify(m.link)} last=${m.last}`);
  if (!m.n1 || m.n1.bn !== m.n1.ref || m.n1.icon !== '#i-device') fail(`${l} N1 link card banner ${JSON.stringify(m.n1)}`);
  if (!m.n2 || m.n2.inLink || !m.n2.last || !m.n2.full || !m.n2.below || m.n2.hitLink || !m.n2.cardHit) fail(`${l} N2 note ${JSON.stringify(m.n2)}`);
  log.push(`${HUB[l]} N1 ${JSON.stringify(m.n1)} N2 ${JSON.stringify(m.n2)}`);
  log.push(`${HUB[l]} names ${m.names.join(' | ')} · link card ${JSON.stringify(m.link)}`);
  if ((await p.evaluate(() => document.querySelectorAll('.cx-hub > .cx-card').length)) % 2) fail(`${l} odd cell count`);
  // "+N" opens the full lists in place: From / To names = the figures
  const sumName = async () => p.evaluate(() => { const s = document.querySelector('#image .cx-all > summary'); return [...s.childNodes].filter((n) => n.nodeType === 3 || getComputedStyle(n).display !== 'none').map((n) => n.textContent).join('').trim(); });
  const closed = await sumName();
  await p.click('#image .cx-all > summary');
  const opened = await sumName(), seen = await p.evaluate(() => { const v = (e) => e.checkVisibility(); const c = document.querySelector('#image'), f = c.querySelector('.cx-shut'); return { shut: v(f), open: v(c.querySelector('.cx-open')) }; });
  log.push(`${HUB[l]} +N summary closed "${closed}" open "${opened}" ${JSON.stringify(seen)}`);
  if (seen.shut || !seen.open || opened.includes('+') || /JPG/.test(opened)) fail(`${l} open summary "${opened}" ${JSON.stringify(seen)}`);
  if (!/\+23/.test(closed)) fail(`${l} closed summary "${closed}"`);
  const open = await p.evaluate(() => [...document.querySelectorAll('.cx-card')].map((c) => (c.querySelector('details') && (c.querySelector('details').open = true), [c.querySelector('.cx-io') ? [...c.querySelectorAll('.cx-io dd')].map((d) => d.textContent.split(' · ').length).join('/') : null, [...c.querySelectorAll('.cx-figs dd')].map((d) => d.textContent.trim()).join('/')])));
  for (const [i, [lists, figs]] of open.entries()) if (lists !== null && lists !== figs) fail(`${l} ${K[i]} open lists ${lists} != figures ${figs}`);
  log.push(`${HUB[l]} open lists ${open.map(([a, f]) => `${a}=${f}`).join(' ')}`);
  await p.close();
  // overflow, closed and open
  for (const w of W) for (const st of ['closed', 'open']) {
    const q = await b.newPage({ viewport: { width: w, height: 900 } }); await q.goto(BASE + HUB[l]); await q.evaluate(() => document.fonts.ready);
    if (st === 'open') await q.evaluate(() => document.querySelectorAll('.cx-all').forEach((d) => (d.open = true)));
    const o = await q.evaluate(() => ({ sw: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      out: [...document.querySelectorAll('.cx-card *')].filter((e) => { const r = e.getBoundingClientRect(), c = e.closest('.cx-card').getBoundingClientRect(); return r.width && !e.closest('.sr') && (r.right > c.right + 0.5 || r.left < c.left - 0.5); }).slice(0, 3).map((e) => e.tagName + '.' + (e.getAttribute('class') || '')) }));
    if (o.sw > 0 || o.out.length) fail(`${l} @${w} ${st} overflow page ${o.sw} card ${o.out.join(' ')}`);
    await q.close();
  }
}
log.push(`sweep ${W.length} widths x EN/TR x closed/open: ${bad.filter((x) => x.includes('overflow')).length} overflow`);

// screenshots + axe (whole document) + Volt per screen
for (const l of ['en', 'tr']) for (const w of [1280, 390]) for (const scheme of ['light', 'dark']) for (const st of ['closed', 'open']) {
  const p = await b.newPage({ viewport: { width: w, height: w === 1280 ? 800 : 844 }, colorScheme: scheme });
  await p.goto(BASE + HUB[l]); await p.evaluate(() => document.fonts.ready);
  if (st === 'open') await p.evaluate(() => document.querySelectorAll('.cx-all').forEach((d) => (d.open = true)));
  const a = await ax(p);
  const volt = await p.evaluate(() => { // elements on the first screen drawn in Volt (#CCFC31): text, fill, background or border
    const V = 'rgb(204, 252, 49)'; return [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) return false;
      const s = getComputedStyle(e); return [s.color, s.backgroundColor, s.borderTopColor, s.fill].includes(V) && (s.color !== V || e.textContent.trim()); }).length; });
  const f = `${OUT}/hub-${w}-${l}-${scheme}-${st}.png`; await p.screenshot({ path: f, fullPage: true });
  log.push(`shot ${f} axe ${a.length ? a.join(' ') : 0} volt ${volt}`);
  if (a.length) fail(`axe ${l} ${w} ${scheme} ${st}: ${a.join(' ')}`);
  if (volt > 3) fail(`volt ${l} ${w} ${scheme}: ${volt}`);
  await p.close();
}
await b.close();
console.log(log.join('\n'));
console.log(bad.length ? `FAIL ${bad.length}` : 'PASS');
process.exit(bad.length ? 1 : 0);
