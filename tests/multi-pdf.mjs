// Several images → one PDF through the real UI, one browser per run. The downloaded PDF is opened with the site's own pdf.js:
// page count, page order (each fixture has its own page size), rendered pixels. Also: separate PDFs, keyboard reorder and focus, a page that
// can't convert, Stop, another format, files added later, TR page, no sideways scroll 320–1440, axe (AXE=path to axe.min.js, optional).
// Usage: node tests/multi-pdf.mjs [chromium|firefox|webkit]   (`npm run preview` on :4321; URL0 for another port; OUT: screenshot folder)
import { readFileSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { BASE, launch, open, pickTarget } from './qa2-lib.mjs';

const name = process.argv[2] || 'chromium', OUT = process.env.OUT, AXE = process.env.AXE;
if (OUT) mkdirSync(OUT, { recursive: true });
const fx = (f) => new URL('./fixtures/' + f, import.meta.url).pathname;
// page sizes at 150 dpi, the same numbers a single-image PDF gives (tests/img-pdf.mjs, pair-facts.mjs)
const SIZE = { 'meta.jpg': [15.36, 30.72], 'sample.heic': [614.4, 345.6], 'photo12mp.jpg': [1958.4, 1474.56] };
const browser = await launch(name);
const read = (page, buf) => page.evaluate(async (b64) => {
  const base = '/engines/pdfjs-6.5.438/', m = await import(base + 'pdf.min.mjs'); m.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.mjs';
  const doc = await m.getDocument({ data: Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), isEvalSupported: false }).promise, out = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const pg = await doc.getPage(i), v = pg.view, vp = pg.getViewport({ scale: 60 / v[2] }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
    await pg.render({ canvas: c, canvasContext: c.getContext('2d'), viewport: vp }).promise;
    const px = (y) => [...c.getContext('2d').getImageData(c.width >> 1, Math.floor(c.height * y), 1, 1).data];
    out.push({ size: [+v[2].toFixed(2), +v[3].toFixed(2)], top: px(0.25), bottom: px(0.75) });
  }
  return out;
}, buf.toString('base64'));
const act = (p) => p.locator('#sg-act');
const names = (p) => p.locator('.pages .fn').evaluateAll((e) => e.map((x) => x.title));
const add = (p, files) => p.setInputFiles('[data-testid=pick]', files.map((f) => (typeof f === 'string' ? { name: f, mimeType: '', buffer: readFileSync(fx(f)) } : f)));
const done = (p) => p.waitForFunction(() => /^(Save|Kaydet)/.test(document.getElementById('sg-act')?.textContent || ''), null, { timeout: 90000 });
const dl = async (p, click) => { const [d] = await Promise.all([p.waitForEvent('download'), click()]); return { name: d.suggestedFilename(), buf: Buffer.concat(await (await d.createReadStream()).toArray()) }; };
const ready = (p) => p.waitForFunction(() => document.querySelector('.stage .pset'));
const fresh = async (o = {}, lang) => open(await browser.newContext({ acceptDownloads: true, ...o }), lang);
const res = [], errs = [];
async function check(label, fn) {
  const t = Date.now(); let p;
  try { await fn(async (...a) => (p = await fresh(...a))); assert.deepEqual(p.errs, [], 'console'); res.push({ label, ok: true, ms: Date.now() - t }); }
  catch (e) { errs.push(label); res.push({ label, ok: false, err: String(e.message || e).slice(0, 400) }); if (OUT) await p?.screenshot({ path: `${OUT}/FAIL-${name}-${errs.length}.png` }); }
  await p?.context().close();
}

