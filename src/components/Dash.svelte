<script lang="ts">
  // SE-4: the sr word ("not known yet") is added after hydration; the static HTML shows only the dash, not a placeholder sentence
  let { sr }: { sr: string } = $props();
  let on = $state(false); $effect(() => { on = true; });
</script>
<span aria-hidden="true">—</span>{#if on}<span class="sr">{sr}</span>{/if}
