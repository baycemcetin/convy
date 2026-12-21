// PDF → DOCX, free tier (DECISIONS 2026-12-21 K2): pdf.js text positions, font names and pictures → paragraphs, headings, lists,
// bold/italic and images in a hand-written OOXML package (fflate, already a dependency). Imported by pdf.worker.ts only when the
// target is DOCX, so it never touches the island budget. Ported from the spike (06-qa/pdf-docx-spike, engine A: text 97 %,
// structure 83 %, tables 0): no tables, no columns, no floating layout. The layout engine (MuPDF, AGPL) is Pro and is not here.
import { zipSync, strToU8 } from 'fflate';

type Span = { t: string; b: boolean; i: boolean; sz: number };
type Line = { k: 'line'; x0: number; x1: number; y0: number; y1: number; base: number; eol?: boolean; spans: Span[] };
type Img = { k: 'img'; x0: number; x1: number; y0: number; y1: number; png: Uint8Array };
type Box = { x0: number; x1: number; y0: number; y1: number };
type Page = { w: number; h: number; items: (Line | Img)[]; dots: Box[] };
type Para = { t: 'p'; style: string; runs: Span[]; list?: { ordered: boolean; depth: number; seq: number }; align?: string; _lv: number; _page: number; _w: number; _x0: number; _bold: boolean };
type Block = Para | { t: 'img'; png: Uint8Array; w: number; h: number };

const isBold = (n = '') => /bold|black|heavy|semibold|demi/i.test(n), isItal = (n = '') => /italic|oblique/i.test(n);

async function readPage(pdfjs: any, page: any): Promise<Page> {
  const vp = page.getViewport({ scale: 1 }), U = pdfjs.Util;
  const ops = await page.getOperatorList(); // also loads the fonts into commonObjs (bold/italic from the font name)
  const tc = await page.getTextContent();
  const items: (Line | Img)[] = [], dots: Box[] = [];
  let cur: Line | null = null;
  for (const it of tc.items) {
    if (!('str' in it)) continue;
    const [, , , , x, base] = U.transform(vp.transform, it.transform);
    const sz = Math.hypot(it.transform[2], it.transform[3]) || it.height; if (!sz) continue;
    let f: any = null; try { f = page.commonObjs.get(it.fontName); } catch {}
    const span = { t: it.str, b: !!(f && (f.bold || f.black || isBold(f.name))), i: !!(f && (f.italic || isItal(f.name))), sz };
    if (!it.str) { if (cur && it.hasEOL) cur.eol = true; continue; }
    if (cur && !cur.eol && Math.abs(base - cur.base) < sz * 0.35 && x > cur.x1 - sz) {
      const gap = x - cur.x1;
      if (gap > sz * 0.8) cur.spans.push({ ...span, t: '\t' }); else if (gap > sz * 0.12 && !/\s$/.test(cur.spans.at(-1)!.t) && !/^\s/.test(it.str)) cur.spans.push({ ...span, t: ' ' });
      cur.spans.push(span); cur.x1 = Math.max(cur.x1, x + it.width);
    } else { cur = { k: 'line', x0: x, x1: x + it.width, base, y0: base - sz * 0.8, y1: base + sz * 0.2, spans: [span] }; items.push(cur); }
    if (it.hasEOL) cur.eol = true;
  }
  // pictures and list-marker shapes: replay the transform stack over the operator list
  const O = pdfjs.OPS, stack: number[][] = [];
  let m = [1, 0, 0, 1, 0, 0];
  for (let i = 0; i < ops.fnArray.length; i++) {
    const fn = ops.fnArray[i], a = ops.argsArray[i];
    if (fn === O.save) stack.push(m); else if (fn === O.restore) m = stack.pop() || m;
    else if (fn === O.transform) m = U.transform(m, a);
    else if (fn === O.constructPath) {
      const mm = a.at(-1); if (!mm || mm.length !== 4) continue;
      const t = U.transform(vp.transform, m), p1 = [mm[0], mm[1]], p2 = [mm[2], mm[3]];
      U.applyTransform(p1, t); U.applyTransform(p2, t); // pdf.js 6 transforms in place
      dots.push({ x0: Math.min(p1[0], p2[0]), x1: Math.max(p1[0], p2[0]), y0: Math.min(p1[1], p2[1]), y1: Math.max(p1[1], p2[1]) });
    } else if (fn === O.paintImageXObject || fn === O.paintInlineImageXObject) {
      const img = fn === O.paintInlineImageXObject ? a[0] : await new Promise<any>((ok) => (a[0].startsWith('g_') ? page.commonObjs : page.objs).get(a[0], ok));
      const png = img && await toPng(img); if (!png) continue;
      const t = U.transform(vp.transform, m), xs = [t[4], t[4] + t[0] + t[2]], ys = [t[5], t[5] + t[1] + t[3]];
      const im: Img = { k: 'img', x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), png };
      const at = items.findIndex((l) => l.k === 'line' && l.y0 > im.y0); items.splice(at < 0 ? items.length : at, 0, im);
    }
  }
  return { w: vp.width, h: vp.height, items, dots };
}

