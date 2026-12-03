"use client";

import {
  fieldCounterClassName,
  fieldCounterTone,
  formatCharCounter,
  type FieldCounterTone,
} from "@/lib/field-char-limit";

export function FieldCharCounter({
  length,
  max,
  className = "",
  cardFull = false,
  toneOverride,
  "data-verify-editor-story-counter": verifyAttr,
}: {
  length: number;
  max: number;
  className?: string;
  cardFull?: boolean;
  toneOverride?: FieldCounterTone;
  "data-verify-editor-story-counter"?: boolean;
}) {
  const tone = toneOverride ?? (cardFull ? "danger" : fieldCounterTone(length, max));
  const dataTone = cardFull ? "card-full" : tone;
  return (
    <p
      className={`text-xs ${fieldCounterClassName(tone)} ${className}`}
      {...(verifyAttr
        ? { "data-verify-editor-story-counter": true, "data-counter-tone": dataTone }
        : {})}
    >
      {formatCharCounter(length, max)}
      {cardFull ? <span className="ml-2 font-medium">· Card full</span> : null}
    </p>
  );
}