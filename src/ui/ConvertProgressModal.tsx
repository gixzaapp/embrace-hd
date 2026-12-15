import { IonButton, IonModal, IonProgressBar, IonSpinner } from '@ionic/react';
import type { ConvertPhase } from '../services/backendExport';
import './ConvertProgressModal.css';

export type ConvertPhaseProgress = Record<ConvertPhase, number>;

export type ConvertProgressModalProps = {
  open: boolean;
  phases: ConvertPhaseProgress;
  activePhase: ConvertPhase;
  /** Abort the whole convert job. */
  onCancel: () => void;
  /** Shown when convert fails — keeps the status modal visible with the error. */
  errorMessage?: string | null;
  /** Dismiss after a failed convert (success closes via parent isOpen). */
  onDismissError?: () => void;
};

const PHASE_META: {
  key: ConvertPhase;
  label: string;
  doneLabel: string;
}[] = [
  { key: 'upload', label: 'Uploading video…', doneLabel: 'Uploaded' },
  { key: 'convert', label: 'Converting to HD…', doneLabel: 'Converted' },
  { key: 'send', label: 'Saving HD video…', doneLabel: 'Saved' },
];

const PHASE_ORDER: ConvertPhase[] = ['upload', 'convert', 'send'];

function phaseState(
  key: ConvertPhase,
  activePhase: ConvertPhase,
  value: number
): 'pending' | 'active' | 'done' {
  if (value >= 1) return 'done';
  if (key === activePhase) return 'active';
  const keyIdx = PHASE_ORDER.indexOf(key);
  const activeIdx = PHASE_ORDER.indexOf(activePhase);
  if (keyIdx < activeIdx) return 'done';
  return 'pending';
}

/**
 * Convert status modal — stays open for upload → server convert → save to device.
 * Cannot be dismissed by backdrop/back while running.
 */
export const ConvertProgressModal: React.FC<ConvertProgressModalProps> = ({
  open,
  phases,
  activePhase,
  onCancel,
  errorMessage,
  onDismissError,
}) => {
  const failed = Boolean(errorMessage);

  return (
    <IonModal
      isOpen={open}
      backdropDismiss={false}
      // Parent must be able to set isOpen={false} after success.
      // Block user swipe/backdrop while running; allow once failed (OK) or programmatic.
      canDismiss={async (_data, role) => {
        if (role === 'gesture' || role === 'backdrop') return failed;
        return true;
      }}
      className="convert-progress-modal"
    >
      <div
        className="convert-progress-card"
        role="dialog"
        aria-modal="true"
        aria-label="Convert progress"
      >
        <div className="convert-progress-head">
          {!failed ? (
            <IonSpinner name="crescent" className="convert-progress-spinner" />
          ) : null}
          <p className="convert-progress-title">
            {failed ? 'Convert failed' : 'Preparing your HD video'}
          </p>
        </div>

        <div className="convert-progress-phases">
          {PHASE_META.map(({ key, label, doneLabel }) => {
            const raw = phases[key] ?? 0;
            const state = phaseState(key, activePhase, raw);
            const value = state === 'done' ? 1 : state === 'pending' ? 0 : raw;
            const clamped = Math.min(1, Math.max(0, value));
            const percent = Math.round(clamped * 100);
            const rowLabel =
              state === 'done'
                ? doneLabel
                : state === 'active'
                  ? label
                  : label.replace('…', '');

            return (
              <div
                key={key}
                className={`convert-phase convert-phase--${state}`}
              >
                <div className="convert-phase-row">
                  <span className="convert-phase-label">{rowLabel}</span>
                  <span className="convert-phase-pct">
                    {state === 'pending' ? '—' : `${percent}%`}
                  </span>
                </div>
                <IonProgressBar
                  value={clamped}
                  className={`convert-progress-bar convert-progress-bar--${state}`}
                />
              </div>
            );
          })}
        </div>

        {failed ? (
          <p className="convert-progress-dismiss-hint" role="alert">
            {errorMessage}
          </p>
        ) : (
          <p className="convert-progress-dismiss-hint">
            Keep this screen open. Your video uploads, converts on the server, then
            saves into the app so you can play or save it on your device.
          </p>
        )}

        <IonButton
          expand="block"
          fill="outline"
          size="small"
          className="convert-progress-cancel"
          onClick={() => {
            if (failed) {
              onDismissError?.();
              return;
            }
            onCancel();
          }}
        >
          {failed ? 'OK' : 'Abort'}
        </IonButton>
      </div>
    </IonModal>
  );
};
