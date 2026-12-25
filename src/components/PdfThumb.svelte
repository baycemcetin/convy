<script lang="ts">
  // Small preview of one page, drawn by the browser itself. One at a time and only near the viewport: a 12 MP photo needs ~48 MB while it decodes.
  // Not drawable here (HEIC outside Safari, TIFF, PSD…) or too many pixels: the format's name stays; name and size are beside it.
  import { thumb } from '../lib/pdf-set.svelte';
  import type { Item } from '../lib/queue.svelte';
  let { p }: { p: Item } = $props();
  let ok = $state(false);
  let el: HTMLElement;
  let c: HTMLCanvasElement;
  $effect(() => {
    const file = p.file, io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); thumb(file, c).then((r) => (ok = r)); } }, { rootMargin: '200px' });
    io.observe(el); return () => io.disconnect();
  });
</script>

<span class="th" aria-hidden="true" bind:this={el}><canvas bind:this={c} width="88" height="88" class:ok></canvas>{#if !ok}<span>{p.f}</span>{/if}</span>
