import type { LanguageCode } from '../core/languages';

export type MessageKey =
  | 'language.eyebrow'
  | 'language.title'
  | 'language.subtitle'
  | 'language.continue'
  | 'whatsNew.update'
  | 'whatsNew.title'
  | 'whatsNew.free'
  | 'whatsNew.premium'
  | 'whatsNew.length'
  | 'whatsNew.gotIt'
  | 'settings.language'
  | 'settings.languageHint'
  | 'settings.title'
  | 'settings.account'
  | 'settings.guest'
  | 'settings.signOut'
  | 'settings.signingOut'
  | 'settings.about'
  | 'settings.aboutCopy'
  | 'settings.version'
  | 'settings.danger'
  | 'settings.delete'
  | 'settings.deleting'
  | 'settings.deleteHint'
  | 'settings.deleteConfirm'
  | 'settings.deleteBody'
  | 'settings.deleteFailed'
  | 'settings.cancel'
  | 'settings.continue'
  | 'settings.subscription'
  | 'settings.unlockPremium'
  | 'premium.sub'
  | 'premium.storePlay'
  | 'premium.storeApple'
  | 'premium.storeGeneric'
  | 'premium.length'
  | 'premium.autoRenew'
  | 'premium.price'
  | 'premium.dailyConverts'
  | 'premium.subscribe'
  | 'premium.buy'
  | 'premium.restore'
  | 'premium.privacy'
  | 'premium.terms'
  | 'premium.failed'
  | 'premium.member'
  | 'premium.memberOne'
  | 'premium.memberMany'
  | 'appUpdate.eyebrow'
  | 'appUpdate.titleAvailable'
  | 'appUpdate.titleReady'
  | 'appUpdate.messageAvailable'
  | 'appUpdate.messageReady'
  | 'appUpdate.later'
  | 'appUpdate.update'
  | 'appUpdate.restart'
  | 'tabs.home'
  | 'tabs.edit'
  | 'tabs.settings'
  | 'tabs.library'
  | 'home.upload'
  | 'home.uploadSub'
  | 'home.mediaSelected'
  | 'home.convert'
  | 'home.convertBusy'
  | 'home.convertSub'
  | 'home.trimNeeded'
  | 'home.trimToast'
  | 'home.selectFirst'
  | 'home.sessionFailed'
  | 'home.needMusic'
  | 'home.needOnline'
  | 'home.previewMissing'
  | 'home.readyToast'
  | 'home.cancelled'
  | 'home.prepareFailed'
  | 'home.shareFailed'
  | 'home.saved'
  | 'home.saveFailed'
  | 'home.selectedDuration'
  | 'home.selectedName'
  | 'home.readyConvert'
  | 'home.pickFailed'
  | 'home.shareTitle'
  | 'edit.title'
  | 'edit.save'
  | 'edit.saveSub'
  | 'edit.emptyTitle'
  | 'edit.emptyCopy'
  | 'edit.selectedDuration'
  | 'edit.needMusic'
  | 'edit.change'
  | 'edit.selectedVideo'
  | 'edit.pause'
  | 'edit.play'
  | 'edit.crop'
  | 'edit.cropHint'
  | 'edit.top'
  | 'edit.bottom'
  | 'edit.left'
  | 'edit.right'
  | 'edit.trim'
  | 'edit.trimHint'
  | 'edit.start'
  | 'edit.end'
  | 'edit.keep'
  | 'edit.keepOf'
  | 'edit.trim90'
  | 'edit.brand'
  | 'edit.brandHint'
  | 'edit.changeLogo'
  | 'edit.selectLogo'
  | 'edit.removeLogo'
  | 'edit.logoHint'
  | 'edit.logoSize'
  | 'edit.selectedLogo'
  | 'edit.phone'
  | 'edit.phonePlaceholder'
  | 'edit.phoneHint'
  | 'edit.phoneColor'
  | 'edit.phoneSize'
  | 'edit.sound'
  | 'edit.soundHint'
  | 'edit.mute'
  | 'edit.on'
  | 'edit.off'
  | 'edit.muteFile'
  | 'edit.muteOn'
  | 'edit.muteOff'
  | 'edit.fromFiles'
  | 'edit.changeMusic'
  | 'edit.selectMusic'
  | 'edit.audioStart'
  | 'edit.use'
  | 'edit.matchesTrim'
  | 'edit.track'
  | 'edit.previewAudio'
  | 'edit.logoFailed'
  | 'edit.audioFailed'
  | 'convert.uploading'
  | 'convert.uploaded'
  | 'convert.converting'
  | 'convert.converted'
  | 'convert.saving'
  | 'convert.saved'
  | 'convert.failed'
  | 'convert.preparing'
  | 'convert.keepOpen'
  | 'convert.abort'
  | 'convert.ok'
  | 'convert.progressAria'
  | 'quality.title'
  | 'quality.hint'
  | 'quality.proceed'
  | 'quality.cancel'
  | 'quality.time'
  | 'quality.fast'
  | 'quality.fastSub'
  | 'quality.optimal'
  | 'quality.optimalSub'
  | 'quality.slow'
  | 'quality.slowSub'
  | 'quality.aboutSec'
  | 'quality.aboutMin'
  | 'quality.aboutOneMin'
  | 'quality.aria'
  | 'delivered.ready'
  | 'delivered.done'
  | 'delivered.title'
  | 'delivered.finished'
  | 'delivered.body'
  | 'delivered.noPreview'
  | 'delivered.share'
  | 'delivered.save'
  | 'delivered.previous'
  | 'delivered.next'
  | 'delivered.part'
  | 'wa.eyebrow'
  | 'wa.title'
  | 'wa.body'
  | 'wa.activate'
  | 'wa.sent'
  | 'wa.failed'
  | 'wa.limit';

export type Messages = Record<MessageKey, string>;
export type MessageVars = Record<string, string | number>;

