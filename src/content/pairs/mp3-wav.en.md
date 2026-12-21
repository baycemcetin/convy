---
draft: false
intro: "Some tools only take WAV: a DJ controller, a sampler, a video editor or a phone system that plays hold music. Choose your MP3 files and Convy decodes each one into an uncompressed 16-bit WAV on this device, at the MP3's own sample rate."
metaHook: "16-bit PCM at the MP3's own sample rate and channel count"
steps:
  - "Choose your MP3 files, or drop them on the page."
  - "WAV is already selected as the target."
  - "Press Convert, then save the WAV files."
limits:
  - "The output is estimated before starting and refused above 1 GB (500 MB on iPhone and iPad), which for WAV is about 1.6 hours of audio."
  - "The first conversion downloads the audio and video engine once, about 10 MB, and keeps it on this device."
faq:
  - q: "Does converting MP3 to WAV improve the quality?"
    a: "No. The MP3 encoder threw away part of the sound when the MP3 was made, and decoding cannot restore it. The WAV is the same sound stored without compression: bigger, easier for some programs to read, and exactly as good as the MP3."
  - q: "Which sample rate does the WAV get?"
    a: "The MP3's own. Our test MP3 was 22.05 kHz mono and the WAV came out 22.05 kHz mono, 16 bits per sample. There is no option to resample to 44.1 or 48 kHz in the interface."
  - q: "Does the length change?"
    a: "Not in our test. The two-second MP3 became a WAV of exactly the same duration in Chromium, Firefox and WebKit. Each conversion is stopped after 120 seconds plus two seconds per MB of the MP3, which a normal song does not come near."
factRefs: [lossy, quality, path, download, offline, limits.0, limits.1, limits.2, extra.0, extra.1, extra.2]
---
MP3 to WAV runs in the opposite direction to most audio conversions: from a small lossy file to a large uncompressed one. FFmpeg decodes the MP3 and writes plain 16-bit PCM. That step loses nothing more, but it cannot bring back what the MP3 encoder removed, so the WAV sounds exactly like the MP3.

The sample rate and channel count are copied, not changed. In our run a 22.05 kHz mono MP3 became a 22.05 kHz mono WAV of 88 278 bytes and identical length, the same size in Chromium, Firefox and WebKit.

The size jump is the thing to plan for. CD-quality stereo WAV needs about 10.6 MB a minute, many times a typical MP3. Convert only what the receiving tool really needs as WAV, and keep the MP3 as the compact copy.
