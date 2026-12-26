import { useEffect, useRef, useState } from 'react';
import { IonAlert, IonButton, IonContent, IonPage, IonToast } from '@ionic/react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { ApiError } from '../services/apiClient';
import { formatSelectedLanguageLabel, getLanguageOption } from '../core/languages';
import {
  AppHeader,
  LanguagePickerModal,
  PremiumMemberTag,
  SubscriptionPlans,
  useAuth,
  useLanguage,
  useTrial,
} from '../ui';
import packageJson from '../../package.json';
import './Settings.css';

const FALLBACK_VERSION = packageJson.version || '1.0.0';

function deleteAccountSubscriptionWarning(base: string): string {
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
      : t('settings.guest');
  const showAccountActions = isAuthenticated && !isGuest;
  const [toast, setToast] = useState<{ open: boolean; message: string }>({
    open: false,
    message: '',
  });
  const [loggingOut, setLoggingOut] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [appVersion, setAppVersion] = useState(FALLBACK_VERSION);
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const ignoreLanguageMenuClick = useRef(false);
  const selectedLanguage = getLanguageOption(language);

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
          err instanceof ApiError ? err.message : t('settings.deleteFailed'),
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
          <h2 className="settings-heading">{t('settings.title')}</h2>

          <section className="settings-section">
            <h3 className="settings-section-title font-label-sm">{t('settings.account')}</h3>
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
                  {loggingOut ? t('settings.signingOut') : t('settings.signOut')}
                </IonButton>
              ) : null}
            </div>
          </section>

          <section className="settings-section">
            <h3 className="settings-section-title font-label-sm">{t('settings.language')}</h3>
            <button
              type="button"
              className="settings-language-menu"
              onClick={() => {
                if (ignoreLanguageMenuClick.current) {
                  ignoreLanguageMenuClick.current = false;
                  return;
                }
                setLanguageMenuOpen(true);
              }}
            >
              <span className="settings-language-menu-copy">
                <span className="settings-language-menu-label">{t('settings.language')}</span>
                <span
                  className="settings-language-menu-value"
                  lang={selectedLanguage.code}
                >
                  {formatSelectedLanguageLabel(language)}
                </span>
              </span>
              <span className="settings-language-menu-chevron" aria-hidden>
                chevron_right
              </span>
            </button>
          </section>

          <section className="settings-section">
            <h3 className="settings-section-title font-label-sm">
              {isSubscribed ? t('settings.subscription') : t('settings.unlockPremium')}
            </h3>
            {isSubscribed ? (
              <PremiumMemberTag variant="card" />
            ) : (
              <SubscriptionPlans forceShow />
            )}
          </section>

          <section className="settings-section">
            <h3 className="settings-section-title font-label-sm">{t('settings.about')}</h3>
            <div className="settings-about">
              <p className="settings-about-copy">
                {t('settings.aboutCopy')}
              </p>
              <p className="settings-about-version">
                {t('settings.version')} <strong>{appVersion}</strong>
              </p>
            </div>
          </section>

          {showAccountActions ? (
            <section className="settings-section">
              <h3 className="settings-section-title font-label-sm">{t('settings.danger')}</h3>
              <IonButton
                expand="block"
                fill="clear"
                color="danger"
                className="settings-delete-btn"
                disabled={deleting || loggingOut}
                onClick={() => setConfirmDelete(true)}
              >
                {deleting ? t('settings.deleting') : t('settings.delete')}
              </IonButton>
              <p className="settings-hint settings-hint--tight">
                {t('settings.deleteHint')}
              </p>
            </section>
          ) : null}
        </div>

        <IonAlert
          isOpen={confirmDelete}
          header={t('settings.deleteConfirm')}
          message={deleteAccountSubscriptionWarning(t('settings.deleteBody'))}
          buttons={[
            { text: t('settings.cancel'), role: 'cancel' },
            { text: t('settings.continue'), role: 'destructive' },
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

      <LanguagePickerModal
        open={languageMenuOpen}
        selected={language}
        onSelect={(code) => {
          ignoreLanguageMenuClick.current = true;
          setLanguage(code);
          window.setTimeout(() => {
            setLanguageMenuOpen(false);
            ignoreLanguageMenuClick.current = false;
          }, 150);
        }}
        onDismiss={() => setLanguageMenuOpen(false)}
      />
    </IonPage>
  );
};

export default Settings;
