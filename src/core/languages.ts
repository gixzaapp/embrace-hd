/**
 * App languages. Add a row here (and strings in src/i18n/messages.ts)
 * to offer another language on the first-run picker and in Settings.
 */

export type LanguageCode = 'en' | 'id' | 'hi' | 'ms' | 'ur';

export type LanguageOption = {
  code: LanguageCode;
  /** Native script name shown on the picker */
  nativeName: string;
  rtl?: boolean;
};

export const LANGUAGES: readonly LanguageOption[] = [
  {
    code: 'id',
    nativeName: 'Bahasa Indonesia',
  },
  {
    code: 'hi',
    nativeName: 'हिन्दी',
  },
  {
    code: 'en',
    nativeName: 'English',
  },
  {
    code: 'ms',
    nativeName: 'Bahasa Melayu',
  },
  {
    code: 'ur',
    nativeName: 'اردو',
    rtl: true,
  },
] as const;

export const DEFAULT_LANGUAGE: LanguageCode = 'en';

const LANGUAGE_CODES = new Set<string>(LANGUAGES.map((item) => item.code));

export function isLanguageCode(value: string | null | undefined): value is LanguageCode {
  return Boolean(value && LANGUAGE_CODES.has(value));
}

export function getLanguageOption(code: LanguageCode): LanguageOption {
  return LANGUAGES.find((item) => item.code === code) ?? LANGUAGES[2];
}

/** Settings menu value, e.g. हिन्दी (Language). English stays English. */
export function formatSelectedLanguageLabel(code: LanguageCode): string {
  const nativeName = getLanguageOption(code).nativeName;
  if (code === 'en') return nativeName;
  return `${nativeName} (Language)`;
}

/** Map a device locale (e.g. id-ID) to a supported language. */
export function languageFromLocale(locale: string | undefined | null): LanguageCode {
  const raw = (locale ?? '').trim().toLowerCase();
  if (!raw) return DEFAULT_LANGUAGE;
  const primary = raw.split(/[-_]/)[0] ?? '';
  if (isLanguageCode(primary)) return primary;
  return DEFAULT_LANGUAGE;
}
