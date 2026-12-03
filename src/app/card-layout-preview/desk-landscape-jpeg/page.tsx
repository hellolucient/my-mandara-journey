"use client";

import { useEffect, useState } from "react";
import { CardFront } from "@/components/story-card";
import { SheetScaler } from "@/components/sheet-scaler";
import { photoFromSrc, type Story, type StoryPhoto } from "@/lib/types";

function landscapeJpegDataUrl(): string {
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 1200;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.fillStyle = "#c5d9d0";
  ctx.fillRect(0, 0, 1600, 1200);
  ctx.strokeStyle = "#1e4038";
  ctx.lineWidth = 6;
  ctx.strokeRect(36, 36, 1528, 1128);
  ctx.fillStyle = "#1e4038";
  ctx.font = "600 52px Georgia, serif";
  ctx.fillText("Landscape · 4:3 · 1600×1200", 72, 120);
  ctx.font = "400 36px Georgia, serif";
  ctx.fillText("Desk preview verification JPEG", 72, 180);
  return canvas.toDataURL("image/jpeg", 0.9);
}

function dindaStyleStory(photos: StoryPhoto[]): Story {
  return {
    id: "desk-jpeg-fixture",
    managerId: "",
    name: "Kadek Dinda",
    role: "Therapist",
    propertyName: "Fixture Resort",
    locationLabel: "Maldives",
    placeId: "male",
    sinceLabel: "2024-01",
    pronoun: "she",
    quote: "Every step with Mandara matters.",
    narrative:
      "She began with Mandara in Bali, grew with the team in Malé, and supported her family at home. ".repeat(18).slice(0, 1262),
    importFlags: [],
    narrativeIsDraft: false,
    photos,
    events: [],
    updatedAt: "",
  };
}

export default function DeskLandscapeJpegPreviewPage() {
  const [story, setStory] = useState<Story | null>(null);

  useEffect(() => {
    const src = landscapeJpegDataUrl();
    const photo = photoFromSrc(src);
    setStory(dindaStyleStory([photo, { ...photo, src }]));
  }, []);

  return (
    <div id="desk-landscape-jpeg" className="min-h-screen bg-[#e8e0d4] p-6">
      <p className="mb-4 text-center text-xs tracking-[0.2em] text-[#6d6458] uppercase">
        Desk scaler · 2× landscape JPEG (1600×1200) · flank clouds in frame
      </p>
      <div className="mx-auto w-full max-w-[54rem]">
        {story ? (
          <SheetScaler>
            <CardFront story={story} showReviewNotes />
          </SheetScaler>
        ) : (
          <p className="text-center text-sm text-[#6d6458]">Preparing JPEG fixture…</p>
        )}
      </div>
    </div>
  );
}