import { IonButton, IonModal } from '@ionic/react';
import { WHATS_NEW_KEYS } from '../i18n/messages';
import { highlightWhatsApp } from './highlightWhatsApp';
import { useLanguage } from './LanguageProvider';
import './WhatsNewModal.css';

export type WhatsNewModalProps = {
  open: boolean;
  version?: string;
  onDismiss: () => void;
};

/**
 * One-time info sheet after each app update (keyed by version).
 */
export const WhatsNewModal: React.FC<WhatsNewModalProps> = ({
  open,
  version,
  onDismiss,
}) => {
  const { t } = useLanguage();

  return (
    <IonModal
      isOpen={open}
      backdropDismiss={false}
      // Allow parent isOpen={false} after Got it — canDismiss={false} traps the sheet.
      canDismiss={async (_data, role) => {
        if (role === 'gesture' || role === 'backdrop') return false;
        return true;
      }}
      onDidDismiss={onDismiss}
      className="whats-new-modal"
    >
      <div
        className="whats-new-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="whats-new-title"
      >
        <p className="whats-new-eyebrow">
          {t('whatsNew.update')}
          {version ? ` · ${version}` : ''}
        </p>
        <h2 id="whats-new-title" className="whats-new-title">
          {t('whatsNew.title')}
        </h2>
        <ul className="whats-new-list">
          {WHATS_NEW_KEYS.map((key) => (
            <li key={key} className="whats-new-item">
              {highlightWhatsApp(t(key))}
            </li>
          ))}
        </ul>
        <IonButton expand="block" className="whats-new-cta" onClick={onDismiss}>
          {t('whatsNew.gotIt')}
        </IonButton>
      </div>
    </IonModal>
  );
};
