---
draft: false
intro: "Oyun motorları, açık kaynak uygulamalar ve bazı web ses oynatıcıları MP3 yerine OGG Vorbis'i tercih eder. MP3 dosyalarını seç, Convy her birini bu cihazda, sabit bir kalite seviyesinde OGG Vorbis olarak yeniden kodlasın; örnekleme hızı ve kanallar korunur."
metaHook: "sabit 5 kalitesinde Vorbis, örnekleme hızı ve kanallar korunur"
steps:
  - "MP3 dosyalarını seç ya da sayfaya bırak."
  - "Hedefte OGG zaten seçili gelir."
  - "Dönüştür'e bas, ardından OGG dosyalarını kaydet."
limits:
  - "Çıktının boyutu başlamadan tahmin edilir; 1 GB'ı (iPhone ve iPad'de 500 MB'ı) geçerse reddedilir. OGG tahmini yaklaşık 13,9 saate izin verir."
  - "İlk dönüşümde ses ve video motoru bir kez iner (yaklaşık 10 MB) ve bu cihazda saklanır."
faq:
  - q: "OGG, MP3'ten küçük mü olur?"
    a: "Kaynağa bağlı; bunu zorlamak için bir bit hızı ayarı da yok. Vorbis 5 kalitesi bir kalite seviyesini hedefler, hız sese göre değişir: 22,05 kHz mono test MP3'ümüz yaklaşık 26 kbps'lik bir OGG oldu. 44,1 kHz stereo müzik çok daha fazlasını alır."
  - q: "Kalite kaybı olur mu?"
    a: "Biraz, evet. MP3 de Vorbis de kayıplıdır; yani zaten bir kez azaltılmış seste ikinci bir kayıplı adım olur. 5 kalitesinde fark genellikle zor duyulur, ama elinde asıl WAV ya da FLAC varsa OGG'a onu çevir."
  - q: "Hangi programlar OGG ister?"
    a: "Unity, Godot ve birçok web oyunu OGG Vorbis'i doğrudan okur; Firefox, Chrome ve Android çalar. Apple uygulamaları ve birçok araç teybi o kadar güvenilir değildir, oralarda dinlemek için MP3'ü sakla."
factRefs: [lossy, quality, path, download, offline, limits.0, limits.2, extra.0, extra.1]
---
Buradaki iki format da kayıplı. FFmpeg önce MP3'ü açar, sonra sesi libvorbis ile 5 kalitesinde yeniden kodlar. Bu, art arda iki kayıplı kuşak demektir; elinde WAV ya da FLAC varsa oradan başla. MP3'ten başlıyorsan 5 kalitesi ikinci kaybı küçük tutar.

Vorbis kalitesi bir bit hızı değil, bir hedeftir. Kodlayıcı o seviyede sesin ihtiyacı kadar bit harcar; sessiz 22,05 kHz mono örneğimizin yalnızca 26 kbps civarında çıkmasının sebebi bu. Örnekleme hızı ve kanal sayısı değişmeden aktarılır.

Dönüşüm Chromium, Firefox ve WebKit'te aynı FFmpeg motoruyla çalıştı ve her birinde süresi değişmeyen 6 549 baytlık bir OGG verdi. Arayüzde kalite düğmesi yok; ayar kodda sabittir. Etiketler konusunda dikkat: test MP3'ümüzde etiket yoktu, bu yüzden MP3'ten OGG'a başlık ve sanatçının nasıl geçtiğini ölçmedik. Motor ilk dönüşümde bir kez iner, yaklaşık 10 MB, sonra bu cihazda saklanır ve sayfa açıkken bağlantı olmadan da çalışır.
