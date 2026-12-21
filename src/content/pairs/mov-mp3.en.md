---
draft: false
intro: "An iPhone video of a concert, a talk recorded on a camera or a screen recording from a Mac is a MOV, and sometimes only the sound matters. Choose your MOV files and Convy keeps the audio track as an MP3 on this device and drops the picture."
metaHook: "the sound track only, around 190 kbps, title and artist as ID3 tags"
steps:
  - "Choose your MOV videos, or drop them on the page."
  - "MP3 is already selected as the target."
  - "Press Convert, then save the MP3 files."
limits:
  - "The estimate counts only the MP3: above 1 GB (500 MB on iPhone and iPad) it is refused, about 11.7 hours of sound, however large the video is."
  - "Each conversion is stopped after 120 seconds plus 2 seconds per MB of the MOV, so very large videos can hit the time limit."
faq:
  - q: "Is the video kept anywhere?"
    a: "No. The conversion reads only the audio track and writes an MP3; the picture is left out completely. Your MOV stays as it was on your device, so keep it if you may need the video later."
  - q: "Are the title and artist kept?"
    a: "Yes, when the MOV has them. Our tagged MOV gave an MP3 with title and artist as ID3 tags in Chromium, Firefox and WebKit. The MP3 also receives the QuickTime brand tags and an encoder tag from the conversion."
  - q: "Does it work with iPhone videos?"
    a: "Our tests used short synthetic MOV files with AAC sound, not real iPhone recordings. The audio in iPhone videos is normally AAC too, but files with several audio tracks or spatial audio were not tested."
factRefs: [lossy, quality, metadata, path, download, offline, limits.0, limits.2, extra.0, extra.1]
---
For this job only the sound track matters. FFmpeg reads the MOV, ignores the video stream and encodes the audio with LAME at variable bit rate, quality 2, around 190 kbps on average. The AAC sound inside a MOV is already lossy, so this is a second lossy step.

Because the picture is not decoded at all, the work is mostly audio: our two-second test MOV turned into a 10 821-byte MP3, 0.02 seconds longer, the same size in Chromium, Firefox and WebKit. The size estimate is based on the MP3 alone, not on the size of the video. Once the engine is saved on this device, the conversion also works without a connection while the page stays open.

Tags travel: the title and artist of our tagged MOV became ID3 tags. The MP3 also picks up QuickTime brand tags and an encoder tag from the conversion. Cover art and the picture itself stay behind.
