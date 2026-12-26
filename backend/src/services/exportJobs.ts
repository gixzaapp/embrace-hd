import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { env } from '../config/env.js';
import { query } from '../storage/postgres.js';
import {
  exportWhatsAppHdSegments,
  getExportPath,
  normalizeClientX264Preset,
  type ExportDelivery,
  type ExportPreset,
  type ExportPresetChoice,
  type X264EncodePreset,
} from './exportVideo.js';
import { deliverExportVideoToWhatsApp } from './whatsappMedia.js';
import { pullGatewayVideo } from './uploadGateway.js';
import { getAppConfig } from './configStore.js';
import { assertExportEnabled } from './exportGate.js';
import { consumeExportQuota, releaseExportQuota } from './exportQuota.js';
import { type AuthUser } from './userStore.js';
import type { EditRecipe } from './editRecipe.js';
import {
  deliveryTarget,
  isWhatsAppDeliveryAvailable,
} from './whatsappDelivery.js';

type Quota = Awaited<ReturnType<typeof consumeExportQuota>>;

/**
 * Premium only, and only when their 24h window is open. Everyone else gets the
 * video in the app and the WhatsApp API is never called for them.
 */
async function whatsappRecipient(
  user: AuthUser,
  quota: Quota
): Promise<string | null> {
  if (!quota.premium || !isWhatsAppDeliveryAvailable()) return null;
  const target = await deliveryTarget(user);
  return target?.windowOpen ? target.phoneE164 : null;
}

export type ExportJobStatus = 'queued' | 'processing' | 'done' | 'failed';

export type ExportJob = {
  jobId: string;
  status: ExportJobStatus;
  error?: string;
  /** Internal filename only — not returned as a public download when delivered via WhatsApp. */
  filename?: string;
  /** @deprecated Prefer deliveredVia=whatsapp; kept for legacy clients */
  downloadPath?: string;
  deliveredVia?: 'whatsapp' | 'download';
  /** Requested choice; resolved to 720p/1080p once encode starts. */
  preset: ExportPresetChoice;
  /** FFmpeg x264 -preset (speed / quality). */
  x264Preset: X264EncodePreset;
  /** Client request. Older apps send 30 or 60; output is always split at 60s (max 90s). */
  statusLengthSec: 30 | 60 | 90;
  delivery: ExportDelivery;
  /** Edit-tab recipe (not exposed on public poll). */
  editRecipe?: EditRecipe;
  /** Local music upload path for soundMode=file (not persisted long-term). */
  musicPath?: string;
  /** Local logo upload path (not persisted long-term). */
  logoPath?: string;
  sizeBytes?: number;
  userId?: string;
  createdAt: string;
  updatedAt: string;
};

const usingPostgres = env.storageDriver === 'postgres';
const jobs = new Map<string, ExportJob>();
const MAX_JOBS = 200;

function jobsDir(): string {
  return path.join(env.dataDir, 'jobs');
}

