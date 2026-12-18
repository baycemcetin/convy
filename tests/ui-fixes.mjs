// UI/UX + a11y fixes of the 2026-12-17 audit (UX-1/2/3/5/7/17, A11-1/2/4/7/8/9, QA-2/5/6/8/9), through the real UI.
// Usage: node tests/ui-fixes.mjs [chromium|firefox|webkit]   (preview on URL0, default http://localhost:4321/). Exit 1 on any failed check.
import { chromium, firefox, webkit } from 'playwright-core';
const name = process.argv[2] || 'chromium';
const URL0 = process.env.URL0 || 'http://localhost:4321/';
const browser = await { chromium, firefox, webkit }[name].launch();
const res = []; const ok = (id, pass, note = '') => { res.push({ id, pass: !!pass, note }); };
const errs = [];
async function open(opts = {}) {
  const ctx = await browser.newContext({ acceptDownloads: true, ...opts }); const page = await ctx.newPage();
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(URL0); await page.waitForFunction(() => window.__convyReady); return page;
}
const live = (p) => p.evaluate(() => document.getElementById('live').textContent);
const focusInfo = (p) => p.evaluate(() => { const a = document.activeElement; return { tag: a?.tagName, name: a?.getAttribute('name'), id: a?.id, tid: a?.dataset?.testid }; });
const ids = (p) => p.evaluate(() => [...document.querySelectorAll('.stage .tpick input[type=radio]')].map((r) => r.name));

// A11-7 / QA-2: two files, keyboard pick on file 1 → stage stays, focus stays; "Next file" → file 2 picker focused + announced
{
  const p = await open();
  await p.setInputFiles('[data-testid=pick]', ['tests/fixtures/sample.png', 'tests/fixtures/sample.wav']);
  await p.locator('.stage .tpick').waitFor();
  const n1 = (await ids(p))[0];
  await p.locator('.stage .tpick input[type=radio]').first().focus(); await p.keyboard.press('Space');
  await p.waitForTimeout(1600); // past the 1200 ms dwell that used to move the stage on
  const f = await focusInfo(p); const n2 = (await ids(p))[0];
  ok('A11-7 pick keeps stage + focus', f.tag === 'INPUT' && f.name === n1 && n2 === n1, JSON.stringify({ f, n1, n2 }));
  const nb = p.locator('[data-testid=sec]'); ok('A11-7 Next file shown', (await nb.count()) === 1 && /Next file/.test(await nb.textContent()));
  await nb.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  const g = await focusInfo(p); const say = await live(p);
  ok('A11-7 Next file focuses file 2 format', g.tag === 'INPUT' && g.name && g.name !== n1, JSON.stringify(g));
  ok('A11-7 Next file announced', /sample\.wav, file 2 of 2/.test(say), say);
  // QA-6: with 2 jobs the queue header offers Stop all
  await p.locator('.stage .tpick .chip', { hasText: /^MP3$/ }).click();
  await p.locator('#sg-act').click(); await p.waitForTimeout(150);
  // QA-5: leaving while a job runs is refused once (synthetic beforeunload is cancelable)
  const prevented = await p.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); dispatchEvent(e); return e.defaultPrevented; });
  ok('QA-5 beforeunload while running', prevented);
  await p.context().close();
}

