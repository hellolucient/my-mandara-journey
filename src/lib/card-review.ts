import { sql } from "@/lib/db";

export { STORY_CARD_EDITOR_HINT_CHARS as STORY_CARD_VISIBLE_CHAR_LIMIT } from "@/lib/card-constants";

async function configValue(key: string): Promise<string | null> {
  const rows = await sql<{ value: string }>("select value from site_config where key = $1", [key]);
  return rows[0]?.value ?? null;
}

/** Review overlays on cards (story length, quote badge). Default on; disable via env or site_config. */
export async function getShowReviewNotes(): Promise<boolean> {
  const env = process.env.MANDARA_SHOW_REVIEW_NOTES?.trim().toLowerCase();
  if (env === "0" || env === "false" || env === "off" || env === "no") return false;
  if (env === "1" || env === "true" || env === "on" || env === "yes") return true;
  const stored = (await configValue("show_review_notes"))?.toLowerCase();
  if (stored === "0" || stored === "false" || stored === "off" || stored === "no") return false;
  if (stored === "1" || stored === "true" || stored === "on" || stored === "yes") return true;
  return true;
}