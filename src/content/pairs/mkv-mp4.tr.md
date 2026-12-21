---
draft: false
intro: "MKV olarak kaydedilmiş bir OBS kaydı ya da indirilmiş bir video bilgisayarda oynar ama telefonlar, televizyonlar, kurgu ve paylaşım uygulamaları çoğu zaman reddeder. MKV dosyalarını seç, Convy bu cihazda her birini H.264 ve AAC'li bir MP4 olarak yeniden kodlasın."
metaHook: "H.264 + AAC olarak yeniden kodlanır, başlık korunur, WebCodecs ya da FFmpeg ile"
steps:
  - "MKV videolarını seç ya da sayfaya bırak."
  - "Hedefte MP4 zaten seçili gelir."
  - "Dönüştür'e bas, ardından MP4 dosyalarını kaydet."
limits:
  - "FFmpeg yolunda çıktı önce tahmin edilir; 1 GB'ı (iPhone ve iPad'de 500 MB'ı) geçerse reddedilir, iş 120 saniye ve giriş dosyasının her MB'ı için 2 saniye dolunca durur."
faq:
  - q: "Video kopyalanıyor mu, yeniden mi kodlanıyor?"
    a: "Yeniden kodlanıyor. MKV zaten H.264 taşısa bile Convy akışı kopyalamaz: video yeniden H.264, ses AAC olarak kodlanır. Bu biraz zaman ve biraz kalite götürür; karşılığında telefonların ve kurgu programlarının kabul ettiği bir MP4 alırsın."
  - q: "MKV'mi hangi motor dönüştürür?"
    a: "Tarayıcıya ve dosyaya bağlı. Tarayıcı izleri açabiliyor ve o boyutta H.264 ile AAC kodlayabiliyorsa WebCodecs yapar; yoksa FFmpeg yapar. Etiketsiz 320'ye 240 test dosyamız Chromium, Firefox ve WebKit'te FFmpeg'den geçti."
  - q: "Başlık korunuyor mu?"
    a: "Denememizde korundu: MKV'nin başlık etiketi MP4'ün başlığı oldu. Konum, kamera markası ve kayıt tarihi yalnız MOV girişiyle ölçüldü; orada konum ve marka düşüyordu, tarih ise yola göre değişiyordu."
factRefs: [lossy, quality, metadata, path, download, offline, limits.0, limits.1, limits.2, extra.0, extra.1]
---
MKV'den MP4'e geçiş kapsayıcıyı değiştirir; Convy'de içerik de yeniden kodlanır: video H.264'e, ses AAC'ye. MKV zaten H.264 içerse bile akış kopyalanmaz; küçük bir kalite kaybı ve kabaca videoyu kodlamak kadar süren bir dönüşüm bekle.

Motor dosya başına seçilir. Tarayıcının WebCodecs'i izleri açıp o boyutta kodlayabiliyorsa işi sayfanın içinde Mediabunny yapar; yoksa WebAssembly'deki FFmpeg devralır. Renklerin doğru kalması için 720 satırın altındaki etiketsiz video her zaman FFmpeg'e gider; 320'ye 240 örneğimizin Chromium, Firefox ve WebKit'te FFmpeg kullanmasının sebebi bu. Her birinde 45 365 baytlık, 0,02 saniye daha uzun bir MP4 çıktı.

Denememizde MKV'nin başlık etiketi MP4'e ulaştı. Konum, kamera markası ve kayıt tarihi yalnız MOV girişiyle ölçüldü; MOV'da konum ve marka düşüyor, Mediabunny yolu tarih yerine dönüşüm anını yazıyordu. Mediabunny yolunda büyük çıktılar belleğe değil cihaz depolamasına akar; FFmpeg yolunun ise kendi 1 GB sınırı vardır.
