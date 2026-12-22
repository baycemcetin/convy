// Copy of the ringtone pages (04-design/zil-sesi-v1). Passed to the island as a prop, so the script stays language-free; {x} = filled in there.
// Phone steps are worded without exact menu names until they are read from real devices (ETKILESIM §7).
import type { Lang } from './index';

const tr = {
  title: 'Zil Sesi Yap: iPhone ve Android | Convy', desc: 'Kendi ses ya da video dosyandan en çok 30 saniyelik zil sesi yap. Dosyan cihazında kalır.',
  region: 'Zil sesi editörü', eyebrow: 'Zil sesi · Bu cihazda çalışır', h1: ['Dosyandan', 'zil sesi yap.'], h1short: 'Zil sesi yap',
  lead: 'En iyi yeri bul, en çok 30 saniye seç, telefonuna ekle.', rights: 'Kendi kaydını ya da kullanma hakkın olan bir dosyayı seç. Dosyan cihazında kalır.',
  pick: 'Dosya seç', drop: 'ya da sayfaya bırak', frame: 'Seçebileceğin en uzun bölüm. Dosyanı seçince şarkı bu çerçevenin altında kayar.',
  label: 'Zil sesi', change: 'Değiştir', s: 'sn', upTo: 'en çok {n} sn', whole: 'dosyanın tamamı', reading: 'Dalga formu hazırlanıyor', reading2: 'Uzun dosyada birkaç saniye sürebilir.', cancel: 'Vazgeç',
  hint: 'Şarkıyı çizgiye kaydır', keys: 'Sol ve sağ ok tuşları 0,1 saniye, Shift ile 1 saniye, Page Up ve Page Down 5 saniye kaydırır. Boşluk tuşu dinletir ya da durdurur, Enter çalan yeri başlangıç yapar.',
  playing: 'Çalıyor', stopped: 'Durdu', moved: 'Başlangıç {t}', undo: 'Geri al', start: 'Başlangıç', length: 'Süre',
  startDn: 'Başlangıç: 0,1 saniye geri', startUp: 'Başlangıç: 0,1 saniye ileri', lenDn: 'Süre: 0,1 saniye kısalt', lenUp: 'Süre: 0,1 saniye uzat',
  fadeIn: 'Yumuşak giriş', fadeOut: 'Yumuşak çıkış', none: 'Yok', vol: 'Sesi kıs', volFull: 'yüzde 100, özgün ses', volText: 'yüzde {n}', phone: 'Telefon',
  play: 'Dinle', stop: 'Durdur', here: 'Burayı başlangıç yap', playFirst: 'Önce dinle. Sonra çalan yeri başlangıç yapabilirsin.', make: 'Zil sesi yap', retry: 'Yeniden dene',
  making: 'Zil sesi yapılıyor', engine: 'Ses motoru hazırlanıyor', got: '{a} / {b} MB · yalnız ilk sefer',
  engineErr: 'Ses motoru hazırlanamadı. Bağlantını kontrol et, sonra yeniden dene. Seçimin duruyor, dinleyebilirsin.', makeErr: 'Zil sesi yapılamadı. Yeniden dene ya da başka bir bölüm seç. Seçimin duruyor.', playErr: 'Tarayıcı bu sesi çalamadı. Yine de zil sesi yapabilirsin.',
  badTime: 'Süreyi 1:02,4 ya da 62,4 gibi yaz. Önceki değer duruyor.', late: 'Başlangıç en geç {t} olabilir. Zil sesi için en az 1 saniye gerekiyor.', noFit: 'Soluk görünen seçenekler seçtiğin süreye sığmıyor.',
  signed: 'Burada dönüştü.', signedFull: 'Bu cihazda dönüştü.', ready: 'Zil sesin hazır.', save: '{f} olarak kaydet', m4r: 'M4R olarak kaydet', m4rNote: 'Zil sesini bilgisayardan kabloyla ekliyorsan bunu dene.', wavNote: 'WAV sıkıştırılmaz, dosyası daha büyük olur.', back: 'Düzenlemeye dön', saved: 'Kaydedildi', suffix: 'zil-sesi',
  other: 'Başka dosya seç', opens: 'Açılan formatlar', orig: 'Özgün dosyan olduğu gibi duruyor.', video: 'video sesi',
  add: 'Telefona ekle', addLead: 'Dosya hazır olunca son adım telefonunda. Convy telefon ayarlarını değiştiremez.',
  iphone: { h: 'iPhone’una ekle', sub: 'iOS 26 ve sonrası · M4A', steps: ['Bilgisayardaysan dosyayı AirDrop ile iPhone’una gönder.', 'Dosyalar uygulamasında zil sesine basılı tut, paylaşma seçeneklerini aç.', 'Dosyayı zil sesi olarak kullanma seçeneğini seç.'], note: 'Menü adları sürüme göre değişebilir. iOS 26’dan önceki sürümlerde GarageBand gerekir.' },
  android: { h: 'Android telefonuna ekle', sub: 'MP3', steps: ['Bilgisayardaysan dosyayı telefonuna aktar.', 'Telefonunun ses ayarlarında zil sesi listesini aç.', 'Listeye yeni bir ses ekle ve dosyanı seç.'], note: 'Menü adları ve adımlar telefona ve sürüme göre değişir.' },
  err: {
    format: ['Bu format açılmıyor.', 'Convy {x} dosyasını okuyamıyor. Aynı sesin MP3, M4A ya da WAV kopyasını dene.'], short: ['Bu ses çok kısa.', 'Dosya {x} saniye. Zil sesi için en az 1 saniye gerekiyor.'],
    broken: ['Bu dosya okunamadı.', 'Dosya bozuk ya da eksik olabilir. Mümkünse yeniden dışa aktar ya da başka bir kopyasını dene.'], silent: ['Bu videoda ses yok.', 'İçinde ses olan bir video ya da bir ses dosyası seç.'],
    long: ['Bu dosya çok uzun.', 'Dosya {x} dakika. Convy burada en çok 15 dakikalık dosya açıyor. Önce kısalt, sonra yeniden seç.'], engine: ['Ses motoru hazırlanamadı.', 'Bu dosyayı açmak için motor gerekiyor. Bağlantını kontrol et, sonra dosyayı yeniden seç.'],
  },
  min: 'dakika', min1: 'dakika', sec: 'saniye', chosen: 'Seçilen süre {a} saniye, en çok {b}',
};
export type RingtoneCopy = typeof tr;

