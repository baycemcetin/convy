// Several images → one PDF (lazy, outside the island budget). A set is ONE queue item whose fmt.pages holds the images in page order, so
// Convert, progress, Stop, errors, Save and share are the same path as for any file; jobs.ts converts page by page and joins the results.
import { untrack } from 'svelte';
import { q, setTarget, byIdItem, type Item } from './queue.svelte';
import { release } from '../engines/index';

const COPY = {
  en: { legend: 'PDF output', one: 'One PDF', each: 'Separate PDFs', h: 'Page order', title: '{n} images', set: 'One PDF, {n} pages.', up: 'Up', down: 'Down', at: '{name}, page {i} of {n}.', bad: 'This page couldn’t convert. Remove it and convert again.' },
  tr: { legend: 'PDF çıktısı', one: 'Tek PDF', each: 'Ayrı PDF’ler', h: 'Sayfa sırası', title: '{n} görsel', set: 'Tek PDF, {n} sayfa.', up: 'Yukarı', down: 'Aşağı', at: '{name}, sayfa {i}, toplam {n}.', bad: 'Bu sayfa dönüştürülemedi. Sayfayı kaldırıp yeniden dönüştür.' },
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
/** keeps the queue and the choice in step: call inside an effect */
export function sync(sub: () => number | undefined) {
  const l = loose(), g = openSet(), away = q.items.find((i) => pagesOf(i) && i.to && i.to !== 'PDF'), v = one;
  untrack(() => {
    if (away) split(away, away.to!); // another format was picked for the set
    else if (v && l.length > (g ? 0 : 1)) join(l, g, sub());
  });
}
