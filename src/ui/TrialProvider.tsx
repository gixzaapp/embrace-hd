import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { resolveEntitlements, type EntitlementFlags } from '../core/entitlements';
import { formatTrialCountdown, type TrialStatus } from '../core/trial';
import { IAP_UI_ENABLED, type SubscriptionStatus } from '../core/subscription';
import { initializeTrialOnLaunch, syncTrialStartFromServer, trialManager } from '../services/trialManager';
import { purchaseManager } from '../services/purchaseManager';
import { adsManager } from '../services/adsManager';
import { getOrCreateDeviceId } from '../services/deviceId';
import {
  fetchEntitlementsRemote,
  isBackendEnabled,
} from '../services/backendEntitlements';
import { fetchDeliveryStatus } from '../services/whatsappDelivery';
import { useAuth } from './AuthProvider';

type TrialContextValue = {
  status: TrialStatus | null;
  subscription: SubscriptionStatus | null;
  loading: boolean;
  error: string | null;
  isSubscribed: boolean;
  isTrialActive: boolean;
  isTrialExpired: boolean;
  /** Trial active OR always — HD convert allowed (length may be capped) */
  canExportHd: boolean;
  /** @deprecated use canExportHd */
  premiumUnlocked: boolean;
  /** 60s Status — false after trial ends until Premium */
  canUse60sStatus: boolean;
  /** Always false — watermark burn-in removed */
  shouldApplyWatermark: boolean;
  /** Trial active or expired → Google Ads */
  shouldShowAds: boolean;
  /** Settings → Log out (from backend featureFlags.showLogout) */
  showLogout: boolean;
  /** Settings → Unlock Premium (from backend featureFlags.showUnlockPremium) */
  showUnlockPremium: boolean;
  countdownLabel: string | null;
  /** True when last refresh used the Node backend */
  serverVerified: boolean;
  /** Premium converts left today. Null until known, or when the user is not premium. */
  convertsRemaining: number | null;
  refresh: () => Promise<void>;
  refreshConvertsRemaining: () => Promise<void>;
};

const TrialContext = createContext<TrialContextValue | null>(null);

const idleTrial: TrialStatus = {
  phase: 'not_started',
  startDateIso: null,
  daysRemaining: trialManager.durationDays,
  isExpired: false,
  premiumUnlocked: false,
  durationDays: trialManager.durationDays,
};

export const TrialProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { token } = useAuth();
  const [status, setStatus] = useState<TrialStatus | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionStatus | null>(null);
  const [serverFlags, setServerFlags] = useState<EntitlementFlags | null>(null);
  const [showLogout, setShowLogout] = useState(false);
  const [showUnlockPremium, setShowUnlockPremium] = useState(false);
  const [serverVerified, setServerVerified] = useState(false);
  const [convertsRemaining, setConvertsRemaining] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshConvertsRemaining = useCallback(async () => {
    if (!token || !isBackendEnabled()) {
      setConvertsRemaining(null);
      return;
    }
    const status = await fetchDeliveryStatus(token);
    if (!status) return;
    if (status.premium && status.remaining != null) {
      setConvertsRemaining(status.remaining);
      return;
    }
    if (!status.premium) setConvertsRemaining(null);
  }, [token]);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    setServerVerified(false);
    setServerFlags(null);
    setShowLogout(false);
    setShowUnlockPremium(false);

    try {
      const deviceId = await getOrCreateDeviceId();
      await Promise.all([
        IAP_UI_ENABLED
          ? purchaseManager.configure(deviceId)
          : Promise.resolve(),
        adsManager.initialize(),
      ]);

      // Online + signed-in: server owns the trial (account-based).
      // Before login / offline: do not mint a new local trial that looks like a reset.
      const backendOn = isBackendEnabled();
      const [localTrial, localSub] = await Promise.all([
        initializeTrialOnLaunch({ deferStart: backendOn }),
        IAP_UI_ENABLED
          ? purchaseManager.checkSubscription().catch(() => null)
          : Promise.resolve(null),
      ]);

      setStatus(localTrial);
      setSubscription(localSub);

      if (backendOn && token) {
        try {
          const remote = await fetchEntitlementsRemote(
            deviceId,
            deviceId,
            token
          );
          setStatus(remote.trial);
          if (remote.trial.startDateIso) {
            await syncTrialStartFromServer(remote.trial.startDateIso);
          }
          setSubscription({
            isPremium: remote.subscription.isPremium,
            entitlementId: remote.subscription.entitlementId,
            activePlan: remote.subscription.activePlan,
            productIdentifier: remote.subscription.productIdentifier,
            expirationDate: remote.subscription.expirationDate,
            willRenew: remote.subscription.willRenew,
          });
          setServerFlags(remote.flags);
          setShowLogout(Boolean(remote.config.featureFlags?.showLogout));
          setShowUnlockPremium(Boolean(remote.config.featureFlags?.showUnlockPremium));
          setServerVerified(true);
        } catch (apiErr) {
          console.warn('[TrialProvider] Backend entitlements failed; using local', apiErr);
        }
      }

      await refreshConvertsRemaining();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load entitlement status');
      setStatus(idleTrial);
      setSubscription(null);
      setServerFlags(null);
      setShowLogout(false);
      setShowUnlockPremium(false);
      setConvertsRemaining(null);
    } finally {
      setLoading(false);
    }
  }, [token, refreshConvertsRemaining]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo<TrialContextValue>(() => {
    const localFlags = resolveEntitlements({
      isSubscribed: subscription?.isPremium ?? false,
      trialPhase: status?.phase ?? null,
    });
    const flags = serverFlags ?? localFlags;
    // While IAP UI is off, do not lock 60s behind an unpurchaseable Premium gate.
    const canUse60sStatus = IAP_UI_ENABLED ? flags.canUse60sStatus : true;
    const showPremiumUi = IAP_UI_ENABLED && showUnlockPremium;

    const countdownLabel =
      flags.isTrialActive && status
        ? formatTrialCountdown(status.daysRemaining)
        : null;

    return {
      status,
      subscription,
      loading,
      error,
      isSubscribed: flags.isPremiumUser,
      isTrialActive: flags.isTrialActive,
      isTrialExpired: flags.isTrialExpired,
      canExportHd: flags.canExportHd,
      premiumUnlocked: flags.canExportHd,
      canUse60sStatus,
      shouldApplyWatermark: false,
      shouldShowAds: flags.shouldShowAds,
      showLogout,
      showUnlockPremium: showPremiumUi,
      countdownLabel,
      serverVerified,
      convertsRemaining: flags.isPremiumUser ? convertsRemaining : null,
      refresh,
      refreshConvertsRemaining,
    };
  }, [
    status,
    subscription,
    loading,
    error,
    refresh,
    refreshConvertsRemaining,
    serverFlags,
    serverVerified,
    showLogout,
    showUnlockPremium,
    convertsRemaining,
  ]);

  return <TrialContext.Provider value={value}>{children}</TrialContext.Provider>;
};

export function useTrial(): TrialContextValue {
  const ctx = useContext(TrialContext);
  if (!ctx) {
    throw new Error('useTrial must be used within TrialProvider');
  }
  return ctx;
}
