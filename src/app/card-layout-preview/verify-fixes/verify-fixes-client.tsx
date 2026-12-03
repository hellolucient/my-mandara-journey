"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CardFront } from "@/components/story-card";
import { managerGoalEvent } from "@/lib/manager-goal";
import { MANAGER_CARD_FLAG } from "@/lib/manager-story-validate";
import type { Story, StoryPhoto } from "@/lib/types";

declare global {
  interface Window {
    __verifyStory?: {
      name?: string;
      quote: string;
      goal: string;
      narrative: string;
      photos: string[];
      zoomA?: number;
      zoomB?: number;
    };
  }
}

function photoFromPath(src: string, zoom = 1): StoryPhoto {
  return { src, x: 50, y: 32, zoom };
}

const zoomStoryBase: Omit<Story, "id" | "name" | "photos"> = {
  managerId: "",
  role: "Therapist",
  propertyName: "Cinnamon Hakuraa Huraa Maldives",
  locationLabel: "Hakuraa Huraa",
  placeId: "male",
  sinceLabel: "2017-06",
  pronoun: "she",
  quote: "Never lose hope, because hope can lead you to your dreams.",
  narrative: "Story placeholder for photo crop verification.",
  events: [managerGoalEvent("Built my villa — listed on Airbnb.")],
  importFlags: [MANAGER_CARD_FLAG],
  narrativeIsDraft: false,
  managerSubmitted: true,
  updatedAt: "",
};

export default function VerifyFixesClient() {
  const sp = useSearchParams();
  const mode = sp.get("mode");
  const zoom = sp.get("zoom");
  const [injected, setInjected] = useState<Story | null>(null);

  useEffect(() => {
    if (mode !== "inject") return;

    const build = () => {
      const raw = window.__verifyStory;
      if (!raw) return null;
      const photos: StoryPhoto[] = raw.photos.map((src, i) =>
        photoFromPath(src.startsWith("/") ? src : `/${src}`, i === 0 ? raw.zoomA ?? 1 : raw.zoomB ?? 1),
      );
      return {
        id: "verify",
        managerId: "",
        name: raw.name ?? "Verify fixes",
        role: "Therapist",
        propertyName: "Cinnamon Hakuraa Huraa Maldives",
        locationLabel: "Hakuraa Huraa",
        placeId: "male",
        sinceLabel: "2017-06",
        pronoun: "she" as const,
        quote: raw.quote,
        narrative: raw.narrative,
        photos,
        events: [managerGoalEvent(raw.goal)],
        importFlags: [MANAGER_CARD_FLAG],
        narrativeIsDraft: false,
        managerSubmitted: true,
        updatedAt: "",
      };
    };

    const first = build();
    if (first) {
      setInjected(first);
      return;
    }

    const timer = window.setInterval(() => {
      const story = build();
      if (story) {
        setInjected(story);
        window.clearInterval(timer);
      }
    }, 50);
    return () => window.clearInterval(timer);
  }, [mode]);

  const zoomCompare = useMemo(() => {
    if (zoom !== "compare") return null;
    const src = "/fixtures/hakuraa/dinda-1.jpg";
    return {
      one: photoFromPath(src, 1),
      mid: photoFromPath(src, 1.5),
    };
  }, [zoom]);

  if (zoomCompare) {
    return (
      <div className="flex min-h-screen items-center gap-8 bg-[#e8e0d4] p-8">
        <div data-zoom-1 className="rounded-xl bg-[#f4efe4] p-4">
          <p className="mb-2 text-xs uppercase tracking-widest text-[#6d6458]">Zoom 1×</p>
          <CardFront
            story={{ ...zoomStoryBase, id: "z1", name: "Zoom 1×", photos: [zoomCompare.one] }}
            managerCard
            showReviewNotes={false}
          />
        </div>
        <div data-zoom-15 className="rounded-xl bg-[#f4efe4] p-4">
          <p className="mb-2 text-xs uppercase tracking-widest text-[#6d6458]">Zoom 1.5×</p>
          <CardFront
            story={{ ...zoomStoryBase, id: "z15", name: "Zoom 1.5×", photos: [zoomCompare.mid] }}
            managerCard
            showReviewNotes={false}
          />
        </div>
      </div>
    );
  }

  if (!injected) {
    return <p className="p-8 text-sm text-[#5e6b64]">Waiting for injected story…</p>;
  }

  return (
    <div className="min-h-screen bg-[#e8e0d4] p-8">
      <CardFront story={injected} managerCard showReviewNotes={false} />
    </div>
  );
}