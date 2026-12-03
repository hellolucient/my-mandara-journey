const DEFAULT_TIMEOUT_MS = 120_000;

export type CardImageWaitResult = {
  total: number;
  loaded: number;
  failed: string[];
};

async function waitOneImage(img: HTMLImageElement, timeoutMs: number): Promise<void> {
  img.loading = "eager";

  if (img.complete && img.naturalWidth > 0) {
    await img.decode?.().catch(() => undefined);
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error(`Timed out loading image: ${img.src}`));
    }, timeoutMs);

    const cleanup = () => {
      window.clearTimeout(timer);
      img.removeEventListener("load", onLoad);
      img.removeEventListener("error", onError);
    };

    const onLoad = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error(`Failed to load image: ${img.src}`));
    };

    img.addEventListener("load", onLoad);
    img.addEventListener("error", onError);

    const src = img.getAttribute("src");
    if (src && !img.complete) {
      img.src = src;
    }
  });

  if (img.naturalWidth === 0) {
    throw new Error(`Image has no pixels: ${img.src}`);
  }

  await img.decode?.().catch(() => undefined);
}

/** Wait for every photo and cloud image inside a card export node before PNG/PDF capture. */
export async function waitForCardImages(
  root: ParentNode,
  options?: { timeoutMs?: number },
): Promise<CardImageWaitResult> {
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const images = [...root.querySelectorAll("img")] as HTMLImageElement[];
  const failed: string[] = [];

  for (const img of images) {
    try {
      await waitOneImage(img, timeoutMs);
    } catch {
      failed.push(img.src || "(no src)");
    }
  }

  await document.fonts?.ready;

  return {
    total: images.length,
    failed,
    loaded: images.length - failed.length,
  };
}