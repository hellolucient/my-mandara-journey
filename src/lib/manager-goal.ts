import { blankEvent, type StoryEvent } from "@/lib/types";

const MANAGER_GOAL_KIND = "achievement" as const;

/** Build the single timeline row managers use for goal / achievement. */
export function managerGoalEvent(detail: string, existingId?: string): StoryEvent {
  return {
    ...blankEvent(MANAGER_GOAL_KIND),
    id: existingId ?? crypto.randomUUID(),
    kind: MANAGER_GOAL_KIND,
    title: "Goal",
    detail: detail.trim(),
    dateLabel: "",
    date: "",
    placeId: "",
    placeLabel: "",
  };
}

export function managerGoalDetail(events: StoryEvent[]): string {
  const row =
    events.find((e) => e.kind === MANAGER_GOAL_KIND && e.detail.trim()) ??
    events.find((e) => e.detail.trim());
  return row?.detail.trim() ?? "";
}