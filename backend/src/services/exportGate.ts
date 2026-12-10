import { env } from '../config/env.js';
import { HttpError } from '../middleware/errorHandler.js';

/** Reject new converts when EXPORT_ENABLED=false (before upload work / quota). */
export function assertExportEnabled(): void {
  if (env.exportEnabled) return;
  throw new HttpError(503, env.exportDisabledMessage);
}
