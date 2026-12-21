// Dalga 1 pairs (POPULER-DONUSUMLER §6 row 1): each new pair converted end to end in a real browser, from its own pair page
// (target preselected by <html data-to>, no chip click) or, with PAGE=home, from the home page (before the pages exist; picks the chip).
// Output checked by content: ffprobe for audio/video (codec, duration ±0.1 s, tags), header bytes for ICO/PNG/PDF/TXT. Engine requests recorded.
// Usage (dist served on :4321): OUT=<dir> node tests/dalga1-pairs.mjs [chromium|firefox|webkit] ; ONLY=<substring> filters. Fixtures: tests/make-av-fixtures.sh
import { launch, open, run, BASE } from './qa2-lib.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const name = process.argv[2] || 'chromium', OUT = process.env.OUT || 'test-results/dalga1', HOME = process.env.PAGE === 'home'; mkdirSync(OUT, { recursive: true });
// [slug, fixture, target, check]
const av = (v, a) => ({ v, a });
const cases = [
  ['m4a-to-wav', 'av-tagged.m4a', 'WAV', av(null, 'pcm_s16le')], ['mp3-to-wav', 'sample.mp3', 'WAV', av(null, 'pcm_s16le')],
  ['mov-to-mp3', 'av-h264.mov', 'MP3', av(null, 'mp3')], ['mp3-to-ogg', 'sample.mp3', 'OGG', av(null, 'vorbis')],
  ['ogg-to-mp3', 'av-tagged.ogg', 'MP3', av(null, 'mp3')], ['flac-to-mp3', 'av-tagged.flac', 'MP3', av(null, 'mp3')],
  ['mkv-to-mp4', 'av-h264.mkv', 'MP4', av('h264', 'aac')], ['avi-to-mp4', 'av-mpeg4.avi', 'MP4', av('h264', 'aac')],
  ['png-to-ico', 'sample.png', 'ICO', 'ico'], ['png-to-ico', 'photo12mp.png', 'ICO', 'ico'], ['svg-to-png', 'fmt/sample.svg', 'PNG', 'png'],
  ['heic-to-pdf', 'meta.heic', 'PDF', 'pdf'], ['heic-to-pdf', 'sample.heic', 'PDF', 'pdf'], ['pdf-to-txt', 'sample.pdf', 'TXT', 'txt'], ['pdf-to-txt', 'scanned.pdf', 'TXT', 'txt0'],
].filter((c) => !process.env.ONLY || c.slice(0, 3).join(' ').includes(process.env.ONLY));
const probe = (f) => JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', f]));
const S = (b, at, s) => Buffer.from(b.subarray(at, at + s.length)).toString('latin1') === s;
function check(kind, buf, file, r) {
  if (kind === 'ico') { // ICONDIR: reserved 0, type 1, count; first entry width/height (0 = 256)
    const n = buf.readUInt16LE(4), w = buf[6] || 256, h = buf[7] || 256; r.out = { bytes: buf.length, images: n, w, h, png: S(buf, buf.readUInt32LE(18), '\x89PNG') };
    return buf.readUInt16LE(0) === 0 && buf.readUInt16LE(2) === 1 && n >= 1;
  }
  if (kind === 'png') { r.out = { bytes: buf.length, w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) }; return S(buf, 1, 'PNG'); }
  if (kind === 'pdf') {
    const t = buf.toString('latin1'); r.out = { bytes: buf.length, count: /\/Count (\d+)/.exec(t)?.[1], box: /\/MediaBox\s*\[([^\]]+)\]/.exec(t)?.[1]?.trim(), smask: t.includes('/SMask'), icc: t.includes('/ICCBased'), flate: t.includes('/FlateDecode'), exif: /Exif|GPS/.test(t) };
    return S(buf, 0, '%PDF') && r.out.count === '1';
  }
  if (kind === 'txt') { const s = buf.toString('utf8'); r.out = { bytes: buf.length, lines: s.split('\n').length, head: s.slice(0, 160) }; return s.trim().length > 0 && !s.includes('\uFFFD'); }
  const f = `${OUT}/${name}-${file.split('/').pop()}.${r.to.toLowerCase()}`; writeFileSync(f, buf); r.outFile = f;
  const i = probe(`tests/fixtures/${file}`), o = probe(f), d = (j) => Number(j.format.duration);
  const vs = o.streams.filter((x) => x.codec_type === 'video' && !x.disposition?.attached_pic), as = o.streams.filter((x) => x.codec_type === 'audio');
  r.in = { dur: d(i), v: i.streams.filter((x) => x.codec_type === 'video').map((x) => x.codec_name), a: i.streams.filter((x) => x.codec_type === 'audio').map((x) => `${x.codec_name}/${x.sample_rate}/${x.channels}ch`), tags: { ...i.format.tags, ...i.streams.find((x) => x.codec_type === 'audio')?.tags } };
  r.out = { bytes: buf.length, dur: d(o), dDur: +(d(o) - d(i)).toFixed(3), v: vs.map((x) => `${x.codec_name}/${x.pix_fmt}/${x.width}x${x.height}`), a: as.map((x) => `${x.codec_name}/${x.sample_rate}/${x.channels}ch/${x.bits_per_sample || ''}`), br: Number(o.format.bit_rate), tags: { ...o.format.tags, ...as[0]?.tags } };
  // Ogg input: Vorbis comments (title, artist) must reach the output's global tags (ffmpeg.ts -map_metadata 0:s:a:0)
  if (/\.ogg$/.test(file) && kind.a === 'mp3') { r.out.tags = o.format.tags; if (o.format.tags?.title !== 'Convy OGG' || o.format.tags?.artist !== 'Convy QA') return false; }
  return !!vs.length === !!kind.v && (!kind.v || vs[0].codec_name === kind.v) && as.length > 0 && as[0].codec_name === kind.a && Math.abs(r.out.dDur) <= 0.1;
}
const b = await launch(name); const res = [];
for (const [slug, file, to, kind] of cases) {
  const ctx = await b.newContext({ acceptDownloads: true }); // fresh context: engine downloads are visible per case
  const reqs = new Set(); ctx.on('request', (q) => { const m = /\/engines\/([^/]+)\/(?!manifest)/.exec(q.url()); if (m) reqs.add(m[1]); });
  const r = { slug, file, to }; let p = { errs: [] };
  try {
    if (HOME) p = await open(ctx);
    else {
      p = await ctx.newPage(); p.errs = []; p.on('console', (m) => m.type() === 'error' && p.errs.push(m.text())); p.on('pageerror', (e) => p.errs.push(String(e)));
      const resp = await p.goto(BASE + `convert/${slug}/`); r.http = resp?.status(); await p.waitForFunction(() => window.__convyReady);
      r.dataTo = await p.evaluate(() => document.documentElement.dataset.to);
      await p.setInputFiles('[data-testid=pick]', `tests/fixtures/${file}`);
      await p.locator('.stage .tpick').waitFor({ timeout: 15000 }); // target preselected by the page, no click: a chip, or the "More formats" select for targets past the first three
      await p.waitForFunction(() => document.querySelector('.stage .tpick input:checked') || document.querySelector('.stage .tpick select')?.value, null, { timeout: 15000 });
      r.pre = await p.evaluate(() => document.querySelector('.stage .tpick input:checked')?.value || document.querySelector('.stage .tpick select')?.value);
    }
    const s = HOME ? await run(p, file, to, { save: true, timeout: 280000 }) : await (async () => {
      await p.waitForFunction(() => document.getElementById('sg-act')?.getAttribute('aria-disabled') !== 'true'); const t0 = Date.now(); await p.click('#sg-act');
      await p.waitForFunction(() => /Save|Kaydet|Try again|Yeniden/.test(document.getElementById('sg-act')?.textContent || '') || document.querySelector('.stage .sg-say .err'), null, { timeout: 280000 });
      const ms = Date.now() - t0, say = await p.locator('.stage .sg-say .err').count() ? (await p.locator('.stage .sg-say').innerText()).trim() : null;
      if (say) return { ms, say, buf: null };
      const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 10000 }).catch(() => null), p.click('#sg-act')]);
      return { ms, saved: dl?.suggestedFilename() ?? null, buf: dl ? Buffer.concat(await (await dl.createReadStream()).toArray()) : null };
    })();
    const buf = s.buf; delete s.buf; Object.assign(r, s); r.engines = [...reqs];
    // txt0: a scanned (image-only) PDF must fail with the "no selectable text" reason, not give an empty file
    r.ok = (HOME || r.pre === to) && !p.errs.length && (kind === 'txt0' ? !buf && /selectable text|seçilebilir metin/i.test(s.say || '') : !!buf && check(kind, Buffer.from(buf), file, r));
  } catch (e) { r.exc = String(e).slice(0, 200); r.ok = false; }
  r.errs = p.errs; res.push(r);
  console.error(name, slug, file, r.ok ? 'OK' : 'FAIL', JSON.stringify(r.out ?? r.exc ?? ''), r.engines?.join(','), (r.ms ?? '') + 'ms');
  await ctx.close();
}
writeFileSync(`${OUT}/dalga1-${HOME ? 'home-' : ''}${name}${process.env.ONLY ? '-' + process.env.ONLY.replace(/\W+/g, '_') : ''}.json`, JSON.stringify(res, null, 1)); await b.close();
process.exit(res.every((r) => r.ok) ? 0 : 1);
