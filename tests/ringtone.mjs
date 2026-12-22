// Ringtone pages end to end (04-design/zil-sesi-v1/ETKILESIM.md): open, trim, fade, listen, export M4A / M4R / MP3 / WAV, errors, keyboard, pointer;
// exported files are measured with ffprobe (+ afinfo on macOS); then overflow, target size and axe at 320/390/1280 in both languages and themes.
// Fixtures are synthetic (ffmpeg CLI): a chirp, 200 Hz + 10 Hz per second, so a cut's position can be read from its pitch.
// Usage: OUT=<dir> AXE=<path to axe.min.js> URL0=http://127.0.0.1:4321/ node tests/ringtone.mjs [chromium|firefox|webkit …]   Exit 1 on any failure.
import * as pw from 'playwright-core';
import { execFileSync as run } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir, platform } from 'node:os';
import { join } from 'node:path';
import { ringtone } from '../src/i18n/ringtone.ts';
const BASE = (process.env.URL0 || 'http://127.0.0.1:4321/').replace(/\/$/, ''), OUT = process.env.OUT || 'shots', AXE = readFileSync(process.env.AXE, 'utf8');
const NAMES = process.argv.length > 2 ? process.argv.slice(2) : ['chromium', 'firefox', 'webkit'];
mkdirSync(OUT, { recursive: true });
const dir = mkdtempSync(join(tmpdir(), 'rt-')), F = (n) => join(dir, n), ff = (...a) => run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a]);
const bad = [], ok = (c, m) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); if (!c) bad.push(m); };
const near = (a, b, d) => Math.abs(a - b) <= d;

