import { STORY_CARD_CHAR_LIMIT_A, STORY_CARD_CHAR_LIMIT_B } from "@/lib/card-constants";

export type WallCardLayout = "A" | "B";

/** Default layout B (Trent). Set `WALL_CARD_LAYOUT=A` to use the top-band layout. */
export function getWallCardLayout(): WallCardLayout {
  const raw = process.env.WALL_CARD_LAYOUT?.trim().toUpperCase();
  return raw === "A" ? "A" : "B";
}

export function storyCharLimitForLayout(layout: WallCardLayout): number {
  return layout === "B" ? STORY_CARD_CHAR_LIMIT_B : STORY_CARD_CHAR_LIMIT_A;
}