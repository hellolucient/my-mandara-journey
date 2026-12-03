"use client";

import {
  fieldCounterClassName,
  fieldCounterTone,
  formatCharCounter,
} from "@/lib/field-char-limit";

export function FieldCharCounter({
  length,
  max,
  className = "",
  "data-verify-editor-story-counter": verifyAttr,
}: {
  length: number;
  max: number;
  className?: string;
  "data-verify-editor-story-counter"?: boolean;
}) {
  const tone = fieldCounterTone(length, max);
  return (
    <p
      className={`text-xs ${fieldCounterClassName(tone)} ${className}`}
      {...(verifyAttr ? { "data-verify-editor-story-counter": true, "data-counter-tone": tone } : {})}
    >
      {formatCharCounter(length, max)}
    </p>
  );
}