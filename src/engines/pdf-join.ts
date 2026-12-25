// One-page PDFs from ./pdf-write → one PDF, a page per file in the given order. Only the object headers are read and renumbered;
// the image streams stay Blob slices, so a long set never sits in the page's memory at once.
// Reads our own writer's layout only (1 catalog, 2 page tree, 3 page, 4… its streams, offsets in `at`): not a general PDF merger.
const latin = async (b: Blob) => new TextDecoder('latin1').decode(await b.arrayBuffer());

export interface OnePagePdf { blob: Blob; at: number[]; } // at: from pdf-write, so nothing inside an image or its ICC profile can pass for PDF structure

export async function joinPdfs(pdfs: OnePagePdf[]): Promise<Blob> {
  const parts: BlobPart[] = [], at: number[] = [], kids: string[] = [];
  let pos = 0, next = 3;
  const put = (p: string | Blob) => { parts.push(p); pos += typeof p === 'string' ? p.length : p.size; }; // strings here are ASCII
  put('%PDF-1.4\n%\x7f\x7f\x7f\x7f\n');
  for (const { blob, at: from } of pdfs) {
    const shift = next - 3;
    kids.push(`${next} 0 R`);
    for (let i = 2; i < from.length - 1; i++) {
      const obj = blob.slice(from[i], from[i + 1]), text = await latin(obj.slice(0, 1024)), s = text.indexOf('stream\n');
      const head = s < 0 ? text : text.slice(0, s + 7);
      at[next++] = pos;
      put(head.replace(/(\d+) 0 (obj|R)/g, (_, n, w) => `${+n > 2 ? +n + shift : n} 0 ${w}`));
      if (s >= 0) put(obj.slice(s + 7));
    }
  }
  at[1] = pos; put('1 0 obj\n<</Type/Catalog/Pages 2 0 R>>\nendobj\n');
  at[2] = pos; put(`2 0 obj\n<</Type/Pages/Kids[${kids.join(' ')}]/Count ${kids.length}>>\nendobj\n`);
  put(`xref\n0 ${next}\n0000000000 65535 f \n${at.slice(1).map((x) => String(x).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${next}/Root 1 0 R>>\nstartxref\n${pos}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
