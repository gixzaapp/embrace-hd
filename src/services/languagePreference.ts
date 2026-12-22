import {
  DEFAULT_LANGUAGE,
  isLanguageCode,
  languageFromLocale,
  type LanguageCode,
} from '../core/languages';

const STORAGE_KEY = 'embrace_hd_language';

export function getSavedLanguage(): LanguageCode | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return isLanguageCode(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function setSavedLanguage(code: LanguageCode): void {
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    // ignore
  }
}

export function suggestLanguage(): LanguageCode {
  if (typeof navigator === 'undefined') return DEFAULT_LANGUAGE;
  return languageFromLocale(navigator.language);
}

export function applyDocumentLanguage(code: LanguageCode, rtl: boolean): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = code;
  document.documentElement.dir = rtl ? 'rtl' : 'ltr';
}
