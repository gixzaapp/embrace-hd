/** Edit settings from the app Edit tab — applied before HD Status encode. */

export type EditCropInsets = {
  top: number;
  bottom: number;
  left: number;
  right: number;
};

export type EditRecipe = {
  crop?: EditCropInsets;
  trim?: { startSec: number; endSec: number };
  soundMode: 'keep' | 'mute' | 'file';
  musicOffsetSec?: number;
  /** Business phone / caption burned onto the converted video. */
  phoneNumber?: string;
  phoneColor?: string;
  phoneFontSize?: number;
  /** Logo top-left as a fraction of video width/height (0–1). */
  logoX?: number;
  logoY?: number;
  /** Logo width as a fraction of the output video width. */
  logoScale?: number;
};

export const BRAND_TEXT_COLORS = [
  'white',
  'black',
  'yellow',
  'green',
  'red',
  'orange',
] as const;

export function normalizeBrandTextColor(value: string | undefined | null): string {
  return BRAND_TEXT_COLORS.includes(value as (typeof BRAND_TEXT_COLORS)[number])
    ? (value as string)
    : 'white';
}

export function normalizeBrandFontSize(value: number | undefined | null): number {
  if (value == null || !Number.isFinite(value)) return 28;
  return Math.min(48, Math.max(16, Math.round(value)));
}

export function clampLogoCoord(value: number | undefined): number | undefined {
  if (value == null || !Number.isFinite(value)) return undefined;
  return Math.min(1, Math.max(0, value));
}

export function normalizeLogoScale(value: number | undefined | null): number {
  if (value == null || !Number.isFinite(value)) return 0.22;
  return Math.min(0.6, Math.max(0.08, value));
}

const BRAND_CAPTION_MAX = 160;
const BRAND_CAPTION_MAX_LINES = 6;

export function normalizeBrandPhone(value: string | undefined | null): string {
  if (!value) return '';
  return value
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) =>
      line
        .replace(/[^\p{L}\p{N}\s+\-()./#,&']/gu, '')
        .replace(/\s+/g, ' ')
        .trim()
    )
    .filter(Boolean)
    .slice(0, BRAND_CAPTION_MAX_LINES)
    .join('\n')
    .slice(0, BRAND_CAPTION_MAX);
}

export function isNoOpEditRecipe(
  recipe: EditRecipe | null | undefined,
  sourceDurationSec?: number
): boolean {
  if (!recipe) return true;
  if (recipe.soundMode !== 'keep') return false;
  if (recipe.crop) {
    const { top = 0, bottom = 0, left = 0, right = 0 } = recipe.crop;
    if (top > 0 || bottom > 0 || left > 0 || right > 0) return false;
  }
  if (recipe.trim) {
    const start = recipe.trim.startSec;
    const end = recipe.trim.endSec;
    if (start > 0.05) return false;
    if (sourceDurationSec != null && end < sourceDurationSec - 0.1) return false;
  }
  if (normalizeBrandPhone(recipe.phoneNumber)) return false;
  return true;
}
