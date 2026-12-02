/**
 * Max characters of story narrative visible on the printed A5 card (13px serif, paragraph flow).
 * Measured via Playwright on /card-layout-preview/measure (2 portrait photos + quote + full timeline).
 * Re-run: `node scripts/measure-story-fit.mjs` with dev server up. Full text remains in the database.
 */
export const STORY_CARD_VISIBLE_CHAR_LIMIT = 404;

/** Shown on the wall card when no quote is saved yet (matches early card design). */
export const CARD_QUOTE_PLACEHOLDER = "Quote goes here";