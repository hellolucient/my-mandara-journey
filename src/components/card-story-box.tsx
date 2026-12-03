import { paragraphsFromNarrative } from "@/lib/card-narrative";
import { normalizeNarrativeText } from "@/lib/narrative-normalize";
import type { WallCardLayout } from "@/lib/card-layout";

export function CardStoryBox({
  narrative,
  heightMm,
  bottomInsetMm,
  charLimit,
  layout = "B",
}: {
  narrative: string;
  heightMm: number;
  bottomInsetMm: number;
  /** When omitted, story renders in full (fit is enforced in the editor, not by trimming). */
  charLimit?: number;
  layout?: WallCardLayout;
}) {
  const paragraphs = paragraphsFromNarrative(normalizeNarrativeText(narrative), charLimit);

  return (
    <div
      className="card-story-box shrink-0 px-[1mm] pt-1"
      data-card-story-box
      data-card-layout={layout}
      style={{
        height: `${heightMm}mm`,
        paddingBottom: `${bottomInsetMm}mm`,
      }}
    >
      <div className="card-story-box__scroll">
        <div
          className="font-serif space-y-1.5 text-left text-[13px] leading-[1.38] break-words text-[#243833] [overflow-wrap:anywhere]"
          data-card-narrative
        >
          {paragraphs.length === 0 ? null : paragraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      </div>
    </div>
  );
}