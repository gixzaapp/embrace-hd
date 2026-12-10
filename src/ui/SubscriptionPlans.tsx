import { useEffect, useState, type MouseEvent } from 'react';
import { Capacitor } from '@capacitor/core';
import { IonButton, IonSpinner, IonText } from '@ionic/react';
import {
  IAP_UI_ENABLED,
  LEGAL_URLS,
  SUBSCRIPTION_PLANS,
  type SubscriptionPlanId,
} from '../core/subscription';
import { purchaseManager } from '../services/purchaseManager';
import { useTrial } from './TrialProvider';
import './SubscriptionPlans.css';

const PLAN_ORDER: SubscriptionPlanId[] = ['monthly', 'yearly', 'lifetime'];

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
  const [busyPlan, setBusyPlan] = useState<SubscriptionPlanId | 'restore' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [prices, setPrices] = useState<Partial<Record<SubscriptionPlanId, string>>>({});

  useEffect(() => {
    if (!IAP_UI_ENABLED) return;
    let cancelled = false;
    void (async () => {
      try {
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
  }, []);

  if (!IAP_UI_ENABLED) {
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
      await refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Purchase failed';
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
      ? 'Google Play subscriptions'
      : platform === 'ios'
        ? 'your Apple ID subscriptions'
        : 'your store subscriptions';

  return (
    <div className="subscription-plans">
      <IonText>
        <p className="subscription-plans-title">Unlock Premium</p>
        <p className="subscription-plans-sub">
          Embrace HD Premium unlocks HD WhatsApp Status convert without limits.
          Monthly and Yearly auto-renew unless cancelled in {renewStore}.
          Lifetime is a one-time purchase.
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
                  Length: {plan.length}
                  {plan.autoRenewing ? ' · Auto-renewable' : ''}
                </p>
                <p className="subscription-plan-price">Price: {priceLine}</p>
              </div>
              <IonButton
                expand="block"
                fill={planId === 'yearly' ? 'solid' : 'outline'}
                disabled={busyPlan !== null}
                onClick={() => run(() => purchaseManager.purchasePlan(planId), planId)}
              >
                {busyPlan === planId ? (
                  <IonSpinner name="crescent" />
                ) : plan.autoRenewing ? (
                  `Subscribe — ${plan.label}`
                ) : (
                  `Buy — ${plan.label}`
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
          {busyPlan === 'restore' ? <IonSpinner name="crescent" /> : 'Restore purchases'}
        </IonButton>
      </div>

      <p className="subscription-plans-legal">
        <a
          href={LEGAL_URLS.privacyPolicy}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => openLegalUrl(LEGAL_URLS.privacyPolicy, event)}
        >
          Privacy Policy
        </a>
        <span aria-hidden="true"> · </span>
        <a
          href={LEGAL_URLS.termsOfUse}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => openLegalUrl(LEGAL_URLS.termsOfUse, event)}
        >
          Terms of Use (EULA)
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
