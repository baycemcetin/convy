<script lang="ts">
  // Ringtone maker island (04-design/zil-sesi-v1, contract: ETKILESIM.md). A fixed 30 s frame, the song slides under it.
  // Bundle rule (measured 2026-12-22): static imports only from 'svelte' and types. Any shared module, even Icon.svelte, makes
  // the bundler re-split the chunks App shares with DevicePanel: home island 37 964 -> 38 193 B (budget 38 000). Lazy import() is free.
  // Same reason: only Svelte features App already uses (no actions, svelte:window, size or value bindings); each new one grows the
  // shared runtime chunk the home page loads (+1 100 B in all when tried).
  import { onMount, tick, untrack } from 'svelte';
  import type { Lang } from '../i18n';
  import type { RingtoneCopy } from '../i18n/ringtone';
  let { lang, t }: { lang: Lang; t: RingtoneCopy } = $props();

  const MAX = 30, MIN = 1, MAX_IN = 900, RATE = 20; // seconds; RATE = waveform values per second
  const KNOWN = /\.(mp3|m4[abrv]|aac|wav|flac|og[gav]|opus|wma|aiff?|aifc|caf|ac3|amr|3gp|mka|mkv|mp4|mov|webm|avi|wmv|mpe?g|ts)$/i;
  const FADES = [0, 0.5, 1, 2];
  const ENC: Record<string, string[]> = { MP3: ['-c:a', 'libmp3lame', '-q:a', '2'], M4A: ['-c:a', 'aac', '-b:a', '192k'], WAV: ['-c:a', 'pcm_s16le'] };
  // always two channels; `-ac 2` would spread a mono recording 3 dB quieter. pan skips the names a layout lacks: mono has only FC, stereo FL and FR
  const STEREO = 'aformat=channel_layouts=mono|stereo,pan=stereo|c0=FL+FC|c1=FR+FC';
  type Err = keyof RingtoneCopy['err'];

  let view = $state<'empty' | 'reading' | 'edit' | 'making' | 'done' | 'error'>('empty');
  let stem = $state(''), ext = $state(''), D = $state(0), peaks = $state.raw<Float32Array>(new Float32Array(0));
  let A = $state(0), want = $state(MAX), V = $state(0); // start, asked length, song time under the start line (animates)
  let fin = $state(0.5), fout = $state(2), vol = $state(100), phone = $state<'iPhone' | 'Android'>('iPhone');
  let ph = $state<number | null>(null), playing = $state(false), before = $state<number | null>(null); // playhead, undo value
  let p = $state(0), eng = $state<number | null>(null), mb = $state(10); // export share, engine share (null = not downloading), engine MB
  let warn = $state(''), retry = $state(false), err = $state<Err>('broken'), errX = $state(''), out = $state.raw<Uint8Array | null>(null), said = $state('');
  let job = $state(''), more: Record<string, Uint8Array> = {}; // result screen: the extra format being made, and the ones already made with these settings
  let W = $state(0), vw = $state(1280); // editor width, viewport width
  const Z = $derived(W - (vw < 768 ? 32 : 80)); // the overview strip sits inside the padding
  let box: HTMLElement, input: HTMLInputElement, audio: HTMLAudioElement, win = $state<HTMLElement>(), frame = $state<HTMLElement>(), heading = $state<HTMLElement>(), hereBtn = $state<HTMLElement>();
  let file: File, url = '', ctx: AudioContext | undefined, gain: GainNode, ctl = new AbortController(), dragging = false, wheel = 0, anim = 0;

  const maxL = $derived(Math.min(MAX, down(D - A))), L = $derived(Math.min(want, maxL)), maxA = $derived(Math.max(0, down(D - MIN)));
  const fmt = $derived(phone === 'iPhone' ? 'M4A' : 'MP3');
  const editing = $derived(view === 'edit'), busy = $derived(view === 'making');
  const noFit = $derived(FADES.some((v) => v + fout > L || v + fin > L));

  function down(x: number) { return Math.floor(x * 10 + 1e-6) / 10; }
  const r1 = (x: number) => Math.round(x * 10) / 10, clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
  const put = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w)\}/g, (_, k) => String(v[k]));
  const num = (n: number, k = 1) => (lang === 'tr' ? n.toFixed(k).replace('.', ',') : n.toFixed(k));
  const clock = (x: number) => { x = r1(x); const m = Math.floor(x / 60), s = r1(x - m * 60); return `${m}:${s < 10 ? '0' : ''}${num(s)}`; };
  const words = (x: number) => { x = r1(x); const m = Math.floor(x / 60); return `${m ? `${m} ${m > 1 ? t.min : t.min1} ` : ''}${num(r1(x - m * 60))} ${t.sec}`; };
  const parse = (s: string) => { const m = /^\s*(?:(\d+):)?(\d+(?:[.,]\d+)?)\s*$/.exec(s); return m ? +(m[1] || 0) * 60 + +m[2].replace(',', '.') : null; };
  const size = (b: number) => num(Math.max(0.1, b / 1e6));
  const say = (s: string) => { said = ''; requestAnimationFrame(() => (said = s)); };
  const env = (x: number) => (vol / 100) * clamp(Math.min(fin ? (x - A) / fin : 1, fout ? (A + L - x) / fout : 1), 0, 1);

  /* ---- file in ---- */
  const load = (src: string) => new Promise<number>((res) => { // seconds, NaN = this browser can't play it
    const end = (d: number) => { audio.onloadedmetadata = audio.onerror = null; res(d); };
    audio.onloadedmetadata = () => end(audio.duration); audio.onerror = () => end(NaN); audio.src = src;
  });
  function setUrl(b: Blob) { const old = url; if (old) setTimeout(() => URL.revokeObjectURL(old)); return (url = URL.createObjectURL(b)); } // the old one goes after <audio> let go of it
  // 8 kHz context: the decoded copy stays small whatever the file's own rate is
  const decode = (b: ArrayBuffer) => new OfflineAudioContext(1, 1, 8000).decodeAudioData(b);

  function fail(k: Err, x = '') { stop(); err = k; errX = x; view = 'error'; tick().then(() => heading?.focus({ preventScroll: true })); }

  async function open(f?: File) {
    if (!f) return;
    ctl.abort(); ctl = new AbortController(); const sig = ctl.signal;
    stop(); dragging = false; off(); file = f; ph = before = eng = null; warn = ''; retry = false; out = null; job = ''; D = 0;
    const dot = f.name.lastIndexOf('.'); stem = dot > 0 ? f.name.slice(0, dot) : f.name; ext = dot > 0 ? f.name.slice(dot) : '';
    view = 'reading';
    let buf: AudioBuffer | undefined, cut = false;
    // WebKit on Linux (GStreamer) locks the whole page, timers too, when <audio> gets a file with a stream it has no decoder for (WMA, WMV, CAF, MPEG-2):
    // there <audio> only gets audio that has already been decoded, or the engine's WAV
    const gst = /^Apple/.test(navigator.vendor) && /^Linux/.test(navigator.platform);
    const dur = gst ? 0 : await load(setUrl(f));
    if (sig.aborted) return;
    if (dur > MAX_IN && dur < Infinity) return fail('long', String(Math.ceil(dur / 60)));
    if (!Number.isNaN(dur) && f.size < 3e8 && (!gst || /^audio/.test(f.type))) buf = await f.arrayBuffer().then(decode).catch(() => undefined); // bigger videos go through the engine, which reads from disk
    if (buf && gst && !sig.aborted) await load(setUrl(f));
    if (sig.aborted) return;
    if (!buf) { // WMA, AIFF, some videos: the engine writes a WAV that every browser reads
      if (ext && !KNOWN.test(f.name)) return fail('format', ext);
      let log = '', got = 0;
      try {
        const { ffmpegConvert } = await import('../engines/ffmpeg');
        const wav = await ffmpegConvert(f, 'wav', 'a.wav', { size: (n) => (mb = n / 1e6), engine: (x) => { got = x; slow(x); }, log: (m) => (log += m) }, sig,
          { pre: [], args: ['-map', '0:a:0', '-vn', '-t', String(MAX_IN + 1), '-af', STEREO, '-ar', '44100', '-c:a', 'pcm_s16le'] });
        const b = new Blob([wav as BlobPart], { type: 'audio/wav' }); // decoded from the bytes: WebKit can't read a blob over ~128 MB back
        buf = await decode(wav.buffer as ArrayBuffer); if (sig.aborted) return;
        await load(setUrl(b)); cut = buf.duration > MAX_IN;
      } catch { if (!sig.aborted) fail(got < 1 ? 'engine' : /matches no streams/.test(log) ? 'silent' : 'broken'); return; } finally { if (!sig.aborted) eng = null; }
      if (sig.aborted) return;
    }
    if (buf.duration > MAX_IN) return fail('long', cut ? '15+' : String(Math.ceil(buf.duration / 60)));
    peaks = level(buf); D = buf.duration; A = V = 0; want = MAX; fin = 0.5; fout = 2; vol = 100;
    if (D < MIN) return fail('short', num(down(D)));
    fit(); view = 'edit'; focusWin();
  }
  // loudness (RMS) per 1/RATE s, scaled to the loudest: peaks alone draw most songs as a solid block. < 9 skips NaN and infinite samples (float files can hold them): one would spoil every bar
  function level(b: AudioBuffer) {
    const n = Math.ceil(b.duration * RATE), step = b.sampleRate / RATE, o = new Float32Array(n);
    for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) { let s = 0; const e = Math.min(d.length, Math.floor((i + 1) * step)); for (let j = Math.floor(i * step); j < e; j++) s += Math.abs(d[j]) < 9 ? d[j] * d[j] : 0; o[i] = Math.max(o[i], Math.sqrt(s / Math.max(1, e - Math.floor(i * step)))); } }
    const top = o.reduce((a, x) => Math.max(a, x), 0) || 1; return o.map((x) => x / top);
  }
  // the engine line shows only for a real download: from the saved copy it is read in a moment
  let slowT = 0; const slow = (x: number) => { if (!slowT) slowT = performance.now(); if (x >= 1) { slowT = 0; eng = null; } else if (eng != null || performance.now() - slowT > 150) eng = x; };
  const focusWin = () => tick().then(() => win?.focus({ preventScroll: true }));
  function cancel() { ctl.abort(); eng = null; view = 'empty'; stop(); tick().then(() => document.getElementById('rt-pick')?.focus()); }

  /* ---- settings ---- */
  function fit() { while (fin + fout > L && fout) fout = lower(fout); while (fin + fout > L && fin) fin = lower(fin); }
  const lower = (v: number) => (v === 2 ? 1 : v === 1 ? 0.5 : 0);
  function setA(x: number, slide = false) {
    const from = V; A = r1(clamp(x, 0, maxA)); fit(); warn = '';
    if (!slide) { before = null; if (!playing) ph = null; else if (!dragging) play(A); }
    cancelAnimationFrame(anim);
    if (!slide || matchMedia('(prefers-reduced-motion:reduce)').matches) { V = A; return; }
    const t0 = performance.now(), step = (n: number) => { const q = clamp((n - t0) / 200, 0, 1); V = from + (A - from) * (1 - (1 - q) ** 2.4); if (q < 1) anim = requestAnimationFrame(step); else V = A; };
    anim = requestAnimationFrame(step);
  }
  function setL(x: number) { want = r1(clamp(x, MIN, maxL)); warn = ''; fit(); }

  /* ---- listening: the same linear envelope the export writes (afade is linear too) ---- */
  function shape() {
    if (!ctx || !playing) return;
    const now = ctx.currentTime, x = audio.currentTime, g = gain.gain;
    g.cancelScheduledValues(now); g.setValueAtTime(env(x), now);
    for (const k of [A + fin, A + L - fout, A + L]) if (k > x) g.linearRampToValueAtTime(env(k), now + k - x);
    g.setValueAtTime(0, now + Math.max(0, A + L - x));
  }
  $effect(() => { void [A, L, fin, fout, vol]; untrack(shape); });
  async function play(from: number) {
    if (!ctx) { ctx = new AudioContext(); gain = ctx.createGain(); ctx.createMediaElementSource(audio).connect(gain).connect(ctx.destination); }
    ctx.resume(); audio.currentTime = from; ph = from; before = null; playing = true; warn = ''; shape();
    try { await audio.play(); requestAnimationFrame(follow); } catch (e) { if ((e as Error).name !== 'AbortError') { stop(); ph = null; warn = t.playErr; say(warn); } }
  }
  let raf = 0;
  function follow() { cancelAnimationFrame(raf); if (!playing) return; ph = audio.currentTime; if (!dragging && ph >= A + L) return ended(); raf = requestAnimationFrame(follow); }
  function ended() { if (playing) { stop(); ph = null; } }
  function stop() { playing = false; audio?.pause(); }
  function toggle() { if (busy) return; if (playing) { ph = audio.currentTime; stop(); } else play(ph != null && ph >= A && ph < A + L - 0.05 ? ph : A); }
  function here() {
    if (busy) return;
    if (ph == null) { warn = ''; hint = t.playFirst; return say(t.playFirst); }
    const e = A; setA(ph, true); if (!playing) ph = A; before = e; say(put(t.moved, { t: words(A) }));
  }
  let hint = $state('');
  $effect(() => { if (ph != null || A || !editing) hint = ''; });
  function undo() { const e = before!; setA(e, true); before = null; if (playing) play(A); else ph = null; hereBtn?.focus({ preventScroll: true }); say(put(t.moved, { t: words(A) })); }

  /* ---- export ---- */
  async function encode(f: string) { // the bytes; null = failed (warn says why), undefined = stopped
    ctl.abort(); ctl = new AbortController(); const sig = ctl.signal, mp3 = f === 'MP3'; let got = 0; p = 0; eng = null; warn = '';
    // MP3 frames pad the end: 29.95 s still reads as <= 30.0 s in players (measured with ffprobe and afinfo)
    const d = mp3 ? Math.min(L, 29.95) : L;
    const af = [STEREO, fin && `afade=t=in:st=0:d=${fin}`, fout && `afade=t=out:st=${r1(L - fout) - (L - d)}:d=${fout}`, vol < 100 && `volume=${vol / 100}`].filter(Boolean).join(',');
    try {
      const { ffmpegConvert } = await import('../engines/ffmpeg');
      const bytes = await ffmpegConvert(file, '', `a.${f.toLowerCase()}`, { size: (n) => (mb = n / 1e6), engine: (x) => { got = x; slow(x); }, time: (s) => { if (s > 0) p = clamp(s / d, p, 1); } }, sig,
        { pre: ['-ss', String(A), '-t', String(d)], args: ['-map', '0:a:0', '-vn', '-map_metadata', '-1', '-af', af, '-ar', '44100', ...ENC[f]] });
      if (!sig.aborted) return bytes;
    } catch { if (!sig.aborted) { warn = got < 1 || !navigator.onLine ? t.engineErr : t.makeErr; say(warn); return null; } } finally { if (!sig.aborted) eng = null; }
  }
  async function make() {
    if (busy) { ctl.abort(); eng = null; view = 'edit'; return; }
    stop(); ph = before = null; more = {}; view = 'making';
    const b = await encode(fmt);
    if (b) { out = b; retry = false; view = 'done'; say(t.ready); tick().then(() => heading?.focus({ preventScroll: true })); } else if (b === null) { view = 'edit'; retry = true; }
  }
  async function extra(f: string) { // made on the first tap, saved at once; later taps save the same bytes
    if (job === f) return;
    if (!more[f]) { job = f; say(`${f} · ${t.making}`); const b = await encode(f); if (b === undefined) return; job = ''; if (!b) { warn = `${f} · ${warn}`; return; } more[f] = b; }
    warn = ''; save(f.toLowerCase(), more[f]);
  }
  function halt() { const f = job; ctl.abort(); eng = null; job = ''; tick().then(() => document.getElementById(`rt-${f}`)?.focus({ preventScroll: true })); }
  function save(as: string, b = out) { // M4R is the same file under another name; an audio type makes Firefox rename it .mp4
    const a = document.createElement('a'), u = URL.createObjectURL(new Blob([b as BlobPart], { type: ({ mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav' } as Record<string, string>)[as] || 'application/octet-stream' }));
    a.href = u; a.download = `${stem}-${t.suffix}.${as}`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); say(t.saved);
  }
  function back() { if (job) { ctl.abort(); eng = null; job = ''; } stop(); ph = null; warn = ''; view = 'edit'; focusWin(); }

  /* ---- pointer and keys ---- */
  const secPx = () => MAX / (frame!.offsetWidth - 2);
  function drag(e: PointerEvent, o: { from: (e: PointerEvent) => number; move: (v0: number, dx: number, e: PointerEvent) => void; end: () => void }) {
    if (dragging || e.button) return; // a second finger is ignored
    const el = e.currentTarget as HTMLElement, id = e.pointerId, x0 = e.clientX;
    el.setPointerCapture(id); dragging = true; const v0 = o.from(e);
    el.onpointermove = (m) => { if (m.pointerId === id) o.move(v0, m.clientX - x0, m); };
    el.onpointerup = el.onpointercancel = (u) => { if (u.pointerId !== id) return; el.onpointermove = el.onpointerup = el.onpointercancel = null; dragging = false; if (playing) play(A); o.end(); };
  }
  const sayA = () => say(`${t.start} ${words(A)}`), sayL = () => say(`${t.length} ${words(L)}`);
  const dragWin = { from: () => A, move: (v: number, dx: number) => { if (dx) setA(v - dx * secPx()); }, end: sayA };
  const dragLen = { from: () => L, move: (v: number, dx: number) => { if (dx) setL(v + dx * secPx()); }, end: sayL };
  const jump = (e: PointerEvent) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); setA(((e.clientX - r.left) / r.width) * D - L / 2); return 0; };
  const dragAll = { from: jump, move: (_: number, __: number, e: PointerEvent) => void jump(e), end: () => say(`${t.start} ${words(A)}, ${t.length} ${words(L)}`) };
  function keys(e: KeyboardEvent, on: (x: number) => void, now: number, enter?: () => void) {
    const s = e.shiftKey ? 1 : 0.1, n = ({ ArrowRight: s, ArrowUp: s, ArrowLeft: -s, ArrowDown: -s, PageUp: 5, PageDown: -5, Home: -1e4, End: 1e4 } as Record<string, number>)[e.key];
    if (n) on(now + n); else if (e.key === ' ') toggle(); else if (e.key === 'Enter' && enter) enter(); else return;
    e.preventDefault();
  }
  function onwheel(e: WheelEvent) {
    const d = e.shiftKey ? e.deltaY || e.deltaX : e.deltaX;
    if (!d || (!e.shiftKey && Math.abs(e.deltaX) <= Math.abs(e.deltaY))) return;
    e.preventDefault(); wheel += d * secPx(); const n = Math.trunc(wheel * 10) / 10; if (n) { wheel -= n; setA(A + n); }
  }
  // Enter handles the field itself; the change event some browsers send right after must not clear the message
  function typed(el: HTMLInputElement, len: boolean) {
    const v = parse(el.value);
    if (v == null) { warn = t.badTime; say(warn); } else if (len) { if (v !== L) setL(v); warn = ''; } else { if (r1(v) !== A) setA(v); warn = v > maxA ? put(t.late, { t: clock(maxA) }) : ''; if (warn) say(warn); }
    el.value = len ? num(L) : clock(A);
    if (warn) tick().then(() => { if (el === document.activeElement) el.scrollIntoView({ block: 'nearest' }); }); // the message makes the phone bar taller
  }
  function fieldKey(e: KeyboardEvent, len: boolean) {
    const el = e.currentTarget as HTMLInputElement;
    if (e.key === 'Enter') typed(el, len); else if (e.key === 'Escape') { el.value = len ? num(L) : clock(A); warn = ''; }
  }
  // − / +: one step, or ten a second after 400 ms
  let t1 = 0, t2 = 0, held = false;
  const nudge = (len: boolean, d: number) => (len ? setL(L + d) : setA(A + d)), off = () => { clearTimeout(t1); clearInterval(t2); };
  const click = (len: boolean, d: number) => { if (!held) nudge(len, d); held = false; say(words(len ? L : A)); };
  const press = (e: PointerEvent, len: boolean, d: number) => {
    const el = e.currentTarget as HTMLElement; held = false; off(); el.onpointerup = el.onpointerleave = el.onpointercancel = off;
    t1 = window.setTimeout(() => { held = true; t2 = window.setInterval(() => nudge(len, d), 100); }, 400);
  };

  onMount(() => {
    // the shell keeps a file dropped before this script ran (Base.astro)
    const w = window as unknown as { __convyReady: boolean; __convyPending: File[] }; w.__convyReady = true; open(w.__convyPending?.[0]);
    const over = (e: DragEvent) => e.preventDefault(), drop = (e: DragEvent) => { e.preventDefault(); open(e.dataTransfer?.files[0]); };
    addEventListener('dragover', over); addEventListener('drop', drop);
    const ro = new ResizeObserver(() => { W = box.clientWidth; vw = innerWidth; }); ro.observe(box);
    return () => { ctl.abort(); stop(); off(); ro.disconnect(); removeEventListener('dragover', over); removeEventListener('drop', drop); };
  });
  $effect(() => { document.documentElement.classList.toggle('rt-edit', editing || busy); });

  /* ---- waveform: one path per tone, bars fixed to the song every 5 px ---- */
  const amp = (a: number, b: number) => { let m = 0; for (let i = Math.floor(a * RATE); i < Math.max(b * RATE, Math.floor(a * RATE) + 1) && i < peaks.length; i++) m = Math.max(m, peaks[i]); return m; };
  const bar = (x: number, h: number, w: number, H: number) => { const l = Math.max(0.01, h - w); return `M${x.toFixed(1)} ${((H - l) / 2).toFixed(1)}v${l.toFixed(1)}`; };
  const wave = $derived.by(() => {
    const o = { dis: '', ham: '', son: '', cal: '' }, H = 184; if (!W || !frame || !D || frame.offsetWidth <= 2) return o; // no room for the frame: the scale would turn negative and read peaks before 0 (NaN); a new W redraws
    const x0 = frame.offsetLeft + 2, s = MAX / (frame.offsetWidth - 2), h = (a: number) => Math.max(3, a * H * 0.8);
    for (let n = Math.max(0, Math.ceil((V - x0 * s) / (5 * s))); ; n++) {
      const x = x0 + (n * 5 * s - V) / s + 2, c = n * 5 * s; if (x > W || c > D) break;
      const a = amp(c, c + 5 * s), inside = c >= A - 1e-6 && c < A + L - 0.02, b = (v: number) => bar(x, h(v), 3, H);
      if (view === 'error') o.son += b(a); else if (view === 'done') { if (inside) o.son += b(a * env(c)); } else if (!inside) o.dis += b(a);
      else { o.ham += b(a); if (!busy) o.son += b(a * env(c)); else if (c < A + L * p) o.cal += b(a * env(c)); }
    }
    return o;
  });
  const strip = $derived.by(() => {
    const o = { dis: '', son: '' }; if (!Z || !D) return o;
    for (let x = 1; x < Z - 1; x += 4) { const c = (x / Z) * D; o[c >= A && c < A + L ? 'son' : 'dis'] += bar(x + 1, Math.max(2, amp(c, c + (4 / Z) * D) * 29), 2, 32); }
    return o;
  });

  const pct = $derived(Math.round((eng ?? p) * 100)), rest = $derived(D - A < MAX ? D - A : 0);
  const pc = (n: number) => (lang === 'tr' ? `%${n}` : `${n}%`);
  const line = $derived(busy ? (eng != null ? put(t.got, { a: num(eng * mb), b: num(mb, 0) }) : '') : before != null ? put(t.moved, { t: clock(A) }) : ph != null ? `${playing ? t.playing : t.stopped} · ${clock(ph)}` : hint || t.hint);
  const fmts = ['MP3', 'M4A', 'WAV', 'FLAC', 'OGG', 'WMA', 'AIFF', `MP4 (${t.video})`];
</script>

<!-- svelte-ignore a11y_media_has_caption -->
<audio bind:this={audio} preload="metadata" onplaying={shape} onseeked={shape} ontimeupdate={() => { if (playing && !dragging && audio.currentTime >= A + L) ended(); }} onended={ended}></audio>
<input bind:this={input} data-testid="pick" type="file" hidden accept="audio/*,video/*,.m4a,.m4r,.flac,.ogg,.opus,.wma,.aif,.aiff,.amr,.caf,.mka,.mkv" onchange={() => { open(input.files?.[0]); input.value = ''; }} />

{#snippet ic(id: string, s16 = true)}<svg class="ic" class:s16 aria-hidden="true"><use href="#i-{id}" /></svg>{/snippet}
{#snippet steps(o: RingtoneCopy['iphone'])}<h3 class="h4">{o.h}</h3><p class="nt sub">{o.sub}</p><ol class="stl">{#each o.steps as s}<li><span>{s}</span></li>{/each}</ol><p class="nt stn">{o.note}</p>{/snippet}
{#snippet playBtn()}<button class="btn play" aria-disabled={busy} onclick={toggle}>{playing ? t.stop : t.play}</button>{/snippet}
{#snippet stepper(id: string, name: string, len: boolean, dn: string, up: string)}
  <div class="fs"><label class="lbl" for={id}>{name}</label><div class="stp"><button class="ib" aria-label={dn} onpointerdown={(e) => press(e, len, -0.1)} onclick={() => click(len, -0.1)}>−</button><input {id} inputmode="decimal" autocomplete="off" value={len ? num(L) : clock(A)} onchange={(e) => { if (e.currentTarget.value !== (len ? num(L) : clock(A))) typed(e.currentTarget, len); }} onkeydown={(e) => fieldKey(e, len)} /><button class="ib" aria-label={up} onpointerdown={(e) => press(e, len, 0.1)} onclick={() => click(len, 0.1)}>+</button></div></div>
{/snippet}
{#snippet fade(name: string, id: string, val: number, other: number, on: (v: number) => void)}
  <fieldset class="fs"><legend class="lbl">{name}</legend><div class="opt four">{#each FADES as v}<label><input type="radio" name={id} checked={v === val} disabled={v + other > L} onchange={() => on(v)} /><span>{v ? `${num(v, v % 1 ? 1 : 0)} ${t.s}` : t.none}</span></label>{/each}</div></fieldset>
{/snippet}

{#if view === 'empty'}
  <section class="hero"><div><p class="lbl">{t.eyebrow}</p><h1>{t.h1[0]}<br />{t.h1[1]}</h1><div class="cta"><button class="btn volt" id="rt-pick" onclick={() => input.click()}>{t.pick}</button><p class="nt">{t.drop}</p></div></div>
    <div class="side"><p class="lead">{t.lead}</p><p class="nt">{t.rights}</p><p class="nt">{t.opens}: {fmts.join(', ')}</p></div></section>
{:else}<h1 class="sr">{t.h1short}</h1>{/if}

<section class="box" bind:this={box} aria-label={t.region}>
  {#if view !== 'empty'}
    <div class="hd"><div class="ad"><p class="lbl">{t.label}</p><div class="nr"><p class="nm"><span>{view === 'done' ? `${stem}-${t.suffix}` : stem}</span><span>{view === 'done' ? `.${fmt.toLowerCase()}` : ext}</span></p>{#if editing}<button class="lk" onclick={() => input.click()}>{t.change}</button>{/if}</div>{#if editing}<p class="nt" data-testid="src">{[ext.slice(1).toUpperCase(), clock(D), `${size(file!.size)} MB`].filter(Boolean).join(' · ')}</p>{/if}</div>
      {#if view !== 'error' || err === 'short'}<div class="hr" class:wait={view === 'reading'}>
        {#if busy}<p class="fig" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={pct} aria-label={eng != null ? t.engine : t.making}>{#if lang === 'tr'}<span class="u">%</span>{pct}{:else}{pct}<span class="u">%</span>{/if}</p><p class="nt">{eng != null ? t.engine : t.making}</p>
        {:else}<p class="fig"><span class="sr">{put(t.chosen, { a: num(err === 'short' && view === 'error' ? down(D) : L), b: num(maxL) })}</span><b aria-hidden="true">{num(view === 'error' ? down(D) : L)}<span class="u">{t.s}</span></b></p>
          {#if view === 'done'}<p class="nt">{fmt} · {size(out!.length)} MB</p>{:else if editing}<p class="nt">{D < MAX && !A && L === maxL ? t.whole : put(t.upTo, { n: num(maxL).replace(/[.,]0$/, '') })}</p>{/if}{/if}
      </div>{/if}</div>
  {/if}

  {#if view !== 'error' || err === 'short'}
    <div class="tp" style:--l={L} style:--p={ph == null ? 0 : ph - V}>
      <i class="fr" bind:this={frame}></i>
      {#if view !== 'empty' && view !== 'reading'}<svg class="w" viewBox="0 0 {W || 1} 184" aria-hidden="true"><path class="dis" d={wave.dis} /><path class="ham" d={wave.ham} /><path class="son" d={wave.son} /><path class="cal" d={wave.cal} /></svg>{/if}
      <i class="ln"></i>
      {#if view === 'empty'}<div class="in"><p class="fig" aria-hidden="true">30<span class="u">{t.s}</span></p><p class="nt">{t.frame}</p></div>
      {:else if view === 'reading'}<div class="in" role="status"><p class="nm">{eng != null ? t.engine : t.reading}</p><p class="nt">{eng != null ? put(t.got, { a: num(eng * mb), b: num(mb, 0) }) : t.reading2}</p></div>{/if}
      {#if ph != null && (editing || view === 'done')}<i class="pl"></i>{/if}
      {#if editing}
        <div class="win" bind:this={win} role="slider" tabindex="0" aria-label={t.start} aria-valuemin="0" aria-valuemax={maxA} aria-valuenow={A} aria-valuetext={words(A)} aria-describedby="rt-keys" onpointerdown={(e) => drag(e, dragWin)} {onwheel} onkeydown={(e) => keys(e, setA, A, here)}></div>
        <div class="hn" role="slider" tabindex="0" aria-label={t.length} aria-valuemin={MIN} aria-valuemax={maxL} aria-valuenow={L} aria-valuetext={words(L)} onpointerdown={(e) => drag(e, dragLen)} onkeydown={(e) => keys(e, setL, L)}></div>
      {/if}
    </div>
  {/if}
  {#if view === 'empty'}<div class="ip" aria-hidden="true"><p class="nt">0</p><p class="nt tk" style:--n={10}>10</p><p class="nt tk" style:--n={20}>20</p><p class="nt r">30 {t.s}</p></div>
  {:else if view === 'done'}<div class="ip" aria-hidden="true">{#if L >= 6}<p class="nt">0:00</p>{/if}<p class="nt tk" style:--n={L}>{clock(L)}</p></div>
  {:else if editing || busy}
    <div class="ip"><p class="nt line">{line}</p>{#if before != null && editing}<button class="lk" onclick={undo}>{t.undo}</button>{/if}
      {#if !(before != null && vw < 360) && !(rest && rest < (vw < 360 ? 22 : vw < 768 ? 17 : 8))}<p class="nt" class:r={!rest} class:tk={rest} style:--n={rest || null}>{rest ? clock(down(D)) : `30 ${t.s}`}</p>{/if}</div>
    <p class="sr" id="rt-keys">{t.keys}</p>
    <div class="ov" class:off={busy} aria-hidden="true" onpointerdown={(e) => drag(e, dragAll)}><svg viewBox="0 0 {Z || 1} 32"><path class="dis" d={strip.dis} /><path class="son" d={strip.son} /></svg><i class="ovw" style:left="{(A / D) * 100}%" style:width="{(L / D) * 100}%"></i>{#if ph != null && editing}<i class="pl2" style:left="{(ph / D) * 100}%"></i>{/if}</div>
    <div class="ct" inert={busy}>
      {@render stepper('rt-a', t.start, false, t.startDn, t.startUp)}
      {@render stepper('rt-l', t.length, true, t.lenDn, t.lenUp)}
      {@render fade(t.fadeIn, 'rt-in', fin, fout, (v) => (fin = v))}
      {@render fade(t.fadeOut, 'rt-out', fout, fin, (v) => (fout = v))}
      <div class="fs"><label class="lbl" for="rt-v">{t.vol}</label><div class="vol"><input id="rt-v" type="range" min="10" max="100" step="5" value={vol} oninput={(e) => (vol = +e.currentTarget.value)} aria-valuetext={vol === 100 ? t.volFull : put(t.volText, { n: vol })} /><output for="rt-v">{pc(vol)}</output></div></div>
      <fieldset class="fs"><legend class="lbl">{t.phone}</legend><div class="opt">{#each ['iPhone', 'Android'] as const as v}<label><input type="radio" name="rt-phone" checked={v === phone} onchange={() => (phone = v)} /><span>{v}</span></label>{/each}</div></fieldset>
    </div>
    <p class="nt mt">{fmt} · ≈{size(L * 24000)} MB</p>
    {#if editing && !warn && noFit}<p class="ms">{t.noFit}</p>{/if}
    <div class="acts">{#if editing && warn}<p class="ms">{@render ic('error-16')}<span>{warn}</span></p>{/if}{@render playBtn()}<button class="btn" bind:this={hereBtn} aria-disabled={busy || ph == null} onclick={here}>{t.here}</button><button class="btn prim main" onclick={make}>{busy ? t.stop : retry ? t.retry : t.make}</button><p class="nt">{fmt} · ≈{size(L * 24000)} MB</p></div>
  {:else if view === 'reading'}<div class="acts one"><button class="btn" onclick={cancel}>{t.cancel}</button></div>{/if}

  {#if view === 'done'}
    <div class="res"><div><p class="done">{@render ic('done-16')}<span aria-hidden="true">{t.signed}</span><span class="sr">{t.signedFull}</span></p><h2 tabindex="-1" bind:this={heading}>{t.ready}</h2>
        <div class="sv"><button class="btn prim" onclick={() => save(fmt.toLowerCase())}>{put(t.save, { f: fmt })}</button>{@render playBtn()}</div>
        {#if phone === 'iPhone'}<p class="nt alt"><button class="lk" onclick={() => save('m4r')}>{t.m4r}</button> {t.m4rNote}</p>{/if}
        <div class="fm">{#each ['MP3', 'WAV'] as f}{#if f !== fmt}<button class="lk" id="rt-{f}" aria-disabled={job === f} onclick={() => extra(f)}>{put(t.save, { f })}</button>{/if}{/each}</div>
        {#if warn}<p class="ms">{@render ic('error-16')}<span>{warn}</span></p>
        {:else if job}<p class="nt fmn"><span role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={pct} aria-label={eng != null ? t.engine : t.making}>{eng != null ? t.engine : `${job} · ${t.making}`} {pc(pct)}</span><button class="lk" onclick={halt}>{t.cancel}</button></p>
        {:else}<p class="nt fmn">{t.wavNote}</p>{/if}
        <button class="btn quiet bk" onclick={back}>{t.back}</button></div>
      <div>{@render steps(phone === 'iPhone' ? t.iphone : t.android)}</div></div>
  {:else if view === 'error'}
    <div class="er"><div>{@render ic('error', false)}<h2 tabindex="-1" bind:this={heading}>{t.err[err][0]}</h2><p class="why">{put(t.err[err][1], { x: errX })}</p><button class="btn prim" onclick={() => input.click()}>{t.other}</button></div>
      <div class="yan"><p class="lbl">{t.opens}</p><ul class="fmt">{#each fmts as f}<li>{f}</li>{/each}</ul><p class="nt">{t.orig}</p></div></div>
  {/if}
</section>

{#if view !== 'done'}<section class="ek"><h2>{t.add}</h2><p class="lead">{t.addLead}</p><div class="ek2"><div>{@render steps(t.iphone)}</div><div>{@render steps(t.android)}</div></div></section>{/if}
<p class="sr" role="status">{said}</p>

<style>
  /* zil-sesi-v1 stil.css; colours, type, .btn, .fig, .lbl, .lead come from the site's shared sheets */
  p, ol, ul, fieldset{ margin:0; padding:0; border:0; min-width:0; } ol, ul{ list-style:none; } p, li{ max-width:none; }
  .nm{ font:500 var(--h4)/var(--lh-h4) var(--font-ui); letter-spacing:var(--tracking-heading); overflow-wrap:anywhere; } .nm span + span{ color:var(--c-ink-3); }
  @media (max-width:1199px){ .nr .nm{ display:flex; align-items:flex-end; } .nm span{ display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; overflow:hidden; } .nm span + span{ flex:none; max-width:50%; } }
  .fig{ margin-left:-.03em; flex:none; } .fig b{ font-weight:inherit; } .fig b .u, .in .u{ margin-left:.08em; }
  .nt{ font:400 var(--text-sm)/1.4 var(--font-ui); color:var(--c-ink-2); }
  .btn{ -webkit-tap-highlight-color:transparent; } .btn[aria-disabled="true"]{ cursor:default; color:var(--c-ink-3); border-color:var(--c-line); }
  .lk{ position:relative; border:0; background:none; padding:0; color:var(--c-ink); font:500 var(--text-sm)/1.4 var(--font-ui); text-decoration:underline; text-underline-offset:3px; cursor:pointer; white-space:nowrap; } .lk::before{ content:""; position:absolute; inset:-13px -8px; }
  @media (hover:hover) and (pointer:fine){ .lk:hover{ color:var(--c-ink-2); } .ib:hover{ background:var(--c-raised); } }

  .hero{ padding-bottom:var(--s2); display:grid; gap:var(--s5); } .hero h1{ margin-top:var(--s3); } .cta{ display:flex; align-items:center; gap:var(--s4); flex-wrap:wrap; margin-top:var(--s5); }
  .side .lead{ max-width:32ch; } .side .nt{ margin-top:var(--s3); max-width:44ch; }
  @media (min-width:1024px){ .hero{ grid-template-columns:8fr 4fr; gap:var(--s6); padding-bottom:var(--s4); } .side{ align-self:end; } }
  @media (max-width:767px){ .hr{ flex-wrap:wrap; } .cta .btn{ width:100%; } .cta .nt{ display:none; } }

  .box{ --pad:16px; margin-top:var(--s4); padding:var(--s5) var(--pad); background:var(--c-surface); border:1px solid var(--c-line); border-radius:var(--r-panel); overflow:clip; }
  h1.sr + .box{ margin-top:0; }
  @media (min-width:768px){ .box{ --pad:40px; margin-top:var(--s5); padding:var(--s6) var(--pad); } }
  .hd{ display:flex; justify-content:space-between; align-items:flex-end; gap:var(--s4); flex-wrap:wrap; } .ad{ flex:1 1 240px; } .hr{ display:flex; align-items:baseline; gap:var(--s2) var(--s3); min-height:var(--h1); } .hr.wait{ visibility:hidden; }
  .nr{ display:flex; align-items:baseline; gap:var(--s4); margin-top:var(--s1); }

  /* the fixed frame: --z = width of 30 s, --x = the start line, --l = chosen length (s) */
  .tp, .ip{ --x:16px; --z:calc(100% - 76px); position:relative; margin:0 calc(var(--pad) * -1); } @media (min-width:768px){ .tp, .ip{ --x:15%; --z:70%; } }
  .tp{ --h:184px; height:var(--h); margin-top:var(--s5); } .tp > *{ position:absolute; top:0; height:var(--h); }
  .fr{ left:calc(var(--x) - 2px); width:calc(var(--z) + 2px); background:var(--c-raised); } .w{ left:0; width:100%; pointer-events:none; }
  .ln{ left:var(--x); width:2px; margin-left:-2px; background:var(--c-ink); pointer-events:none; }
  .win{ left:0; right:0; cursor:grab; touch-action:pan-y; -webkit-user-select:none; user-select:none; } .win:active{ cursor:grabbing; } .win:focus-visible{ outline-offset:-4px; }
  .hn{ left:calc(var(--x) + var(--z) * var(--l) / 30); width:var(--tap); cursor:ew-resize; touch-action:pan-y; }
  .hn::before{ content:""; position:absolute; inset:0 auto 0 0; width:14px; border-radius:0 6px 6px 0; background:var(--c-ink); } .hn::after{ content:""; position:absolute; top:50%; left:6px; width:2px; height:20px; margin-top:-10px; background:var(--c-surface); }
  .hn:focus-visible{ outline:0; } .hn:focus-visible::before{ outline:2px solid var(--c-focus); outline-offset:2px; }
  .pl{ left:calc(var(--x) + var(--z) * var(--p) / 30); width:6px; margin-left:-3px; background:var(--c-signal); border-inline:2px solid var(--c-raised); pointer-events:none; }
  .in{ left:var(--x); width:var(--z); padding:var(--s5); display:flex; flex-direction:column; justify-content:flex-end; pointer-events:none; }
  path{ fill:none; stroke-width:3; stroke-linecap:round; } .ov path{ stroke-width:2; } .dis{ stroke:var(--c-line-strong); } .ham{ stroke:var(--c-trace); } .son{ stroke:var(--c-ink); } .cal{ stroke:var(--c-signal); }
  .ip{ display:flex; align-items:center; height:36px; } .ip::before{ content:""; flex:0 0 calc(var(--x) - 2px); } .ip .lk{ margin-left:var(--s4); } .line{ font-feature-settings:"tnum"; }
  .r{ position:absolute; right:60px; } @media (min-width:768px){ .r{ right:15%; } } .tk{ position:absolute; left:calc(var(--x) + var(--z) * var(--n) / 30); transform:translateX(-50%); }
  .ov{ position:relative; height:44px; margin-top:var(--s1); padding:6px 0; cursor:pointer; touch-action:pan-y; } .ov.off{ pointer-events:none; } .ov svg{ display:block; width:100%; height:32px; }
  .ovw{ position:absolute; top:0; bottom:0; min-width:8px; border:2px solid var(--c-ink); border-radius:6px; pointer-events:none; } .pl2{ position:absolute; top:0; bottom:0; width:2px; margin-left:-1px; background:var(--c-signal); pointer-events:none; }

  .ct{ display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:var(--s4) var(--s3); margin-top:var(--s5); } .ct > .fs:nth-child(3), .ct > .fs:nth-child(4){ grid-column:1 / -1; } .ct[inert]{ opacity:.4; }
  @media (min-width:768px){ .ct > .fs:nth-child(n){ grid-column:auto; } .ct{ gap:var(--s4) var(--s5); } }
  @media (min-width:1024px){ .ct{ grid-template-columns:repeat(3,minmax(0,1fr)); gap:20px var(--s6); } .ct > .fs:nth-child(5){ grid-area:1/3; } .ct > .fs:nth-child(6){ grid-area:2/3; } }
  @media (max-width:359px){ .ct{ grid-template-columns:minmax(0,1fr); } }
  .fs{ display:grid; grid-template-columns:minmax(0,1fr); gap:var(--s2); align-content:start; } legend{ padding:0; margin-bottom:var(--s2); } fieldset.fs{ display:block; }
  .opt{ display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); border:1px solid var(--c-line-strong); border-radius:var(--r-ctl); padding:3px; gap:3px; height:48px; } .opt.four{ grid-template-columns:repeat(4,minmax(0,1fr)); }
  .opt label{ position:relative; display:grid; } .opt input{ position:absolute; inset:-4px 0; opacity:0; margin:0; width:100%; height:calc(100% + 8px); cursor:pointer; } .opt input:disabled{ cursor:default; }
  .opt span{ display:grid; place-items:center; border-radius:5px; font:500 var(--text-sm)/1 var(--font-ui); color:var(--c-ink-2); white-space:nowrap; font-feature-settings:"tnum"; }
  .opt input:checked + span{ background:var(--c-ink); color:var(--c-bg); } .opt input:focus-visible + span{ outline:2px solid var(--c-focus); outline-offset:2px; } .opt input:disabled + span{ color:color-mix(in srgb, var(--c-ink-2) 40%, transparent); cursor:default; }
  .stp{ display:grid; grid-template-columns:48px minmax(0,1fr) 48px; height:48px; border:1px solid var(--c-line-strong); border-radius:var(--r-ctl); overflow:clip; } .stp:has(input:focus-visible){ outline:2px solid var(--c-focus); outline-offset:2px; }
  .stp input{ width:100%; min-width:0; border:0; outline:0; background:none; text-align:center; color:var(--c-ink); font:500 var(--text-md)/1 var(--font-ui); font-feature-settings:"tnum"; } .ib{ border:0; background:none; color:var(--c-ink); font:500 20px/1 var(--font-ui); cursor:pointer; touch-action:manipulation; } .ib:focus-visible{ outline-offset:-4px; }
  .vol{ display:flex; align-items:center; gap:var(--s3); height:48px; } .vol output{ width:4.5ch; text-align:end; font:500 var(--text-sm)/1.45 var(--font-ui); font-feature-settings:"tnum"; }
  input[type=range]{ appearance:none; -webkit-appearance:none; flex:1 1 0; width:0; min-width:0; height:44px; background:none; margin:0; cursor:pointer; }
  input[type=range]::-webkit-slider-runnable-track{ height:4px; border-radius:2px; background:var(--c-line-strong); } input[type=range]::-moz-range-track{ height:4px; border-radius:2px; background:var(--c-line-strong); }
  input[type=range]::-webkit-slider-thumb{ -webkit-appearance:none; width:24px; height:24px; margin-top:-10px; border-radius:50%; background:var(--c-ink); border:3px solid var(--c-surface); outline:1px solid var(--c-ink); } input[type=range]::-moz-range-thumb{ width:18px; height:18px; border-radius:50%; background:var(--c-ink); border:3px solid var(--c-surface); outline:1px solid var(--c-ink); }
  .ms{ display:flex; gap:var(--s2); align-items:flex-start; margin-top:var(--s4); font:400 var(--text-sm)/1.45 var(--font-ui); max-width:62ch; } .ms .ic{ margin-top:1px; color:var(--c-danger-text); }

  .mt{ margin-top:var(--s4); } @media (min-width:768px){ .mt{ display:none; } }
  .acts{ display:flex; align-items:center; gap:var(--s3); margin-top:var(--s5); } .acts .btn{ min-width:0; }
  /* messages sit in the bar, so on phones they stay in view with it; the margins keep the wide layout's gaps (s4 above, s5 below) and fill the row past .ms's 62ch */
  .acts:has(.ms){ flex-wrap:wrap; } .acts .ms{ flex:0 0 100%; margin:calc(var(--s4) - var(--s5)) max(0px,100% - 62ch) calc(var(--s5) - var(--s3)) 0; }
  @media (min-width:768px){ .acts .play{ min-width:88px; } .acts .main{ min-width:132px; } }
  @media (max-width:767px){ :global(html.rt-edit){ scroll-padding-bottom:156px; } :global(html.rt-edit:has(.acts .ms)){ scroll-padding-bottom:240px; } .acts{ position:sticky; bottom:0; z-index:2; display:grid; grid-template-columns:minmax(0,2fr) minmax(0,3fr); gap:var(--s2); margin:var(--s4) calc(var(--pad) * -1) calc(var(--s5) * -1); padding:var(--s3) var(--pad) var(--s4); background:var(--c-surface); border-top:1px solid var(--c-line); } .acts .btn{ padding:0 var(--s2); } .acts .main{ grid-column:1 / -1; } .acts .nt{ display:none; } .acts .ms{ grid-column:1 / -1; margin:0; } .acts.one{ position:static; border:0; grid-template-columns:1fr; } }
  @media (max-width:359px){ .acts{ grid-template-columns:minmax(0,1fr) minmax(0,2fr); } }
  @media (max-height:480px){ .acts{ position:static; } :global(html.rt-edit), :global(html.rt-edit:has(.acts .ms)){ scroll-padding-bottom:24px; } }

  .res{ display:grid; gap:var(--s6); margin-top:var(--s5); animation:rt-in var(--d-enter) var(--ease-turn); } @keyframes rt-in{ from{ opacity:0; transform:translateY(8px); } }
  @media (prefers-reduced-motion:reduce){ .res{ animation:none; } }
  .done{ display:inline-flex; align-items:center; gap:6px; height:28px; padding:0 var(--s3) 0 10px; border-radius:14px; background:var(--c-accent); color:var(--c-on-accent); font:500 var(--text-sm)/1 var(--font-ui); }
  .res h2, .er h2{ font:500 var(--h3)/var(--lh-h3) var(--font-ui); letter-spacing:var(--tracking-heading); max-width:22ch; } .res h2{ margin-top:var(--s3); } .res h2:focus, .er h2:focus{ outline:0; }
  .sv{ display:flex; flex-wrap:wrap; gap:var(--s3); margin-top:var(--s5); } .alt{ margin-top:var(--s4); } .fm{ display:flex; flex-wrap:wrap; gap:var(--s5); margin-top:var(--s5); } .fmn{ display:flex; gap:var(--s4); margin-top:var(--s3); font-feature-settings:"tnum"; } .lk[aria-disabled="true"]{ color:var(--c-ink-3); cursor:default; } .bk{ margin:var(--s4) 0 0 calc(var(--s3) * -1); }
  .h4{ font:500 var(--h4)/var(--lh-h4) var(--font-ui); letter-spacing:var(--tracking-heading); max-width:none; } .sub{ margin-top:var(--s1); } .stn{ margin:var(--s4) 0 0 var(--s5); }
  .stl{ display:grid; gap:var(--s3); margin-top:var(--s4); counter-reset:n; font:400 var(--text-md)/1.5 var(--font-ui); } .stl li{ display:grid; grid-template-columns:24px minmax(0,1fr); counter-increment:n; } .stl li::before{ content:counter(n); font-weight:500; color:var(--c-ink-3); font-feature-settings:"tnum"; }
  @media (min-width:1024px){ .res{ grid-template-columns:5fr 6fr; gap:var(--s9); padding-bottom:var(--s2); } }
  @media (max-width:767px){ .sv .prim{ flex:1 1 100%; order:-1; } .sv .btn{ flex:1; } }

  .er{ display:grid; gap:var(--s6); margin-top:var(--s6); } .er .ic{ width:32px; height:32px; margin:0 0 var(--s3) -4px; color:var(--c-danger-text); } .why{ margin-top:var(--s3); color:var(--c-ink-2); max-width:44ch; font:400 var(--text-md)/1.5 var(--font-ui); } .er .btn{ margin-top:var(--s5); }
  .fmt{ display:flex; flex-wrap:wrap; gap:var(--s2); margin:var(--s3) 0; } .fmt li{ padding:6px 10px; border:1px solid var(--c-line); border-radius:var(--r-ctl); font:500 var(--text-sm)/1.3 var(--font-ui); }
  @media (min-width:1024px){ .er{ grid-template-columns:7fr 5fr; gap:var(--s9); padding-bottom:var(--s3); } .yan{ align-self:end; } } @media (max-width:767px){ .er .btn{ width:100%; } }

  .ek{ padding:var(--s9) 0 0; } .ek > h2{ max-width:none; } .ek > .lead{ margin-top:var(--s3); font-size:var(--text-md); line-height:var(--leading-body); letter-spacing:0; } .ek2{ display:grid; gap:var(--s7); margin-top:var(--s6); } @media (min-width:768px){ .ek2{ grid-template-columns:1fr 1fr; gap:var(--s6); } }
  @media (forced-colors:active){ .opt input:checked + span, .ln, .hn::before, .ovw, path{ forced-color-adjust:none; } input[type=range]{ --c-line-strong:CanvasText; --c-ink:CanvasText; } }
</style>
