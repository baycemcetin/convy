---
draft: false
intro: "Game engines, open-source apps and some web audio players prefer OGG Vorbis over MP3. Choose your MP3 files and Convy re-encodes each one as OGG Vorbis at a fixed quality level on this device, keeping the sample rate and channels."
metaHook: "Vorbis at fixed quality 5, sample rate and channels kept"
steps:
  - "Choose your MP3 files, or drop them on the page."
  - "OGG is already selected as the target."
  - "Press Convert, then save the OGG files."
limits:
  - "The output is estimated before starting and refused above 1 GB (500 MB on iPhone and iPad); the OGG estimate allows about 13.9 hours."
  - "The first conversion downloads the audio and video engine once, about 10 MB, and keeps it on this device."
faq:
  - q: "Is OGG smaller than MP3?"
    a: "It depends on the source, and there is no bit-rate setting to force it. Vorbis quality 5 aims at a quality level, so the rate follows the sound: our 22.05 kHz mono test MP3 became an OGG at about 26 kbps. Another recording will land at another rate."
  - q: "Do I lose quality?"
    a: "A little, yes. MP3 and Vorbis are both lossy, so this is a second lossy step on sound that was already reduced once. If you still have the original WAV or FLAC, convert that to OGG instead: then the sound is encoded only once."
  - q: "Which programs need OGG?"
    a: "Game engines such as Unity and Godot load OGG Vorbis directly, and so do many web games. Support in music players, phones and car stereos varies, so check yours first and keep the MP3 for devices that do not read OGG."
factRefs: [lossy, quality, path, download, offline, limits.0, limits.2, extra.0, extra.1]
---
Both formats here are lossy. FFmpeg first decodes the MP3, then encodes the sound again with libvorbis at quality 5. That makes two lossy generations in a row, so start from a WAV or FLAC when you have one.

Vorbis quality is a target, not a bit rate. The encoder spends as many bits as the sound needs at that level, which is why our 22.05 kHz mono sample came out at only about 26 kbps. Sample rate and channel count are carried over unchanged.

The conversion ran in Chromium, Firefox and WebKit on the same FFmpeg engine and gave a 6 549-byte OGG of unchanged length in each. There is no quality control in the interface; the setting is fixed in the code. Once the engine is saved on this device, the conversion also works without a connection while the page stays open.
