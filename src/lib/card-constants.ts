/** Shown on the wall card when no quote is saved yet. */
export const CARD_QUOTE_PLACEHOLDER = "Quote goes here";

/** Fixed A5 card regions (mm) — identical on every wall card. */
export const CARD_PHOTO_BAND_MM = 54;
export const CARD_IDENTITY_BLOCK_MM = 34;
export const CARD_STORY_BOX_MM = 50;

/**
 * Global story character limit for the fixed story box (no timeline).
 * Filled by `node scripts/measure-story-char-limit.mjs` after layout changes.
 */
export const STORY_CARD_CHAR_LIMIT = 930;

/** @deprecated use STORY_CARD_CHAR_LIMIT */
export const STORY_CARD_EDITOR_HINT_CHARS = STORY_CARD_CHAR_LIMIT;
export const STORY_CARD_VISIBLE_CHAR_LIMIT = STORY_CARD_CHAR_LIMIT;

export const MANDARA_CLOUD_IMAGE = "/mandara-cloud.jpg";