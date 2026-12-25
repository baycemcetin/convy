<script lang="ts">
  // Page order of a one-PDF set: numbered rows, Up / Down / Remove per page. Always mounted (idle), so its live region exists before it speaks.
  import { tick } from 'svelte';
  import { openSet, pagesOf, put, split, sync, s } from '../lib/pdf-set.svelte';
  import type { Item } from '../lib/queue.svelte';
  import { fmt, type F } from '../lib/fmt';
  import { d, easeTurn, flip } from '../lib/motion';
  import { isJob } from '../lib/view';
  import Icon from './Icon.svelte';
  import Fname from './Fname.svelte';

  let { x, sub }: { x: F; sub: Item | null } = $props();
  let list = $state<HTMLElement>();
  let say = $state('');
  let instant = $state(false);
  const g = $derived(pagesOf(sub) && sub!.to === 'PDF' ? sub : openSet());
  const pages = $derived(pagesOf(g));
  const job = $derived(!!g && isJob(g));
  const bad = $derived(g?.st === 'failed' && g.error !== 'engine' ? g.fmt!.bad : undefined);
  $effect(() => sync(() => sub?.id));
  const n = $derived(pages?.length ?? 0);
  $effect(() => { say = n ? fmt(s.set, { n }) : ''; });
  $effect(() => { if (bad != null) say = `${fmt(s.at, { name: pages![bad].n, i: bad + 1, n })} ${s.bad}`; });

  async function move(k: number, by: number, e: MouseEvent) {
    const p = [...pages!], to = k + by, btn = e.currentTarget as HTMLElement;
    if (!p[to]) return;
    instant = e.detail === 0; // keyboard: no motion (HAREKET §3.4)
    [p[k], p[to]] = [p[to], p[k]]; put(g!, p);
    await tick(); btn.focus(); // moving the row in the DOM drops focus
    say = fmt(s.at, { name: p[to].n, i: to + 1, n });
  }
  async function drop(k: number) {
    const p = pages!.filter((_, i) => i !== k);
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
      {#each pages as p, k (p)}
        <li animate:flip={{ duration: instant ? 0 : d(200), easing: easeTurn }}>
          <span class="data no">{k + 1}</span>
          <span class="nm"><Fname n={p.n} /></span>
          <span class="data dt">{p.f} <span class="sep" aria-hidden="true">·</span> {x.size(p.i)}</span>
          <span class="acts">
            <button class="btn sm" type="button" aria-label="{s.up}, {p.n}" aria-disabled={k === 0 ? 'true' : undefined} disabled={job} onclick={(e) => move(k, -1, e)}>{s.up}</button>
            <button class="btn sm" type="button" aria-label="{s.down}, {p.n}" aria-disabled={k === n - 1 ? 'true' : undefined} disabled={job} onclick={(e) => move(k, 1, e)}>{s.down}</button>
            <button class="btn sm quiet ico rm" type="button" title={x.t.btn.remove} aria-label={fmt(x.t.a11y.remove, { name: p.n })} disabled={job} onclick={() => drop(k)}><Icon n="close" s16 /></button>
          </span>
          {#if k === bad}<p class="small err"><Icon n="error" s16 cls="err" />{s.bad}</p>{/if}
        </li>
      {/each}
    </ol>
  </section>
{/if}
