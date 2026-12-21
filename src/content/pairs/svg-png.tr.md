---
draft: false
intro: "SVG olarak dışa aktarılmış bir logo ya da simge web'de iyi iş görür, ama sunumlar, sosyal medya gönderileri, mesajlaşma uygulamaları ve ofis belgeleri çoğu zaman PNG ister. SVG dosyalarını seç, tarayıcın her birini çizip PNG olarak kaydetsin; motor indirilmez."
metaHook: "tarayıcın SVG'nin kendi boyutunda çizer, saydamlık korunur"
steps:
  - "SVG dosyalarını seç ya da sayfaya bırak."
  - "Hedefte PNG zaten seçili gelir."
  - "Dönüştür'e bas, ardından PNG dosyalarını kaydet."
limits:
  - "SVG'nin başka dosyalardan ya da sitelerden aldığı yazı tipleri, görseller ve stiller getirilmez, içindeki betikler çalışmaz."
  - "Ölçek ayarı yok: her SVG birimi PNG'de bir piksel olur; yalnız piksel tavanını ya da kenarda 16 384 pikseli aşan çizim küçültülür."
faq:
  - q: "PNG hangi boyutta olur?"
    a: "SVG'nin bildirdiği boyutta: genişlik ve yüksekliği, bunlar yoksa viewBox'ı. 240'a 160 test SVG'miz üç tarayıcıda da 240'a 160 bir PNG oldu. Daha büyük bir PNG için dönüştürmeden önce SVG'de genişlik ve yüksekliği büyüt."
  - q: "Arka plan saydam mı?"
    a: "SVG'nin bir şey çizmediği yerlerde evet. Resim boş bir tuvale çizilir; çizimin kaplamadığı alanlar PNG'de saydam kalır. Beyaz arka plan gerekiyorsa önce SVG'de çizimin arkasına beyaz bir dikdörtgen ekle."
  - q: "PNG dosyaları neden tarayıcıya göre farklı?"
    a: "Her tarayıcı SVG'yi kendi çizim motoruyla çizer ve PNG'yi kendi yöntemiyle sıkıştırır. Örneğimiz Chromium'da 23 184, Firefox'ta 10 715, WebKit'te 27 352 bayt verdi, hepsi 240'a 160. Aynı PNG'nin her tarayıcıdan çıkması gerekiyorsa sonucu karşılaştır."
factRefs: [lossy, quality, transparency, path, download, offline, limits.0, extra.0]
---
Bu dönüşüm motor gerektirmez. Kullandığın tarayıcı SVG'yi, bir web sayfasında gösterdiği gibi, kendisi bir tuvale çizer ve tuvali PNG olarak kaydeder. Denemelerimizde Chromium, Firefox ve WebKit'te hiçbir görsel motoru istenmedi.

PNG'nin boyutu SVG'den gelir: genişliği ve yüksekliği, mutlak boyut yoksa viewBox'ı, birim başına bir piksel. Çok büyük çizimler görsel piksel tavanına ya da kenarda 16 384 piksele küçültülür. Çizimin kaplamadığı alanlar saydam kalır.

Her tarayıcı kendi başına çizdiği için sonuç bayt bayt aynı değildir: örneğimiz her yerde 240'a 160'tı ama 23 184, 10 715 ve 27 352 bayt tuttu. SVG bir resim olarak çizilir; dış dosya getiremez, betik çalıştıramaz. Gzip ile sıkıştırılmış SVGZ dosyaları önce açılır ve aynı yoldan gider. Motor indirilmediği için dönüşüm, sayfa açıldıktan sonra bağlantı olmadan da çalışır.