// UX-1 / UX-2 / UX-3 / UX-7: one image to JPG, Save, Another format
{
  const p = await open();
  await p.setInputFiles('[data-testid=pick]', 'tests/fixtures/sample.png');
  await p.locator('.stage .tpick .chip', { hasText: /^JPG$/ }).click();
  await p.locator('#sg-act').click();
  await p.locator('#sg-act', { hasText: /^Save$/ }).waitFor({ timeout: 20000 });
  ok('UX-3 result titled by output', /sample\.jpg/.test(await p.locator('.sg-name:not([inert])').textContent()));
  ok('UX-3 big figure says from what', /from \d/.test(await p.locator('.sg-meter:not([inert]) .from').textContent()));
  // R1: the result figure and "from …" never run under the preview tile (1024/1280/1440/390, real value and a 999.9 MB edge value)
  for (const w of [1024, 1280, 1440, 390]) {
    await p.setViewportSize({ width: w, height: w < 600 ? 844 : 900 }); await p.waitForTimeout(150);
    for (const fake of [null, '999.9']) {
      const m = await p.evaluate((fake) => {
        const main = document.querySelector('.sg-main'), T = main.querySelector('.pv.tile')?.getBoundingClientRect(), met = main.querySelector('.sg-meter:not([inert])');
        if (!T) return { over: -1 };
        const fig = met.querySelector('.fig'), from = met.querySelector('.from'), keep = [fig.firstChild.textContent, from.textContent];
        if (fake) { fig.firstChild.textContent = fake; from.textContent = from.textContent.replace(/[\d.,]+/, fake); }
        const over = Math.max(...[fig, from].map((e) => { const R = e.getBoundingClientRect(); const ox = Math.min(R.right, T.right) - Math.max(R.left, T.left), oy = Math.min(R.bottom, T.bottom) - Math.max(R.top, T.top); return ox > 0 && oy > 0 ? Math.round(ox) : 0; }));
        const out = Math.round(Math.max(fig.getBoundingClientRect().right, from.getBoundingClientRect().right) - main.getBoundingClientRect().right);
        fig.firstChild.textContent = keep[0]; from.textContent = keep[1]; return { over, out, sw: document.documentElement.scrollWidth };
      }, fake);
      ok(`R1 no figure/preview overlap ${w}${fake ? ' 999.9 MB' : ''}`, m.over === 0 && m.out <= 0 && m.sw <= w, JSON.stringify(m));
    }
  }
  await p.setViewportSize({ width: 1280, height: 720 });
  ok('UX-7 engine wording', !/· saved/.test(await p.locator('.stage .readout').textContent()), await p.locator('.stage .readout').textContent());
  const dl = p.waitForEvent('download'); await p.locator('#sg-act').click(); await dl; await p.waitForTimeout(300);
  ok('UX-2 save announced', /sample\.jpg saved\./.test(await live(p)), await live(p));
  ok('UX-2 slot steps down to Save again', (await p.locator('#sg-act').textContent()) === 'Save again' && !(await p.locator('#sg-act').getAttribute('class')).includes('prim'));
  const ag = p.locator('[data-testid=sec]'); ok('UX-1 Another format on result', /Another format/.test(await ag.textContent()));
  await ag.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  const f = await focusInfo(p); const rows = await p.locator('.log .row').count();
  ok('UX-1 new row + focus in its format', rows === 2 && f.tag === 'INPUT' && /^to-/.test(f.name || ''), JSON.stringify({ rows, f }));
  ok('UX-1 announced', /Choose a format/.test(await live(p)), await live(p));
  const ch = await p.locator('.stage .tpick .chip:not(.more) span').allTextContents();
  ok('R4 the format just made goes last', !ch.includes('JPG') && (await p.locator('.stage .tpick select option', { hasText: /JPG/ }).count()) === 1, ch.join(' '));
  ok('UX-1 the result stays', (await p.locator('.log .row').first().textContent()).includes('sample.jpg') || (await p.locator('.log').textContent()).includes('Save'));
  // UX-5 + A11-2: More formats has full names and the long tail apart; kind word capitalised in EN, never "İ"
  const og = await p.locator('.stage .tpick select optgroup').evaluateAll((g) => g.map((x) => x.label));
  const txt = await p.locator('.stage .tpick select').textContent();
  ok('A11-2 optgroup capitalised in page language', og.length && og.every((l) => !/İ/.test(l)), og.join(' | '));
  ok('UX-5 full names + special-purpose group', /JXL · JPEG XL/.test(txt) && og.some((l) => /special-purpose/.test(l)), og.join(' | '));
  await p.context().close();
}

