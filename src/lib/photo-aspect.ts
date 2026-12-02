/** True when the image is meaningfully wider than tall (orientation-safe for editor thumbnails). */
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