---
draft: false
intro: "PDF'deki yazıyı değiştirmen mi gerekiyor? PDF'yi seç, Convy onu bu cihazda bir Word dosyasına (DOCX) çevirsin. Paragraflar, başlıklar, listeler, kalın ve italik yazı, görseller gelir. Tablolar ve karmaşık düzen gelmez; onların metni düz metin olarak gelir."
metaHook: "metin, başlık, liste ve görseller gelir; tablolar düz metne döner"
steps:
  - "PDF dosyalarını seç ya da sayfaya bırak."
  - "Hedefte DOCX zaten seçili gelir."
  - "Dönüştür'e bas, ardından DOCX dosyalarını kaydet."
limits:
  - "Tablolar, sütunlar ve metin kutuları yeniden kurulmaz; metinleri okuma sırasıyla düz metin olarak gelir, bir tablo tek paragrafta birleşebilir."
  - "Taranmış PDF'lerde seçilebilir metin olmadığı için iş bir uyarıyla durur; metin tanıma (OCR) yok."
  - "500 sayfadan uzun PDF'ler, tek sayfa okunmadan, dosya açılır açılmaz geri çevrilir. Parolalı PDF'ler parola uyarısıyla durur."
faq:
  - q: "Tablolarım Word'de yine tablo olur mu?"
    a: "Olmaz. Bu ücretsiz dönüştürücü her metin parçasının sayfadaki yerini okur ama tablonun ızgarasını okuyamaz. Hücrelerin metni okuma sırasıyla, eksiksiz gelir; tablo ise gelmez. Denememizde 3'e 3'lük bir tablo tek bir paragraf oldu. Tablo önemliyse onu Word'de yeniden kur, PDF'yi de yanında tut."
  - q: "Neler eksiksiz gelir?"
    a: "Düzenlenebilir paragraflar hâlinde düz metin, yazı boyuna göre dört düzeye kadar başlık, üç düzeye kadar madde ve numaralı liste, kalın ve italik sözcükler ve görseller. Görseller PNG olarak, sayfada durdukları yerde paragrafların arasına konur. ğ, ş, ı ve İ gibi Türkçe harfler olduğu gibi kalır."
  - q: "Taranmış PDF'm neden bir uyarıyla durdu?"
    a: "Taranmış bir sayfa metnin fotoğrafıdır, metin değildir. Convy kopyalanacak karakter bulamaz ve sana boş bir Word dosyası vermek yerine bunu söyler. Metin tanıma (OCR) bu dönüştürücüde yok. Sayfaları resim olarak saklamak istersen PDF'yi PNG'ye ya da JPG'ye çevir."
  - q: "Yazı tipleri ve sayfa düzeni aynı görünür mü?"
    a: "Birebir değil. Yazı tipi aileleri taşınmaz: belge Arial ile dizilir, gövde metninden farklı yazı boyları korunur. Sütunlar, tam konumlar, üst bilgiler ve sayfa numaraları atılır; metin tek sütun hâlinde akar, Word onu yeniden yerleştirebilir."
factRefs: [lossy, quality, metadata, limits.2, limits.3, limits.4, extra.0, extra.1, extra.2]
---
Convy PDF'yi, burada PDF'leri görsele de çeviren PDF.js'ye verir ve her metin parçasını sayfadaki yeri, boyu ve yazı tipi adıyla birlikte okur. Belgeyi bunlardan yeniden kurar: birbirine yakın satırlar tek paragraf olur, büyük yazı dört düzeye kadar başlığa dönüşür, madde imi ya da numarayla başlayan satırlar gerçek bir Word listesi olur, kalın ya da italik yazı tipiyle dizilmiş sözcükler öyle kalır. Sayfaların çoğunun üstünde ya da altında yinelenen metin ve tek başına duran sayfa numaraları dışarıda bırakılır.

Görseller sayfadan alınır, PNG olarak kaydedilir ve sayfada durdukları yerde paragrafların arasına konur. Yazı tipi aileleri kopyalanmaz; belge Arial kullanır ve gövde metninden farklı yazı boylarını korur. PDF'nin başlık ve yazar gibi kendi bilgileri DOCX'e yazılmaz.

Bu yöntemin göremediği şey, yalnızca konumlarla var olan yapıdır: tablolar, sütunlar ve metin kutuları. Bunların metni yine okuma sırasıyla, düz metin olarak gelir; 3'e 3'lük test tablomuz tek paragrafta birleşti. Taranmış bir PDF bir uyarıyla durur, çünkü içinde metin değil metnin resmi vardır. 500 sayfadan uzun PDF'ler açılır açılmaz geri çevrilir; her dosyanın süre sınırı 120 saniye, artı her megabayt için 2 saniyedir.
