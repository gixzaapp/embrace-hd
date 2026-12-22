/**
 * App languages. Add a row here (and strings in src/i18n/messages.ts)
 * to offer another language on the first-run picker and in Settings.
 *
 * Initial set follows AdMob countries: Indonesia, India, UK, Malaysia,
 * Pakistan, Nigeria, Uganda.
 */

export type LanguageCode = 'en' | 'id' | 'hi' | 'ms' | 'ur';

export type LanguageOption = {
  code: LanguageCode;
  /** Native script name shown on the picker */
  nativeName: string;
  englishName: string;
  /** Countries this language was added for (hint only) */
  countries: string;
  rtl?: boolean;
};

export const LANGUAGES: readonly LanguageOption[] = [
  {
    code: 'id',
    nativeName: 'Bahasa Indonesia',
    englishName: 'Indonesian',
    countries: 'Indonesia',
  },
  {
    code: 'hi',
    nativeName: 'हिन्दी',
    englishName: 'Hindi',
    countries: 'India',
  },
  {
    code: 'en',
    nativeName: 'English',
    englishName: 'English',
    countries: 'UK, Nigeria, Uganda',
  },
  {
    code: 'ms',
    nativeName: 'Bahasa Melayu',
    englishName: 'Malay',
    countries: 'Malaysia',
  },
  {
    code: 'ur',
    nativeName: 'اردو',
    englishName: 'Urdu',
    countries: 'Pakistan',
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

/** Map a device locale (e.g. id-ID) to a supported language. */
export function languageFromLocale(locale: string | undefined | null): LanguageCode {
  const raw = (locale ?? '').trim().toLowerCase();
  if (!raw) return DEFAULT_LANGUAGE;
  const primary = raw.split(/[-_]/)[0] ?? '';
  if (isLanguageCode(primary)) return primary;
  return DEFAULT_LANGUAGE;
}
