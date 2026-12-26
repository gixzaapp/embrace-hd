import { IonButton, IonModal, IonRadio, IonRadioGroup } from '@ionic/react';
import {
  DEFAULT_ENCODE_QUALITY,
  ENCODE_QUALITY_OPTIONS,
  estimateConversionTimeSec,
  type EncodeQualityChoice,
} from '../services/encodeQuality';
import { useLanguage } from './LanguageProvider';
import './QualityDecisionModal.css';

export type QualityDecisionModalProps = {
  open: boolean;
  videoDurationSec: number;
  statusLengthSec: number;
  value: EncodeQualityChoice;
  onChange: (value: EncodeQualityChoice) => void;
  onProceed: (quality: EncodeQualityChoice) => void;
  onCancel: () => void;
};

/**
 * Pre-upload step: pick encode speed/quality, then Proceed to upload + convert.
 */
export const QualityDecisionModal: React.FC<QualityDecisionModalProps> = ({
  open,
  videoDurationSec,
  statusLengthSec,
  value,
  onChange,
  onProceed,
  onCancel,
}) => {
  const { t } = useLanguage();
  const selected = value || DEFAULT_ENCODE_QUALITY;
  const qualityCopy = {
    veryfast: { title: t('quality.fast'), subtitle: t('quality.fastSub') },
    fast: { title: t('quality.optimal'), subtitle: t('quality.optimalSub') },
    slow: { title: t('quality.slow'), subtitle: t('quality.slowSub') },
  } as const;

  const formatTime = (sec: number) => {
    if (sec < 60) return t('quality.aboutSec', { sec });
    const minutes = Math.max(1, Math.round(sec / 60));
    return minutes === 1
      ? t('quality.aboutOneMin')
      : t('quality.aboutMin', { min: minutes });
  };

  return (
    <IonModal
      isOpen={open}
      backdropDismiss={false}
      className="quality-decision-modal"
    >
      <div
        className="quality-decision-card"
        role="dialog"
        aria-modal="true"
        aria-label={t('quality.aria')}
      >
        <p className="quality-decision-title">{t('quality.title')}</p>
        <p className="quality-decision-hint">
          {t('quality.hint')}
        </p>

        <IonRadioGroup
          value={selected}
          onIonChange={(e) =>
            onChange(e.detail.value as EncodeQualityChoice)
          }
          className="quality-decision-group"
        >
          {ENCODE_QUALITY_OPTIONS.map((opt) => {
            const est = estimateConversionTimeSec({
              videoDurationSec,
              statusLengthSec,
              quality: opt.id,
            });
            const active = selected === opt.id;
            return (
              <label
                key={opt.id}
                className={`quality-option${active ? ' quality-option--active' : ''}`}
              >
                <div className="quality-option-main">
                  <IonRadio value={opt.id} mode="md" />
                  <div className="quality-option-copy">
                    <span className="quality-option-title">
                      {qualityCopy[opt.id].title} — {qualityCopy[opt.id].subtitle}
                    </span>
                    <span className="quality-option-time">
                      {t('quality.time', { time: formatTime(est) })}
                    </span>
                  </div>
                </div>
              </label>
            );
          })}
        </IonRadioGroup>

        <IonButton
          expand="block"
          className="quality-decision-proceed"
          onClick={() => onProceed(selected)}
        >
          {t('quality.proceed')}
        </IonButton>
        <IonButton
          expand="block"
          fill="outline"
          size="small"
          className="quality-decision-cancel"
          onClick={onCancel}
        >
          {t('quality.cancel')}
        </IonButton>
      </div>
    </IonModal>
  );
};
