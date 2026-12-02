import { CARD_STORY_BOX_MM } from "@/lib/card-constants";

export const metadata = {
  robots: { index: false, follow: false },
  title: "Measure story limit",
};

/** Hidden measure surface matching CardStoryBox typography (no timeline). */
export default function MeasureLimitPage() {
  return (
    <div className="p-4" style={{ width: "calc(210mm - 11mm)" }}>
      <div
        data-measure-story-box
        className="box-border overflow-hidden px-[1mm] pt-1 pb-[4.5mm]"
        style={{ height: `${CARD_STORY_BOX_MM}mm`, width: "100%" }}
      >
        <div
          data-measure-story-inner
          className="font-serif space-y-1.5 text-left text-[13px] leading-[1.38] text-[#243833]"
        />
      </div>
    </div>
  );
}