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

const FIT_SLACK_WARN_PX = 40;
const FIT_SLACK_DANGER_PX = 16;

function limitProximity(length: number, max: number, slackPx: number | null): 0 | 1 | 2 {
  const charsLeft = max - length;
  const charProx: 0 | 1 | 2 = charsLeft <= 25 ? 2 : charsLeft <= 50 ? 1 : 0;
  const fitProx: 0 | 1 | 2 =
    slackPx === null ? 0 : slackPx <= FIT_SLACK_DANGER_PX ? 2 : slackPx <= FIT_SLACK_WARN_PX ? 1 : 0;
  return Math.max(charProx, fitProx) as 0 | 1 | 2;
}

/** Story field: warn/red by whichever limit (chars vs card box) is closer. */
export function storyFieldCounterTone(
  length: number,
  max: number,
  cardFull: boolean,
  storySlackPx: number | null = null,
): FieldCounterTone {
  if (cardFull) return "danger";
  if (length >= max) return "full";
  const prox = limitProximity(length, max, storySlackPx);
  if (prox >= 2) return "danger";
  if (prox >= 1) return "warn";
  return "normal";
}