import { useLanguage } from './LanguageProvider';
import './ConvertButton.css';

type ConvertButtonProps = {
  label: string;
  sublabel?: string;
  disabled?: boolean;
  busy?: boolean;
  onClick: () => void;
};

export const ConvertButton: React.FC<ConvertButtonProps> = ({
  label,
  sublabel,
  disabled,
  busy,
  onClick,
}) => {
  const { t } = useLanguage();
  const resolvedSublabel = sublabel ?? t('home.convertSub');
  return (
  <div className="convert-wrap">
    <button
      type="button"
      className="convert-btn glow-primary"
      onClick={onClick}
      disabled={disabled || busy}
    >
      <span className="convert-btn-sheen" aria-hidden />
      <span
        className={`material-symbols-outlined convert-btn-icon${busy ? ' convert-btn-icon--spin' : ''}`}
        aria-hidden
      >
        {busy ? 'progress_activity' : 'auto_awesome'}
      </span>
      <span className="convert-btn-label">{busy ? t('home.convertBusy') : label}</span>
    </button>
    {resolvedSublabel ? <p className="convert-sub font-label-sm">{resolvedSublabel}</p> : null}
  </div>
  );
};