// A11-2 again under a Turkish browser locale (the original fault)
{
  const p = await open({ locale: 'tr-TR' });
  await p.setInputFiles('[data-testid=pick]', 'tests/fixtures/sample.png'); await p.locator('.stage .tpick select').waitFor();
  const og = await p.locator('.stage .tpick select optgroup').evaluateAll((g) => g.map((x) => x.label));
  ok('A11-2 tr-TR browser, EN page: "Images"', og.includes('Images') && !og.some((l) => /İ/.test(l)), og.join(' | '));
  // QA-8: GIF to a still format warns about the first frame
  const gif = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
  await p.setInputFiles('[data-testid=pick]', { name: 'anim.gif', mimeType: 'image/gif', buffer: gif });
  await p.waitForTimeout(500);
  await p.locator('.log .nm-b', { hasText: 'anim.gif' }).click(); await p.waitForTimeout(400);
  const chip = p.locator('.stage .tpick .chip', { hasText: /^PNG$/ }); if (await chip.count()) await chip.click(); else await p.locator('.stage .tpick select').selectOption('PNG');
  await p.waitForTimeout(400);
  ok('QA-8 first-frame note', /first frame/.test(await p.locator('.sg-foot').textContent()), await p.locator('.sg-foot').textContent());
  // A11-8: name buttons ≥ 24 px
  const hs = await p.locator('.row .nm-b').evaluateAll((b) => b.map((x) => x.getBoundingClientRect().height));
  ok('A11-8 name buttons >= 24 px', hs.length && hs.every((h) => h >= 24), hs.join(','));
  await p.context().close();
}

// A11-4 / QA-9 / R3: a PNG signature over garbage fails with the reason, announced; the way out is Remove (described by the reason), never Try again
for (const lang of ['', 'tr/']) {
  const p = await open(); if (lang) { await p.goto(URL0 + lang); await p.waitForFunction(() => window.__convyReady); }
  const bad = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(4000, 7)]);
  await p.setInputFiles('[data-testid=pick]', { name: 'broken.png', mimeType: 'image/png', buffer: bad });
  const chip = p.locator('.stage .tpick .chip', { hasText: /^JPG$/ });
  const shown = await chip.waitFor({ timeout: 8000 }).then(() => true, () => false);
  const L = lang ? { rm: /^Kaldır$/, again: /Yeniden dene/, add: /Dosya ekle/, why: /okuyamıyor/ } : { rm: /^Remove$/, again: /Try again/, add: /Add files/, why: /can’t read this file/ };
  if (shown) {
    await chip.click(); await p.locator('#sg-act').click();
    await p.locator('#sg-act', { hasText: L.rm }).waitFor({ timeout: 20000 });
    await p.waitForTimeout(1500);
    const d = await p.locator('#sg-act').getAttribute('aria-describedby'); const say = await live(p);
    ok(`R3/A11-4 ${lang || 'en'} primary is Remove, described by the reason`, d === 'sg-err' && L.why.test(await p.locator('#sg-err').textContent()), d);
    ok(`R3 ${lang || 'en'} no Try again`, (await p.getByRole('button', { name: L.again }).count()) === 0);
    // N1: one way out on the stage (Remove); Add files only once on the page (the bar under the stage), never twice stacked
    const adds = await p.getByRole('button', { name: L.add }).evaluateAll((b) => b.filter((e) => e.offsetParent && !e.closest('[inert]')).length);
    ok(`N1 ${lang || 'en'} no secondary on the error stage, one Add files`, (await p.locator('.stage [data-testid=sec]').count()) === 0 && adds === 1, `adds=${adds}`);
    if (!lang) ok('A11-4/QA-9 reason announced', /couldn’t convert: unreadable file|untouched/.test(say), say);
    await p.locator('#sg-act').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
    const f = await focusInfo(p); ok(`R3 ${lang || 'en'} Remove → Choose files focused`, f.tid === 'choose', JSON.stringify(f));
  } else ok('A11-4 broken.png reached the picker', false, 'UX-15 path: silent drop (out of scope)');
  await p.context().close();
}
// N2: the engine download fails on a WAV → MP3: the reason names the audio & video engine (the readout's name), the readout shows no frozen %
for (const [lang, w] of name === 'webkit' ? [] : [['', 1280], ['tr/', 390]]) { // WebKit: Playwright routes never reach worker fetches, so the abort cannot be simulated there
  const p = await open({ viewport: { width: w, height: w < 600 ? 844 : 900 } }); if (lang) { await p.goto(URL0 + lang); await p.waitForFunction(() => window.__convyReady); }
  await p.context().route('**/engines/ffmpeg*/**', (r) => r.abort()); // context level: WebKit sends worker fetches past a page route
  await p.setInputFiles('[data-testid=pick]', 'tests/fixtures/sample.wav');
  await p.locator('.stage .tpick .chip', { hasText: /^MP3$/ }).click(); await p.locator('#sg-act').click();
  await p.locator('#sg-err').waitFor({ timeout: 30000 }); await p.waitForTimeout(1200);
  const err = await p.locator('#sg-err').textContent(), ro = await p.locator('.stage .readout').textContent(), say = await live(p);
  const nm = lang ? /^Ses ve video motoru hazırlanamadı/ : /get the audio & video engine ready/;
  ok(`N2 ${lang || 'en'} ${w} reason names the audio & video engine`, nm.test(err.trim()) && !/the video engine|^Video motoru/.test(err.trim()), err);
  ok(`N2 ${lang || 'en'} ${w} readout: same name, no %`, (lang ? /Ses ve video motoru · /.test(ro) : /Audio & video engine · /.test(ro)) && !/%/.test(ro), ro);
  ok(`N2 ${lang || 'en'} ${w} announcement`, !/Video engine|Video motoru/.test(say), say);
  await p.context().close();
}

