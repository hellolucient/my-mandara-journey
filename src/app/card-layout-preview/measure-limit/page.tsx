import {
  A_STORY_BOTTOM_INSET_MM,
  aStoryBoxHeightMm,
  A_MEASURE_BAND_FOR_LIMIT,
} from "@/lib/card-layout-a";
import {
  B_STORY_BOTTOM_INSET_MM,
  bStoryBoxHeightMm,
} from "@/lib/card-layout-b";

export const metadata = {
  robots: { index: false, follow: false },
  title: "Measure story limit",
};

export default async function MeasureLimitPage({
  searchParams,
}: {
  searchParams: Promise<{ layout?: string }>;
}) {
  const sp = await searchParams;
  const layoutB = sp.layout?.toUpperCase() === "B";
  const heightMm = layoutB ? bStoryBoxHeightMm() : aStoryBoxHeightMm(A_MEASURE_BAND_FOR_LIMIT);
  const bottomMm = layoutB ? B_STORY_BOTTOM_INSET_MM : A_STORY_BOTTOM_INSET_MM;

  return (
    <div className="p-4" style={{ width: layoutB ? "calc(210mm - 11mm - 46mm)" : "calc(210mm - 11mm)" }}>
      <div
        data-measure-story-box
        data-measure-layout={layoutB ? "B" : "A"}
        className="card-story-box px-[1mm] pt-1"
        style={{
          height: `${heightMm}mm`,
          paddingBottom: `${bottomMm}mm`,
        }}
      >
        <div data-measure-story-scroll className="card-story-box__scroll">
          <div
            data-measure-story-inner
            className="font-serif space-y-1.5 text-left text-[13px] leading-[1.38] text-[#243833]"
          />
        </div>
      </div>
    </div>
  );
}