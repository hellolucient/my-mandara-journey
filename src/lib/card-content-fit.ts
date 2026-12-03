/** DOM measurements for whether card text overflows its allotted box (fonts must be loaded). */

const OVERFLOW_EPS_PX = 2;

function overflows(scrollEl: HTMLElement, contentEl: HTMLElement): boolean {
  return contentEl.scrollHeight > scrollEl.clientHeight + OVERFLOW_EPS_PX;
}

export type CardContentFit = {
  storyOverflow: boolean;
  quoteOverflow: boolean;
  identityOverflow: boolean;
};

export function measureCardContentFit(sheet: HTMLElement | null): CardContentFit {
  if (!sheet) {
    return { storyOverflow: false, quoteOverflow: false, identityOverflow: false };
  }

  const storyScroll = sheet.querySelector<HTMLElement>(".card-story-box__scroll");
  const narrative = sheet.querySelector<HTMLElement>("[data-card-narrative]");
  const identity = sheet.querySelector<HTMLElement>("[data-card-identity]");

  const storyOverflow =
    storyScroll && narrative ? overflows(storyScroll, narrative) : false;

  let quoteOverflow = false;
  let identityOverflow = false;
  if (identity) {
    identityOverflow = identity.scrollHeight > identity.clientHeight + OVERFLOW_EPS_PX;
    const quoteEl =
      identity.querySelector<HTMLElement>("blockquote") ??
      identity.querySelector<HTMLElement>("[data-card-quote]");
    if (quoteEl) {
      quoteOverflow = quoteEl.scrollHeight > quoteEl.clientHeight + OVERFLOW_EPS_PX;
    }
  }

  return { storyOverflow, quoteOverflow, identityOverflow };
}

export function cardContentFits(fit: CardContentFit): boolean {
  return !fit.storyOverflow && !fit.quoteOverflow && !fit.identityOverflow;
}