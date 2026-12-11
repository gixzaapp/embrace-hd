import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';
import { HttpError } from '../middleware/errorHandler.js';
import { query } from '../storage/postgres.js';
import { isAppReviewPhone } from './appReview.js';
import { verifySubscription } from './revenueCat.js';
import type { AuthUser } from './userStore.js';

/**
 * Free (non-premium) converts allowed per user per UTC day.
 * Set EXPORT_FREE_DAILY_LIMIT=0 to disable the cap (unlimited).
 * Note: do not use `|| 2` — that treats 0 as missing.
 */
function parseFreeDailyLimit(): number {
  const raw = process.env.EXPORT_FREE_DAILY_LIMIT;
  if (raw === undefined || raw.trim() === '') return 2;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return 2;
  return Math.floor(n);
}

export const FREE_EXPORTS_PER_UTC_DAY = parseFreeDailyLimit();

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
  for (const appUserId of candidates) {
    try {
      const sub = await verifySubscription(appUserId);
      if (sub.isPremium) return true;
    } catch (err) {
      console.warn('[ExportQuota] premium check failed', appUserId, err);
    }
  }
  return false;
}

/**
 * Call before enqueueing an export. Premium / App Review phones are unlimited.
 * Non-premium: max FREE_EXPORTS_PER_UTC_DAY converts per UTC day.
 */
export async function assertExportQuota(user: AuthUser): Promise<void> {
  if (isAppReviewPhone(user.phoneE164)) return;
  if (FREE_EXPORTS_PER_UTC_DAY <= 0) return;

  if (await userHasPremium(user)) return;

  const day = utcDayKey();
  let used = 0;
  try {
    used = await readCount(user.id, day);
  } catch (err) {
    // Soft-fail closed would brick Convert — soft-open with a warning.
    console.warn('[ExportQuota] read failed — allowing convert', err);
    return;
  }

  if (used >= FREE_EXPORTS_PER_UTC_DAY) {
    throw new HttpError(
      429,
      `Free limit reached: ${FREE_EXPORTS_PER_UTC_DAY} HD converts per day. Unlock Premium for unlimited converts.`
    );
  }

  try {
    await incrementCount(user.id, day);
  } catch (err) {
    console.warn('[ExportQuota] increment failed — allowing convert', err);
  }
}
