// A page embeds only the motifs it draws (DS: pair page = 1 group + 1 symbol, hub = 5 groups + 5 M), cut from the one source sprite (motif.svg). Build time only.
import motif from '../assets/motif.svg?raw';

const open = motif.slice(0, motif.indexOf('>') + 1); // the hidden sprite <svg> with its attributes
const pick = (re: RegExp) => { const m = motif.match(re); if (!m) throw new Error(`motif.svg: ${re} not found`); return m[0]; };
export const motifSprite = (ks: string | readonly string[], size: 'l' | 'm' | 's') => {
  const a = [ks].flat();
  return `${open}<defs>${a.map((k) => pick(new RegExp(`<g id="mo-${k}-g">[\\s\\S]*?</g>`))).join('')}</defs>${a.map((k) => pick(new RegExp(`<symbol id="mo-${k}-${size}"[^>]*>[\\s\\S]*?</symbol>`))).join('')}</svg>`;
};
