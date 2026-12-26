import { useTrial } from './TrialProvider';
import { useLanguage } from './LanguageProvider';
import './PremiumMemberTag.css';

type PremiumMemberTagProps = {
  variant?: 'header' | 'card';
};

/** Shown only after a Premium purchase. Free users see nothing. */
export const PremiumMemberTag: React.FC<PremiumMemberTagProps> = ({
  variant = 'header',
}) => {
  const { isSubscribed, convertsRemaining } = useTrial();
  const { t } = useLanguage();

  if (!isSubscribed) return null;

  const label =
    variant === 'header' || convertsRemaining == null
      ? t('premium.member')
      : convertsRemaining === 1
        ? t('premium.memberOne', { count: convertsRemaining })
        : t('premium.memberMany', { count: convertsRemaining });

  return (
    <p
      className={`premium-member-tag premium-member-tag--${variant}`}
      role="status"
    >
      {label}
    </p>
  );
};
