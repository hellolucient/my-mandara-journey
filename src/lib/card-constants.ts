/** Shown on the wall card when no quote is saved yet. */
export const CARD_QUOTE_PLACEHOLDER = "Quote goes here";

/**
 * Fixed A5 card regions (mm) — must sum with pt/pb to 148mm:
 * 2.5 + 5 + 8 + 54 + 34 + 40.5 + 4 = 148
 */
export const CARD_HEADER_MM = 5;
export const CARD_REVIEW_ROW_MM = 8;
export const CARD_PHOTO_BAND_MM = 54;
export const CARD_PHOTO_FLANK_MM = 38;
export const CARD_IDENTITY_BLOCK_MM = 34;
export const CARD_STORY_BOX_MM = 40.5;
export const CARD_STORY_BOTTOM_INSET_MM = 4.5;

/**
 * Global story character limit for the fixed story box (no timeline).
 * Filled by `node scripts/measure-story-char-limit.mjs` after layout changes.
 */
export const STORY_CARD_CHAR_LIMIT = 586;

export const STORY_CARD_EDITOR_HINT_CHARS = STORY_CARD_CHAR_LIMIT;
export const STORY_CARD_VISIBLE_CHAR_LIMIT = STORY_CARD_CHAR_LIMIT;

export const MANDARA_CLOUD_IMAGE_LEFT = "/mandara-cloud.png";
export const MANDARA_CLOUD_IMAGE_RIGHT = "/mandara-cloud-right.png";

/** Cloud art aspect (source JPG). */
export const MANDARA_CLOUD_ASPECT = 841 / 466;