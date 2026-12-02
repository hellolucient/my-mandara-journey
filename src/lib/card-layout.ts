import { STORY_CARD_CHAR_LIMIT_A, STORY_CARD_CHAR_LIMIT_B } from "@/lib/card-constants";

export type WallCardLayout = "A" | "B";

export function getWallCardLayout(): WallCardLayout {
  const raw = process.env.WALL_CARD_LAYOUT?.trim().toUpperCase();
  return raw === "B" ? "B" : "A";
}

export function storyCharLimitForLayout(layout: WallCardLayout): number {
  return layout === "B" ? STORY_CARD_CHAR_LIMIT_B : STORY_CARD_CHAR_LIMIT_A;
}