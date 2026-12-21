---
draft: false
intro: "Bazı araçlar yalnız WAV kabul eder: bir DJ kontrolcüsü, bir örnekleyici, bir video kurgu programı ya da bekleme müziği çalan bir santral. MP3 dosyalarını seç, Convy her birini bu cihazda, MP3'ün kendi örnekleme hızıyla sıkıştırılmamış 16 bit bir WAV'a açsın."
metaHook: "MP3'ün kendi örnekleme hızı ve kanal sayısıyla 16 bit PCM"
steps:
  - "MP3 dosyalarını seç ya da sayfaya bırak."
  - "Hedefte WAV zaten seçili gelir."
  - "Dönüştür'e bas, ardından WAV dosyalarını kaydet."
limits:
  - "Çıktının boyutu başlamadan tahmin edilir; 1 GB'ı (iPhone ve iPad'de 500 MB'ı) geçerse reddedilir. WAV için bu yaklaşık 1,6 saatlik sestir."
  - "İlk dönüşümde ses ve video motoru bir kez iner (yaklaşık 10 MB) ve bu cihazda saklanır."
faq:
  - q: "MP3'ü WAV'a çevirmek kaliteyi artırır mı?"
    a: "Hayır. MP3 yapılırken kodlayıcı sesin bir kısmını attı; açmak bunu geri getirmez. WAV aynı sesin sıkıştırılmadan saklanmış hâlidir: daha büyük, bazı programlar için okuması daha kolay ve tam olarak MP3 kadar iyi."
  - q: "WAV hangi örnekleme hızını alır?"
    a: "MP3'ünkini. Test MP3'ümüz 22,05 kHz monoydu; WAV da 22,05 kHz mono ve örnek başına 16 bit çıktı. Arayüzde 44,1 ya da 48 kHz'e çevirme seçeneği yok."
  - q: "Süre değişiyor mu?"
    a: "Denememizde değişmedi. İki saniyelik MP3; Chromium, Firefox ve WebKit'te tam olarak aynı süreli bir WAV oldu. Her dönüşüm 120 saniye ve MP3'ün her MB'ı için 2 saniye dolunca durdurulur, sıradan bir şarkı bu sınıra yaklaşmaz."
factRefs: [lossy, quality, path, download, offline, limits.0, limits.1, limits.2, extra.0, extra.1, extra.2]
---
MP3'ten WAV'a dönüşüm, çoğu ses dönüşümünün tersine gider: küçük ve kayıplı bir dosyadan büyük ve sıkıştırılmamış bir dosyaya. FFmpeg MP3'ü açar ve düz 16 bit PCM yazar. Bu adım yeni bir kayıp eklemez ama MP3 kodlayıcısının attığını da geri getiremez; WAV tam olarak MP3 gibi duyulur.

Örnekleme hızı ve kanal sayısı değiştirilmez, kopyalanır. Denememizde 22,05 kHz mono bir MP3, 88 278 baytlık ve süresi aynı 22,05 kHz mono bir WAV oldu; Chromium, Firefox ve WebKit'te boyut aynıydı.

Asıl hesaba katılacak şey boyut artışı. CD kalitesinde stereo WAV dakikada yaklaşık 10,6 MB ister, sıradan bir MP3'ün kat kat fazlası. Yalnızca karşı tarafın gerçekten WAV istediği dosyaları çevir, küçük kopya olarak MP3'ü sakla. Dönüşüm her tarayıcıda aynı FFmpeg motoruyla, tarayıcının kendi ses araçları kullanılmadan yapılır. Motor ilk seferde bir kez iner ve bu cihazda saklanır.
