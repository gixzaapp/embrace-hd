import fsPromises from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';
import ffprobePath from '@ffprobe-installer/ffprobe';
import { env } from '../config/env.js';
import { HttpError } from '../middleware/errorHandler.js';
import {
  clampLogoCoord,
  normalizeLogoScale,
  isNoOpEditRecipe,
  normalizeBrandFontSize,
  normalizeBrandPhone,
  normalizeBrandTextColor,
  type EditRecipe,
} from './editRecipe.js';

export type ExportPreset = '720p' | '1080p';

/** Client may send `auto` — backend picks from source resolution (falls back to 720p). */
export type ExportPresetChoice = ExportPreset | 'auto';

/** How the file will be posted into WhatsApp */
export type ExportDelivery = 'status' | 'chat-hd';

/** Client-selectable x264 speed / quality tradeoff (maps to -preset). */
export type X264EncodePreset = 'veryfast' | 'fast' | 'slow';

export type ExportOptions = {
  inputPath: string;
  preset: ExportPresetChoice;
  statusLengthSec: 30 | 60 | 90;
  /**
   * `status`  — ≤16MB @ ~2.2 Mbps (WhatsApp Status ceiling)
   * `chat-hd` — same encode params, larger size budget for HD chat → Forward
   */
  delivery?: ExportDelivery;
  /** Per-job override; falls back to FFMPEG_X264_PRESET / veryfast */
  x264Preset?: X264EncodePreset;
  /** Edit-tab crop/trim/sound applied before Status chunking. */
  editRecipe?: EditRecipe;
  /** Local music file when editRecipe.soundMode === 'file'. */
  musicPath?: string;
  /** Local logo image burned onto the video. */
  logoPath?: string;
};

/**
 * Pick 720p vs 1080p from probed source size.
 * - Explicit 720p/1080p → honor
 * - auto + short side ≥ 1000 → 1080p (typical Full HD / 4K phone)
 * - auto + smaller / missing probe → 720p (Status-friendly default)
 */
export function chooseExportPreset(
  requested: ExportPresetChoice,
  probe: ProbeInfo | null
): ExportPreset {
  if (requested === '720p' || requested === '1080p') {
    return requested;
  }

  if (!probe || !probe.width || !probe.height) {
    console.info('[Export] auto preset → 720p (probe unavailable)');
    return '720p';
  }

  const shown = displaySize(probe);
  const shortSide = Math.min(shown.width, shown.height);
  if (shortSide >= 1000) {
    console.info(
      `[Export] auto preset → 1080p (source ${shown.width}x${shown.height})`
    );
    return '1080p';
  }

  console.info(
    `[Export] auto preset → 720p (source ${shown.width}x${shown.height})`
  );
  return '720p';
}

export type ExportResult = {
  jobId: string;
  outputPath: string;
  filename: string;
  sizeBytes: number;
  preset: ExportPreset;
  statusLengthSec: 30 | 60 | 90;
  delivery: ExportDelivery;
  /** 0-based part index when splitting long videos */
  partIndex?: number;
  partCount?: number;
  startSec?: number;
  lengthSec?: number;
};

export type ExportSegment = {
  startSec: number;
  lengthSec: number;
};

/** Longest video accepted for conversion. */
export const STATUS_OUTPUT_MAX_SEC = 90;

/** Longer videos are split into parts of this length, whatever the client sends. */
export const STATUS_PART_SEC = 60;

/**
 * Split a source duration into Status-length chunks (matches app timeline).
 * 50s + 30s → [30s, 20s]
 */
export function buildExportSegments(
  durationSec: number,
  chunkSec: number
): ExportSegment[] {
  if (durationSec <= 0 || chunkSec <= 0) {
    return [{ startSec: 0, lengthSec: Math.max(1, chunkSec) }];
  }

  const segments: ExportSegment[] = [];
  let start = 0;
  while (start < durationSec - 0.05) {
    const lengthSec = Math.min(chunkSec, durationSec - start);
    segments.push({
      startSec: start,
      lengthSec: Math.round(lengthSec * 10) / 10,
    });
    start += chunkSec;
  }
  return segments.length
    ? segments
    : [{ startSec: 0, lengthSec: Math.min(chunkSec, durationSec) }];
}

