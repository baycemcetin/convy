---
draft: false
intro: "Voice memos, iPhone recordings and music bought from Apple are M4A files, and many editors, samplers and broadcast tools want WAV instead. Choose your M4A files and Convy writes each one as an uncompressed 16-bit WAV on this device."
metaHook: "uncompressed 16-bit PCM, sample rate kept, title and artist carried"
steps:
  - "Choose your M4A recordings, or drop them on the page."
  - "WAV is already selected as the target."
  - "Press Convert, then save the WAV files."
limits:
  - "The output is estimated before starting and refused above 1 GB (500 MB on iPhone and iPad); for WAV that is about 1.6 hours of audio."
  - "The first conversion downloads the audio and video engine once, about 10 MB, and keeps it on this device."
faq:
  - q: "Will the WAV sound better than the M4A?"
    a: "No. M4A usually holds AAC, a lossy codec, and what AAC removed when the file was made does not come back. The WAV stores the decoded sound without further loss, which is what editing and mastering tools expect, but the quality ceiling stays that of the M4A."
  - q: "Why is the WAV so much bigger?"
    a: "Because nothing is compressed any more. CD-quality stereo WAV takes about 10.6 MB per minute. In our test a two-second mono recording at 44.1 kHz became a 178 308-byte WAV, several times the size of the M4A it came from."
  - q: "Are the title and artist kept?"
    a: "Yes, in our test. A tagged M4A gave a WAV with title, artist and album as RIFF INFO tags, in Chromium, Firefox and WebKit. Cover art is not carried, because WAV has no place for a picture."
factRefs: [lossy, quality, metadata, path, download, offline, limits.0, limits.2, extra.0, extra.1]
---
This conversion goes from a compressed format to an uncompressed one, so it adds no loss of its own. FFmpeg decodes the AAC sound inside the M4A and writes it as 16-bit PCM, the plain sample format nearly every audio program reads.

The sample rate and the number of channels are copied from the source: a 44.1 kHz mono voice memo stays 44.1 kHz mono. There is no setting to resample or to change the bit depth.

Tags travel. Title, artist and album from a tagged M4A ended up in the WAV as INFO tags in all three browsers we tested; the cover picture is left behind. The same engine runs in every browser, and our sample came out at the same size everywhere, 178 308 bytes for a two-second clip. Plan for the space: in WAV, a long recording takes several times the room of its M4A.
