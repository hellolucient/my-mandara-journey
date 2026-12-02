import { CardFront } from "@/components/story-card";
import { listStoriesForPreview } from "@/lib/stories";

export const dynamic = "force-dynamic";

export const metadata = {
  robots: { index: false, follow: false },
  title: "Export all cards (capture)",
};

const SHEET_PX_W = (210 * 96) / 25.4;
const SHEET_PX_H = (148 * 96) / 25.4;

/** Noindex batch capture surface (production PDF script); review chips off. */
export default async function ExportAllPreviewPage() {
  const stories = await listStoriesForPreview();

  return (
    <div className="min-h-screen bg-[#e8e0d4] p-4">
      <p className="text-center text-xs tracking-[0.2em] text-[#6d6458] uppercase">
        Capture · {stories.length} cards · layout B · no review
      </p>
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
            data-card-capture-name={story.name}
            style={{ width: SHEET_PX_W, height: SHEET_PX_H }}
          >
            <CardFront story={story} showReviewNotes={false} />
          </div>
        ))}
      </div>
    </div>
  );
}