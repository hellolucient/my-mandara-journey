import { ManagerStoryForm } from "@/components/manager-story-form";

export const dynamic = "force-dynamic";

export default function ManagerNewPage() {
  return (
    <div>
      <p className="text-[11px] tracking-[0.18em] text-[#6d6458] uppercase">Manager card (preview)</p>
      <h1 className="font-display text-5xl text-[#1a3f36]">New card</h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#5e6b64]">
        Save anytime as a draft. Export and print unlock when every required field is filled.
      </p>
      <div className="mt-8">
        <ManagerStoryForm
          initial={{
            name: "",
            role: "Therapist",
            propertyName: "",
            locationLabel: "",
            placeId: "",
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