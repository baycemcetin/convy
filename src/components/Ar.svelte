<script lang="ts">
  // "→" is visual; screen readers get the word (a11y P2-6). SE-4: the word is added after hydration, so the static HTML reads "HEIC → JPG", not "HEIC , sonuç JPG"
  let { to }: { to: string } = $props();
  let on = $state(false); $effect(() => { on = true; });
</script>
<span class="ar" aria-hidden="true">→</span>{#if on}<span class="sr"> {to} </span>{/if}
