"use client";

import { Button } from "@/components/ui/button";

export function PrintButton({
  label = "Print A5 card",
  disabled = false,
  hint,
}: {
  label?: string;
  disabled?: boolean;
  hint?: string;
}) {
  return (
    <div className="space-y-1">
      <Button
        type="button"
        disabled={disabled}
        className="h-11 rounded-full bg-[#1e4038] px-5 text-[#f6f1e6] hover:bg-[#16332d] disabled:opacity-50"
        onClick={() => window.print()}
      >
        {label}
      </Button>
      {disabled && hint ? <p className="text-sm text-[#8a623c]">{hint}</p> : null}
    </div>
  );
}
