/** Shared hard-stop field limits for editors (character counts). */

export const FIELD_WARN_CHARS_BEFORE_MAX = 50;
export const FIELD_DANGER_CHARS_BEFORE_MAX = 25;

export function clipToCharLimit(value: string, max: number): string {
  if (max <= 0) return "";
  return value.length <= max ? value : value.slice(0, max);
}

export type FieldCounterTone = "normal" | "warn" | "danger" | "full";

export function fieldCounterTone(length: number, max: number): FieldCounterTone {
  if (length >= max) return "full";
  const remaining = max - length;
  if (remaining <= FIELD_DANGER_CHARS_BEFORE_MAX) return "danger";
  if (remaining <= FIELD_WARN_CHARS_BEFORE_MAX) return "warn";
  return "normal";
}

export function fieldCounterClassName(tone: FieldCounterTone): string {
  switch (tone) {
    case "full":
    case "danger":
      return "font-medium text-[#b33a12]";
    case "warn":
      return "font-medium text-[#c97b52]";
    default:
      return "text-[#7a6d5e]";
  }
}

/** Merge pasted text into a field, clipped to max (replaces selection). */
export function mergeTextWithCharLimit(
  current: string,
  insert: string,
  selectionStart: number,
  selectionEnd: number,
  max: number,
): string {
  const start = Math.min(selectionStart, selectionEnd);
  const end = Math.max(selectionStart, selectionEnd);
  return clipToCharLimit(current.slice(0, start) + insert + current.slice(end), max);
}

export function formatCharCounter(length: number, max: number): string {
  return `${length.toLocaleString("en-US")} / ${max.toLocaleString("en-US")}`;
}