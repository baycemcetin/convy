---
draft: false
intro: "Bir web sitesi için favicon.ico, Windows kısayolu ya da masaüstü uygulaması için bir simge: Windows ve tarayıcılar hâlâ ICO dosyası arar. Bir PNG seç, Convy onu bu cihazda kenarı en fazla 256 piksel olan tek görüntülü bir ICO'ya çevirsin."
metaHook: "kenarı en fazla 256 piksel tek görüntülü simge, en-boy oranı korunur"
steps:
  - "PNG görselini seç ya da sayfaya bırak."
  - "Hedefte ICO zaten seçili gelir."
  - "Dönüştür'e bas, ardından ICO dosyasını kaydet."
limits:
  - "ICO tek bir görüntü taşır; 16, 32 ve 48 piksellik sürümleri tek dosyada toplayan setler yapılmaz."
  - "250 megapikselin (iPhone ve iPad'de 100'ün) üstündeki görseller dönüştürmeden önce reddedilir."
faq:
  - q: "ICO'nun içinde hangi boyutlar var?"
    a: "Tek bir boyut. 256 pikselden büyük bir PNG, oranları korunarak en uzun kenarı 256 olacak şekilde küçültülür: 4080'e 3072, 256'ya 193; 1280'e 720, 256'ya 144 oldu. Küçük PNG'ler boyutunu korur. Çok boyutlu simge sunulmuyor."
  - q: "PNG'm kare olmalı mı?"
    a: "Simge için evet. Convy kırpmak ya da boşluk eklemek yerine en-boy oranını korur; geniş bir PNG geniş bir simge verir, Windows ve tarayıcılar bunu basık ya da boşluklu gösterebilir. En temiz sonuç için görseli önce kare kırp."
  - q: "ICO neden PNG'den büyük?"
    a: "Simge ICO'nun içinde sıkıştırılmamış bir bitmap olarak saklanır. Denememizde 256'ya 144 simge 152 126 bayt tuttu. Favicon için 32 ya da 48 piksel gibi küçük, kare bir PNG'den başlarsan dosya küçük kalır."
factRefs: [lossy, quality, metadata, transparency, path, download, offline, limits.0, extra.0]
---
Convy'nin yaptığı ICO tek bir resim taşır. Görsel motoru PNG'yi okur, varsa döndürmeyi uygular, eXIf, XMP ve metin yorumları gibi metaveriyi siler ve ICO'yu yazar. PNG'nin en uzun kenarı 256 pikselden büyükse oranları korunarak 256'ya küçültülür; daha küçük görseller boyutunda bırakılır.

Oranlar kareye zorlanmaz. 1280'e 720 test PNG'miz 256'ya 144 bir simge, 4080'e 3072 fotoğraf ise 256'ya 193 bir simge oldu. Favicon ya da kısayol simgesi yapacaksan görseli önce kare olarak kırp.

İçerideki resim PNG olarak değil, sıkıştırılmadan saklanır; 256'ya 144 simgenin 152 126 bayt tutmasının sebebi bu. Saydamlık korunur: denememizde yarı saydam ve tamamen saydam pikseller 32 bitlik ICO'ya aynen geçti. Chromium, Firefox ve WebKit aynı boyutu üretti. Görsel motoru ilk seferde bir kez iner ve bu cihazda saklanır; her tarayıcıda aynı motor çalışır.
