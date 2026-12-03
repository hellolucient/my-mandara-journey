"use client";

import type { ComponentProps } from "react";
import { Textarea } from "@/components/ui/textarea";
import { clipToCharLimit, mergeTextWithCharLimit } from "@/lib/field-char-limit";

type LimitedTextareaProps = Omit<ComponentProps<typeof Textarea>, "maxLength"> & {
  maxChars: number;
  value: string;
  onValueChange: (value: string) => void;
};

export function LimitedTextarea({ maxChars, value, onValueChange, onChange, onPaste, ...rest }: LimitedTextareaProps) {
  return (
    <Textarea
      {...rest}
      value={value}
      maxLength={maxChars}
      onChange={(event) => {
        onValueChange(clipToCharLimit(event.target.value, maxChars));
        onChange?.(event);
      }}
      onPaste={(event) => {
        event.preventDefault();
        const paste = event.clipboardData.getData("text/plain");
        const el = event.currentTarget;
        const next = mergeTextWithCharLimit(
          value,
          paste,
          el.selectionStart ?? value.length,
          el.selectionEnd ?? value.length,
          maxChars,
        );
        onValueChange(next);
        onPaste?.(event);
      }}
    />
  );
}