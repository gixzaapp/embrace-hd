import { apiFetch, getApiBaseUrl, isBackendEnabled } from './apiClient';

export type DeliveryStatus = {
  premium: boolean;
  /** null = unlimited */
  limit: number | null;
  remaining: number | null;
  whatsapp: {
    /** Premium user whose video should go to WhatsApp. */
    required: boolean;
    /** Number linked and Meta's 24h window open. */
    ready: boolean;
    phoneHint: string | null;
    businessPhoneE164: string | null;
    message: string | null;
  };
};

/** Null when unknown (offline, older server): convert continues as in-app. */
export async function fetchDeliveryStatus(
  token: string
): Promise<DeliveryStatus | null> {
  if (!isBackendEnabled() || !getApiBaseUrl()) return null;
  try {
    return await apiFetch<DeliveryStatus>('/v1/export/delivery', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch (err) {
    console.warn('[Delivery] status check failed', err);
    return null;
  }
}
