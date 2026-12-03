import { MAX_PHOTOS } from "@/lib/types";
import type { APhotoBandPreset } from "@/lib/card-layout-a";

export function isLandscapePhoto(width: number, height: number): boolean {
  if (width <= 0 || height <= 0) return false;
  return width > height * 1.05;
}

export function probePhotoLandscape(src: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(isLandscapePhoto(img.naturalWidth, img.naturalHeight));
    img.onerror = () => resolve(false);
    img.src = src;
  });
}

/** Wide band for 3 photos or 2× landscape; portrait band for 1–2 portrait-led rows. */
export function aPhotoBandPresetFromFlags(photoCount: number, landscapeFlags: boolean[]): APhotoBandPreset {
  const n = Math.min(photoCount, MAX_PHOTOS);
  if (n === 0) return "portrait";
  if (n >= 3) return "wide";
  if (n === 2 && landscapeFlags.length >= 2 && landscapeFlags[0] && landscapeFlags[1]) return "wide";
  return "portrait";
}