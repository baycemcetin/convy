---
draft: false
intro: "Bir sözleşmeden alıntı yapmak, bir raporda arama yapmak, belgeyi başka bir araca vermek ya da basit bir cihazda okumak için çoğu zaman yalnız sözcükler yeter. PDF dosyalarını seç, Convy bu cihazda metin katmanını düz bir UTF-8 metin dosyası olarak çıkarsın."
metaHook: "metin katmanı UTF-8 olarak, sayfalar arasında bir boş satır"
steps:
  - "PDF dosyalarını seç ya da sayfaya bırak."
  - "Hedefte TXT zaten seçili gelir."
  - "Dönüştür'e bas, ardından TXT dosyalarını kaydet."
limits:
  - "Her sayfası bir resim olan taranmış PDF'lerde çıkarılacak metin yoktur: Convy boş bir dosya kaydetmek yerine bir mesajla durur. OCR yok."
  - "Parola korumalı PDF'ler parola mesajıyla durur; parola girme sunulmuyor."
faq:
  - q: "Taranmış bir PDF'te ne olur?"
    a: "Dönüşüm, PDF'te seçilebilir metin olmadığını söyleyen mesajla durur ve onu PNG ya da JPG'ye çevirmeyi önerir. Convy resimdeki metni tanımaz (OCR yok); böylece bir tarama yanlışlıkla boş bir metin dosyasına dönüşmez."
  - q: "Türkçe ve diğer aksanlı harfler korunuyor mu?"
    a: "PDF onları metin olarak saklıyorsa evet. Çıktı UTF-8'dir; ğ, ü, ş, ı, ö, ç ve İ içeren test PDF'imiz Chromium, Firefox ve WebKit'te harfi harfine çıktı."
  - q: "Tablolara ve sütunlara ne olur?"
    a: "Metin satırlarına dönüşür. Çıkarma, sözcükleri ve PDF'in kendi satır sonlarını, sayfalar arasında bir boş satırla korur, ama düzeni korumaz. Tablo hücreleri ayrı satırlara düşebilir; sütunlar PDF'in onları sakladığı sırayı izler."
factRefs: [lossy, quality, metadata, path, download, offline, limits.0, limits.1]
---
PDF'ten TXT'ye geçişte yalnız sözcükler kalır. PDF.js her sayfanın metin katmanını okur ve parçaları birleştirir; PDF'in satır sonu işaretlediği yerde satırı kırar, sayfalar arasında bir boş satır bırakır. Görseller, yazı tipleri, renkler ve sayfa düzeni geride kalır; belgenin başlığı ve yazarı dosyaya yazılmaz.

Sonuç UTF-8 düz metindir. Türkçe ğüşıöçİ harflerini içeren iki sayfalık test PDF'imiz, her harfi yerinde 82 baytlık bir metin dosyası oldu; Chromium, Firefox ve WebKit'te aynı.

Yalnız PDF'te metin katmanı varsa çalışır. Taranmış bir belge resimlerden oluşur: denememizde böyle bir dosya boş bir TXT vermek yerine açık bir mesajla durdu, çünkü Convy metin tanıma yapmaz. Parola korumalı PDF'ler parola mesajıyla durur. PDF motoru küçüktür, yarım megabayt civarındadır; ilk seferde yalnızca bir kez iner ve bu cihazda saklanır.