const en: Messages = {
  'language.eyebrow': 'Embrace HD',
  'language.title': 'Choose your language',
  'language.subtitle': 'You can change this later in Settings.',
  'language.continue': 'Continue',
  'whatsNew.update': 'Update',
  'whatsNew.title': "What's new in Embrace HD",
  'whatsNew.free': 'Free: unlimited conversions, saved to your phone',
  'whatsNew.premium': 'Premium: 4 real HD video conversions per day, delivered to your WhatsApp',
  'whatsNew.length': 'Videos up to 90 seconds',
  'whatsNew.gotIt': 'Got it',
  'settings.language': 'Language',
  'settings.languageHint': 'App notes and this setting follow the language you pick.',
  'settings.title': 'Settings',
  'settings.account': 'Account',
  'settings.guest': 'Guest',
  'settings.signOut': 'Sign out',
  'settings.signingOut': 'Signing out…',
  'settings.about': 'About EmbraceHD',
  'settings.aboutCopy':
    'Create WhatsApp Status–ready HD video — crop, trim, and sound on device, then convert and share.',
  'settings.version': 'Version',
  'settings.danger': 'Danger zone',
  'settings.delete': 'Delete account',
  'settings.deleting': 'Deleting account…',
  'settings.deleteHint': 'Permanently deletes this account and signs you out.',
  'settings.deleteConfirm': 'Delete account?',
  'settings.deleteBody':
    'This permanently deletes your Embrace HD account and the data stored for it, then signs you out. This cannot be undone.',
  'settings.deleteFailed': 'Could not delete account',
  'settings.cancel': 'Cancel',
  'settings.continue': 'Continue',
  'settings.subscription': 'Subscription',
  'settings.unlockPremium': 'Unlock Premium',
  'premium.sub':
    'Premium delivers your HD video straight to your WhatsApp. Renews monthly unless cancelled in {store}.',
  'premium.storePlay': 'Google Play subscriptions',
  'premium.storeApple': 'your Apple ID subscriptions',
  'premium.storeGeneric': 'your store subscriptions',
  'premium.length': 'Length: {length}',
  'premium.autoRenew': 'Auto-renewable',
  'premium.price': 'Price: {price}',
  'premium.dailyConverts': '4 real HD video conversions per day, delivered to your WhatsApp',
  'premium.subscribe': 'Subscribe — {plan}',
  'premium.buy': 'Buy — {plan}',
  'premium.restore': 'Restore purchases',
  'premium.privacy': 'Privacy Policy',
  'premium.terms': 'Terms of Use (EULA)',
  'premium.failed': 'Purchase failed',
  'premium.member': 'Premium Member',
  'premium.memberOne': 'Premium Member ({count} Conversion remaining today)',
  'premium.memberMany': 'Premium Member ({count} Conversions remaining today)',
  'appUpdate.eyebrow': 'Update',
  'appUpdate.titleAvailable': 'New version available',
  'appUpdate.titleReady': 'Update ready',
  'appUpdate.messageAvailable': 'A new version is available. You can update now or later.',
  'appUpdate.messageReady': 'Update downloaded — restart to install.',
  'appUpdate.later': 'Later',
  'appUpdate.update': 'Update',
  'appUpdate.restart': 'Restart',
  'tabs.home': 'Home',
  'tabs.edit': 'Edit',
  'tabs.settings': 'Settings',
  'tabs.library': 'Library',
  'home.upload': 'Upload Media',
  'home.uploadSub': 'Tap to browse video for WhatsApp Status',
  'home.mediaSelected': 'Media selected',
  'home.convert': 'Convert to HD',
  'home.convertBusy': 'Processing…',
  'home.convertSub': 'Auto HD · up to 90s',
  'home.trimNeeded': 'Longer than 90 seconds. Open Edit and trim it before Convert.',
  'home.trimToast': 'This video is longer than 90 seconds. Trim it in Edit, then convert.',
  'home.selectFirst': 'Select a video first, then tap Convert to HD',
  'home.sessionFailed': 'Could not start a session — check your connection and try again.',
  'home.needMusic': 'Pick a music file in Sound on the Edit tab, or turn Mute off',
  'home.needOnline': 'Edit settings need online Convert — connect the API or remove edits',
  'home.previewMissing':
    'Convert finished but the HD file was not returned to the app. Try again.',
  'home.readyToast': 'HD ready — play or save in the app',
  'home.cancelled': 'Convert cancelled',
  'home.prepareFailed': 'Could not prepare video',
  'home.shareFailed': 'Could not open Share',
  'home.saved': 'Saved to Gallery (Embrace HD)',
  'home.saveFailed': 'Could not save video',
  'home.selectedDuration': 'Selected · {sec}s · open Edit to crop, trim, or sound',
  'home.selectedName': 'Selected: {name}',
  'home.readyConvert': 'Ready · tap Convert{name}',
  'home.pickFailed': 'Could not pick media',
  'home.shareTitle': 'Share video',
  'edit.title': 'Edit',
  'edit.save': 'Save',
  'edit.saveSub': 'Return to Home to Convert to HD',
  'edit.emptyTitle': 'No video selected',
  'edit.emptyCopy':
    'Select a video on Home first, then open Edit to crop, trim, brand, or change sound.',
  'edit.selectedDuration': 'Selected · {sec}s video',
  'edit.needMusic': 'Pick a music file in Sound, or turn Mute off',
  'edit.change': 'Change',
  'edit.selectedVideo': 'Selected video',
  'edit.pause': 'Pause preview',
  'edit.play': 'Play preview',
  'edit.crop': 'Crop edges',
  'edit.cropHint': 'Crop the frame from any edge',
  'edit.top': 'Top',
  'edit.bottom': 'Bottom',
  'edit.left': 'Left',
  'edit.right': 'Right',
  'edit.trim': 'Cut / Trim',
  'edit.trimHint': 'Keep only part of the timeline',
  'edit.start': 'Start',
  'edit.end': 'End',
  'edit.keep': 'Keep {time}',
  'edit.keepOf': 'Keep {keep} of {total}',
  'edit.trim90': 'Trim to 90 seconds or less before Convert.',
  'edit.brand': 'Brand',
  'edit.brandHint': 'Add your logo and business phone number',
  'edit.changeLogo': 'Change logo · {name}',
  'edit.selectLogo': 'Select logo from device',
  'edit.removeLogo': 'Remove logo',
  'edit.logoHint': 'PNG, JPG, or WebP. Drag the logo anywhere on the video.',
  'edit.logoSize': 'Logo size',
  'edit.selectedLogo': 'Selected logo',
  'edit.phone': 'Business phone / caption',
  'edit.phonePlaceholder': '909090990\n988989898',
  'edit.phoneHint': 'One number or caption per line. Shown in the lower right after Convert.',
  'edit.phoneColor': 'Text colour',
  'edit.phoneSize': 'Font size',
  'edit.sound': 'Sound',
  'edit.soundHint': 'Keep original sound, mute, or add music from a file',
  'edit.mute': 'Mute video',
  'edit.on': 'On',
  'edit.off': 'Off',
  'edit.muteFile': 'Original audio is muted — your file music plays in the preview.',
  'edit.muteOn': 'Mute is on — Convert will remove original audio.',
  'edit.muteOff': 'Mute is off — preview plays the imported video’s original audio.',
  'edit.fromFiles': 'From your files',
  'edit.changeMusic': 'Change music · {name}',
  'edit.selectMusic': 'Select music from device',
  'edit.audioStart': 'Audio start',
  'edit.use': 'Use',
  'edit.matchesTrim': 'Matches your Cut/Trim length{track}. Drag to choose which part of the song to use.',
  'edit.track': ' · track {time}',
  'edit.previewAudio': 'Preview audio segment',
  'edit.logoFailed': 'Could not open logo image',
  'edit.audioFailed': 'Could not open audio file',
  'convert.uploading': 'Uploading video…',
  'convert.uploaded': 'Uploaded',
  'convert.converting': 'Converting to HD…',
  'convert.converted': 'Converted',
  'convert.saving': 'Saving HD video…',
  'convert.saved': 'Saved',
  'convert.failed': 'Convert failed',
  'convert.preparing': 'Preparing your HD video',
  'convert.keepOpen':
    'Keep this screen open. Your video uploads, converts on the server, then saves into the app so you can play or save it on your device.',
  'convert.abort': 'Abort',
  'convert.ok': 'OK',
  'convert.progressAria': 'Convert progress',
  'quality.title': 'Choose quality',
  'quality.hint': 'Higher quality takes longer to convert.',
  'quality.proceed': 'Proceed',
  'quality.cancel': 'Cancel',
  'quality.time': 'Conversion time: {time}',
  'quality.fast': 'Fast',
  'quality.fastSub': 'Basic Quality',
  'quality.optimal': 'Optimal',
  'quality.optimalSub': 'Best Quality',
  'quality.slow': 'Slow',
  'quality.slowSub': 'Finest Quality',
  'quality.aboutSec': 'About {sec} sec',
  'quality.aboutMin': 'About {min} min',
  'quality.aboutOneMin': 'About 1 min',
  'quality.aria': 'Choose conversion quality',
  'delivered.ready': 'Ready',
  'delivered.done': 'Done',
  'delivered.title': 'Your HD video is ready',
  'delivered.finished': 'Conversion finished',
  'delivered.body':
    'Your HD video is ready in the app. Share it anywhere, or Save a copy to your Gallery.',
  'delivered.noPreview': 'Conversion finished, but no preview file is available in the app.',
  'delivered.share': 'Share',
  'delivered.save': 'Save',
  'delivered.previous': 'Previous',
  'delivered.next': 'Next',
  'delivered.part': 'Part {part} of {total}',
  'wa.eyebrow': 'One quick step',
  'wa.title': 'Connect your WhatsApp',
  'wa.body': 'Tap the button, press Send in WhatsApp, then come back here. Your HD videos will arrive in that chat.',
  'wa.activate': 'Open WhatsApp',
  'wa.sent': 'Sent to your WhatsApp.',
  'wa.failed': 'WhatsApp sending failed. Your video is here in the app.',
  'wa.limit': 'You have used all {limit} conversions for today. Try again tomorrow.',
};

