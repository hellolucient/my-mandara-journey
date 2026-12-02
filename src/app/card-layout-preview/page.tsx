import { CardFront } from "@/components/story-card";
import { photoFromSrc, type Story, type StoryPhoto } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata = {
  robots: { index: false, follow: false },
  title: "Card layout preview",
};

function testSvg(w: number, h: number, label: string): StoryPhoto {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <rect fill="#d8e6df" width="100%" height="100%"/>
    <rect x="8" y="8" width="${w - 16}" height="${h - 16}" fill="none" stroke="#1e4038" stroke-width="2" rx="6"/>
    <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#1e4038" font-family="serif" font-size="${Math.min(w, h) / 8}">${label}</text>
  </svg>`;
  return photoFromSrc(`data:image/svg+xml,${encodeURIComponent(svg)}`);
}

const portrait = testSvg(360, 480, "Portrait");
const landscape = testSvg(520, 320, "Landscape");

function baseStory(photos: StoryPhoto[], name: string): Story {
  return {
    id: "fixture",
    managerId: "",
    name,
    role: "Therapist",
    propertyName: "Fixture Resort",
    locationLabel: "Maldives",
    placeId: "male",
    sinceLabel: "2024-01",
    pronoun: "she",
    quote: "",
    narrative: "Short fixture narrative for vertical balance checks on the Mandara wall card.",
    importFlags: [],
    narrativeIsDraft: false,
    photos,
    events: [],
    updatedAt: "",
  };
}

const fixtures: { id: string; label: string; story: Story; review?: boolean }[] = [
  { id: "one-portrait", label: "1 × portrait", story: baseStory([portrait], "One portrait") },
  {
    id: "two-portrait",
    label: "2 × portrait",
    story: baseStory([portrait, testSvg(360, 480, "Portrait B")], "Two portraits"),
  },
  {
    id: "two-landscape",
    label: "2 × landscape",
    story: baseStory([landscape, landscape], "Two landscapes"),
  },
  {
    id: "three-mix",
    label: "3 × mixed",
    story: baseStory([landscape, portrait, landscape], "Three photos"),
  },
  {
    id: "review-badges",
    label: "Review overlay",
    story: {
      ...baseStory([portrait], "Review notes"),
      quote: "Every journey is a step forward.",
      narrative: "x".repeat(600),
    },
    review: true,
  },
];

export default function CardLayoutPreviewPage() {
  return (
    <div className="min-h-screen space-y-10 bg-[#e8e0d4] p-6">
      <p className="text-center text-xs tracking-[0.2em] text-[#6d6458] uppercase">Local card layout fixtures (noindex)</p>
      {fixtures.map(({ id, label, story, review }) => (
        <figure key={id} id={id} className="mx-auto w-full max-w-[54rem]">
          <figcaption className="mb-2 text-sm text-[#1e4038]">{label}</figcaption>
          <div className="inline-block w-full">
            <CardFront story={story} showReviewNotes={Boolean(review)} />
          </div>
        </figure>
      ))}
    </div>
  );
}