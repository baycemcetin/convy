---
draft: false
intro: "An OGG from a game folder, a field recorder or an open-source app may not play in a car, on a phone or in an older player. Choose your OGG files and Convy turns each one into an MP3 on this device, at a variable bit rate around 190 kbps."
metaHook: "variable bit rate around 190 kbps, stereo and length kept"
steps:
  - "Choose your OGG files, or drop them on the page."
  - "MP3 is already selected as the target."
  - "Press Convert, then save the MP3 files."
limits:
  - "The output is estimated before starting; above 1 GB (500 MB on iPhone and iPad) the file is refused, about 11.7 hours of MP3."
  - "The first conversion downloads the audio and video engine once, about 10 MB, and keeps it on this device."
faq:
  - q: "Are the song title and artist kept?"
    a: "Title and artist were, in our test: an OGG with both written as Vorbis comments gave an MP3 with the same two fields as ID3 tags in Chromium, Firefox and WebKit, plus an encoder tag. Other comment fields were not tested, so check them in a music app if you rely on them."
  - q: "Is it a second lossy step?"
    a: "Yes. OGG Vorbis is already lossy, and MP3 removes detail again while encoding. If you still have a lossless original such as WAV or FLAC, convert that instead, so the sound goes through only one lossy encoder."
  - q: "Does it keep stereo?"
    a: "Yes, in our test. A 44.1 kHz stereo OGG became a stereo MP3 of the same length, 10 137 bytes in Chromium, Firefox and WebKit alike. There is no setting that mixes it down to mono."
factRefs: [lossy, quality, metadata, path, download, offline, limits.0, limits.2, extra.0]
---
OGG to MP3 trades the open Vorbis codec for the format nearly every device plays. FFmpeg decodes the Vorbis sound and encodes it with LAME at variable bit rate, quality 2, which averages around 190 kbps. Since both codecs are lossy, this is a second generation of loss.

Tags need one extra step with OGG. Vorbis comments sit on the audio stream rather than on the file as a whole, so Convy copies them from the stream into the MP3's ID3 tags. Our tagged OGG kept its title and artist this way, the same as FLAC, M4A or MOV input.

Everything else stayed as it was in our run: two channels and the same duration, with a 10 137-byte MP3 in Chromium, Firefox and WebKit alike. The interface has no bit-rate or quality setting for this conversion.
