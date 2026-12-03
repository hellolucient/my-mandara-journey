"use client";

import { useEffect, useState } from "react";
import type { StoryPhoto } from "@/lib/types";
import { fittedPhotoSizeMm } from "@/lib/card-photo-fit";

function clampZoom(zoom: number | undefined): number {
  const z = Number(zoom);
  if (!Number.isFinite(z)) return 1;
  return Math.min(3, Math.max(1, z));
}

function roundedFitSize(aspect: number, capW: number, capH: number): { w: number; h: number } {
  const fit = fittedPhotoSizeMm(aspect, capW, capH);
  let w = Math.max(1, Math.round(fit.widthMm));
  let h = Math.max(1, Math.round(w / aspect));
  if (h > capH) {
    h = Math.round(capH);
    w = Math.max(1, Math.round(h * aspect));
  }
  return { w, h };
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
  const { w, h } = aspect !== null ? roundedFitSize(aspect, capW, capH) : { w: capW, h: capH };

  const frameStyle = usePx
    ? { width: w, height: h, maxWidth: capW, maxHeight: capH }
    : {
        width: `${w}mm`,
        height: `${h}mm`,
        maxWidth: `${capW}mm`,
        maxHeight: `${capH}mm`,
      };

  return (
    <div
      className={`relative mx-auto box-border max-w-full shrink-0 overflow-hidden rounded-[10px] border border-[#c4b59a] shadow-[0_1px_3px_rgba(30,64,56,0.1)] ${className}`}
      style={frameStyle}
      data-card-photo-frame
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photo.src}
        alt=""
        draggable={false}
        loading="eager"
        decoding="async"
        className="absolute inset-0 block h-full w-full max-w-none object-cover"
        style={{
          objectPosition: `${x}% ${y}%`,
          transform: `scale(${zoom})`,
          transformOrigin: `${x}% ${y}%`,
        }}
      />
    </div>
  );
}