const en: RingtoneCopy = {
  title: 'Ringtone Maker for iPhone and Android | Convy', desc: 'Make a ringtone of up to 30 seconds from your own audio or video file. Your file stays on your device.',
  region: 'Ringtone editor', eyebrow: 'Ringtone · Runs on this device', h1: ['Turn your file', 'into a ringtone.'], h1short: 'Make a ringtone',
  lead: 'Find the best part, pick up to 30 seconds, add it to your phone.', rights: 'Choose your own recording, or a file you have the right to use. Your file stays on your device.',
  pick: 'Choose file', drop: 'or drop it anywhere', frame: 'The longest part you can pick. Your song will slide under this frame.',
  label: 'Ringtone', change: 'Change', s: 's', upTo: 'up to {n} s', whole: 'the whole file', reading: 'Preparing the waveform', reading2: 'A long file can take a few seconds.', cancel: 'Cancel',
  hint: 'Slide the song to the line', keys: 'The left and right arrow keys move 0.1 seconds, 1 second with Shift; Page Up and Page Down move 5 seconds. Space plays or stops, Enter makes the playing point the start.',
  playing: 'Playing', stopped: 'Stopped', moved: 'Start {t}', undo: 'Undo', start: 'Start', length: 'Length',
  startDn: 'Start: 0.1 seconds earlier', startUp: 'Start: 0.1 seconds later', lenDn: 'Length: 0.1 seconds shorter', lenUp: 'Length: 0.1 seconds longer',
  fadeIn: 'Fade in', fadeOut: 'Fade out', none: 'None', vol: 'Lower the volume', volFull: '100 percent, original volume', volText: '{n} percent', phone: 'Phone',
  play: 'Play', stop: 'Stop', here: 'Set start here', playFirst: 'Play first. Then you can make the playing point the start.', make: 'Make ringtone', retry: 'Try again',
  making: 'Making the ringtone', engine: 'Getting the audio engine ready', got: '{a} of {b} MB · first time only',
  engineErr: 'Couldn’t get the audio engine ready. Check your connection, then try again. Your selection is kept and you can still play it.', makeErr: 'The ringtone could not be made. Try again, or pick another part. Your selection is kept.', playErr: 'The browser could not play this sound. You can still make the ringtone.',
  badTime: 'Type a time like 1:02.4 or 62.4. The previous value is kept.', late: 'The latest start is {t}. A ringtone needs at least 1 second.', noFit: 'Dimmed options don’t fit the length you picked.',
  signed: 'Converted here.', signedFull: 'Converted on this device.', ready: 'Your ringtone is ready.', save: 'Save as {f}', m4r: 'Save as M4R', m4rNote: 'Try this one if you add ringtones from a computer by cable.', wavNote: 'WAV is uncompressed, so the file is larger.', back: 'Back to editing', saved: 'Saved', suffix: 'ringtone',
  other: 'Choose another file', opens: 'Formats that open', orig: 'Your original file is unchanged.', video: 'video audio',
  add: 'Add it to your phone', addLead: 'Once the file is ready, the last step is on your phone. Convy can’t change phone settings.',
  iphone: { h: 'Add it to your iPhone', sub: 'iOS 26 and later · M4A', steps: ['On a computer? Send the file to your iPhone with AirDrop.', 'In the Files app, touch and hold the ringtone and open the sharing options.', 'Choose the option to use the file as a ringtone.'], note: 'Menu names may differ between versions. Before iOS 26, you need GarageBand.' },
  android: { h: 'Add it to your Android phone', sub: 'MP3', steps: ['On a computer? Copy the file to your phone.', 'In your phone’s sound settings, open the ringtone list.', 'Add a new sound to the list and pick your file.'], note: 'Menu names and steps differ between phones and versions.' },
  err: {
    format: ['This format doesn’t open.', 'Convy can’t read {x} files. Try an MP3, M4A or WAV copy of the same sound.'], short: ['This sound is too short.', 'The file is {x} seconds long. A ringtone needs at least 1 second.'],
    broken: ['This file can’t be read.', 'It may be damaged or incomplete. Export it again if you can, or try another copy.'], silent: ['This video has no sound.', 'Choose a video with sound, or an audio file.'],
    long: ['This file is too long.', 'The file is {x} minutes long. Convy opens files up to 15 minutes here. Shorten it first, then choose it again.'], engine: ['Couldn’t get the audio engine ready.', 'This file needs the engine to open. Check your connection, then choose the file again.'],
  },
  min: 'minutes', min1: 'minute', sec: 'seconds', chosen: 'Selected length {a} seconds, up to {b}',
};
export const ringtone = (lang: Lang): RingtoneCopy => (lang === 'tr' ? tr : en);
