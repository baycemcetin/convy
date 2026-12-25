---
draft: false
intro: "iPhone photos are HEIC, and some forms and offices ask for a PDF instead. Choose your HEIC photos and Convy puts them into one PDF, a page per photo, on this device. The pixels go in without further loss, so the PDF is much larger than the photo: check the size before you send it."
metaHook: "one photo per page, lossless from the decoded image, location removed"
steps:
  - "Choose your HEIC photos, or drop them on the page."
  - "PDF is already selected as the target."
  - "Press Convert, then save. Several photos go into one PDF in the page order you set; choose Separate PDFs for one file per photo."
limits:
  - "With One PDF selected, a photo that can't be read stops the whole PDF; Convy names that page; press Convert without this page to make the PDF from the rest."
  - "Images above 250 megapixels (100 on iPhone and iPad) are refused before converting."
faq:
  - q: "Can I put several photos into one PDF?"
    a: "Yes. With two or more photos, One PDF is selected and each photo becomes a page; set the sequence in the Page order list. The sizes add up, so a set of large HEIC photos makes a large PDF. Choose Separate PDFs if you would rather have one file per photo."
  - q: "Is my location removed?"
    a: "Yes. EXIF data, including GPS coordinates, is removed before the picture goes into the PDF. Our test photo carried EXIF with GPS and a Display P3 profile; the PDF kept the colour profile and contained no EXIF or GPS data, in all three browsers."
  - q: "Why is the PDF so much larger than the HEIC?"
    a: "Because the decoded pixels go into the PDF without further loss, and HEIC is a very compact format. In our test a 12 megapixel HEIC of 345 KB became a 26.0 MB PDF, and a 15 megapixel HEIC became 37.4 MB. If a form sets a size limit, check the PDF against it before sending."
  - q: "How big is the page?"
    a: "The page is sized from the photo's pixels at 150 dpi. Our 1280 by 720 sample became a page of about 21.7 by 12.2 centimetres. A 12 megapixel photo of 4080 by 3072 pixels gives a page of about 69 by 52 centimetres; print it with fit to page."
factRefs: [lossy, quality, metadata, path, download, offline, limits.0, extra.0, extra.1, extra.2]
---
HEIC cannot go into a PDF as it is, so the image engine decodes it first, applies the rotation, removes EXIF and location, and writes the pixels into the PDF as 8-bit RGB with lossless Flate compression. Nothing more is lost in this step; the loss HEIC already made stays.

The ICC colour profile goes in as the PDF colour space, so wide-gamut iPhone colour is described rather than discarded. In our test with an EXIF, GPS and Display P3 photo, the PDF held the profile and no EXIF or GPS data.

The page size follows the pixels at 150 dpi: the 1280 by 720 sample made a 614.4 by 345.6 point page, 157 085 bytes, the same in Chromium, Firefox and WebKit. Large photos make large files: in our test a 12 megapixel HEIC of 345 KB gave a 26.0 MB PDF, and a 15 megapixel one gave 37.4 MB with an 81 by 54 centimetre page. Several photos become the pages of one PDF, each at its own size, or separate one-page PDFs if you choose that.
