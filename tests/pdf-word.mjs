// PDF → Word (DOCX) through the real UI, one browser per run (DECISIONS 2026-12-21 K2). The DOCX is saved and checked outside the app:
// ZIP opens (fflate), every XML part parses (the browser's DOMParser), the text reads back (headings, lists, bold, Turkish letters,
// picture, table cells as paragraphs, page 2), macOS textutil reads it when present. Refusals: password, damaged, scanned, > 500 pages.
// Nothing leaves the device: every request during a job is same-origin GET. Usage: node tests/pdf-word.mjs [chromium|firefox|webkit]
// (`npm run preview` on :4321, or URL0=http://127.0.0.1:<port>/)
import { readFileSync, writeFileSync, mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { unzipSync, strFromU8 } from 'fflate';
import { chromium } from 'playwright-core';
import { BASE, launch, snap } from './qa2-lib.mjs';

const name = process.argv[2] || 'chromium';
const T = JSON.parse(readFileSync('src/i18n/metin.json', 'utf8'));
const tmp = mkdtempSync(join(tmpdir(), 'convy-pdf-word-'));
const big = join(tmp, 'pages501.pdf');
{ // 501 short pages: over the 500-page ceiling (pdf.worker.ts DOCX_MAX_PAGES, err.pages copy)
  const b = await chromium.launch(), p = await b.newPage();
  await p.setContent('<style>p{break-after:page;margin:0}</style>' + Array.from({ length: 501 }, (_, i) => `<p>Page ${i + 1}</p>`).join(''));
  writeFileSync(big, await p.pdf({ format: 'A6' })); await b.close();
}
for (const l of ['en', 'tr']) assert.match(T[l].err.pages, /500/, 'err.pages states the ceiling');

const browser = await launch(name);
const ctx = await browser.newContext({ acceptDownloads: true });
const res = [], reqs = [];
ctx.on('request', (r) => reqs.push({ url: r.url(), m: r.method() }));
async function pairPage(lang) {
  const p = await ctx.newPage(); p.errs = [];
  p.on('console', (m) => m.type() === 'error' && p.errs.push(m.text())); p.on('pageerror', (e) => p.errs.push(String(e)));
  await p.goto(BASE + (lang === 'en' ? 'convert/pdf-to-word/' : 'tr/donustur/pdf-word/')); await p.waitForFunction(() => window.__convyReady);
  return p;
}
async function convert(p, file, { save = true, timeout = 120000 } = {}) {
  await p.setInputFiles('[data-testid=pick]', file.startsWith('/') ? file : `tests/fixtures/${file}`);
  await p.waitForFunction(() => document.getElementById('sg-act')?.getAttribute('aria-disabled') !== 'true');
  await p.waitForFunction(() => document.querySelector('.stage .sg-foot .note') && document.querySelector('.stage .tpick input:checked'), null, { timeout: 5000 }).catch(() => {}); // entry transitions
  const note = await p.evaluate(() => document.querySelector('.stage .sg-foot .note')?.textContent);
  const chip = await p.evaluate(() => document.querySelector('.stage .tpick input:checked')?.value);
  const n0 = reqs.length, t0 = Date.now(); await p.click('#sg-act');
  await p.waitForFunction(() => /Save|Kaydet/.test(document.getElementById('sg-act')?.textContent || '') || document.querySelector('.stage .sg-say .err'), null, { timeout });
  const ms = Date.now() - t0; await p.waitForTimeout(300);
  const o = await snap(p, ms, save); o.note = note; o.chip = chip; o.reqs = reqs.slice(n0); return o;
}
const offDevice = (rs) => rs.filter((r) => !r.url.startsWith(BASE) && !r.url.startsWith('blob:') && !r.url.startsWith('data:') || r.m !== 'GET');
const xmlOk = (p, parts) => p.evaluate((xs) => xs.filter(([, s]) => new DOMParser().parseFromString(s, 'application/xml').getElementsByTagName('parsererror').length).map(([k]) => k), parts);

async function step(label, fn) { const row = { label, ok: false }; try { Object.assign(row, await fn()); row.ok = true; } catch (e) { row.err = String(e.message || e).slice(0, 300); } res.push(row); console.error(row.ok ? 'ok  ' : 'FAIL', label, row.err || ''); }

for (const lang of ['en', 'tr']) {
  const t = T[lang];
  await step(`${lang} word.pdf → docx`, async () => {
    const p = await pairPage(lang), o = await convert(p, 'word.pdf');
    assert.equal(o.chip, 'DOCX', 'pair page preselects DOCX'); assert.equal(o.note, t.stage.flat, 'honest note before Convert');
    assert.ok(o.buf, 'saved ' + o.say); assert.equal(o.saved.name, 'word.docx');
    assert.deepEqual(offDevice(o.reqs), [], 'only same-origin GETs during the job');
    const z = unzipSync(new Uint8Array(o.buf)), names = Object.keys(z);
    for (const k of ['[Content_Types].xml', '_rels/.rels', 'word/document.xml', 'word/styles.xml', 'word/numbering.xml', 'word/_rels/document.xml.rels', 'word/media/image1.png']) assert.ok(names.includes(k), 'part ' + k);
    const parts = names.filter((k) => /\.(xml|rels)$/.test(k)).map((k) => [k, strFromU8(z[k])]);
    assert.deepEqual(await xmlOk(p, parts), [], 'every XML part parses');
    const png = z['word/media/image1.png']; assert.deepEqual([...png.subarray(1, 4)], [80, 78, 71], 'picture is a PNG');
    const doc = strFromU8(z['word/document.xml']), txt = [...doc.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join('');
    for (const w of ['Lighthouse Keeper Notes', 'Türkçe bölüm', 'IĞDIR, İzmir, ğüşıöç ve ĞÜŞİÖÇ', 'Kâğıt', 'four hours', 'italic remark', 'Lamp oil, two barrels', 'cotton, long', 'Clean the lens.', 'Monday', 'Tuesday', 'calm and clear until morning']) assert.ok(txt.includes(w), 'text: ' + w);
    for (const s of ['Heading1', 'Heading2', 'Heading3']) assert.ok(doc.includes(`w:val="${s}"`), 'style ' + s);
    assert.ok(/<w:numId w:val="1"\/>/.test(doc) && /<w:numId w:val="[2-9]"\/>/.test(doc), 'bullet and numbered lists');
    assert.ok(/<w:ilvl w:val="1"\/>/.test(doc), 'nested list item');
    assert.ok(doc.includes('<w:b/>') && doc.includes('<w:i/>'), 'bold and italic runs');
    assert.ok(!doc.includes('<w:tbl>'), 'no table in the free tier (cells come as paragraphs)');
    const paras = (doc.match(/<w:p>/g) || []).length;
    let textutil = 'absent';
    if (existsSync('/usr/bin/textutil')) { const f = join(tmp, `${lang}-${name}.docx`); writeFileSync(f, o.buf); const s = execFileSync('/usr/bin/textutil', ['-convert', 'txt', '-stdout', f]).toString(); assert.ok(s.includes('IĞDIR') && s.includes('Lighthouse Keeper Notes'), 'textutil reads it'); textutil = 'read'; }
    if (lang === 'en') writeFileSync(join(tmp, `word-${name}.docx`), o.buf);
    await p.close();
    return { ms: o.ms, bytes: o.saved.bytes, paras, textutil, errs: p.errs };
  });
  const refuse = [['password.pdf', 'password'], ['corrupt.pdf', 'unreadable'], ['scanned.pdf', 'noText'], [big, 'pages']];
  for (const [f, code] of refuse) await step(`${lang} ${f.split('/').pop()} → ${code}`, async () => {
    const p = await pairPage(lang), o = await convert(p, f, { save: false });
    assert.equal(o.say?.split('\n')[0], t.err[code], 'reason text: ' + o.say);
    assert.deepEqual(offDevice(o.reqs), []);
    await p.close(); return { ms: o.ms };
  });
}
console.log(JSON.stringify({ browser: name, tmp, res }, null, 1));
await browser.close();
process.exit(res.every((r) => r.ok && !(r.errs || []).length) ? 0 : 1);
