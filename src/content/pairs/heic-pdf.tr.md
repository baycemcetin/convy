---
draft: false
intro: "iPhone fotoğrafları HEIC'tir; bazı formlar ve kurumlar ise PDF ister. HEIC fotoğraflarını seç, Convy bu cihazda hepsini tek PDF'ye koysun, her fotoğrafa bir sayfa. Pikseller yeni bir kayıp olmadan girdiği için PDF fotoğraftan çok daha büyük olur; göndermeden önce boyutuna bak."
metaHook: "her sayfaya bir fotoğraf, çözülmüş görüntüden kayıpsız, konum silinir"
steps:
  - "HEIC fotoğraflarını seç ya da sayfaya bırak."
  - "Hedefte PDF zaten seçili gelir."
  - "Dönüştür'e bas, ardından kaydet. Birden çok fotoğraf, belirlediğin sayfa sırasıyla tek PDF olur; Ayrı PDF'ler seçeneğiyle her fotoğraf kendi dosyası olur."
limits:
  - "Tek PDF seçiliyken okunamayan bir fotoğraf bütün PDF'yi durdurur; Convy o sayfayı adıyla gösterir; Bu sayfa olmadan dönüştür'e basarsan PDF kalanlardan yapılır."
  - "250 megapikselin (iPhone ve iPad'de 100'ün) üstündeki görseller dönüştürmeden önce reddedilir."
faq:
  - q: "Birkaç fotoğrafı tek PDF'ye koyabilir miyim?"
    a: "Evet. İki ya da daha çok fotoğrafta Tek PDF seçili gelir ve her fotoğraf bir sayfa olur; sırayı Sayfa sırası listesinde belirlersin. Boyutlar toplanır: büyük HEIC fotoğraflardan yapılan PDF de büyük olur. Her fotoğraf ayrı dosya olsun dersen Ayrı PDF'ler seçeneğini kullan."
  - q: "Konumum siliniyor mu?"
    a: "Evet. GPS koordinatları dahil EXIF verisi, resim PDF'ye girmeden önce silinir. Test fotoğrafımız GPS'li EXIF ve Display P3 profili taşıyordu; PDF renk profilini korudu ve üç tarayıcıda da hiç EXIF ya da GPS verisi içermedi."
  - q: "PDF neden HEIC'ten çok daha büyük?"
    a: "Çünkü çözülmüş pikseller PDF'ye yeni bir kayıp olmadan girer, HEIC ise çok sıkı bir formattır. Denememizde 345 KB'lık 12 megapiksellik bir HEIC 26,0 MB'lık bir PDF oldu; 15 megapiksellik bir HEIC ise 37,4 MB tuttu. Form bir boyut sınırı koyuyorsa PDF'yi göndermeden önce ona göre kontrol et."
  - q: "Sayfa ne büyüklükte?"
    a: "Sayfa, fotoğrafın piksellerinden 150 dpi ile ölçülür. 1280'e 720 örneğimiz yaklaşık 21,7'ye 12,2 santimetrelik bir sayfa oldu. 4080'e 3072 piksellik, 12 megapiksellik bir fotoğraf yaklaşık 69'a 52 santimetrelik bir sayfa verir; yazdırırken sayfaya sığdır seç."
factRefs: [lossy, quality, metadata, path, download, offline, limits.0, extra.0, extra.1, extra.2]
---
HEIC bir PDF'ye olduğu gibi giremez; görsel motoru önce onu çözer, döndürmeyi uygular, EXIF'i ve konumu siler, pikselleri PDF'ye kayıpsız Flate sıkıştırmasıyla 8 bit RGB olarak yazar. Bu adımda başka bir şey kaybolmaz; HEIC'in zaten yaptığı kayıp kalır.

ICC renk profili PDF'nin renk uzayı olarak girer; iPhone'un geniş renk aralığı atılmaz, tarif edilir. EXIF, GPS ve Display P3 taşıyan fotoğrafla yaptığımız denemede PDF profili tuttu, hiç EXIF ya da GPS verisi taşımadı.

Sayfa boyutu 150 dpi ile piksellerden gelir: 1280'e 720 örnek 614,4'e 345,6 puntoluk, 157 085 baytlık bir sayfa oldu; Chromium, Firefox ve WebKit'te aynı. Büyük fotoğraf büyük dosya demektir: denememizde 345 KB'lık 12 megapiksellik bir HEIC 26,0 MB'lık bir PDF verdi, 15 megapiksellik bir HEIC ise 37,4 MB ve 81'e 54 santimetrelik bir sayfa. Birkaç fotoğraf tek PDF'nin sayfaları olur, her sayfa kendi fotoğrafının boyutunda; istersen her fotoğraf tek sayfalık ayrı bir PDF olarak da çıkar. Görsel motoru ilk dönüşümde bir kez iner ve bundan sonra bu cihazda saklanır.
