"use client";

import { useLayoutEffect, useRef, type ComponentProps } from "react";
import { FieldCharCounter } from "@/components/field-char-counter";
import { Textarea } from "@/components/ui/textarea";
import { storyFieldCounterTone } from "@/lib/field-char-limit";

type StoryNarrativeFieldProps = Omit<ComponentProps<typeof Textarea>, "value" | "onChange" | "maxLength"> & {
  narrative: string;
  maxChars: number;
  cardFull: boolean;
  onApplyRaw: (raw: string, caret?: number) => void;
  onMerge: (insert: string, start: number, end: number) => void;
  consumeCaret: () => number | null;
  storyFitSlackPx?: number | null;
  counterVerify?: boolean;
};

function isDeletionKey(event: React.KeyboardEvent): boolean {
  if (event.key === "Backspace" || event.key === "Delete") return true;
  if (event.key === "Unidentified" && (event.keyCode === 8 || event.keyCode === 46 || event.keyCode === 229)) {
    return true;
  }
  return false;
}

export function StoryNarrativeField({
  narrative,
  maxChars,
  cardFull,
  onApplyRaw,
  onMerge,
  consumeCaret,
  storyFitSlackPx = null,
  counterVerify,
  onPaste,
  ...rest
}: StoryNarrativeFieldProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const showCardFull = cardFull;
  const tone = storyFieldCounterTone(narrative.length, maxChars, showCardFull, storyFitSlackPx);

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
        onKeyDown={(event) => {
          if (!showCardFull || event.ctrlKey || event.metaKey || event.altKey) return;
          if (isDeletionKey(event)) return;
          const allowed = [
            "ArrowLeft",
            "ArrowRight",
            "ArrowUp",
            "ArrowDown",
            "Home",
            "End",
            "Tab",
          ];
          if (allowed.includes(event.key)) return;
          if (event.key === "Enter") {
            event.preventDefault();
          }
        }}
      />
      <FieldCharCounter
        length={narrative.length}
        max={maxChars}
        cardFull={showCardFull}
        toneOverride={tone}
        {...(counterVerify ? { "data-verify-editor-story-counter": true } : {})}
      />
    </>
  );
}