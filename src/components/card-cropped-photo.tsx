"use client";

import { useEffect, useState } from "react";
import type { StoryPhoto } from "@/lib/types";
import { fittedPhotoSizeMm } from "@/lib/card-photo-fit";

function clampZoom(zoom: number | undefined): number {
  const z = Number(zoom);
  if (!Number.isFinite(z)) return 1;
  return Math.min(3, Math.max(1, z));
}

export function CardCroppedPhoto({
  photo,
  maxHeightMm,
  maxWidthMm,
  maxHeightPx,
  maxWidthPx,
  className = "",
}: {
  photo: StoryPhoto;
  maxHeightMm?: number;
  maxWidthMm?: number;
  maxHeightPx?: number;
  maxWidthPx?: number;
  className?: string;
}) {
  const zoom = clampZoom(photo.zoom);
  const x = Number.isFinite(photo.x) ? photo.x : 50;
  const y = Number.isFinite(photo.y) ? photo.y : 32;
  const [aspect, setAspect] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (!cancelled && img.naturalWidth > 0) {
        setAspect(img.naturalWidth / img.naturalHeight);
      }
    };
    img.src = photo.src;
    return () => {
      cancelled = true;
    };
  }, [photo.src]);

  const usePx = maxHeightPx !== undefined || maxWidthPx !== undefined;
  const capW = (usePx ? maxWidthPx : maxWidthMm) ?? (usePx ? 168 : 40);
  const capH = (usePx ? maxHeightPx : maxHeightMm) ?? (usePx ? 132 : 34);
  const size =
    aspect !== null ? fittedPhotoSizeMm(aspect, capW, capH) : { widthMm: capW, heightMm: capH };

  const frameStyle = usePx
    ? {
        width: aspect !== null ? size.widthMm : undefined,
        maxWidth: capW,
        maxHeight: capH,
      }
    : {
        width: aspect !== null ? `${size.widthMm}mm` : undefined,
        maxWidth: `${capW}mm`,
        maxHeight: `${capH}mm`,
      };

  return (
    <div
      className={`mx-auto inline-block max-w-full shrink-0 overflow-hidden rounded-[10px] border border-[#c4b59a] bg-[#f7f3ea]/50 p-px shadow-[0_1px_3px_rgba(30,64,56,0.1)] ${className}`}
      style={frameStyle}
      data-card-photo-frame
    >
      <div
        className="relative w-full overflow-hidden"
        style={{
          aspectRatio: aspect !== null ? String(aspect) : undefined,
          height: aspect === null ? (usePx ? capH : `${capH}mm`) : undefined,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo.src}
          alt=""
          draggable={false}
          loading="eager"
          decoding="async"
          className="absolute inset-0 h-full w-full max-w-none object-cover"
          style={{
            objectPosition: `${x}% ${y}%`,
            transform: `scale(${zoom})`,
            transformOrigin: `${x}% ${y}%`,
          }}
        />
      </div>
    </div>
  );
}