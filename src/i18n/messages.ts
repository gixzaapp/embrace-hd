import type { LanguageCode } from '../core/languages';

export type MessageKey =
  | 'language.eyebrow'
  | 'language.title'
  | 'language.subtitle'
  | 'language.continue'
  | 'whatsNew.update'
  | 'whatsNew.title'
  | 'whatsNew.freeAds'
  | 'whatsNew.unlimited'
  | 'whatsNew.noWhatsApp'
  | 'whatsNew.faster'
  | 'whatsNew.gotIt'
  | 'settings.language'
  | 'settings.languageHint'
  | 'appUpdate.eyebrow'
  | 'appUpdate.titleAvailable'
  | 'appUpdate.titleReady'
  | 'appUpdate.messageAvailable'
  | 'appUpdate.messageReady'
  | 'appUpdate.later'
  | 'appUpdate.update'
  | 'appUpdate.restart';

export type Messages = Record<MessageKey, string>;

export const MESSAGES: Record<LanguageCode, Messages> = {
  en: {
    'language.eyebrow': 'Embrace HD',
    'language.title': 'Choose your language',
    'language.subtitle': 'You can change this later in Settings.',
    'language.continue': 'Continue',
    'whatsNew.update': 'Update',
    'whatsNew.title': "What's new in Embrace HD",
    'whatsNew.freeAds': 'App is free to use with ads',
    'whatsNew.unlimited': 'Unlimited Convert',
    'whatsNew.noWhatsApp': 'No WhatsApp activation required',
    'whatsNew.faster': 'Converts finish faster',
    'whatsNew.gotIt': 'Got it',
    'settings.language': 'Language',
    'settings.languageHint': 'App notes and this setting follow the language you pick.',
    'appUpdate.eyebrow': 'Update',
    'appUpdate.titleAvailable': 'New version available',
    'appUpdate.titleReady': 'Update ready',
    'appUpdate.messageAvailable': 'A new version is available. You can update now or later.',
    'appUpdate.messageReady': 'Update downloaded — restart to install.',
    'appUpdate.later': 'Later',
    'appUpdate.update': 'Update',
    'appUpdate.restart': 'Restart',
  },
  id: {
    'language.eyebrow': 'Embrace HD',
    'language.title': 'Pilih bahasa Anda',
    'language.subtitle': 'Anda bisa mengubahnya nanti di Pengaturan.',
    'language.continue': 'Lanjutkan',
    'whatsNew.update': 'Pembaruan',
    'whatsNew.title': 'Yang baru di Embrace HD',
    'whatsNew.freeAds': 'Aplikasi gratis digunakan dengan iklan',
    'whatsNew.unlimited': 'Convert tanpa batas',
    'whatsNew.noWhatsApp': 'Tidak perlu aktivasi WhatsApp',
    'whatsNew.faster': 'Convert selesai lebih cepat',
    'whatsNew.gotIt': 'Mengerti',
    'settings.language': 'Bahasa',
    'settings.languageHint': 'Catatan aplikasi mengikuti bahasa yang Anda pilih.',
    'appUpdate.eyebrow': 'Pembaruan',
    'appUpdate.titleAvailable': 'Versi baru tersedia',
    'appUpdate.titleReady': 'Pembaruan siap',
    'appUpdate.messageAvailable': 'Versi baru tersedia. Anda bisa memperbarui sekarang atau nanti.',
    'appUpdate.messageReady': 'Pembaruan sudah diunduh — mulai ulang untuk memasang.',
    'appUpdate.later': 'Nanti',
    'appUpdate.update': 'Perbarui',
    'appUpdate.restart': 'Mulai ulang',
  },
  hi: {
    'language.eyebrow': 'Embrace HD',
    'language.title': 'अपनी भाषा चुनें',
    'language.subtitle': 'इसे बाद में सेटिंग्स में बदल सकते हैं।',
    'language.continue': 'जारी रखें',
    'whatsNew.update': 'अपडेट',
    'whatsNew.title': 'Embrace HD में नया क्या है',
    'whatsNew.freeAds': 'ऐप विज्ञापनों के साथ मुफ़्त इस्तेमाल करें',
    'whatsNew.unlimited': 'असीमित Convert',
    'whatsNew.noWhatsApp': 'WhatsApp सक्रियण की ज़रूरत नहीं',
    'whatsNew.faster': 'Convert अब तेज़ पूरा होता है',
    'whatsNew.gotIt': 'समझ गया',
    'settings.language': 'भाषा',
    'settings.languageHint': 'ऐप नोट्स आपकी चुनी हुई भाषा में दिखेंगे।',
    'appUpdate.eyebrow': 'अपडेट',
    'appUpdate.titleAvailable': 'नया संस्करण उपलब्ध है',
    'appUpdate.titleReady': 'अपडेट तैयार है',
    'appUpdate.messageAvailable': 'नया संस्करण उपलब्ध है। अभी अपडेट करें या बाद में।',
    'appUpdate.messageReady': 'अपडेट डाउनलोड हो गया — इंस्टॉल करने के लिए रीस्टार्ट करें।',
    'appUpdate.later': 'बाद में',
    'appUpdate.update': 'अपडेट',
    'appUpdate.restart': 'रीस्टार्ट',
  },
  ms: {
    'language.eyebrow': 'Embrace HD',
    'language.title': 'Pilih bahasa anda',
    'language.subtitle': 'Anda boleh menukarnya kemudian dalam Tetapan.',
    'language.continue': 'Teruskan',
    'whatsNew.update': 'Kemas kini',
    'whatsNew.title': 'Apa yang baharu dalam Embrace HD',
    'whatsNew.freeAds': 'Aplikasi percuma dengan iklan',
    'whatsNew.unlimited': 'Convert tanpa had',
    'whatsNew.noWhatsApp': 'Tidak perlu pengaktifan WhatsApp',
    'whatsNew.faster': 'Convert siap lebih pantas',
    'whatsNew.gotIt': 'Faham',
    'settings.language': 'Bahasa',
    'settings.languageHint': 'Nota aplikasi mengikut bahasa yang anda pilih.',
    'appUpdate.eyebrow': 'Kemas kini',
    'appUpdate.titleAvailable': 'Versi baharu tersedia',
    'appUpdate.titleReady': 'Kemas kini sedia',
    'appUpdate.messageAvailable': 'Versi baharu tersedia. Anda boleh kemas kini sekarang atau kemudian.',
    'appUpdate.messageReady': 'Kemas kini telah dimuat turun — mulakan semula untuk memasang.',
    'appUpdate.later': 'Kemudian',
    'appUpdate.update': 'Kemas kini',
    'appUpdate.restart': 'Mulakan semula',
  },
  ur: {
    'language.eyebrow': 'Embrace HD',
    'language.title': 'اپنی زبان منتخب کریں',
    'language.subtitle': 'آپ اسے بعد میں سیٹنگز میں بدل سکتے ہیں۔',
    'language.continue': 'جاری رکھیں',
    'whatsNew.update': 'اپ ڈیٹ',
    'whatsNew.title': 'Embrace HD میں نیا کیا ہے',
    'whatsNew.freeAds': 'ایپ اشتہارات کے ساتھ مفت استعمال کریں',
    'whatsNew.unlimited': 'لامحدود Convert',
    'whatsNew.noWhatsApp': 'WhatsApp ایکٹیویشن درکار نہیں',
    'whatsNew.faster': 'Convert اب تیز مکمل ہوتا ہے',
    'whatsNew.gotIt': 'سمجھ گیا',
    'settings.language': 'زبان',
    'settings.languageHint': 'ایپ نوٹس آپ کی منتخب زبان میں دکھائی دیں گے۔',
    'appUpdate.eyebrow': 'اپ ڈیٹ',
    'appUpdate.titleAvailable': 'نیا ورژن دستیاب ہے',
    'appUpdate.titleReady': 'اپ ڈیٹ تیار ہے',
    'appUpdate.messageAvailable': 'نیا ورژن دستیاب ہے۔ اب اپ ڈیٹ کریں یا بعد میں۔',
    'appUpdate.messageReady': 'اپ ڈیٹ ڈاؤن لوڈ ہو گیا — انسٹال کرنے کے لیے ری اسٹارٹ کریں۔',
    'appUpdate.later': 'بعد میں',
    'appUpdate.update': 'اپ ڈیٹ',
    'appUpdate.restart': 'ری اسٹارٹ',
  },
};

export function translate(language: LanguageCode, key: MessageKey): string {
  return MESSAGES[language][key] ?? MESSAGES.en[key];
}

export const WHATS_NEW_KEYS = [
  'whatsNew.freeAds',
  'whatsNew.unlimited',
  'whatsNew.noWhatsApp',
  'whatsNew.faster',
] as const satisfies readonly MessageKey[];
