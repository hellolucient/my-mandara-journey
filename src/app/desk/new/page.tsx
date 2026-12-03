import { StoryForm } from "@/components/story-form";
import { getShowReviewNotes } from "@/lib/card-review";

export const dynamic = "force-dynamic";

export default async function NewStoryPage() {
  const showReviewNotes = await getShowReviewNotes();
  return (
    <div>
      <p className="text-[11px] tracking-[0.18em] text-[#6d6458] uppercase">New story card</p>
      <h1 className="font-display mb-8 text-5xl text-[#1a3f36]">Add someone</h1>
      <StoryForm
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
          importFlags: [],
          narrativeIsDraft: false,
        }}
        showReviewNotes={showReviewNotes}
      />
    </div>
  );
}