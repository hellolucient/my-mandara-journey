"use client";

import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { useCardContentFit } from "@/hooks/use-card-content-fit";
import { mergeNarrativeEdit, prepareNarrativeForCard, prepareNarrativeLiveEdit } from "@/lib/narrative-normalize";

const COMFORTABLE_STORY_SLACK_PX = 40;
const STORY_CAPACITY_SLACK_PX = 16;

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
  /** Warn/red counter only — does not block typing until the box actually overflows. */
  const nearCapacity =
    contentFit.storySlackPx !== null && contentFit.storySlackPx <= STORY_CAPACITY_SLACK_PX;

  useLayoutEffect(() => {
    const cap = lastFitting.current;
    if (boxPacked) {
      if (narrative.length > cap.length) {
        setNarrative(cap);
        caretAfterRevert.current = cap.length;
      } else {
        lastFitting.current = narrative;
      }
      setCardFull(true);
    } else {
      const slack = contentFit.storySlackPx;
      if (slack === null || slack > COMFORTABLE_STORY_SLACK_PX) {
        lastFitting.current = narrative;
      }
      setCardFull(nearCapacity);
    }
  }, [boxPacked, narrative, contentFit.storySlackPx, nearCapacity]);

  const applyRawValue = useCallback(
    (raw: string, caret?: number) => {
      const previous = lastFitting.current;
      const next = prepareNarrativeLiveEdit(raw, maxChars);
      if (boxPacked && next.length > previous.length) {
        return;
      }
      if (caret !== undefined) {
        caretAfterRevert.current = Math.min(caret, next.length);
      }
      setNarrative(next);
    },
    [boxPacked, maxChars],
  );

  const mergeFromEditor = useCallback(
    (insert: string, selectionStart: number, selectionEnd: number) => {
      const previous = lastFitting.current;
      const { text, caret } = mergeNarrativeEdit(narrative, insert, selectionStart, selectionEnd, maxChars);
      if (boxPacked && text.length > previous.length) {
        return;
      }
      caretAfterRevert.current = caret;
      setNarrative(text);
    },
    [boxPacked, maxChars, narrative],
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
    cardFull: boxPacked || nearCapacity,
    boxPacked,
    storyFitSlackPx: contentFit.storySlackPx,
    contentFit,
    consumeCaret,
    fitsCardStory: !boxPacked,
  };
}