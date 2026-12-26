import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { getApiBaseUrl, isBackendEnabled, ApiError } from './apiClient';
import { ensureLocalMediaFile } from './localMediaPath';
import {
  isConvertPreviewEnabled,
  type HdPresetChoice,
  type HdPresetKey,
  type StatusLengthSec,
} from '../core';
import type { EncodeQualityChoice } from './encodeQuality';
import {
  hasMeaningfulEditRecipe,
  toEditRecipeWire,
  type EditRecipe,
} from './editRecipe';
import { fetchRemoteConfig } from './backendEntitlements';

/** Progress is 0–1 within the current phase (each phase starts at 0). */
export type ConvertPhase = 'upload' | 'convert' | 'send';

export type ConvertProgressUpdate = {
  phase: ConvertPhase;
  progress: number;
};

export type BackendExportRequest = {
  sourceUri: string;
  mimeType?: string;
  preset: HdPresetChoice;
  statusLengthSec: StatusLengthSec;
  /** chat-hd = high-bitrate master for HD→Forward; status = Status-matched */
  delivery?: 'status' | 'chat-hd';
  /** FFmpeg x264 -preset (speed / quality) */
  x264Preset?: EncodeQualityChoice;
  /** Crop/trim/sound (applied on server when supported) */
  editRecipe?: EditRecipe;
  /** Required — export is authenticated and delivered to this user's WhatsApp */
  authToken: string;
  signal?: AbortSignal;
  onProgress?: (update: ConvertProgressUpdate) => void;
};

export type BackendExportResult = {
  /** whatsapp = Cloud API send; download = in-app file only */
  deliveredVia: 'whatsapp' | 'download';
  preset: HdPresetKey;
  statusLengthSec: StatusLengthSec;
  sizeBytes: number;
  engine: 'backend-ffmpeg';
  /** True when edits were requested but the server/path could not apply them. */
  editsDropped?: boolean;
  /** Local file URIs when the server kept a preview copy. */
  previewLocalUris?: string[];
};

function getUploadGatewayUrl(): string | null {
  const raw = import.meta.env.VITE_UPLOAD_GATEWAY_URL?.trim();
  if (!raw) return null;
  return raw.replace(/\/$/, '');
}

function report(
  request: BackendExportRequest,
  phase: ConvertPhase,
  progress: number
): void {
  request.onProgress?.({
    phase,
    progress: Math.min(1, Math.max(0, progress)),
  });
}

async function uriToBlob(uri: string): Promise<Blob> {
  const local = await ensureLocalMediaFile(uri);
  const src = Capacitor.isNativePlatform()
    ? Capacitor.convertFileSrc(local)
    : local;

  const res = await fetch(src);
  // iOS serves local .mp4/.mov/.mp3 with a non-HTTP response, so status is 0.
  if (!res.ok && res.status !== 0) {
    throw new Error('Could not read video for upload');
  }
  const blob = await res.blob();
  if (blob.size === 0) {
    throw new Error('Could not read video for upload');
  }
  return blob;
}

let editRecipeSupportCache:
  | { at: number; supported: boolean }
  | null = null;

/** Newer servers advertise featureFlags.editRecipe; older configs omit it. */
async function serverSupportsEditRecipe(): Promise<boolean> {
  const now = Date.now();
  if (editRecipeSupportCache && now - editRecipeSupportCache.at < 5 * 60_000) {
    return editRecipeSupportCache.supported;
  }
  try {
    const config = await fetchRemoteConfig();
    const supported = config.featureFlags?.editRecipe === true;
    editRecipeSupportCache = { at: now, supported };
    return supported;
  } catch {
    // Unknown — try with recipe; upload path has its own retry.
    return true;
  }
}

