/** Layout B — photos + cloud in left column; text in right column. */

export const B_HEADER_MM = 5;
export const B_REVIEW_ROW_MM = 8;
export const B_LEFT_COL_MM = 46;
export const B_IDENTITY_BLOCK_MM = 30;
/** Manager quote (2 lines) + goal line under Dinda-style spacing. */
export const B_IDENTITY_BLOCK_MM_MANAGER_GOAL = 52;
export const B_STORY_BOTTOM_INSET_MM = 4.5;

/** Vertical inset for the left photo column (matches story box bottom inset). */
export const B_LEFT_COL_INSET_MM = B_STORY_BOTTOM_INSET_MM;
export const B_SHEET_BODY_MM = 141.5;
export const B_MAIN_ROW_MM = B_SHEET_BODY_MM - B_HEADER_MM - B_REVIEW_ROW_MM;
export const B_MAX_PHOTOS = 2;

/** Max height for photos in the left column (consistent across cards). */
export const B_PHOTO_MAX_MM = 34;
/** Usable width inside the left column (padding + border). */
export const B_PHOTO_MAX_WIDTH_MM = B_LEFT_COL_MM - 5;

export function bStoryBoxHeightMm(
  reviewRowMm: number = B_REVIEW_ROW_MM,
  identityBlockMm: number = B_IDENTITY_BLOCK_MM,
): number {
  const mainRowMm = B_SHEET_BODY_MM - B_HEADER_MM - reviewRowMm;
  return mainRowMm - identityBlockMm;
}