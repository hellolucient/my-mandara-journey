"use client";

import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { clipToCharLimit } from "@/lib/field-char-limit";

type LimitedInputProps = Omit<ComponentProps<typeof Input>, "maxLength"> & {
  maxChars: number;
  value: string;
  onValueChange: (value: string) => void;
};

export function LimitedInput({ maxChars, value, onValueChange, onChange, ...rest }: LimitedInputProps) {
  return (
    <Input
      {...rest}
      value={value}
      maxLength={maxChars}
      onChange={(event) => {
        onValueChange(clipToCharLimit(event.target.value, maxChars));
        onChange?.(event);
      }}
    />
  );
}