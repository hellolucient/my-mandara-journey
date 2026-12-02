import Link from "next/link";
import { PrintButton } from "@/components/print-button";
import { StorySheets } from "@/components/story-card";
import { getShowReviewNotes } from "@/lib/card-review";
import { listStories } from "@/lib/stories";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ ids?: string }> };

export default async function ExportPrintPage({ searchParams }: Props) {
  const { ids: idsParam } = await searchParams;
  const filter = idsParam
    ? new Set(
        idsParam
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      )
    : null;
  const [allStories, showReviewNotes] = await Promise.all([listStories(), getShowReviewNotes()]);
  const stories = allStories.filter((s) => !filter || filter.has(s.id));

  return (
    <div>
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] tracking-[0.18em] text-[#6d6458] uppercase">Print batch</p>
          <h1 className="font-display text-4xl text-[#1a3f36]">
            {stories.length} card{stories.length === 1 ? "" : "s"}
          </h1>
          <p className="mt-2 max-w-xl text-sm text-[#5e6b64]">
            Choose A5 landscape and turn on background graphics. Each card is one sheet.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <PrintButton label="Print all" />
          <Link
            href="/desk/export"
            className="inline-flex h-11 items-center rounded-full border border-[#d3c4ae] px-5 text-sm text-[#1e4038]"
          >
            Back
          </Link>
        </div>
      </div>
      <div className="space-y-0">
        {stories.map((story, index) => (
          <StorySheets
            key={story.id}
            story={story}
            cardId={story.id}
            printBreak={index < stories.length - 1}
            showReviewNotes={showReviewNotes}
          />
        ))}
      </div>
    </div>
  );
}