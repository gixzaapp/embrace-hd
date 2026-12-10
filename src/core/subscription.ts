/** RevenueCat / IAP subscription configuration */

export type SubscriptionPlanId = 'monthly' | 'yearly' | 'lifetime';

export const PREMIUM_ENTITLEMENT_ID = 'premium';

/**
 * Master switch for in-app purchase UI.
 * false = hide Unlock Premium / Subscribe / Restore everywhere (Play approval while
 * RevenueCat Android is not configured). Re-enable when Google IAP is live.
 */
export const IAP_UI_ENABLED = false;

/**
 * Product identifiers — match App Store / Play Console / RevenueCat dashboard.
 * Override via env if needed.
 */
export const SUBSCRIPTION_PRODUCT_IDS = {
  monthly: 'embrace_hd_monthly',
  yearly: 'embrace_hd_yearly',
  lifetime: 'embrace_hd_lifetime',
} as const satisfies Record<SubscriptionPlanId, string>;

/** Public legal pages required in the iOS subscription purchase UI (ASC 3.1.2). */
export const LEGAL_URLS = {
  privacyPolicy: 'https://embraceapp.co.uk/privacy.html',
  termsOfUse: 'https://embraceapp.co.uk/terms.html',
} as const;

export const SUBSCRIPTION_PLANS: Record<
  SubscriptionPlanId,
  {
    id: SubscriptionPlanId;
    /** Match App Store Connect IAP Display Name */
    label: string;
    length: string;
    /** Shown with price, e.g. "per month" / "per year" (ASC 3.1.2 price per unit) */
    priceUnit: string;
    /** Fallback when StoreKit / RevenueCat price is not loaded yet */
    fallbackPrice: string;
    productId: string;
    autoRenewing: boolean;
    optional?: boolean;
  }
> = {
  monthly: {
    id: 'monthly',
    label: 'Embrace HD Monthly',
    length: '1 month',
    priceUnit: 'per month',
    fallbackPrice: '$4.99',
    productId: SUBSCRIPTION_PRODUCT_IDS.monthly,
    autoRenewing: true,
  },
  yearly: {
    id: 'yearly',
    label: 'Embrace HD Yearly',
    length: '1 year',
    priceUnit: 'per year',
    fallbackPrice: '$39.99',
    productId: SUBSCRIPTION_PRODUCT_IDS.yearly,
    autoRenewing: true,
  },
  lifetime: {
    id: 'lifetime',
    label: 'Embrace HD Lifetime',
    length: 'One-time purchase',
    priceUnit: 'one-time',
    fallbackPrice: '$99.99',
    productId: SUBSCRIPTION_PRODUCT_IDS.lifetime,
    autoRenewing: false,
    optional: true,
  },
};

export type SubscriptionStatus = {
  isPremium: boolean;
  entitlementId: string;
  activePlan: SubscriptionPlanId | null;
  productIdentifier: string | null;
  expirationDate: string | null;
  willRenew: boolean;
};

/**
 * Match store / RevenueCat product ids.
 * Google Play Billing 5+ often reports `productId:basePlanId` (e.g. embrace_hd_monthly:monthly).
 */
export function matchSubscriptionPlanId(
  productIdentifier: string,
  products: Record<SubscriptionPlanId, string> = SUBSCRIPTION_PRODUCT_IDS
): SubscriptionPlanId | null {
  const raw = productIdentifier.trim();
  if (!raw) return null;
  const base = raw.split(':')[0] ?? raw;
  const entries = Object.entries(products) as [SubscriptionPlanId, string][];
  const exact = entries.find(([, id]) => id === raw || id === base);
  return exact?.[0] ?? null;
}

export function getRevenueCatApiKey(platform: string): string {
  const apple =
    import.meta.env.VITE_REVENUECAT_APPLE_API_KEY ??
    import.meta.env.VITE_REVENUECAT_API_KEY ??
    '';
  const google =
    import.meta.env.VITE_REVENUECAT_GOOGLE_API_KEY ??
    import.meta.env.VITE_REVENUECAT_API_KEY ??
    '';

  if (platform === 'ios') return apple;
  if (platform === 'android') return google;
  // Web / unknown — prefer apple key or generic for SDK configure in dev
  return apple || google;
}