function mapJobRow(row: {
  job_id: string;
  status: ExportJobStatus;
  error: string | null;
  filename: string | null;
  download_path: string | null;
  preset: string;
  x264_preset?: string | null;
  status_length_sec: number;
  delivery: string;
  size_bytes: string | number | null;
  created_at: Date | string;
  updated_at: Date | string;
}): ExportJob {
  const downloadPath = row.download_path ?? undefined;
  return {
    jobId: row.job_id,
    status: row.status,
    error: row.error ?? undefined,
    filename: row.filename ?? undefined,
    downloadPath,
    deliveredVia: downloadPath ? 'download' : row.filename ? 'whatsapp' : undefined,
    preset: row.preset as ExportPresetChoice,
    x264Preset: normalizeClientX264Preset(row.x264_preset),
    statusLengthSec: row.status_length_sec as 30 | 60 | 90,
    delivery: row.delivery as ExportDelivery,
    sizeBytes:
      row.size_bytes == null ? undefined : Number(row.size_bytes),
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

async function ensureX264PresetColumn(): Promise<void> {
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
}

async function persist(job: ExportJob): Promise<void> {
  jobs.set(job.jobId, job);

  if (usingPostgres) {
    const params = [
      job.jobId,
      job.status,
      job.error ?? null,
      job.filename ?? null,
      job.downloadPath ?? null,
      job.preset,
      job.x264Preset,
      job.statusLengthSec,
      job.delivery,
      job.sizeBytes ?? null,
      job.createdAt,
      job.updatedAt,
    ];
    const sql = `INSERT INTO export_jobs (
         job_id, status, error, filename, download_path,
         preset, x264_preset, status_length_sec, delivery, size_bytes, created_at, updated_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       ON CONFLICT (job_id) DO UPDATE SET
         status = EXCLUDED.status,
         error = EXCLUDED.error,
         filename = EXCLUDED.filename,
         download_path = EXCLUDED.download_path,
         preset = EXCLUDED.preset,
         x264_preset = EXCLUDED.x264_preset,
         status_length_sec = EXCLUDED.status_length_sec,
         delivery = EXCLUDED.delivery,
         size_bytes = EXCLUDED.size_bytes,
         updated_at = EXCLUDED.updated_at`;
    try {
      await query(sql, params);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (!/x264_preset/i.test(message)) throw err;
      console.warn('[ExportJob] x264_preset missing — applying schema fix and retrying');
      await ensureX264PresetColumn();
      await query(sql, params);
    }
    return;
  }

  await fs.mkdir(jobsDir(), { recursive: true });
  await fs.writeFile(
    path.join(jobsDir(), `${job.jobId}.json`),
    JSON.stringify(job),
    'utf8'
  );
  if (jobs.size > MAX_JOBS) {
    const oldest = [...jobs.values()].sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt)
    )[0];
    if (oldest) jobs.delete(oldest.jobId);
  }
}

const PREVIEW_TTL_MS = 30 * 60 * 1000;

/** Filenames this server wrote. Rejects anything that could escape the exports dir. */
export function previewFilenames(job: ExportJob): string[] {
  if (!job.filename) return [];
  const names: string[] = [];
  for (const raw of job.filename.split(',')) {
    const name = raw.trim();
    if (!name || path.basename(name) !== name) continue;
    if (!/^[\w.-]+\.mp4$/.test(name)) continue;
    names.push(name);
  }
  return names;
}

function schedulePreviewCleanup(names: string[]): void {
  const timer = setTimeout(() => {
    for (const name of names) {
      void fs.unlink(getExportPath(name)).catch(() => undefined);
    }
  }, PREVIEW_TTL_MS);
  timer.unref?.();
}

/** Public poll payload — never exposes a download URL or filesystem path. */
export async function publicExportJob(job: ExportJob): Promise<
  Omit<ExportJob, 'downloadPath' | 'editRecipe' | 'musicPath' | 'logoPath' | 'filename'> & {
    downloadPath?: undefined;
    filename?: undefined;
    previewPartCount?: number;
  }
> {
  const {
    downloadPath: _d,
    editRecipe: _e,
    musicPath: _m,
    logoPath: _l,
    filename: _f,
    ...rest
  } = job;
  const payload = {
    ...rest,
    deliveredVia: job.deliveredVia ?? (job.downloadPath ? 'download' : 'whatsapp'),
  };

  if (job.status !== 'done') return payload;

  const config = await getAppConfig();
  const previewAllowed =
    job.deliveredVia === 'download' ||
    config.featureFlags.convertPreview !== false;
  if (!previewAllowed) return payload;

  const names = previewFilenames(job);
  let existing = 0;
  for (const name of names) {
    try {
      await fs.access(getExportPath(name));
      existing += 1;
    } catch {
      // already cleaned up
    }
  }
  if (!existing) return payload;
  return { ...payload, previewPartCount: existing };
}

export async function previewFileForPart(
  job: ExportJob,
  part: number
): Promise<string | null> {
  const config = await getAppConfig();
  const previewAllowed =
    job.deliveredVia === 'download' ||
    config.featureFlags.convertPreview !== false;
  if (!previewAllowed) return null;
  if (job.status !== 'done' || !Number.isInteger(part) || part < 1) return null;
  const names = previewFilenames(job);
  const name = names[part - 1];
  if (!name) return null;
  const filePath = getExportPath(name);
  try {
    await fs.access(filePath);
  } catch {
    return null;
  }
  return filePath;
}

