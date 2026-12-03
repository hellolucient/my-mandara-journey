import { clipToCharLimit } from "@/lib/field-char-limit";

/** Normalise story text: trim line ends, collapse extra blank lines, trim leading/trailing empties. */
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
  const text = prepareNarrativeForCard(merged, maxChars);
  const rawCaret = start + insert.length;
  const caret = Math.min(rawCaret, text.length);
  return { text, caret };
}