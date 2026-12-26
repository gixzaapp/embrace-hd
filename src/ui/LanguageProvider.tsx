import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_LANGUAGE,
  getLanguageOption,
  type LanguageCode,
} from '../core/languages';
import { translate, type MessageKey, type MessageVars } from '../i18n/messages';
import {
  applyDocumentLanguage,
  getSavedLanguage,
  setSavedLanguage,
  suggestLanguage,
} from '../services/languagePreference';

type LanguageContextValue = {
  language: LanguageCode;
  hasChosenLanguage: boolean;
  rtl: boolean;
  t: (key: MessageKey, vars?: MessageVars) => string;
  setLanguage: (code: LanguageCode) => void;
  confirmLanguage: (code: LanguageCode) => void;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

function bootLanguage(): { code: LanguageCode; chosen: boolean } {
  const saved = getSavedLanguage();
  if (saved) {
    const option = getLanguageOption(saved);
    applyDocumentLanguage(saved, Boolean(option.rtl));
    return { code: saved, chosen: true };
  }
  const suggested = suggestLanguage();
  const option = getLanguageOption(suggested);
  applyDocumentLanguage(suggested, Boolean(option.rtl));
  return { code: suggested || DEFAULT_LANGUAGE, chosen: false };
}

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const boot = useMemo(() => bootLanguage(), []);
  const [language, setLanguageState] = useState<LanguageCode>(boot.code);
  const [hasChosenLanguage, setHasChosenLanguage] = useState(boot.chosen);

  useEffect(() => {
    const option = getLanguageOption(language);
    applyDocumentLanguage(language, Boolean(option.rtl));
  }, [language]);

  const apply = useCallback((code: LanguageCode) => {
    const option = getLanguageOption(code);
    setLanguageState(code);
    applyDocumentLanguage(code, Boolean(option.rtl));
  }, []);

  const setLanguage = useCallback(
    (code: LanguageCode) => {
      apply(code);
      setSavedLanguage(code);
      setHasChosenLanguage(true);
    },
    [apply]
  );

  const confirmLanguage = useCallback(
    (code: LanguageCode) => {
      setLanguage(code);
    },
    [setLanguage]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      hasChosenLanguage,
      rtl: Boolean(getLanguageOption(language).rtl),
      t: (key, vars) => translate(language, key, vars),
      setLanguage,
      confirmLanguage,
    }),
    [language, hasChosenLanguage, setLanguage, confirmLanguage]
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}
