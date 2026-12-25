// Several images → one PDF (lazy, outside the island budget). A set is ONE queue item whose fmt.pages holds the images in page order, so
// Convert, progress, Stop, errors, Save and share are the same path as for any file; jobs.ts converts page by page and joins the results.
import { untrack } from 'svelte';
import { q, setTarget, byIdItem, retry, type Item } from './queue.svelte';
import { release } from '../engines/index';

const COPY = {
  en: { legend: 'PDF output', one: 'One PDF', each: 'Separate PDFs', h: 'Page order', title: '{n} images', set: 'One PDF, {n} pages.', up: 'Up', down: 'Down', at: '{name}, page {i} of {n}.', bad: 'This page couldn’t convert.', page: 'Page {i}, {name}', fix: 'Convert without this page', pos: 'Page number, {name}', pages: '{n} pages', all: 'Remove all', some: 'Remove {n} images' },
  tr: { legend: 'PDF çıktısı', one: 'Tek PDF', each: 'Ayrı PDF’ler', h: 'Sayfa sırası', title: '{n} görsel', set: 'Tek PDF, {n} sayfa.', up: 'Yukarı', down: 'Aşağı', at: '{name}, sayfa {i}, toplam {n}.', bad: 'Bu sayfa dönüştürülemedi.', page: 'Sayfa {i}, {name}', fix: 'Bu sayfa olmadan dönüştür', pos: 'Sayfa numarası, {name}', pages: '{n} sayfa', all: 'Hepsini kaldır', some: '{n} görseli kaldır' },
};
export const s = COPY[document.documentElement.lang === 'tr' ? 'tr' : 'en'];

let one = $state(true); // the default; the person's last choice then holds for the visit
let uid = 1e6; // ids for pages whose own id is taken (a set opened again with "Another format" shares its pages); far above the queue's counter
export const pagesOf = (it: Item | null | undefined) => it?.fmt?.pages as Item[] | undefined;
/** images waiting to become a PDF, not in a set */
export const loose = () => q.items.filter((i) => i.k === 'image' && i.to === 'PDF' && !pagesOf(i) && (i.st === 'ready' || i.st === 'cancelled'));
/** the set that can still take pages */
export const openSet = () => q.items.find((i) => pagesOf(i) && i.to === 'PDF' && /ready|cancelled|failed/.test(i.st));

/** (re)write a set: any change makes it ready to convert again */
export function put(g: Item, pages: Item[]) {
  release(g.out);
  Object.assign(g, {
    fmt: { ...g.fmt, pages, bad: undefined }, n: s.title.replace('{n}', String(pages.length)), f: [...new Set(pages.map((p) => p.f))].join(', '),
    i: pages.reduce((a, p) => a + p.i, 0), targets: pages[0].targets.filter((l) => pages.every((p) => p.targets.includes(l))),
    st: 'ready', out: null, outN: null, dim: null, w: null, h: null, p: null, block: null, saved: false, pvGone: false,
  });
  setTarget(g.id, 'PDF');
}
/** back to one row per image; one of them keeps the set's id, so the stage stays where it is */
export function split(g: Item, to = 'PDF') {
  const ps = pagesOf(g)!, keep = Math.max(0, ps.findIndex((p) => p.id === g.id));
  release(g.out);
  const back = ps.map((p, k): Item => ({ ...p, id: k === keep ? g.id : byIdItem(p.id) ? uid++ : p.id, st: 'needs' }));
  q.items.splice(q.items.indexOf(g), 1, ...back);
  for (const p of back) setTarget(p.id, to);
}
function join(l: Item[], g: Item | undefined, sub: number | undefined) {
  const at = g ?? l.find((i) => i.id === sub) ?? l[0];
  const pages = [...(pagesOf(g) ?? []), ...l.map((i) => ({ ...i }))];
  q.items = q.items.filter((i) => i === at || !l.includes(i));
  put(at, pages);
}
export function choose(v: boolean, it: Item) { one = v; if (!v && pagesOf(it)) split(it); }
/** index of the page whose own file stopped the set; undefined when the cause is not the file (memory, engine, storage): then "Try again" is the way */
export const badOf = (it: Item | null | undefined) => (it?.st === 'failed' && /^(unreadable|pixels|unsupported)$/.test(it.error!) ? it.fmt?.bad : undefined);
/** "Page 3, IMG_1.jpg": the name the stage and the live region use for a failed set */
export const blame = (it: Item) => { const k = badOf(it); return k == null ? '' : s.page.replace('{i}', String(k + 1)).replace('{name}', () => pagesOf(it)![k].n); };
export const count = (it: Item) => { const n = pagesOf(it)?.length; return n ? s.pages.replace('{n}', String(n)) : ''; };
/** the set's Remove button: with other files in the list, "all" would be read as the whole list */
export const wipe = (it: Item) => (q.items.length > 1 ? s.some.replace('{n}', String(pagesOf(it)!.length)) : s.all);
/** one press: leave the failed page out and convert the rest */
export function skipBad(it: Item) {
  const k = badOf(it), rest = pagesOf(it)!.filter((_, i) => i !== k);
  put(it, rest); if (rest.length === 1) split(it);
  byIdItem(it.id)!.st = 'cancelled'; retry(it.id); // this item only: other waiting files keep waiting
}

const THUMB_MAX_PX = 50e6; // read from the header before decoding: a small file can hold hundreds of megapixels
let line: Promise<unknown> = Promise.resolve();
/** draw a file into a canvas, cropped to fill it; false when this browser can't */
export function thumb(file: File, c: HTMLCanvasElement): Promise<boolean> {
  const r = line.then(async () => {
    if (!c.isConnected) return false;
    const im = new Image(), url = URL.createObjectURL(file);
    try {
      await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = url; });
      const w = im.naturalWidth, h = im.naturalHeight, m = Math.min(w, h); if (!m || w * h > THUMB_MAX_PX) return false;
      const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high';
      g.drawImage(im, (w - m) / 2, (h - m) / 2, m, m, 0, 0, c.width, c.height); return true;
    } catch { return false; } finally { im.src = ''; URL.revokeObjectURL(url); }
  });
  line = r; return r;
}
/** keeps the queue and the choice in step: call inside an effect */
export function sync(sub: () => number | undefined) {
  const l = loose(), g = openSet(), away = q.items.find((i) => pagesOf(i) && i.to && i.to !== 'PDF'), v = one;
  untrack(() => {
    if (away) split(away, away.to!); // another format was picked for the set
    else if (v && l.length > (g ? 0 : 1)) join(l, g, sub());
  });
}
