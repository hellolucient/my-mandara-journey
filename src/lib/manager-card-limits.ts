import { STORY_CARD_CHAR_LIMIT_B } from "@/lib/card-constants";

/**
 * Hard caps for layout B manager self-serve cards (right column identity + story).
 * Story: measured via `node scripts/measure-story-char-limit.mjs` (wide box basis).
 * Quote / goal / name: 2-line quote + 1-line goal stacked in the identity block (30mm).
 */

/** Display name — one line, `font-display` ~2.15rem, line-clamp 1. */
export const MANAGER_NAME_CHAR_LIMIT = 48;

/** Stored as `YYYY-MM`; not a character cap but required tenure. */
export const MANAGER_SINCE_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Quote — 2 lines max in identity block (`18px`, italic). */
export const MANAGER_QUOTE_CHAR_LIMIT = 132;

/** Goal / achievement — 1 line under quote (`12px`, line-clamp 1). */
export const MANAGER_GOAL_CHAR_LIMIT = 88;

/** Story body — global layout B fit. */
export const MANAGER_STORY_CHAR_LIMIT = STORY_CARD_CHAR_LIMIT_B;

export const MANAGER_MIN_PHOTOS = 1;
export const MANAGER_MAX_PHOTOS = 2;

export const MANAGER_PASSWORD_MIN_LENGTH = 8;

export type ManagerCardLimitsReport = {
  name: number;
  since: string;
  quote: number;
  goal: number;
  story: number;
  photos: string;
};

export function managerCardLimitsReport(): ManagerCardLimitsReport {
  return {
    name: MANAGER_NAME_CHAR_LIMIT,
    since: "Required month (YYYY-MM)",
    quote: MANAGER_QUOTE_CHAR_LIMIT,
    goal: MANAGER_GOAL_CHAR_LIMIT,
    story: MANAGER_STORY_CHAR_LIMIT,
    photos: `${MANAGER_MIN_PHOTOS}–${MANAGER_MAX_PHOTOS}`,
  };
}