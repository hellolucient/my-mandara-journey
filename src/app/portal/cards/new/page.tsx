import { ManagerStoryForm } from "@/components/manager-story-form";
import { savePortalManagerStory } from "@/lib/portal-actions";
import { requireSpaManagerReady } from "@/lib/manager-auth";
import { resortByName } from "@/lib/resorts";

export const dynamic = "force-dynamic";

export default async function PortalNewCardPage() {
  const manager = await requireSpaManagerReady();
  const resort = resortByName(manager.propertyName);

  return (
    <div>
      <h1 className="font-display text-5xl text-[#1a3f36]">New card</h1>
      <p className="mt-2 max-w-xl text-sm text-[#5e6b64]">
        Cards are for <strong>{manager.propertyName}</strong> only. Save drafts anytime; export unlocks when every required field is filled.
      </p>
      <div className="mt-8">
        <ManagerStoryForm
          saveAction={savePortalManagerStory}
          lockProperty
          backHref="/portal/cards"
          cardPathPrefix="/portal/cards"
          initial={{
            name: "",
            role: "Therapist",
            propertyName: manager.propertyName,
            locationLabel: resort?.location ?? "",
            placeId: resort?.placeId ?? "",
            sinceLabel: "",
            pronoun: "she",
            quote: "",
            narrative: "",
            photos: [],
            events: [],
          }}
        />
      </div>
    </div>
  );
}