export async function getExportJob(jobId: string): Promise<ExportJob | null> {
  const cached = jobs.get(jobId);
  if (cached) return cached;

  if (usingPostgres) {
    const { rows } = await query('SELECT * FROM export_jobs WHERE job_id = $1', [
      jobId,
    ]);
    if (!rows[0]) return null;
    const job = mapJobRow(rows[0] as Parameters<typeof mapJobRow>[0]);
    jobs.set(jobId, job);
    return job;
  }

  try {
    const raw = await fs.readFile(path.join(jobsDir(), `${jobId}.json`), 'utf8');
    const job = JSON.parse(raw) as ExportJob;
    if (!job.x264Preset) {
      job.x264Preset = normalizeClientX264Preset(null);
    }
    jobs.set(jobId, job);
    return job;
  } catch {
    return null;
  }
}

/**
 * Accept an uploaded file, return immediately, encode (+ optional WhatsApp) in background.
 */
export async function enqueueExportJob(options: {
  inputPath: string;
  preset: ExportPresetChoice;
  /** Client request. Older apps send 30 or 60; output is always split at 60s (max 90s). */
  statusLengthSec: 30 | 60 | 90;
  delivery: ExportDelivery;
  x264Preset?: X264EncodePreset;
  editRecipe?: EditRecipe;
  musicPath?: string;
  logoPath?: string;
  user: AuthUser;
}): Promise<ExportJob> {
  assertExportEnabled();
  const quota = await consumeExportQuota(options.user);

  const now = new Date().toISOString();
  const job: ExportJob = {
    jobId: randomUUID(),
    status: 'queued',
    preset: options.preset,
    x264Preset: normalizeClientX264Preset(options.x264Preset),
    statusLengthSec: options.statusLengthSec,
    delivery: options.delivery,
    editRecipe: options.editRecipe,
    musicPath: options.musicPath,
    logoPath: options.logoPath,
    userId: options.user.id,
    createdAt: now,
    updatedAt: now,
  };
  await persist(job);

  void runExportJob(job.jobId, options.inputPath, options.user, quota, {
    editRecipe: options.editRecipe,
    musicPath: options.musicPath,
    logoPath: options.logoPath,
  }).catch((err) => {
    console.error('[ExportJob] unhandled', job.jobId, err);
  });

  return job;
}

/**
 * Cloudflare gateway notify: create job immediately, pull video in background, then encode.
 */
export async function enqueueRemoteExportJob(options: {
  downloadUrl: string;
  fileName: string;
  preset: ExportPresetChoice;
  /** Client request. Older apps send 30 or 60; output is always split at 60s (max 90s). */
  statusLengthSec: 30 | 60 | 90;
  delivery: ExportDelivery;
  x264Preset?: X264EncodePreset;
  editRecipe?: EditRecipe;
  user: AuthUser;
}): Promise<ExportJob> {
  assertExportEnabled();
  const quota = await consumeExportQuota(options.user);

  const now = new Date().toISOString();
  const job: ExportJob = {
    jobId: randomUUID(),
    status: 'queued',
    preset: options.preset,
    x264Preset: normalizeClientX264Preset(options.x264Preset),
    statusLengthSec: options.statusLengthSec,
    delivery: options.delivery,
    editRecipe: options.editRecipe,
    userId: options.user.id,
    createdAt: now,
    updatedAt: now,
  };
  await persist(job);

  void (async () => {
    let inputPath: string | undefined;
    try {
      inputPath = await pullGatewayVideo({
        downloadUrl: options.downloadUrl,
        fileName: options.fileName,
      });
      await runExportJob(job.jobId, inputPath, options.user, quota, {
        editRecipe: options.editRecipe,
      });
    } catch (err) {
      console.error('[ExportJob] remote pull/run failed', job.jobId, err);
      const current = await getExportJob(job.jobId);
      if (current && current.status !== 'done') {
        current.status = 'failed';
        current.error =
          err instanceof Error ? err.message : 'Remote export failed';
        current.updatedAt = new Date().toISOString();
        await persist(current);
        // runExportJob releases its own failures; this covers a failed pull.
        if (!inputPath && quota.countedDay) {
          await releaseExportQuota(options.user.id, quota.countedDay).catch(
            () => undefined
          );
        }
      }
      if (inputPath) {
        await fs.unlink(inputPath).catch(() => undefined);
      }
    }
  })();

  return job;
}

