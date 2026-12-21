---
draft: false
intro: "Bir sözleşmeden alıntı yapmak, bir raporda arama yapmak, belgeyi başka bir araca vermek ya da basit bir cihazda okumak için çoğu zaman yalnız sözcükler yeter. PDF dosyalarını seç, Convy bu cihazda metin katmanını alıp düz bir UTF-8 metin dosyasına yazsın."
metaHook: "metin katmanı UTF-8 olarak, sayfalar arasında bir boş satır"
steps:
  - "PDF dosyalarını seç ya da sayfaya bırak."
  - "Hedefte TXT zaten seçili gelir."
  - "Dönüştür'e bas, ardından TXT dosyalarını kaydet."
limits:
  - "Her sayfası bir resim olan taranmış PDF'lerde çıkarılacak metin yoktur: Convy boş bir dosya kaydetmek yerine bir uyarıyla durur. Metin tanıma (OCR) yok."
  - "Parola korumalı PDF'ler parola mesajıyla durur; parola girme seçeneği yok."
faq:
  - q: "Taranmış bir PDF'de ne olur?"
    a: "Dönüşüm, PDF'de seçilebilir metin olmadığını söyleyen bir uyarıyla durur ve dosyayı PNG'ye ya da JPG'ye çevirmeni önerir. Convy resimdeki metni tanımaz (OCR yok); böylece bir tarama yanlışlıkla boş bir metin dosyasına dönüşmez."
  - q: "Türkçe ve diğer aksanlı harfler korunuyor mu?"
    a: "PDF onları metin olarak saklıyorsa evet. Çıktı UTF-8'dir; ğ, ü, ş, ı, ö, ç ve İ içeren test PDF'miz Chromium, Firefox ve WebKit'te harfi harfine çıktı."
  - q: "Tablolara ve sütunlara ne olur?"
    a: "Metin satırlarına dönüşür. Sözcükler ve PDF'nin kendi satır sonları korunur, sayfalar arasına bir boş satır girer; düzen ise korunmaz. Tablo hücreleri ayrı satırlara düşebilir; sütunlar PDF'nin onları sakladığı sırayı izler."
factRefs: [lossy, quality, metadata, path, download, offline, limits.0, limits.1]
---
PDF'den TXT'ye geçişte yalnız sözcükler kalır. PDF.js her sayfanın metin katmanını okur ve parçaları birleştirir; PDF'nin satır sonu işaretlediği yerde satırı kırar, sayfalar arasında bir boş satır bırakır. Görseller, yazı tipleri, renkler ve sayfa düzeni geride kalır; belgenin başlığı ve yazarı dosyaya yazılmaz.

Sonuç UTF-8 düz metindir. Türkçe ğüşıöçİ harflerini içeren iki sayfalık test PDF'miz, her harfi yerinde 82 baytlık bir metin dosyası oldu; Chromium, Firefox ve WebKit'te aynı.

Yalnız PDF'de metin katmanı varsa çalışır. Taranmış bir belge resimlerden oluşur: denememizde böyle bir dosya boş bir TXT vermek yerine bir uyarıyla durdu, çünkü Convy metin tanıma yapmaz. Parola korumalı PDF'ler parola mesajıyla durur. Bunun için gereken PDF motoru yarım megabayt civarındadır; ilk seferde bir kez iner ve bu cihazda saklanır.
