import { SheetScaler } from "@/components/sheet-scaler";
import { CardFrontA } from "@/components/card-front-a";
import { CardFrontB } from "@/components/card-front-b";
import { getWallCardLayout, type WallCardLayout } from "@/lib/card-layout";
import { STORY_CARD_CHAR_LIMIT_A } from "@/lib/card-constants";
import type { APhotoBandPreset } from "@/lib/card-layout-a";
import type { Story } from "@/lib/types";

export function CardFront({
  story,
  sample = false,
  showReviewNotes = false,
  layout,
  photoBandPreset,
}: {
  story: Story;
  sample?: boolean;
  showReviewNotes?: boolean;
  layout?: WallCardLayout;
  photoBandPreset?: APhotoBandPreset;
}) {
  const mode = layout ?? getWallCardLayout();
  if (mode === "B") {
    return <CardFrontB story={story} sample={sample} showReviewNotes={showReviewNotes} />;
  }
  return (
    <CardFrontA
      story={story}
      sample={sample}
      showReviewNotes={showReviewNotes}
      photoBandPreset={photoBandPreset}
    />
  );
}

export function StorySheets({
  story,
  sample = false,
  cardId,
  printBreak,
  showReviewNotes = false,
  layout,
}: {
  story: Story;
  sample?: boolean;
  cardId?: string;
  printBreak?: boolean;
  showReviewNotes?: boolean;
  layout?: WallCardLayout;
}) {
  const exportId = cardId ? `card-export-${cardId}` : undefined;
  return (
    <div className={`card-spread mx-auto max-w-[54rem] ${printBreak ? "print-page-break" : ""}`}>
      <figure className="min-w-0">
        <figcaption className="no-print mb-2 text-[11px] tracking-[0.18em] text-[#6d6458] uppercase">
          A5 landscape · one side, for the wall
        </figcaption>
        <SheetScaler>
          <div id={exportId}>
            <CardFront
              story={story}
              sample={sample}
              showReviewNotes={showReviewNotes}
              layout={layout}
            />
          </div>
        </SheetScaler>
      </figure>
    </div>
  );
}

export { STORY_CARD_CHAR_LIMIT_A as STORY_CARD_EDITOR_HINT_CHARS, STORY_CARD_CHAR_LIMIT_A };