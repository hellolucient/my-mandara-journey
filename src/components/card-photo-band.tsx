"use client";

import { useEffect, useState } from "react";
import {
  A_PHOTO_BAND_PORTRAIT_MM,
  A_PHOTO_BAND_WIDE_MM,
  A_PHOTO_FLANK_MM,
  type APhotoBandPreset,
} from "@/lib/card-layout-a";
import { CardCroppedPhoto } from "@/components/card-cropped-photo";
import { MANDARA_CLOUD_ASPECT, MANDARA_CLOUD_IMAGE } from "@/lib/card-constants";
import { aPhotoBandPresetFromFlags, probePhotoLandscape } from "@/lib/photo-band-preset";
import { MAX_PHOTOS, type StoryPhoto } from "@/lib/types";

function CloudSlot() {
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden" aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={MANDARA_CLOUD_IMAGE}
        alt=""
        draggable={false}
        className="block h-full max-h-full w-full object-contain object-center"
        style={{ aspectRatio: String(MANDARA_CLOUD_ASPECT) }}
      />
    </div>
  );
}

function PhotoFrame({ photo, maxHeightMm, maxWidthMm }: { photo: StoryPhoto; maxHeightMm: number; maxWidthMm: number }) {
  return <CardCroppedPhoto photo={photo} maxHeightMm={maxHeightMm} maxWidthMm={maxWidthMm} />;
}

export function CardPhotoBand({
  photos,
  preset: presetProp,
  onPreset,
}: {
  photos: StoryPhoto[];
  preset?: APhotoBandPreset;
  onPreset?: (preset: APhotoBandPreset) => void;
}) {
  const shown = photos.slice(0, MAX_PHOTOS);
  const photoKey = shown.map((p) => p.src).join("|");
  const [landscapeFlags, setLandscapeFlags] = useState<boolean[]>([]);

  useEffect(() => {
    if (!photoKey) return;
    const srcs = photoKey.split("|");
    let cancelled = false;
    setLandscapeFlags([]);
    void Promise.all(srcs.map((src) => probePhotoLandscape(src))).then((flags) => {
      if (!cancelled) setLandscapeFlags(flags);
    });
    return () => {
      cancelled = true;
    };
  }, [photoKey]);

  const derived = aPhotoBandPresetFromFlags(shown.length, landscapeFlags);
  const preset = presetProp ?? derived;
  const bandMm = preset === "wide" ? A_PHOTO_BAND_WIDE_MM : A_PHOTO_BAND_PORTRAIT_MM;
  const photoMaxMm = preset === "wide" ? 50 : 34;
  const centerWidthMm = 210 - 11 - A_PHOTO_FLANK_MM * 2 - 2;

  useEffect(() => {
    onPreset?.(preset);
  }, [preset, onPreset]);

  return (
    <div
      className="grid w-full shrink-0 items-stretch gap-x-0.5 overflow-hidden py-0.5"
      data-photo-band="fixed"
      data-photo-band-preset={preset}
      style={{
        height: `${bandMm}mm`,
        gridTemplateColumns: `${A_PHOTO_FLANK_MM}mm minmax(0, 1fr) ${A_PHOTO_FLANK_MM}mm`,
      }}
    >
      <CloudSlot />
      <div className="flex min-h-0 min-w-0 items-center justify-center overflow-hidden px-0.5">
        {shown.length === 0 ? null : shown.length === 1 ? (
          <PhotoFrame photo={shown[0]} maxHeightMm={photoMaxMm} maxWidthMm={centerWidthMm} />
        ) : shown.length === 2 ? (
          <div className="flex w-full min-w-0 items-center justify-center gap-1.5">
            {shown.map((photo, index) => (
              <div key={index} className="flex min-w-0 max-w-[calc(50%-0.5mm)] flex-1 justify-center">
                <PhotoFrame photo={photo} maxHeightMm={photoMaxMm} maxWidthMm={centerWidthMm / 2 - 1} />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid w-full min-w-0 grid-cols-3 items-center justify-items-center gap-1">
            {shown.map((photo, index) => (
              <PhotoFrame key={index} photo={photo} maxHeightMm={photoMaxMm} maxWidthMm={centerWidthMm / 3 - 1} />
            ))}
          </div>
        )}
      </div>
      <CloudSlot />
    </div>
  );
}