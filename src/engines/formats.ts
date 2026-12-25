// Single source of truth for formats (MIMARI §2, §16). Wave 1 wires image (magick) and audio/video
// (Mediabunny → ffmpeg ST). Document (pandoc) and PDF (pdf.js) are added in wave 3.
export type Kind = 'image' | 'audio' | 'video' | 'document' | 'pdf';
export type EngineKey = 'image' | 'av' | 'doc' | 'pdf';

export interface Format { id: string; label: string; kind: Kind; ext: string[]; mime: string; outOnly?: boolean; name?: string; tail?: boolean; pages?: { file: File; fmt: Format | null; n: string }[]; bad?: number; } // option text "JXL · JPEG XL" / long tail: set by sniff.register (UX-5); pages/bad: images of a one-PDF set and the one that failed (lib/pdf-set)

const F = (id: string, kind: Kind, mime: string, ext = [id], label = id.toUpperCase()): Format => ({ id, label, kind, ext, mime });

export const FORMATS: Format[] = [
  F('jpg', 'image', 'image/jpeg', ['jpg', 'jpeg', 'jfif', 'jpe']), F('png', 'image', 'image/png'), F('webp', 'image', 'image/webp'),
  F('avif', 'image', 'image/avif'), F('heic', 'image', 'image/heic', ['heic', 'heif']), F('gif', 'image', 'image/gif'),
  F('bmp', 'image', 'image/bmp'), F('tiff', 'image', 'image/tiff', ['tiff', 'tif']), F('ico', 'image', 'image/x-icon'),
  F('jxl', 'image', 'image/jxl'), F('psd', 'image', 'image/vnd.adobe.photoshop'),
  F('mp3', 'audio', 'audio/mpeg'), F('wav', 'audio', 'audio/wav'), F('m4a', 'audio', 'audio/mp4'),
  F('ogg', 'audio', 'audio/ogg'), F('opus', 'audio', 'audio/opus'), F('flac', 'audio', 'audio/flac'),
  F('mp4', 'video', 'video/mp4', ['mp4', 'm4v', 'f4v']), F('mov', 'video', 'video/quicktime'), F('webm', 'video', 'video/webm'),
  F('mkv', 'video', 'video/x-matroska'), F('avi', 'video', 'video/x-msvideo'),
  // documents (pandoc) · MIMARI §16: in DOCX ODT MD HTML EPUB RTF LaTeX; out DOCX ODT MD HTML EPUB TXT
  F('docx', 'document', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
  F('odt', 'document', 'application/vnd.oasis.opendocument.text'), F('md', 'document', 'text/markdown', ['md', 'markdown']),
  F('html', 'document', 'text/html', ['html', 'htm']), F('epub', 'document', 'application/epub+zip'), F('rtf', 'document', 'application/rtf'),
  F('tex', 'document', 'application/x-tex', ['tex', 'latex'], 'LaTeX'),
  { ...F('txt', 'document', 'text/plain'), outOnly: true },
  F('pdf', 'pdf', 'application/pdf'),
];
export const byId = (id: string) => FORMATS.find((f) => f.id === id);

// Outputs per input kind (MIMARI §16). Order of the first three = hi-fi target chips (veri.js TARGETS, design assumption D8).
export const OUT: Record<Kind, string[]> = {
  image: ['jpg', 'png', 'webp', 'pdf', 'avif', 'gif', 'bmp', 'tiff', 'ico', 'jxl'],
  audio: ['mp3', 'm4a', 'flac', 'wav', 'ogg', 'opus'],
  video: ['mp4', 'webm', 'gif', 'mp3', 'm4a'],
  document: ['docx', 'md', 'epub', 'odt', 'html', 'txt'],
  pdf: ['docx', 'png', 'jpg', 'txt'], // DOCX first: PDF to Word is the most searched PDF conversion (POPULER-DONUSUMLER §2)
};
export const targets = (f: Format) => OUT[f.kind].filter((t) => t !== f.id || f.kind === 'video');
export const engineOf = (f: Format): EngineKey => (f.kind === 'image' ? 'image' : f.kind === 'document' ? 'doc' : f.kind === 'pdf' ? 'pdf' : 'av');

// Content first (magic bytes, ./sniff, loaded on the first file), so a renamed file is still read as what it is; extension then MIME for text formats that have no
// signature (md, html, tex) and as the tie-break inside one container family. `accept` is omitted on purpose (Ek D).
// The long tail of formats (FORMAT-GENISLETME Dilim 1) rides in the same lazy chunk and joins FORMATS/OUT on the first detect: the island keeps its byte budget.
const loadSniff = () => import('./sniff').catch(() => null); // offline before the chunk was fetched → extension only
if (typeof window !== 'undefined') setTimeout(loadSniff, 2000); // warm it so a later offline add still reads content
let more = false;
export async function detect(file: File): Promise<Format | null> {
  const sn = await loadSniff();
  if (sn && !more) more = !!sn.register(FORMATS, OUT);
  const ext = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase() : '';
  const ins = FORMATS.filter((f) => !f.outOnly);
  const byExt = ins.find((f) => f.ext.includes(ext));
  const seen = sn?.sniff(new Uint8Array(await file.slice(0, 4096).arrayBuffer())) ?? [];
  if (seen.length) return byId(byExt && seen.includes(byExt.id) ? byExt.id : seen[0])!;
  if (sn?.NEED_SIG.has(ext)) return null; // .ts is TypeScript as often as MPEG-TS, .xml is any XML: only the bytes can say
  return byExt || ins.find((f) => f.mime === file.type) || null;
}
export const outName = (name: string, to: string) => name.replace(/\.[^.]+$/, '') + '.' + (byId(to)?.ext[0] ?? to);
