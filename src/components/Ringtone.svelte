<script lang="ts">
  // Ringtone maker island (PLAN zil-sesi-2026-12-22, Yön 2). Skeleton: proves the page does not grow the home island.
  // Bundle rule (measured 2026-12-22): static imports only from 'svelte' and types. Any shared module, even Icon.svelte, makes
  // Rollup re-split the chunks App shares with DevicePanel: home island 37 964 -> 38 193 B (budget 38 000). Lazy import() is free.
  import type { Lang } from '../i18n';
  let { lang }: { lang: Lang } = $props();
  let status = $state('');
  async function pick(e: Event) {
    const file = (e.currentTarget as HTMLInputElement).files?.[0];
    if (!file) return;
    const { ffmpegConvert } = await import('../engines/ffmpeg'); // lazy: same chunk the converter uses, no new engine code
    status = typeof ffmpegConvert === 'function' ? file.name : '';
  }
</script>

<label class="btn"><svg class="ic" aria-hidden="true"><use href="#i-audio" /></svg><span>{lang === 'tr' ? 'Dosya seç' : 'Choose file'}</span><input type="file" accept="audio/*,video/*" onchange={pick} hidden /></label>
<p role="status">{status}</p>