/**
 * WhatsApp Status encode (single pass — remux when already compliant):
 * - 720×1280 or 1080×1920 (9:16)
 * - H.264 High, CRF 16, VBV capped by WhatsApp file size (not a flat 2.2 Mbps)
 * - AAC-LC 192k / 48 kHz, +faststart
 * - x264 preset defaults to `veryfast` (per-job or FFMPEG_X264_PRESET)
 */
type EncodeProfile = {
  width: number;
  height: number;
  maxBytes: number;
  audioBitrate: string;
  audioSampleRate: number;
  crf: number;
  /** Soft ceiling; real bitrate is min(this, size-budget / duration). */
  maxrate: string;
  bufsize: string;
  x264Preset: 'ultrafast' | 'superfast' | 'veryfast' | 'faster' | 'fast' | 'medium' | 'slow' | 'slower';
  h264Level: string;
};

const X264_ALLOWED: EncodeProfile['x264Preset'][] = [
  'ultrafast',
  'superfast',
  'veryfast',
  'faster',
  'fast',
  'medium',
  'slow',
  'slower',
];

/** Client choices + env override; quality still comes from CRF + size-budget VBV. */
export function resolveX264Preset(
  override?: string | null
): EncodeProfile['x264Preset'] {
  const raw = (override ?? process.env.FFMPEG_X264_PRESET ?? 'veryfast')
    .trim()
    .toLowerCase();
  return (X264_ALLOWED.find((p) => p === raw) ?? 'veryfast') as EncodeProfile['x264Preset'];
}

export function normalizeClientX264Preset(
  value?: string | null
): X264EncodePreset {
  const resolved = resolveX264Preset(value);
  if (resolved === 'fast' || resolved === 'slow') return resolved;
  return 'veryfast';
}

function waProfile(
  width: number,
  height: number,
  maxBytes: number,
  maxrate: string
): EncodeProfile {
  return {
    width,
    height,
    maxBytes,
    audioBitrate: '192k',
    audioSampleRate: 48000,
    // Near-transparent; VBV / size budget still caps the stream for Status.
    crf: 16,
    maxrate,
    bufsize: `${Number.parseInt(maxrate, 10) * 2}k`,
    x264Preset: 'veryfast',
    h264Level: width >= 1080 ? '4.0' : '3.1',
  };
}

/**
 * Status delivery — WhatsApp Status size ceiling (~16MB).
 * maxrate is a soft ceiling; vbvForDuration uses the full size budget for short clips
 * (≈3.5 Mbps @ 30s) instead of a flat 2.2 Mbps that wasted quality headroom.
 */
const STATUS_PRESETS: Record<ExportPreset, EncodeProfile> = {
  '720p': waProfile(720, 1280, 15 * 1024 * 1024, '5000k'),
  '1080p': waProfile(1080, 1920, 15 * 1024 * 1024, '5000k'),
};

/** Chat-HD — larger file budget so chat delivery keeps more detail. */
const CHAT_HD_PRESETS: Record<ExportPreset, EncodeProfile> = {
  '720p': waProfile(720, 1280, 48 * 1024 * 1024, '10000k'),
  '1080p': waProfile(1080, 1920, 64 * 1024 * 1024, '14000k'),
};

type ProbeInfo = {
  width: number;
  height: number;
  durationSec: number;
  fps: number;
  videoCodec: string;
  audioCodec: string | null;
  rotation: number;
  sizeBytes: number;
};

