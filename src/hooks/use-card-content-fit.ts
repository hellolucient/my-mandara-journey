"use client";

import { useLayoutEffect, useState, type RefObject } from "react";
import {
  cardContentFits,
  cardMeasureSheet,
  measureCardContentFit,
  prepareCardForMeasure,
  type CardContentFit,
} from "@/lib/card-content-fit";

const EMPTY_FIT: CardContentFit = {
  storyOverflow: false,
  quoteOverflow: false,
  storySlackPx: null,
};

export function useCardContentFit(
  sheetRef: RefObject<HTMLElement | null>,
  /** Bumps measurement when preview text/photos change. */
  version: string | number = 0,
): CardContentFit & { fits: boolean } {
  const [fit, setFit] = useState<CardContentFit>(EMPTY_FIT);

  useLayoutEffect(() => {
    const root = sheetRef.current;
    const sheet = cardMeasureSheet(root);
    if (!sheet) {
      setFit(EMPTY_FIT);
      return;
    }

    let cancelled = false;

    const measure = () => {
      void prepareCardForMeasure(sheet).then(() => {
        if (cancelled) return;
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
    for (const frame of sheet.querySelectorAll("[data-card-photo-frame]")) {
      ro.observe(frame);
    }

    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, [sheetRef, version]);

  return { ...fit, fits: cardContentFits(fit) };
}