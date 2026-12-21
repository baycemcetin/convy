---
draft: false
intro: "Bir oyun klasöründen, saha kayıt cihazından ya da açık kaynak bir uygulamadan gelen OGG araçta, telefonda ya da eski bir çalarda çalmayabilir. OGG dosyalarını seç, Convy her birini bu cihazda, 190 kbps civarında değişken bit hızlı bir MP3'e çevirsin."
metaHook: "190 kbps civarında değişken bit hızı, stereo ve süre korunur"
steps:
  - "OGG dosyalarını seç ya da sayfaya bırak."
  - "Hedefte MP3 zaten seçili gelir."
  - "Dönüştür'e bas, ardından MP3 dosyalarını kaydet."
limits:
  - "Çıktının boyutu başlamadan tahmin edilir; 1 GB'ı (iPhone ve iPad'de 500 MB'ı) geçerse dosya reddedilir, bu yaklaşık 11,7 saatlik MP3'tür."
  - "İlk dönüşümde ses ve video motoru bir kez iner (yaklaşık 10 MB) ve bu cihazda saklanır."
faq:
  - q: "Şarkı adı ve sanatçı korunuyor mu?"
    a: "Denememizde başlık ve sanatçı korundu: ikisi Vorbis yorumu olarak yazılmış bir OGG; Chromium, Firefox ve WebKit'te aynı iki alanı ID3 etiketi olarak taşıyan, ayrıca bir kodlayıcı etiketi olan bir MP3 verdi. Diğer yorum alanlarını denemedik; onlara güveniyorsan müzik uygulamanda kontrol et."
  - q: "Bu ikinci bir kayıplı adım mı?"
    a: "Evet. OGG Vorbis zaten kayıplıdır, MP3 de kodlarken ayrıntıyı yeniden atar. Elinde WAV ya da FLAC gibi kayıpsız bir asıl hâlâ varsa onu çevir; ses böylece yalnız bir kayıplı kodlayıcıdan geçer."
  - q: "Stereo korunuyor mu?"
    a: "Denememizde korundu. 44,1 kHz stereo bir OGG, aynı uzunlukta stereo bir MP3 oldu; Chromium, Firefox ve WebKit'te 10 137 bayt. Sesi monoya indiren bir ayar yok."
factRefs: [lossy, quality, metadata, path, download, offline, limits.0, limits.2, extra.0]
---
OGG'den MP3'e geçiş, açık Vorbis kodeğini neredeyse her cihazın çaldığı formatla değiştirir. FFmpeg Vorbis sesini çözer ve LAME ile değişken bit hızında, 2 kalitesinde kodlar; ortalama 190 kbps civarıdır. İki kodek de kayıplı olduğu için bu ikinci kuşak bir kayıptır.

OGG'de etiketler için bir adım daha gerekir. Vorbis yorumları dosyanın bütününde değil ses akışında durur; Convy onları akıştan alıp MP3'ün ID3 etiketlerine kopyalar. Etiketli test OGG'miz başlığını ve sanatçısını böyle korudu; FLAC, M4A ya da MOV girişiyle aynı sonuç.

Denememizde geri kalan her şey olduğu gibi kaldı: iki kanal ve aynı süre; Chromium, Firefox ve WebKit'te aynı 10 137 baytlık MP3. Arayüzde bu dönüşüm için bit hızı ya da kalite ayarı yok. Motor ilk seferde bir kez iner, yaklaşık 10 MB, ve bu cihazda saklanır.
