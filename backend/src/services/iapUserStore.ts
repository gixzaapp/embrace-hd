import { randomUUID } from 'node:crypto';
import { HttpError } from '../middleware/errorHandler.js';
import { usersRepo } from '../storage/repositories.js';
import type { AuthUser, SubscriptionVerifyResult } from '../types.js';
import { verifySubscription } from './revenueCat.js';
import {
  guestPhoneFromDeviceId,
  isGuestPhoneE164,
} from './userStore.js';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function applyDeviceId(user: AuthUser, deviceId: string): void {
  if (!user.deviceIds.includes(deviceId)) {
    user.deviceIds.push(deviceId);
  }
}

export function applyIapToUser(
  user: AuthUser,
  deviceId: string,
  subscription: SubscriptionVerifyResult
): void {
  applyDeviceId(user, deviceId);
  user.iapIsPremium = subscription.isPremium;
  user.iapPlan = subscription.activePlan;
  user.iapProductId = subscription.productIdentifier;
  user.iapExpiresAt = subscription.expirationDate;
  user.iapWillRenew = subscription.willRenew;
  user.iapAppUserId = deviceId;
  user.iapUpdatedAt = subscription.verifiedAt;
  user.updatedAt = new Date().toISOString();
}

export function storedIapIsActive(user: AuthUser): boolean {
  if (!user.iapIsPremium) return false;
  if (!user.iapExpiresAt) return true;
  const exp = new Date(user.iapExpiresAt).getTime();
  if (Number.isNaN(exp)) return false;
  return exp > Date.now();
}

async function ensureGuestUser(deviceId: string): Promise<AuthUser> {
  const phoneE164 = guestPhoneFromDeviceId(deviceId);
  const existing = await usersRepo.findByPhone(phoneE164);
  if (existing) {
    applyDeviceId(existing, deviceId);
    return existing;
  }

  const now = new Date().toISOString();
  const user: AuthUser = {
    id: randomUUID(),
    phoneE164,
    name: 'Guest',
    deviceIds: [deviceId],
    createdAt: now,
    updatedAt: now,
  };
  await usersRepo.put(user);
  return user;
}

/**
 * Prefer an existing WhatsApp user already linked to this device.
 * Always include the signed-in user (guest or WhatsApp).
 * Create a guest row only when no user exists yet.
 */
export async function resolveIapUsers(
  deviceId: string,
  sessionUser?: AuthUser | null
): Promise<AuthUser[]> {
  const id = deviceId.trim();
  if (!id) {
    throw new HttpError(400, 'deviceId is required');
  }

  const targets = new Map<string, AuthUser>();
  const linked = await usersRepo.findByDeviceId(id);

  for (const user of linked) {
    if (!isGuestPhoneE164(user.phoneE164)) {
      targets.set(user.id, user);
    }
  }

  if (sessionUser) {
    const latest = (await usersRepo.getById(sessionUser.id)) ?? sessionUser;
    targets.set(latest.id, latest);
  }

  if (targets.size === 0) {
    const guest = await ensureGuestUser(id);
    targets.set(guest.id, guest);
  }

  return [...targets.values()];
}

export async function syncIapToUsers(options: {
  deviceId: string;
  sessionUser?: AuthUser | null;
  subscription: SubscriptionVerifyResult;
}): Promise<AuthUser[]> {
  const users = await resolveIapUsers(options.deviceId, options.sessionUser);
  const saved: AuthUser[] = [];

  for (const user of users) {
    const latest = (await usersRepo.getById(user.id)) ?? user;
    applyIapToUser(latest, options.deviceId.trim(), options.subscription);
    await usersRepo.put(latest);
    saved.push(latest);
  }

  return saved;
}

export async function verifyAndRecordIap(options: {
  deviceId: string;
  sessionUser?: AuthUser | null;
  requirePremium?: boolean;
}): Promise<{
  subscription: SubscriptionVerifyResult;
  users: AuthUser[];
}> {
  const deviceId = options.deviceId.trim();
  if (!deviceId) {
    throw new HttpError(400, 'deviceId is required');
  }

  let subscription = await verifySubscription(deviceId);
  if (options.requirePremium && !subscription.isPremium) {
    await sleep(800);
    subscription = await verifySubscription(deviceId);
  }

  if (options.requirePremium && !subscription.isPremium) {
    throw new HttpError(409, 'No active subscription found for this device');
  }

  const users = await syncIapToUsers({
    deviceId,
    sessionUser: options.sessionUser,
    subscription,
  });

  return { subscription, users };
}
