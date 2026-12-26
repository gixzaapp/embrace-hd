import pg from 'pg';
import { env } from '../config/env.js';

const { Pool } = pg;

let pool: pg.Pool | null = null;

/** Embedded so Docker images never miss schema.sql on disk. */
const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY,
  phone_e164    TEXT NOT NULL,
  phone_lookup  TEXT NOT NULL UNIQUE,
  name          TEXT,
  device_ids    JSONB NOT NULL DEFAULT '[]'::jsonb,
  last_inbound_whatsapp_at TIMESTAMPTZ,
  iap_is_premium BOOLEAN NOT NULL DEFAULT FALSE,
  iap_plan      TEXT,
  iap_product_id TEXT,
  iap_expires_at TIMESTAMPTZ,
  iap_will_renew BOOLEAN NOT NULL DEFAULT FALSE,
  iap_app_user_id TEXT,
  iap_updated_at TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL,
  updated_at    TIMESTAMPTZ NOT NULL
);

-- Upgrade path if an older users table exists without phone_lookup
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_lookup TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_inbound_whatsapp_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS iap_is_premium BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS iap_plan TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS iap_product_id TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS iap_expires_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS iap_will_renew BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS iap_app_user_id TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS iap_updated_at TIMESTAMPTZ;
CREATE UNIQUE INDEX IF NOT EXISTS users_phone_lookup_uidx ON users (phone_lookup);

CREATE TABLE IF NOT EXISTS otps (
  phone_lookup  TEXT PRIMARY KEY,
  phone_e164    TEXT NOT NULL,
  code_hash     TEXT NOT NULL,
  mode          TEXT NOT NULL CHECK (mode IN ('login', 'register')),
  name          TEXT,
  device_id     TEXT,
  attempts      INT NOT NULL DEFAULT 0,
  expires_at    TIMESTAMPTZ NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token         TEXT PRIMARY KEY,
  user_id       UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at    TIMESTAMPTZ NOT NULL,
  expires_at    TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id);
CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions (expires_at);