ff('-f', 'lavfi', '-i', 'aevalsrc=0.5*sin(2*PI*(200*t+5*t*t)):s=44100:d=90', '-af', 'pan=stereo|c0=c0|c1=c0', F('song.wav'));
for (const [n, ...a] of [['song.mp3'], ['song.m4a'], ['song.flac'], ['song.ogg', '-c:a', 'vorbis', '-strict', '-2'], ['song.wma'], ['song.aiff']]) ff('-i', F('song.wav'), ...a, F(n));
ff('-f', 'lavfi', '-i', 'color=c=gray:s=160x90:d=20', '-i', F('song.wav'), '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', F('clip.mp4'));
// formats WebKit on Linux has no decoder for: given to <audio> they lock the page there
ff('-i', F('song.wav'), F('song.caf')); writeFileSync(F('wma-named.mp3'), readFileSync(F('song.wma')));
for (const n of ['clip.wmv', 'clip.mpg']) ff('-f', 'lavfi', '-i', 'color=c=gray:s=176x144:r=25:d=20', '-i', F('song.wav'), '-shortest', F(n));
ff('-f', 'lavfi', '-i', 'color=c=gray:s=160x90:d=5', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', F('mute.mp4'));
ff('-i', F('song.wav'), '-t', '0.4', F('click.wav')); ff('-i', F('song.wav'), '-t', '18.4', F('bell.wav'));
ff('-f', 'lavfi', '-i', 'sine=f=300:r=8000:d=960', F('long.flac')); ff('-i', F('long.flac'), '-ac', '1', '-ar', '16000', F('long.wma'));
ff('-f', 'lavfi', '-i', 'aevalsrc=0.5*sin(2*PI*300*t):s=44100:d=40', F('mono.wav')); ff('-i', F('mono.wav'), F('mono.aiff')); ff('-i', F('song.wav'), '-t', '0.97', F('near1.wav'));
writeFileSync(F('tune.mid'), 'MThd'); writeFileSync(F('broken.mp3'), Buffer.alloc(4000, 7));

/** length (container), format, RMS of a window in dB, pitch at a moment */
const len = (f) => +run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString();
const af = (f) => (platform() === 'darwin' ? +/estimated duration: ([\d.]+)/.exec(run('afinfo', [f]).toString())[1] : len(f));
// left channel as it is: `-ac 1` would add 3 dB to two equal channels
const pcm = (f) => { const b = run('ffmpeg', ['-v', 'error', '-i', f, '-af', 'pan=mono|c0=c0', '-ar', '44100', '-f', 'f32le', '-'], { maxBuffer: 1e9 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const db = (x, t, w = 0.05) => { const s = x.subarray(Math.round((t - w / 2) * 44100), Math.round((t + w / 2) * 44100)); return 20 * Math.log10(Math.sqrt(s.reduce((a, v) => a + v * v, 0) / s.length)); };
const hz = (x, t) => { const s = x.subarray(Math.round((t - 0.25) * 44100), Math.round((t + 0.25) * 44100)); let n = 0; for (let i = 1; i < s.length; i++) if (s[i - 1] < 0 && s[i] >= 0) n++; return n / 0.5; };

const page0 = (l) => `${BASE}${l === 'tr' ? '/tr/zil-sesi-yap/' : '/ringtone-maker/'}`;
// what the page plays: an analyser on whatever reaches the speakers
const tap = () => { const c = AudioNode.prototype.connect; AudioNode.prototype.connect = function (n, ...r) { if (n === this.context.destination) { window.__an = this.context.createAnalyser(); window.__an.fftSize = 16384; c.call(this, window.__an); } return c.call(this, n, ...r); }; };
const heard = (p) => p.evaluate(() => { const d = new Float32Array(16384); window.__an.getFloatTimeDomainData(d); return 10 * Math.log10(d.reduce((a, v) => a + v * v, 0) / d.length); });
async function start(ctx, l) { const p = await ctx.newPage(); await p.addInitScript(tap); p.errs = []; p.on('console', (m) => m.type() === 'error' && p.errs.push(m.text())); p.on('pageerror', (e) => p.errs.push(String(e))); await p.goto(page0(l)); await p.waitForFunction(() => window.__convyReady); await p.evaluate(() => document.fonts.ready); return p; }
const T = { en: ringtone('en'), tr: ringtone('tr') };
const pick = (p, f) => p.setInputFiles('[data-testid=pick]', F(f));
const win = (p) => p.locator('.win'), start_ = async (p) => +(await win(p).getAttribute('aria-valuenow')), length_ = async (p) => +(await p.locator('.hn').getAttribute('aria-valuenow'));
const btn = (p, name) => p.getByRole('button', { name, exact: true });
const editing = (p) => win(p).waitFor({ timeout: 60000 });
async function save(p, name, as) { const [d] = await Promise.all([p.waitForEvent('download'), btn(p, name).click()]); const f = F(as); await d.saveAs(f); return { f, name: d.suggestedFilename() }; }
async function make(p, t) { await btn(p, t.make).click(); await p.locator('.res').waitFor({ timeout: 90000 }); }

for (const name of NAMES) {
  const b = await pw[name].launch(), t = T.en, ctx = await b.newContext({ acceptDownloads: true, serviceWorkers: 'block', viewport: { width: 1280, height: 900 } });
  const p = await start(ctx, 'en'), say = (s) => `${name} · ${s}`, reqs = []; p.on('request', (r) => reqs.push(r));

  // open + keyboard
  await pick(p, 'song.wav'); await editing(p);
  ok((await start_(p)) === 0 && (await length_(p)) === 30 && (await win(p).evaluate((e) => e === document.activeElement)), say('opens at 0, 30 s, focus on the window'));
  const k = async (...ks) => { for (const x of ks) await p.keyboard.press(x); };
  await k('ArrowRight', 'ArrowRight', 'Shift+ArrowRight', 'PageUp', 'ArrowLeft'); ok((await start_(p)) === 6.1, say(`arrows, Shift, PageUp -> ${await start_(p)}`));
  await k('End'); ok((await start_(p)) === 89 && (await length_(p)) === 1, say('End: last second, length follows')); ok((await p.locator('.ms').innerText()) === t.noFit && (await p.locator('.opt.four input:checked + span').allInnerTexts()).join() === '0.5 s,0.5 s', say('fades step down, the note explains'));
  await k('Home'); ok((await start_(p)) === 0 && (await length_(p)) === 30, say('Home: length is kept'));
  await p.locator('.hn').focus(); await k('Shift+ArrowLeft', 'ArrowLeft'); ok((await length_(p)) === 28.9, say('length handle by keyboard')); await k('End'); ok((await length_(p)) === 30, say('length stops at 30'));
  // a viewport with no room for the frame (full-page screenshots pass through 1x1) must not draw NaN, and the wave comes back
  const bars = () => p.locator('.w path').evaluateAll((e) => e.map((x) => x.getAttribute('d')).join()), full = await bars();
  await p.setViewportSize({ width: 1, height: 1 }); await p.waitForFunction(() => document.querySelector('.fr').offsetWidth <= 2); await p.waitForTimeout(100); const none = await bars(); await p.setViewportSize({ width: 1280, height: 900 }); await p.waitForTimeout(200);
  ok(!/NaN/.test(none) && full.length > 1000 && (await bars()) === full, say('1x1 viewport: no NaN, the wave comes back'));
  // number fields
  const a = p.locator('#rt-a'), l = p.locator('#rt-l');
  for (const [v, want] of [['1:02,4', 62.4], ['12.3', 12.3], ['abc', 12.3], ['', 12.3]]) { await a.fill(v); await a.press('Enter'); ok((await start_(p)) === want && (await a.inputValue()) === (want === 62.4 ? '1:02.4' : '0:12.3'), say(`start field "${v}" -> ${want}`)); }
  ok((await p.locator('.ms').innerText()).includes(t.badTime), say('invalid time is explained')); await a.fill('5'); await a.press('Escape'); ok((await a.inputValue()) === '0:12.3', say('Escape restores'));
  await l.fill('99'); await l.press('Enter'); ok((await length_(p)) === 30, say('length field caps at 30'));
  // listen, start here, undo
  const here = btn(p, t.here); ok((await here.getAttribute('aria-disabled')) === 'true', say('Start here waits for a first listen')); await here.dispatchEvent('click'); ok((await p.locator('.line').innerText()) === t.playFirst, say('and says why'));
  await win(p).focus(); await k('Space'); await p.waitForFunction(() => /0:1[4-9]/.test(document.querySelector('.line').textContent), null, { timeout: 15000 }).then(() => ok(true, say('Space plays, the playhead moves')), () => ok(false, say('Space plays, the playhead moves')));
  await k('Enter'); const moved = await start_(p); ok(moved > 13.9 && moved < 16 && (await btn(p, t.stop).count()) === 1, say(`Enter while playing: start ${moved}, still playing`));
  await btn(p, t.stop).click(); await p.waitForTimeout(200); ok((await p.locator('.pl').count()) === 1, say('the playhead stays after Stop'));
  await btn(p, t.undo).click(); ok((await start_(p)) === 12.3 && (await here.evaluate((e) => e === document.activeElement)), say('Undo, focus on Start here'));
  // export: 30 s M4A at 12.3 s, M4R, then MP3 24.5 s at 50 %
  await p.locator('input[name=rt-out]').last().check(); await make(p, t); ok(await p.locator('.res h2').evaluate((e) => e === document.activeElement), say('done: focus on the heading'));
  let s = await save(p, 'Save as M4A', `${name}-30.m4a`), x = pcm(s.f); ok(s.name === 'song-ringtone.m4a', say(s.name));
  ok(len(s.f) <= 30 && len(s.f) >= 29.95 && af(s.f) <= 30, say(`M4A 30: ffprobe ${len(s.f)} afinfo ${af(s.f)}`)); ok(near(hz(x, 15), 200 + 10 * 27.3, 6), say(`cut position: ${hz(x, 15)} Hz (want 473)`));
  ok(near(db(x, 0.25) - db(x, 15), -6, 1) && near(db(x, 29) - db(x, 15), -6, 1), say(`fades: middle ${(db(x, 0.25) - db(x, 15)).toFixed(1)} / ${(db(x, 29) - db(x, 15)).toFixed(1)} dB`));
  const r = await save(p, t.m4r, `${name}-30.m4r`); ok(r.name === 'song-ringtone.m4r' && readFileSync(r.f).equals(readFileSync(s.f)) && af(r.f) <= 30, say(`M4R ${r.name}, same bytes, afinfo ${af(r.f)}`));
  // the other formats: made on request with the same cut, fades and level; the phone's own format is not offered twice
  const codec = (f) => run('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,sample_rate,channels', '-of', 'csv=p=0', f]).toString().trim();
  ok((await p.locator('.fm .lk').allInnerTexts()).join() === 'Save as MP3,Save as WAV', say('iPhone: MP3 and WAV beside M4A'));
  for (const [as, want, lo] of [['MP3', 'mp3,44100,2', 29.9], ['WAV', 'pcm_s16le,44100,2', 29.99]]) {
    const e = await save(p, `Save as ${as}`, `${name}-extra.${as.toLowerCase()}`), y = pcm(e.f);
    ok(e.name === `song-ringtone.${as.toLowerCase()}` && codec(e.f) === want && len(e.f) <= 30 && len(e.f) >= lo && af(e.f) <= 30, say(`${e.name}: ${codec(e.f)}, ffprobe ${len(e.f)} afinfo ${af(e.f)}`));
    ok(near(hz(y, 15), 473, 6) && near(db(y, 15), db(x, 15), 0.5) && near(db(y, 0.25) - db(y, 15), -6, 1) && near(db(y, 29) - db(y, 15), -6, 1), say(`${as}: same cut (${hz(y, 15)} Hz), level and fades as M4A`));
  }
  ok((await p.locator('.res .btn.prim').innerText()) === 'Save as M4A', say('still on the result, main button unchanged'));
  await btn(p, t.back).click(); ok(await win(p).evaluate((e) => e === document.activeElement), say('back to editing: focus on the window'));
  await p.getByRole('radio', { name: 'Android' }).check(); await make(p, t); s = await save(p, 'Save as MP3', `${name}-30.mp3`); ok(len(s.f) <= 30 && af(s.f) <= 30 && len(s.f) >= 29.95, say(`MP3 30: ffprobe ${len(s.f)} afinfo ${af(s.f)}`));
  await btn(p, t.back).click(); await l.fill('24.5'); await l.press('Enter'); await p.locator('#rt-v').fill('50'); for (const f of ['rt-in', 'rt-out']) await p.locator(`input[name=${f}]`).first().check();
  await make(p, t); s = await save(p, 'Save as MP3', `${name}-24.mp3`); x = pcm(s.f); ok(near(len(s.f), 24.5, 0.06), say(`MP3 24.5: ${len(s.f)}`)); ok(near(db(x, 12) - 20 * Math.log10(0.5 / Math.SQRT2), -6, 1) && near(db(x, 0.3), db(x, 12), 1), say(`50 % = ${(db(x, 12) + 9).toFixed(1)} dB, no fade is flat`));
  // new settings: the WAV is made again, never the earlier one. Android's own MP3 is not repeated
  ok((await p.locator('.fm .lk').allInnerTexts()).join() === 'Save as WAV' && !(await btn(p, t.m4r).count()), say('Android: only WAV beside MP3'));
  s = await save(p, 'Save as WAV', `${name}-24.wav`); x = pcm(s.f); ok(near(len(s.f), 24.5, 0.01) && near(db(x, 12) - 20 * Math.log10(0.5 / Math.SQRT2), -6, 0.3) && near(db(x, 0.3), db(x, 12), 0.5), say(`WAV after a change: ${len(s.f)} s, ${(db(x, 12) + 9).toFixed(1)} dB, no fade`));
  // mono recordings (voice notes): the file is as loud as the source and as what Play gives; AIFF goes through the engine's WAV first
  for (const [f, phone, as] of [['mono.wav', 'iPhone', 'M4A'], ['mono.aiff', 'Android', 'MP3']]) {
    await pick(p, f); await p.locator('.nm', { hasText: f }).waitFor(); await editing(p); await btn(p, t.play).click(); await p.waitForTimeout(2500); const h = await heard(p); await btn(p, t.stop).click();
    await p.getByRole('radio', { name: phone }).check(); await make(p, t); s = await save(p, `Save as ${as}`, `${name}-mono.${as.toLowerCase()}`); const v = db(pcm(s.f), 15, 1);
    ok(near(h, -9.03, 0.3) && near(v, -9.03, 0.3), say(`${f} (source -9.0 dB): heard ${h.toFixed(1)}, ${as} ${v.toFixed(1)} dB`));
  }
  await pick(p, 'song.wav'); await p.locator('.nm', { hasText: 'song.wav' }).waitFor(); await editing(p); await a.fill('5:00'); await a.press('Enter'); ok((await start_(p)) === 89 && (await p.locator('.ms').innerText()).includes('1:29.0') && (await a.inputValue()) === '1:29.0', say(`start past the end: "${await p.locator('.ms').innerText()}"`));
  ok(await p.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(); return near(r('.ms').top - r('.ct').bottom, 16) && near(r('.play').top - r('.ms').bottom, 24); function near(x, y) { return Math.abs(x - y) < 1; } }), say('wide: message on its own row, 16 above, 24 below'));
  await a.fill('62.4'); await a.press('Enter'); ok((await win(p).getAttribute('aria-valuetext')) === '1 minute 2.4 seconds', say(await win(p).getAttribute('aria-valuetext'))); await l.fill('24.5'); await l.press('Enter'); await make(p, t);
  // stop while making
  await btn(p, t.back).click(); await btn(p, t.make).click(); await btn(p, t.stop).click(); ok(await win(p).isVisible(), say('Stop while making returns to editing'));
  // pointer
  if (name === 'chromium') {
    await a.fill('20'); await a.press('Enter'); await p.locator('.tp').scrollIntoViewIfNeeded(); const f = await p.locator('.fr').boundingBox(), y = f.y + 90, px = 30 / (f.width - 2); await p.mouse.move(f.x + 300, y); await p.mouse.down(); await p.mouse.move(f.x + 200, y, { steps: 5 }); await p.mouse.up();
    ok(near(await start_(p), 20 + 100 * px, 0.11), say(`drag left 100 px -> ${await start_(p)}`));
    await p.locator('.ov').scrollIntoViewIfNeeded(); const o = await p.locator('.ov').boundingBox(); await p.mouse.click(o.x + o.width / 2, o.y + 20); ok(near(await start_(p), 45 - 24.5 / 2, 0.3), say(`overview click -> ${await start_(p)}`));
    const s0 = await start_(p), up = await btn(p, t.startUp).boundingBox(); await p.mouse.move(up.x + 20, up.y + 20); await p.mouse.down(); await p.waitForTimeout(950); await p.mouse.up(); const d = (await start_(p)) - s0; ok(d > 0.2 && d < 0.9, say(`holding + for 0.95 s: +${d.toFixed(1)}`));
    await win(p).hover(); await p.mouse.wheel(60, 0); await p.waitForTimeout(100); ok((await start_(p)) > s0 + d, say('sideways wheel moves the song'));
  }
  ok(reqs.every((q) => q.method() === 'GET' && (q.url().startsWith(BASE) || /^(blob|data):/.test(q.url()))), say(`network: ${reqs.length} requests, all GET to this site`));

  // formats, then files that can't be used
  for (const f of ['song.mp3', 'song.m4a', 'song.flac', 'song.ogg', 'song.wma', 'song.aiff', 'song.caf', 'wma-named.mp3', 'clip.mp4', 'clip.wmv', 'clip.mpg', 'bell.wav']) { await pick(p, f); await p.locator('.in').waitFor({ state: 'attached', timeout: 2000 }).catch(() => {}); await p.waitForFunction(() => document.querySelector('.win, .er'), null, { timeout: 90000 }); ok((await win(p).count()) === 1 && (await p.locator('.nm').textContent()) === f, say(`opens ${f}, max ${await p.locator('.hn').getAttribute('aria-valuemax').catch(() => '-')} s`)); }
  ok((await length_(p)) === 18.4 && (await p.locator('.hr').innerText()).includes(t.whole), say('short file: its own length, "the whole file"'));
  for (const [f, e] of [['tune.mid', 'format'], ['click.wav', 'short'], ['near1.wav', 'short'], ['broken.mp3', 'broken'], ['mute.mp4', 'silent'], ['long.flac', 'long'], ['long.wma', 'long']]) { await pick(p, f); const h = p.locator('.er h2', { hasText: t.err[e][0] }); await h.waitFor({ timeout: 90000 }).catch(() => {}); ok((await h.count()) === 1 && (await h.evaluate((n) => n === document.activeElement)), say(`${f}: "${(await p.locator('.er').innerText().catch(() => 'no error')).split('\n').slice(0, 3).join(' ')}"`)); await p.waitForTimeout(60);
    if (f === 'near1.wav') ok((await p.locator('.why').innerText()).includes('0.9 seconds') && (await p.locator('.hr b').innerText()).startsWith('0.9'), say('0.97 s reads 0.9, never 1.0')); }
  ok(!p.errs.length, say(`console errors: ${p.errs.join(' | ') || 0}`)); await ctx.close();

  // engine can't be downloaded: the selection survives, then Try again works
  const c2 = await b.newContext({ serviceWorkers: 'block' }), q = await start(c2, 'tr'); await c2.route('**/engines/**', (r) => r.abort()); await pick(q, 'song.wav'); await editing(q); await win(q).press('PageUp'); await btn(q, T.tr.make).click();
  await q.locator('.ms').waitFor(); ok((await q.locator('.ms').innerText()).includes(T.tr.engineErr) && (await start_(q)) === 5, say('engine offline: message, selection kept')); await c2.unroute('**/engines/**'); await btn(q, T.tr.retry).click(); await q.locator('.res').waitFor({ timeout: 90000 }); ok(true, say('Try again works')); await c2.close();

  // the other formats: Cancel, then a failure and a second try; the finished ringtone stays
  const c4 = await b.newContext({ acceptDownloads: true, serviceWorkers: 'block' }), z = await start(c4, 'en'); let saves = 0; z.on('download', () => saves++); await pick(z, 'song.wav'); await editing(z); await make(z, t);
  await btn(z, 'Save as WAV').click(); await btn(z, t.cancel).click(); await z.waitForTimeout(1500); ok(!saves && (await btn(z, t.cancel).count()) === 0 && (await z.locator('#rt-WAV').evaluate((e) => e === document.activeElement)), say('Cancel: nothing is saved, focus returns to the link'));
  await z.evaluate(() => { window.__W = window.Worker; window.Worker = class { constructor() { throw new Error('test'); } }; }); await btn(z, 'Save as WAV').click(); await z.locator('.res .ms').waitFor({ timeout: 20000 }); ok((await z.locator('.res .ms').innerText()).trim() === `WAV · ${t.makeErr}` && (await btn(z, 'Save as M4A').count()) === 1, say('failure: message on the result, M4A still there'));
  await z.evaluate(() => { window.Worker = window.__W; }); const w1 = await save(z, 'Save as WAV', `${name}-retry.wav`); ok(near(len(w1.f), 30, 0.01) && !(await z.locator('.res .ms').count()), say('second try works, message gone'));
  await btn(z, t.back).click(); ok((await btn(z, t.make).count()) === 1, say('back after a failure: main button says Make')); await c4.close();

  // phones: every message is in view, on top, and the bar it sits in covers neither its buttons nor the field in use
  for (const g of ['tr', 'en']) for (const [w, h] of [[320, 568], [390, 844], [430, 932]]) {
    const c3 = await b.newContext({ serviceWorkers: 'block', viewport: { width: w, height: h } }), m = await start(c3, g), u = T[g]; await c3.route('**/engines/**', (r) => r.abort()); await pick(m, 'song.wav'); await editing(m);
    const seen = async (id, text) => {
      await m.locator('.acts .ms').waitFor(); await m.waitForTimeout(150);
      const v = await m.evaluate(() => { const e = document.querySelector('.acts .ms'), r = e.getBoundingClientRect(), bar = e.parentElement.getBoundingClientRect(), f = document.activeElement.closest('.stp')?.getBoundingClientRect(); const top = (y) => e.contains(document.elementFromPoint(r.left + 30, y)); return { text: e.innerText.trim(), top: Math.round(r.top), bottom: Math.round(r.bottom), bar: Math.round(bar.height), barBottom: Math.round(bar.bottom), pad: parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom), clear: top(r.top + 6) && top(r.bottom - 6), field: f ? Math.round(bar.top - f.bottom) : null, n: document.querySelectorAll('.ms').length }; });
      ok(v.text === text && v.n === 1 && v.clear && v.top >= 0 && v.barBottom <= h && v.pad >= v.bar && (v.field ?? 0) >= 0, say(`${g} ${w}x${h} ${id} in view ${JSON.stringify({ ...v, text: undefined })}`)); await m.screenshot({ path: join(OUT, `msg-${id}-${w}-${g}-${name}.png`) });
    };
    await m.locator('#rt-a').fill('5:00'); await m.locator('#rt-a').press('Enter'); await seen('late', u.late.replace('{t}', g === 'tr' ? '1:29,0' : '1:29.0'));
    await m.locator('#rt-l').fill('abc'); await m.locator('#rt-l').press('Enter'); await seen('number', u.badTime);
    await btn(m, u.make).click(); await seen('engine', u.engineErr); await c3.close();
  }
  await b.close();
}

