import { useEffect, useState } from 'react';
import { IonButton, IonContent, IonPage } from '@ionic/react';
import { getLanguageOption, type LanguageCode } from '../core/languages';
import { translate } from '../i18n/messages';
import { applyDocumentLanguage } from '../services/languagePreference';
import { AppHeader } from '../ui/AppHeader';
import { LanguageList } from '../ui/LanguageList';
import { useLanguage } from '../ui/LanguageProvider';
import './LanguageSelect.css';

/** First-run gate — shown before Home / auth / What's New. */
const LanguageSelect: React.FC = () => {
  const { language, confirmLanguage } = useLanguage();
  const [pending, setPending] = useState<LanguageCode>(language);
  const t = (key: Parameters<typeof translate>[1]) => translate(pending, key);

  useEffect(() => {
    const option = getLanguageOption(pending);
    applyDocumentLanguage(pending, Boolean(option.rtl));
  }, [pending]);

  return (
    <IonPage>
      <IonContent fullscreen className="language-content">
        <AppHeader />
        <div className="language-body">
          <p className="language-eyebrow font-label-sm">{t('language.eyebrow')}</p>
          <h2 className="language-title">{t('language.title')}</h2>
          <p className="language-sub">{t('language.subtitle')}</p>

          <LanguageList
            selected={pending}
            onSelect={(code) => setPending(code)}
          />

          <IonButton
            expand="block"
            className="language-continue"
            onClick={() => confirmLanguage(pending)}
          >
            {t('language.continue')}
          </IonButton>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default LanguageSelect;
