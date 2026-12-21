---
draft: false
intro: "iPhone photos are HEIC, and forms, landlords and offices often ask for a PDF: a scanned receipt, an ID page or a signed sheet photographed on the table. Choose your HEIC photos and Convy turns each one into a one-page PDF on this device."
metaHook: "one photo per page, lossless from the decoded image, location removed"
steps:
  - "Choose your HEIC photos, or drop them on the page."
  - "PDF is already selected as the target."
  - "Press Convert, then save the PDF files."
limits:
  - "Each photo becomes its own PDF; several photos are not combined into one multi-page PDF."
  - "Images above 250 megapixels (100 on iPhone and iPad) are refused before converting."
faq:
  - q: "Can I put several photos into one PDF?"
    a: "Not yet. Each HEIC becomes its own one-page PDF. If you need a single document, merge the PDFs afterwards in a PDF app of your choice. Combining photos into one PDF inside Convy is not offered at the moment."
  - q: "Is my location removed?"
    a: "Yes. EXIF data, including GPS coordinates, is removed before the picture goes into the PDF. Our test photo carried EXIF with GPS and a Display P3 profile; the PDF kept the colour profile and contained no EXIF or GPS data, in all three browsers."
  - q: "How big is the page?"
    a: "The page is sized from the photo's pixels at 150 dpi. Our 1280 by 720 sample became a page of about 21.7 by 12.2 centimetres. A 12 megapixel iPhone photo gives a page of about 69 by 52 centimetres; print it with fit to page."
factRefs: [lossy, quality, metadata, path, download, offline, limits.0, extra.0, extra.1]
---
HEIC cannot go into a PDF as it is, so the image engine decodes it first, applies the rotation, removes EXIF and location, and writes the pixels into the PDF as 8-bit RGB with lossless Flate compression. Nothing more is lost in this step; the loss HEIC already made stays.

The ICC colour profile goes in as the PDF colour space, so wide-gamut iPhone colour is described rather than discarded. In our test with an EXIF, GPS and Display P3 photo, the PDF held the profile and no EXIF or GPS data.

The page size follows the pixels at 150 dpi: the 1280 by 720 sample made a 614.4 by 345.6 point page, 157 085 bytes, the same in Chromium, Firefox and WebKit. Every photo becomes its own one-page PDF; combining several into one file is not offered.
