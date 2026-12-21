---
draft: false
intro: "A logo or icon exported as SVG works well on the web, but slides, social posts, messaging apps and office documents often want a PNG. Choose your SVG files and your browser draws each one and saves it as a PNG, with no engine download."
metaHook: "drawn by your browser at the SVG's own size, transparency kept"
steps:
  - "Choose your SVG files, or drop them on the page."
  - "PNG is already selected as the target."
  - "Press Convert, then save the PNG files."
limits:
  - "Fonts, images and styles the SVG loads from other files or sites are not fetched, and scripts inside it do not run."
  - "There is no scale setting: the PNG gets one pixel per SVG unit, scaled down only above the pixel ceiling or 16 384 px a side."
faq:
  - q: "What size will the PNG be?"
    a: "The size the SVG declares: its width and height, or its viewBox when those are missing. Our 240 by 160 test SVG became a 240 by 160 PNG in all three browsers. For a larger PNG, set a larger width and height in the SVG before converting."
  - q: "Is the background transparent?"
    a: "Yes, where the SVG draws nothing. The picture is painted onto an empty canvas, so uncovered areas stay transparent in the PNG. If you need a white background, add a white rectangle behind the artwork in the SVG first."
  - q: "Why do the PNG files differ between browsers?"
    a: "Each browser draws SVG with its own renderer and compresses PNG its own way. Our sample gave 23 184 bytes in Chromium, 10 715 in Firefox and 27 352 in WebKit, all 240 by 160. So compare the result if the same PNG has to come out of every browser."
factRefs: [lossy, quality, transparency, path, download, offline, limits.0, extra.0]
---
This conversion needs no engine. The browser you are using draws the SVG itself, the same way it shows one on a web page, onto a canvas, and saves the canvas as PNG. In our runs no image engine was requested in Chromium, Firefox or WebKit.

The PNG size comes from the SVG: its width and height, or the viewBox when absolute sizes are missing, at one pixel per unit. Very large drawings are scaled down to the image pixel ceiling or 16 384 pixels a side. Uncovered areas stay transparent.

Because each browser renders on its own, the result is not byte-identical: our sample was 240 by 160 everywhere but 23 184, 10 715 and 27 352 bytes. The SVG is drawn as an image, so it cannot fetch external files or run scripts. Gzipped SVGZ files are unpacked first and go the same way. With no engine to download, the conversion also works without a connection once the page is open.
