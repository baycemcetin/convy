<script lang="ts">
  // Page order of a one-PDF set: numbered rows, Up / Down / Remove per page. Always mounted (idle), so its live region exists before it speaks.
  import { tick } from 'svelte';
  import { badOf, openSet, pagesOf, put, split, sync, s } from '../lib/pdf-set.svelte';
  import type { Item } from '../lib/queue.svelte';
  import { fmt, type F } from '../lib/fmt';
  import { d, easeTurn, flip } from '../lib/motion';
  import { isJob } from '../lib/view';
  import Icon from './Icon.svelte';
  import Fname from './Fname.svelte';
  import Thumb from './PdfThumb.svelte';

  let { x, sub }: { x: F; sub: Item | null } = $props();
  let list = $state<HTMLElement>();
  let say = $state('');
  let instant = $state(false);
  const g = $derived(pagesOf(sub) && sub!.to === 'PDF' ? sub : openSet());
  const pages = $derived(pagesOf(g));
  const job = $derived(!!g && isJob(g));
  const bad = $derived(badOf(g));
  // the failed page comes first until it is dealt with, so it is seen next to the stage; it keeps its own page number
  const rows = $derived((pages ?? []).map((p, k) => ({ p, k })).sort((a, b) => +(b.k === bad) - +(a.k === bad)));
  $effect(() => sync(() => sub?.id));
  // Svelte moves the options' `selected` attribute only; after a pick (or a DOM move in Firefox) a select no longer follows it, so set the value itself
  $effect(() => { const ks = rows.map((r) => r.k); list?.querySelectorAll('select').forEach((el, i) => (el.value = String(ks[i]))); });
  // a closed select fires change on every typed digit ("1", then "12"): from the keyboard the page moves on Enter, on leaving, or after a pause
  let pend = $state.raw<{ p: Item; to: number } | null>(null);
  let typed = false, held = false, timer = 0;
  function pick(p: Item, el: HTMLSelectElement) {
    clearTimeout(timer); const to = +el.value;
    if (!typed) { pend = null; return void move(p, el, true, to); }
    pend = { p, to }; timer = window.setTimeout(() => commit(el), 1000);
  }
  /** `to`: where focus goes; null = it left for nowhere */
  function commit(to: HTMLElement | null) {
    const c = pend;
    if (c && !job && pages?.includes(c.p)) move(c.p, to, true, c.to); else settled();
  }
  // a row must not move under a press, or the click is lost: the pressed button's own click applies the number; let go elsewhere = a pause
  function hold() {
    if (!pend) return;
    clearTimeout(timer); held = true;
    const up = () => { clearTimeout(timer); timer = window.setTimeout(() => commit(document.activeElement as HTMLElement | null), 1000); };
    for (const e of ['pointerup', 'pointercancel']) addEventListener(e, up, { once: true });
  }
  /** the order with a waiting number applied */
  function settled() {
    clearTimeout(timer); const c = pend, p = [...(pages ?? [])], k = c ? p.indexOf(c.p) : -1;
    pend = null; typed = held = false;
    if (k >= 0) p.splice(c!.to, 0, ...p.splice(k, 1));
    return p;
  }
  const n = $derived(pages?.length ?? 0);
  $effect(() => { say = n ? fmt(s.set, { n }) : ''; });

  /** to page `to`, or `by` places from where it is */
  async function move(it: Item, el: HTMLElement | null, still: boolean, to?: number, by = 0) {
    const p = settled(), k = p.indexOf(it), at = to ?? k + by;
    if (p[at]) p.splice(at, 0, ...p.splice(k, 1));
    if (p.every((v, i) => v === pages![i])) return;
    instant = still; // keyboard: no motion (HAREKET §3.4)
    put(g!, p);
    await tick(); el?.focus(); // moving the row in the DOM drops focus
    say = fmt(s.at, { name: it.n, i: p.indexOf(it) + 1, n });
  }
  async function drop(it: Item) {
    if (pend?.p === it) pend = null;
    const all = settled(), k = all.indexOf(it), p = all.filter((v) => v !== it);
    instant = true; put(g!, p); if (p.length === 1) split(g!);
    await tick();
    (list?.querySelectorAll<HTMLElement>('.rm')[Math.min(k, p.length - 1)] ?? document.getElementById('sg-act'))?.focus();
  }
</script>

<p class="sr" role="status">{say}</p>
{#if pages}
  <section class="log pages" aria-labelledby="pp-h">
    <div class="log-hd"><h2 id="pp-h">{s.h}</h2></div>
    <ol bind:this={list} role="list">
      {#each rows as { p, k } (p)}
        <li animate:flip={{ duration: instant ? 0 : d(200), easing: easeTurn }}>
          <label class="sel no">{(pend?.p === p ? pend.to : k) + 1}<select class="ovl" aria-label={fmt(s.pos, { name: p.n })} disabled={job} onpointerdown={() => (typed = false)} onchange={(e) => pick(p, e.currentTarget)}
            onkeydown={(e) => { typed = true; if (e.key === 'Enter' && pend) { e.preventDefault(); commit(e.currentTarget); } }} onblur={(e) => pend && !held && commit(e.relatedTarget as HTMLElement | null)}>{#each pages as _, i}<option value={i} selected={i === k}>{i + 1}</option>{/each}</select></label>
          <Thumb {p} />
          <span class="nm"><Fname n={p.n} /></span>
          <span class="data dt">{p.f} <span class="sep" aria-hidden="true">·</span> {x.size(p.i)}</span>
          <span class="acts">
            <button class="btn sm" type="button" aria-label="{s.up}, {p.n}" aria-disabled={k === 0 ? 'true' : undefined} disabled={job} onpointerdown={hold} onclick={(e) => move(p, e.currentTarget, !e.detail, undefined, -1)}>{s.up}</button>
            <button class="btn sm" type="button" aria-label="{s.down}, {p.n}" aria-disabled={k === n - 1 ? 'true' : undefined} disabled={job} onpointerdown={hold} onclick={(e) => move(p, e.currentTarget, !e.detail, undefined, 1)}>{s.down}</button>
            <button class="btn sm quiet ico rm" type="button" title={x.t.btn.remove} aria-label={fmt(x.t.a11y.remove, { name: p.n })} disabled={job} onpointerdown={hold} onclick={() => drop(p)}><Icon n="close" s16 /></button>
          </span>
          {#if k === bad}<p class="small err"><Icon n="error" s16 cls="err" />{s.bad}</p>{/if}
        </li>
      {/each}
    </ol>
  </section>
{/if}
