import { useEffect, useState } from 'react';
import { IonAlert, IonButton, IonContent, IonPage, IonToast } from '@ionic/react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { ApiError } from '../services/apiClient';
import {
  AppHeader,
  LanguageList,
  StatusLengthPicker,
  SubscriptionPlans,
  useAuth,
  useLanguage,
  useTrial,
} from '../ui';
import {
  getPreferredStatusLength,
  setPreferredStatusLength,
} from '../services/statusLengthPreference';
import { IAP_UI_ENABLED, type StatusLengthSec } from '../core';
import packageJson from '../../package.json';
import './Settings.css';

const FALLBACK_VERSION = packageJson.version || '1.0.0';

function deleteAccountSubscriptionWarning(): string {
  const base =
    'This permanently deletes your Embrace HD account and the data stored for it, then signs you out. This cannot be undone.';
  if (!IAP_UI_ENABLED) {
    return base;
  }
  if (Capacitor.getPlatform() === 'ios') {
    return `${base} An App Store subscription is not cancelled here.`;
  }
  if (Capacitor.getPlatform() === 'android') {
    return `${base} A Google Play subscription is not cancelled here.`;
  }
  return `${base} A store subscription is not cancelled here.`;
}

const Settings: React.FC = () => {
  const { shouldShowAds, isSubscribed } = useTrial();
  const { language, setLanguage, t } = useLanguage();
  const { user, isAuthenticated, isGuest, logout, deleteAccount } = useAuth();
  const accountName =
    isAuthenticated && !isGuest && user?.name?.trim()
      ? user.name.trim()
      : 'Guest';
  const showAccountActions = isAuthenticated && !isGuest;
  const [statusLengthSec, setStatusLengthSec] = useState<StatusLengthSec>(
    getPreferredStatusLength
  );
  const [toast, setToast] = useState<{ open: boolean; message: string }>({
    open: false,
    message: '',
  });
  const [loggingOut, setLoggingOut] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [appVersion, setAppVersion] = useState(FALLBACK_VERSION);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    void CapApp.getInfo()
      .then((info) => {
        if (info.version) setAppVersion(info.version);
      })
      .catch(() => undefined);
  }, []);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  };

  const runDeleteAccount = async () => {
    setDeleting(true);
    try {
      await deleteAccount();
    } catch (err) {
      setToast({
        open: true,
        message:
          err instanceof ApiError ? err.message : 'Could not delete account',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <IonPage>
      <IonContent
        fullscreen
        className={`settings-content${shouldShowAds ? ' settings-content--with-ads' : ''}`}
      >
        <AppHeader />
        <div className="settings-body">
          <h2 className="settings-heading">Settings</h2>

          <section className="settings-section">
            <h3 className="settings-section-title font-label-sm">Account</h3>
            <div className="settings-account">
              <p className="settings-account-name">{accountName}</p>
              {showAccountActions ? (
                <p className="settings-account-phone">{user?.phoneE164 ?? '—'}</p>
              ) : null}
              {showAccountActions ? (
                <IonButton
                  expand="block"
                  fill="outline"
                  color="medium"
                  className="settings-logout-btn"
                  disabled={loggingOut || deleting}
                  onClick={() => void handleLogout()}
                >
                  {loggingOut ? 'Signing out…' : 'Sign out'}
                </IonButton>
              ) : null}
            </div>
          </section>

          <section className="settings-section">
            <h3 className="settings-section-title font-label-sm">{t('settings.language')}</h3>
            <LanguageList selected={language} onSelect={setLanguage} />
            <p className="settings-hint">{t('settings.languageHint')}</p>
          </section>

          <section className="settings-section">
            <h3 className="settings-section-title font-label-sm">Default status length</h3>
            <StatusLengthPicker
              value={statusLengthSec}
              onChange={(next) => {
                setStatusLengthSec(next);
                setPreferredStatusLength(next);
                setToast({
                  open: true,
                  message: `Default length set to ${next}s`,
                });
              }}
            />
            <p className="settings-hint">
              Used as the starting length on Home for new exports.
            </p>
          </section>

          {IAP_UI_ENABLED ? (
            <section className="settings-section">
              <h3 className="settings-section-title font-label-sm">
                {isSubscribed ? 'Subscription' : 'Unlock Premium'}
              </h3>
              <SubscriptionPlans forceShow />
            </section>
          ) : null}

          <section className="settings-section">
            <h3 className="settings-section-title font-label-sm">About EmbraceHD</h3>
            <div className="settings-about">
              <p className="settings-about-copy">
                Create WhatsApp Status–ready HD video — crop, trim, and sound on
                device, then convert and share.
              </p>
              <p className="settings-about-version">
                Version <strong>{appVersion}</strong>
              </p>
            </div>
          </section>

          {showAccountActions ? (
            <section className="settings-section">
              <h3 className="settings-section-title font-label-sm">Danger zone</h3>
              <IonButton
                expand="block"
                fill="clear"
                color="danger"
                className="settings-delete-btn"
                disabled={deleting || loggingOut}
                onClick={() => setConfirmDelete(true)}
              >
                {deleting ? 'Deleting account…' : 'Delete account'}
              </IonButton>
              <p className="settings-hint settings-hint--tight">
                Permanently deletes this account and signs you out.
              </p>
            </section>
          ) : null}
        </div>

        <IonAlert
          isOpen={confirmDelete}
          header="Delete account?"
          message={deleteAccountSubscriptionWarning()}
          buttons={[
            { text: 'Cancel', role: 'cancel' },
            { text: 'Continue', role: 'destructive' },
          ]}
          onDidDismiss={(ev) => {
            setConfirmDelete(false);
            if (ev.detail.role === 'destructive') {
              void runDeleteAccount();
            }
          }}
        />

        <IonToast
          className="eh-toast"
          isOpen={toast.open}
          message={toast.message}
          duration={2500}
          position="bottom"
          positionAnchor={shouldShowAds ? 'app-ad-footer' : 'app-tab-bar'}
          onDidDismiss={() => setToast((t) => ({ ...t, open: false }))}
        />
      </IonContent>
    </IonPage>
  );
};

export default Settings;
