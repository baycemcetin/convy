---
draft: false
intro: "Old camcorder clips, DivX films and family videos from the 2000s are often AVI files, and many phones and browsers today do not open them. Choose your AVI files and Convy re-encodes each one as an H.264 and AAC MP4 on this device."
metaHook: "old DivX and Xvid clips re-encoded to H.264 + AAC with FFmpeg"
steps:
  - "Choose your AVI videos, or drop them on the page."
  - "MP4 is already selected as the target."
  - "Press Convert, then save the MP4 files."
limits:
  - "The output is estimated before starting and refused above 1 GB (500 MB on iPhone and iPad), about 51 minutes at the 2600 kbps the estimate uses."
  - "Each conversion stops after 120 seconds plus 2 seconds per MB of the AVI."
faq:
  - q: "Why does AVI always use FFmpeg?"
    a: "The in-browser path (Mediabunny with WebCodecs) does not read the AVI container at all, so every AVI goes to FFmpeg in WebAssembly, in every browser. The audio and video engine is downloaded once, about 10 MB, and kept on this device."
  - q: "Will an old Xvid video play afterwards?"
    a: "Our test AVI held MPEG-4 Part 2 video, the codec of DivX and Xvid, with MP3 sound. It became an H.264 and AAC MP4 of the same length in Chromium, Firefox and WebKit. Other old codecs inside AVI were not tested."
  - q: "Are dates and tags kept?"
    a: "We could not check this: our AVI fixture carried no tags, so we have no measurement of metadata from AVI input. Note any date you care about before converting, and keep the original file."
factRefs: [lossy, quality, path, download, offline, limits.0, limits.1, limits.2, extra.0]
---
AVI is the one container in this group that the browser-native path cannot open. Mediabunny, which Convy uses when WebCodecs can do the job, has no AVI reader, so the work always goes to FFmpeg in WebAssembly. That also means an engine download the first time, about 10 MB, kept on the device afterwards.

The content is re-encoded: whatever the AVI holds becomes H.264 video with AAC sound in an MP4. Our test file, MPEG-4 Part 2 video with MP3 sound, the usual DivX or Xvid combination, gave a 49 815-byte MP4 of unchanged length in Chromium, Firefox and WebKit.

The size limit is an estimate before starting: at the 2600 kbps used for MP4 output, 1 GB is about 51 minutes.