async function ensureExportDirs(): Promise<{ uploads: string; exports: string }> {
  const uploads = path.join(env.dataDir, 'uploads');
  const exportsDir = path.join(env.dataDir, 'exports');
  await fsPromises.mkdir(uploads, { recursive: true });
  await fsPromises.mkdir(exportsDir, { recursive: true });
  return { uploads, exports: exportsDir };
}

function runProcess(
  bin: string,
  args: string[],
  label: string
): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { windowsHide: true });
    let stdout = '';
    let stderr = '';
    child.stdout?.on('data', (chunk: Buffer) => {
      stdout += chunk.toString();
    });
    child.stderr?.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    child.on('error', reject);
    child.on('close', (code: number | null) => {
      if (code === 0) resolve({ stdout, stderr });
      else reject(new Error(`${label} exited ${code}: ${stderr.slice(-2500)}`));
    });
  });
}

async function runFfmpeg(args: string[], binOverride?: string): Promise<void> {
  const bin = binOverride || ((ffmpegPath as unknown as string | null) ?? null);
  if (!bin || typeof bin !== 'string') {
    throw new HttpError(500, 'ffmpeg-static binary not found');
  }
  await runProcess(bin, args, 'ffmpeg');
}

async function probeInput(inputPath: string): Promise<ProbeInfo | null> {
  const bin = ffprobePath.path;
  if (!bin) return null;

  try {
    const { stdout } = await runProcess(
      bin,
      [
        '-v',
        'quiet',
        '-print_format',
        'json',
        '-show_format',
        '-show_streams',
        inputPath,
      ],
      'ffprobe'
    );
    const data = JSON.parse(stdout) as {
      format?: { duration?: string; size?: string };
      streams?: Array<{
        codec_type?: string;
        codec_name?: string;
        width?: number;
        height?: number;
        avg_frame_rate?: string;
        r_frame_rate?: string;
        tags?: { rotate?: string };
        side_data_list?: Array<{ rotation?: number }>;
      }>;
    };

    const video = data.streams?.find((s) => s.codec_type === 'video');
    const audio = data.streams?.find((s) => s.codec_type === 'audio');
    if (!video?.width || !video.height) return null;

    let rotation = 0;
    const tagRotate = Number(video.tags?.rotate ?? 0);
    if (Number.isFinite(tagRotate)) rotation = tagRotate;
    const side = video.side_data_list?.find((s) => s.rotation != null);
    if (side?.rotation != null) rotation = Number(side.rotation);

    const parseFps = (rate?: string): number => {
      if (!rate || rate === '0/0') return 0;
      const [a, b] = rate.split('/').map(Number);
      if (!b) return Number(rate) || 0;
      return a / b;
    };
    const fps =
      parseFps(video.avg_frame_rate) || parseFps(video.r_frame_rate) || 30;

    return {
      width: video.width,
      height: video.height,
      durationSec: Number(data.format?.duration ?? 0) || 0,
      fps,
      videoCodec: video.codec_name ?? '',
      audioCodec: audio?.codec_name ?? null,
      rotation,
      sizeBytes: Number(data.format?.size ?? 0) || 0,
    };
  } catch (err) {
    console.warn('[Export] ffprobe failed', err);
    return null;
  }
}

function displaySize(probe: ProbeInfo): { width: number; height: number } {
  const rotated =
    Math.abs(probe.rotation) === 90 || Math.abs(probe.rotation) === 270;
  return rotated
    ? { width: probe.height, height: probe.width }
    : { width: probe.width, height: probe.height };
}

/** Cover-crop / scale to exact preset canvas (720×1280 or 1080×1920). */
function buildVideoFilter(
  profile: EncodeProfile,
  sourceFps: number
): string {
  const filters = [
    `scale=${profile.width}:${profile.height}:force_original_aspect_ratio=increase:flags=lanczos+accurate_rnd+full_chroma_int`,
    `crop=${profile.width}:${profile.height}`,
    'setsar=1',
  ];

  if (Math.abs(sourceFps - 30) > 0.5) {
    filters.push('fps=30');
  }

  return filters.join(',');
}