function looksLikeLegacyExportRejection(err: unknown): boolean {
  if (!(err instanceof ApiError)) return false;
  if (err.status === 404 || err.status === 413) return false;
  const msg = (err.message || '').toLowerCase();
  return (
    err.status === 400 ||
    err.status === 415 ||
    /unexpected field|unknown|editrecipe|music|multipart|limit_unexpected|not allowed|invalid export/i.test(
      msg
    )
  );
}

/**
 * Upload video for FFmpeg convert + WhatsApp delivery.
 * When VITE_UPLOAD_GATEWAY_URL is set, streams to Cloudflare (edge) then polls Hetzner.
 * Otherwise uploads multipart directly to the API (fine for LAN / nearby regions).
 *
 * Backward compatible:
 * - Omits editRecipe when the server does not advertise support (or recipe is no-op).
 * - Custom music file still uses direct multipart (gateway cannot carry audio).
 * - Mute/crop/trim go through the gateway via editRecipe.
 * - Large videos use R2 multipart (chunked) to stay under CF ~100 MB body limit.
 * - If an older server rejects music/editRecipe fields, retries without edits.
 */
export async function exportViaBackend(
  request: BackendExportRequest
): Promise<BackendExportResult> {
  if (!isBackendEnabled()) {
    throw new ApiError('Backend export is disabled', 0);
  }

  const base = getApiBaseUrl();
  if (!base) {
    throw new ApiError('VITE_API_BASE_URL is not set', 0);
  }

  if (!request.authToken?.trim()) {
    throw new ApiError('Sign in required for HD convert', 401);
  }

  const signal = request.signal;
  if (signal?.aborted) {
    throw new DOMException('Export cancelled', 'AbortError');
  }

  report(request, 'upload', 0);
  const blob = await uriToBlob(request.sourceUri);
  if (signal?.aborted) {
    throw new DOMException('Export cancelled', 'AbortError');
  }
  report(request, 'upload', 0.2);

  const wantsEdits = hasMeaningfulEditRecipe(request.editRecipe);
  let activeRecipe =
    wantsEdits && request.editRecipe ? request.editRecipe : undefined;
  let editsDropped = false;

  if (wantsEdits) {
    const supported = await serverSupportsEditRecipe();
    if (!supported) {
      activeRecipe = undefined;
      editsDropped = true;
      console.warn(
        '[Export] server lacks featureFlags.editRecipe — converting without edits'
      );
    }
  }

  const gateway = getUploadGatewayUrl();
  const needsMusicFile =
    activeRecipe?.soundMode === 'file' && !!activeRecipe.musicUri;
  const needsLogoFile = Boolean(activeRecipe?.logoUri);
  // Custom music and logo files need direct multipart; the gateway carries video only.
  const preferGateway = Boolean(gateway) && !needsMusicFile && !needsLogoFile;

  const runUpload = (recipe: EditRecipe | undefined) => {
    const req: BackendExportRequest = { ...request, editRecipe: recipe };
    return preferGateway && gateway
      ? uploadViaGateway(gateway, blob, req)
      : uploadDirect(base, blob, req);
  };

  let accepted: { jobId?: string };
  try {
    accepted = await runUpload(activeRecipe);
  } catch (err) {
    if (
      activeRecipe &&
      looksLikeLegacyExportRejection(err) &&
      !(err instanceof DOMException && err.name === 'AbortError')
    ) {
      console.warn(
        '[Export] server rejected editRecipe/music — retrying without edits',
        err
      );
      activeRecipe = undefined;
      editsDropped = true;
      // Force direct without recipe (matches legacy clients)
      accepted = await uploadDirect(base, blob, {
        ...request,
        editRecipe: undefined,
      });
    } else {
      throw err;
    }
  }

  if (!accepted.jobId) {
    throw new Error('Backend did not return a job id');
  }

  report(request, 'upload', 1);
  report(request, 'convert', 0);
  const job = await pollExportJob(base, accepted.jobId, request);
  report(request, 'convert', 1);

  report(request, 'send', 0);
  const deliveredVia =
    job.deliveredVia === 'download' ? 'download' : 'whatsapp';
  let previewLocalUris: string[] | undefined;
  // Always pull the encoded file into the app on native (iOS + Android).
  const wantPreview =
    Capacitor.isNativePlatform() ||
    deliveredVia === 'download' ||
    isConvertPreviewEnabled(Capacitor.getPlatform());
  const partCount = job.previewPartCount ?? 0;
  if (wantPreview && partCount > 0) {
    try {
      previewLocalUris = await downloadPreviewParts(
        base,
        accepted.jobId,
        partCount,
        request
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') throw err;
      // Already on WhatsApp: a failed in-app copy is not a failed convert.
      if (deliveredVia === 'download') {
        throw new Error(
          err instanceof Error
            ? err.message
            : 'Could not download the converted video'
        );
      }
      console.warn('[Export] preview download failed after WhatsApp send', err);
    }
  }
  report(request, 'send', 1);

  if (deliveredVia === 'download' && wantPreview && !previewLocalUris?.length) {
    throw new Error('Server did not keep the HD file for the app.');
  }

  return {
    deliveredVia,
    preset: (job.preset === '720p' || job.preset === '1080p'
      ? job.preset
      : request.preset === '720p' || request.preset === '1080p'
        ? request.preset
        : '720p') as HdPresetKey,
    statusLengthSec: job.statusLengthSec || request.statusLengthSec,
    sizeBytes: job.sizeBytes || 0,
    engine: 'backend-ffmpeg',
    editsDropped: editsDropped || undefined,
    previewLocalUris,
  };
}

/** Stay under CF Free/Pro ~100 MB request body; R2 parts must be ≥ 5 MiB except last. */
const GATEWAY_CHUNK_THRESHOLD_BYTES = 80 * 1024 * 1024;
const GATEWAY_PART_SIZE_BYTES = 16 * 1024 * 1024;

async function uploadViaGateway(
  gatewayBase: string,
  blob: Blob,
  request: BackendExportRequest
): Promise<{ jobId?: string }> {
  if (blob.size > GATEWAY_CHUNK_THRESHOLD_BYTES) {
    return uploadViaGatewayChunked(gatewayBase, blob, request);
  }
  return uploadViaGatewaySingle(gatewayBase, blob, request);
}

function gatewayAuthHeaders(
  request: BackendExportRequest,
  extra?: Record<string, string>
): HeadersInit {
  return {
    Authorization: `Bearer ${request.authToken}`,
    'X-Embrace-Preset': request.preset,
    'X-Embrace-Status-Length': String(request.statusLengthSec),
    'X-Embrace-Delivery': request.delivery ?? 'status',
    ...extra,
  };
}

function recipeWireForGateway(request: BackendExportRequest) {
  return request.editRecipe && hasMeaningfulEditRecipe(request.editRecipe)
    ? toEditRecipeWire(request.editRecipe)
    : undefined;
}

async function readGatewayError(res: Response, fallback: string): Promise<string> {
  let message = fallback;
  try {
    const text = await res.text();
    if (text) {
      try {
        const data = JSON.parse(text) as { error?: string };
        message = data.error || text.slice(0, 200);
      } catch {
        message = text.slice(0, 200);
      }
    }
  } catch {
    // ignore
  }
  return message;
}

function mapGatewayNetworkError(err: unknown): never {
  if (err instanceof DOMException && err.name === 'AbortError') throw err;
  const detail = err instanceof Error ? err.message : 'Upload failed';
  throw new ApiError(
    /failed to fetch|networkerror|load failed/i.test(detail)
      ? 'Upload failed — check network, or redeploy the upload gateway'
      : detail,
    0
  );
}

async function uploadViaGatewaySingle(
  gatewayBase: string,
  blob: Blob,
  request: BackendExportRequest
): Promise<{ jobId?: string }> {
  report(request, 'upload', 0.25);

  let tick = 0.3;
  const pulse = window.setInterval(() => {
    tick = Math.min(0.95, tick + 0.05);
    report(request, 'upload', tick);
  }, 700);

  let res: Response;
  try {
    const x264 = request.x264Preset ?? 'veryfast';
    const recipeWire = recipeWireForGateway(request);
    const params = new URLSearchParams({ x264Preset: x264 });
    if (recipeWire) {
      params.set('editRecipe', JSON.stringify(recipeWire));
    }
    const uploadUrl = `${gatewayBase}/upload?${params.toString()}`;
    res = await fetch(uploadUrl, {
      method: 'PUT',
      body: blob,
      signal: request.signal,
      headers: gatewayAuthHeaders(request, {
        'Content-Type': request.mimeType || 'video/mp4',
      }),
    });
  } catch (err) {
    mapGatewayNetworkError(err);
  } finally {
    window.clearInterval(pulse);
  }

  if (!res.ok) {
    throw new ApiError(
      await readGatewayError(res, `Upload failed (${res.status})`),
      res.status
    );
  }

  return (await res.json()) as { jobId?: string; fileName?: string };
}

async function uploadViaGatewayChunked(
  gatewayBase: string,
  blob: Blob,
  request: BackendExportRequest
): Promise<{ jobId?: string }> {
  report(request, 'upload', 0.22);

  let fileName = '';
  let uploadId = '';

  const abortMultipart = async () => {
    if (!fileName || !uploadId) return;
    try {
      await fetch(`${gatewayBase}/upload/abort`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${request.authToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ fileName, uploadId }),
      });
    } catch {
      // best-effort
    }
  };

  try {
    const initRes = await fetch(`${gatewayBase}/upload/init`, {
      method: 'POST',
      signal: request.signal,
      headers: {
        Authorization: `Bearer ${request.authToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ mimeType: request.mimeType || 'video/mp4' }),
    });
    if (!initRes.ok) {
      throw new ApiError(
        await readGatewayError(initRes, `Upload init failed (${initRes.status})`),
        initRes.status
      );
    }
    const init = (await initRes.json()) as {
      fileName?: string;
      uploadId?: string;
    };
    if (!init.fileName || !init.uploadId) {
      throw new ApiError('Upload gateway did not return multipart ids', 502);
    }
    fileName = init.fileName;
    uploadId = init.uploadId;

    const partSize = GATEWAY_PART_SIZE_BYTES;
    const totalParts = Math.max(1, Math.ceil(blob.size / partSize));
    const uploadedParts: { partNumber: number; etag: string }[] = [];
    let uploadedBytes = 0;

    for (let partNumber = 1; partNumber <= totalParts; partNumber++) {
      if (request.signal?.aborted) {
        throw new DOMException('Export cancelled', 'AbortError');
      }
      const start = (partNumber - 1) * partSize;
      const end = Math.min(blob.size, start + partSize);
      const chunk = blob.slice(start, end);

      const part = await uploadGatewayPartWithRetry({
        gatewayBase,
        fileName,
        uploadId,
        partNumber,
        chunk,
        request,
      });
      uploadedParts.push(part);
      uploadedBytes = end;
      const ratio = blob.size > 0 ? uploadedBytes / blob.size : 1;
      report(request, 'upload', 0.25 + ratio * 0.65);
    }

    const completeRes = await fetch(`${gatewayBase}/upload/complete`, {
      method: 'POST',
      signal: request.signal,
      headers: {
        Authorization: `Bearer ${request.authToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fileName,
        uploadId,
        parts: uploadedParts,
        preset: request.preset,
        statusLengthSec: request.statusLengthSec,
        delivery: request.delivery ?? 'status',
        x264Preset: request.x264Preset ?? 'veryfast',
        editRecipe: recipeWireForGateway(request) ?? null,
      }),
    });

    if (!completeRes.ok) {
      throw new ApiError(
        await readGatewayError(
          completeRes,
          `Upload complete failed (${completeRes.status})`
        ),
        completeRes.status
      );
    }

    // Multipart ids are finished — do not abort on success path.
    fileName = '';
    uploadId = '';

    return (await completeRes.json()) as { jobId?: string; fileName?: string };
  } catch (err) {
    await abortMultipart();
    if (err instanceof ApiError) throw err;
    mapGatewayNetworkError(err);
  }
}

