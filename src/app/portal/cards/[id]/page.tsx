import { notFound } from "next/navigation";
import { ManagerStoryForm } from "@/components/manager-story-form";
import { savePortalManagerStory } from "@/lib/portal-actions";
import { requireSpaManagerReady } from "@/lib/manager-auth";
import { isManagerPortalStory } from "@/lib/manager-story-validate";
import { getStoryForManager } from "@/lib/stories";

export const dynamic = "force-dynamic";

export default async function PortalEditCardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const manager = await requireSpaManagerReady();
  const story = await getStoryForManager(id, manager.id);
  if (!story || !isManagerPortalStory(story)) notFound();

  return (
    <div>
      <h1 className="font-display text-5xl text-[#1a3f36]">{story.name.trim() || "Unnamed card"}</h1>
      <div className="mt-8">
        <ManagerStoryForm
          saveAction={savePortalManagerStory}
          lockProperty
          backHref="/portal/cards"
          cardPathPrefix="/portal/cards"
          initial={{
            id: story.id,
            name: story.name,
            role: story.role,
            propertyName: story.propertyName,
            locationLabel: story.locationLabel,
            placeId: story.placeId,
            sinceLabel: story.sinceLabel,
            pronoun: story.pronoun,
            quote: story.quote,
            narrative: story.narrative,
            photos: story.photos,
            events: story.events,
            importFlags: story.importFlags,
            managerSubmitted: story.managerSubmitted,
          }}
        />
      </div>
    </div>
  );
}