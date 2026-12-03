/** DOM measurements for whether card text overflows its allotted box (fonts must be loaded). */

export const CARD_FIT_EPS_PX = 2;

function overflows(scrollEl: HTMLElement, contentEl: HTMLElement): boolean {
  return contentEl.scrollHeight > scrollEl.clientHeight + CARD_FIT_EPS_PX;
}

export type CardContentFit = {
  storyOverflow: boolean;
  quoteOverflow: boolean;
};

/** Resolve the printable card sheet inside a preview wrapper or export root. */
export function cardMeasureSheet(root: HTMLElement | null): HTMLElement | null {
  if (!root) return null;
  if (root.matches("[data-card-ready]")) return root;
  return root.querySelector<HTMLElement>("[data-card-ready]");
}

export function measureCardContentFit(root: HTMLElement | null): CardContentFit {
  const sheet = cardMeasureSheet(root);
  if (!sheet) {
    return { storyOverflow: false, quoteOverflow: false };
  }

  const storyScroll = sheet.querySelector<HTMLElement>(".card-story-box__scroll");
  const narrative = sheet.querySelector<HTMLElement>("[data-card-narrative]");

  const storyOverflow =
    storyScroll && narrative ? overflows(storyScroll, narrative) : false;

  let quoteOverflow = false;
  const identity = sheet.querySelector<HTMLElement>("[data-card-identity]");
  if (identity) {
    const quoteEl =
      identity.querySelector<HTMLElement>("[data-card-quote]") ??
      identity.querySelector<HTMLElement>("blockquote");
    if (quoteEl) {
      quoteOverflow = quoteEl.scrollHeight > quoteEl.clientHeight + CARD_FIT_EPS_PX;
    }
  }

  return { storyOverflow, quoteOverflow };
}

export function cardContentFits(fit: CardContentFit): boolean {
  return !fit.storyOverflow && !fit.quoteOverflow;
}

/** Wait for fonts, images, and one layout pass before measuring the live card. */
export async function prepareCardForMeasure(sheet: HTMLElement): Promise<void> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    await document.fonts.ready;
  }
  const images = Array.from(sheet.querySelectorAll("img"));
  await Promise.all(
    images.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete && img.naturalWidth > 0) {
            resolve();
            return;
          }
          const done = () => {
            img.removeEventListener("load", done);
            img.removeEventListener("error", done);
            resolve();
          };
          img.addEventListener("load", done);
          img.addEventListener("error", done);
          if (img.complete) done();
        }),
    ),
  );
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

export async function measureCardContentFitWhenReady(root: HTMLElement | null): Promise<CardContentFit> {
  const sheet = cardMeasureSheet(root);
  if (!sheet) {
    return { storyOverflow: false, quoteOverflow: false };
  }
  await prepareCardForMeasure(sheet);
  return measureCardContentFit(sheet);
}