async function uploadGatewayPartWithRetry(options: {
  gatewayBase: string;
  fileName: string;
  uploadId: string;
  partNumber: number;
  chunk: Blob;
  request: BackendExportRequest;
}): Promise<{ partNumber: number; etag: string }> {
  const { gatewayBase, fileName, uploadId, partNumber, chunk, request } =
    options;
  const params = new URLSearchParams({
    fileName,
    uploadId,
    partNumber: String(partNumber),
  });
  const url = `${gatewayBase}/upload/part?${params.toString()}`;
  let lastError: unknown;

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'PUT',
        body: chunk,
        signal: request.signal,
        headers: {
          Authorization: `Bearer ${request.authToken}`,
          'Content-Type': 'application/octet-stream',
        },
      });
      if (!res.ok) {
        throw new ApiError(
          await readGatewayError(res, `Part ${partNumber} failed (${res.status})`),
          res.status
        );
      }
      const data = (await res.json()) as { partNumber?: number; etag?: string };
      if (!data.etag) {
        throw new ApiError(`Part ${partNumber} missing etag`, 502);
      }
      return {
        partNumber: data.partNumber ?? partNumber,
        etag: data.etag,
      };
    } catch (err) {
      lastError = err;
      if (err instanceof DOMException && err.name === 'AbortError') throw err;
      if (err instanceof ApiError && err.status > 0 && err.status < 500) {
        throw err;
      }
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
        continue;
      }
    }
  }

  if (lastError instanceof ApiError) throw lastError;
  mapGatewayNetworkError(lastError);
}


