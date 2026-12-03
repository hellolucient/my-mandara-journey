"use client";

import { useRef } from "react";
import { CardCroppedPhoto } from "@/components/card-cropped-photo";
import { B_PHOTO_MAX_MM, B_PHOTO_MAX_WIDTH_MM } from "@/lib/card-layout-b";
import type { StoryPhoto } from "@/lib/types";

/** Screen-space caps that match layout B photo column at ~1:1 sheet scale. */
const EDITOR_PHOTO_MAX_PX = { w: 168, h: 132 };

export function FramedPhoto({ photo, className = "" }: { photo: StoryPhoto; className?: string }) {
  return (
    <CardCroppedPhoto
      photo={photo}
      maxHeightMm={B_PHOTO_MAX_MM}
      maxWidthMm={B_PHOTO_MAX_WIDTH_MM}
      maxHeightPx={EDITOR_PHOTO_MAX_PX.h}
      maxWidthPx={EDITOR_PHOTO_MAX_PX.w}
      className={className}
    />
  );
}

export function PhotoEditor({
  photo,
  onChange,
  onRemove,
}: {
  photo: StoryPhoto;
  onChange: (photo: StoryPhoto) => void;
  onRemove: () => void;
}) {
  const drag = useRef<{ id: number; x: number; y: number; ox: number; oy: number } | null>(null);

  return (
    <div className="space-y-2">
      <div
        className="relative flex min-h-[12rem] cursor-grab touch-none items-center justify-center overflow-hidden rounded-2xl bg-[#e7efe6] active:cursor-grabbing"
        onPointerDown={(event) => {
          drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, ox: photo.x, oy: photo.y };
          try {
            event.currentTarget.setPointerCapture(event.pointerId);
          } catch {
            // The drag still tracks while the pointer stays over the photograph.
          }
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (!start || start.id !== event.pointerId) return;
          const rect = event.currentTarget.getBoundingClientRect();
          const dx = ((event.clientX - start.x) / rect.width) * 80;
          const dy = ((event.clientY - start.y) / rect.height) * 80;
          onChange({
            ...photo,
            x: Math.min(100, Math.max(0, start.ox - dx)),
            y: Math.min(100, Math.max(0, start.oy - dy)),
          });
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
      >
        <FramedPhoto photo={photo} className="pointer-events-none" />
        <button
          type="button"
          className="absolute top-2 right-2 z-10 rounded-full bg-[#f7f3ea]/90 px-2 py-1 text-xs text-[#1e4038]"
          onPointerDown={(event) => event.stopPropagation()}
          onClick={onRemove}
        >
          Remove
        </button>
      </div>
      <div className="flex items-center gap-3 text-xs text-[#5e6b64]">
        <label className="flex min-w-0 flex-1 items-center gap-3">
          <span className="w-10">Zoom</span>
          <input
            type="range"
            min={1}
            max={3}
            step={0.05}
            value={photo.zoom}
            onChange={(event) => onChange({ ...photo, zoom: Number(event.target.value) })}
            className="w-full accent-[#1e4038]"
          />
          <span className="w-8 tabular-nums">{photo.zoom.toFixed(2)}×</span>
        </label>
        <button
          type="button"
          className="shrink-0 underline-offset-2 hover:underline"
          onClick={() => onChange({ ...photo, x: 50, y: 32, zoom: 1 })}
        >
          Reset
        </button>
      </div>
    </div>
  );
}