/** Cap VBV by delivery file-size budget (and profile soft maxrate). */
function vbvForDuration(
  profile: EncodeProfile,
  statusLengthSec: number
): { maxrate: string; bufsize: string } {
  const audioBits = Number.parseInt(profile.audioBitrate, 10) * 1000;
  // Use ~92% of the byte budget for A/V so we stay under WhatsApp ceilings.
  const usableBits = profile.maxBytes * 8 * 0.92;
  const maxVideoBps = Math.floor(
    usableBits / Math.max(1, statusLengthSec) - audioBits
  );
  const presetMax = Number.parseInt(profile.maxrate, 10) * 1000;
  // Prefer filling the size budget for short clips; never force above the budget.
  const capped = Math.max(1_500_000, Math.min(presetMax, maxVideoBps));
  const kbps = Math.round(capped / 1000);
  return {
    maxrate: `${kbps}k`,
    bufsize: `${Math.round(kbps * 2)}k`,
  };
}

/**
 * Remux (codec copy) when input already matches WhatsApp Status specs —
 * avoids a quality-destroying re-encode.
 */
function canRemux(
  probe: ProbeInfo,
  profile: EncodeProfile,
  statusLengthSec: number
): boolean {
  if (probe.videoCodec !== 'h264') return false;
  if (probe.audioCodec && probe.audioCodec !== 'aac') return false;
  // Need fps rewrite → must re-encode
  if (probe.fps > 30.5) return false;

  const shown = displaySize(probe);
  const dimsMatch =
    Math.abs(shown.width - profile.width) <= 8 &&
    Math.abs(shown.height - profile.height) <= 8;
  if (!dimsMatch || shown.height < shown.width) return false;

  // Estimated size after trim must fit Status / delivery ceiling
  const useSec = Math.min(
    probe.durationSec || statusLengthSec,
    statusLengthSec
  );
  if (probe.sizeBytes > 0 && probe.durationSec > 0) {
    const estimated =
      (probe.sizeBytes / probe.durationSec) * Math.max(1, useSec);
    if (estimated > profile.maxBytes * 1.05) return false;
  }

  return true;
}

function buildEncodeArgs(options: {
  inputPath: string;
  outputPath: string;
  startSec: number;
  lengthSec: number;
  profile: EncodeProfile;
  vbv: { maxrate: string; bufsize: string };
  videoFilter: string;
}): string[] {
  return [
    '-y',
    '-hide_banner',
    '-loglevel',
    'error',
    '-ss',
    String(options.startSec),
    '-i',
    options.inputPath,
    '-t',
    String(options.lengthSec),
    '-vf',
    options.videoFilter,
    '-c:v',
    'libx264',
    '-preset',
    options.profile.x264Preset,
    '-profile:v',
    'high',
    '-level',
    options.profile.h264Level,
    '-pix_fmt',
    'yuv420p',
    // CRF targets quality; maxrate/bufsize enforce WhatsApp size limits.
    '-crf',
    String(options.profile.crf),
    '-maxrate',
    options.vbv.maxrate,
    '-bufsize',
    options.vbv.bufsize,
    '-r',
    '30',
    '-g',
    '60',
    '-keyint_min',
    '30',
    '-c:a',
    'aac',
    '-profile:a',
    'aac_low',
    '-b:a',
    options.profile.audioBitrate,
    '-ac',
    '2',
    '-ar',
    String(options.profile.audioSampleRate),
    '-movflags',
    '+faststart',
    '-brand',
    'isom',
    options.outputPath,
  ];
}

