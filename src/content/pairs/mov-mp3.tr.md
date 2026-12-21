---
draft: false
intro: "Bir konserin iPhone videosu, kamerayla kaydedilmiş bir konuşma ya da Mac'ten bir ekran kaydı MOV'dur; bazen yalnız ses önemlidir. MOV dosyalarını seç, Convy bu cihazda ses izini MP3 olarak saklasın, görüntüyü bıraksın."
metaHook: "yalnız ses izi, 190 kbps civarı, başlık ve sanatçı ID3 etiketinde"
steps:
  - "MOV videolarını seç ya da sayfaya bırak."
  - "Hedefte MP3 zaten seçili gelir."
  - "Dönüştür'e bas, ardından MP3 dosyalarını kaydet."
limits:
  - "Tahmin yalnız MP3'ü sayar: 1 GB'ı (iPhone ve iPad'de 500 MB'ı) geçerse reddedilir, video ne kadar büyük olursa olsun bu yaklaşık 11,7 saatlik sestir."
  - "Her dönüşüm 120 saniye ve MOV'un her MB'ı için 2 saniye dolunca durdurulur; çok büyük videolar süre sınırına takılabilir."
faq:
  - q: "Video bir yerde saklanıyor mu?"
    a: "Hayır. Dönüşüm yalnız ses izini okur ve bir MP3 yazar; görüntü tamamen dışarıda kalır. MOV dosyan cihazında olduğu gibi durur; videoya sonra ihtiyacın olabilirse onu sakla."
  - q: "Başlık ve sanatçı korunuyor mu?"
    a: "MOV'da varsa korunuyor. Etiketli MOV'umuz; Chromium, Firefox ve WebKit'te başlık ve sanatçıyı ID3 etiketi olarak taşıyan bir MP3 verdi. MP3 ayrıca dönüşümden QuickTime marka etiketleri ve bir kodlayıcı etiketi alır."
  - q: "iPhone videolarıyla çalışır mı?"
    a: "Testlerimizde gerçek iPhone kayıtları değil, AAC sesli kısa yapay MOV dosyaları kullandık. iPhone videolarındaki ses de normalde AAC'dir, ama birden çok ses izi ya da uzamsal ses taşıyan dosyalar sınanmadı."
factRefs: [lossy, quality, metadata, path, download, offline, limits.0, limits.2, extra.0, extra.1]
---
Bu işte yalnız ses izi önemlidir. FFmpeg MOV'u okur, video akışını yok sayar (-vn) ve sesi LAME ile değişken bit hızında, 2 kalitesinde kodlar; ortalama 190 kbps civarıdır. MOV'un içindeki AAC ses zaten kayıplı olduğundan bu ikinci bir kayıplı adımdır, bu hızda hafif bir adım.

Görüntü hiç açılmadığı için iş büyük ölçüde sestir: iki saniyelik test MOV'umuz 10 821 baytlık, 0,02 saniye daha uzun bir MP3 oldu; Chromium, Firefox ve WebKit'te boyut aynıydı. Boyut tahmini videonun boyutuna değil, yalnız MP3'e dayanır.

Etiketler de gelir: etiketli MOV'umuzun başlığı ve sanatçısı ID3 etiketi oldu. MP3 ayrıca QuickTime marka etiketleri ve bir kodlayıcı etiketi alır; müzik uygulamaları bunları görmezden gelir. Ses ve video motoru ilk dönüşümde bir kez iner, yaklaşık 10 MB, ve bu cihazda saklanır; sayfa açık kaldıkça bağlantı olmadan da çalışır.
