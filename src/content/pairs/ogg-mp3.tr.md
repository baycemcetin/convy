---
draft: false
intro: "Bir oyun klasöründen, saha kayıt cihazından ya da açık kaynak bir uygulamadan gelen OGG çoğu zaman araçta, iPhone'da ya da eski bir çalarda çalmaz. OGG dosyalarını seç, Convy her birini bu cihazda, 190 kbps civarında değişken bit hızlı bir MP3'e çevirsin."
metaHook: "190 kbps civarında değişken bit hızı, stereo ve süre korunur"
steps:
  - "OGG dosyalarını seç ya da sayfaya bırak."
  - "Hedefte MP3 zaten seçili gelir."
  - "Dönüştür'e bas, ardından MP3 dosyalarını kaydet."
limits:
  - "Çıktının boyutu başlamadan tahmin edilir; 1 GB'ı (iPhone ve iPad'de 500 MB'ı) geçerse dosya reddedilir, bu yaklaşık 11,7 saatlik MP3'tür."
  - "OGG'un içinde saklanan başlık ve sanatçı MP3'e kopyalanmaz."
faq:
  - q: "Şarkı adı ve sanatçı korunuyor mu?"
    a: "Denememizde OGG'dan korunmadı. OGG'da Vorbis yorumu olarak yazılmış başlık ve sanatçı MP3'te görünmedi; MP3 yalnızca bir kodlayıcı etiketi aldı. Dönüştürdükten sonra etiketleri bir müzik uygulamasında ya da etiket düzenleyicide yeniden ekle."
  - q: "Bu ikinci bir kayıplı adım mı?"
    a: "Evet. OGG Vorbis zaten kayıplıdır, MP3 de kodlarken ayrıntıyı yeniden atar. 190 kbps civarında sonuç genellikle zor ayırt edilir, ama elinde WAV ya da FLAC gibi kayıpsız bir asıl varsa onu çevir."
  - q: "Stereo korunuyor mu?"
    a: "Evet. 44,1 kHz stereo OGG'umuz aynı uzunlukta 44,1 kHz stereo bir MP3 oldu; Chromium, Firefox ve WebKit'te 10 137 bayt. Mono dosyalar ise mono kalır, kanal eklenmez."
factRefs: [lossy, quality, metadata, path, download, offline, limits.0, limits.2, extra.0]
---
OGG'dan MP3'e geçiş, açık Vorbis kodeğini neredeyse her cihazın çaldığı formatla değiştirir. FFmpeg Vorbis sesini açar ve LAME ile değişken bit hızında, 2 kalitesinde kodlar; ortalama 190 kbps civarıdır. İki kodek de kayıplı olduğu için bu ikinci kuşak bir kayıptır, ama bu hızda hafiftir.

Başka kaynaklardan önemli bir farkı var: etiketler. OGG'umuz başlık ve sanatçıyı Vorbis yorumu olarak taşıyordu; ikisi de MP3'e ulaşmadı, MP3 yalnızca kodlayıcı etiketi aldı. FLAC, M4A ya da MOV girişinde aynı alanlar geçiyor; yani bu OGG'a özgü.

Denememizde geri kalan her şey olduğu gibi kaldı: 44,1 kHz, iki kanal ve aynı süre; Chromium, Firefox ve WebKit'te aynı 10 137 baytlık MP3. Arayüzde bu dönüşüm için bit hızı ya da kalite ayarı yok. Motor ilk seferde bir kez iner, yaklaşık 10 MB, ve bu cihazda saklanır.
