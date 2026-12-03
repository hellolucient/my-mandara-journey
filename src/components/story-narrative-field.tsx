"use client";

import { useLayoutEffect, useRef, type ComponentProps } from "react";
import { FieldCharCounter } from "@/components/field-char-counter";
import { Textarea } from "@/components/ui/textarea";
import { storyFieldCounterTone } from "@/lib/field-char-limit";

type StoryNarrativeFieldProps = Omit<ComponentProps<typeof Textarea>, "value" | "onChange" | "maxLength"> & {
  narrative: string;
  maxChars: number;
  cardFull: boolean;
  /** True only when DOM story box overflows — hard-stop growth. */
  boxPacked?: boolean;
  onApplyRaw: (raw: string, caret?: number) => void;
  onMerge: (insert: string, start: number, end: number) => void;
  consumeCaret: () => number | null;
  storyFitSlackPx?: number | null;
  counterVerify?: boolean;
};

export function StoryNarrativeField({
  narrative,
  maxChars,
  cardFull,
  boxPacked = false,
  onApplyRaw,
  onMerge,
  consumeCaret,
  storyFitSlackPx = null,
  counterVerify,
  onPaste,
  ...rest
}: StoryNarrativeFieldProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const tone = storyFieldCounterTone(narrative.length, maxChars, cardFull, storyFitSlackPx);

  useLayoutEffect(() => {
    const caret = consumeCaret();
    const el = textareaRef.current;
    if (caret !== null && el) {
      el.setSelectionRange(caret, caret);
    }
  });

  return (
    <>
      <Textarea
        {...rest}
        ref={textareaRef}
        value={narrative}
        onChange={(event) => {
          const el = event.currentTarget;
          onApplyRaw(el.value, el.selectionStart ?? undefined);
        }}
        onPaste={(event) => {
          event.preventDefault();
          const paste = event.clipboardData.getData("text/plain");
          const el = event.currentTarget;
          onMerge(paste, el.selectionStart ?? narrative.length, el.selectionEnd ?? narrative.length);
          onPaste?.(event);
        }}
      />
      <FieldCharCounter
        length={narrative.length}
        max={maxChars}
        cardFull={cardFull}
        toneOverride={tone}
        {...(counterVerify ? { "data-verify-editor-story-counter": true } : {})}
      />
    </>
  );
}