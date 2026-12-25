<script lang="ts">
  // Tool page island: header tools, device panel, stage, queue log. Howband (children) and wordmark (wm) are static Astro slots.
  // Stage subject rule (veri.js): oldest running job; else the file that needs attention; else the last result. A row's name button
  // pins a file (T1). The stage keeps a subject ≥ 1200 ms; ≥ 2 completions inside that window switch it to count mode (HAREKET §3.1).
  import { onMount, tick, type Snippet } from 'svelte';
  import { q, add, again, setTarget, applyToKind, convert, stop, stopAll, retry, remove, stage, save, share, saveZip, reconvert, refreshDevice, removeEngines, byIdItem, jobs, type Item } from '../lib/queue.svelte';
  import { formatter, fmt } from '../lib/fmt';
  import { announcer } from '../lib/live';
  import { T, d } from '../lib/motion';
  import { isJob, isReady, outName } from '../lib/view';
  import type { Lang, Copy } from '../i18n';
  import Stage from './Stage.svelte';
  import Log from './Log.svelte';
  import type DevicePanel from './DevicePanel.svelte';
  import type * as PdfUi from './pdf-ui';
  import Icon from './Icon.svelte';
  import ThemeBtn from './ThemeBtn.svelte';

  let { lang, t: copyT, hrefs, alt, wm, children }: { lang: Lang; t: Copy; hrefs: string[]; alt: string; wm?: Snippet; children?: Snippet } = $props();
  const x = formatter(lang, copyT);
  const t = x.t;
  let input: HTMLInputElement;
  let chipEl: HTMLButtonElement;
  let dp: DevicePanel;
  // the panel is not first-load UI: its chunk loads when the page is idle (or on the first chip press), outside the island budget
  let DP = $state<typeof DevicePanel>();
  const dpLoad = () => import('./DevicePanel.svelte').then((m) => (DP = m.default));
  let pdf = $state<typeof PdfUi>(); // several images → one PDF: lazy too; until it is here each image is its own PDF
  let panelOpen = $state(false);
  let busy = $state(false);
  let menuOpen = $state(false);
  let dragging = $state(false);
  let touch = $state(false);
  let opening = $state(false);
  const live = typeof window === 'undefined' ? null : announcer();

  // ---- subject, dwell, count mode ----
  let pinned = $state<number | null>(null);
  let instant = $state(false);
  let subId = $state<number | null>(null);
  let since = 0;
  let count = $state(false);
  let completing = $state<number[]>([]);
  let shown = $state<number[]>([]);
  const doneTimes: number[] = [];
  let dwellT = 0, countT = 0;

  function rule(): number | null {
    const it = q.items;
    const pick = (f: (i: Item) => boolean) => it.find(f)?.id;
    return pick((i) => completing.includes(i.id)) ?? pick((i) => i.st === 'running') ?? pick((i) => i.st === 'queued')
      ?? pick((i) => i.st === 'failed') ?? pick((i) => i.st === 'needs') ?? pick((i) => !!i.block) ?? pick(isReady)
      ?? pick((i) => i.st === 'unsupported' || i.st === 'offline') ?? [...it].reverse().find((i) => i.st === 'done' || i.st === 'cleared')?.id ?? it[0]?.id ?? null;
  }
  $effect(() => {
    const want = pinned != null && byIdItem(pinned) ? pinned : rule();
    if (want === subId) return;
    const cur = byIdItem(subId);
    if (cur?.st === 'done' && pinned !== want && !'running queued failed'.includes(byIdItem(want)!.st)) return; // a result stays until a job starts (4.1.3: Save never silently becomes Convert)
    const wait = pinned === want || !cur ? 0 : T.dwell - (Date.now() - since);
    clearTimeout(dwellT);
    if (wait > 0) { dwellT = window.setTimeout(() => { subId = want; since = Date.now(); }, wait); return; }
    subId = want; since = Date.now();
  });
  const sub = $derived(count ? null : byIdItem(subId));

  // ---- transitions of item state: live region, completing hold, t-show, count mode ----
  const prev = new Map<number, { st: string; block: boolean; warn: boolean }>();
  let prevEngine: string | null = null;
  let engineSaid = false;
  // batch boundary (live.batch): the jobs one Convert press created + jobs that join while that batch still runs
  const batchIds = new Set<number>();
  let batchOpen = false;
  $effect(() => {
    const items = q.items.map((i) => ({ i, st: i.st, block: !!i.block, warn: i.warn }));
    const running = q.items.filter(isJob).length;
    for (const { i, st, block, warn } of items) {
      const p = prev.get(i.id);
      if (!p) {
        live?.say(i.empty ? fmt(t.live.empty, { name: i.n }) : st === 'unsupported' ? fmt(t.live.unsupported, { name: i.n, ext: i.f }) : fmt(st === 'needs' ? t.live.needs : t.live.added, { name: i.n, size: x.say(i.i) }));
      } else if (p.st !== st) {
        if ((st === 'queued' || st === 'running') && !batchIds.has(i.id)) { if (!batchOpen) { batchIds.clear(); batchOpen = true; } batchIds.add(i.id); }
        if (st === 'running') setTimeout(() => shown = [...shown, i.id], T.tShow);
        if (st === 'done') onDone(i, running);
        if (st === 'cancelled') live?.say(fmt(t.live.stopped, { name: i.n }));
        if (st === 'offline') live?.say(fmt(t.live[({ av: 'offline', image: 'offlineImage', doc: 'offlineDoc', pdf: 'offlinePdf' } as const)[i.eng ?? 'av']], { name: i.n, size: x.dl(q.sizes[i.eng ?? 'av']?.transfer) }));
        if (st === 'failed') live?.failed(failName(i), (name) => { const w = i.error && (t.err.tag as Record<string, string>)[i.error]; return w ? fmt(t.live.failedWhy, { name, why: w }) : fmt(t.live.failed, { name }); }, (f, names) => fmt(t.live.failedN, { f, names }));
      }
      if (block ? !p?.block : warn && !p?.warn) live?.say(fmt(t.live[block ? 'blocked' : 'warned'], { name: i.n, size: x.say(i.i) }));
      prev.set(i.id, { st, block, warn });
    }
    if (!running) batchOpen = false;
    const e = q.engine?.key ?? null;
    if (prevEngine === 'av' && !e && !engineSaid && q.items.some((i) => i.eng === 'av' && i.st === 'running')) { engineSaid = true; live?.say(t.live.engine); } // once: ffmpeg reloads from cache per job
    prevEngine = e;
    if (count && running <= 1) { clearTimeout(countT); countT = window.setTimeout(() => { if (q.items.filter((i) => i.st === 'running').length <= 1) count = false; }, T.dwell); }
  });
  // one getter per item, so a set that fails twice inside one window is one failure, named as it stands now
  const failNames = new Map<number, () => string>();
  const failName = (i: Item) => { let g = failNames.get(i.id); if (!g) failNames.set(i.id, g = () => { const f = byIdItem(i.id); return f?.st === 'failed' ? pdf?.blame(f) || f.n : ''; }); return g; };
  function onDone(i: Item, running: number) {
    const hold = d(T.fill + T.done);
    if (hold && !count) { completing = [...completing, i.id]; setTimeout(() => (completing = completing.filter((n) => n !== i.id)), hold); }
    const now = Date.now(); doneTimes.push(now);
    while (doneTimes.length && now - doneTimes[0] > T.dwell) doneTimes.shift();
    if (doneTimes.length >= 2) count = true;
    const ids = new Set(batchIds);
    const batch = q.items.filter((f) => ids.has(f.id));
    // last job of an all-done batch → live.batch with sizes summed over this batch only; otherwise "d of n converted" (HAREKET §5.1)
    const summary = () => {
      const dn = batch.filter((f) => f.st === 'done');
      return running === 0 && dn.length === batch.length
        ? fmt(t.live.batch, { n: dn.length, in: x.say(dn.reduce((s, f) => s + f.i, 0)), out: x.say(dn.reduce((s, f) => s + (f.o ?? 0), 0)) })
        : fmt(t.live.progress, { d: dn.length, n: batch.length });
    };
    live?.done(fmt(t.live.done, { name: outName(i), in: x.say(i.i), out: x.say(i.o ?? 0) }), summary, () => q.items.filter(isJob).length, running === 0);
  }

  // ---- actions ----
  function choose() { input.click(); }
  function picked() { if (input.files?.length) ingest(input.files); input.value = ''; }
  function doConvert() { pinned = null; convert(); live?.say(t.live.start); }
  async function doRemove(id: number, e?: MouseEvent) {
    const it = byIdItem(id); if (!it) return;
    const fromRow = !!(e?.currentTarget as Element | null)?.closest('.row'); // read before any await
    const i = q.items.indexOf(it);
    if (e?.detail === 0) { instant = true; setTimeout(() => (instant = false), T.exit + 200 + 50); } // keyboard: no exit, no FLIP, no stage swap (HAREKET §3.4)
    remove(id); if (pinned === id) pinned = null;
    live?.say(fmt(t.live.removed, { name: it.n }));
    await tick();
    // focus never falls to <body> (KALDIR-VE-SILINDI §1.4): next row's name, else the previous one; one file left or Remove on the stage → the slot; nothing left → Choose files
    const next = q.items[Math.min(i, q.items.length - 1)];
    const target = (fromRow && q.items.length > 1 && next && document.getElementById('nm-' + next.id)) || document.getElementById('sg-act') || document.querySelector<HTMLElement>('[data-testid=choose]');
    target?.focus();
  }
  function pick(it: Item, label: string) {
    const batch = it.k === 'image' && q.items.filter((f) => f.k === it.k && (f.st === 'needs' || isReady(f))).length > 1;
    if (batch) applyToKind(it.k, label); else setTarget(it.id, label);
  }
  // A11-7 / QA-2: a pick on the stage never moves it on (focus fell to <body>, and an audio file's late swap could take the next pick); "Next file" does
  function stagePick(it: Item, label: string) { pick(it, label); if (q.items.length > 1) pinned = it.id; }
  // show a file on the stage at once and focus its format (checked chip, else the first; radios are named to-<id>, so a leaving layer never matches)
  async function show(id: number | null, say?: string) {
    if (id == null) return;
    instant = true; pinned = id; stage(id); await tick();
    const r = [...document.getElementsByName('to-' + id)] as HTMLInputElement[]; (r.find((e) => e.checked) || r[0] || document.getElementById('sg-act'))?.focus();
    setTimeout(() => (instant = false), T.swapOut + T.swapIn); if (say) live?.say(say);
  }
  const next = (id: number) => { const it = byIdItem(id)!; show(id, `${it.n}, ${fmt(t.sr.fileOf, { i: q.items.indexOf(it) + 1, n: q.items.length })}. ${t.pick.reason}`); };
  const doAgain = (id: number) => show(again(id)); // UX-1: the new row is announced by the transitions effect ("… added. Choose a format.")
  function doSave(id: number) { save(id); live?.say(fmt(t.live.saved, { name: outName(byIdItem(id)!) })); } // UX-2
  function doStage(id: number, e: MouseEvent) {
    instant = e.detail === 0; // keyboard: the stage swaps with 0 ms (HAREKET §3.4); focus stays on the name button
    pinned = id; stage(id);
    setTimeout(() => (instant = false), T.swapOut + T.swapIn);
  }
  function doRetry(id: number) { retry(id); live?.say(t.live.start); }
  async function doStopAll() {
    stopAll(); await tick();
    if (!document.activeElement || document.activeElement === document.body) document.getElementById('sg-act')?.focus(); // the header button is gone now
  }
  const stageActs = { choose, convert: doConvert, stop, stopAll: doStopAll, save: doSave, again: doAgain, next, share, reconvert, retry: doRetry, remove: doRemove, pick: stagePick, removeEngines };
  const logActs = { add: choose, stopAll: doStopAll, saveZip, save: doSave, reconvert, retry: doRetry, remove: doRemove, stage: doStage, pick };
  const delays = new Map<number, number>();
  const delay = (id: number) => delays.get(id); // undefined: the row is not from the latest drop (no entry motion)
  function ingest(files: FileList | File[]) {
    delays.clear(); // new files (added = pinned)  that need a format take the stage
    // UX-17: the first file loads the sniff chunk and reads its header; past 300 ms the hero button says so (and the live region)
    const slow = setTimeout(() => { opening = true; live?.say(t.live.opening); }, 300);
    add(files, (fresh) => { pinned = fresh[0]?.id ?? null; fresh.forEach((it, k) => delays.set(it.id, Math.min(k, 7))); }).then(tick).then(() => { // stagger only inside one drop
      // the hero's Choose files is gone or leaving: focus the format (checked chip, else the first) or the slot, never <body> (a11y Y2)
      const a = document.activeElement, s = document.getElementById('stage');
      if (s && (!a || a === document.body || a.matches('[data-testid=choose]'))) (s.querySelector<HTMLElement>('.tpick input:checked') || s.querySelector<HTMLElement>('.tpick input, #sg-act') || s).focus();
    }).finally(() => { clearTimeout(slow); opening = false; });
  }

  onMount(() => {
    const w = window as any;
    w.__convyReady = true;
    if (w.__convyPending?.length) ingest(w.__convyPending.splice(0));
    refreshDevice();
    ((window as any).requestIdleCallback || setTimeout)(() => { dpLoad().catch(() => {}); jobs().catch(() => {}); import('./pdf-ui').then((m) => (pdf = m), () => {}); }); // offline before the shell is cached: the chip press retries
    touch = matchMedia('(pointer: coarse)').matches;
    addEventListener('beforeunload', (e) => { if (q.items.some(isJob)) e.preventDefault(); }); // QA-5: leaving mid-conversion asks first (the queue itself is not kept)
    document.addEventListener('touchstart', () => {}, { passive: true }); // iOS :active (HAREKET §11.5 b)
    let dragT = 0;
    const over = (e: DragEvent) => { if (!e.dataTransfer?.types.includes('Files')) return; e.preventDefault(); dragging = true; clearTimeout(dragT); dragT = window.setTimeout(() => (dragging = false), 150); };
    const drop = (e: DragEvent) => { if (!e.dataTransfer?.files.length) return; e.preventDefault(); dragging = false; ingest(e.dataTransfer.files); };
    const mq = matchMedia('(min-width:768px)');
    const wide = () => { if (mq.matches) menuOpen = false; };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && menuOpen && !panelOpen) { menuOpen = false; document.querySelector<HTMLElement>('.menu-btn')?.focus(); } };
    document.addEventListener('dragover', over); document.addEventListener('drop', drop); mq.addEventListener('change', wide); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('dragover', over); document.removeEventListener('drop', drop); mq.removeEventListener('change', wide); document.removeEventListener('keydown', esc); };
  });
  const engOnStage = $derived(!!sub && !!q.engine && sub.eng === q.engine.key && isJob(sub));
  const other = lang === 'en' ? 'tr' : 'en';