// N3: picking a format (and pressing Convert) leaves the file name still: same node, never faded; the result's own name does cross-fade
{
  const p = await open();
  await p.setInputFiles('[data-testid=pick]', 'tests/fixtures/sample.png'); await p.locator('.stage .tpick').waitFor(); await p.waitForTimeout(500);
  await p.evaluate(() => { window.__nm = document.querySelector('.sg-name'); window.__lo = 1; const f = () => { const o = +getComputedStyle(window.__nm).opacity; if (o < window.__lo) window.__lo = o; window.__raf = requestAnimationFrame(f); }; f(); });
  await p.locator('.stage .tpick .chip', { hasText: /^JPG$/ }).click(); await p.waitForTimeout(700);
  const a = await p.evaluate(() => ({ same: window.__nm.isConnected && document.querySelectorAll('.sg-name').length === 1, lo: window.__lo }));
  ok('N3 format pick: name not re-rendered, never faded', a.same && a.lo === 1, JSON.stringify(a));
  await p.locator('#sg-act').click(); await p.locator('#sg-act', { hasText: /^Save$/ }).waitFor({ timeout: 20000 }); await p.waitForTimeout(600);
  const b = await p.evaluate(() => ({ swapped: !window.__nm.isConnected, name: document.querySelector('.sg-name:not([inert])').textContent }));
  ok('N3 the result name still cross-fades in', b.swapped && /sample\.jpg/.test(b.name), JSON.stringify(b));
  await p.context().close();
}

// R2: a result with another file still waiting for a format offers Next file (explicit; the stage does not move on by itself)
{
  const p = await open();
  await p.setInputFiles('[data-testid=pick]', ['tests/fixtures/sample.png', 'tests/fixtures/sample.wav', 'tests/fixtures/sample.mp3']);
  await p.locator('.stage .tpick .chip', { hasText: /^JPG$/ }).click(); await p.locator('#sg-act').click();
  await p.locator('#sg-act', { hasText: /^Save$/ }).waitFor({ timeout: 20000 }); await p.waitForTimeout(1600);
  const nb = p.locator('[data-testid=sec]');
  ok('R2 result offers Next file', (await p.locator('#sg-act').textContent()) === 'Save' && /^Next file$/.test(await nb.textContent()));
  await nb.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  const g = await focusInfo(p); const say = await live(p);
  ok('R2 Next file focuses the waiting file format', g.tag === 'INPUT' && /^to-/.test(g.name || ''), JSON.stringify(g));
  ok('R2 Next file announced', /sample\.wav, file 2 of 3/.test(say), say);
  await p.context().close();
}

