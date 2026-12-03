import { CardFront } from "@/components/story-card";
import { ExportPanel } from "@/components/export-panel";
import { getShowReviewNotes } from "@/lib/card-review";
import { listStories } from "@/lib/stories";

export const dynamic = "force-dynamic";

const SHEET_PX_W = (210 * 96) / 25.4;
const SHEET_PX_H = (148 * 96) / 25.4;

type Props = { searchParams: Promise<{ review?: string }> };

export default async function ExportPage({ searchParams }: Props) {
  const sp = await searchParams;
  const hideReview = sp.review === "0";
  const [stories, showReviewNotes] = await Promise.all([
    listStories(),
    hideReview ? Promise.resolve(false) : getShowReviewNotes(),
  ]);

  return (
    <div>
      <p className="text-[11px] tracking-[0.18em] text-[#6d6458] uppercase">Export</p>
      <h1 className="font-display mb-2 text-5xl text-[#1a3f36]">Print and PDF</h1>
      <p className="mb-8 max-w-2xl text-sm text-[#5e6b64]">
        Choose cards, open the print view, or download one combined PDF (one A5 landscape sheet per card).
      </p>

      {stories.length === 0 ? (
        <p className="text-[#5e6b64]">Import or add cards first.</p>
      ) : (
        <>
          <ExportPanel stories={stories.map((s) => ({ id: s.id, name: s.name }))} />
          <div
            className="export-offscreen-host pointer-events-none fixed top-0 left-0 opacity-0"
            style={{ zIndex: -1 }}
            aria-hidden
            data-export-offscreen
          >
            {stories.map((story) => (
              <div
                key={story.id}
                id={`card-export-${story.id}`}
                style={{ width: SHEET_PX_W, height: SHEET_PX_H }}
              >
                <CardFront story={story} showReviewNotes={showReviewNotes} />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}