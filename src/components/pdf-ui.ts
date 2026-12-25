// lazy chunk: the two views of lib/pdf-set (App loads it at idle)
export { default as Choice } from './PdfChoice.svelte';
export { default as Pages } from './PdfPages.svelte';
export { blame, count, skipBad, s, wipe } from '../lib/pdf-set.svelte';
