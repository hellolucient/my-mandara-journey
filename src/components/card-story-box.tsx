import {
  CARD_STORY_BOTTOM_INSET_MM,
  CARD_STORY_BOX_MM,
  STORY_CARD_CHAR_LIMIT,
} from "@/lib/card-constants";
import { paragraphsFromNarrative } from "@/lib/card-narrative";

export function CardStoryBox({ narrative }: { narrative: string }) {
  const paragraphs = paragraphsFromNarrative(narrative, STORY_CARD_CHAR_LIMIT);

  return (
    <div
      className="box-border flex shrink-0 flex-col overflow-hidden px-[1mm] pt-1"
      data-card-story-box
      style={{
        height: `${CARD_STORY_BOX_MM}mm`,
        paddingBottom: `${CARD_STORY_BOTTOM_INSET_MM}mm`,
      }}
    >
      <div className="min-h-0 flex-1 overflow-hidden">
        <div
          className="font-serif space-y-1.5 text-left text-[13px] leading-[1.38] text-[#243833]"
          data-card-narrative
        >
          {paragraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      </div>
    </div>
  );
}