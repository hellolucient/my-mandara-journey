import { notFound } from "next/navigation";
import { StoryForm } from "@/components/story-form";
import { getShowReviewNotes } from "@/lib/card-review";
import { getStory } from "@/lib/stories";

export const dynamic = "force-dynamic";

export default async function EditStoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [story, showReviewNotes] = await Promise.all([getStory(id), getShowReviewNotes()]);
  if (!story) notFound();
  return (
    <div>
      <p className="text-[11px] tracking-[0.18em] text-[#6d6458] uppercase">Edit</p>
      <h1 className="font-display mb-4 text-5xl text-[#1a3f36]">{story.name}</h1>
      {story.importFlags.length > 0 ? (
        <div className="no-print mb-8 max-w-2xl rounded-2xl border border-[#e8c9a8] bg-[#faf3e8] px-4 py-3">
          <p className="text-sm font-medium text-[#6b3a28]">Check these before printing:</p>
          <ul className="mt-2 list-inside list-disc text-sm text-[#5e4a3a]">
            {story.importFlags.map((flag) => (
              <li key={flag}>{flag}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <StoryForm initial={story} showReviewNotes={showReviewNotes} />
    </div>
  );
}