import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';
import { HttpError } from '../middleware/errorHandler.js';
import { query } from '../storage/postgres.js';
import { isAppReviewPhone } from './appReview.js';
import { storedIapIsActive, syncIapToUsers } from './iapUserStore.js';
import { verifySubscription } from './revenueCat.js';
import type { AuthUser } from './userStore.js';

/**
 * Converts allowed per user per UTC day. 0 = unlimited.
 * Note: do not use `|| fallback` — that treats 0 as missing.
 */
function parseDailyLimit(raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw.trim() === '') return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.floor(n);
}

/** Free users: unlimited (in-app delivery costs nothing per message). */
export const FREE_EXPORTS_PER_UTC_DAY = parseDailyLimit(
  process.env.EXPORT_FREE_DAILY_LIMIT,
  0
);

/** Premium users: 4 a day (WhatsApp delivery). */
export const PREMIUM_EXPORTS_PER_UTC_DAY = parseDailyLimit(
  process.env.EXPORT_PREMIUM_DAILY_LIMIT,
  4
);

type FileQuotaStore = Record<string, number>;

function quotaFilePath(): string {
  return path.join(env.dataDir, 'export_daily_quota.json');
}

function utcDayKey(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}

async function ensureQuotaTable(): Promise<void> {
  await query(`
    CREATE TABLE IF NOT EXISTS export_daily_quota (
      user_id       UUID NOT NULL,
      day_utc       DATE NOT NULL,
      convert_count INT NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, day_utc)
    )
  `);
}

async function readCount(userId: string, day: string): Promise<number> {
  if (env.storageDriver === 'postgres') {
    await ensureQuotaTable();
    const { rows } = await query<{ convert_count: number }>(
      `SELECT convert_count FROM export_daily_quota
       WHERE user_id = $1 AND day_utc = $2::date`,
      [userId, day]
    );
    return Number(rows[0]?.convert_count ?? 0);
  }

  const raw = await fs.readFile(quotaFilePath(), 'utf8').catch(() => '{}');
  const store = JSON.parse(raw || '{}') as FileQuotaStore;
  return Number(store[`${userId}:${day}`] ?? 0);
}

async function incrementCount(userId: string, day: string): Promise<number> {
  if (env.storageDriver === 'postgres') {
    await ensureQuotaTable();
    const { rows } = await query<{ convert_count: number }>(
      `INSERT INTO export_daily_quota (user_id, day_utc, convert_count)
       VALUES ($1, $2::date, 1)
       ON CONFLICT (user_id, day_utc) DO UPDATE
         SET convert_count = export_daily_quota.convert_count + 1
       RETURNING convert_count`,
      [userId, day]
    );
    return Number(rows[0]?.convert_count ?? 1);
  }

  const raw = await fs.readFile(quotaFilePath(), 'utf8').catch(() => '{}');
  const store = JSON.parse(raw || '{}') as FileQuotaStore;
  const key = `${userId}:${day}`;
  const next = Number(store[key] ?? 0) + 1;
  store[key] = next;
  // Keep today + yesterday only
  const yesterday = utcDayKey(new Date(Date.now() - 86_400_000));
  for (const k of Object.keys(store)) {
    if (!k.endsWith(`:${day}`) && !k.endsWith(`:${yesterday}`)) {
      delete store[k];
    }
  }
  await fs.mkdir(env.dataDir, { recursive: true });
  await fs.writeFile(quotaFilePath(), JSON.stringify(store), 'utf8');
  return next;
}

/**
 * Premium if any linked device (or user id) has an active RevenueCat entitlement.
 * Android without an active Play/RevenueCat entitlement stays non-premium → quota applies.
 */