async function runExportJob(
  jobId: string,
  inputPath: string,
  user: AuthUser,
  quota: Quota,
  extras?: { editRecipe?: EditRecipe; musicPath?: string; logoPath?: string }
): Promise<void> {
  const job = await getExportJob(jobId);
  if (!job) return;

  job.status = 'processing';
  job.updatedAt = new Date().toISOString();
  await persist(job);

  const outputPaths: string[] = [];
  const musicPath = extras?.musicPath ?? job.musicPath;
  const logoPath = extras?.logoPath ?? job.logoPath;

  try {
    const parts = await exportWhatsAppHdSegments({
      inputPath,
      preset: job.preset,
      statusLengthSec: job.statusLengthSec,
      delivery: job.delivery,
      x264Preset: normalizeClientX264Preset(job.x264Preset),
      editRecipe: extras?.editRecipe ?? job.editRecipe,
      musicPath,
      logoPath,
    });

    if (!parts.length) {
      throw new Error('Export produced no video parts');
    }

    const resolvedPreset: ExportPreset = parts[0].preset;
    job.preset = resolvedPreset;

    let totalBytes = 0;
    for (const part of parts) {
      outputPaths.push(part.outputPath);
      totalBytes += part.sizeBytes;
    }

    const recipient = await whatsappRecipient(user, quota).catch((err) => {
      console.warn('[ExportJob] WhatsApp recipient lookup failed', err);
      return null;
    });
    let sentToWhatsApp = false;
    if (recipient) {
      try {
        for (let i = 0; i < parts.length; i++) {
          const part = parts[i];
          const lengthLabel = Math.round(part.lengthSec ?? job.statusLengthSec);
          const caption =
            parts.length > 1
              ? `Embrace HD · part ${i + 1}/${parts.length} · ${lengthLabel}s is ready. Open it here and post to your Status.`
              : `Your Embrace HD · ${lengthLabel}s video is ready. Open it here and post to your Status.`;

          await deliverExportVideoToWhatsApp({
            phoneE164: recipient,
            filePath: part.outputPath,
            caption,
          });

          // Brief pause so WhatsApp Cloud API does not throttle multi-part sends
          if (i < parts.length - 1) {
            await new Promise((r) => setTimeout(r, 1200));
          }
        }
        sentToWhatsApp = true;
      } catch (err) {
        // Don't lose the conversion: the app still downloads it.
        console.error('[ExportJob] WhatsApp send failed — in-app instead', job.jobId, err);
      }
    }

    job.status = 'done';
    job.filename = parts.map((p) => p.filename).join(',');
    // In-app clients open the preview modal for either value when preview parts exist.
    job.deliveredVia = sentToWhatsApp ? 'whatsapp' : 'download';
    job.downloadPath = undefined;
    job.sizeBytes = totalBytes;
    job.updatedAt = new Date().toISOString();
    await persist(job);
  } catch (err) {
    job.status = 'failed';
    job.error = err instanceof Error ? err.message : 'Export failed';
    job.updatedAt = new Date().toISOString();
    await persist(job);
    if (quota.countedDay) {
      await releaseExportQuota(user.id, quota.countedDay).catch((releaseErr) => {
        console.warn('[ExportQuota] release failed', releaseErr);
      });
    }
  } finally {
    await fs.unlink(inputPath).catch(() => undefined);
    if (musicPath) {
      await fs.unlink(musicPath).catch(() => undefined);
    }
    if (logoPath) {
      await fs.unlink(logoPath).catch(() => undefined);
    }

    const config = await getAppConfig().catch(() => null);
    // Always keep files when Cloud API send is off — otherwise convert has no output.
    const keepPreview =
      job.status === 'done' &&
      (job.deliveredVia === 'download' ||
        config?.featureFlags.convertPreview !== false);
    const names = previewFilenames(job);

    if (keepPreview && names.length) {
      schedulePreviewCleanup(names);
    } else {
      for (const p of outputPaths) {
        await fs.unlink(p).catch(() => undefined);
      }
      for (const name of names) {
        await fs.unlink(getExportPath(name)).catch(() => undefined);
      }
    }
  }
}
