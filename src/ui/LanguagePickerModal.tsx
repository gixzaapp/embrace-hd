import { IonModal } from '@ionic/react';
import type { LanguageCode } from '../core/languages';
import { LanguageList } from './LanguageList';
import { useLanguage } from './LanguageProvider';
import './LanguagePickerModal.css';

type LanguagePickerModalProps = {
  open: boolean;
  selected: LanguageCode;
  onSelect: (code: LanguageCode) => void;
  onDismiss: () => void;
};

export const LanguagePickerModal: React.FC<LanguagePickerModalProps> = ({
  open,
  selected,
  onSelect,
  onDismiss,
}) => {
  const { t } = useLanguage();

  return (
    <IonModal
      isOpen={open}
      backdropDismiss
      canDismiss
      onDidDismiss={onDismiss}
      className="language-picker-modal"
    >
      <div
        className="language-picker-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="language-picker-title"
      >
        <h2 id="language-picker-title" className="language-picker-title">
          {t('settings.language')}
        </h2>
        <LanguageList selected={selected} onSelect={onSelect} />
      </div>
    </IonModal>
  );
};
