---
draft: false
intro: "iPhone fotoğrafları HEIC'tir; formlar, ev sahipleri ve resmi daireler ise çoğu zaman PDF ister: bir fiş, bir kimlik sayfası ya da masada fotoğraflanmış imzalı bir kâğıt. HEIC fotoğraflarını seç, Convy bu cihazda her birini tek sayfalık bir PDF yapsın."
metaHook: "her sayfaya bir fotoğraf, açılmış görüntüden kayıpsız, konum silinir"
steps:
  - "HEIC fotoğraflarını seç ya da sayfaya bırak."
  - "Hedefte PDF zaten seçili gelir."
  - "Dönüştür'e bas, ardından PDF dosyalarını kaydet."
limits:
  - "Her fotoğraf kendi PDF'i olur; birden çok fotoğraf tek, çok sayfalı bir PDF'te birleştirilmez."
  - "250 megapikselin (iPhone ve iPad'de 100'ün) üstündeki görseller dönüştürmeden önce reddedilir."
faq:
  - q: "Birkaç fotoğrafı tek PDF'e koyabilir miyim?"
    a: "Henüz değil. Her HEIC kendi tek sayfalık PDF'i olur. Tek bir belge gerekiyorsa PDF'leri sonra istediğin bir PDF uygulamasında birleştir. Fotoğrafları Convy içinde tek PDF'te toplamak şu an sunulmuyor."
  - q: "Konumum siliniyor mu?"
    a: "Evet. GPS koordinatları dahil EXIF verisi, resim PDF'e girmeden önce silinir. Test fotoğrafımız GPS'li EXIF ve Display P3 profili taşıyordu; PDF renk profilini korudu ve üç tarayıcıda da hiç EXIF ya da GPS verisi içermedi."
  - q: "Sayfa ne büyüklükte?"
    a: "Sayfa, fotoğrafın piksellerinden 150 dpi ile ölçülür. 1280'e 720 örneğimiz yaklaşık 21,7'ye 12,2 santimetrelik bir sayfa oldu. 12 megapiksellik bir iPhone fotoğrafı yaklaşık 69'a 52 santimetrelik bir sayfa verir; yazdırırken sayfaya sığdır seç."
factRefs: [lossy, quality, metadata, path, download, offline, limits.0, extra.0, extra.1]
---
HEIC bir PDF'e olduğu gibi giremez; görsel motoru önce onu açar, döndürmeyi uygular, EXIF'i ve konumu siler, pikselleri PDF'e kayıpsız Flate sıkıştırmasıyla 8 bit RGB olarak yazar. Bu adımda başka bir şey kaybolmaz; HEIC'in zaten yaptığı kayıp kalır.

ICC renk profili PDF'in renk uzayı olarak girer; iPhone'un geniş renk aralığı atılmaz, tarif edilir. EXIF, GPS ve Display P3 taşıyan fotoğrafla yaptığımız denemede PDF profili tuttu, hiç EXIF ya da GPS verisi taşımadı.

Sayfa boyutu 150 dpi ile piksellerden gelir: 1280'e 720 örnek 614,4'e 345,6 puntoluk, 157 085 baytlık bir sayfa oldu; Chromium, Firefox ve WebKit'te aynı. Her fotoğraf kendi tek sayfalık PDF'i olur; birkaçını tek dosyada birleştirme sunulmuyor. Görsel motoru ilk dönüşümde bir kez iner ve bundan sonra bu cihazda saklanır.