function edgeCropFilter(crop: NonNullable<EditRecipe['crop']>): string | null {
  const top = Math.max(0, Math.min(40, crop.top || 0));
  const bottom = Math.max(0, Math.min(40, crop.bottom || 0));
  const left = Math.max(0, Math.min(40, crop.left || 0));
  const right = Math.max(0, Math.min(40, crop.right || 0));
  if (top + bottom + left + right <= 0) return null;
  if (top + bottom >= 95 || left + right >= 95) {
    throw new HttpError(400, 'editRecipe crop insets are too large');
  }
  const widthExpr = `iw*(1-${(left + right) / 100})`;
  const heightExpr = `ih*(1-${(top + bottom) / 100})`;
  const xExpr = `iw*${left / 100}`;
  const yExpr = `ih*${top / 100}`;
  return `crop=${widthExpr}:${heightExpr}:${xExpr}:${yExpr}`;
}

function escapeFilterPath(filePath: string): string {
  return filePath.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");
}

function escapeDrawText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/:/g, '\\:')
    .replace(/%/g, '\\%');
}

async function findBrandFont(): Promise<string | null> {
  const candidates = [
    process.env.BRAND_FONT_PATH,
    'C:/Windows/Fonts/arial.ttf',
    'C:/Windows/Fonts/segoeui.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
    '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
    '/usr/share/fonts/truetype/freefont/FreeSans.ttf',
    '/System/Library/Fonts/Supplemental/Arial.ttf',
  ].filter((value): value is string => Boolean(value));

  for (const candidate of candidates) {
    try {
      await fsPromises.access(candidate);
      return candidate;
    } catch {
      // try the next installed font
    }
  }
  return null;
}

/**
 * Apply trim / edge crop / sound / brand once, then feed the result into Status encode.
 * Returns the (possibly new) input path and whether the caller should delete it.
 */