/** pdf.js decoded image (ImageBitmap in browsers, raw RGB/RGBA otherwise) → PNG bytes; 1-bit masks are skipped */
async function toPng(img: any): Promise<Uint8Array | null> {
  const { width: w, height: h } = img; if (!w || !h) return null;
  const c = new OffscreenCanvas(w, h), ctx = c.getContext('2d')!;
  if (img.bitmap) ctx.drawImage(img.bitmap, 0, 0);
  else if (img.data && (img.kind === 2 || img.kind === 3)) {
    const d = new ImageData(w, h), s = img.data, ch = img.kind === 3 ? 4 : 3;
    for (let p = 0, q = 0; q < d.data.length; p += ch, q += 4) { d.data[q] = s[p]; d.data[q + 1] = s[p + 1]; d.data[q + 2] = s[p + 2]; d.data[q + 3] = ch === 4 ? s[p + 3] : 255; }
    ctx.putImageData(d, 0, 0);
  } else return null;
  return new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer());
}

// ---- layout heuristics (spike heur.mjs, engine A: content-stream order, no table rule)
const text = (l: Line) => l.spans.map((s) => s.t).join('');
const size = (l: Line) => { let n = 0, a = 0; for (const s of l.spans) { n += s.t.length; a += s.sz * s.t.length; } return n ? a / n : 0; };
const BULLET = /^\s*([•◦▪●○■‣⁃–-])\s+/, NUM = /^\s*(\d{1,2}|[a-z])[.)]\s+/, END = /[.!?:;”"»)]\s*$/;

function toModel(pages: Page[]): Block[] {
  // body size = most common size by characters; headings = larger distinct sizes, ranked
  const hist = new Map<number, number>();
  for (const p of pages) for (const it of p.items) if (it.k === 'line') for (const s of it.spans) { const k = Math.round(s.sz * 2) / 2; hist.set(k, (hist.get(k) || 0) + s.t.length); }
  const body = [...hist].sort((a, b) => b[1] - a[1])[0]?.[0] || 11;
  const hsizes = [...hist.keys()].filter((s) => s >= body * 1.12).sort((a, b) => b - a);
  const level = (l: Line) => { const s = Math.round(size(l) * 2) / 2; const i = hsizes.findIndex((h) => Math.abs(h - s) < 0.6); return i < 0 ? 0 : Math.min(i + 1, 4); };
  // running header/footer: same text in the top/bottom 8 % on at least half of the pages (2+ pages), and bare page numbers
  const inEdge = (it: Line, p: Page) => it.y1 < p.h * 0.08 || it.y0 > p.h * 0.92, ek = (it: Line) => text(it).replace(/\d+/g, '#').trim();
  const edge = new Map<string, number>();
  for (const p of pages) for (const it of p.items) if (it.k === 'line' && inEdge(it, p)) edge.set(ek(it), (edge.get(ek(it)) || 0) + 1);
  const isEdge = (it: Line | Img, p: Page) => it.k === 'line' && inEdge(it, p) && (/^\s*\d+\s*$/.test(text(it)) || (pages.length > 1 && edge.get(ek(it))! >= Math.max(2, pages.length / 2)));
  // vector list markers (Chromium draws discs/squares as paths): a small square shape just left of a line, on its centre line
  for (const p of pages) for (const d of p.dots) {
    const w = d.x1 - d.x0, h = d.y1 - d.y0; if (w < 1.5 || w > 7 || h < 1.5 || h > 7 || Math.abs(w - h) > 1.5) continue;
    const l = p.items.find((it): it is Line => it.k === 'line' && d.x1 <= it.x0 + 1 && it.x0 - d.x1 < 18 && Math.abs((d.y0 + d.y1) / 2 - (it.y0 + it.y1) / 2) < (it.y1 - it.y0) * 0.5);
    if (l && !BULLET.test(text(l))) { l.spans = [{ ...l.spans[0], t: '• ' }, ...l.spans]; l.x0 = d.x0; }
  }
  const blocks: Block[] = [];
  let cur: Para | null = null, prev: Line | null = null, listSeq = 0, inOrdered = false;
  const close = () => { if (cur) blocks.push(cur); cur = null; };
  for (const [pi, p] of pages.entries()) {
    const items = p.items.filter((it) => !isEdge(it, p));
    const xsOf = (re: RegExp) => [...new Set(items.filter((i): i is Line => i.k === 'line' && re.test(text(i))).map((i) => Math.round(i.x0 / 6)))].sort((a, b) => a - b);
    const listXs = { b: xsOf(BULLET), n: xsOf(NUM) };
    for (const it of items) {
      if (it.k === 'img') { close(); blocks.push({ t: 'img', png: it.png, w: it.x1 - it.x0, h: it.y1 - it.y0 }); prev = null; continue; }
      const t = text(it); if (!t.trim()) continue;
      const lv = level(it), lh = Math.max(1, it.y1 - it.y0);
      const bm = t.match(BULLET), nm = !bm && t.match(NUM);
      const allBold = it.spans.every((s) => s.b || !s.t.trim());
      const c = cur as Para | null;
      const startNew = !c || lv !== c._lv || !!bm || !!nm || (c._lv > 0 && !!prev && it.y0 - prev.y1 > lh * 0.6) ||
        (!!prev && (it.y0 - prev.y1 > lh * 0.45 || it.y0 < prev.y0 - lh) && END.test(text(prev))) ||
        (!!prev && it.y0 < prev.y0 - lh && prev.x1 - prev.x0 < c._w * 0.8) || // moved up to a new column after a short last line
        (!!prev && it.y0 - prev.y1 > lh * 1.2) || (!!prev && pi !== c._page && END.test(text(prev))) ||
        (c._bold !== allBold && t.length < 90 && !END.test(text(prev || it)) && allBold);
      // a line without a marker, indented like the item text, continues the list item
      const contList = !!c?.list && !bm && !nm && !!prev && it.y0 - prev.y1 < lh * 0.6 && it.x0 > c._x0 + 4;
      let spans = it.spans;
      if (startNew && !contList) {
        close();
        cur = { t: 'p', style: lv ? `Heading${lv}` : 'Normal', runs: [], _lv: lv, _page: pi, _w: it.x1 - it.x0, _x0: it.x0, _bold: allBold };
        const mk = bm || nm;
        if (mk) {
          const ordered = !!nm; if (ordered && !inOrdered) listSeq++; inOrdered = ordered;
          cur.list = { ordered, depth: Math.max(0, listXs[ordered ? 'n' : 'b'].indexOf(Math.round(it.x0 / 6))), seq: listSeq };
          spans = spans.map((s) => ({ ...s })); let cut = mk[0].length; // drop the typed marker: Word numbers the list itself
          for (const s of spans) { const k = Math.min(cut, s.t.length); s.t = s.t.slice(k); cut -= k; if (!cut) break; }
        } else inOrdered = false;
        if (!lv && !cur.list) { const cx = (it.x0 + it.x1) / 2; if (it.x0 > p.w * 0.45 && p.w - it.x1 < p.w * 0.2) cur.align = 'right'; else if (Math.abs(cx - p.w / 2) < 6 && it.x0 > p.w * 0.2) cur.align = 'center'; }
      } else if (c!.runs.length) {
        const last = c!.runs[c!.runs.length - 1];
        if (/-$/.test(last.t) && /^[a-zçğıöşü]/.test(t)) last.t = last.t.slice(0, -1); else if (!/\s$/.test(last.t)) c!.runs.push({ ...last, t: ' ' });
      }
      const p2 = cur!;
      for (const s of spans) { const last = p2.runs[p2.runs.length - 1]; if (last && last.b === s.b && last.i === s.i && Math.abs(last.sz - s.sz) < 0.3) last.t += s.t; else p2.runs.push({ ...s }); }
      p2._w = Math.max(p2._w, it.x1 - it.x0);
      prev = it;
    }
  }
  close();
  for (const b of blocks) if (b.t === 'p') for (const r of b.runs) if (b.style !== 'Normal' || Math.abs(r.sz - body) < 0.6) r.sz = 0; // 0 = style size
  return blocks;
}

// ---- OOXML writer (spike docx.mjs)
const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
// XML 1.0 allows only these code points; one stray control character from a PDF makes Word refuse the whole file
const esc = (s: string) => s.replace(/[^\x09\x0A\x0D\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const run = ({ t, b, i, sz }: Span) => {
  const pr = (b ? '<w:b/>' : '') + (i ? '<w:i/>' : '') + (sz ? `<w:sz w:val="${Math.round(sz * 2)}"/>` : '');
  return `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}${t.split('\t').map((x) => `<w:t xml:space="preserve">${esc(x)}</w:t>`).join('<w:tab/>')}</w:r>`;
};

function toDocx(blocks: Block[], pageW: number, pageH: number) {
  const media: Record<string, [Uint8Array, { level: 0 }]> = {}, rels: string[] = [], numDefs: number[] = [], numMap = new Map<number, number>();
  let imgN = 0, numN = 1; // numId 1 = bullets; each ordered list gets its own numId so its numbering restarts
  const maxW = (pageW - 144) * 12700; // EMU: page width minus 1" margins
  const body = blocks.map((b) => {
    if (b.t === 'img') {
      const n = ++imgN, id = `rIdImg${n}`; media[`word/media/image${n}.png`] = [b.png, { level: 0 }];
      rels.push(`<Relationship Id="${id}" Type="${R}/image" Target="media/image${n}.png"/>`);
      let cx = Math.round(b.w * 12700), cy = Math.round(b.h * 12700); if (cx > maxW) { cy = Math.round(cy * maxW / cx); cx = maxW; }
      return `<w:p><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Picture ${n}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="image${n}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
    }
    let pr = b.style !== 'Normal' ? `<w:pStyle w:val="${b.style}"/>` : '';
    if (b.list) {
      const l = b.list; let id = 1;
      if (l.ordered) { if (!numMap.has(l.seq)) { numMap.set(l.seq, ++numN); numDefs.push(numN); } id = numMap.get(l.seq)!; }
      pr += `<w:numPr><w:ilvl w:val="${Math.min(l.depth, 2)}"/><w:numId w:val="${id}"/></w:numPr>`;
    }
    if (b.align) pr += `<w:jc w:val="${b.align}"/>`;
    return `<w:p>${pr ? `<w:pPr>${pr}</w:pPr>` : ''}${b.runs.filter((r) => r.t).map(run).join('')}</w:p>`;
  }).join('');
  const doc = `${HEAD}<w:document xmlns:w="${W}" xmlns:r="${R}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body}<w:sectPr><w:pgSz w:w="${Math.round(pageW * 20)}" w:h="${Math.round(pageH * 20)}"${pageW > pageH ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const hs = [[1, 32], [2, 26], [3, 24], [4, 22]].map(([n, sz]) => `<w:style w:type="paragraph" w:styleId="Heading${n}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="80"/><w:outlineLvl w:val="${n - 1}"/></w:pPr><w:rPr><w:b/><w:sz w:val="${sz}"/></w:rPr></w:style>`).join('');
  const styles = `${HEAD}<w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>${hs}</w:styles>`;
  const lvl = (i: number, fmt: string, t: string) => `<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="${fmt}"/><w:lvlText w:val="${t}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${720 * (i + 1)}" w:hanging="360"/></w:pPr></w:lvl>`;
  const numbering = `${HEAD}<w:numbering xmlns:w="${W}"><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/>${lvl(0, 'bullet', '•')}${lvl(1, 'bullet', '◦')}${lvl(2, 'bullet', '▪')}</w:abstractNum><w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="hybridMultilevel"/>${lvl(0, 'decimal', '%1.')}${lvl(1, 'lowerLetter', '%2.')}${lvl(2, 'lowerRoman', '%3.')}</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>${numDefs.map((n) => `<w:num w:numId="${n}"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>`).join('')}</w:numbering>`;
  const CT = 'application/vnd.openxmlformats-officedocument.wordprocessingml';
  const files: Record<string, string> = {
    '[Content_Types].xml': `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="${CT}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${CT}.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="${CT}.numbering+xml"/></Types>`,
    '_rels/.rels': `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="word/document.xml"/></Relationships>`,
    'word/_rels/document.xml.rels': `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStyles" Type="${R}/styles" Target="styles.xml"/><Relationship Id="rIdNum" Type="${R}/numbering" Target="numbering.xml"/>${rels.join('')}</Relationships>`,
    'word/document.xml': doc, 'word/styles.xml': styles, 'word/numbering.xml': numbering,
  };
  return zipSync({ ...Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])), ...media }, { level: 6 });
}

/** Whole document → DOCX bytes. `chars` = extracted characters (0 → scanned/picture-only PDF: the caller says so instead of a blank file). */
export async function pdfToDocx(pdfjs: any, doc: any, progress: (p: number) => void) {
  const pages: Page[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    pages.push(await readPage(pdfjs, page));
    page.cleanup();
    progress(n / doc.numPages * 0.95);
  }
  let chars = 0;
  for (const p of pages) for (const it of p.items) if (it.k === 'line') chars += text(it).trim().length;
  if (!chars) return { buf: null, chars };
  const out = toDocx(toModel(pages), pages[0].w, pages[0].h);
  return { buf: out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength) as ArrayBuffer, chars };
}
