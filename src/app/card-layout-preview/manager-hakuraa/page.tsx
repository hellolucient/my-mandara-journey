import { readFile } from "node:fs/promises";
import path from "node:path";
import { CardFront } from "@/components/story-card";
import { managerGoalEvent } from "@/lib/manager-goal";
import { MANAGER_CARD_FLAG } from "@/lib/manager-story-validate";
import type { Story } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ManagerHakuraaFixturePage() {
  const raw = await readFile(
    path.join(process.cwd(), "src/fixtures/hakuraa-manager-card-text.json"),
    "utf8",
  );
  const { dinda } = JSON.parse(raw) as {
    dinda: {
      name: string;
      quote: string;
      goal: string;
      narrative: string;
      photos: { src?: string }[] | string[];
    };
  };

  const photos = (dinda.photos as string[]).map((src) => ({
    src: src.startsWith("/") ? src : `/${src}`,
    x: 50,
    y: 32,
    zoom: 1,
  }));

  const story: Story = {
    id: "fixture-manager",
    managerId: "fixture",
    name: "Complete preview",
    role: "Therapist",
    propertyName: "Cinnamon Hakuraa Huraa Maldives",
    locationLabel: "Hakuraa Huraa",
    placeId: "male",
    sinceLabel: "2017-06",
    pronoun: "she",
    quote: dinda.quote,
    narrative: dinda.narrative,
    photos: photos.length >= 2 ? [photos[0], photos[1]] : photos,
    events: [managerGoalEvent(dinda.goal)],
    importFlags: [MANAGER_CARD_FLAG],
    narrativeIsDraft: false,
    managerSubmitted: true,
    updatedAt: "",
  };

  return (
    <div className="min-h-screen space-y-8 bg-[#e8e0d4] p-6">
      <p className="text-center text-xs tracking-[0.2em] text-[#6d6458] uppercase">
        Manager complete card · Hakuraa fixture · layout B · no review
      </p>
      <div className="mx-auto w-full max-w-[54rem]">
        <CardFront story={story} showReviewNotes={false} managerCard layout="B" />
      </div>
    </div>
  );
}