// A11-9: 320 px, no sideways scroll; A11-1: /convert/ goes h1 → h2
{
  const p = await open({ viewport: { width: 320, height: 640 } });
  const o = await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  ok('A11-9 320 px reflow', o[0] <= o[1], o.join(' > '));
  await p.goto(URL0 + 'convert/');
  const hs = await p.evaluate(() => [...document.querySelectorAll('main h1, main h2, main h3')].map((h) => h.tagName));
  ok('A11-1 /convert/ heading order', hs[0] === 'H1' && hs[1] === 'H2', hs.slice(0, 4).join(','));
  await p.context().close();
}

// A11b-1 / QA2-2: a finished result stays on the stage while another file still waits for a format (Save never silently becomes Convert)
{
  const p = await open();
  await p.setInputFiles('[data-testid=pick]', ['tests/fixtures/sample.png', 'tests/fixtures/sample.wav']);
  await p.locator('.stage .tpick').waitFor();
  await p.locator('.stage .tpick .chip', { hasText: /^JPG$/ }).click(); await p.click('#sg-act');
  await p.locator('.stage .pill').waitFor({ timeout: 60000 });
  const a = (await p.textContent('#sg-act')).trim(); await p.waitForTimeout(4000);
  const b = (await p.textContent('#sg-act')).trim();
  ok('A11b-1 result stays pinned', /^Save/.test(a) && a === b, `${a} > ${b}`);
  await p.setInputFiles('[data-testid=pick]', 'tests/fixtures/sample.mp3'); // adding a file is the user's own act: the stage moves to it
  await p.locator('.stage .tpick').waitFor({ timeout: 5000 }).then(() => ok('A11b-1 added file takes the stage', true), () => ok('A11b-1 added file takes the stage', false));
  await p.context().close();
}
{
  const p = await open();
  await p.setInputFiles('[data-testid=pick]', ['tests/fixtures/sample.png', 'tests/fixtures/sample.wav']);
  await p.locator('.stage .tpick').waitFor();
  await p.locator('.stage .tpick .chip', { hasText: /^JPG$/ }).click(); await p.click('#sg-act');
  await p.locator('.stage .pill').waitFor({ timeout: 60000 });
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#sg-act')]);
  ok('QA2-2 Save gives the staged file', /\.jpg$/.test(dl.suggestedFilename()), dl.suggestedFilename());
  await p.context().close();
}

// A11-3 (2.5.3): the More formats select's name contains its visible text, also once a tail format is chosen
{
  const p = await open(); await p.setInputFiles('[data-testid=pick]', 'tests/fixtures/sample.png'); await p.locator('.stage .tpick select').waitFor({ state: 'attached' });
  const sel = p.locator('.stage .tpick select'); const v0 = await sel.getAttribute('aria-label'); ok('A11-3 name = visible (idle)', v0 === (await sel.locator('xpath=..').locator('span').first().textContent()), v0);
  const o = await sel.locator('option[value]:not([value=""])').first().getAttribute('value'); await sel.selectOption(o);
  const vis = (await sel.locator('xpath=..').locator('span').first().textContent()).trim();
  ok('A11-3 name = visible (chosen)', (await sel.getAttribute('aria-label')) === vis && vis === o, `${await sel.getAttribute('aria-label')} / ${vis} / ${o}`);
  await p.context().close();
}

await browser.close();
const fail = res.filter((r) => !r.pass);
console.log(JSON.stringify({ browser: name, pass: res.length - fail.length, of: res.length, fail, errs }, null, 1));
process.exit(fail.length || errs.length ? 1 : 0);
