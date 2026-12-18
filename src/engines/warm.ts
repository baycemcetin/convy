// PF-3: warm the engine of a file the moment it is added, so the download overlaps with the person choosing a format instead of starting at
// "Convert". Lazy chunk (jobs imports it): outside the island budget. Only engine CODE comes down (wasm + side files into Cache Storage);
// the file itself never leaves the device. One download per engine at a time (later adds see it in Cache Storage); Convert joins a download already running.
import { manifest, ENGINES, CACHE, base, type EngineId } from './load-wasm';

const run = new Map<EngineId, { done: Promise<void>; subs: Set<(p: number) => void> }>();

/** Data-saver, 2G, offline: the person did not ask for this download, so nothing starts on its own. */
const frugal = () => { const c = (navigator as any).connection; return !navigator.onLine || !!c?.saveData || /^(slow-)?2g$/.test(c?.effectiveType || ''); };

async function pull(id: EngineId, subs: Set<(p: number) => void>) {
  const m = await manifest(id);
  const cache = await caches.open(CACHE);
  const files = [...m.parts, ...m.side].map((f) => base(id) + f.name);
  const have = await Promise.all(files.map((u) => cache.match(u)));
  if (have.every(Boolean)) return;
  const e = await navigator.storage?.estimate?.().catch(() => null); // room for the engine (+ the same again for the output): else Convert shows its own "not enough room" block
  if (e?.quota && e.quota - (e.usage || 0) < m.size * 1.25) return;
  let got = 0;
  await Promise.all(files.map(async (url, k) => {
    if (have[k]) { got += (k < m.parts.length ? m.parts[k] : m.side[k - m.parts.length]).size; return; }
    const r = await fetch(url);
    if (!r.ok || !r.body) throw new Error(`${url}: HTTP ${r.status}`);
    const chunks: Uint8Array[] = [];
    for (const rd = r.body.getReader(); ;) {
      const { done, value } = await rd.read();
      if (done) break;
      chunks.push(value); got += value.byteLength; subs.forEach((f) => f(Math.min(1, got / m.size)));
    }
    await cache.put(url, new Response(new Blob(chunks as BlobPart[]), { headers: { 'content-type': url.endsWith('.wasm') ? 'application/wasm' : 'text/javascript' } }));
  }));
}

/** Start downloading these engines in the background (idempotent). `after` runs once an engine is in Cache Storage (the device panel's "saved" state). */
export function warm(ids: Iterable<EngineId>, after?: () => void) {
  if (typeof caches === 'undefined' || frugal()) return;
  for (const id of new Set(ids)) {
    if (run.has(id) || !(id in ENGINES)) continue;
    const subs = new Set<(p: number) => void>();
    const done = pull(id, subs).then(() => after?.(), () => {}).then(() => { run.delete(id); }); // landed or failed (offline mid-way): a later add looks at Cache Storage again, so nothing is fetched twice
    run.set(id, { done, subs });
  }
}

/** Before a job that needs this engine: if its download is already running, wait for it (progress goes to the engine bar) instead of fetching it twice. */
export async function joinWarm(id: EngineId, onProgress?: (p: number) => void) {
  const w = run.get(id); if (!w) return;
  if (onProgress) w.subs.add(onProgress);
  await w.done;
  if (onProgress) w.subs.delete(onProgress);
}
