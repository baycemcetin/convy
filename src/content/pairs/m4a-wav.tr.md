---
draft: false
intro: "Ses notları, iPhone kayıtları ve Apple'dan alınan müzikler M4A'dır; birçok kurgu programı, örnekleyici ve yayın aracı ise WAV ister. M4A dosyalarını seç, Convy her birini bu cihazda sıkıştırılmamış 16 bit bir WAV olarak yazsın."
metaHook: "sıkıştırılmamış 16 bit PCM, örnekleme hızı korunur, başlık ve sanatçı taşınır"
steps:
  - "M4A kayıtlarını seç ya da sayfaya bırak."
  - "Hedefte WAV zaten seçili gelir."
  - "Dönüştür'e bas, ardından WAV dosyalarını kaydet."
limits:
  - "Çıktının boyutu başlamadan tahmin edilir; 1 GB'ı (iPhone ve iPad'de 500 MB'ı) geçerse reddedilir. WAV için bu, yaklaşık 1,6 saatlik sese denk gelir."
  - "İlk dönüşümde ses ve video motoru bir kez iner (yaklaşık 10 MB) ve bu cihazda saklanır."
faq:
  - q: "WAV, M4A'dan daha iyi mi duyulur?"
    a: "Hayır. M4A çoğunlukla kayıplı bir kodek olan AAC taşır; dosya yapılırken AAC'nin attığı kısım geri gelmez. WAV, açılmış sesi ek kayıp olmadan saklar, kurgu ve mastering araçlarının beklediği de budur, ama kalitenin tavanı M4A'nınki olarak kalır."
  - q: "WAV neden bu kadar büyük?"
    a: "Çünkü artık hiçbir şey sıkıştırılmıyor. CD kalitesinde stereo WAV dakikada yaklaşık 10,6 MB tutar. Denememizde 44,1 kHz'lik iki saniyelik mono bir kayıt 178 308 baytlık bir WAV oldu, geldiği M4A'nın birkaç katı."
  - q: "Başlık ve sanatçı korunuyor mu?"
    a: "Denememizde korundu. Etiketli bir M4A; Chromium, Firefox ve WebKit'te başlığı, sanatçıyı ve albümü RIFF INFO etiketi olarak taşıyan bir WAV verdi. Kapak resmi aktarılmaz, çünkü WAV'da resim için yer yoktur."
factRefs: [lossy, quality, metadata, path, download, offline, limits.0, limits.2, extra.0, extra.1]
---
Bu dönüşüm sıkıştırılmış bir formattan sıkıştırılmamış bir formata gider, yani kendi başına kayıp eklemez. FFmpeg, M4A'nın içindeki AAC sesini açar ve neredeyse her ses programının okuduğu düz örnek biçimi olan 16 bit PCM olarak yazar.

Örnekleme hızı ve kanal sayısı kaynaktan kopyalanır: 44,1 kHz mono bir ses notu 44,1 kHz mono kalır. Hızı değiştirmek ya da bit derinliğini seçmek için bir ayar yok.

Etiketler de gelir. Etiketli bir M4A'daki başlık, sanatçı ve albüm denediğimiz üç tarayıcıda da WAV'a INFO etiketi olarak geçti; kapak resmi geride kalır. Her tarayıcıda aynı motor çalışır; örneğimiz her yerde aynı boyutta çıktı, iki saniyelik klip için 178 308 bayt. Büyük dosyalara hazır ol: uzun bir kayıt WAV'da M4A'sının on katına çıkabilir. Kalite ayarı da yok; her dönüşüm aynı sabit yoldan geçer.