async function uploadDirect(
  apiBase: string,
  blob: Blob,
  request: BackendExportRequest
): Promise<{ jobId?: string }> {
  report(request, 'upload', 0.25);
  const form = new FormData();
  form.append('video', blob, 'input.mp4');
  form.append('preset', request.preset);
  form.append('statusLengthSec', String(request.statusLengthSec));
  form.append('delivery', request.delivery ?? 'status');
  form.append('x264Preset', request.x264Preset ?? 'veryfast');
  if (request.editRecipe && hasMeaningfulEditRecipe(request.editRecipe)) {
    form.append(
      'editRecipe',
      JSON.stringify(toEditRecipeWire(request.editRecipe))
    );
  }
  if (
    request.editRecipe?.soundMode === 'file' &&
    request.editRecipe.musicUri
  ) {
    const musicBlob = await uriToBlob(request.editRecipe.musicUri);
    const musicName =
      request.editRecipe.musicName?.replace(/[^\w.\-]+/g, '_') || 'music.mp3';
    form.append('music', musicBlob, musicName);
  }
  if (request.editRecipe?.logoUri) {
    const logoBlob = await uriToBlob(request.editRecipe.logoUri);
    const logoName =
      request.editRecipe.logoName?.replace(/[^\w.\-]+/g, '_') || 'logo.png';
    form.append('logo', logoBlob, logoName);
  }

  let tick = 0.3;
  const pulse = window.setInterval(() => {
    tick = Math.min(0.95, tick + 0.05);
    report(request, 'upload', tick);
  }, 700);

  let res: Response;
  try {
    res = await fetch(`${apiBase}/v1/export`, {
      method: 'POST',
      body: form,
      signal: request.signal,
      headers: {
        Authorization: `Bearer ${request.authToken}`,
      },
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    const detail = err instanceof Error ? err.message : 'Export failed';
    throw new ApiError(
      /failed to fetch|networkerror|load failed/i.test(detail)
        ? 'Could not reach the server — check your connection'
        : detail,
      0
    );
  } finally {
    window.clearInterval(pulse);
  }

  if (!res.ok) {
    let message = `Export failed (${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) message = data.error;
    } catch {
      // ignore
    }
    throw new ApiError(message, res.status);
  }

  return (await res.json()) as { jobId?: string };
}

type ExportJobPollResponse = {
  jobId: string;
  status: 'queued' | 'processing' | 'done' | 'failed';
  error?: string;
  deliveredVia?: 'whatsapp' | 'download';
  preset?: HdPresetChoice;
  statusLengthSec?: StatusLengthSec;
  sizeBytes?: number;
  /** Set when the server kept the file for an in-app preview. */
  previewPartCount?: number;
};

function bytesToBase64(bytes: Uint8Array): string {
  const chunk = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += chunk) {
    parts.push(String.fromCharCode(...bytes.subarray(i, i + chunk)));
  }
  return btoa(parts.join(''));
}

async function downloadPreviewParts(
  base: string,
  jobId: string,
  partCount: number,
  request: BackendExportRequest
): Promise<string[]> {
  const uris: string[] = [];
  for (let part = 1; part <= partCount; part += 1) {
    if (request.signal?.aborted) {
      throw new DOMException('Export cancelled', 'AbortError');
    }
    report(request, 'send', part / (partCount + 1));
    const res = await fetch(
      `${base}/v1/export/jobs/${encodeURIComponent(jobId)}/preview/${part}`,
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${request.authToken}` },
        signal: request.signal,
      }
    );
    if (!res.ok) {
      throw new Error(`Preview download failed (${res.status})`);
    }
    const blob = await res.blob();
    if (blob.size === 0) {
      throw new Error('Preview download was empty');
    }

    if (!Capacitor.isNativePlatform()) {
      uris.push(URL.createObjectURL(blob));
      continue;
    }

    const relativePath = `EmbraceHD/preview_${jobId}_p${part}.mp4`;
    await Filesystem.mkdir({
      path: 'EmbraceHD',
      directory: Directory.Cache,
      recursive: true,
    }).catch(() => undefined);
    await Filesystem.writeFile({
      path: relativePath,
      data: bytesToBase64(new Uint8Array(await blob.arrayBuffer())),
      directory: Directory.Cache,
    });
    const saved = await Filesystem.getUri({
      path: relativePath,
      directory: Directory.Cache,
    });
    uris.push(saved.uri);
  }
  return uris;
}