// layout, targets, axe: chromium only, so a run without it (CI's firefox and webkit jobs) skips this part
const b = NAMES.includes('chromium') && await pw.chromium.launch();
if (b) for (const l of ['tr', 'en']) for (const w of [320, 390, 1280]) for (const theme of ['light', 'dark']) {
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: w, height: 844 }, deviceScaleFactor: w < 700 ? 2 : 1, colorScheme: theme }), p = await start(ctx, l), t = T[l];
  const check = async (s) => {
    await p.waitForTimeout(250); await p.evaluate(AXE);
    const m = await p.evaluate(async () => {
      const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }, main = document.querySelector('main');
      return { over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        cut: [...main.querySelectorAll('.btn, .opt span, .lbl, .stp input, .nt, .fig')].filter((e) => seen(e) && !e.closest('.sr') && e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 1).map((e) => e.textContent),
        small: [...main.querySelectorAll('button:not(.lk), input:not([type=file], .stp input), .hn')].filter((e) => seen(e) && (e.getBoundingClientRect().height < 44 || e.getBoundingClientRect().width < 43.5)).map((e) => `${e.className} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`),
        axe: (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`) };
    });
    ok(m.over <= 0 && !m.cut.length && !m.small.length && !m.axe.length, `${l} ${w} ${theme} ${s} ${m.over > 0 || m.cut.length || m.small.length || m.axe.length ? JSON.stringify(m) : ''}`); await p.screenshot({ path: join(OUT, `${s}-${w}-${theme}-${l}.png`), fullPage: true });
  };
  await check('empty'); await pick(p, 'song.wav'); await editing(p); await p.locator('#rt-a').fill('62.4'); await p.locator('#rt-a').press('Enter'); await p.locator('#rt-l').fill('24.5'); await p.locator('#rt-l').press('Enter'); await check('edit');
  if (w < 700) await p.screenshot({ path: join(OUT, `edit-fold-${w}-${theme}-${l}.png`) });
  await btn(p, t.play).click(); await p.waitForTimeout(900); await btn(p, t.here).click(); await check('playing'); await btn(p, t.stop).click(); await make(p, t); await check('done');
  await p.setInputFiles('[data-testid=pick]', { name: 'Uzun Bir Şarkı Adı ve Sanatçı - Canlı Kayıt Remastered 2024 Deluxe Edition (Official Audio) [HQ].wav', mimeType: 'audio/wav', buffer: readFileSync(F('song.wav')) }); await editing(p);
  const nm = await p.locator('.nm').evaluate((e) => ({ lines: Math.round(e.offsetHeight / parseFloat(getComputedStyle(e).lineHeight)), ext: e.lastElementChild.scrollWidth <= e.lastElementChild.clientWidth + 1 && e.lastElementChild.offsetWidth > 20 })); ok(nm.lines <= 2 && nm.ext, `${l} ${w} ${theme} long name: ${nm.lines} lines, extension in view`); await check('long');
  await pick(p, 'click.wav'); await p.locator('.er').waitFor(); await check('error'); ok(!p.errs.length, `${l} ${w} ${theme} console ${p.errs.join(' | ') || 0}`); await ctx.close();
}
if (b) await b.close();
console.log(bad.length ? `FAIL ${bad.length}\n${bad.join('\n')}` : 'PASS'); process.exit(bad.length ? 1 : 0);
