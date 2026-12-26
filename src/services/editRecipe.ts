/** Edit settings — applied on backend Convert (native FFmpeg). */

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
  /** Local audio URI when soundMode === 'file' (uploaded separately; not always persisted long-term). */
  musicUri?: string;
  musicName?: string;
  /** Used to restore the Sound UI after leaving the Edit tab. */
  musicDurationSec?: number;
  /** Local logo image URI (uploaded separately on Convert). */
  logoUri?: string;
  logoName?: string;
  /** Logo top-left as a fraction of video width/height (0–1). */
  logoX?: number;
  logoY?: number;
  /** Logo width as a fraction of the output video width. */
  logoScale?: number;
  /** Business phone / caption burned onto the converted video. */
  phoneNumber?: string;
  phoneColor?: BrandTextColor;
  phoneFontSize?: number;
};

export const BRAND_TEXT_COLORS = [
  'white',
  'black',
  'yellow',
  'green',
  'red',
  'orange',
] as const;

export type BrandTextColor = (typeof BRAND_TEXT_COLORS)[number];

export const DEFAULT_BRAND_TEXT_COLOR: BrandTextColor = 'white';
export const DEFAULT_BRAND_FONT_SIZE = 28;
export const MIN_BRAND_FONT_SIZE = 16;
export const MAX_BRAND_FONT_SIZE = 48;

export function normalizeBrandTextColor(
  value: string | undefined | null
): BrandTextColor {
  return BRAND_TEXT_COLORS.includes(value as BrandTextColor)
    ? (value as BrandTextColor)
    : DEFAULT_BRAND_TEXT_COLOR;
}

export function normalizeBrandFontSize(value: number | undefined | null): number {
  if (value == null || !Number.isFinite(value)) return DEFAULT_BRAND_FONT_SIZE;
  return Math.min(
    MAX_BRAND_FONT_SIZE,
    Math.max(MIN_BRAND_FONT_SIZE, Math.round(value))
  );
}

/** JSON-safe recipe for FormData / gateway (no local music URI). */
export type EditRecipeWire = {
  crop?: EditCropInsets;
  trim?: { startSec: number; endSec: number };
  soundMode: 'keep' | 'mute' | 'file';
  musicOffsetSec?: number;
  phoneNumber?: string;
  phoneColor?: BrandTextColor;
  phoneFontSize?: number;
  logoX?: number;
  logoY?: number;
  logoScale?: number;
};

export const DEFAULT_LOGO_POSITION = { x: 0.04, y: 0.78 };
export const DEFAULT_LOGO_SCALE = 0.22;
export const MIN_LOGO_SCALE = 0.08;
export const MAX_LOGO_SCALE = 0.6;

export function normalizeLogoScale(value: number | undefined | null): number {
  if (value == null || !Number.isFinite(value)) return DEFAULT_LOGO_SCALE;
  return Math.min(MAX_LOGO_SCALE, Math.max(MIN_LOGO_SCALE, value));
}

export function clampLogoCoord(value: number | undefined, fallback: number): number {
  if (value == null || !Number.isFinite(value)) return fallback;
  return Math.min(1, Math.max(0, value));
}

export function normalizeLogoPosition(
  x?: number,
  y?: number
): { x: number; y: number } {
  return {
    x: clampLogoCoord(x, DEFAULT_LOGO_POSITION.x),
    y: clampLogoCoord(y, DEFAULT_LOGO_POSITION.y),
  };
}

const BRAND_CAPTION_MAX = 160;
const BRAND_CAPTION_MAX_LINES = 6;

/** Keep caption / phone lines. Empty when nothing usable remains. */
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

export function toEditRecipeWire(recipe: EditRecipe): EditRecipeWire {
  const phoneNumber = normalizeBrandPhone(recipe.phoneNumber);
  const logoPos =
    recipe.logoUri || recipe.logoX != null || recipe.logoY != null
      ? normalizeLogoPosition(recipe.logoX, recipe.logoY)
      : undefined;
  return {
    crop: recipe.crop,
    trim: recipe.trim,
    soundMode: recipe.soundMode,
    musicOffsetSec: recipe.musicOffsetSec,
    phoneNumber: phoneNumber || undefined,
    phoneColor: phoneNumber
      ? normalizeBrandTextColor(recipe.phoneColor)
      : undefined,
    phoneFontSize: phoneNumber
      ? normalizeBrandFontSize(recipe.phoneFontSize)
      : undefined,
    logoX: logoPos?.x,
    logoY: logoPos?.y,
    logoScale: recipe.logoUri ? normalizeLogoScale(recipe.logoScale) : undefined,
  };
}

export function hasMeaningfulEditRecipe(recipe: EditRecipe | null | undefined): boolean {
  if (!recipe) return false;
  if (recipe.soundMode === 'mute' || recipe.soundMode === 'file') return true;
  if (recipe.crop) {
    const { top, bottom, left, right } = recipe.crop;
    if (top > 0 || bottom > 0 || left > 0 || right > 0) return true;
  }
  if (recipe.trim) {
    const len = recipe.trim.endSec - recipe.trim.startSec;
    if (recipe.trim.startSec > 0.05 || len > 0) return true;
  }
  if (recipe.logoUri) return true;
  if (normalizeBrandPhone(recipe.phoneNumber)) return true;
  return false;
}

export function isNoOpEditRecipe(
  recipe: EditRecipe | EditRecipeWire | null | undefined,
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
  if ('logoUri' in recipe && recipe.logoUri) return false;
  if (normalizeBrandPhone(recipe.phoneNumber)) return false;
  return true;
}

/** In-session Edit recipe (survives Home ↔ Edit tab switches). */
let sessionEditRecipe: EditRecipe | null = null;

export function setSessionEditRecipe(recipe: EditRecipe | null): void {
  sessionEditRecipe = recipe;
}

export function getSessionEditRecipe(): EditRecipe | null {
  return sessionEditRecipe;
}

export function clearSessionEditRecipe(): void {
  sessionEditRecipe = null;
}