const id: Messages = {
  ...en,
  'language.title': 'Pilih bahasa Anda',
  'language.subtitle': 'Anda bisa mengubahnya nanti di Pengaturan.',
  'language.continue': 'Lanjutkan',
  'whatsNew.update': 'Pembaruan',
  'whatsNew.title': 'Yang baru di Embrace HD',
  'whatsNew.free': 'Gratis: konversi tanpa batas, disimpan di ponsel Anda',
  'whatsNew.premium': 'Premium: 4 konversi video HD asli per hari, dikirim ke WhatsApp Anda',
  'whatsNew.length': 'Video hingga 90 detik',
  'whatsNew.gotIt': 'Mengerti',
  'settings.language': 'Bahasa',
  'settings.languageHint': 'Catatan aplikasi mengikuti bahasa yang Anda pilih.',
  'settings.title': 'Pengaturan',
  'settings.account': 'Akun',
  'settings.guest': 'Tamu',
  'settings.signOut': 'Keluar',
  'settings.signingOut': 'Sedang keluar…',
  'settings.about': 'Tentang EmbraceHD',
  'settings.aboutCopy':
    'Buat video HD siap Status WhatsApp — potong, trim, dan atur suara di perangkat, lalu convert dan bagikan.',
  'settings.version': 'Versi',
  'settings.danger': 'Zona berbahaya',
  'settings.delete': 'Hapus akun',
  'settings.deleting': 'Menghapus akun…',
  'settings.deleteHint': 'Menghapus akun ini secara permanen dan mengeluarkan Anda.',
  'settings.deleteConfirm': 'Hapus akun?',
  'settings.deleteBody':
    'Ini menghapus akun Embrace HD Anda dan data yang tersimpan secara permanen, lalu mengeluarkan Anda. Tindakan ini tidak dapat dibatalkan.',
  'settings.deleteFailed': 'Tidak dapat menghapus akun',
  'settings.cancel': 'Batal',
  'settings.continue': 'Lanjutkan',
  'settings.subscription': 'Langganan',
  'settings.unlockPremium': 'Buka Premium',
  'premium.sub':
    'Premium mengirim video HD Anda langsung ke WhatsApp Anda. Diperpanjang tiap bulan kecuali dibatalkan di {store}.',
  'premium.storePlay': 'langganan Google Play',
  'premium.storeApple': 'langganan Apple ID Anda',
  'premium.storeGeneric': 'langganan toko Anda',
  'premium.length': 'Durasi: {length}',
  'premium.autoRenew': 'Perpanjang otomatis',
  'premium.price': 'Harga: {price}',
  'premium.dailyConverts': '4 konversi video HD asli per hari, dikirim ke WhatsApp Anda',
  'premium.subscribe': 'Langganan — {plan}',
  'premium.buy': 'Beli — {plan}',
  'premium.restore': 'Pulihkan pembelian',
  'premium.privacy': 'Kebijakan Privasi',
  'premium.terms': 'Ketentuan Penggunaan (EULA)',
  'premium.failed': 'Pembelian gagal',
  'premium.member': 'Anggota Premium',
  'premium.memberOne': 'Anggota Premium ({count} Konversi tersisa hari ini)',
  'premium.memberMany': 'Anggota Premium ({count} Konversi tersisa hari ini)',
  'appUpdate.eyebrow': 'Pembaruan',
  'appUpdate.titleAvailable': 'Versi baru tersedia',
  'appUpdate.titleReady': 'Pembaruan siap',
  'appUpdate.messageAvailable': 'Versi baru tersedia. Anda bisa memperbarui sekarang atau nanti.',
  'appUpdate.messageReady': 'Pembaruan sudah diunduh — mulai ulang untuk memasang.',
  'appUpdate.later': 'Nanti',
  'appUpdate.update': 'Perbarui',
  'appUpdate.restart': 'Mulai ulang',
  'tabs.home': 'Beranda',
  'tabs.edit': 'Edit',
  'tabs.settings': 'Pengaturan',
  'tabs.library': 'Pustaka',
  'home.upload': 'Unggah Media',
  'home.uploadSub': 'Ketuk untuk memilih video Status WhatsApp',
  'home.mediaSelected': 'Media dipilih',
  'home.convert': 'Convert ke HD',
  'home.convertBusy': 'Memproses…',
  'home.convertSub': 'Auto HD · hingga 90 dtk',
  'home.trimNeeded': 'Lebih dari 90 detik. Buka Edit dan trim sebelum Convert.',
  'home.trimToast': 'Video ini lebih dari 90 detik. Trim di Edit, lalu convert.',
  'home.selectFirst': 'Pilih video dulu, lalu ketuk Convert ke HD',
  'home.sessionFailed': 'Tidak dapat memulai sesi — periksa koneksi lalu coba lagi.',
  'home.needMusic': 'Pilih file musik di Sound pada tab Edit, atau matikan Mute',
  'home.needOnline': 'Pengaturan edit membutuhkan Convert online — hubungkan API atau hapus edit',
  'home.previewMissing': 'Convert selesai tetapi file HD tidak kembali ke aplikasi. Coba lagi.',
  'home.readyToast': 'HD siap — putar atau simpan di aplikasi',
  'home.cancelled': 'Convert dibatalkan',
  'home.prepareFailed': 'Tidak dapat menyiapkan video',
  'home.shareFailed': 'Tidak dapat membuka Bagikan',
  'home.saved': 'Disimpan ke Galeri (Embrace HD)',
  'home.saveFailed': 'Tidak dapat menyimpan video',
  'home.selectedDuration': 'Dipilih · {sec} dtk · buka Edit untuk crop, trim, atau suara',
  'home.selectedName': 'Dipilih: {name}',
  'home.readyConvert': 'Siap · ketuk Convert{name}',
  'home.pickFailed': 'Tidak dapat memilih media',
  'home.shareTitle': 'Bagikan video',
  'edit.title': 'Edit',
  'edit.save': 'Simpan',
  'edit.saveSub': 'Kembali ke Beranda untuk Convert ke HD',
  'edit.emptyTitle': 'Belum ada video dipilih',
  'edit.emptyCopy':
    'Pilih video di Beranda dulu, lalu buka Edit untuk crop, trim, merek, atau ubah suara.',
  'edit.selectedDuration': 'Dipilih · video {sec} dtk',
  'edit.needMusic': 'Pilih file musik di Sound, atau matikan Mute',
  'edit.change': 'Ganti',
  'edit.selectedVideo': 'Video dipilih',
  'edit.pause': 'Jeda pratinjau',
  'edit.play': 'Putar pratinjau',
  'edit.crop': 'Potong tepi',
  'edit.cropHint': 'Potong bingkai dari tepi mana pun',
  'edit.top': 'Atas',
  'edit.bottom': 'Bawah',
  'edit.left': 'Kiri',
  'edit.right': 'Kanan',
  'edit.trim': 'Potong / Trim',
  'edit.trimHint': 'Simpan hanya sebagian timeline',
  'edit.start': 'Mulai',
  'edit.end': 'Akhir',
  'edit.keep': 'Simpan {time}',
  'edit.keepOf': 'Simpan {keep} dari {total}',
  'edit.trim90': 'Trim hingga 90 detik atau kurang sebelum Convert.',
  'edit.brand': 'Merek',
  'edit.brandHint': 'Tambahkan logo dan nomor telepon bisnis',
  'edit.changeLogo': 'Ganti logo · {name}',
  'edit.selectLogo': 'Pilih logo dari perangkat',
  'edit.removeLogo': 'Hapus logo',
  'edit.logoHint': 'PNG, JPG, atau WebP. Seret logo ke mana saja di video.',
  'edit.logoSize': 'Ukuran logo',
  'edit.selectedLogo': 'Logo dipilih',
  'edit.phone': 'Telepon bisnis / keterangan',
  'edit.phonePlaceholder': '909090990\n988989898',
  'edit.phoneHint': 'Satu nomor atau keterangan per baris. Ditampilkan di kanan bawah setelah Convert.',
  'edit.phoneColor': 'Warna teks',
  'edit.phoneSize': 'Ukuran huruf',
  'edit.sound': 'Suara',
  'edit.soundHint': 'Pertahankan suara asli, bisukan, atau tambah musik dari file',
  'edit.mute': 'Bisukan video',
  'edit.on': 'Nyala',
  'edit.off': 'Mati',
  'edit.muteFile': 'Audio asli dibisukan — musik file Anda diputar di pratinjau.',
  'edit.muteOn': 'Mute nyala — Convert akan menghapus audio asli.',
  'edit.muteOff': 'Mute mati — pratinjau memutar audio asli video.',
  'edit.fromFiles': 'Dari file Anda',
  'edit.changeMusic': 'Ganti musik · {name}',
  'edit.selectMusic': 'Pilih musik dari perangkat',
  'edit.audioStart': 'Awal audio',
  'edit.use': 'Pakai',
  'edit.matchesTrim': 'Sesuai panjang Cut/Trim{track}. Geser untuk memilih bagian lagu.',
  'edit.track': ' · trek {time}',
  'edit.previewAudio': 'Pratinjau cuplikan audio',
  'edit.logoFailed': 'Tidak dapat membuka gambar logo',
  'edit.audioFailed': 'Tidak dapat membuka file audio',
  'convert.uploading': 'Mengunggah video…',
  'convert.uploaded': 'Terunggah',
  'convert.converting': 'Mengonversi ke HD…',
  'convert.converted': 'Selesai convert',
  'convert.saving': 'Menyimpan video HD…',
  'convert.saved': 'Tersimpan',
  'convert.failed': 'Convert gagal',
  'convert.preparing': 'Menyiapkan video HD Anda',
  'convert.keepOpen':
    'Biarkan layar ini terbuka. Video diunggah, di-convert di server, lalu disimpan di aplikasi agar bisa diputar atau disimpan.',
  'convert.abort': 'Batalkan',
  'convert.ok': 'OK',
  'convert.progressAria': 'Progres convert',
  'quality.title': 'Pilih kualitas',
  'quality.hint': 'Kualitas lebih tinggi membutuhkan waktu convert lebih lama.',
  'quality.proceed': 'Lanjut',
  'quality.cancel': 'Batal',
  'quality.time': 'Waktu convert: {time}',
  'quality.fast': 'Cepat',
  'quality.fastSub': 'Kualitas dasar',
  'quality.optimal': 'Optimal',
  'quality.optimalSub': 'Kualitas terbaik',
  'quality.slow': 'Lambat',
  'quality.slowSub': 'Kualitas paling halus',
  'quality.aboutSec': 'Sekitar {sec} dtk',
  'quality.aboutMin': 'Sekitar {min} mnt',
  'quality.aboutOneMin': 'Sekitar 1 mnt',
  'quality.aria': 'Pilih kualitas convert',
  'delivered.ready': 'Siap',
  'delivered.done': 'Selesai',
  'delivered.title': 'Video HD Anda siap',
  'delivered.finished': 'Convert selesai',
  'delivered.body':
    'Video HD Anda siap di aplikasi. Bagikan ke mana saja, atau Simpan salinan ke Galeri.',
  'delivered.noPreview': 'Convert selesai, tetapi file pratinjau tidak tersedia di aplikasi.',
  'delivered.share': 'Bagikan',
  'delivered.save': 'Simpan',
  'delivered.previous': 'Sebelumnya',
  'delivered.next': 'Berikutnya',
  'delivered.part': 'Bagian {part} dari {total}',
  'wa.eyebrow': 'Satu langkah cepat',
  'wa.title': 'Hubungkan WhatsApp Anda',
  'wa.body': 'Ketuk tombol, tekan Kirim di WhatsApp, lalu kembali ke sini. Video HD Anda akan masuk ke chat itu.',
  'wa.activate': 'Buka WhatsApp',
  'wa.sent': 'Sudah dikirim ke WhatsApp Anda.',
  'wa.failed': 'Pengiriman WhatsApp gagal. Video Anda ada di aplikasi.',
  'wa.limit': 'Anda sudah memakai semua {limit} konversi hari ini. Coba lagi besok.',
};

