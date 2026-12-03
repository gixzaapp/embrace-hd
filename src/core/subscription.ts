/** RevenueCat / IAP subscription configuration */

export type SubscriptionPlanId = 'monthly' | 'yearly' | 'lifetime';

export const PREMIUM_ENTITLEMENT_ID = 'premium';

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
    fallbackPrice: '$3.99',
    productId: SUBSCRIPTION_PRODUCT_IDS.monthly,
    autoRenewing: true,
  },
  yearly: {
    id: 'yearly',
    label: 'Embrace HD Yearly',
    length: '1 year',
    priceUnit: 'per year',
    fallbackPrice: '$29.99',
    productId: SUBSCRIPTION_PRODUCT_IDS.yearly,
    autoRenewing: true,
  },
  lifetime: {
    id: 'lifetime',
    label: 'Embrace HD Lifetime',
    length: 'One-time purchase',
    priceUnit: 'one-time',
    fallbackPrice: 'See App Store price',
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
