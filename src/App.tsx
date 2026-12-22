import { useEffect } from 'react';
import { IonApp, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { clearEmbraceHdMediaCache, resetWorkingMediaForAppLaunch } from './services';
import { AppTabs, AppUpdateSnackbar, AuthProvider, BackButtonExit, LanguageProvider, MediaSessionProvider, TrialProvider } from './ui';

/* Core CSS required for Ionic components to work properly */
import '@ionic/react/css/core.css';

/* Basic CSS for apps built with Ionic */
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';

/* Optional CSS utils that can be commented out */
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';

import '@ionic/react/css/palettes/dark.always.css';

/* Theme variables */
import './theme/variables.css';
import './theme/design-system.css';

setupIonicReact({
  // We own Android back via CapApp in BackButtonExit — prevent Ionic
  // from calling history.back() through tab pages (Settings → Gallery).
  hardwareBackButton: false,
});

const App: React.FC = () => {
  useEffect(() => {
    resetWorkingMediaForAppLaunch();
    void clearEmbraceHdMediaCache();
  }, []);

  return (
    <IonApp>
      <LanguageProvider>
        <AuthProvider>
          <TrialProvider>
            <MediaSessionProvider>
              <IonReactRouter>
                <AppTabs />
                <BackButtonExit />
              </IonReactRouter>
              <AppUpdateSnackbar />
            </MediaSessionProvider>
          </TrialProvider>
        </AuthProvider>
      </LanguageProvider>
    </IonApp>
  );
};

export default App;
