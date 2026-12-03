import Link from "next/link";
import { notFound } from "next/navigation";
import { CardDownloadActions } from "@/components/card-download-actions";
import { ManagerCardStatusBadge } from "@/components/manager-card-status-badge";
import { PrintButton } from "@/components/print-button";
import { StorySheets } from "@/components/story-card";
import { managerCardIsComplete, isManagerPortalStory } from "@/lib/manager-story-validate";
import { getShowReviewNotes } from "@/lib/card-review";
import { getStory } from "@/lib/stories";

export const dynamic = "force-dynamic";

export default async function ManagerCardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [story, showReviewNotes] = await Promise.all([getStory(id), getShowReviewNotes()]);
  if (!story || !isManagerPortalStory(story)) notFound();

  const exportEnabled = managerCardIsComplete(story);
  const blockedHint = "Fill every required field before printing or exporting.";

  return (
    <div>
      <div className="no-print mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <p className="text-[11px] tracking-[0.18em] text-[#6d6458] uppercase">Manager A5 card</p>
            <ManagerCardStatusBadge story={story} />
          </div>
          <h1 className="font-display text-5xl text-[#1a3f36]">{story.name.trim() || "Unnamed card"}</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#5e6b64]">
            Print and download are available only when the card is complete.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <PrintButton disabled={!exportEnabled} hint={!exportEnabled ? blockedHint : undefined} />
          <CardDownloadActions
            storyId={story.id}
            fileName={story.name}
            exportEnabled={exportEnabled}
            exportBlockedHint={blockedHint}
          />
          <Link
            href={`/desk/manager/${story.id}`}
            className="inline-flex h-11 items-center rounded-full border border-[#d3c4ae] px-5 text-sm text-[#1e4038]"
          >
            Edit
          </Link>
        </div>
      </div>
      <StorySheets story={story} cardId={story.id} showReviewNotes={showReviewNotes} managerCard />
    </div>
  );
}