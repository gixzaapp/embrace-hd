import { useEffect, useState } from 'react';
import { Redirect, Route } from 'react-router-dom';
import {
  IonIcon,
  IonLabel,
  IonRouterOutlet,
  IonSpinner,
  IonTabBar,
  IonTabButton,
  IonTabs,
} from '@ionic/react';
import { createOutline, homeOutline, imagesOutline, settingsOutline } from 'ionicons/icons';
import { areAuthScreensEnabled, isGuestAuthUser } from '../core';
import Auth from '../pages/Auth';
import Home from '../pages/Home';
import Edit from '../pages/Edit';
import Gallery from '../pages/Gallery';
import Settings from '../pages/Settings';
import LanguageSelect from '../pages/LanguageSelect';
import {
  markWhatsNewSeen,
  shouldShowWhatsNew,
} from '../services/whatsNewManager';
import { BottomBannerAd } from './BottomBannerAd';
import { useAuth } from './AuthProvider';
import { useLanguage } from './LanguageProvider';
import { useMediaSession } from './MediaSessionProvider';
import { useTrial } from './TrialProvider';
import { WhatsNewModal } from './WhatsNewModal';

/** Set true to show Library tab again (saved converts / share). */
const SHOW_LIBRARY_TAB = false;

/**
 * Tab shell. When auth screens are enabled, unauthenticated / guest users only
 * reach /auth. When auth screens are off, everyone lands on Home.
 */
export const AppTabs: React.FC = () => {
  const { shouldShowAds } = useTrial();
  const { isAuthenticated, loading, user } = useAuth();
  const { hasChosenLanguage, t } = useLanguage();
  const { hasEditableVideo } = useMediaSession();
  const authScreensOn = areAuthScreensEnabled();
  const mustSignIn =
    authScreensOn && (!isAuthenticated || isGuestAuthUser(user));
  const [whatsNewOpen, setWhatsNewOpen] = useState(false);
  const [whatsNewVersion, setWhatsNewVersion] = useState('');

  useEffect(() => {
    if (loading || mustSignIn || !hasChosenLanguage) return;
    let cancelled = false;
    void (async () => {
      try {
        const { show, version } = await shouldShowWhatsNew();
        if (cancelled || !show) return;
        setWhatsNewVersion(version);
        setWhatsNewOpen(true);
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loading, mustSignIn, hasChosenLanguage]);

  const dismissWhatsNew = () => {
    setWhatsNewOpen(false);
    if (whatsNewVersion) {
      void markWhatsNewSeen(whatsNewVersion);
    }
  };

  if (!hasChosenLanguage) {
    return (
      <IonRouterOutlet>
        <Route>
          <LanguageSelect />
        </Route>
      </IonRouterOutlet>
    );
  }

  if (loading) {
    return (
      <div className="app-shell app-shell--auth-loading">
        <IonSpinner name="crescent" />
      </div>
    );
  }

  if (mustSignIn) {
    return (
      <IonRouterOutlet>
        <Route exact path="/auth">
          <Auth />
        </Route>
        <Route>
          <Redirect to="/auth" />
        </Route>
      </IonRouterOutlet>
    );
  }

  return (
    <div className="app-shell">
      <IonTabs>
        <IonRouterOutlet>
          <Route exact path="/home">
            <Home />
          </Route>
          <Route exact path="/edit">
            <Edit />
          </Route>
          {/* Page kept for a future Library tab / deep link */}
          <Route exact path="/gallery">
            {SHOW_LIBRARY_TAB ? <Gallery /> : <Redirect to="/home" />}
          </Route>
          <Route exact path="/settings">
            <Settings />
          </Route>
          <Route exact path="/auth">
            <Redirect to="/home" />
          </Route>
          <Route exact path="/">
            <Redirect to="/home" />
          </Route>
        </IonRouterOutlet>

        <IonTabBar
          slot="bottom"
          id="app-tab-bar"
          className={`app-tab-bar${shouldShowAds ? ' app-tab-bar--with-ads' : ''}`}
        >
          <IonTabButton tab="home" href="/home" className="app-tab-button">
            <IonIcon icon={homeOutline} />
            <IonLabel>{t('tabs.home')}</IonLabel>
          </IonTabButton>
          <IonTabButton
            tab="edit"
            href="/edit"
            className="app-tab-button"
            disabled={!hasEditableVideo}
          >
            <IonIcon icon={createOutline} />
            <IonLabel>{t('tabs.edit')}</IonLabel>
          </IonTabButton>
          {SHOW_LIBRARY_TAB ? (
            <IonTabButton tab="gallery" href="/gallery" className="app-tab-button">
              <IonIcon icon={imagesOutline} />
              <IonLabel>{t('tabs.library')}</IonLabel>
            </IonTabButton>
          ) : null}
          <IonTabButton tab="settings" href="/settings" className="app-tab-button">
            <IonIcon icon={settingsOutline} />
            <IonLabel>{t('tabs.settings')}</IonLabel>
          </IonTabButton>
        </IonTabBar>
      </IonTabs>

      {shouldShowAds ? (
        <div id="app-ad-footer" className="app-ad-footer" aria-hidden>
          <BottomBannerAd />
        </div>
      ) : null}

      <WhatsNewModal
        open={whatsNewOpen}
        version={whatsNewVersion}
        onDismiss={dismissWhatsNew}
      />
    </div>
  );
};
