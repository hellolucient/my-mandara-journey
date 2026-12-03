import Link from "next/link";
import { notFound } from "next/navigation";
import { CardDownloadActions } from "@/components/card-download-actions";
import { ManagerCardStatusBadge } from "@/components/manager-card-status-badge";
import { PrintButton } from "@/components/print-button";
import { StorySheets } from "@/components/story-card";
import { getShowReviewNotes } from "@/lib/card-review";
import { requireSpaManagerReady } from "@/lib/manager-auth";
import { isManagerPortalStory, managerCardIsComplete } from "@/lib/manager-story-validate";
import { getStoryForManager } from "@/lib/stories";

export const dynamic = "force-dynamic";

export default async function PortalCardViewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const manager = await requireSpaManagerReady();
  const [story, showReviewNotes] = await Promise.all([getStoryForManager(id, manager.id), getShowReviewNotes()]);
  if (!story || !isManagerPortalStory(story)) notFound();

  const exportEnabled = managerCardIsComplete(story);
  const blockedHint = "Fill every required field before printing or exporting.";

  return (
    <div>
      <div className="no-print mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <ManagerCardStatusBadge story={story} />
          </div>
          <h1 className="font-display text-5xl text-[#1a3f36]">{story.name.trim() || "Unnamed card"}</h1>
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
            href={`/portal/cards/${story.id}`}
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