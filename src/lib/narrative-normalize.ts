import { clipToCharLimit } from "@/lib/field-char-limit";

/**
 * Light normalisation while the user types (do not strip trailing spaces or tail newlines —
 * mobile soft keyboards depend on them).
 */
export function normalizeNarrativeTextLive(input: string): string {
  return input.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n");
}

/** Normalise story text for card render / save: trim line ends, collapse extra blank lines. */
export function normalizeNarrativeText(input: string): string {
  let text = input.replace(/\r\n/g, "\n");
  text = text
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/g, ""))
    .join("\n");
  text = text.replace(/\n{3,}/g, "\n\n");
  text = text.replace(/^\n+/, "").replace(/\n+$/, "");
  return text;
}

export function prepareNarrativeForCard(raw: string, maxChars: number): string {
  return clipToCharLimit(normalizeNarrativeText(raw), maxChars);
}

export function prepareNarrativeLiveEdit(raw: string, maxChars: number): string {
  return clipToCharLimit(normalizeNarrativeTextLive(raw), maxChars);
}

export function mergeNarrativeEdit(
  current: string,
  insert: string,
  selectionStart: number,
  selectionEnd: number,
  maxChars: number,
): { text: string; caret: number } {
  const start = Math.min(selectionStart, selectionEnd);
  const end = Math.max(selectionStart, selectionEnd);
  const merged = current.slice(0, start) + insert + current.slice(end);
  const text = prepareNarrativeLiveEdit(merged, maxChars);
  const rawCaret = start + insert.length;
  const caret = Math.min(rawCaret, text.length);
  return { text, caret };
}