async function preprocessEditRecipe(options: {
  inputPath: string;
  editRecipe?: EditRecipe;
  musicPath?: string;
  logoPath?: string;
  sourceDurationSec?: number;
}): Promise<{ inputPath: string; cleanupPath?: string }> {
  let recipe = options.editRecipe;
  const logoPath = options.logoPath;
  const phone = normalizeBrandPhone(recipe?.phoneNumber);
  if (
    (!recipe || isNoOpEditRecipe(recipe, options.sourceDurationSec)) &&
    !logoPath
  ) {
    return { inputPath: options.inputPath };
  }
  if (!recipe) {
    recipe = { soundMode: 'keep' };
  }

  if (recipe.soundMode === 'file' && !options.musicPath) {
    console.warn(
      '[Export] preprocess soundMode=file without musicPath — treating as mute'
    );
    recipe = { ...recipe, soundMode: 'mute' };
  }

  const { uploads } = await ensureExportDirs();
  const outPath = path.join(uploads, `edit_${randomUUID()}.mp4`);

  const trimStart = recipe.trim?.startSec ?? 0;
  let trimDuration: number | undefined;
  if (recipe.trim) {
    trimDuration = Math.max(0.1, recipe.trim.endSec - recipe.trim.startSec);
  }

  const cropVf = recipe.crop ? edgeCropFilter(recipe.crop) : null;
  const fontPath = phone ? await findBrandFont() : null;
  if (phone && !fontPath) {
    console.warn('[Export] no brand font found — skipping phone overlay');
  }
  const burnPhone = Boolean(phone && fontPath);
  const useBrandFilters = Boolean(logoPath || burnPhone);
  const args: string[] = ['-y', '-hide_banner', '-loglevel', 'error'];

  if (trimStart > 0.01) {
    args.push('-ss', String(trimStart));
  }
  args.push('-i', options.inputPath);

  let nextInput = 1;
  if (recipe.soundMode === 'file' && options.musicPath) {
    const musicOffset = Math.max(0, recipe.musicOffsetSec ?? 0);
    if (musicOffset > 0.01) {
      args.push('-ss', String(musicOffset));
    }
    // Loop short beds; -shortest caps to video length later.
    args.push('-stream_loop', '-1', '-i', options.musicPath);
    nextInput += 1;
  } else if (recipe.soundMode === 'mute') {
    args.push(
      '-f',
      'lavfi',
      '-i',
      'anullsrc=channel_layout=stereo:sample_rate=48000'
    );
    nextInput += 1;
  }

  if (logoPath) {
    // No -loop: overlay holds the single frame, and the output still ends with the video.
    args.push('-i', logoPath);
    nextInput += 1;
  }
  const logoInput = logoPath ? nextInput - 1 : null;

  if (trimDuration != null) {
    args.push('-t', String(trimDuration));
  }

  // Logo size is relative to the final 9:16 picture, so it needs the video size.
  let logoBox: { maxW: number; maxH: number } | null = null;
  if (logoPath) {
    const probe = await probeInput(options.inputPath);
    if (probe) {
      const size = displaySize(probe);
      const crop = recipe.crop;
      const w = size.width * (1 - ((crop?.left ?? 0) + (crop?.right ?? 0)) / 100);
      const h = size.height * (1 - ((crop?.top ?? 0) + (crop?.bottom ?? 0)) / 100);
      logoBox = {
        maxW: Math.round(Math.min(w, (h * 9) / 16) * normalizeLogoScale(recipe.logoScale)),
        maxH: Math.round(Math.min(h, (w * 16) / 9) * 0.5),
      };
    }
  }

  if (useBrandFilters) {
    const filters: string[] = [];
    // Cut to the 9:16 picture first so the logo and caption are never cropped off later.
    const frameVf = "crop='trunc(min(iw,ih*9/16)/2)*2':'trunc(min(ih,iw*16/9)/2)*2'";
    filters.push(`[0:v]${cropVf ? `${cropVf},` : ''}${frameVf}[vframe]`);
    let videoLabel = 'vframe';
    if (logoInput != null) {
      const logoScaleVf = logoBox
        ? `scale=w='trunc(min(${logoBox.maxW},${logoBox.maxH}*iw/ih)/2)*2':h=-2`
        : 'scale=160:-2';
      filters.push(`[${logoInput}:v]format=rgba,${logoScaleVf}[vlogo]`);
      const logoX = clampLogoCoord(recipe.logoX);
      const logoY = clampLogoCoord(recipe.logoY);
      const overlayPos =
        logoX != null && logoY != null
          ? `x='min(W*${logoX}\\,W-w)':y='min(H*${logoY}\\,H-h)'`
          : 'x=W*0.04:y=H-h-H*0.045';
      filters.push(
        `[${videoLabel}][vlogo]overlay=${overlayPos}:format=auto[vbrand]`
      );
      videoLabel = 'vbrand';
    }
    if (burnPhone && fontPath) {
      const fontSize = normalizeBrandFontSize(recipe.phoneFontSize);
      const fontColor = normalizeBrandTextColor(recipe.phoneColor);
      const borderColor = fontColor === 'black' ? 'white@0.85' : 'black@0.75';
      const drawText = escapeDrawText(phone).replace(/\n/g, '\\n');
      filters.push(
        `[${videoLabel}]drawtext=fontfile='${escapeFilterPath(fontPath)}':text='${drawText}':fontsize=${fontSize}:fontcolor=${fontColor}:borderw=2:bordercolor=${borderColor}:line_spacing=6:x=w-tw-w*0.04:y=h-th-h*0.05[vout]`
      );
      videoLabel = 'vout';
    }
    args.push('-filter_complex', filters.join(';'));
    args.push('-map', `[${videoLabel}]`);
    if (recipe.soundMode === 'keep') {
      args.push('-map', '0:a?');
    } else {
      args.push('-map', '1:a:0');
    }
  } else if (cropVf) {
    args.push('-vf', cropVf);
  }

  args.push(
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '18',
    '-pix_fmt',
    'yuv420p'
  );

  if (recipe.soundMode === 'mute' || recipe.soundMode === 'file') {
    if (!useBrandFilters) {
      args.push('-map', '0:v:0', '-map', '1:a:0');
    }
    args.push(
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-ac',
      '2',
      '-ar',
      '48000',
      '-shortest'
    );
  } else {
    // keep original audio (re-encode for reliable trim/crop sync)
    args.push('-c:a', 'aac', '-b:a', '192k', '-ac', '2', '-ar', '48000');
    if (logoPath) {
      args.push('-shortest');
    }
  }

  args.push('-movflags', '+faststart', outPath);

  console.log(
    `[Export] preprocess editRecipe sound=${recipe.soundMode}` +
      (cropVf ? ' crop' : '') +
      (recipe.trim ? ` trim=${trimStart.toFixed(2)}+${(trimDuration ?? 0).toFixed(2)}s` : '') +
      (logoPath ? ' logo' : '') +
      (burnPhone ? ' phone' : '')
  );

  await runFfmpeg(args, burnPhone ? process.env.TEXT_FFMPEG_PATH : undefined);
  return { inputPath: outPath, cleanupPath: outPath };
}

