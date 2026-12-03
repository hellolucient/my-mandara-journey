import { prepareNarrativeForCard } from "@/lib/narrative-normalize";
import {
  MANAGER_GOAL_CHAR_LIMIT,
  MANAGER_MAX_PHOTOS,
  MANAGER_MIN_PHOTOS,
  MANAGER_NAME_CHAR_LIMIT,
  MANAGER_QUOTE_CHAR_LIMIT,
  MANAGER_SINCE_PATTERN,
  MANAGER_STORY_CHAR_LIMIT,
} from "@/lib/manager-card-limits";
import { managerGoalDetail } from "@/lib/manager-goal";
import type { Story, StoryPhoto } from "@/lib/types";

/** Persisted marker — manager self-serve card (draft or complete). */
export const MANAGER_CARD_FLAG = "manager:self-serve";

export function isManagerPortalStory(story: Story): boolean {
  return (
    Boolean(story.managerSubmitted) ||
    (Array.isArray(story.importFlags) && story.importFlags.includes(MANAGER_CARD_FLAG))
  );
}

export type ManagerStoryFields = {
  name: string;
  sinceLabel: string;
  quote: string;
  goalDetail: string;
  narrative: string;
  photos: StoryPhoto[];
};

export type ManagerRequiredField = "name" | "sinceLabel" | "quote" | "goalDetail" | "narrative" | "photos";

export const MANAGER_FIELD_LABELS: Record<ManagerRequiredField, string> = {
  name: "Name",
  sinceLabel: "Mandara since",
  quote: "Quote",
  goalDetail: "Goal / achievement",
  narrative: "Story",
  photos: "Photograph",
};

function clip(text: unknown, max: number): string {
  return String(text ?? "").trim().slice(0, max);
}

export function managerStoryFieldsFromStory(story: Story): ManagerStoryFields {
  return {
    name: story.name.trim(),
    sinceLabel: story.sinceLabel.trim(),
    quote: story.quote.trim(),
    goalDetail: managerGoalDetail(story.events),
    narrative: story.narrative.trim(),
    photos: story.photos,
  };
}

export function managerMissingRequiredFields(raw: Partial<ManagerStoryFields>): ManagerRequiredField[] {
  const missing: ManagerRequiredField[] = [];
  const name = clip(raw.name, MANAGER_NAME_CHAR_LIMIT);
  if (!name) missing.push("name");

  const sinceLabel = clip(raw.sinceLabel, 40);
  if (!sinceLabel || !MANAGER_SINCE_PATTERN.test(sinceLabel)) missing.push("sinceLabel");

  const quote = clip(raw.quote, MANAGER_QUOTE_CHAR_LIMIT);
  if (!quote) missing.push("quote");

  const goalDetail = clip(raw.goalDetail, MANAGER_GOAL_CHAR_LIMIT);
  if (!goalDetail) missing.push("goalDetail");

  const narrative = String(raw.narrative ?? "").trim();
  if (!narrative) missing.push("narrative");

  const photos = raw.photos ?? [];
  const withSrc = photos.filter((p) => p.src?.trim());
  if (withSrc.length < MANAGER_MIN_PHOTOS) missing.push("photos");

  return missing;
}

export function managerStoryFormComplete(fields: Partial<ManagerStoryFields>): boolean {
  return managerMissingRequiredFields(fields).length === 0;
}

/** Complete validation (export gate) — same as missing list empty; kept for callers. */
export type ManagerValidationResult =
  | { ok: true; fields: ManagerStoryFields }
  | { ok: false; error: string };

export function validateManagerStoryFields(raw: Partial<ManagerStoryFields>): ManagerValidationResult {
  const clipped = clipManagerStoryFieldsForSave(raw);
  if (!clipped.ok) return clipped;
  const missing = managerMissingRequiredFields(clipped.fields);
  if (missing.length > 0) {
    return { ok: false, error: `${missing.length} required field${missing.length === 1 ? "" : "s"} missing.` };
  }
  return { ok: true, fields: clipped.fields };
}

/**
 * Save path: enforce character caps and photo max; allow empty required fields (draft).
 */
export function clipManagerStoryFieldsForSave(
  raw: Partial<ManagerStoryFields>,
): { ok: true; fields: ManagerStoryFields } | { ok: false; error: string } {
  const narrativeRaw = String(raw.narrative ?? "");
  if (narrativeRaw.length > MANAGER_STORY_CHAR_LIMIT) {
    return {
      ok: false,
      error: `Story must be at most ${MANAGER_STORY_CHAR_LIMIT.toLocaleString("en-US")} characters.`,
    };
  }

  const photos = raw.photos ?? [];
  const withSrc = photos.filter((p) => p.src?.trim());
  if (withSrc.length > MANAGER_MAX_PHOTOS) {
    return { ok: false, error: `At most ${MANAGER_MAX_PHOTOS} photos allowed.` };
  }

  const sinceLabel = clip(raw.sinceLabel, 40);
  if (sinceLabel && !MANAGER_SINCE_PATTERN.test(sinceLabel)) {
    return { ok: false, error: "Mandara since must be a valid month (YYYY-MM)." };
  }

  return {
    ok: true,
    fields: {
      name: clip(raw.name, MANAGER_NAME_CHAR_LIMIT),
      sinceLabel,
      quote: clip(raw.quote, MANAGER_QUOTE_CHAR_LIMIT),
      goalDetail: clip(raw.goalDetail, MANAGER_GOAL_CHAR_LIMIT),
      narrative: prepareNarrativeForCard(narrativeRaw, MANAGER_STORY_CHAR_LIMIT),
      photos: withSrc.slice(0, MANAGER_MAX_PHOTOS),
    },
  };
}

export function managerCardIsComplete(story: Story): boolean {
  return managerStoryFormComplete(managerStoryFieldsFromStory(story));
}