const hi: Messages = {
  ...en,
  'language.title': 'अपनी भाषा चुनें',
  'language.subtitle': 'इसे बाद में सेटिंग्स में बदल सकते हैं।',
  'language.continue': 'जारी रखें',
  'whatsNew.update': 'अपडेट',
  'whatsNew.title': 'Embrace HD में नया क्या है',
  'whatsNew.free': 'मुफ़्त: असीमित कन्वर्ज़न, आपके फ़ोन में सेव',
  'whatsNew.premium': 'Premium: प्रतिदिन 4 असली HD वीडियो कन्वर्ज़न, आपके WhatsApp पर डिलीवर',
  'whatsNew.length': '90 सेकंड तक के वीडियो',
  'whatsNew.gotIt': 'समझ गया',
  'settings.language': 'भाषा',
  'settings.languageHint': 'ऐप नोट्स आपकी चुनी हुई भाषा में दिखेंगे।',
  'settings.title': 'सेटिंग्स',
  'settings.account': 'खाता',
  'settings.guest': 'अतिथि',
  'settings.signOut': 'साइन आउट',
  'settings.signingOut': 'साइन आउट हो रहा है…',
  'settings.about': 'EmbraceHD के बारे में',
  'settings.aboutCopy':
    'WhatsApp स्टेटस के लिए HD वीडियो बनाएँ — डिवाइस पर क्रॉप, ट्रिम और साउंड करें, फिर कन्वर्ट करके शेयर करें।',
  'settings.version': 'संस्करण',
  'settings.danger': 'खतरनाक क्षेत्र',
  'settings.delete': 'खाता हटाएँ',
  'settings.deleting': 'खाता हटाया जा रहा है…',
  'settings.deleteHint': 'यह खाता स्थायी रूप से हट जाता है और आप साइन आउट हो जाते हैं।',
  'settings.deleteConfirm': 'खाता हटाएँ?',
  'settings.deleteBody':
    'यह आपका Embrace HD खाता और उससे जुड़ा डेटा स्थायी रूप से हटा देगा, फिर साइन आउट कर देगा। इसे वापस नहीं किया जा सकता।',
  'settings.deleteFailed': 'खाता नहीं हटाया जा सका',
  'settings.cancel': 'रद्द करें',
  'settings.continue': 'जारी रखें',
  'settings.subscription': 'सदस्यता',
  'settings.unlockPremium': 'प्रीमियम अनलॉक करें',
  'premium.sub':
    'Premium आपका HD वीडियो सीधे आपके WhatsApp पर भेजता है। {store} में रद्द न करने तक हर महीने अपने आप रिन्यू होता है।',
  'premium.storePlay': 'Google Play सदस्यताएँ',
  'premium.storeApple': 'आपकी Apple ID सदस्यताएँ',
  'premium.storeGeneric': 'आपकी स्टोर सदस्यताएँ',
  'premium.length': 'अवधि: {length}',
  'premium.autoRenew': 'अपने आप रिन्यू',
  'premium.price': 'कीमत: {price}',
  'premium.dailyConverts': 'प्रतिदिन 4 असली HD वीडियो कन्वर्ज़न, आपके WhatsApp पर डिलीवर',
  'premium.subscribe': 'सदस्यता — {plan}',
  'premium.buy': 'खरीदें — {plan}',
  'premium.restore': 'खरीदारी पुनर्स्थापित करें',
  'premium.privacy': 'गोपनीयता नीति',
  'premium.terms': 'उपयोग की शर्तें (EULA)',
  'premium.failed': 'खरीद असफल',
  'premium.member': 'प्रीमियम सदस्य',
  'premium.memberOne': 'प्रीमियम सदस्य ({count} कन्वर्ज़न आज शेष)',
  'premium.memberMany': 'प्रीमियम सदस्य ({count} कन्वर्ज़न आज शेष)',
  'appUpdate.eyebrow': 'अपडेट',
  'appUpdate.titleAvailable': 'नया संस्करण उपलब्ध है',
  'appUpdate.titleReady': 'अपडेट तैयार है',
  'appUpdate.messageAvailable': 'नया संस्करण उपलब्ध है। अभी अपडेट करें या बाद में।',
  'appUpdate.messageReady': 'अपडेट डाउनलोड हो गया — इंस्टॉल करने के लिए रीस्टार्ट करें।',
  'appUpdate.later': 'बाद में',
  'appUpdate.update': 'अपडेट',
  'appUpdate.restart': 'रीस्टार्ट',
  'tabs.home': 'होम',
  'tabs.edit': 'एडिट',
  'tabs.settings': 'सेटिंग्स',
  'tabs.library': 'लाइब्रेरी',
  'home.upload': 'मीडिया अपलोड करें',
  'home.uploadSub': 'WhatsApp स्टेटस के लिए वीडियो चुनने हेतु टैप करें',
  'home.mediaSelected': 'मीडिया चुना गया',
  'home.convert': 'HD में कन्वर्ट करें',
  'home.convertBusy': 'प्रोसेस हो रहा है…',
  'home.convertSub': 'ऑटो HD · 90 सेकंड तक',
  'home.trimNeeded': '90 सेकंड से लंबा है। कन्वर्ट से पहले एडिट में ट्रिम करें।',
  'home.trimToast': 'यह वीडियो 90 सेकंड से लंबा है। एडिट में ट्रिम करें, फिर कन्वर्ट करें।',
  'home.selectFirst': 'पहले वीडियो चुनें, फिर HD में कन्वर्ट करें पर टैप करें',
  'home.sessionFailed': 'सेशन शुरू नहीं हो सका — कनेक्शन जाँचें और फिर कोशिश करें।',
  'home.needMusic': 'एडिट टैब के साउंड में म्यूज़िक फ़ाइल चुनें, या म्यूट बंद करें',
  'home.needOnline': 'एडिट सेटिंग्स के लिए ऑनलाइन कन्वर्ट चाहिए — API जोड़ें या एडिट हटाएँ',
  'home.previewMissing': 'कन्वर्ट पूरा हुआ लेकिन HD फ़ाइल ऐप में नहीं आई। फिर कोशिश करें।',
  'home.readyToast': 'HD तैयार — ऐप में चलाएँ या सेव करें',
  'home.cancelled': 'कन्वर्ट रद्द हुआ',
  'home.prepareFailed': 'वीडियो तैयार नहीं हो सका',
  'home.shareFailed': 'शेयर नहीं खुल सका',
  'home.saved': 'गैलरी में सेव हुआ (Embrace HD)',
  'home.saveFailed': 'वीडियो सेव नहीं हो सका',
  'home.selectedDuration': 'चुना गया · {sec} सेकंड · क्रॉप, ट्रिम या साउंड के लिए एडिट खोलें',
  'home.selectedName': 'चुना गया: {name}',
  'home.readyConvert': 'तैयार · कन्वर्ट टैप करें{name}',
  'home.pickFailed': 'मीडिया नहीं चुन सके',
  'home.shareTitle': 'वीडियो शेयर करें',
  'edit.title': 'एडिट',
  'edit.save': 'सेव',
  'edit.saveSub': 'HD कन्वर्ट के लिए होम पर लौटें',
  'edit.emptyTitle': 'कोई वीडियो नहीं चुना गया',
  'edit.emptyCopy':
    'पहले होम पर वीडियो चुनें, फिर क्रॉप, ट्रिम, ब्रांड या साउंड बदलने के लिए एडिट खोलें।',
  'edit.selectedDuration': 'चुना गया · {sec} सेकंड वीडियो',
  'edit.needMusic': 'साउंड में म्यूज़िक फ़ाइल चुनें, या म्यूट बंद करें',
  'edit.change': 'बदलें',
  'edit.selectedVideo': 'चुना गया वीडियो',
  'edit.pause': 'प्रीव्यू रोकें',
  'edit.play': 'प्रीव्यू चलाएँ',
  'edit.crop': 'किनारे क्रॉप करें',
  'edit.cropHint': 'किसी भी किनारे से फ़्रेम काटें',
  'edit.top': 'ऊपर',
  'edit.bottom': 'नीचे',
  'edit.left': 'बायाँ',
  'edit.right': 'दायाँ',
  'edit.trim': 'काटें / ट्रिम',
  'edit.trimHint': 'टाइमलाइन का केवल कुछ हिस्सा रखें',
  'edit.start': 'शुरुआत',
  'edit.end': 'अंत',
  'edit.keep': 'रखें {time}',
  'edit.keepOf': '{total} में से {keep} रखें',
  'edit.trim90': 'कन्वर्ट से पहले 90 सेकंड या कम तक ट्रिम करें।',
  'edit.brand': 'ब्रांड',
  'edit.brandHint': 'अपना लोगो और बिज़नेस फ़ोन नंबर जोड़ें',
  'edit.changeLogo': 'लोगो बदलें · {name}',
  'edit.selectLogo': 'डिवाइस से लोगो चुनें',
  'edit.removeLogo': 'लोगो हटाएँ',
  'edit.logoHint': 'PNG, JPG या WebP। लोगो को वीडियो पर कहीं भी खींचें।',
  'edit.logoSize': 'लोगो का आकार',
  'edit.selectedLogo': 'चुना गया लोगो',
  'edit.phone': 'बिज़नेस फ़ोन / कैप्शन',
  'edit.phonePlaceholder': '909090990\n988989898',
  'edit.phoneHint': 'प्रति पंक्ति एक नंबर या कैप्शन। कन्वर्ट के बाद निचले दाएँ भाग में दिखेगा।',
  'edit.phoneColor': 'टेक्स्ट रंग',
  'edit.phoneSize': 'फ़ॉन्ट आकार',
  'edit.sound': 'साउंड',
  'edit.soundHint': 'मूल आवाज़ रखें, म्यूट करें, या फ़ाइल से म्यूज़िक जोड़ें',
  'edit.mute': 'वीडियो म्यूट करें',
  'edit.on': 'चालू',
  'edit.off': 'बंद',
  'edit.muteFile': 'मूल ऑडियो म्यूट है — आपकी फ़ाइल का म्यूज़िक प्रीव्यू में चलता है।',
  'edit.muteOn': 'म्यूट चालू है — कन्वर्ट मूल ऑडियो हटा देगा।',
  'edit.muteOff': 'म्यूट बंद है — प्रीव्यू वीडियो का मूल ऑडियो चलाता है।',
  'edit.fromFiles': 'आपकी फ़ाइलों से',
  'edit.changeMusic': 'म्यूज़िक बदलें · {name}',
  'edit.selectMusic': 'डिवाइस से म्यूज़िक चुनें',
  'edit.audioStart': 'ऑडियो शुरुआत',
  'edit.use': 'उपयोग',
  'edit.matchesTrim': 'आपकी कट/ट्रिम लंबाई से मेल खाता है{track}। गाने का हिस्सा चुनने के लिए खींचें।',
  'edit.track': ' · ट्रैक {time}',
  'edit.previewAudio': 'ऑडियो अंश सुनें',
  'edit.logoFailed': 'लोगो इमेज नहीं खुल सकी',
  'edit.audioFailed': 'ऑडियो फ़ाइल नहीं खुल सकी',
  'convert.uploading': 'वीडियो अपलोड हो रहा है…',
  'convert.uploaded': 'अपलोड हो गया',
  'convert.converting': 'HD में कन्वर्ट हो रहा है…',
  'convert.converted': 'कन्वर्ट हो गया',
  'convert.saving': 'HD वीडियो सेव हो रहा है…',
  'convert.saved': 'सेव हो गया',
  'convert.failed': 'कन्वर्ट असफल',
  'convert.preparing': 'आपका HD वीडियो तैयार हो रहा है',
  'convert.keepOpen':
    'यह स्क्रीन खुली रखें। वीडियो अपलोड होता है, सर्वर पर कन्वर्ट होता है, फिर ऐप में सेव होता है ताकि आप चला या सेव कर सकें।',
  'convert.abort': 'रोकें',
  'convert.ok': 'ठीक',
  'convert.progressAria': 'कन्वर्ट प्रगति',
  'quality.title': 'क्वालिटी चुनें',
  'quality.hint': 'ज़्यादा क्वालिटी में कन्वर्ट होने में अधिक समय लगता है।',
  'quality.proceed': 'आगे बढ़ें',
  'quality.cancel': 'रद्द करें',
  'quality.time': 'कन्वर्ट समय: {time}',
  'quality.fast': 'तेज़',
  'quality.fastSub': 'बेसिक क्वालिटी',
  'quality.optimal': 'ऑप्टिमल',
  'quality.optimalSub': 'सर्वश्रेष्ठ क्वालिटी',
  'quality.slow': 'धीमा',
  'quality.slowSub': 'सबसे बढ़िया क्वालिटी',
  'quality.aboutSec': 'लगभग {sec} सेकंड',
  'quality.aboutMin': 'लगभग {min} मिनट',
  'quality.aboutOneMin': 'लगभग 1 मिनट',
  'quality.aria': 'कन्वर्ट क्वालिटी चुनें',
  'delivered.ready': 'तैयार',
  'delivered.done': 'हो गया',
  'delivered.title': 'आपका HD वीडियो तैयार है',
  'delivered.finished': 'कन्वर्ट पूरा हुआ',
  'delivered.body':
    'आपका HD वीडियो ऐप में तैयार है। कहीं भी शेयर करें, या गैलरी में कॉपी सेव करें।',
  'delivered.noPreview': 'कन्वर्ट पूरा हुआ, लेकिन ऐप में प्रीव्यू फ़ाइल उपलब्ध नहीं है।',
  'delivered.share': 'शेयर',
  'delivered.save': 'सेव',
  'delivered.previous': 'पिछला',
  'delivered.next': 'अगला',
  'delivered.part': 'भाग {part} / {total}',
  'wa.eyebrow': 'एक छोटा कदम',
  'wa.title': 'अपना WhatsApp जोड़ें',
  'wa.body': 'बटन दबाएँ, WhatsApp में Send दबाएँ, फिर यहाँ वापस आएँ। आपके HD वीडियो उसी चैट में आएँगे।',
  'wa.activate': 'WhatsApp खोलें',
  'wa.sent': 'आपके WhatsApp पर भेज दिया गया।',
  'wa.failed': 'WhatsApp पर भेजना विफल रहा। आपका वीडियो ऐप में है।',
  'wa.limit': 'आज के सभी {limit} कन्वर्ट इस्तेमाल हो गए। कल फिर कोशिश करें।',
};

