export type SubscriptionPlanId = 'monthly' | 'yearly' | 'lifetime';

export type AppConfig = {
  appId: string;
  trialDurationDays: number;
  adsEnabled: boolean;
  premiumEntitlementId: string;
  products: Record<SubscriptionPlanId, string>;
  featureFlags: {
    lifetimePlan: boolean;
    imageToVideo: boolean;
    nativeWatermark: boolean;
    /** Settings → Log out button */
    showLogout: boolean;
    /** Settings → Unlock Premium / Subscription plans */
    showUnlockPremium: boolean;
    /**
     * Backend applies Edit crop/trim/sound during Convert.
     * Missing/false = older servers; clients should omit editRecipe or fall back.
     */
    editRecipe?: boolean;
    /**
     * After WhatsApp delivery, keep the file briefly so the app can
     * download and preview it. Missing/false = WhatsApp only.
     */
    convertPreview?: boolean;
  };
  minAppVersion: string;
  updatedAt: string;
};

export type SubscriptionVerifyResult = {
  isPremium: boolean;
  entitlementId: string;
  activePlan: SubscriptionPlanId | null;
  productIdentifier: string | null;
  expirationDate: string | null;
  willRenew: boolean;
  verifiedAt: string;
};

export type TrialPhase = 'not_started' | 'active' | 'expired';

export type TrialClaimResult = {
  phase: TrialPhase;
  startDateIso: string | null;
  daysRemaining: number;
  isExpired: boolean;
  premiumUnlocked: boolean;
  durationDays: number;
};

export type EntitlementFlags = {
  isPremiumUser: boolean;
  isTrialActive: boolean;
  isTrialExpired: boolean;
  shouldApplyWatermark: boolean;
  shouldShowAds: boolean;
  canExportHd: boolean;
  /** 60s Status — premium or active trial only */
  canUse60sStatus: boolean;
};

export type EntitlementsResponse = {
  deviceId: string;
  appUserId: string;
  subscription: SubscriptionVerifyResult;
  trial: TrialClaimResult;
  flags: EntitlementFlags;
  config: Pick<AppConfig, 'trialDurationDays' | 'adsEnabled' | 'featureFlags' | 'minAppVersion'>;
  verifiedAt: string;
};

export type TrialRecord = {
  deviceId: string;
  startDateIso: string;
  claimedAt: string;
};

export type UserTrialRecord = {
  userId: string;
  startDateIso: string;
  claimedAt: string;
};

export type AuthUser = {
  id: string;
  phoneE164: string;
  name?: string;
  deviceIds: string[];
  /** Last inbound WhatsApp message from this user (opens Cloud API 24h window). */
  lastInboundWhatsAppAt?: string;
  /** Last verified IAP / RevenueCat premium flag. */
  iapIsPremium?: boolean;
  iapPlan?: SubscriptionPlanId | null;
  iapProductId?: string | null;
  /** Null / missing with premium = lifetime or non-expiring. */
  iapExpiresAt?: string | null;
  iapWillRenew?: boolean;
  /** RevenueCat app user id used for this purchase (deviceId today). */
  iapAppUserId?: string | null;
  iapUpdatedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type OtpRecord = {
  phoneE164: string;
  codeHash: string;
  mode: 'login' | 'register';
  name?: string;
  deviceId?: string;
  attempts: number;
  expiresAt: string;
  createdAt: string;
};

export type SessionRecord = {
  token: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
};
