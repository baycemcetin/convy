// Image engine (magick-wasm) in its own module worker. Input is the user's File (structured clone, not copied);
// the input format is always passed explicitly so ImageMagick never sniffs a coder (MIMARI §14).
import { initializeImageMagick, ImageMagick, MagickFormat, MagickColor, AlphaAction, ResourceLimits } from '@imagemagick/magick-wasm';
import { loadEngine } from './load-wasm';
import { IMAGE_MAX_MP } from './limits';
import { jpegPdf, pixelsPdf } from './pdf-write';

const FMT: Record<string, MagickFormat> = {
  jpg: MagickFormat.Jpeg, png: MagickFormat.Png, webp: MagickFormat.WebP, avif: MagickFormat.Avif, heic: MagickFormat.Heic,
  gif: MagickFormat.Gif, bmp: MagickFormat.Bmp, tiff: MagickFormat.Tiff, ico: MagickFormat.Ico, jxl: MagickFormat.Jxl, psd: MagickFormat.Psd,
  // Dilim 1 (each read + write round-tripped in magick-wasm 0.0.46; Jp2 also reads a bare J2K codestream, Pnm/Pbm read any P1–P6)
  qoi: MagickFormat.Qoi, jp2: MagickFormat.Jp2, tga: MagickFormat.Tga, exr: MagickFormat.Exr, hdr: MagickFormat.Hdr, dds: MagickFormat.Dds,
  pcx: MagickFormat.Pcx, pbm: MagickFormat.Pbm, pgm: MagickFormat.Pgm, ppm: MagickFormat.Ppm, pnm: MagickFormat.Pnm, pam: MagickFormat.Pam,
  cur: MagickFormat.Cur, xpm: MagickFormat.Xpm, xbm: MagickFormat.Xbm,
};
// formats without an alpha channel: flatten on white, otherwise transparent pixels keep whatever colour they hold (often black)
const NO_ALPHA = new Set(['jpg', 'bmp', 'pbm', 'pgm', 'ppm', 'pcx', 'hdr']);
// Privacy default (DECISIONS 2026-11-07): drop EXIF (GPS), XMP, IPTC/8BIM and comments after autoOrient; keep the ICC profile.
// Not strip(): it also tells the PNG coder to skip iCCP, which would lose the profile we keep.
const clean = (img: any) => {
  for (const p of img.profileNames) if (p !== 'icc' && p !== 'icm') img.removeProfile(p);
  for (const a of img.attributeNames) if (/^(exif|xmp|iptc|8bim|comment|tiff:(artist|copyright|document|hostcomputer|make|model|software|timestamp))/i.test(a)) img.removeAttribute(a);
};

let ready: Promise<void> | null = null;
const init = (id: number) => (ready ??= (async () => {
  const { wasm } = await loadEngine('image', (p) => self.postMessage({ id, type: 'engine', p }));
  // magick-wasm rejects blob: URLs; hand it a compiled module
  await initializeImageMagick(await WebAssembly.compileStreaming(new Response(wasm)));
  // untrusted input: defaults allow 17 Gpx in RAM; disk 0 so over-limit images fail (CacheResourcesExhausted), not spill to MEMFS
  ResourceLimits.area = BigInt(IMAGE_MAX_MP * 1e6); ResourceLimits.disk = 0n;
})().catch((e) => { ready = null; throw e; })); // a failed download must not be cached: Try again fetches again

self.onmessage = async ({ data: { id, file, from, to, quality = 85, maxSide } }) => {
  try {
    const bytes = new Uint8Array(await (file as Blob).arrayBuffer());
    // JPEG goes into the PDF without re-encoding, so the engine is not downloaded for it
    const direct = to === 'pdf' && from === 'jpg' ? jpegPdf(bytes) : null;
    if (direct) { self.postMessage({ id, type: 'done', out: direct, w: null, h: null }, [direct.buffer]); return; }
    await init(id);
    self.postMessage({ id, type: 'progress', p: null });
    const res = ImageMagick.read(bytes, FMT[from], (img) => {
      img.autoOrient();
      clean(img);
      if (maxSide && Math.max(img.width, img.height) > maxSide) img.thumbnail(maxSide, maxSide);
      if (to === 'ico' && Math.max(img.width, img.height) > 256) img.resize(256, 256);
      if (NO_ALPHA.has(to) && img.hasAlpha) { img.backgroundColor = new MagickColor(255, 255, 255); img.alpha(AlphaAction.Remove); }
      img.quality = quality;
      const w = img.width, h = img.height;
      if (to === 'pdf') {
        img.depth = 8; const a = img.hasAlpha, icc = img.getProfile('icc')?.data ?? null;
        return img.write(a ? MagickFormat.Rgba : MagickFormat.Rgb, (d) => ({ out: pixelsPdf(d, w, h, a, icc), w, h }));
      }
      return img.write(FMT[to], (d) => ({ out: d.slice(), w, h })); // data only valid inside the callback
    });
    self.postMessage({ id, type: 'done', ...res, out: new Blob([res.out]) }); // MO-1: the copy into a Blob happens here; main wraps a Blob in a Blob (no byte copy)
  } catch (e: any) {
    self.postMessage({ id, type: 'error', error: String(e?.message || e), name: e?.name });
  }
};
