/**
 * WhatsApp OTP auth screens gate.
 *
 * Default OFF — new installs go straight to Home as Guest (no OTP / Meta Auth).
 * Existing signed-in WhatsApp sessions keep working.
 *
 * Restore OTP screens:
 *   1. Set VITE_AUTH_SCREENS_ENABLED=true (or flip DEFAULT below to true)
 *   2. Rebuild the app
 * Guests are then sent to /auth; real WhatsApp accounts still open the app.
 */
const DEFAULT_AUTH_SCREENS_ENABLED = false;

export function areAuthScreensEnabled(): boolean {
  const raw = import.meta.env.VITE_AUTH_SCREENS_ENABLED?.trim().toLowerCase();
  if (raw === 'true' || raw === '1' || raw === 'on' || raw === 'yes') return true;
  if (raw === 'false' || raw === '0' || raw === 'off' || raw === 'no') return false;
  return DEFAULT_AUTH_SCREENS_ENABLED;
}

/** Synthetic guest numbers use +999… — not a real WhatsApp line. */
export function isGuestAuthUser(user: {
  phoneE164?: string | null;
  isGuest?: boolean;
} | null): boolean {
  if (!user) return false;
  if (user.isGuest === true) return true;
  return Boolean(user.phoneE164?.startsWith('+999'));
}
