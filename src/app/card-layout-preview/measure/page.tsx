import { CardFront } from "@/components/story-card";
import { sampleStory } from "@/lib/sample-story";
import { photoFromSrc, type Story, type StoryPhoto } from "@/lib/types";

export const dynamic = "force-dynamic";

function portrait(): StoryPhoto {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="480"><rect fill="#d8e6df" width="100%" height="100%"/></svg>`;
  return photoFromSrc(`data:image/svg+xml,${encodeURIComponent(svg)}`);
}

function loremSentences(targetChars: number): string {
  const sentence =
    "She trained in Bali and moved to the Maldives to grow with Mandara and support her family back home.";
  let out = "";
  while (out.length < targetChars) {
    out += (out ? " " : "") + sentence;
  }
  return out.slice(0, targetChars).trim();
}

export default async function MeasurePage({
  searchParams,
}: {
  searchParams: Promise<{ len?: string }>;
}) {
  const len = Math.max(0, Number((await searchParams).len ?? "800"));
  const story: Story = {
    ...sampleStory,
    id: "measure",
    photos: [portrait(), portrait()],
    quote: sampleStory.quote,
    events: sampleStory.events,
    narrative: len > 0 ? loremSentences(len) : sampleStory.narrative,
  };

  return (
    <div className="bg-[#e8e0d4] p-4">
      <div id="measure-fit">
        <CardFront story={story} showReviewNotes narrativeCharLimit={1_000_000} />
      </div>
    </div>
  );
}