await check('one PDF is the default; keyboard reorder; page count, order, size and pixels', async (go) => {
  const p = await go(); await add(p, ['meta.jpg', 'sample.png', 'sample.heic']); await pickTarget(p, 'PDF'); await ready(p);
  assert.equal(await p.locator('.stage .pset input:checked + span').textContent(), 'One PDF');
  assert.deepEqual(await names(p), ['meta.jpg', 'sample.png', 'sample.heic']);
  assert.equal(await p.locator('.stage .tpick input:checked, .stage .tpick .more.on').count(), 1, 'format still shown');
  // keyboard: sample.heic to the top, focus stays on the pressed button
  const up = p.getByRole('button', { name: 'Up, sample.heic' }); await up.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(80); await p.keyboard.press('Enter'); await p.waitForTimeout(80);
  assert.deepEqual(await names(p), ['sample.heic', 'meta.jpg', 'sample.png']);
  assert.equal(await p.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Up, sample.heic');
  assert.equal(await p.locator('p.sr[role=status]').textContent(), 'sample.heic, page 1 of 3.');
  await p.getByRole('button', { name: 'Down, meta.jpg' }).click(); assert.deepEqual(await names(p), ['sample.heic', 'sample.png', 'meta.jpg']);
  await act(p).click(); await done(p);
  if (OUT && name === 'chromium') { await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(700); await p.screenshot({ path: `${OUT}/done.png` }); } // chromium only: WebKit's screenshot injects a style the CSP reports
  const o = await dl(p, () => act(p).click()), r = await read(p, o.buf);
  assert.equal(o.name, 'sample.pdf'); assert.equal(r.length, 3, 'pages');
  assert.deepEqual([r[0].size, r[2].size], [SIZE['sample.heic'], SIZE['meta.jpg']]);
  assert.ok(r[2].top[0] > 180 && r[2].bottom[2] > 180, 'orientation of the last page: red over blue');
  const src = readFileSync(fx('meta.jpg')), sos = src.indexOf(Buffer.from([0xff, 0xda]));
  assert.ok(o.buf.includes(src.subarray(sos, src.lastIndexOf(Buffer.from([0xff, 0xd9])) + 2)), 'JPEG scan embedded byte for byte');
  for (const s of ['TestCam', 'GPSLatitude', 'Exif\0']) assert.ok(!o.buf.includes(s), 'no ' + s);
  // the order can still change after the result: it asks for Convert again
  await p.getByRole('button', { name: 'Up, meta.jpg' }).click(); await p.waitForFunction(() => /^Convert/.test(document.getElementById('sg-act').textContent));
  await act(p).click(); await done(p); const r2 = await read(p, (await dl(p, () => act(p).click())).buf); assert.deepEqual(r2[1].size, SIZE['meta.jpg']);
});
await check('separate PDFs: one single-page PDF per image', async (go) => {
  const p = await go(); await add(p, ['meta.jpg', 'sample.png', 'sample.heic']); await pickTarget(p, 'PDF'); await ready(p);
  await p.locator('.stage .pset input').first().focus(); await p.keyboard.press('ArrowRight'); // radios by keyboard
  await p.waitForFunction(() => document.querySelectorAll('[data-testid=item]').length === 3); assert.equal(await p.locator('.pages').count(), 0);
  assert.equal(await p.evaluate(() => document.activeElement.name?.startsWith('pdf-')), true, 'focus stays on the choice');
  await act(p).click(); await p.waitForFunction(() => document.querySelectorAll('[data-testid=item][data-st=done]').length === 3, null, { timeout: 90000 });
  const zip = await dl(p, () => p.locator('[data-testid=zip]').first().click()); const { unzipSync } = await import('fflate'); const f = unzipSync(zip.buf);
  assert.deepEqual(Object.keys(f).sort(), ['meta.pdf', 'sample (2).pdf', 'sample.pdf']); for (const b of Object.values(f)) assert.equal((await read(p, Buffer.from(b))).length, 1);
});
for (const [lang, w] of [['en', { pg: 'Page 3, corrupt.png', no: 'couldn’t convert', fix: 'Convert without this page', all: 'Remove' }], ['tr', { pg: 'Sayfa 3, corrupt.png', no: 'dönüştürülemedi', fix: 'Bu sayfa olmadan dönüştür', all: 'Kaldır' }]])
await check(`a page that can’t convert (${lang}, 390×844): named on the stage, one press leaves it out and converts the rest`, async (go) => {
  const p = await go({ viewport: { width: 390, height: 844 } }, lang); await add(p, ['meta.jpg', 'sample.png', 'corrupt.png', 'sample.heic']); await pickTarget(p, 'PDF'); await ready(p);
  await p.evaluate(() => { window.__said = []; const o = new MutationObserver((ms) => ms.forEach((m) => { const r = (m.target.nodeType === 1 ? m.target : m.target.parentElement)?.closest('[role=status],#live'); if (r?.textContent) window.__said.push(r.textContent); })); o.observe(document.body, { subtree: true, childList: true, characterData: true }); });
  await act(p).click(); await p.locator('.pages p.err').waitFor({ timeout: 60000 }); await p.waitForTimeout(1500);
  const m = await p.evaluate(() => ({ h: document.querySelector('.stage .sg-say h2').textContent, act: document.getElementById('sg-act').textContent, btns: [...document.querySelectorAll('.stage button')].map((x) => x.textContent), first: document.querySelector('.pages li').textContent,
    bottom: document.querySelector('.pages p.err').getBoundingClientRect().bottom + scrollY, ic: getComputedStyle(document.querySelector('.pages p.err svg')).color, stage: getComputedStyle(document.querySelector('.stage .sg-say svg.err')).color, said: [...new Set(window.__said)] }));
  assert.ok(m.h.startsWith(w.pg) && m.h.includes(w.no), m.h); assert.equal(m.act, w.fix); assert.ok(!m.btns.includes(w.all), 'nothing on the stage deletes the whole set');
  assert.ok(m.bottom <= 844, 'marked row on the first screen: ' + m.bottom); assert.match(m.first, /corrupt/); assert.equal(m.ic, m.stage, 'error icon colour');
  const fails = m.said.filter((x) => x.includes(w.no)); assert.equal(fails.length, 1, JSON.stringify(m.said)); assert.ok(fails[0].startsWith(w.pg), fails[0]);
  if (OUT && name === 'chromium') await p.screenshot({ path: `${OUT}/page-failed-${lang}.png` });
  await act(p).click(); await done(p); const r = await read(p, (await dl(p, () => act(p).click())).buf);
  assert.equal(r.length, 3); assert.deepEqual([r[0].size, r[2].size], [SIZE['meta.jpg'], SIZE['sample.heic']]); assert.deepEqual(await names(p), ['meta.jpg', 'sample.png', 'sample.heic']);
  p.errs = p.errs.filter((e) => !/convy/.test(e));
});
await check('two images, one broken: the other becomes a single-image PDF; a memory error blames no page', async (go) => {
  const p = await go(); await add(p, ['corrupt.png', 'meta.jpg']); await pickTarget(p, 'PDF'); await ready(p); await act(p).click(); await p.locator('.pages p.err').waitFor({ timeout: 60000 });
  await act(p).click(); await done(p); const o = await dl(p, () => act(p).click()); assert.equal(o.name, 'meta.pdf'); assert.equal((await read(p, o.buf)).length, 1);
  await p.evaluate(() => { window.__convyFail = 'memory'; }); await add(p, ['meta.jpg', 'sample.png']); await ready(p); assert.equal(await act(p).textContent(), 'Convert 2 files', 'images counted, not sets');
  await act(p).click(); await p.locator('.stage .sg-say .err').waitFor(); assert.equal(await act(p).textContent(), 'Try again'); assert.equal(await p.locator('.pages p.err').count(), 0);
  p.errs = p.errs.filter((e) => !/convy/.test(e));
});
await check('30 pages: page number select moves far in one step, previews, page count in the result', async (go) => {
  const p = await go(); const jpg = readFileSync(fx('meta.jpg')); await add(p, [...Array.from({ length: 28 }, (_, i) => ({ name: `IMG_${i + 1}.jpg`, mimeType: 'image/jpeg', buffer: jpg })), 'sample.png', 'photo12mp.jpg']); await pickTarget(p, 'PDF'); await ready(p);
  const sel = p.getByRole('combobox', { name: 'Page number, photo12mp.jpg' }); await sel.focus(); await sel.selectOption('1'); await p.waitForTimeout(100);
  assert.deepEqual((await names(p)).slice(0, 3), ['photo12mp.jpg', 'IMG_1.jpg', 'IMG_2.jpg']); assert.equal(await p.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Page number, photo12mp.jpg');
  assert.deepEqual(await p.locator('.pages select').evaluateAll((s) => s.map((x) => +x.value)), Array.from({ length: 30 }, (_, i) => i), 'every select shows its own page');
  await sel.selectOption('3'); await p.waitForTimeout(100); assert.deepEqual((await names(p)).slice(0, 3), ['IMG_1.jpg', 'IMG_2.jpg', 'photo12mp.jpg']);
  await p.waitForFunction(() => document.querySelectorAll('.pages canvas.ok').length >= 3); // drawn near the viewport only
  const px = await p.locator('.pages li', { hasText: 'photo12mp' }).locator('canvas').evaluate((c) => [...c.getContext('2d').getImageData(44, 44, 1, 1).data]); assert.equal(px[3], 255, 'preview drawn');
  await act(p).click(); await done(p); assert.match(await p.locator('.stage .sg-meter .from').last().textContent(), /30 pages/);
  const r = await read(p, (await dl(p, () => act(p).click())).buf); assert.equal(r.length, 30); assert.deepEqual(r[2].size, SIZE['photo12mp.jpg']);
});
await check('page number: value equals what is shown after every move; typed "12" goes to 12 once; Enter, leaving, touch size', async (go) => {
  const p = await go(); const jpg = readFileSync(fx('meta.jpg')); await add(p, Array.from({ length: 14 }, (_, i) => ({ name: `I${i + 1}.jpg`, mimeType: 'image/jpeg', buffer: jpg }))); await pickTarget(p, 'PDF'); await ready(p);
  const same = async (l) => { await p.waitForTimeout(80); assert.deepEqual(await p.locator('.pages label.no').evaluateAll((e) => e.filter((x) => x.firstChild.textContent !== String(+x.querySelector('select').value + 1)).length), 0, l); };
  const sel = (n) => p.getByRole('combobox', { name: `Page number, I${n}.jpg`, exact: true }), at = async (n) => (await names(p)).indexOf(`I${n}.jpg`) + 1;
  await sel(1).focus(); await sel(1).selectOption('2'); await same('pick'); await p.getByRole('button', { name: 'Up, I1.jpg', exact: true }).click(); await same('up'); await p.getByRole('button', { name: 'Remove I2.jpg', exact: true }).click(); await same('remove'); assert.equal(await at(1), 1);
  const before = await names(p); await sel(3).focus(); await p.keyboard.press('1'); await p.keyboard.press('2'); assert.deepEqual(await names(p), before, 'nothing moves while typing');
  await p.waitForFunction(() => [...document.querySelectorAll('.pages .fn')][11]?.title === 'I3.jpg'); await same('typed'); assert.equal(await p.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Page number, I3.jpg');
  await sel(5).focus(); await p.keyboard.press('1'); await p.keyboard.press('0'); await p.keyboard.press('Enter'); await p.waitForTimeout(100); assert.equal(await at(5), 10, 'Enter'); await same('enter');
  await sel(6).focus(); await p.keyboard.press('8'); await p.locator('#sg-act').focus(); await p.waitForTimeout(100); assert.equal(await at(6), 8, 'leaving'); assert.equal(await p.evaluate(() => document.activeElement.id), 'sg-act'); await same('leave');
  // a number still waiting when a button is pressed: one click is enough, also when the press outlasts the 1 s pause
  const btn = (l) => p.getByRole('button', { name: l, exact: true });
  let l0 = await names(p); await sel(7).focus(); await p.keyboard.press('3'); await btn('Remove I7.jpg').click(); await same('typed, then its own remove'); assert.deepEqual(await names(p), l0.filter((x) => x !== 'I7.jpg'), 'one click removes');
  l0 = await names(p); await sel(8).focus(); await p.keyboard.press('2'); await btn('Remove I9.jpg').click(); await same('typed, then another remove'); assert.equal(await at(8), 2); assert.deepEqual((await names(p)).toSorted(), l0.filter((x) => x !== 'I9.jpg').toSorted());
  await p.waitForTimeout(1200); // Firefox joins digits typed within 1 s, across selects
  await sel(8).focus(); await p.keyboard.press('5'); await btn('Up, I8.jpg').click(); await same('typed, then up'); assert.equal(await at(8), 4, 'up counts from the typed number');
  l0 = await names(p); await sel(10).focus(); await p.keyboard.press('3'); await btn('Remove I10.jpg').hover(); await p.mouse.down(); await p.waitForTimeout(1200); assert.deepEqual(await names(p), l0, 'nothing moves under a press'); await p.mouse.up(); await same('long press'); assert.equal(await at(10), 0, 'long press removes');
  await sel(11).focus(); await p.keyboard.press('2'); await btn('Remove I11.jpg').hover(); await p.mouse.down(); await p.mouse.move(2, 2); await p.mouse.up(); await p.waitForTimeout(1200); assert.equal(await at(11), 2, 'let go elsewhere: the number applies'); await same('let go elsewhere');
  const box = await sel(1).evaluate((e) => { const r = e.getBoundingClientRect(); return [r.width, r.height]; }); assert.ok(box[0] >= 44 && box[1] >= 44, 'target ' + box);
});
await check('back to a file while its name is still fading out: nothing stays pinned, no sideways scroll at 320', async (go) => {
  const p = await go(); await add(p, ['meta.jpg']); await pickTarget(p, 'PNG'); await act(p).click(); await done(p); await add(p, ['sample.docx']); // a result, so the preview (authored margin:0) is covered too
  await p.locator('.log .fn').nth(1).waitFor(); await p.waitForTimeout(1200);
  const styles = () => p.evaluate(() => [...document.querySelectorAll('.stage [style]:not([style=""])')].map((e) => `${e.tagName}.${e.getAttribute('class')} ${e.style.position}|${e.style.width}|${e.style.opacity}|${e.style.margin}|${e.style.pointerEvents}`).sort());
  await p.locator('.log .fn').first().click(); await p.waitForTimeout(1200); const was = await styles(); assert.ok(was.some((x) => x.startsWith('FIGURE') && x.includes('|0px|')), 'preview on stage: ' + was);
  for (const at of ['first moment', 'mid-fade']) { // away and back inside one fade; detail 1 = a pointer click (keyboard has no fade)
    const pinned = await p.evaluate(async (mid) => {
      const f = document.querySelectorAll('.log .fn'), hit = (e) => e.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })), nm = document.querySelector('.stage .sg-name');
      hit(f[1]); await Promise.resolve(); for (let i = 0; mid && i < 30 && nm.style.position !== 'absolute'; i++) await new Promise((r) => setTimeout(r, 5));
      const m = nm.style.position === 'absolute'; hit(f[0]); return m;
    }, at === 'mid-fade');
    if (at === 'mid-fade') assert.ok(pinned, 'caught mid-fade'); // at the first moment the fade may or may not have begun (WebKit)
    await p.waitForTimeout(1200); assert.deepEqual(await styles(), was, at);
  }
  await p.setViewportSize({ width: 320, height: 800 }); await p.waitForTimeout(100); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
});
for (const lang of ['en', 'tr']) await check(`remove on a set names its images when other files are listed (${lang})`, async (go) => {
  const p = await go({}, lang); await add(p, ['meta.jpg', 'meta.jpg', 'meta.jpg']); await pickTarget(p, 'PDF'); await ready(p); await act(p).click(); await done(p);
  const rm = p.locator('.stage .acts button').last(); assert.equal(await rm.textContent(), lang === 'tr' ? 'Hepsini kaldır' : 'Remove all');
  await add(p, ['sample.docx']); await p.locator('.log:not(.pages) .fn').first().click(); // back to the set
  const want = lang === 'tr' ? '3 görseli kaldır' : 'Remove 3 images'; await p.waitForFunction((w) => [...document.querySelectorAll('.stage .acts button')].at(-1)?.textContent === w, want);
  for (const w of [320, 375, 768, 1024, 1440]) { await p.setViewportSize({ width: w, height: 800 }); await p.waitForTimeout(60); const f = await rm.evaluate((e) => [e.getBoundingClientRect().right, document.querySelector('.stage .sg-main').getBoundingClientRect().right, document.documentElement.scrollWidth, innerWidth]); assert.ok(f[0] <= f[1] && f[2] <= f[3], `fits at ${w}: ${f}`); }
  await rm.click(); await p.waitForFunction(() => !document.querySelector('.stage .pg')); assert.match(await p.locator('.stage').textContent(), /sample/, 'the other file stays');
});
for (const lang of ['en', 'tr']) await check(`result line ${lang}: page count inside the card, 320–1440, 3 and 12 pages`, async (go) => {
  for (const k of [3, 12]) {
    const p = await go({}, lang); // 12 × 7.4 MB: figure and "from" both at their longest usual width
    await p.setInputFiles('[data-testid=pick]', Array(k).fill(fx(k === 12 ? 'big15mp.jpg' : 'meta.jpg'))); await pickTarget(p, 'PDF'); await ready(p); await act(p).click(); await done(p); await p.waitForTimeout(600);
    for (const w of [320, 360, 375, 390, 767, 768, 900, 1024, 1100, 1280, 1440]) {
      await p.setViewportSize({ width: w, height: 800 }); await p.waitForTimeout(60);
      const m = await p.evaluate(() => { const c = document.querySelector('.stage .sg-main'), s = getComputedStyle(c), edge = c.getBoundingClientRect().right - parseFloat(s.paddingRight), out = []; for (const e of document.querySelectorAll('.stage .sg-meter .fig, .stage .sg-meter .from, .stage .sg-meter .pg, .stage .acts button')) { const r = document.createRange(); r.selectNodeContents(e); if (r.getBoundingClientRect().right > edge + 0.5 || r.getBoundingClientRect().left < c.getBoundingClientRect().left + parseFloat(s.paddingLeft) - 0.5) out.push(e.textContent + ' ' + r.getBoundingClientRect().right + '>' + edge); } return { out, pg: document.querySelector('.stage .pg').textContent, rm: [...document.querySelectorAll('.stage .acts button')].at(-1).textContent }; });
      assert.deepEqual(m.out, [], `${k} pages at ${w}`); assert.equal(m.pg, `${k} ${lang === 'tr' ? 'sayfa' : 'pages'}`); assert.equal(m.rm, lang === 'tr' ? 'Hepsini kaldır' : 'Remove all');
      if (OUT && name === 'chromium' && [320, 1024].includes(w)) await p.screenshot({ path: `${OUT}/result-${lang}-${k}-${w}.png` });
    }
    if (k === 3) await p.context().close();
  }
});
await check('two broken images in a row: the second message names only the page that is broken now', async (go) => {
  const p = await go(); await add(p, ['corrupt.png', 'meta.jpg', { name: 'second.png', mimeType: 'image/png', buffer: readFileSync(fx('corrupt.png')) }, 'sample.png']); await pickTarget(p, 'PDF'); await ready(p);
  await act(p).click(); await p.locator('.pages p.err').waitFor({ timeout: 60000 }); await act(p).click(); await p.waitForFunction(() => /second\.png/.test(document.querySelector('.stage .sg-say h2')?.textContent || '')); await p.waitForTimeout(1500);
  const said = (await p.evaluate(() => window.__live)).filter((x) => /couldn/.test(x)).at(-1); assert.ok(said.startsWith('Page 2, second.png'), said);
  p.errs = p.errs.filter((e) => !/convy/.test(e));
});
await check('images the browser can’t draw keep their format name', async (go) => {
  const p = await go(); await add(p, ['meta.jpg', 'corrupt.png', { name: 'bomb.png', mimeType: 'image/png', buffer: readFileSync(fx('bomb256mp.png')) }]); await pickTarget(p, 'PDF'); await ready(p); await p.waitForFunction(() => document.querySelector('.pages canvas.ok')); await p.waitForTimeout(600);
  assert.deepEqual(await p.locator('.pages .th').evaluateAll((e) => e.map((x) => x.textContent)), ['', 'PNG', 'PNG']);
});
// an ICC profile is the last object of a one-page PDF: its bytes sit right before the real xref
const fakeXref = (() => {
  const src = readFileSync(fx('meta.jpg')), parts = [src.subarray(0, 2)]; let i = 2;
  const icc = Buffer.alloc(700, 32); icc.write('RGB ', 16, 'latin1');
  icc.write('\nendstream\nendobj\nxref\n0 8\n0000000000 65535 f \n' + Array.from({ length: 7 }, (_, k) => String(k * 40).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<</Size 8/Root 1 0 R>>\nstartxref\n17\n%%EOF\n9 0 obj\n<</Type/Page>>\nendobj\n', 200, 'latin1');
  const body = Buffer.concat([Buffer.from('ICC_PROFILE\0\x01\x01', 'latin1'), icc]), app2 = Buffer.alloc(4); app2.writeUInt16BE(0xffe2); app2.writeUInt16BE(body.length + 2, 2);
  while (src[i + 1] !== 0xda) { const end = i + 2 + src.readUInt16BE(i + 2); if (src[i + 1] !== 0xe2) parts.push(src.subarray(i, end)); i = end; }
  return { icc, buf: Buffer.concat([parts[0], app2, body, ...parts.slice(1), src.subarray(i)]) };
})();
await check('ICC profile holding fake xref / startxref text: pages, order and profile bytes intact', async (go) => {
  const p = await go(); await add(p, ['sample.heic', { name: 'fake.jpg', mimeType: 'image/jpeg', buffer: fakeXref.buf }, 'photo12mp.jpg']); await pickTarget(p, 'PDF'); await ready(p);
  await act(p).click(); await done(p); const o = await dl(p, () => act(p).click()), r = await read(p, o.buf);
  assert.deepEqual(r.map((x) => x.size), [SIZE['sample.heic'], SIZE['meta.jpg'], SIZE['photo12mp.jpg']]); assert.ok(r[1].top[0] > 180 && r[1].bottom[2] > 180, 'page 2 drawn');
  // every entry of the real (last) table points at its own object, and the profile is in the file unchanged
  const s = o.buf.toString('latin1'), at = +/startxref\n(\d+)\n%%EOF\n$/.exec(s)[1], rows = s.slice(at).match(/\d{10} 00000 n/g);
  rows.forEach((x, k) => assert.ok(s.startsWith(`${k + 1} 0 obj\n`, +x.slice(0, 10)), 'xref entry ' + (k + 1))); assert.ok(o.buf.includes(fakeXref.icc), 'profile bytes');
});
await check('Stop, files added later, another format, back to one image', async (go) => {
  const p = await go(); await add(p, ['photo12mp.jpg', 'sample.heic', 'sample.png']); await pickTarget(p, 'PDF'); await ready(p);
  await act(p).click(); await p.waitForFunction(() => document.querySelector('.pages button[disabled]')); await p.waitForFunction(() => /^Stop/.test(document.getElementById('sg-act').textContent)); await act(p).click();
  await p.waitForFunction(() => /^Convert/.test(document.getElementById('sg-act').textContent)); assert.equal(await p.locator('.pages button[disabled]').count(), 0);
  await add(p, ['meta.jpg']); await p.waitForFunction(() => document.querySelectorAll('.pages li').length === 4); assert.equal((await names(p))[3], 'meta.jpg');
  await act(p).click(); await done(p); const r = await read(p, (await dl(p, () => act(p).click())).buf);
  assert.equal(r.length, 4); assert.deepEqual([r[0].size, r[1].size, r[3].size], [SIZE['photo12mp.jpg'], SIZE['sample.heic'], SIZE['meta.jpg']]);
  await p.locator('[data-testid=sec]').click(); await pickTarget(p, 'PDF'); await ready(p); await pickTarget(p, 'WEBP'); // the finished set stays, its copy opens into single rows
  await p.waitForFunction(() => document.querySelectorAll('[data-testid=item]').length === 5); assert.equal(await p.locator('[data-testid=item][data-st=done]').count(), 1);
});
await check('TR pair page; two images, one removed → a plain single-image PDF', async (go) => {
  const p = await go({}, 'tr'); await p.goto(new URL('/tr/donustur/jpg-pdf/', p.url()).href); await p.waitForFunction(() => window.__convyReady);
  await add(p, ['photo12mp.jpg', 'meta.jpg']); await ready(p); assert.equal(await p.locator('.stage .pset input:checked + span').textContent(), 'Tek PDF'); assert.equal(await p.locator('#pp-h').textContent(), 'Sayfa sırası');
  await p.getByRole('button', { name: 'Kaldır, meta.jpg' }).click(); await p.waitForFunction(() => !document.querySelector('.pages') && !document.querySelector('.stage .pset'));
  assert.equal(await p.evaluate(() => document.activeElement.id), 'sg-act');
  await act(p).click(); await done(p); const o = await dl(p, () => act(p).click()); assert.equal(o.name, 'photo12mp.pdf'); assert.deepEqual((await read(p, o.buf)).map((x) => x.size), [SIZE['photo12mp.jpg']]);
});
for (const [lang, theme] of [['en', 'light'], ['tr', 'dark']]) await check(`layout ${lang} ${theme}: no sideways scroll, targets, axe`, async (go) => {
  const p = await go({ colorScheme: theme, reducedMotion: 'reduce', storageState: { cookies: [], origins: [{ origin: new URL(BASE).origin, localStorage: [{ name: 'convy-theme', value: theme }] }] } }, lang); const long = { name: 'IMG_20261225_143205_a_rather_long_photo_name_from_a_phone.jpg', mimeType: 'image/jpeg', buffer: readFileSync(fx('photo12mp.jpg')) };
  await add(p, [long, 'sample.png', 'sample.heic', 'meta.jpg']); await pickTarget(p, 'PDF'); await ready(p); assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), theme);
  for (const w of [320, 375, 768, 1024, 1440]) {
    await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(150);
    const m = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, small: [...document.querySelectorAll('.pages button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width < 24 || r.height < 24; }).length, volt: [...document.querySelectorAll('[data-volt]')].filter((e) => e.offsetWidth).length }));
    assert.ok(m.sw <= m.cw, `overflow at ${w}: ${m.sw}`); assert.equal(m.small, 0); assert.ok(m.volt <= 3);
    if (OUT && name === 'chromium') await p.screenshot({ path: `${OUT}/${lang}-${theme}-${w}.png`, fullPage: w < 768, animations: 'disabled' });
  }
  if (AXE) { await p.evaluate(readFileSync(AXE, 'utf8')); const v = await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }).then((r) => r.violations.map((x) => x.id + ' ' + x.nodes[0].target))); assert.deepEqual(v, []); }
});
console.log(JSON.stringify({ browser: name, res }, null, 1));
await browser.close(); process.exit(errs.length ? 1 : 0);
