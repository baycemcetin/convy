<script lang="ts">
  // Target picker: native radios styled as chips (44 px) for the first three outputs; every other output sits in a native select
  // behind "More formats" (hi-fi note: native select in the product). T5: `onpick` may apply the choice to the whole kind.
  // Long lists (Dilim 1: up to 18 entries) are alphabetical, so the select's own type-to-jump works, inside native optgroups by kind
  // (video → audio + animated images; image → images + PDF). Group names: the panel's kind words (images, audio, video, documents).
  import type { Item } from '../lib/queue.svelte';
  import { byId } from '../engines/formats';
  // UX-5: an option carries its full name when the label is cryptic (JXL · JPEG XL); a kind's long tail sits in its own group
  // into "<Kind> · special-purpose". Names and the tail flag come with the lazy sniff chunk (formats-more NAMES). A-2: the kind word is
  // capitalised in the page's language, never the browser's (EN in a Turkish browser said "İmages").
  let { it, legend, more, rare, kinds, onpick }: { it: Item; legend: string; more: string; rare: string; kinds: string[]; onpick: (label: string) => void } = $props();
  const L = document.documentElement.lang;
  const f = (o: string) => byId(o.toLowerCase())!;
  const chips = $derived(it.targets.slice(0, 3));
  const rest = $derived(it.targets.slice(3));
  const inRest = $derived(!!it.to && rest.includes(it.to));
  const vis = $derived(inRest ? it.to : more); // the visible text is also the name (WCAG 2.5.3)
  const K: Record<string, number> = { image: 0, audio: 1, video: 2, document: 3, pdf: 3 };
  const groups = $derived(kinds.flatMap((n, k) => {
    const N = n[0].toLocaleUpperCase(L) + n.slice(1), os = rest.filter((o) => K[f(o).kind] === k).sort((a, b) => a.localeCompare(b));
    return [{ n: N, os: os.filter((o) => !f(o).tail) }, { n: rare.replace('{kind}', N), os: os.filter((o) => f(o).tail) }]; // empty groups are not drawn
  }));
</script>
<fieldset class="tpick">
  <legend class="lbl">{legend}</legend>
  <div class="chips">
    {#each chips as o (o)}
      <label class="chip"><input type="radio" name="to-{it.id}" value={o} checked={o === it.to} onchange={() => onpick(o)} /><span>{o}</span></label>
    {/each}
    {#if rest.length}
      <label class="chip more" class:on={inRest}><span>{vis}</span><select class="ovl" aria-label={vis} onchange={(e) => { const v = e.currentTarget.value; if (v) onpick(v); }}>
        <option value="" selected={!inRest}>{more}</option>
        {#each groups as g (g.n)}{#if g.os.length}<optgroup label={g.n}>{#each g.os as o (o)}<option value={o} selected={o === it.to}>{f(o).name ?? o}</option>{/each}</optgroup>{/if}{/each}
      </select></label>
    {/if}
  </div>
</fieldset>
