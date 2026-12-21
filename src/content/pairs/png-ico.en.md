---
draft: false
intro: "A favicon.ico for a website, an icon for a Windows shortcut or a desktop app: Windows and browsers still look for ICO files. Choose a PNG and Convy turns it into a single-image ICO up to 256 pixels a side, on this device."
metaHook: "a single-image icon up to 256 px a side, aspect ratio kept"
steps:
  - "Choose your PNG image, or drop it on the page."
  - "ICO is already selected as the target."
  - "Press Convert, then save the ICO file."
limits:
  - "The ICO holds one image; sets of 16, 32 and 48 pixel versions in one file are not made."
  - "Images above 250 megapixels (100 on iPhone and iPad) are refused before converting."
faq:
  - q: "Which sizes are inside the ICO?"
    a: "One. A PNG larger than 256 pixels is scaled down so its longest side is 256, keeping its proportions: 4080 by 3072 became 256 by 193, and 1280 by 720 became 256 by 144. Smaller PNGs keep their size. Multi-size icons are not offered."
  - q: "Should my PNG be square?"
    a: "For icons, yes. Convy keeps the aspect ratio rather than cropping or padding, so a wide PNG gives a wide icon, which Windows and browsers may show squeezed or with empty space. Crop the picture to a square first for the cleanest result."
  - q: "Why is the ICO bigger than the PNG?"
    a: "The icon is stored as an uncompressed bitmap inside the ICO. In our test the 256 by 144 icon took 152 126 bytes. For a favicon, start from a small square PNG, such as 32 or 48 pixels, and the file stays small."
factRefs: [lossy, quality, metadata, transparency, path, download, offline, limits.0, extra.0]
---
An ICO made here contains exactly one picture. The image engine reads the PNG, applies any rotation, removes metadata such as eXIf, XMP and text comments, and writes the ICO. If the PNG is larger than 256 pixels on its longest side, it is scaled down to 256 with its proportions kept; smaller images are left at their size.

The proportions are not forced to a square. Our 1280 by 720 test PNG became a 256 by 144 icon, and the 4080 by 3072 photo a 256 by 193 icon. For an icon, crop the picture to a square first.

The picture inside is stored uncompressed, not as PNG, which is why the 256 by 144 icon weighs 152 126 bytes. Transparency is kept: in our test, half-transparent and fully transparent pixels came through in a 32-bit ICO. Chromium, Firefox and WebKit produced the same size.
