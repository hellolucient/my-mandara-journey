/** Shown on the wall card when no quote is saved yet. */
export const CARD_QUOTE_PLACEHOLDER = "Quote goes here";

/** Trent cloud art (transparent PNG, never flipped). */
export const MANDARA_CLOUD_IMAGE = "/mandara-cloud.png";
export const MANDARA_CLOUD_ASPECT = 841 / 466;

/**
 * Layout A global story limit (smallest story box = wide photo band).
 * Layout B global story limit (right column story).
 * Filled by `node scripts/measure-story-char-limit.mjs`.
 */
export const STORY_CARD_CHAR_LIMIT_A = 583;
export const STORY_CARD_CHAR_LIMIT_B = 1024;

/** Default wall layout B; set `WALL_CARD_LAYOUT=A` for layout A. */
export const STORY_CARD_CHAR_LIMIT = STORY_CARD_CHAR_LIMIT_B;

/** Hint in UI — measured safe fit for layout B (see measure-story-char-limit.mjs). */
export const STORY_CARD_EDITOR_HINT_CHARS = STORY_CARD_CHAR_LIMIT;

/** Typing cap in editors; fit is enforced by live measurement, not this number alone. */
export const STORY_CARD_EDITOR_MAX_CHARS = 8000;

/** @deprecated */
export const MANDARA_CLOUD_IMAGE_LEFT = MANDARA_CLOUD_IMAGE;