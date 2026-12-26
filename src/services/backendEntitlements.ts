import type { SubscriptionPlanId, SubscriptionStatus } from '../core/subscription';
import type { TrialStatus } from '../core/trial';
import type { EntitlementFlags } from '../core/entitlements';
import { apiFetch, isBackendEnabled } from './apiClient';

export type RemoteAppConfig = {
  appId: string;
  trialDurationDays: number;
  adsEnabled: boolean;
  premiumEntitlementId: string;
  products: Record<SubscriptionPlanId, string>;
  featureFlags: {
    lifetimePlan: boolean;
    imageToVideo: boolean;
    nativeWatermark: boolean;
    showLogout: boolean;
    showUnlockPremium: boolean;
    /** Present on new backends that apply crop/trim/sound during Convert. */
    editRecipe?: boolean;
    /** In-app preview of the converted video, in addition to WhatsApp. */
    convertPreview?: boolean;
  };
  minAppVersion: string;
  updatedAt: string;
  exportEnabled?: boolean;
  /** Free converts per UTC day. 0 = unlimited. Missing on older servers. */
  exportFreeDailyLimit?: number;
};

export type BackendSubscriptionVerify = SubscriptionStatus & {
  verifiedAt: string;
};

export type BackendEntitlementsResponse = {
  deviceId: string;
  appUserId: string;
  subscription: BackendSubscriptionVerify;
  trial: TrialStatus;
  flags: EntitlementFlags;
  config: {
    trialDurationDays: number;
    adsEnabled: boolean;
    featureFlags: RemoteAppConfig['featureFlags'];
    minAppVersion: string;
  };
  verifiedAt: string;
};

export async function fetchRemoteConfig(): Promise<RemoteAppConfig> {
  return apiFetch<RemoteAppConfig>('/v1/config');
}

export async function verifySubscriptionRemote(
  appUserId: string
): Promise<BackendSubscriptionVerify> {
  return apiFetch<BackendSubscriptionVerify>('/v1/subscription/verify', {
    method: 'POST',
    body: JSON.stringify({ appUserId }),
  });
}

export async function recordSubscriptionRemote(
  deviceId: string,
  authToken: string,
  options?: { requirePremium?: boolean }
): Promise<BackendSubscriptionVerify> {
  const requirePremium = options?.requirePremium !== false;
  const attempt = () =>
    apiFetch<{ ok: boolean; subscription: BackendSubscriptionVerify }>(
      '/v1/subscription/record',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ deviceId, requirePremium }),
      }
    );

  try {
    const result = await attempt();
    return result.subscription;
  } catch (err) {
    if (!requirePremium) throw err;
    await new Promise((resolve) => setTimeout(resolve, 900));
    const result = await attempt();
    return result.subscription;
  }
}

export async function claimTrialRemote(deviceId: string): Promise<TrialStatus> {
  return apiFetch<TrialStatus>('/v1/trial/claim', {
    method: 'POST',
    body: JSON.stringify({ deviceId }),
  });
}

export async function fetchEntitlementsRemote(
  deviceId: string,
  appUserId?: string,
  authToken?: string
): Promise<BackendEntitlementsResponse> {
  const params = new URLSearchParams({ deviceId });
  if (appUserId) params.set('appUserId', appUserId);
  return apiFetch<BackendEntitlementsResponse>(`/v1/entitlements?${params}`, {
    headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
  });
}

export { isBackendEnabled };
