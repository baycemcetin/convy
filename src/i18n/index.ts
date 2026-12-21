// UI copy: metin.json (hi-fi single source, copywriter-owned). EN default, TR under /tr/.
import metin from './metin.json';
export type Lang = 'en' | 'tr';
/** pair: set by PairPage only, so the empty gauge shows what the page already knows (E6) */
export type Copy = (typeof metin)['en'] & { pair?: { from: string; to: string; eng: 'image' | 'av' | 'doc' | 'pdf' } };
export const copy = (l: Lang): Copy => (metin as any)[l];
export const fmt = (s: string, o?: Record<string, unknown>) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o && k in o ? String(o[k]) : m));

/** the island's slice of the copy (content-page sections stay out of the HTML payload) */
export const islandCopy = (l: Lang) => { const { fmt: _f, hiw: _h, priv: _p, how: _w, foot: _o, made: _m, mem: _e, written: _r, ...rest } = copy(l) as any;
  // N2: one name for the audio & video engine, engName.video; the readout values and the announcement take it at build time (no island bytes)
  const E = rest.engName.video, o = { Engine: E[0].toUpperCase() + E.slice(1) }, ev = rest.engVal;
  return { ...rest, engVal: { ...ev, avFetching: fmt(ev.avFetching, o), avNotSaved: fmt(ev.avNotSaved, o), avReady: fmt(ev.avReady, o) }, live: { ...rest.live, engine: fmt(rest.live.engine, o) } } as Copy; };
