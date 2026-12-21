---
draft: false
intro: "Eski kamera klipleri, DivX filmler ve 2000'lerden aile videoları çoğu zaman bugünün telefonlarının ve tarayıcılarının açmadığı AVI dosyalarıdır. AVI dosyalarını seç, Convy bu cihazda her birini H.264 ve AAC'li bir MP4 olarak yeniden kodlasın."
metaHook: "eski DivX ve Xvid klipleri FFmpeg ile H.264 + AAC'ye yeniden kodlanır"
steps:
  - "AVI videolarını seç ya da sayfaya bırak."
  - "Hedefte MP4 zaten seçili gelir."
  - "Dönüştür'e bas, ardından MP4 dosyalarını kaydet."
limits:
  - "Çıktı başlamadan tahmin edilir; 1 GB'ı (iPhone ve iPad'de 500 MB'ı) geçerse reddedilir. Tahminin kullandığı 2600 kbps'de bu yaklaşık 51 dakikadır."
  - "Her dönüşüm 120 saniye ve AVI'nin her MB'ı için 2 saniye dolunca durur."
faq:
  - q: "AVI neden hep FFmpeg kullanıyor?"
    a: "Tarayıcı içindeki hızlı yol (WebCodecs ile Mediabunny) AVI kapsayıcısını hiç okumaz; bu yüzden her AVI, her tarayıcıda WebAssembly'deki FFmpeg'e gider. Ses ve video motoru bir kez iner, yaklaşık 10 MB, ve bu cihazda saklanır."
  - q: "Eski bir Xvid video sonra oynar mı?"
    a: "Test AVI'miz DivX ve Xvid'in kodeği olan MPEG-4 Part 2 video ve MP3 ses taşıyordu. Chromium, Firefox ve WebKit'te aynı uzunlukta H.264 ve AAC'li bir MP4 oldu. AVI içindeki başka eski kodekler sınanmadı."
  - q: "Tarihler ve etiketler korunuyor mu?"
    a: "Bunu kontrol edemedik: AVI test dosyamızda etiket yoktu, yani AVI girişinden metaveriyle ilgili bir ölçümümüz yok. Önemsediğin bir tarih varsa dönüştürmeden önce not al ve asıl dosyayı sakla."
factRefs: [lossy, quality, path, download, offline, limits.0, limits.1, limits.2, extra.0]
---
AVI, bu gruptaki tarayıcı içi yolun açamadığı tek kapsayıcıdır. Convy'nin WebCodecs işi yapabildiğinde kullandığı Mediabunny'de AVI okuyucu yoktur; iş her zaman WebAssembly'deki FFmpeg'e gider. Bu ilk seferde bir motor indirmesi demektir, yaklaşık 10 MB, sonrasında cihazda saklanır.

İçerik yeniden kodlanır: AVI ne taşıyorsa MP4 içinde H.264 video ve AAC ses olur. Test dosyamız, DivX ya da Xvid'in alışılmış birleşimi olan MPEG-4 Part 2 video ve MP3 sesle, Chromium, Firefox ve WebKit'te süresi değişmeyen 49 815 baytlık bir MP4 verdi.

Boyut sınırı başlamadan yapılan bir tahmindir: MP4 çıktısı için kullanılan 2600 kbps'de 1 GB yaklaşık 51 dakikadır. Test dosyamızda etiket olmadığından AVI'den başlık, tarih ya da konumun nasıl geçtiğini ölçmedik; önemli bilgileri dönüştürmeden önce not al. İlk seferden sonra motor cihazda kalır.
