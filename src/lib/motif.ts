// A page embeds only the motif it draws (DS: pair page = 1 group + 1 symbol), cut from the one source sprite (motif.svg). Build time only.
import motif from '../assets/motif.svg?raw';

const open = motif.slice(0, motif.indexOf('>') + 1); // the hidden sprite <svg> with its attributes
const pick = (re: RegExp) => { const m = motif.match(re); if (!m) throw new Error(`motif.svg: ${re} not found`); return m[0]; };
export const motifSprite = (k: string, size: 'l' | 'm' | 's') =>
  `${open}<defs>${pick(new RegExp(`<g id="mo-${k}-g">[\\s\\S]*?</g>`))}</defs>${pick(new RegExp(`<symbol id="mo-${k}-${size}"[^>]*>[\\s\\S]*?</symbol>`))}</svg>`;
