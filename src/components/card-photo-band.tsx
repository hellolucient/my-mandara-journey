"use client";

import { useEffect, useState } from "react";
import { MandaraCloudMotif } from "@/components/mandara-cloud-motif";
import { isLandscapePhoto, probePhotoLandscape } from "@/lib/photo-aspect";
import { MAX_PHOTOS, type StoryPhoto } from "@/lib/types";

const PHOTO_MAX_H_MM = 52;
/** In-card flank columns for 2× landscape (inside ~199mm content width). */
const LANDSCAPE_PAIR_FLANK_MM = 24;

const PHOTO_BAND_ROW =
  "mt-1 flex h-[54mm] w-full max-w-full items-center justify-center gap-2 overflow-hidden px-1 py-0.5";

const PHOTO_BAND_LANDSCAPE_PAIR = `mt-1 grid h-[54mm] w-full max-w-full grid-cols-[24mm_minmax(0,1fr)_24mm] items-center gap-x-1 overflow-hidden py-0.5`;

function TightPhotoFrame({
  photo,
  onLayout,
  landscapePair = false,
}: {
  photo: StoryPhoto;
  onLayout?: (wide: boolean) => void;
  landscapePair?: boolean;
}) {
  return (
    <div
      className={
        landscapePair
          ? "flex min-h-0 min-w-0 max-w-[calc(50%-0.75mm)] flex-1 items-center justify-center overflow-hidden"
          : "inline-block max-h-full max-w-full shrink-0 overflow-hidden"
      }
    >
      <div className="inline-block max-h-full max-w-full overflow-hidden rounded-[10px] border border-[#c4b59a] bg-[#f7f3ea]/50 p-px shadow-[0_1px_3px_rgba(30,64,56,0.1)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photo.src}
        alt=""
        draggable={false}
        className="mx-auto block h-auto w-auto max-w-full object-contain"
        style={{ maxHeight: `${PHOTO_MAX_H_MM}mm` }}
        onLoad={(e) => {
          const img = e.currentTarget;
          onLayout?.(isLandscapePhoto(img.naturalWidth, img.naturalHeight));
        }}
      />
      </div>
    </div>
  );
}

function PhotoBandDecor({ side }: { side: "left" | "right" }) {
  const mirror = side === "right" ? "scale-x-[-1]" : "";
  return (
    <div className={`flex min-h-0 min-w-[18mm] flex-1 items-center justify-center px-0.5 ${mirror}`} aria-hidden>
      <MandaraCloudMotif className="h-[21mm] w-[28mm] max-w-full shrink-0" fillOpacity={0.58} />
    </div>
  );
}

function PhotoBandFlankCloud({ side }: { side: "left" | "right" }) {
  const mirror = side === "right" ? "scale-x-[-1]" : "";
  return (
    <div className={`flex h-full w-full items-end justify-center overflow-hidden pb-0.5 ${mirror}`} aria-hidden>
      <MandaraCloudMotif
        className="h-[22mm] w-[28mm] max-w-full shrink-0"
        fillOpacity={0.62}
      />
    </div>
  );
}

export function CardPhotoBand({ photos }: { photos: StoryPhoto[] }) {
  const shown = photos.slice(0, MAX_PHOTOS);
  const photoKey = shown.map((p) => p.src).join("|");
  const [layoutWide, setLayoutWide] = useState<boolean[]>([]);

  const bothLandscapePair =
    shown.length === 2 && layoutWide.length >= 2 && layoutWide[0] === true && layoutWide[1] === true;

  useEffect(() => {
    if (!photoKey) return;
    const srcs = photoKey.split("|");
    let cancelled = false;
    setLayoutWide([]);
    void Promise.all(srcs.map((src) => probePhotoLandscape(src))).then((flags) => {
      if (!cancelled) setLayoutWide(flags);
    });
    return () => {
      cancelled = true;
    };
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
        <div
          className={PHOTO_BAND_LANDSCAPE_PAIR}
          data-photo-band="wide-landscape-pair"
          style={{
            gridTemplateColumns: `${LANDSCAPE_PAIR_FLANK_MM}mm minmax(0, 1fr) ${LANDSCAPE_PAIR_FLANK_MM}mm`,
          }}
        >
          <PhotoBandFlankCloud side="left" />
          <div className="flex min-w-0 items-center justify-center gap-1.5 overflow-hidden px-0.5">
            {shown.map((photo, index) => (
              <TightPhotoFrame
                key={index}
                photo={photo}
                landscapePair
                onLayout={(wide) => setLayoutAt(index, wide)}
              />
            ))}
          </div>
          <PhotoBandFlankCloud side="right" />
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