const ms: Messages = {
  ...en,
  'language.title': 'Pilih bahasa anda',
  'language.subtitle': 'Anda boleh menukarnya kemudian dalam Tetapan.',
  'language.continue': 'Teruskan',
  'whatsNew.update': 'Kemas kini',
  'whatsNew.title': 'Apa yang baharu dalam Embrace HD',
  'whatsNew.free': 'Percuma: penukaran tanpa had, disimpan dalam telefon anda',
  'whatsNew.premium': 'Premium: 4 penukaran video HD sebenar sehari, dihantar ke WhatsApp anda',
  'whatsNew.length': 'Video sehingga 90 saat',
  'whatsNew.gotIt': 'Faham',
  'settings.language': 'Bahasa',
  'settings.languageHint': 'Nota aplikasi mengikut bahasa yang anda pilih.',
  'settings.title': 'Tetapan',
  'settings.account': 'Akaun',
  'settings.guest': 'Tetamu',
  'settings.signOut': 'Log keluar',
  'settings.signingOut': 'Sedang log keluar…',
  'settings.about': 'Perihal EmbraceHD',
  'settings.aboutCopy':
    'Cipta video HD sedia Status WhatsApp — pangkas, trim dan bunyi pada peranti, kemudian convert dan kongsi.',
  'settings.version': 'Versi',
  'settings.danger': 'Zon berbahaya',
  'settings.delete': 'Padam akaun',
  'settings.deleting': 'Memadam akaun…',
  'settings.deleteHint': 'Memadam akaun ini secara kekal dan log keluar anda.',
  'settings.deleteConfirm': 'Padam akaun?',
  'settings.deleteBody':
    'Ini memadam akaun Embrace HD anda dan data yang disimpan secara kekal, kemudian log keluar. Tindakan ini tidak boleh dibuat asal.',
  'settings.deleteFailed': 'Tidak dapat memadam akaun',
  'settings.cancel': 'Batal',
  'settings.continue': 'Teruskan',
  'settings.subscription': 'Langganan',
  'settings.unlockPremium': 'Buka Premium',
  'premium.sub':
    'Premium menghantar video HD anda terus ke WhatsApp anda. Diperbaharui setiap bulan melainkan dibatalkan dalam {store}.',
  'premium.storePlay': 'langganan Google Play',
  'premium.storeApple': 'langganan Apple ID anda',
  'premium.storeGeneric': 'langganan gedung anda',
  'premium.length': 'Tempoh: {length}',
  'premium.autoRenew': 'Pembaharuan automatik',
  'premium.price': 'Harga: {price}',
  'premium.dailyConverts': '4 penukaran video HD sebenar sehari, dihantar ke WhatsApp anda',
  'premium.subscribe': 'Langgan — {plan}',
  'premium.buy': 'Beli — {plan}',
  'premium.restore': 'Pulihkan pembelian',
  'premium.privacy': 'Dasar Privasi',
  'premium.terms': 'Terma Penggunaan (EULA)',
  'premium.failed': 'Pembelian gagal',
  'premium.member': 'Ahli Premium',
  'premium.memberOne': 'Ahli Premium ({count} Penukaran berbaki hari ini)',
  'premium.memberMany': 'Ahli Premium ({count} Penukaran berbaki hari ini)',
  'appUpdate.eyebrow': 'Kemas kini',
  'appUpdate.titleAvailable': 'Versi baharu tersedia',
  'appUpdate.titleReady': 'Kemas kini sedia',
  'appUpdate.messageAvailable': 'Versi baharu tersedia. Anda boleh kemas kini sekarang atau kemudian.',
  'appUpdate.messageReady': 'Kemas kini telah dimuat turun — mulakan semula untuk memasang.',
  'appUpdate.later': 'Kemudian',
  'appUpdate.update': 'Kemas kini',
  'appUpdate.restart': 'Mulakan semula',
  'tabs.home': 'Laman utama',
  'tabs.edit': 'Edit',
  'tabs.settings': 'Tetapan',
  'tabs.library': 'Pustaka',
  'home.upload': 'Muat naik Media',
  'home.uploadSub': 'Ketik untuk pilih video Status WhatsApp',
  'home.mediaSelected': 'Media dipilih',
  'home.convert': 'Convert ke HD',
  'home.convertBusy': 'Memproses…',
  'home.convertSub': 'Auto HD · sehingga 90s',
  'home.trimNeeded': 'Lebih daripada 90 saat. Buka Edit dan trim sebelum Convert.',
  'home.trimToast': 'Video ini lebih daripada 90 saat. Trim dalam Edit, kemudian convert.',
  'home.selectFirst': 'Pilih video dahulu, kemudian ketik Convert ke HD',
  'home.sessionFailed': 'Tidak dapat memulakan sesi — semak sambungan dan cuba lagi.',
  'home.needMusic': 'Pilih fail muzik dalam Sound pada tab Edit, atau matikan Mute',
  'home.needOnline': 'Tetapan edit memerlukan Convert dalam talian — sambung API atau buang edit',
  'home.previewMissing': 'Convert selesai tetapi fail HD tidak dikembalikan ke aplikasi. Cuba lagi.',
  'home.readyToast': 'HD sedia — main atau simpan dalam aplikasi',
  'home.cancelled': 'Convert dibatalkan',
  'home.prepareFailed': 'Tidak dapat menyediakan video',
  'home.shareFailed': 'Tidak dapat membuka Kongsi',
  'home.saved': 'Disimpan ke Galeri (Embrace HD)',
  'home.saveFailed': 'Tidak dapat menyimpan video',
  'home.selectedDuration': 'Dipilih · {sec}s · buka Edit untuk crop, trim atau bunyi',
  'home.selectedName': 'Dipilih: {name}',
  'home.readyConvert': 'Sedia · ketik Convert{name}',
  'home.pickFailed': 'Tidak dapat memilih media',
  'home.shareTitle': 'Kongsi video',
  'edit.title': 'Edit',
  'edit.save': 'Simpan',
  'edit.saveSub': 'Kembali ke Laman utama untuk Convert ke HD',
  'edit.emptyTitle': 'Tiada video dipilih',
  'edit.emptyCopy':
    'Pilih video di Laman utama dahulu, kemudian buka Edit untuk crop, trim, jenama atau tukar bunyi.',
  'edit.selectedDuration': 'Dipilih · video {sec}s',
  'edit.needMusic': 'Pilih fail muzik dalam Sound, atau matikan Mute',
  'edit.change': 'Tukar',
  'edit.selectedVideo': 'Video dipilih',
  'edit.pause': 'Jeda pratonton',
  'edit.play': 'Main pratonton',
  'edit.crop': 'Pangkas tepi',
  'edit.cropHint': 'Pangkas bingkai dari mana-mana tepi',
  'edit.top': 'Atas',
  'edit.bottom': 'Bawah',
  'edit.left': 'Kiri',
  'edit.right': 'Kanan',
  'edit.trim': 'Potong / Trim',
  'edit.trimHint': 'Simpan hanya sebahagian garis masa',
  'edit.start': 'Mula',
  'edit.end': 'Tamat',
  'edit.keep': 'Simpan {time}',
  'edit.keepOf': 'Simpan {keep} daripada {total}',
  'edit.trim90': 'Trim kepada 90 saat atau kurang sebelum Convert.',
  'edit.brand': 'Jenama',
  'edit.brandHint': 'Tambah logo dan nombor telefon perniagaan',
  'edit.changeLogo': 'Tukar logo · {name}',
  'edit.selectLogo': 'Pilih logo dari peranti',
  'edit.removeLogo': 'Buang logo',
  'edit.logoHint': 'PNG, JPG atau WebP. Seret logo ke mana-mana pada video.',
  'edit.logoSize': 'Saiz logo',
  'edit.selectedLogo': 'Logo dipilih',
  'edit.phone': 'Telefon perniagaan / kapsyen',
  'edit.phonePlaceholder': '909090990\n988989898',
  'edit.phoneHint': 'Satu nombor atau kapsyen setiap baris. Dipaparkan di kanan bawah selepas Convert.',
  'edit.phoneColor': 'Warna teks',
  'edit.phoneSize': 'Saiz fon',
  'edit.sound': 'Bunyi',
  'edit.soundHint': 'Kekalkan bunyi asal, senyap, atau tambah muzik dari fail',
  'edit.mute': 'Senyapkan video',
  'edit.on': 'Hidup',
  'edit.off': 'Mati',
  'edit.muteFile': 'Audio asal disenyapkan — muzik fail anda dimainkan dalam pratonton.',
  'edit.muteOn': 'Mute hidup — Convert akan buang audio asal.',
  'edit.muteOff': 'Mute mati — pratonton memainkan audio asal video.',
  'edit.fromFiles': 'Dari fail anda',
  'edit.changeMusic': 'Tukar muzik · {name}',
  'edit.selectMusic': 'Pilih muzik dari peranti',
  'edit.audioStart': 'Mula audio',
  'edit.use': 'Guna',
  'edit.matchesTrim': 'Sepadan dengan panjang Cut/Trim{track}. Seret untuk pilih bahagian lagu.',
  'edit.track': ' · trek {time}',
  'edit.previewAudio': 'Pratonton segmen audio',
  'edit.logoFailed': 'Tidak dapat membuka imej logo',
  'edit.audioFailed': 'Tidak dapat membuka fail audio',
  'convert.uploading': 'Memuat naik video…',
  'convert.uploaded': 'Dimuat naik',
  'convert.converting': 'Menukar ke HD…',
  'convert.converted': 'Selesai convert',
  'convert.saving': 'Menyimpan video HD…',
  'convert.saved': 'Disimpan',
  'convert.failed': 'Convert gagal',
  'convert.preparing': 'Menyediakan video HD anda',
  'convert.keepOpen':
    'Biarkan skrin ini terbuka. Video dimuat naik, ditukar di pelayan, kemudian disimpan dalam aplikasi supaya anda boleh main atau simpan.',
  'convert.abort': 'Henti',
  'convert.ok': 'OK',
  'convert.progressAria': 'Kemajuan convert',
  'quality.title': 'Pilih kualiti',
  'quality.hint': 'Kualiti lebih tinggi mengambil masa convert lebih lama.',
  'quality.proceed': 'Teruskan',
  'quality.cancel': 'Batal',
  'quality.time': 'Masa convert: {time}',
  'quality.fast': 'Pantas',
  'quality.fastSub': 'Kualiti asas',
  'quality.optimal': 'Optimum',
  'quality.optimalSub': 'Kualiti terbaik',
  'quality.slow': 'Perlahan',
  'quality.slowSub': 'Kualiti paling halus',
  'quality.aboutSec': 'Kira-kira {sec} saat',
  'quality.aboutMin': 'Kira-kira {min} min',
  'quality.aboutOneMin': 'Kira-kira 1 min',
  'quality.aria': 'Pilih kualiti convert',
  'delivered.ready': 'Sedia',
  'delivered.done': 'Selesai',
  'delivered.title': 'Video HD anda sudah sedia',
  'delivered.finished': 'Convert selesai',
  'delivered.body':
    'Video HD anda sedia dalam aplikasi. Kongsi ke mana-mana, atau Simpan salinan ke Galeri.',
  'delivered.noPreview': 'Convert selesai, tetapi fail pratonton tidak tersedia dalam aplikasi.',
  'delivered.share': 'Kongsi',
  'delivered.save': 'Simpan',
  'delivered.previous': 'Sebelumnya',
  'delivered.next': 'Seterusnya',
  'delivered.part': 'Bahagian {part} daripada {total}',
  'wa.eyebrow': 'Satu langkah mudah',
  'wa.title': 'Sambungkan WhatsApp anda',
  'wa.body': 'Ketik butang, tekan Hantar dalam WhatsApp, kemudian kembali ke sini. Video HD anda akan tiba dalam sembang itu.',
  'wa.activate': 'Buka WhatsApp',
  'wa.sent': 'Telah dihantar ke WhatsApp anda.',
  'wa.failed': 'Penghantaran WhatsApp gagal. Video anda ada dalam aplikasi.',
  'wa.limit': 'Anda telah menggunakan kesemua {limit} penukaran hari ini. Cuba lagi esok.',
};

