---
draft: false
intro: "To quote a contract, search a report, feed a document to another tool or read it on a simple device, the words are often all you need. Choose your PDF files and Convy pulls out the text layer as a plain UTF-8 text file on this device."
metaHook: "the text layer as UTF-8, one blank line between pages"
steps:
  - "Choose your PDF files, or drop them on the page."
  - "TXT is already selected as the target."
  - "Press Convert, then save the TXT files."
limits:
  - "Scanned PDFs, where each page is a picture, have no text to extract: Convy stops with a message instead of saving an empty file. There is no OCR."
  - "Password-protected PDFs fail with a password message; entering a password is not offered."
faq:
  - q: "What happens with a scanned PDF?"
    a: "The conversion stops with the message that the PDF has no selectable text, and suggests converting it to PNG or JPG instead. Convy does not recognise text in pictures (no OCR), so a scan never becomes an empty text file by mistake."
  - q: "Are Turkish and other accented letters kept?"
    a: "Yes, when the PDF stores them as text. The output is UTF-8, and our test PDF with ğ, ü, ş, ı, ö, ç and İ came out letter for letter in Chromium, Firefox and WebKit."
  - q: "What happens to tables and columns?"
    a: "They become lines of text. The extraction keeps the words and the PDF's own line ends, with a blank line between pages, but not the layout. Table cells can end up on separate lines, and columns follow the order the PDF stores them in."
factRefs: [lossy, quality, metadata, path, download, offline, limits.0, limits.1]
---
PDF to TXT keeps only the words. PDF.js reads each page's text layer and joins the pieces, breaking lines where the PDF marks a line end and leaving a blank line between pages. Images, fonts, colours and the page layout are left behind, and the document's title and author are not written into the file.

The result is UTF-8 plain text. Our two-page test PDF, which includes the Turkish letters ğüşıöçİ, became an 82-byte text file with every letter intact, the same in Chromium, Firefox and WebKit.

It only works when the PDF has a text layer. A scanned document is a stack of pictures: in our test such a file stopped with a clear message rather than giving an empty TXT, because Convy does not do text recognition. Password-protected PDFs stop with a password message.
