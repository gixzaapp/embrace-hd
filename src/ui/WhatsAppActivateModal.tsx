import { IonButton, IonModal } from '@ionic/react';
import { useLanguage } from './LanguageProvider';
import './WhatsAppActivateModal.css';

export type WhatsAppActivateModalProps = {
  open: boolean;
  busy?: boolean;
  onActivate: () => void;
  onDismiss: () => void;
};

/**
 * Premium only: link the WhatsApp number (or re-open the 24h window) by sending
 * one message. The parent closes this once the server has seen it.
 */
export const WhatsAppActivateModal: React.FC<WhatsAppActivateModalProps> = ({
  open,
  busy,
  onActivate,
  onDismiss,
}) => {
  const { t } = useLanguage();
  return (
    <IonModal
      isOpen={open}
      onDidDismiss={onDismiss}
      className="wa-activate-modal"
      backdropDismiss={!busy}
    >
      <div
        className="wa-activate-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="wa-activate-title"
      >
        <p className="wa-activate-eyebrow">{t('wa.eyebrow')}</p>
        <h2 id="wa-activate-title" className="wa-activate-title">
          {t('wa.title')}
        </h2>
        <p className="wa-activate-body">{t('wa.body')}</p>
        <IonButton
          expand="block"
          className="wa-activate-cta"
          disabled={busy}
          onClick={onActivate}
        >
          {t('wa.activate')}
        </IonButton>
      </div>
    </IonModal>
  );
};
