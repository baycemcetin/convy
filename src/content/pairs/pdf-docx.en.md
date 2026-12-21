---
draft: false
intro: "Need to change the words in a PDF? Choose the PDF and Convy turns it into a Word file (DOCX) on this device. Paragraphs, headings, lists, bold and italic, and pictures come across. Tables and complex layouts do not; their text arrives as plain text."
metaHook: "text, headings, lists and pictures come across; tables become plain text"
steps:
  - "Choose your PDF files, or drop them on the page."
  - "DOCX is already selected as the target."
  - "Press Convert, then save the DOCX files."
limits:
  - "Tables, columns and text boxes are not rebuilt; their text comes as plain text in reading order, and a table can merge into one paragraph."
  - "Scanned PDFs have no selectable text, so they stop with a message; there is no text recognition (OCR)."
  - "PDFs over 500 pages are refused as soon as they open, before any page is read. Password-protected PDFs stop with a password message."
faq:
  - q: "Will my tables still be tables in Word?"
    a: "No. This free converter reads where each piece of text sits on the page, but not the grid of a table. The cell text arrives in reading order with nothing missing, but without the table: in our test a 3 by 3 table came out as one single paragraph. If the table matters, rebuild it in Word and keep the PDF beside it."
  - q: "What does come across?"
    a: "Running text as editable paragraphs, headings in up to four levels judged by type size, bullet and numbered lists up to three levels deep, bold and italic words, and pictures, saved as PNG between the paragraphs where they stood. Turkish letters such as ğ, ş, ı and İ stay exactly as they were."
  - q: "Why did my scanned PDF stop with a message?"
    a: "A scanned page is a photo of text, not text. Convy finds no characters to copy and says so instead of handing you an empty Word file. Text recognition (OCR) is not part of this converter. To keep the pages as pictures, convert the PDF to PNG or JPG."
  - q: "Will the fonts and page layout look the same?"
    a: "Not exactly. Font families are not carried over: the document is set in Arial, with sizes kept where they differ from the body text. Columns, exact positions, running headers and page numbers are dropped, so the text flows in one column that Word can lay out again."
factRefs: [lossy, quality, metadata, limits.2, limits.3, limits.4, extra.0, extra.1, extra.2]
---
Convy hands the PDF to PDF.js, the same engine that turns PDFs into images here, and reads every piece of text with its position, size and font name. From those it rebuilds the document: lines that sit close together become one paragraph, larger type becomes a heading in up to four levels, lines that start with a bullet or a number become a real Word list, and words set in bold or italic fonts stay bold or italic. Text repeated at the top or bottom of most pages, and bare page numbers, are left out.

Pictures are taken from the page, saved as PNG and placed between the paragraphs where they stood. Font families are not copied; the document uses Arial and keeps the sizes that differ from the body text. The PDF's own metadata, such as its title and author, is not written into the DOCX.

What this method cannot see is structure that exists only as positions: tables, columns and text boxes. Their text still arrives in reading order, as plain text; our 3 by 3 test table ended up as one paragraph. A scanned PDF stops with a message, because it holds pictures of text and no text. PDFs over 500 pages are refused as soon as they open, and each file has a time limit of 120 seconds plus 2 seconds per megabyte.