export async function userHasPremium(user: AuthUser): Promise<boolean> {
  const candidates = [
    ...new Set(
      [user.id, ...(user.deviceIds ?? [])].map((s) => s.trim()).filter(Boolean)
    ),
  ];
  const deviceId = (user.iapAppUserId || user.deviceIds?.[0] || '').trim();
  let lastVerified: Awaited<ReturnType<typeof verifySubscription>> | null = null;
  let verifyFailed = false;

  for (const appUserId of candidates) {
    try {
      const sub = await verifySubscription(appUserId);
      lastVerified = sub;
      if (sub.isPremium) {
        if (deviceId) {
          await syncIapToUsers({
            deviceId,
            sessionUser: user,
            subscription: sub,
          }).catch((err) => {
            console.warn('[ExportQuota] IAP user sync failed', err);
          });
        }
        return true;
      }
    } catch (err) {
      verifyFailed = true;
      console.warn('[ExportQuota] premium check failed', appUserId, err);
    }
  }

  if (lastVerified && deviceId) {
    await syncIapToUsers({
      deviceId,
      sessionUser: user,
      subscription: lastVerified,
    }).catch((err) => {
      console.warn('[ExportQuota] IAP user sync failed', err);
    });
    return false;
  }

  return verifyFailed && storedIapIsActive(user);
}

/** Give a convert back when the job failed. */
export async function releaseExportQuota(
  userId: string,
  day: string
): Promise<void> {
  if (env.storageDriver === 'postgres') {
    await query(
      `UPDATE export_daily_quota
         SET convert_count = GREATEST(convert_count - 1, 0)
       WHERE user_id = $1 AND day_utc = $2::date`,
      [userId, day]
    );
    return;
  }

  const raw = await fs.readFile(quotaFilePath(), 'utf8').catch(() => '{}');
  const store = JSON.parse(raw || '{}') as FileQuotaStore;
  const key = `${userId}:${day}`;
  store[key] = Math.max(Number(store[key] ?? 0) - 1, 0);
  await fs.mkdir(env.dataDir, { recursive: true });
  await fs.writeFile(quotaFilePath(), JSON.stringify(store), 'utf8');
}

/** Today's allowance for the app to show. remaining = null means unlimited. */
export async function exportAllowance(user: AuthUser): Promise<{
  premium: boolean;
  limit: number | null;
  remaining: number | null;
}> {
  if (isAppReviewPhone(user.phoneE164)) {
    return { premium: false, limit: null, remaining: null };
  }
  const premium = await userHasPremium(user).catch(() => false);
  const limit = premium ? PREMIUM_EXPORTS_PER_UTC_DAY : FREE_EXPORTS_PER_UTC_DAY;
  if (limit <= 0) return { premium, limit: null, remaining: null };
  const used = await readCount(user.id, utcDayKey()).catch(() => 0);
  return { premium, limit, remaining: Math.max(limit - used, 0) };
}

/**
 * Call before enqueueing an export. Counts it against today's limit.
 * `countedDay` is set when a convert was counted (release it if the job fails).
 */
export async function consumeExportQuota(
  user: AuthUser
): Promise<{ premium: boolean; countedDay?: string }> {
  if (isAppReviewPhone(user.phoneE164)) return { premium: false };

  const premium = await userHasPremium(user).catch(() => false);
  const limit = premium ? PREMIUM_EXPORTS_PER_UTC_DAY : FREE_EXPORTS_PER_UTC_DAY;
  if (limit <= 0) return { premium };

  const day = utcDayKey();
  let used = 0;
  try {
    used = await readCount(user.id, day);
  } catch (err) {
    // Soft-fail closed would brick Convert — soft-open with a warning.
    console.warn('[ExportQuota] read failed — allowing convert', err);
    return { premium };
  }

  if (used >= limit) {
    throw new HttpError(
      429,
      `Daily limit reached: ${limit} HD converts per day. Try again tomorrow.`
    );
  }

  try {
    await incrementCount(user.id, day);
  } catch (err) {
    console.warn('[ExportQuota] increment failed — allowing convert', err);
    return { premium };
  }
  return { premium, countedDay: day };
}
