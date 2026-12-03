import {
  A_STORY_BOTTOM_INSET_MM,
  aStoryBoxHeightMm,
  A_MEASURE_BAND_FOR_LIMIT,
} from "@/lib/card-layout-a";
import {
  B_IDENTITY_BLOCK_MM,
  B_IDENTITY_BLOCK_MM_MANAGER_GOAL,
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
  searchParams: Promise<{ layout?: string; manager?: string }>;
}) {
  const sp = await searchParams;
  const layoutB = sp.layout?.toUpperCase() === "B";
  const managerGoal = sp.manager === "1" || sp.manager?.toLowerCase() === "goal";
  const identityMm = layoutB && managerGoal ? B_IDENTITY_BLOCK_MM_MANAGER_GOAL : B_IDENTITY_BLOCK_MM;
  const heightMm = layoutB ? bStoryBoxHeightMm(0, identityMm) : aStoryBoxHeightMm(A_MEASURE_BAND_FOR_LIMIT);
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
            className="card-story-box font-serif space-y-1.5 text-left text-[13px] leading-[1.38] break-words text-[#243833] [overflow-wrap:anywhere]"
          />
        </div>
      </div>
    </div>
  );
}