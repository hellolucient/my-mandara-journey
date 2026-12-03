"use client";

import { useLayoutEffect, useState, type RefObject } from "react";
import { cardContentFits, measureCardContentFit, type CardContentFit } from "@/lib/card-content-fit";

const EMPTY_FIT: CardContentFit = {
  storyOverflow: false,
  quoteOverflow: false,
  identityOverflow: false,
};

export function useCardContentFit(
  sheetRef: RefObject<HTMLElement | null>,
  /** Bumps measurement when preview text/photos change. */
  version: string | number = 0,
): CardContentFit & { fits: boolean } {
  const [fit, setFit] = useState<CardContentFit>(EMPTY_FIT);

  useLayoutEffect(() => {
    const root = sheetRef.current;
    const sheet =
      root?.matches?.("[data-card-ready]") === true
        ? root
        : root?.querySelector<HTMLElement>(".a5-sheet, [data-card-ready]");
    if (!sheet) {
      setFit(EMPTY_FIT);
      return;
    }

    const measure = () => {
      void document.fonts?.ready.then(() => {
        setFit(measureCardContentFit(sheet));
      });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(sheet);
    const narrative = sheet.querySelector("[data-card-narrative]");
    if (narrative) ro.observe(narrative);
    const identity = sheet.querySelector("[data-card-identity]");
    if (identity) ro.observe(identity);

    return () => ro.disconnect();
  }, [sheetRef, version]);

  return { ...fit, fits: cardContentFits(fit) };
}