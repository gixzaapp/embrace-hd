import { env } from '../config/env.js';

/** +44 7733198767 and +44 07733198767 both become 447733198767. */
export function canonicalPhoneDigits(phone: string): string {
  let digits = phone.replace(/\D/g, '');
  if (digits.startsWith('440')) digits = `44${digits.slice(3)}`;
  return digits;
}

/**
 * App Store review / static-OTP allowlist from AUTH_TEST_OTP_PHONES.
 * These accounts can Convert without WhatsApp activation.
 */
export function isAppReviewPhone(phoneE164: string): boolean {
  const target = canonicalPhoneDigits(phoneE164);
  return env.authTestOtpPhones.some(
    (allowed) => canonicalPhoneDigits(allowed) === target
  );
}