async function pollExportJob(
  base: string,
  jobId: string,
  request: BackendExportRequest
): Promise<ExportJobPollResponse> {
  const signal = request.signal;
  const started = Date.now();
  const maxMs = 10 * 60 * 1000;
  let tick = 0.05;

  while (Date.now() - started < maxMs) {
    if (signal?.aborted) {
      throw new DOMException('Export cancelled', 'AbortError');
    }

    const res = await fetch(`${base}/v1/export/jobs/${encodeURIComponent(jobId)}`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${request.authToken}`,
      },
      signal,
    }).catch((err) => {
      if (err instanceof DOMException && err.name === 'AbortError') throw err;
      throw new ApiError('Lost connection while converting — check your network', 0);
    });

    if (!res.ok) {
      throw new ApiError(`Export status failed (${res.status})`, res.status);
    }

    const job = (await res.json()) as ExportJobPollResponse;
    tick = Math.min(0.95, tick + 0.04);
    report(request, 'convert', tick);

    if (job.status === 'done') {
      return job;
    }

    if (job.status === 'failed') {
      throw new ApiError(job.error || 'Export failed', 500);
    }

    await new Promise((r) => setTimeout(r, 1500));
  }

  throw new ApiError('Export timed out on the server — try a shorter clip', 504);
}
