import { useEffect, useState } from 'react';
import { IonButton, IonModal } from '@ionic/react';
import {
  appUpdateManager,
  type AppUpdatePrompt,
} from '../services/appUpdateManager';
import { useLanguage } from './LanguageProvider';
import './AppUpdateSnackbar.css';

/**
 * Non-blocking update modal when Play Store (or App Store) has a newer build.
 * User can tap Later and keep using the app.
 */
export const AppUpdateSnackbar: React.FC = () => {
  const { t } = useLanguage();
  const [prompt, setPrompt] = useState<AppUpdatePrompt | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const unsub = appUpdateManager.subscribe(setPrompt);
    void appUpdateManager.checkOnLaunch();
    return unsub;
  }, []);

  const open = Boolean(prompt);
  const isReady = prompt?.kind === 'ready';

  const onLater = () => {
    appUpdateManager.dismiss();
    setPrompt(null);
  };

  const onPrimary = () => {
    if (busy) return;
    setBusy(true);
    void appUpdateManager.acceptPrimaryAction().finally(() => setBusy(false));
  };

  return (
    <IonModal
      isOpen={open}
      backdropDismiss
      canDismiss
      onDidDismiss={onLater}
      className="app-update-modal"
    >
      <div
        className="app-update-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-update-title"
      >
        <p className="app-update-eyebrow">{t('appUpdate.eyebrow')}</p>
        <h2 id="app-update-title" className="app-update-title">
          {isReady ? t('appUpdate.titleReady') : t('appUpdate.titleAvailable')}
        </h2>
        <p className="app-update-copy">
          {isReady ? t('appUpdate.messageReady') : t('appUpdate.messageAvailable')}
        </p>
        <div className="app-update-actions">
          <IonButton
            expand="block"
            fill="outline"
            className="app-update-later"
            disabled={busy}
            onClick={onLater}
          >
            {t('appUpdate.later')}
          </IonButton>
          <IonButton
            expand="block"
            className="app-update-cta"
            disabled={busy}
            onClick={onPrimary}
          >
            {busy
              ? '…'
              : isReady
                ? t('appUpdate.restart')
                : t('appUpdate.update')}
          </IonButton>
        </div>
      </div>
    </IonModal>
  );
};