const ur: Messages = {
  ...en,
  'language.title': 'اپنی زبان منتخب کریں',
  'language.subtitle': 'آپ اسے بعد میں سیٹنگز میں بدل سکتے ہیں۔',
  'language.continue': 'جاری رکھیں',
  'whatsNew.update': 'اپ ڈیٹ',
  'whatsNew.title': 'Embrace HD میں نیا کیا ہے',
  'whatsNew.free': 'مفت: لامحدود کنورژن، آپ کے فون میں محفوظ',
  'whatsNew.premium': 'Premium: روزانہ 4 اصلی HD ویڈیو کنورژن، آپ کے WhatsApp پر ڈیلیور',
  'whatsNew.length': '90 سیکنڈ تک کی ویڈیوز',
  'whatsNew.gotIt': 'سمجھ گیا',
  'settings.language': 'زبان',
  'settings.languageHint': 'ایپ نوٹس آپ کی منتخب زبان میں دکھائی دیں گے۔',
  'settings.title': 'سیٹنگز',
  'settings.account': 'اکاؤنٹ',
  'settings.guest': 'مہمان',
  'settings.signOut': 'سائن آؤٹ',
  'settings.signingOut': 'سائن آؤٹ ہو رہا ہے…',
  'settings.about': 'EmbraceHD کے بارے میں',
  'settings.aboutCopy':
    'WhatsApp اسٹیٹس کے لیے HD ویڈیو بنائیں — ڈیوائس پر کراپ، ٹرم اور ساؤنڈ کریں، پھر کنورٹ کر کے شیئر کریں۔',
  'settings.version': 'ورژن',
  'settings.danger': 'خطرناک حصہ',
  'settings.delete': 'اکاؤنٹ حذف کریں',
  'settings.deleting': 'اکاؤنٹ حذف ہو رہا ہے…',
  'settings.deleteHint': 'یہ اکاؤنٹ مستقل طور پر حذف ہو جاتا ہے اور آپ سائن آؤٹ ہو جاتے ہیں۔',
  'settings.deleteConfirm': 'اکاؤنٹ حذف کریں؟',
  'settings.deleteBody':
    'اس سے آپ کا Embrace HD اکاؤنٹ اور محفوظ ڈیٹا مستقل طور پر حذف ہو جائے گا، پھر آپ سائن آؤٹ ہو جائیں گے۔ اسے واپس نہیں کیا جا سکتا۔',
  'settings.deleteFailed': 'اکاؤنٹ حذف نہیں ہو سکا',
  'settings.cancel': 'منسوخ',
  'settings.continue': 'جاری رکھیں',
  'settings.subscription': 'سبسکرپشن',
  'settings.unlockPremium': 'پریمیم کھولیں',
  'premium.sub':
    'Premium آپ کی HD ویڈیو سیدھی آپ کے WhatsApp پر بھیجتا ہے۔ {store} میں منسوخ نہ کرنے تک ہر ماہ خود تجدید ہوتی ہے۔',
  'premium.storePlay': 'Google Play سبسکرپشنز',
  'premium.storeApple': 'آپ کی Apple ID سبسکرپشنز',
  'premium.storeGeneric': 'آپ کی اسٹور سبسکرپشنز',
  'premium.length': 'مدت: {length}',
  'premium.autoRenew': 'خود تجدید',
  'premium.price': 'قیمت: {price}',
  'premium.dailyConverts': 'روزانہ 4 اصلی HD ویڈیو کنورژن، آپ کے WhatsApp پر ڈیلیور',
  'premium.subscribe': 'سبسکرائب — {plan}',
  'premium.buy': 'خریدیں — {plan}',
  'premium.restore': 'خریداریاں بحال کریں',
  'premium.privacy': 'رازداری کی پالیسی',
  'premium.terms': 'استعمال کی شرائط (EULA)',
  'premium.failed': 'خریداری ناکام',
  'premium.member': 'پریمیم ممبر',
  'premium.memberOne': 'پریمیم ممبر ({count} کنورژن آج باقی)',
  'premium.memberMany': 'پریمیم ممبر ({count} کنورژن آج باقی)',
  'appUpdate.eyebrow': 'اپ ڈیٹ',
  'appUpdate.titleAvailable': 'نیا ورژن دستیاب ہے',
  'appUpdate.titleReady': 'اپ ڈیٹ تیار ہے',
  'appUpdate.messageAvailable': 'نیا ورژن دستیاب ہے۔ اب اپ ڈیٹ کریں یا بعد میں۔',
  'appUpdate.messageReady': 'اپ ڈیٹ ڈاؤن لوڈ ہو گیا — انسٹال کرنے کے لیے ری اسٹارٹ کریں۔',
  'appUpdate.later': 'بعد میں',
  'appUpdate.update': 'اپ ڈیٹ',
  'appUpdate.restart': 'ری اسٹارٹ',
  'tabs.home': 'ہوم',
  'tabs.edit': 'ایڈٹ',
  'tabs.settings': 'سیٹنگز',
  'tabs.library': 'لائبریری',
  'home.upload': 'میڈیا اپ لوڈ کریں',
  'home.uploadSub': 'WhatsApp اسٹیٹس کے لیے ویڈیو منتخب کرنے کے لیے ٹیپ کریں',
  'home.mediaSelected': 'میڈیا منتخب ہو گیا',
  'home.convert': 'HD میں کنورٹ کریں',
  'home.convertBusy': 'پروسیس ہو رہا ہے…',
  'home.convertSub': 'آٹو HD · 90 سیکنڈ تک',
  'home.trimNeeded': '90 سیکنڈ سے لمبا ہے۔ کنورٹ سے پہلے ایڈٹ میں ٹرم کریں۔',
  'home.trimToast': 'یہ ویڈیو 90 سیکنڈ سے لمبی ہے۔ ایڈٹ میں ٹرم کریں، پھر کنورٹ کریں۔',
  'home.selectFirst': 'پہلے ویڈیو منتخب کریں، پھر HD میں کنورٹ کریں پر ٹیپ کریں',
  'home.sessionFailed': 'سیشن شروع نہیں ہو سکا — کنکشن چیک کریں اور دوبارہ کوشش کریں۔',
  'home.needMusic': 'ایڈٹ ٹیب کے ساؤنڈ میں میوزک فائل منتخب کریں، یا میوٹ بند کریں',
  'home.needOnline': 'ایڈٹ سیٹنگز کے لیے آن لائن کنورٹ چاہیے — API جوڑیں یا ایڈٹ ہٹائیں',
  'home.previewMissing': 'کنورٹ مکمل ہوا لیکن HD فائل ایپ میں نہیں آئی۔ دوبارہ کوشش کریں۔',
  'home.readyToast': 'HD تیار — ایپ میں چلائیں یا محفوظ کریں',
  'home.cancelled': 'کنورٹ منسوخ ہو گیا',
  'home.prepareFailed': 'ویڈیو تیار نہیں ہو سکی',
  'home.shareFailed': 'شیئر نہیں کھل سکا',
  'home.saved': 'گیلری میں محفوظ ہو گیا (Embrace HD)',
  'home.saveFailed': 'ویڈیو محفوظ نہیں ہو سکی',
  'home.selectedDuration': 'منتخب · {sec} سیکنڈ · کراپ، ٹرم یا ساؤنڈ کے لیے ایڈٹ کھولیں',
  'home.selectedName': 'منتخب: {name}',
  'home.readyConvert': 'تیار · کنورٹ ٹیپ کریں{name}',
  'home.pickFailed': 'میڈیا منتخب نہیں ہو سکا',
  'home.shareTitle': 'ویڈیو شیئر کریں',
  'edit.title': 'ایڈٹ',
  'edit.save': 'محفوظ کریں',
  'edit.saveSub': 'HD کنورٹ کے لیے ہوم پر واپس جائیں',
  'edit.emptyTitle': 'کوئی ویڈیو منتخب نہیں',
  'edit.emptyCopy':
    'پہلے ہوم پر ویڈیو منتخب کریں، پھر کراپ، ٹرم، برانڈ یا ساؤنڈ بدلنے کے لیے ایڈٹ کھولیں۔',
  'edit.selectedDuration': 'منتخب · {sec} سیکنڈ ویڈیو',
  'edit.needMusic': 'ساؤنڈ میں میوزک فائل منتخب کریں، یا میوٹ بند کریں',
  'edit.change': 'بدلیں',
  'edit.selectedVideo': 'منتخب ویڈیو',
  'edit.pause': 'پیش منظر روکیں',
  'edit.play': 'پیش منظر چلائیں',
  'edit.crop': 'کنارے کراپ کریں',
  'edit.cropHint': 'کسی بھی کنارے سے فریم کاٹیں',
  'edit.top': 'اوپر',
  'edit.bottom': 'نیچے',
  'edit.left': 'بائیں',
  'edit.right': 'دائیں',
  'edit.trim': 'کاٹیں / ٹرم',
  'edit.trimHint': 'ٹائم لائن کا صرف کچھ حصہ رکھیں',
  'edit.start': 'شروع',
  'edit.end': 'اختتام',
  'edit.keep': 'رکھیں {time}',
  'edit.keepOf': '{total} میں سے {keep} رکھیں',
  'edit.trim90': 'کنورٹ سے پہلے 90 سیکنڈ یا اس سے کم تک ٹرم کریں۔',
  'edit.brand': 'برانڈ',
  'edit.brandHint': 'اپنا لوگو اور کاروباری فون نمبر شامل کریں',
  'edit.changeLogo': 'لوگو بدلیں · {name}',
  'edit.selectLogo': 'ڈیوائس سے لوگو منتخب کریں',
  'edit.removeLogo': 'لوگو ہٹائیں',
  'edit.logoHint': 'PNG، JPG یا WebP۔ لوگو کو ویڈیو پر کہیں بھی گھسیٹیں۔',
  'edit.logoSize': 'لوگو کا سائز',
  'edit.selectedLogo': 'منتخب لوگو',
  'edit.phone': 'کاروباری فون / کیپشن',
  'edit.phonePlaceholder': '909090990\n988989898',
  'edit.phoneHint': 'ہر لائن پر ایک نمبر یا کیپشن۔ کنورٹ کے بعد نچلے دائیں حصے میں دکھے گا۔',
  'edit.phoneColor': 'متن کا رنگ',
  'edit.phoneSize': 'فونٹ سائز',
  'edit.sound': 'ساؤنڈ',
  'edit.soundHint': 'اصل آواز رکھیں، میوٹ کریں، یا فائل سے میوزک شامل کریں',
  'edit.mute': 'ویڈیو میوٹ کریں',
  'edit.on': 'آن',
  'edit.off': 'آف',
  'edit.muteFile': 'اصل آڈیو میوٹ ہے — آپ کی فائل کا میوزک پیش منظر میں چلتا ہے۔',
  'edit.muteOn': 'میوٹ آن ہے — کنورٹ اصل آڈیو ہٹا دے گا۔',
  'edit.muteOff': 'میوٹ آف ہے — پیش منظر ویڈیو کی اصل آڈیو چلاتا ہے۔',
  'edit.fromFiles': 'آپ کی فائلوں سے',
  'edit.changeMusic': 'میوزک بدلیں · {name}',
  'edit.selectMusic': 'ڈیوائس سے میوزک منتخب کریں',
  'edit.audioStart': 'آڈیو شروع',
  'edit.use': 'استعمال',
  'edit.matchesTrim': 'آپ کی کٹ/ٹرم لمبائی سے میل کھاتا ہے{track}۔ گانے کا حصہ چننے کے لیے کھینچیں۔',
  'edit.track': ' · ٹریک {time}',
  'edit.previewAudio': 'آڈیو حصہ سنیں',
  'edit.logoFailed': 'لوگو تصویر نہیں کھل سکی',
  'edit.audioFailed': 'آڈیو فائل نہیں کھل سکی',
  'convert.uploading': 'ویڈیو اپ لوڈ ہو رہی ہے…',
  'convert.uploaded': 'اپ لوڈ ہو گئی',
  'convert.converting': 'HD میں کنورٹ ہو رہی ہے…',
  'convert.converted': 'کنورٹ ہو گئی',
  'convert.saving': 'HD ویڈیو محفوظ ہو رہی ہے…',
  'convert.saved': 'محفوظ ہو گئی',
  'convert.failed': 'کنورٹ ناکام',
  'convert.preparing': 'آپ کی HD ویڈیو تیار ہو رہی ہے',
  'convert.keepOpen':
    'یہ اسکرین کھلی رکھیں۔ ویڈیو اپ لوڈ ہوتی ہے، سرور پر کنورٹ ہوتی ہے، پھر ایپ میں محفوظ ہوتی ہے تاکہ آپ چلا یا محفوظ کر سکیں۔',
  'convert.abort': 'روکیں',
  'convert.ok': 'ٹھیک',
  'convert.progressAria': 'کنورٹ پیش رفت',
  'quality.title': 'کوالٹی منتخب کریں',
  'quality.hint': 'زیادہ کوالٹی میں کنورٹ ہونے میں زیادہ وقت لگتا ہے۔',
  'quality.proceed': 'آگے بڑھیں',
  'quality.cancel': 'منسوخ',
  'quality.time': 'کنورٹ وقت: {time}',
  'quality.fast': 'تیز',
  'quality.fastSub': 'بنیادی کوالٹی',
  'quality.optimal': 'بہترین توازن',
  'quality.optimalSub': 'بہترین کوالٹی',
  'quality.slow': 'سست',
  'quality.slowSub': 'سب سے عمدہ کوالٹی',
  'quality.aboutSec': 'تقریباً {sec} سیکنڈ',
  'quality.aboutMin': 'تقریباً {min} منٹ',
  'quality.aboutOneMin': 'تقریباً 1 منٹ',
  'quality.aria': 'کنورٹ کوالٹی منتخب کریں',
  'delivered.ready': 'تیار',
  'delivered.done': 'مکمل',
  'delivered.title': 'آپ کی HD ویڈیو تیار ہے',
  'delivered.finished': 'کنورٹ مکمل ہو گیا',
  'delivered.body':
    'آپ کی HD ویڈیو ایپ میں تیار ہے۔ کہیں بھی شیئر کریں، یا گیلری میں کاپی محفوظ کریں۔',
  'delivered.noPreview': 'کنورٹ مکمل ہوا، لیکن ایپ میں پیش منظر فائل دستیاب نہیں۔',
  'delivered.share': 'شیئر',
  'delivered.save': 'محفوظ کریں',
  'delivered.previous': 'پچھلا',
  'delivered.next': 'اگلا',
  'delivered.part': 'حصہ {part} از {total}',
  'wa.eyebrow': 'ایک چھوٹا قدم',
  'wa.title': 'اپنا WhatsApp جوڑیں',
  'wa.body': 'بٹن دبائیں، WhatsApp میں Send دبائیں، پھر یہاں واپس آئیں۔ آپ کی HD ویڈیوز اسی چیٹ میں آئیں گی۔',
  'wa.activate': 'WhatsApp کھولیں',
  'wa.sent': 'آپ کے WhatsApp پر بھیج دی گئی۔',
  'wa.failed': 'WhatsApp پر بھیجنا ناکام رہا۔ آپ کی ویڈیو ایپ میں ہے۔',
  'wa.limit': 'آج کی تمام {limit} کنورٹ استعمال ہو چکیں۔ کل دوبارہ کوشش کریں۔',
};

export const MESSAGES: Record<LanguageCode, Messages> = { en, id, hi, ms, ur };

export function translate(
  language: LanguageCode,
  key: MessageKey,
  vars?: MessageVars
): string {
  let text = MESSAGES[language][key] ?? MESSAGES.en[key];
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

export const WHATS_NEW_KEYS = [
  'whatsNew.free',
  'whatsNew.premium',
  'whatsNew.length',
] as const satisfies readonly MessageKey[];
