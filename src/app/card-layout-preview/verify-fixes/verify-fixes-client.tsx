"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CardCroppedPhoto } from "@/components/card-cropped-photo";
import { ManagerStoryForm } from "@/components/manager-story-form";
import { CardFront } from "@/components/story-card";
import { MANAGER_STORY_CHAR_LIMIT } from "@/lib/manager-card-limits";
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

const TRENT_QUOTE = "Never lose hope, because hope can lead you to your dreams.";
const TRENT_GOAL = "Built my villa — listed on Airbnb.";
const PROSE_UNIT =
  "I joined Mandara in 2017 as a Spa Therapist, and today I am grateful for every lesson along the way. ";
function proseNarrative(charCount: number): string {
  let prose = "";
  while (prose.length < charCount + PROSE_UNIT.length) prose += PROSE_UNIT;
  return prose.slice(0, charCount);
}

const PARA_SENTENCE =
  "I joined Mandara in 2017 as a Spa Therapist, and today I am grateful for every lesson along the way.";
function paragraphNarrative(paragraphs: number): string {
  return Array.from({ length: paragraphs }, () => PARA_SENTENCE).join("\n\n");
}

function proseWithParagraphGaps(charCount: number): string {
  let out = "";
  while (out.length < charCount + PARA_SENTENCE.length) {
    out = out ? `${out}\n\n${PARA_SENTENCE}` : PARA_SENTENCE;
  }
  return out.slice(0, charCount);
}

const zoomStoryBase: Omit<Story, "id" | "name" | "photos"> = {
  managerId: "",
  role: "Therapist",
  propertyName: "Cinnamon Hakuraa Huraa Maldives",
  locationLabel: "Hakuraa Huraa",
  placeId: "male",
  sinceLabel: "2017-06",
  pronoun: "she",
  quote: TRENT_QUOTE,
  narrative: "Story placeholder for photo crop verification.",
  events: [managerGoalEvent(TRENT_GOAL)],
  importFlags: [MANAGER_CARD_FLAG],
  narrativeIsDraft: false,
  managerSubmitted: true,
  updatedAt: "",
};

function useQueryFlag(key: string): string | null {
  const sp = useSearchParams();
  const fromSp = sp.get(key);
  const [fromWindow, setFromWindow] = useState<string | null>(null);

  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get(key);
    setFromWindow(v);
  }, [key]);

  return fromSp ?? fromWindow;
}

function storyFromInjected(raw: NonNullable<Window["__verifyStory"]>): Story {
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
    pronoun: "she",
    quote: raw.quote,
    narrative: raw.narrative,
    photos,
    events: [managerGoalEvent(raw.goal)],
    importFlags: [MANAGER_CARD_FLAG],
    narrativeIsDraft: false,
    managerSubmitted: true,
    updatedAt: "",
  };
}

function trentPhotos(): StoryPhoto[] {
  return [photoFromPath("/fixtures/hakuraa/putri-1.jpg", 1), photoFromPath("/fixtures/hakuraa/dinda-2.jpg", 1)];
}

function storyWithProse(id: string, name: string, charCount: number): Story {
  return {
    ...zoomStoryBase,
    id,
    name,
    quote: TRENT_QUOTE,
    narrative: proseNarrative(charCount),
    photos: trentPhotos(),
  };
}

function builtInCase(caseId: string | null): Story | null {
  if (caseId === "prose-at-limit") {
    return storyWithProse("prose-at-limit", "Prose at limit", MANAGER_STORY_CHAR_LIMIT);
  }
  if (caseId === "counter-warn") {
    return storyWithProse("counter-warn", "Counter warn", MANAGER_STORY_CHAR_LIMIT - 50);
  }
  if (caseId === "counter-danger") {
    return storyWithProse("counter-danger", "Counter danger", MANAGER_STORY_CHAR_LIMIT - 25);
  }
  if (caseId === "counter-full") {
    return storyWithProse("counter-full", "Counter full", MANAGER_STORY_CHAR_LIMIT);
  }
  if (caseId === "paste-test") {
    return { ...storyWithProse("paste-test", "Paste test", 0), narrative: "" };
  }
  if (caseId === "paragraphs-blanks") {
    return {
      ...zoomStoryBase,
      id: "paragraphs-blanks",
      name: "Paragraphs + blanks",
      quote: TRENT_QUOTE,
      narrative: proseWithParagraphGaps(708),
      photos: trentPhotos(),
    };
  }
  if (caseId === "trent-frames") {
    return {
      ...zoomStoryBase,
      id: "verify-frames",
      name: "Photo frame shapes",
      quote: TRENT_QUOTE,
      narrative: proseNarrative(400),
      photos: trentPhotos(),
    };
  }
  return null;
}

function draftFromStory(story: Story) {
  return {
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
  };
}

export default function VerifyFixesClient() {
  const mode = useQueryFlag("mode");
  const zoom = useQueryFlag("zoom");
  const caseId = useQueryFlag("case");
  const [injected, setInjected] = useState<Story | null>(null);

  const builtIn = useMemo(() => builtInCase(caseId), [caseId]);

  useEffect(() => {
    const active =
      mode === "inject" || new URLSearchParams(window.location.search).get("mode") === "inject";
    if (!active) return;

    const build = () => {
      const raw = window.__verifyStory;
      if (!raw) return null;
      return storyFromInjected(raw);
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

  const cardStory = builtIn ?? injected;

  if (caseId === "frame-shapes") {
    const shapes = [
      ["portrait", "/fixtures/hakuraa/putri-1.jpg"],
      ["landscape", "/fixtures/hakuraa/dinda-2.jpg"],
      ["square", "/fixtures/hakuraa/square-1.jpg"],
    ] as const;
    return (
      <div className="flex min-h-screen flex-wrap items-start gap-10 bg-[#e8e0d4] p-10" data-verify-frame-shapes>
        {shapes.map(([label, src]) => (
          <div key={label} data-frame-shape={label} className="rounded-xl bg-[#faf6ed] p-8">
            <p className="mb-4 text-xs font-medium uppercase tracking-widest text-[#6d6458]">{label}</p>
            <CardCroppedPhoto photo={photoFromPath(src)} maxHeightPx={240} maxWidthPx={240} />
          </div>
        ))}
      </div>
    );
  }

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

  if (mode === "editor" && cardStory) {
    return (
      <div className="min-h-screen bg-[#faf6ed] p-6" data-verify-editor-shell>
        <ManagerStoryForm
          initial={draftFromStory(cardStory)}
          lockProperty
          backHref="/card-layout-preview"
          cardPathPrefix="/card-layout-preview"
        />
      </div>
    );
  }

  if ((mode === "inject" || caseId) && !cardStory) {
    return <p className="p-8 text-sm text-[#5e6b64]">Waiting for injected story…</p>;
  }

  if (cardStory) {
    return (
      <div
        className="min-h-screen bg-[#e8e0d4] p-8"
        data-verify-card
        data-verify-case={caseId ?? "inject"}
      >
        <CardFront story={cardStory} managerCard showReviewNotes={false} />
      </div>
    );
  }

  return <p className="p-8 text-sm text-[#5e6b64]">Add ?case=, ?mode=inject, ?mode=editor, or ?zoom=compare.</p>;
}