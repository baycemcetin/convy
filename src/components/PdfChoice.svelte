<script lang="ts">
  // On the stage under the format chips: one PDF or one per image. Only while two or more images wait for PDF.
  import { choose, loose, pagesOf, s } from '../lib/pdf-set.svelte';
  import type { Item } from '../lib/queue.svelte';
  let { sub }: { sub: Item } = $props();
  const one = $derived(!!pagesOf(sub));
</script>

{#if sub.to === 'PDF' && (one || (sub.k === 'image' && loose().length > 1))}
  <fieldset class="pset">
    <legend class="lbl">{s.legend}</legend>
    <div class="chips">
      {#each [true, false] as v (v)}<label class="chip"><input type="radio" name="pdf-{sub.id}" checked={v === one} onchange={() => choose(v, sub)} /><span>{v ? s.one : s.each}</span></label>{/each}
    </div>
  </fieldset>
{/if}