CREATE TABLE IF NOT EXISTS trials (
  device_id       TEXT PRIMARY KEY,
  start_date_iso  TIMESTAMPTZ NOT NULL,
  claimed_at      TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS user_trials (
  user_id         UUID PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  start_date_iso  TIMESTAMPTZ NOT NULL,
  claimed_at      TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS app_config (
  id          INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  config      JSONB NOT NULL,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS export_jobs (
  job_id              UUID PRIMARY KEY,
  status              TEXT NOT NULL CHECK (status IN ('queued', 'processing', 'done', 'failed')),
  error               TEXT,
  filename            TEXT,
  download_path       TEXT,
  preset              TEXT NOT NULL,
  x264_preset         TEXT NOT NULL DEFAULT 'veryfast',
  status_length_sec   INT NOT NULL,
  delivery            TEXT NOT NULL,
  size_bytes          BIGINT,
  created_at          TIMESTAMPTZ NOT NULL,
  updated_at          TIMESTAMPTZ NOT NULL
);

-- Existing DBs already have export_jobs without x264_preset — CREATE IF NOT EXISTS won't add it.
ALTER TABLE export_jobs ADD COLUMN IF NOT EXISTS x264_preset TEXT DEFAULT 'veryfast';
UPDATE export_jobs SET x264_preset = 'veryfast' WHERE x264_preset IS NULL;
ALTER TABLE export_jobs ALTER COLUMN x264_preset SET DEFAULT 'veryfast';
ALTER TABLE export_jobs ALTER COLUMN x264_preset SET NOT NULL;

CREATE INDEX IF NOT EXISTS export_jobs_status_idx ON export_jobs (status);
CREATE INDEX IF NOT EXISTS export_jobs_updated_at_idx ON export_jobs (updated_at);

CREATE TABLE IF NOT EXISTS otp_request_log (
  id            BIGSERIAL PRIMARY KEY,
  phone_lookup  TEXT NOT NULL,
  requested_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS otp_request_log_lookup_time_idx
  ON otp_request_log (phone_lookup, requested_at DESC);

CREATE TABLE IF NOT EXISTS export_daily_quota (
  user_id       UUID NOT NULL,
  day_utc       DATE NOT NULL,
  convert_count INT NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day_utc)
);
`;

export function getPool(): pg.Pool {
  if (!pool) {
    pool = new Pool({
      host: env.dbHost,
      port: env.dbPort,
      database: env.dbName,
      user: env.dbUser,
      password: env.dbPassword,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });
    pool.on('error', (err) => {
      console.error('[postgres] idle client error', err);
    });
  }
  return pool;
}

export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<pg.QueryResult<T>> {
  return getPool().query<T>(text, params);
}

/**
 * Split on semicolons so each statement runs separately.
 * node-pg can fail a whole multi-statement batch on one error and leave upgrades half-applied.
 */
function splitSqlStatements(sql: string): string[] {
  return sql
    .split(';')
    .map((s) => s.replace(/--[^\n]*/g, '').trim())
    .filter(Boolean);
}

/** Create tables if missing and upgrade columns (idempotent). */
export async function migratePostgres(): Promise<void> {
  for (const statement of splitSqlStatements(SCHEMA_SQL)) {
    await query(statement);
  }

  // Older deployments created users/otps without phone_lookup — force-add.
  await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_lookup TEXT`);
  await query(
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS last_inbound_whatsapp_at TIMESTAMPTZ`
  );
  await query(
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS iap_is_premium BOOLEAN NOT NULL DEFAULT FALSE`
  );
  await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS iap_plan TEXT`);
  await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS iap_product_id TEXT`);
  await query(
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS iap_expires_at TIMESTAMPTZ`
  );
  await query(
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS iap_will_renew BOOLEAN NOT NULL DEFAULT FALSE`
  );
  await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS iap_app_user_id TEXT`);
  await query(
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS iap_updated_at TIMESTAMPTZ`
  );
  // Idempotent upgrade for quality choice (safe if already present).
  await query(
    `ALTER TABLE export_jobs ADD COLUMN IF NOT EXISTS x264_preset TEXT DEFAULT 'veryfast'`
  );
  await query(
    `UPDATE export_jobs SET x264_preset = 'veryfast' WHERE x264_preset IS NULL`
  );
  await query(
    `ALTER TABLE export_jobs ALTER COLUMN x264_preset SET DEFAULT 'veryfast'`
  );
  await query(
    `ALTER TABLE export_jobs ALTER COLUMN x264_preset SET NOT NULL`
  );
  await query(
    `CREATE UNIQUE INDEX IF NOT EXISTS users_phone_lookup_uidx ON users (phone_lookup)`
  );

  await query(`
    CREATE TABLE IF NOT EXISTS otp_request_log (
      id            BIGSERIAL PRIMARY KEY,
      phone_lookup  TEXT NOT NULL,
      requested_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await query(`
    CREATE INDEX IF NOT EXISTS otp_request_log_lookup_time_idx
      ON otp_request_log (phone_lookup, requested_at DESC)
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS export_daily_quota (
      user_id       UUID NOT NULL,
      day_utc       DATE NOT NULL,
      convert_count INT NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, day_utc)
    )
  `);
  // Table may have been created by superuser — ensure app role can use it
  const role = env.dbUser.replace(/[^a-zA-Z0-9_]/g, '');
  if (role) {
    await query(
      `GRANT SELECT, INSERT, DELETE ON TABLE otp_request_log TO "${role}"`
    ).catch((err) => {
      console.warn('[postgres] grant otp_request_log skipped', err);
    });
    await query(
      `GRANT USAGE, SELECT ON SEQUENCE otp_request_log_id_seq TO "${role}"`
    ).catch((err) => {
      console.warn('[postgres] grant otp_request_log sequence skipped', err);
    });
  }

  // Old otps used phone_e164 as PK — rebuild if phone_lookup is missing.
  const { rows: otpCols } = await query<{ column_name: string }>(
    `SELECT column_name FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = 'otps'`
  );
  const otpHasLookup = otpCols.some((c) => c.column_name === 'phone_lookup');
  if (!otpHasLookup) {
    await query(`DROP TABLE IF EXISTS otps`);
    await query(`
      CREATE TABLE otps (
        phone_lookup  TEXT PRIMARY KEY,
        phone_e164    TEXT NOT NULL,
        code_hash     TEXT NOT NULL,
        mode          TEXT NOT NULL CHECK (mode IN ('login', 'register')),
        name          TEXT,
        device_id     TEXT,
        attempts      INT NOT NULL DEFAULT 0,
        expires_at    TIMESTAMPTZ NOT NULL,
        created_at    TIMESTAMPTZ NOT NULL
      )
    `);
  }

  const { rows } = await query<{ exists: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name = 'users'
     ) AS exists`
  );
  if (!rows[0]?.exists) {
    throw new Error('Migration ran but public.users still missing — check DB privileges');
  }

  const { rows: userCols } = await query<{ column_name: string }>(
    `SELECT column_name FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'phone_lookup'`
  );
  if (!userCols.length) {
    throw new Error(
      'users.phone_lookup missing after migrate — grant ALTER on public.users to the app DB user'
    );
  }
}

export async function checkPostgres(): Promise<{ ok: boolean; detail?: string }> {
  try {
    await query('SELECT 1 AS ok');
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      detail: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function closePostgres(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
