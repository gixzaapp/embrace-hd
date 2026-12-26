import { useIonViewWillEnter } from '@ionic/react';
import { PremiumMemberTag } from './PremiumMemberTag';
import { useTrial } from './TrialProvider';
import './AppHeader.css';

type AppHeaderProps = {
  title?: string;
};

export const AppHeader: React.FC<AppHeaderProps> = ({ title = 'HD Status' }) => {
  const { isSubscribed, refreshConvertsRemaining } = useTrial();

  useIonViewWillEnter(() => {
    if (isSubscribed) void refreshConvertsRemaining();
  });

  return (
    <header className="app-header">
      <div className="app-header-brand">
        <span className="material-symbols-outlined app-header-hd" aria-hidden>
          hd
        </span>
        <h1 className="app-header-title glow-text">{title}</h1>
        <PremiumMemberTag variant="header" />
      </div>
    </header>
  );
};
