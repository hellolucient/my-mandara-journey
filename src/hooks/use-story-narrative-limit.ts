"use client";

import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { useCardContentFit } from "@/hooks/use-card-content-fit";
import { mergeNarrativeEdit, prepareNarrativeForCard } from "@/lib/narrative-normalize";

export function useStoryNarrativeLimit(
  initial: string,
  maxChars: number,
  previewRef: RefObject<HTMLElement | null>,
  /** Other preview fields that change story box height */
  measureSalt: string,
) {
  const [narrative, setNarrative] = useState(() => prepareNarrativeForCard(initial, maxChars));
  const lastFitting = useRef(narrative);
  const [cardFull, setCardFull] = useState(false);
  const caretAfterRevert = useRef<number | null>(null);

  const contentFit = useCardContentFit(previewRef, `${measureSalt}|${narrative.length}|${narrative.slice(-8)}`);

  const boxPacked =
    contentFit.storyOverflow ||
    (contentFit.storySlackPx !== null && contentFit.storySlackPx <= 0);

  useLayoutEffect(() => {
    if (boxPacked) {
      if (narrative !== lastFitting.current) {
        setNarrative(lastFitting.current);
        caretAfterRevert.current = lastFitting.current.length;
      } else {
        const blocks = narrative.split(/\n\n/).filter((b) => b.length > 0);
        const trimmed = blocks.length > 1 ? blocks.slice(0, -1).join("\n\n") : "";
        if (trimmed.length > 0 && trimmed.length < narrative.length) {
          lastFitting.current = trimmed;
          setNarrative(trimmed);
          caretAfterRevert.current = trimmed.length;
        }
      }
      setCardFull(true);
    } else {
      lastFitting.current = narrative;
      setCardFull(false);
    }
  }, [boxPacked, narrative]);

  const applyRawValue = useCallback(
    (raw: string, caret?: number) => {
      const next = prepareNarrativeForCard(raw, maxChars);
      if (cardFull && next.length > lastFitting.current.length) {
        return;
      }
      if (caret !== undefined) {
        caretAfterRevert.current = Math.min(caret, next.length);
      }
      setNarrative(next);
    },
    [cardFull, maxChars],
  );

  const mergeFromEditor = useCallback(
    (insert: string, selectionStart: number, selectionEnd: number) => {
      const { text, caret } = mergeNarrativeEdit(narrative, insert, selectionStart, selectionEnd, maxChars);
      if (cardFull && text.length > lastFitting.current.length) {
        return;
      }
      caretAfterRevert.current = caret;
      setNarrative(text);
    },
    [cardFull, maxChars, narrative],
  );

  const consumeCaret = useCallback(() => {
    const c = caretAfterRevert.current;
    caretAfterRevert.current = null;
    return c;
  }, []);

  return {
    narrative,
    applyRawValue,
    mergeFromEditor,
    cardFull,
    storyFitSlackPx: contentFit.storySlackPx,
    contentFit,
    consumeCaret,
    fitsCardStory: !boxPacked,
  };
}