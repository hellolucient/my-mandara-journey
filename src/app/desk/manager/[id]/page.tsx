import { notFound } from "next/navigation";
import { ManagerStoryForm } from "@/components/manager-story-form";
import { isManagerPortalStory } from "@/lib/manager-story-validate";
import { getStory } from "@/lib/stories";

export const dynamic = "force-dynamic";

export default async function ManagerEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const story = await getStory(id);
  if (!story || !isManagerPortalStory(story)) notFound();

  return (
    <div>
      <p className="text-[11px] tracking-[0.18em] text-[#6d6458] uppercase">Manager card (preview)</p>
      <h1 className="font-display text-5xl text-[#1a3f36]">{story.name.trim() || "Unnamed card"}</h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#5e6b64]">
        Save anytime as a draft. Export and print unlock when every required field is filled.
      </p>
      <div className="mt-8">
        <ManagerStoryForm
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