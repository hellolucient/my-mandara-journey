/** Layout A — top photo band + identity + story (fixed grid). */

export const A_HEADER_MM = 5;
export const A_REVIEW_ROW_MM = 8;
export const A_IDENTITY_BLOCK_MM = 34;
export const A_STORY_BOTTOM_INSET_MM = 4.5;
export const A_PHOTO_FLANK_MM = 38;
export const A_PHOTO_BAND_WIDE_MM = 54;
export const A_PHOTO_BAND_PORTRAIT_MM = 38;

/** Usable column inside A5 horizontal padding (148mm sheet, 2.5+4 vertical ignored here). */
export const A_SHEET_BODY_MM = 141.5;

export type APhotoBandPreset = "wide" | "portrait";

export function aPhotoBandHeightMm(preset: APhotoBandPreset): number {
  return preset === "wide" ? A_PHOTO_BAND_WIDE_MM : A_PHOTO_BAND_PORTRAIT_MM;
}

export function aStoryBoxHeightMm(preset: APhotoBandPreset): number {
  return (
    A_SHEET_BODY_MM -
    A_HEADER_MM -
    A_REVIEW_ROW_MM -
    A_IDENTITY_BLOCK_MM -
    aPhotoBandHeightMm(preset)
  );
}

/** Global limit for layout A uses the smallest story box (wide photo band). */
export const A_MEASURE_BAND_FOR_LIMIT: APhotoBandPreset = "wide";