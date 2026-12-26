/**
 * Premium WhatsApp delivery: which number gets the video, and whether Meta's
 * 24h window is open for it.
 *
 * Guests have no WhatsApp number. They link one without an OTP by sending a
 * code to the business number; the webhook reads the sender and stores it.
 * That inbound message also opens the 24h window. No message is sent back.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { randomInt } from 'node:crypto';
import { env } from '../config/env.js';
import { query } from '../storage/postgres.js';
import { isAppReviewPhone } from './appReview.js';
import { getBusinessPhoneE164 } from './conversationWindow.js';
import { decryptPhone, encryptPhone, phoneLookupHash } from './phoneCrypto.js';
import {
  isConversationWindowOpen,
  isGuestPhoneE164,
  type AuthUser,
} from './userStore.js';

const CODE_TTL_MS = 30 * 60 * 1000;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_PATTERN = /\bEHD-([A-HJ-NP-Z2-9]{6})\b/i;

type Link = {
  userId: string;
  phoneEnc?: string;
  phoneHash?: string;
  lastInboundAt?: string;
  code?: string;
  codeExpiresAt?: string;
};

const usingPostgres = env.storageDriver === 'postgres';

function filePath(): string {
  return path.join(env.dataDir, 'whatsapp_links.json');
}

async function readFileStore(): Promise<Record<string, Link>> {
  const raw = await fs.readFile(filePath(), 'utf8').catch(() => '{}');
  return JSON.parse(raw || '{}') as Record<string, Link>;
}

async function writeFileStore(store: Record<string, Link>): Promise<void> {
  await fs.mkdir(env.dataDir, { recursive: true });
  await fs.writeFile(filePath(), JSON.stringify(store), 'utf8');
}

async function ensureTable(): Promise<void> {
  await query(`
    CREATE TABLE IF NOT EXISTS whatsapp_delivery_links (
      user_id          UUID PRIMARY KEY,
      phone_enc        TEXT,
      phone_hash       TEXT,
      last_inbound_at  TIMESTAMPTZ,
      code             TEXT,
      code_expires_at  TIMESTAMPTZ
    )
  `);
}

function toIso(value: unknown): string | undefined {
  return value ? new Date(value as string | Date).toISOString() : undefined;
}

async function findLink(
  column: 'user_id' | 'code',
  value: string
): Promise<Link | null> {
  if (usingPostgres) {
    await ensureTable();
    const { rows } = await query<Record<string, unknown>>(
      `SELECT * FROM whatsapp_delivery_links WHERE ${column} = $1`,
      [value]
    );
    const row = rows[0];
    if (!row) return null;
    return {
      userId: String(row.user_id),
      phoneEnc: (row.phone_enc as string | null) ?? undefined,
      phoneHash: (row.phone_hash as string | null) ?? undefined,
      lastInboundAt: toIso(row.last_inbound_at),
      code: (row.code as string | null) ?? undefined,
      codeExpiresAt: toIso(row.code_expires_at),
    };
  }

  const store = await readFileStore();
  if (column === 'user_id') return store[value] ?? null;
  return Object.values(store).find((l) => l.code === value) ?? null;
}

async function saveLink(link: Link): Promise<void> {
  if (usingPostgres) {
    await ensureTable();
    await query(
      `INSERT INTO whatsapp_delivery_links
         (user_id, phone_enc, phone_hash, last_inbound_at, code, code_expires_at)
       VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (user_id) DO UPDATE SET
         phone_enc = EXCLUDED.phone_enc,
         phone_hash = EXCLUDED.phone_hash,
         last_inbound_at = EXCLUDED.last_inbound_at,
         code = EXCLUDED.code,
         code_expires_at = EXCLUDED.code_expires_at`,
      [
        link.userId,
        link.phoneEnc ?? null,
        link.phoneHash ?? null,
        link.lastInboundAt ?? null,
        link.code ?? null,
        link.codeExpiresAt ?? null,
      ]
    );
    return;
  }

  const store = await readFileStore();
  store[link.userId] = link;
  await writeFileStore(store);
}

export async function deleteDeliveryLink(userId: string): Promise<void> {
  if (usingPostgres) {
    await ensureTable();
    await query('DELETE FROM whatsapp_delivery_links WHERE user_id = $1', [userId]);
    return;
  }
  const store = await readFileStore();
  delete store[userId];
  await writeFileStore(store);
}

/** The message the user sends to link their number. Reuses an unexpired code. */
export async function linkMessageFor(userId: string): Promise<string> {
  const link = (await findLink('user_id', userId)) ?? { userId };
  const fresh =
    link.code &&
    link.codeExpiresAt &&
    new Date(link.codeExpiresAt).getTime() > Date.now();

  if (!fresh) {
    link.code = Array.from(
      { length: 6 },
      () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]
    ).join('');
    link.codeExpiresAt = new Date(Date.now() + CODE_TTL_MS).toISOString();
    await saveLink(link);
  }
  return `Send my HD videos here. Now I'll go back to Embrace HD to continue. Code: EHD-${link.code}`;
}

/** Webhook: if the text carries a valid code, link the sender's number. */
export async function claimLinkCode(
  text: string,
  phoneE164: string
): Promise<boolean> {
  const code = CODE_PATTERN.exec(text)?.[1]?.toUpperCase();
  if (!code) return false;
  const link = await findLink('code', code);
  if (!link?.codeExpiresAt) return false;
  if (new Date(link.codeExpiresAt).getTime() <= Date.now()) return false;

  await saveLink({
    userId: link.userId,
    phoneEnc: encryptPhone(phoneE164),
    phoneHash: phoneLookupHash(phoneE164),
    lastInboundAt: new Date().toISOString(),
  });
  return true;
}

/** Webhook: any message from a linked number re-opens its 24h window. */
export async function touchLinkedNumber(phoneE164: string): Promise<void> {
  const hash = phoneLookupHash(phoneE164);
  const now = new Date().toISOString();
  if (usingPostgres) {
    await ensureTable();
    await query(
      'UPDATE whatsapp_delivery_links SET last_inbound_at = $1 WHERE phone_hash = $2',
      [now, hash]
    );
    return;
  }
  const store = await readFileStore();
  const matches = Object.values(store).filter((l) => l.phoneHash === hash);
  if (!matches.length) return;
  for (const link of matches) link.lastInboundAt = now;
  await writeFileStore(store);
}

/** False = nobody can receive on WhatsApp, so never ask users to link. */
export function isWhatsAppDeliveryAvailable(): boolean {
  return Boolean(
    env.exportWhatsAppDelivery &&
      env.whatsappToken &&
      env.whatsappPhoneNumberId &&
      getBusinessPhoneE164()
  );
}

/**
 * Where a Premium user's video goes. A linked number wins; accounts that signed
 * in with WhatsApp earlier use that number.
 */
export async function deliveryTarget(
  user: AuthUser
): Promise<{ phoneE164: string; windowOpen: boolean } | null> {
  if (isAppReviewPhone(user.phoneE164)) return null;

  const link = await findLink('user_id', user.id);
  if (link?.phoneEnc) {
    return {
      phoneE164: decryptPhone(link.phoneEnc),
      windowOpen: isConversationWindowOpen(link.lastInboundAt),
    };
  }
  if (!isGuestPhoneE164(user.phoneE164)) {
    return {
      phoneE164: user.phoneE164,
      windowOpen: isConversationWindowOpen(user.lastInboundWhatsAppAt),
    };
  }
  return null;
}
