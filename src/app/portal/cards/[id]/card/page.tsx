import { notFound } from "next/navigation";
import { ManagerCardStatusBadge } from "@/components/manager-card-status-badge";
import { PortalCardExportControls } from "@/components/portal-card-export-controls";
import { StorySheets } from "@/components/story-card";
import { requireSpaManagerReady } from "@/lib/manager-auth";
import { isManagerPortalStory, managerCardIsComplete } from "@/lib/manager-story-validate";
import { getStoryForManager } from "@/lib/stories";

export const dynamic = "force-dynamic";

export default async function PortalCardViewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const manager = await requireSpaManagerReady();
  const story = await getStoryForManager(id, manager.id);
  if (!story || !isManagerPortalStory(story)) notFound();

  const fieldsComplete = managerCardIsComplete(story);

  return (
    <div>
      <div className="no-print mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <ManagerCardStatusBadge story={story} />
          </div>
          <h1 className="font-display text-5xl text-[#1a3f36]">{story.name.trim() || "Unnamed card"}</h1>
        </div>
        <PortalCardExportControls
          storyId={story.id}
          storyName={story.name}
          fieldsComplete={fieldsComplete}
          editHref={`/portal/cards/${story.id}`}
        />
      </div>
      <StorySheets story={story} cardId={story.id} showReviewNotes={false} managerCard />
    </div>
  );
}