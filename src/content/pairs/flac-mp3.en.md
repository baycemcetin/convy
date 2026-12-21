---
draft: false
intro: "A lossless FLAC library is too large for a phone, a car USB stick or a running watch. Choose your FLAC files and Convy encodes each one as an MP3 on this device, at a variable bit rate around 190 kbps, with title and artist kept."
metaHook: "one lossy step from lossless, about 190 kbps, tags carried"
steps:
  - "Choose your FLAC files, or drop them on the page."
  - "MP3 is already selected as the target."
  - "Press Convert, then save the MP3 files."
limits:
  - "The output is estimated before starting; above 1 GB (500 MB on iPhone and iPad) it is refused, about 11.7 hours of MP3."
  - "The first conversion downloads the audio and video engine once, about 10 MB, and keeps it on this device."
faq:
  - q: "Are album tags kept?"
    a: "Title and artist were, in our test: a tagged FLAC gave an MP3 with both as ID3 tags in Chromium, Firefox and WebKit, plus an encoder tag. Embedded cover art is not carried, so add the picture again in your music app if you need it."
  - q: "Should I delete the FLAC afterwards?"
    a: "Keep it. The MP3 is a reduced copy and cannot be turned back into lossless sound. If you later want a different format or a higher bit rate, you will need the FLAC as the starting point."
  - q: "Can I choose 320 kbps?"
    a: "No. The encoder runs LAME's variable mode at quality 2, which averages about 190 kbps and gives more bits to dense passages. There is no constant bit-rate option and no quality control in the interface."
factRefs: [lossy, quality, metadata, path, download, offline, limits.0, limits.2, extra.0, extra.1]
---
FLAC is the best possible source for an MP3: it holds the full original sound, so the encoder works from everything and the loss happens exactly once. FFmpeg decodes the FLAC and encodes with LAME, variable bit rate, quality 2, averaging around 190 kbps.

Tags come along. Title and artist from our tagged FLAC appeared in the MP3 as ID3 tags in all three browsers, together with an encoder tag. Embedded artwork does not, because the conversion drops picture streams.

The size drop is large. A FLAC is roughly half a WAV, and an MP3 at this rate is a small fraction of the FLAC; our two-second sample became a 10 543-byte MP3 of the same length in Chromium, Firefox and WebKit. Convert a copy for your devices and keep the FLAC archive.
