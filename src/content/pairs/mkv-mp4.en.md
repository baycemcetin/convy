---
draft: false
intro: "An OBS recording or a downloaded video in MKV plays on a computer but is often refused by phones, TVs and editing or sharing apps. Choose your MKV files and Convy re-encodes each one as an H.264 and AAC MP4 on this device."
metaHook: "re-encoded to H.264 + AAC, title kept, on WebCodecs or FFmpeg"
steps:
  - "Choose your MKV videos, or drop them on the page."
  - "MP4 is already selected as the target."
  - "Press Convert, then save the MP4 files."
limits:
  - "On the FFmpeg path the output is estimated first and refused above 1 GB (500 MB on iPhone and iPad), and the job stops after 120 s plus 2 s per input MB."
faq:
  - q: "Is the video copied or re-encoded?"
    a: "Re-encoded. Even when the MKV already holds H.264, Convy does not copy the stream: the video is encoded again as H.264 and the sound as AAC. That costs some time and a little quality, and gives an MP4 that phones and editors accept."
  - q: "Which engine converts my MKV?"
    a: "It depends on the browser and the file. If the browser can decode the tracks and encode H.264 and AAC at that size, WebCodecs does it; otherwise FFmpeg does. Our untagged 320 by 240 test file went through FFmpeg in Chromium, Firefox and WebKit."
  - q: "Is the title kept?"
    a: "Yes, in our test: the MKV's title tag became the MP4's title. Location, camera make and recording date were measured only with MOV input, where location and make were dropped."
factRefs: [lossy, quality, metadata, path, download, offline, limits.0, limits.1, limits.2, extra.0, extra.1]
---
MKV to MP4 changes the container and, in Convy, also re-encodes the content: video to H.264 and sound to AAC. There is no stream copy, even when the MKV already contains H.264, so expect a small quality loss and a conversion that takes about as long as encoding the video.

The engine is chosen per file. Where the browser's WebCodecs can decode the tracks and encode at that size, Mediabunny does the work inside the page; otherwise FFmpeg in WebAssembly takes over. Untagged video below 720 lines always goes to FFmpeg so the colours stay right, which is why our 320 by 240 sample used FFmpeg in Chromium, Firefox and WebKit, giving a 45 365-byte MP4 in each, 0.02 seconds longer.

The MKV's title tag reached the MP4 in our run.
