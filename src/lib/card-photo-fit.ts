/** Fit a photo within max width/height (mm) preserving aspect ratio — same math for on-card frames. */

export function fittedPhotoSizeMm(
  aspect: number,
  maxWidthMm: number,
  maxHeightMm: number,
): { widthMm: number; heightMm: number } {
  if (!Number.isFinite(aspect) || aspect <= 0) {
    return { widthMm: maxWidthMm, heightMm: maxHeightMm };
  }
  let widthMm = maxWidthMm;
  let heightMm = widthMm / aspect;
  if (heightMm > maxHeightMm) {
    heightMm = maxHeightMm;
    widthMm = heightMm * aspect;
  }
  return { widthMm, heightMm };
}