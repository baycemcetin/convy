---
draft: false
intro: "An OGG from a game folder, a field recorder or an open-source app often won't play in a car, on an iPhone or in an older player. Choose your OGG files and Convy turns each one into an MP3 on this device, at a variable bit rate around 190 kbps."
metaHook: "variable bit rate around 190 kbps, stereo and length kept"
steps:
  - "Choose your OGG files, or drop them on the page."
  - "MP3 is already selected as the target."
  - "Press Convert, then save the MP3 files."
limits:
  - "The output is estimated before starting; above 1 GB (500 MB on iPhone and iPad) the file is refused, about 11.7 hours of MP3."
  - "Title and artist stored inside the OGG are not copied to the MP3."
faq:
  - q: "Are the song title and artist kept?"
    a: "Not from OGG, in our test. The title and artist written as Vorbis comments in the OGG did not appear in the MP3, which only received an encoder tag. Add the tags again in a music app or tag editor after converting."
  - q: "Is it a second lossy step?"
    a: "Yes. OGG Vorbis is already lossy, and MP3 removes detail again while encoding. At about 190 kbps the result is usually hard to tell apart, but if you have a lossless original such as WAV or FLAC, convert that instead."
  - q: "Does it keep stereo?"
    a: "Yes. Our 44.1 kHz stereo OGG became a 44.1 kHz stereo MP3 of the same length, 10 137 bytes in Chromium, Firefox and WebKit. Mono files stay mono."
factRefs: [lossy, quality, metadata, path, download, offline, limits.0, limits.2, extra.0]
---
OGG to MP3 trades the open Vorbis codec for the format nearly every device plays. FFmpeg decodes the Vorbis sound and encodes it with LAME at variable bit rate, quality 2, which averages around 190 kbps. Since both codecs are lossy, this is a second generation of loss, though a mild one at that rate.

One difference from other sources matters: tags. Our OGG carried a title and an artist as Vorbis comments, and neither reached the MP3; it only got an encoder tag. With FLAC, M4A or MOV input the same fields do come across, so this is specific to OGG.

Everything else stayed as it was in our run: 44.1 kHz, two channels and the same duration, with a 10 137-byte MP3 in Chromium, Firefox and WebKit alike. The interface has no bit-rate or quality setting for this conversion.