async function exportOneSegment(options: {
  inputPath: string;
  preset: ExportPreset;
  statusLengthSec: 30 | 60 | 90;
  delivery: ExportDelivery;
  profile: EncodeProfile;
  probe: ProbeInfo | null;
  jobId: string;
  startSec: number;
  lengthSec: number;
  partIndex: number;
  partCount: number;
}): Promise<ExportResult> {
  const { exports: exportsDir } = await ensureExportDirs();
  const partTag =
    options.partCount > 1 ? `_p${options.partIndex + 1}of${options.partCount}` : '';
  const filename = `embraceHD_${options.delivery}_${options.preset}_${Math.round(options.lengthSec)}s${partTag}_${options.jobId.slice(0, 8)}.mp4`;
  const outputPath = path.join(exportsDir, filename);
  const vbv = vbvForDuration(options.profile, options.lengthSec);

  if (
    options.probe &&
    options.startSec === 0 &&
    canRemux(options.probe, options.profile, options.lengthSec)
  ) {
    try {
      await runFfmpeg([
        '-y',
        '-hide_banner',
        '-loglevel',
        'error',
        '-ss',
        String(options.startSec),
        '-i',
        options.inputPath,
        '-t',
        String(options.lengthSec),
        '-c',
        'copy',
        '-movflags',
        '+faststart',
        '-brand',
        'isom',
        outputPath,
      ]);
      const stat = await fsPromises.stat(outputPath);
      if (stat.size <= options.profile.maxBytes) {
        console.log(
          `[Export] remux part ${options.partIndex + 1}/${options.partCount} ${(stat.size / (1024 * 1024)).toFixed(1)}MB`
        );
        return {
          jobId: options.jobId,
          outputPath,
          filename,
          sizeBytes: stat.size,
          preset: options.preset,
          statusLengthSec: options.statusLengthSec,
          delivery: options.delivery,
          partIndex: options.partIndex,
          partCount: options.partCount,
          startSec: options.startSec,
          lengthSec: options.lengthSec,
        };
      }
      console.warn('[Export] Remux over size ceiling; single-pass encode');
      await fsPromises.unlink(outputPath).catch(() => undefined);
    } catch (err) {
      console.warn('[Export] Remux failed; single-pass encode', err);
    }
  }

  const shown = options.probe
    ? displaySize(options.probe)
    : { width: options.profile.width, height: options.profile.height };
  const sourceFps = options.probe?.fps || 30;

  console.log(
    `[Export] encode part ${options.partIndex + 1}/${options.partCount} ${options.startSec.toFixed(1)}s+${options.lengthSec.toFixed(1)}s ${options.profile.width}x${options.profile.height} from ${shown.width}x${shown.height}`
  );

  await runFfmpeg(
    buildEncodeArgs({
      inputPath: options.inputPath,
      outputPath,
      startSec: options.startSec,
      lengthSec: options.lengthSec,
      profile: options.profile,
      vbv,
      videoFilter: buildVideoFilter(options.profile, sourceFps),
    })
  );

  const stat = await fsPromises.stat(outputPath);
  console.log(
    `[Export] done part ${options.partIndex + 1}/${options.partCount} ${(stat.size / (1024 * 1024)).toFixed(1)}MB`
  );

  return {
    jobId: options.jobId,
    outputPath,
    filename,
    sizeBytes: stat.size,
    preset: options.preset,
    statusLengthSec: options.statusLengthSec,
    delivery: options.delivery,
    partIndex: options.partIndex,
    partCount: options.partCount,
    startSec: options.startSec,
    lengthSec: options.lengthSec,
  };
}

