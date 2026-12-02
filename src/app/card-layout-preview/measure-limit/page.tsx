import {
  CARD_STORY_BOTTOM_INSET_MM,
  CARD_STORY_BOX_MM,
} from "@/lib/card-constants";

export const metadata = {
  robots: { index: false, follow: false },
  title: "Measure story limit",
};

/** Matches CardStoryBox layout for limit measurement. */
export default function MeasureLimitPage() {
  return (
    <div className="p-4" style={{ width: "calc(210mm - 11mm)" }}>
      <div
        data-measure-story-box
        className="box-border flex flex-col overflow-hidden px-[1mm] pt-1"
        style={{
          height: `${CARD_STORY_BOX_MM}mm`,
          paddingBottom: `${CARD_STORY_BOTTOM_INSET_MM}mm`,
        }}
      >
        <div data-measure-story-scroll className="min-h-0 flex-1 overflow-hidden">
          <div
            data-measure-story-inner
            className="font-serif space-y-1.5 text-left text-[13px] leading-[1.38] text-[#243833]"
          />
        </div>
      </div>
    </div>
  );
}