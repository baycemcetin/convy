---
draft: false
intro: "Need to edit the text of a PDF in Word? Choose your PDF and Convy turns it into a DOCX on this device: paragraphs, headings, lists, bold and italic, and pictures come across. Tables and complex layouts do not: their text arrives as plain paragraphs."
metaHook: "text, headings, lists and pictures come across; tables become plain paragraphs"
steps:
  - "Choose your PDF files, or drop them on the page."
  - "DOCX is already selected as the target."
  - "Press Convert, then save the DOCX and open it in Word, Pages, Google Docs or LibreOffice."
limits:
  - "Tables, columns and text boxes are not rebuilt; their text comes as plain paragraphs in reading order."
  - "Scanned PDFs have no selectable text, so they stop with a message; there is no text recognition (OCR)."
  - "PDFs over 500 pages and password-protected PDFs are refused as soon as they open, before any work starts."
faq:
  - q: "Will my tables still be tables in Word?"
    a: "No. This free converter reads where each piece of text sits on the page, but not the grid of a table, so every cell arrives as its own short paragraph, in order and with its text intact. If the table matters, rebuild it in Word from those lines, or keep the PDF next to it as a reference."
  - q: "What does come across?"
    a: "Running text as editable paragraphs, headings in up to four levels judged by type size, bullet and numbered lists up to three levels deep, bold and italic words, and pictures, saved as PNG between the paragraphs where they stood. Turkish letters such as ğ, ş, ı and İ stay exactly as they were."
  - q: "Why did my scanned PDF stop with a message?"
    a: "A scanned page is a photo of text, not text. Convy finds no characters to copy and says so instead of handing you an empty Word file. Text recognition (OCR) is not part of this converter. To keep the pages as pictures, convert the PDF to PNG or JPG instead."
  - q: "Will the fonts and page layout look the same?"
    a: "Not exactly. Font families are not carried over: the document is set in Arial, with sizes kept where they differ from the body text. Columns, exact positions and running headers or page numbers are dropped, so the text flows as one column that Word can lay out again."
factRefs: [lossy, quality, metadata, limits.2, limits.3, limits.4, extra.0, extra.1, extra.2]
---
Convy hands the PDF to PDF.js, the same engine that turns PDFs into images here, and reads every piece of text together with its position, size and font name. From those it rebuilds the document: lines close together become one paragraph, larger type becomes a heading in up to four levels, lines that start with a bullet or a number become a real Word list, and words set in bold or italic fonts stay bold or italic. Text repeated at the top or bottom of most pages, and bare page numbers, are left out.

Pictures are taken from the page, saved as PNG and placed between the paragraphs where they stood. Font families are not copied; the document uses Arial and keeps sizes that differ from the body text. The PDF's own metadata, such as its title and author, is not written into the DOCX.

What this method cannot see is structure that exists only as positions: tables, columns, text boxes and slides. Their text still arrives, in reading order, but as plain paragraphs. A scanned PDF stops with a message, because it holds pictures of text and no text. PDFs over 500 pages are refused as soon as they open, and each file has a time limit of 120 seconds plus 2 seconds per megabyte.