</script>

<header class="bar"><div class="wrap">
  <a class="wm" href={lang === 'tr' ? '/tr/' : '/'} aria-label="Convy">{@render wm?.()}</a>
  <nav id="nav" class:open={menuOpen} aria-label={t.a11y.nav}>{#each t.nav as label, i}<a href={hrefs[i]} onclick={() => (menuOpen = false)}>{label}</a>{/each}</nav>
  <span class="sp"></span>
  <div class="tools">
    {#if !q.online}<span class="tag-off"><i></i><span class="t1">{t.offline}</span></span>{/if}
    <a class="lang" href={alt} hreflang={other} lang={other}>{t.other}</a>
    <ThemeBtn label={t.themeBtn} />
    <button class="chip-dev" type="button" bind:this={chipEl} aria-haspopup="dialog" aria-expanded={panelOpen} aria-controls="dp" aria-label={t.dev} aria-busy={busy || undefined} onclick={async (e) => {
      if (panelOpen) return dp.close();
      const k = e.detail === 0; busy = !DP;
      try { await dpLoad(); } catch { live?.say(t.live.panelFail); return; } finally { busy = false; } // chunk unreachable: say so, focus stays on the chip
      const a = document.activeElement; if (a && a !== chipEl && a !== document.body) return; // focus moved on while it loaded: do not steal it (a11y O1)
      await tick(); dp.show(k);
    }}><Icon n="device" s16 /><span class="t">{t.dev}</span></button>
    <button class="menu-btn" type="button" aria-label={t.menu} aria-expanded={menuOpen} aria-controls="nav" onclick={() => (menuOpen = !menuOpen)}><i></i></button>
  </div>
</div></header>
{#if DP}<DP bind:this={dp} bind:open={panelOpen} {x} {alt} chip={() => chipEl} />{/if}

<main id="main" class="wrap tool" tabindex="-1">
  {#if q.items.length}<h1 class="sr">{t.h1}</h1>{/if}
  <section class="panel stage" class:empty={!q.items.length} class:drop={dragging} id="stage" tabindex="-1" aria-label={t.a11y.stage}>
    <input bind:this={input} type="file" multiple hidden data-testid="pick" onchange={picked} />
    <Stage {x} {sub} {count} {opening} completing={!!sub && completing.includes(sub.id)} shown={!!sub && shown.includes(sub.id)} {instant} {touch} {pdf} acts={stageActs} />
  </section>
  {#if pdf}<pdf.Pages {x} {sub} />{/if}
  <Log {x} {instant} subId={sub?.id ?? null} {count} {completing} {engOnStage} {delay} acts={logActs} />
  {@render children?.()}
</main>