/**
 * WhatsApp Status export — videos up to 90s, split into 60s parts
 * (e.g. 45s → one file, 90s → 60s + 30s).
 */
export async function exportWhatsAppHd(
  options: ExportOptions
): Promise<ExportResult> {
  const parts = await exportWhatsAppHdSegments(options);
  return parts[0];
}

/** Encode every Status-sized segment from the source video. */
export async function exportWhatsAppHdSegments(
  options: ExportOptions
): Promise<ExportResult[]> {
  const delivery: ExportDelivery = options.delivery ?? 'status';
  const table = delivery === 'status' ? STATUS_PRESETS : CHAT_HD_PRESETS;

  if (ffprobePath.path) {
    process.env.FFPROBE_PATH = ffprobePath.path;
  }

  let workPath = options.inputPath;
  let cleanupPath: string | undefined;
  try {
    const sourceProbe = await probeInput(options.inputPath);
    const pre = await preprocessEditRecipe({
      inputPath: options.inputPath,
      editRecipe: options.editRecipe,
      musicPath: options.musicPath,
      logoPath: options.logoPath,
      sourceDurationSec: sourceProbe?.durationSec,
    });
    workPath = pre.inputPath;
    cleanupPath = pre.cleanupPath;

    const probe = await probeInput(workPath);
    const preset = chooseExportPreset(options.preset, probe);
    const baseProfile = table[preset];
    if (!baseProfile) {
      throw new HttpError(400, 'preset must be 720p or 1080p');
    }
    const x264Preset = resolveX264Preset(options.x264Preset);
    const profile: EncodeProfile = { ...baseProfile, x264Preset };

    const durationSec =
      probe?.durationSec && probe.durationSec > 0
        ? probe.durationSec
        : STATUS_OUTPUT_MAX_SEC;
    if (durationSec > STATUS_OUTPUT_MAX_SEC + 0.05) {
      throw new HttpError(
        400,
        'Video is longer than 90 seconds. Trim it in the Edit tab, then convert again.'
      );
    }
    const segments = buildExportSegments(
      Math.min(durationSec, STATUS_OUTPUT_MAX_SEC),
      STATUS_PART_SEC
    );
    const jobId = randomUUID();

    console.log(
      `[Export] ${segments.length} segment(s) ${preset} x264=${x264Preset} from ${durationSec.toFixed(1)}s source (chunk=${STATUS_PART_SEC}s)`
    );

    const results: ExportResult[] = [];
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      results.push(
        await exportOneSegment({
          inputPath: workPath,
          preset,
          statusLengthSec: options.statusLengthSec,
          delivery,
          profile,
          probe,
          jobId,
          startSec: seg.startSec,
          lengthSec: seg.lengthSec,
          partIndex: i,
          partCount: segments.length,
        })
      );
    }
    return results;
  } finally {
    if (cleanupPath) {
      await fsPromises.unlink(cleanupPath).catch(() => undefined);
    }
  }
}

export async function getUploadsDir(): Promise<string> {
  const { uploads } = await ensureExportDirs();
  return uploads;
}

export function getExportPath(filename: string): string {
  return path.join(env.dataDir, 'exports', filename);
}
