---
draft: false
intro: "Kayıpsız bir FLAC arşivi telefon, araçtaki USB bellek ya da koşu saati için fazla büyüktür. FLAC dosyalarını seç, Convy her birini bu cihazda, 190 kbps civarında değişken bit hızlı bir MP3 olarak kodlasın; başlık ve sanatçı korunur."
metaHook: "kayıpsızdan tek kayıplı adım, yaklaşık 190 kbps, etiketler taşınır"
steps:
  - "FLAC dosyalarını seç ya da sayfaya bırak."
  - "Hedefte MP3 zaten seçili gelir."
  - "Dönüştür'e bas, ardından MP3 dosyalarını kaydet."
limits:
  - "Çıktının boyutu başlamadan tahmin edilir; 1 GB'ı (iPhone ve iPad'de 500 MB'ı) geçerse reddedilir, yaklaşık 11,7 saatlik MP3."
  - "İlk dönüşümde ses ve video motoru bir kez iner (yaklaşık 10 MB) ve bu cihazda saklanır."
faq:
  - q: "Albüm etiketleri korunuyor mu?"
    a: "Denememizde başlık ve sanatçı korundu: etiketli bir FLAC; Chromium, Firefox ve WebKit'te ikisini de ID3 etiketi olarak taşıyan, ayrıca bir kodlayıcı etiketi olan bir MP3 verdi. Gömülü kapak resmi aktarılmaz; gerekiyorsa resmi müzik uygulamanda yeniden ekle."
  - q: "FLAC'ı sonra silmeli miyim?"
    a: "Sakla. MP3 azaltılmış bir kopyadır, yeniden kayıpsız sese çevrilemez. İleride başka bir format ya da daha yüksek bit hızı istersen başlangıç noktası olarak FLAC'a ihtiyacın olacak."
  - q: "320 kbps seçebilir miyim?"
    a: "Hayır. Kodlayıcı LAME'in değişken modunu 2 kalitesinde çalıştırır; ortalaması 190 kbps civarındadır ve yoğun bölümlere daha çok bit verir. Arayüzde sabit bit hızı seçeneği ya da kalite düğmesi yok."
factRefs: [lossy, quality, metadata, path, download, offline, limits.0, limits.2, extra.0, extra.1]
---
FLAC, bir MP3 için olabilecek en iyi kaynaktır: asıl sesin tamamını taşır; kodlayıcı her şeyden yola çıkar ve kayıp tam bir kez yaşanır. FFmpeg FLAC'ı açar ve LAME ile değişken bit hızında, 2 kalitesinde kodlar; ortalama 190 kbps civarıdır.

Etiketler de gelir. Etiketli FLAC'ımızdaki başlık ve sanatçı üç tarayıcıda da MP3'e ID3 etiketi olarak geçti, yanına bir kodlayıcı etiketi eklendi. Gömülü kapak resmi gelmez, çünkü dönüşüm resim akışlarını atar.

Boyut düşüşü büyüktür. FLAC kabaca bir WAV'ın yarısıdır, bu hızda bir MP3 ise FLAC'ın küçük bir kesri; iki saniyelik örneğimiz Chromium, Firefox ve WebKit'te aynı uzunlukta 10 543 baytlık bir MP3 oldu. Cihazların için bir kopya çevir, FLAC arşivini sakla. Dönüşüm her tarayıcıda aynı FFmpeg motoruyla yapılır; arayüzde kalite ya da bit hızı ayarı yoktur, ayar kodda sabittir.
