"use client";

import { useEffect, useState } from "react";
import { MandaraCloudMotif } from "@/components/mandara-cloud-motif";
import { MAX_PHOTOS, type StoryPhoto } from "@/lib/types";

const PHOTO_MAX_H_MM = 52;

const PHOTO_BAND_ROW =
  "mt-1 flex h-[54mm] w-full items-center justify-center gap-2 px-1 py-0.5";

function TightPhotoFrame({
  photo,
  onLayout,
}: {
  photo: StoryPhoto;
  onLayout?: (wide: boolean) => void;
}) {
  return (
    <div className="inline-block max-h-full max-w-full shrink-0 overflow-hidden rounded-[10px] border border-[#c4b59a] bg-[#f7f3ea]/50 p-px shadow-[0_1px_3px_rgba(30,64,56,0.1)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photo.src}
        alt=""
        draggable={false}
        className="block h-auto w-auto max-w-full object-contain"
        style={{ maxHeight: `${PHOTO_MAX_H_MM}mm` }}
        onLoad={(e) => {
          const img = e.currentTarget;
          onLayout?.(img.naturalWidth > img.naturalHeight * 1.05);
        }}
      />
    </div>
  );
}

function PhotoBandDecor({ side }: { side: "left" | "right" }) {
  const mirror = side === "right" ? "scale-x-[-1]" : "";
  return (
    <div className={`flex min-h-0 flex-1 items-center justify-center px-0.5 ${mirror}`} aria-hidden>
      <MandaraCloudMotif className="h-[21mm] w-[28mm] max-w-[32%]" fillOpacity={0.58} />
    </div>
  );
}

export function CardCornerClouds({ strength = "normal" }: { strength?: "normal" | "strong" }) {
  const strong = strength === "strong";
  return (
    <>
      <MandaraCloudMotif
        className={`pointer-events-none absolute bottom-[4.5mm] left-[5mm] ${strong ? "h-[11mm] w-[15mm]" : "h-[9mm] w-[12mm]"}`}
        fillOpacity={strong ? 0.62 : 0.38}
      />
      <MandaraCloudMotif
        className={`pointer-events-none absolute right-[5.5mm] bottom-[6mm] ${strong ? "h-[9mm] w-[12mm]" : "h-[7mm] w-[9.5mm]"}`}
        fillOpacity={strong ? 0.52 : 0.32}
      />
    </>
  );
}

export function CardPhotoBand({
  photos,
  onCornerStrength,
}: {
  photos: StoryPhoto[];
  onCornerStrength?: (strength: "normal" | "strong") => void;
}) {
  const shown = photos.slice(0, MAX_PHOTOS);
  const photoKey = shown.map((p) => p.src).join("|");
  const [layoutWide, setLayoutWide] = useState<boolean[]>([]);

  const bothLandscapePair =
    shown.length === 2 && layoutWide.length >= 2 && layoutWide[0] === true && layoutWide[1] === true;

  useEffect(() => {
    if (shown.length === 0) {
      onCornerStrength?.("normal");
      return;
    }
    const wideRow = shown.length === 3 || bothLandscapePair;
    onCornerStrength?.(wideRow ? "strong" : "normal");
  }, [bothLandscapePair, onCornerStrength, shown.length]);

  useEffect(() => {
    setLayoutWide([]);
  }, [photoKey]);

  if (shown.length === 0) return null;

  const setLayoutAt = (index: number, wide: boolean) => {
    setLayoutWide((prev) => {
      const next = [...prev];
      next[index] = wide;
      return next;
    });
  };

  if (shown.length === 1) {
    return (
      <div className={PHOTO_BAND_ROW}>
        <PhotoBandDecor side="left" />
        <TightPhotoFrame photo={shown[0]} onLayout={(wide) => setLayoutAt(0, wide)} />
        <PhotoBandDecor side="right" />
      </div>
    );
  }

  if (shown.length === 2) {
    if (bothLandscapePair) {
      return (
        <div className={PHOTO_BAND_ROW}>
          {shown.map((photo, index) => (
            <TightPhotoFrame key={index} photo={photo} onLayout={(wide) => setLayoutAt(index, wide)} />
          ))}
        </div>
      );
    }
    return (
      <div className={PHOTO_BAND_ROW}>
        <PhotoBandDecor side="left" />
        <div className="flex shrink-0 items-center justify-center gap-2">
          {shown.map((photo, index) => (
            <TightPhotoFrame key={index} photo={photo} onLayout={(wide) => setLayoutAt(index, wide)} />
          ))}
        </div>
        <PhotoBandDecor side="right" />
      </div>
    );
  }

  return (
    <div className="mt-1 grid h-[54mm] w-full grid-cols-3 items-center gap-2 px-1 py-0.5">
      {shown.map((photo, index) => (
        <div key={index} className="flex h-full items-center justify-center">
          <TightPhotoFrame photo={photo} />
        </div>
      ))}
    </div>
  );
}