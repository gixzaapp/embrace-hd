import { useEffect, useState, type MouseEvent } from 'react';
import { Capacitor } from '@capacitor/core';
import { IonButton, IonSpinner, IonText } from '@ionic/react';
import {
  IAP_UI_ENABLED,
  LEGAL_URLS,
  SUBSCRIPTION_PLANS,
  type SubscriptionPlanId,
} from '../core/subscription';
import { isBackendEnabled } from '../services/apiClient';
import { recordSubscriptionRemote } from '../services/backendEntitlements';
import { getOrCreateDeviceId } from '../services/deviceId';
import { purchaseManager } from '../services/purchaseManager';
import { useAuth } from './AuthProvider';
import { highlightWhatsApp } from './highlightWhatsApp';
import { useLanguage } from './LanguageProvider';
import { useTrial } from './TrialProvider';
import './SubscriptionPlans.css';

const PLAN_ORDER: SubscriptionPlanId[] = ['monthly'];

type SubscriptionPlansProps = {
  /** Show even when premium already unlocked (e.g. manage) */
  forceShow?: boolean;
};

function openLegalUrl(url: string, event: MouseEvent<HTMLAnchorElement>) {
  event.preventDefault();
  // Capacitor opens https in the system browser; keep href for accessibility/review.
  window.open(url, '_blank', Capacitor.isNativePlatform() ? undefined : 'noopener,noreferrer');
}

export const SubscriptionPlans: React.FC<SubscriptionPlansProps> = ({ forceShow }) => {
  const { premiumUnlocked, isSubscribed, refresh } = useTrial();
  const { token } = useAuth();
  const { t } = useLanguage();
  const showPlans = IAP_UI_ENABLED || Boolean(forceShow);
  const [busyPlan, setBusyPlan] = useState<SubscriptionPlanId | 'restore' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [prices, setPrices] = useState<Partial<Record<SubscriptionPlanId, string>>>({});

  useEffect(() => {
    if (!showPlans) return;
    let cancelled = false;
    void (async () => {
      try {
        const deviceId = await getOrCreateDeviceId();
        await purchaseManager.configure(deviceId);
        const plans = await purchaseManager.getAvailablePlans();
        if (cancelled) return;
        const next: Partial<Record<SubscriptionPlanId, string>> = {};
        for (const planId of PLAN_ORDER) {
          const price = plans[planId]?.product?.priceString;
          if (price) next[planId] = price;
        }
        setPrices(next);
      } catch {
        // Keep fallback labels from SUBSCRIPTION_PLANS
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [showPlans]);

  if (!showPlans) {
    return null;
  }

  if (!forceShow && isSubscribed) {
    return null;
  }

  // Hide upsell on Home during active trial; Settings uses forceShow
  if (!forceShow && premiumUnlocked && !isSubscribed) {
    return null;
  }

  const run = async (action: () => Promise<unknown>, key: SubscriptionPlanId | 'restore') => {
    setBusyPlan(key);
    setError(null);
    try {
      await action();
      if (isBackendEnabled() && token) {
        try {
          const deviceId = await getOrCreateDeviceId();
          await recordSubscriptionRemote(deviceId, token, {
            requirePremium: key !== 'restore',
          });
        } catch (recordErr) {
          console.warn('[SubscriptionPlans] failed to save IAP on user', recordErr);
        }
      }
      await refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : t('premium.failed');
      // User cancel is common — keep soft
      if (!/cancel/i.test(message)) {
        setError(message);
      }
    } finally {
      setBusyPlan(null);
    }
  };

  const platform = Capacitor.getPlatform();
  const renewStore =
    platform === 'android'
      ? t('premium.storePlay')
      : platform === 'ios'
        ? t('premium.storeApple')
        : t('premium.storeGeneric');

  return (
    <div className="subscription-plans">
      <IonText>
        <p className="subscription-plans-title">{t('settings.unlockPremium')}</p>
        <p className="subscription-plans-sub">
          {highlightWhatsApp(t('premium.sub', { store: renewStore }))}
        </p>
      </IonText>

      <div className="subscription-plans-actions">
        {PLAN_ORDER.map((planId) => {
          const plan = SUBSCRIPTION_PLANS[planId];
          const price = prices[planId] ?? plan.fallbackPrice;
          const priceLine = `${price} ${plan.priceUnit}`;
          return (
            <div key={planId} className="subscription-plan-row">
              <div className="subscription-plan-copy">
                <p className="subscription-plan-name">{plan.label}</p>
                <p className="subscription-plan-meta">
                  {t('premium.length', { length: plan.length })}
                  {plan.autoRenewing ? ` · ${t('premium.autoRenew')}` : ''}
                </p>
                <p className="subscription-plan-price">
                  {t('premium.price', { price: priceLine })}
                </p>
                <p className="subscription-plan-limit">
                  {highlightWhatsApp(t('premium.dailyConverts'))}
                </p>
              </div>
              <IonButton
                expand="block"
                fill="solid"
                disabled={busyPlan !== null}
                onClick={() => run(() => purchaseManager.purchasePlan(planId), planId)}
              >
                {busyPlan === planId ? (
                  <IonSpinner name="crescent" />
                ) : plan.autoRenewing ? (
                  t('premium.subscribe', { plan: plan.label })
                ) : (
                  t('premium.buy', { plan: plan.label })
                )}
              </IonButton>
            </div>
          );
        })}

        <IonButton
          expand="block"
          fill="clear"
          disabled={busyPlan !== null}
          onClick={() => run(() => purchaseManager.restorePurchases(), 'restore')}
        >
          {busyPlan === 'restore' ? <IonSpinner name="crescent" /> : t('premium.restore')}
        </IonButton>
      </div>

      <p className="subscription-plans-legal">
        <a
          href={LEGAL_URLS.privacyPolicy}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => openLegalUrl(LEGAL_URLS.privacyPolicy, event)}
        >
          {t('premium.privacy')}
        </a>
        <span aria-hidden="true"> · </span>
        <a
          href={LEGAL_URLS.termsOfUse}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => openLegalUrl(LEGAL_URLS.termsOfUse, event)}
        >
          {t('premium.terms')}
        </a>
      </p>

      {error ? (
        <IonText color="danger">
          <p className="subscription-plans-error">{error}</p>
        </IonText>
      ) : null}
    </div>
  );
};
