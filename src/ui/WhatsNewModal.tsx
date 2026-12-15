import { IonButton, IonModal } from '@ionic/react';
import './WhatsNewModal.css';

export type WhatsNewModalProps = {
  open: boolean;
  version?: string;
  onDismiss: () => void;
};

const HIGHLIGHTS = [
  'App is free to use with ads',
  'Unlimited Convert',
  'No whatsapp activation required',
  'Converts finish faster',
] as const;

/**
 * One-time info sheet after each app update (keyed by version).
 */
export const WhatsNewModal: React.FC<WhatsNewModalProps> = ({
  open,
  version,
  onDismiss,
}) => {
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
        <p className="whats-new-eyebrow">Update{version ? ` · ${version}` : ''}</p>
        <h2 id="whats-new-title" className="whats-new-title">
          What’s new in Embrace HD
        </h2>
        <ul className="whats-new-list">
          {HIGHLIGHTS.map((line) => (
            <li key={line} className="whats-new-item">
              {line}
            </li>
          ))}
        </ul>
        <IonButton expand="block" className="whats-new-cta" onClick={onDismiss}>
          Got it
        </IonButton>
      </div>
    </IonModal>
  );
};
