import { useEffect, useState } from 'react';
import { IonButton, IonModal, IonSpinner } from '@ionic/react';
import { galleryDisplaySrc } from '../services/galleryLibrary';
import { useLanguage } from './LanguageProvider';
import './WhatsAppDeliveredModal.css';

export type WhatsAppDeliveredModalProps = {
  open: boolean;
  /** Local preview copies. Empty means delivery without an in-app file. */
  previewUris?: string[];
  onShare?: (uri: string) => Promise<void>;
  /** Save to device, then parent should dismiss both result + convert modals. */
  onSave?: (uri: string) => Promise<void>;
  onDismiss: () => void;
};

/**
 * Shown after backend convert. Plays the in-app HD copy; Share / Save.
 */
export const WhatsAppDeliveredModal: React.FC<WhatsAppDeliveredModalProps> = ({
  open,
  previewUris = [],
  onShare,
  onSave,
  onDismiss,
}) => {
  const { t } = useLanguage();
  const [part, setPart] = useState(0);
  const [sharing, setSharing] = useState(false);
  const [saving, setSaving] = useState(false);
  const hasPreview = previewUris.length > 0;
  const uri = previewUris[part] ?? '';
  const busy = sharing || saving;

  useEffect(() => {
    if (open) setPart(0);
  }, [open, previewUris]);

  const onShareClick = async () => {
    if (!uri || !onShare) return;
    setSharing(true);
    try {
      await onShare(uri);
    } finally {
      setSharing(false);
    }
  };

  const onSaveClick = async () => {
    if (!uri || !onSave) return;
    setSaving(true);
    try {
      await onSave(uri);
    } finally {
      setSaving(false);
    }
  };

  return (
    <IonModal
      isOpen={open}
      onDidDismiss={onDismiss}
      className="wa-delivered-modal"
      backdropDismiss={!busy}
      canDismiss={!busy}
    >
      <div
        className="wa-delivered-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="wa-delivered-title"
      >
        <p className="wa-delivered-eyebrow">{hasPreview ? t('delivered.ready') : t('delivered.done')}</p>
        <h2 id="wa-delivered-title" className="wa-delivered-title">
          {hasPreview ? t('delivered.title') : t('delivered.finished')}
        </h2>
        {hasPreview ? (
          <>
            <video
              key={uri}
              className="wa-delivered-video"
              src={galleryDisplaySrc(uri)}
              controls
              playsInline
            />
            {previewUris.length > 1 ? (
              <div className="wa-delivered-parts">
                <IonButton
                  fill="clear"
                  size="small"
                  disabled={part === 0 || busy}
                  onClick={() => setPart((n) => Math.max(0, n - 1))}
                >
                  {t('delivered.previous')}
                </IonButton>
                <span>
                  {t('delivered.part', { part: part + 1, total: previewUris.length })}
                </span>
                <IonButton
                  fill="clear"
                  size="small"
                  disabled={part >= previewUris.length - 1 || busy}
                  onClick={() => setPart((n) => Math.min(previewUris.length - 1, n + 1))}
                >
                  {t('delivered.next')}
                </IonButton>
              </div>
            ) : null}
            <p className="wa-delivered-body">
              {t('delivered.body')}
            </p>
            <IonButton
              expand="block"
              className="wa-delivered-cta"
              disabled={busy || !onShare}
              onClick={() => void onShareClick()}
            >
              {sharing ? <IonSpinner name="crescent" /> : t('delivered.share')}
            </IonButton>
            <IonButton
              expand="block"
              fill="outline"
              className="wa-delivered-dismiss"
              disabled={busy || !onSave}
              onClick={() => void onSaveClick()}
            >
              {saving ? <IonSpinner name="crescent" /> : t('delivered.save')}
            </IonButton>
          </>
        ) : (
          <>
            <p className="wa-delivered-body">
              {t('delivered.noPreview')}
            </p>
            <IonButton
              expand="block"
              className="wa-delivered-cta"
              disabled={busy}
              onClick={onDismiss}
            >
              {t('delivered.done')}
            </IonButton>
          </>
        )}
      </div>
    </IonModal>
  );
};
