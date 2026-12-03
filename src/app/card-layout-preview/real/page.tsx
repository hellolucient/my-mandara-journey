import { CardFront } from "@/components/story-card";
import { getStoryByIdForPreview } from "@/lib/stories";
import type { WallCardLayout } from "@/lib/card-layout";
import type { Story } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata = {
  robots: { index: false, follow: false },
  title: "Real story card preview",
};

const DEFAULT_IDS = [
  "080a0f06-1685-4084-9974-9980623a66e5",
  "9699b92c-9e0a-4c05-ade7-6eff82ff8c6c",
  "211db6fe-632b-40b6-afbf-0006c3f9dc8f",
];

export default async function RealCardPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ layout?: string; ids?: string }>;
}) {
  const sp = await searchParams;
  const layout: WallCardLayout = sp.layout?.toUpperCase() === "A" ? "A" : "B";
  const ids = (sp.ids ?? DEFAULT_IDS.join(","))
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  const stories: Story[] = [];
  for (const id of ids) {
    const story = await getStoryByIdForPreview(id);
    if (story) stories.push(story);
  }

  return (
    <div className="min-h-screen space-y-10 bg-[#e8e0d4] p-6">
      <p className="text-center text-xs tracking-[0.2em] text-[#6d6458] uppercase">
        Production stories · layout {layout} (default B) · no review chips
      </p>
      {stories.map((story) => (
        <figure
          key={`${layout}-${story.id}`}
          id={`real-${layout}-${story.id}`}
          className="mx-auto w-full max-w-[54rem]"
        >
          <figcaption
            className="mb-2 text-sm text-[#1e4038]"
            data-since-stored={story.sinceLabel}
          >
            {story.name} · {layout}
            <span className="ml-2 text-xs text-[#6d6458]">
              (since stored: {story.sinceLabel ? `"${story.sinceLabel}"` : "empty string"})
            </span>
          </figcaption>
          <div className="inline-block w-full">
            <CardFront story={story} layout={layout} showReviewNotes={false} />
          </div>
        </figure>
      ))}
    </div>
  );
}