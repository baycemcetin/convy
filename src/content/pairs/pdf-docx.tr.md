---
draft: false
intro: "Bir PDF'nin metnini Word'de düzenlemen mi gerekiyor? PDF dosyanı seç, Convy onu bu cihazda DOCX'e çevirsin: paragraflar, başlıklar, listeler, kalın ve italik yazılar, görseller gelir. Tablolar ve karmaşık düzen gelmez; onların metni düz paragraf olarak gelir."
metaHook: "metin, başlık, liste ve görseller gelir; tablolar düz paragraf olur"
steps:
  - "PDF dosyalarını seç ya da sayfaya bırak."
  - "Hedefte DOCX zaten seçili gelir."
  - "Dönüştür'e bas, ardından DOCX'i kaydet ve Word, Pages, Google Dokümanlar ya da LibreOffice'te aç."
limits:
  - "Tablolar, sütunlar ve metin kutuları yeniden kurulmaz; metinleri okuma sırasıyla düz paragraf olarak gelir."
  - "Taranmış PDF'lerde seçilebilir metin olmadığı için iş bir uyarıyla durur; metin tanıma (OCR) yok."
  - "500 sayfadan uzun ve parola korumalı PDF'ler, iş başlamadan, dosya açılır açılmaz geri çevrilir."
faq:
  - q: "Tablolarım Word'de yine tablo olur mu?"
    a: "Olmaz. Bu ücretsiz dönüştürücü her metin parçasının sayfadaki yerini okur ama tablonun ızgarasını okuyamaz; bu yüzden her hücre sırasıyla, metni eksiksiz, kendi kısa paragrafı olarak gelir. Tablo önemliyse bu satırlardan Word'de yeniden kur ya da PDF'yi yanında kaynak olarak tut."
  - q: "Neler eksiksiz gelir?"
    a: "Düz metin düzenlenebilir paragraflar olarak, yazı boyuna göre dört düzeye kadar başlıklar, üç düzeye kadar madde ve numaralı listeler, kalın ve italik sözcükler ve görseller gelir. Görseller PNG olarak, sayfada durdukları yerde paragrafların arasına konur. ğ, ş, ı ve İ gibi Türkçe harfler olduğu gibi kalır."
  - q: "Taranmış PDF'm neden bir uyarıyla durdu?"
    a: "Taranmış bir sayfa metnin fotoğrafıdır, metin değildir. Convy kopyalanacak karakter bulamaz ve sana boş bir Word dosyası vermek yerine bunu söyler. Metin tanıma (OCR) bu dönüştürücüde yok. Sayfaları resim olarak saklamak istersen PDF'yi PNG ya da JPG'ye çevir."
  - q: "Yazı tipleri ve sayfa düzeni aynı görünür mü?"
    a: "Birebir görünmez. Yazı tipi aileleri taşınmaz: belge Arial ile dizilir, gövde metninden farklı yazı boyları korunur. Sütunlar, tam konumlar, üst bilgiler ve sayfa numaraları atılır; metin Word'ün yeniden yerleştirebileceği tek bir sütun olarak akar."
factRefs: [lossy, quality, metadata, limits.2, limits.3, limits.4, extra.0, extra.1, extra.2]
---
Convy PDF'yi, burada PDF'leri görsele de çeviren PDF.js'ye verir ve her metin parçasını sayfadaki yeri, boyu ve yazı tipi adıyla birlikte okur. Belgeyi bunlardan yeniden kurar: birbirine yakın satırlar tek paragraf olur, büyük yazı dört düzeye kadar başlık olur, madde imi ya da numarayla başlayan satırlar gerçek bir Word listesine dönüşür, kalın ya da italik yazı tipiyle dizilmiş sözcükler kalın ya da italik kalır. Sayfaların çoğunun üstünde ya da altında yinelenen metin ve tek başına duran sayfa numaraları dışarıda bırakılır.

Görseller sayfadan alınır, PNG olarak kaydedilir ve sayfada durdukları yerde paragrafların arasına konur. Yazı tipi aileleri kopyalanmaz; belge Arial kullanır ve gövde metninden farklı yazı boylarını korur. PDF'nin başlık ve yazar gibi kendi bilgileri DOCX'e yazılmaz.

Bu yöntemin göremediği şey, yalnızca konumlarla var olan yapıdır: tablolar, sütunlar, metin kutuları ve slaytlar. Bunların metni yine okuma sırasıyla gelir, ama düz paragraf olarak. Taranmış bir PDF bir uyarıyla durur, çünkü içinde metin değil metnin resmi vardır. 500 sayfadan uzun PDF'ler açılır açılmaz geri çevrilir, her dosyanın süre sınırı da 120 saniye, artı her megabayt için 2 saniyedir.
