import { env } from '../config/env.js';
import { HttpError } from '../middleware/errorHandler.js';

/** Reject WhatsApp OTP auth when AUTH_WHATSAPP_OTP is not enabled. */
export function assertWhatsAppOtpEnabled(): void {
  if (env.authWhatsAppOtpEnabled) return;
  throw new HttpError(503, env.authWhatsAppOtpDisabledMessage);
}

export function isWhatsAppOtpEnabled(): boolean {
  return env.authWhatsAppOtpEnabled;
}
