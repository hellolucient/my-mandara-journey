import { sql } from "@/lib/db";
import { ownerStoryManagerId } from "@/lib/auth";
import { managerGoalEvent } from "@/lib/manager-goal";
import {
  MANAGER_CARD_FLAG,
  clipManagerStoryFieldsForSave,
  managerMissingRequiredFields,
} from "@/lib/manager-story-validate";
import { placeById } from "@/lib/places";
import {
  EVENT_KINDS,
  MAX_PHOTOS,
  PRONOUNS,
  type EventKind,
  type Pronoun,
  type Story,
  type StoryEvent,
  type StoryPhoto,
} from "@/lib/types";

type StoryRow = {
  id: string;
  manager_id: string;
  name: string;
  role: string;
  property_name: string;
  location_label: string;
  place_id: string;
  since_label: string;
  pronoun: string;
  quote: string;
  narrative: string;
  photos: unknown;
  events: unknown;
  import_flags: unknown;
  narrative_is_draft: boolean;
  manager_submitted?: boolean;
  updated_at: Date | string;
};

function asArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value) as unknown;
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function cleanImportFlags(value: unknown): string[] {
  const flags: string[] = [];
  for (const item of asArray(value)) {
    if (typeof item === "string" && item.trim()) flags.push(item.trim().slice(0, 120));
  }
  return flags.slice(0, 24);
}

function cleanSource(value: unknown): string {
  if (typeof value !== "string") return "";
  const sample = /^\/sample\/[a-z0-9-]+\.svg$/.test(value);
  const fixture = /^\/fixtures\/[a-z0-9./_-]+\.(jpe?g|png|webp)$/i.test(value);
  const upload = value.startsWith("data:image/jpeg;base64,") || value.startsWith("data:image/png;base64,");
  if (!sample && !fixture && !upload) return "";
  if (upload && value.length > 1_400_000) return "";
  return value;
}

function clampUnit(value: unknown, fallback: number): number {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(100, Math.max(0, number));
}

function cleanPhotos(value: unknown): StoryPhoto[] {
  const photos: StoryPhoto[] = [];
  for (const item of asArray(value)) {
    const record = typeof item === "string" ? { src: item } : item;
    if (!record || typeof record !== "object") continue;
    const src = cleanSource("src" in record ? (record as { src?: unknown }).src : item);
    if (!src) continue;
    const zoomRaw = "zoom" in record ? Number((record as { zoom?: unknown }).zoom) : 1;
    const zoom = Number.isFinite(zoomRaw) ? Math.min(3, Math.max(1, zoomRaw)) : 1;
    photos.push({
      src,
      x: clampUnit("x" in record ? (record as { x?: unknown }).x : 50, 50),
      y: clampUnit("y" in record ? (record as { y?: unknown }).y : 32, 32),
      zoom,
    });
    if (photos.length === MAX_PHOTOS) break;
  }
  return photos;
}

function cleanEvents(value: unknown): StoryEvent[] {
  const events: StoryEvent[] = [];
  for (const item of asArray(value)) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const kind = EVENT_KINDS.includes(record.kind as EventKind)
      ? (record.kind as EventKind)
      : "training";
    const placeId = typeof record.placeId === "string" && placeById(record.placeId) ? record.placeId : "";
    const title = clip(record.title, 180);
    const detail = clip(record.detail, 180);
    const dateLabel = clip(record.dateLabel, 40);
    const placeLabel = clip(record.placeLabel, 80);
    const dateMatch = typeof record.date === "string" ? record.date.match(/^(\d{4})-(\d{2})/) : null;
    const date = dateMatch ? `${dateMatch[1]}-${dateMatch[2]}` : "";
    if (!title && !detail && !dateLabel && !date) continue;
    events.push({
      id: typeof record.id === "string" && record.id.length < 80 ? record.id : crypto.randomUUID(),
      kind,
      date,
      dateLabel,
      title,
      detail,
      placeId,
      placeLabel,
    });
    if (events.length === 8) break;
  }
  return events;
}

function clip(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

export function toStory(row: StoryRow): Story {
  const pronoun = PRONOUNS.includes(row.pronoun as Pronoun) ? (row.pronoun as Pronoun) : "she";
  const updated =
    row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at ?? "");
  return {
    id: row.id,
    managerId: row.manager_id,
    name: row.name,
    role: row.role,
    propertyName: row.property_name,
    locationLabel: row.location_label,
    placeId: row.place_id,
    sinceLabel: row.since_label,
    pronoun,
    quote: row.quote,
    narrative: row.narrative,
    photos: cleanPhotos(row.photos),
    events: cleanEvents(row.events),
    importFlags: cleanImportFlags(row.import_flags),
    narrativeIsDraft: Boolean(row.narrative_is_draft),
    managerSubmitted: Boolean(row.manager_submitted),
    updatedAt: updated,
  };
}

const STORY_COLUMNS = `id, manager_id, name, role, property_name, location_label, place_id,
  since_label, pronoun, quote, narrative, photos, events, import_flags, narrative_is_draft,
  coalesce(manager_submitted, false) as manager_submitted, updated_at`;

export async function listStories(): Promise<Story[]> {
  const ownerId = await ownerStoryManagerId();
  const rows = await sql<StoryRow>(
    `select ${STORY_COLUMNS} from stories where manager_id = $1 order by updated_at desc`,
    [ownerId],
  );
  return rows.map(toStory);
}

export async function getStory(id: string): Promise<Story | null> {
  const ownerId = await ownerStoryManagerId();
  return getStoryForManager(id, ownerId);
}

export async function listStoriesForManager(managerId: string): Promise<Story[]> {
  const rows = await sql<StoryRow>(
    `select ${STORY_COLUMNS} from stories where manager_id = $1 order by updated_at desc`,
    [managerId],
  );
  return rows.map(toStory);
}

export async function getStoryForManager(id: string, managerId: string): Promise<Story | null> {
  const rows = await sql<StoryRow>(
    `select ${STORY_COLUMNS} from stories where id = $1 and manager_id = $2`,
    [id, managerId],
  );
  return rows[0] ? toStory(rows[0]) : null;
}

/** Card preview / capture only (noindex routes). */
export async function getStoryByIdForPreview(id: string): Promise<Story | null> {
  const rows = await sql<StoryRow>(`select ${STORY_COLUMNS} from stories where id = $1`, [id]);
  return rows[0] ? toStory(rows[0]) : null;
}

/** All stories for noindex batch export capture (production PDF). */
export async function listStoriesForPreview(): Promise<Story[]> {
  const rows = await sql<StoryRow>(
    `select ${STORY_COLUMNS} from stories order by name asc`,
  );
  return rows.map(toStory);
}

export type StoryInput = {
  name: string;
  role: string;
  propertyName: string;
  locationLabel: string;
  placeId: string;
  sinceLabel: string;
  pronoun: Pronoun;
  quote: string;
  narrative: string;
  photos: StoryPhoto[];
  events: StoryEvent[];
  importFlags?: string[];
  narrativeIsDraft?: boolean;
};

export function parseStoryForm(formData: FormData): { input: StoryInput } | { error: string } {
  const name = clip(formData.get("name"), 80);
  if (!name) return { error: "Add the person's name." };
  const pronounValue = String(formData.get("pronoun") ?? "she");
  const pronoun = PRONOUNS.includes(pronounValue as Pronoun) ? (pronounValue as Pronoun) : "she";
  const placeIdRaw = String(formData.get("placeId") ?? "");
  let photos: StoryPhoto[] = [];
  let events: StoryEvent[] = [];
  try {
    photos = cleanPhotos(JSON.parse(String(formData.get("photos") ?? "[]")));
  } catch {
    return { error: "Those photographs could not be read. Try them again." };
  }
  try {
    events = cleanEvents(JSON.parse(String(formData.get("events") ?? "[]")));
  } catch {
    return { error: "The timeline could not be read. Try again." };
  }
  const narrativeIsDraft = formData.get("narrativeIsDraft") === "1";
  return {
    input: {
      name,
      role: clip(formData.get("role"), 80) || "Therapist",
      propertyName: clip(formData.get("propertyName"), 80),
      locationLabel: clip(formData.get("locationLabel"), 80),
      placeId: placeById(placeIdRaw) ? placeIdRaw : "",
      sinceLabel: clip(formData.get("sinceLabel"), 40),
      pronoun,
      quote: clip(formData.get("quote"), 400),
      narrative:
        typeof formData.get("narrative") === "string"
          ? String(formData.get("narrative")).trim().slice(0, 32_000)
          : "",
      photos,
      events,
      narrativeIsDraft,
    },
  };
}

/** Manager self-serve card — caps enforced; required fields may be empty (draft save). */
export function parseManagerStoryForm(
  formData: FormData,
): { input: StoryInput; managerSubmitted: boolean; complete: boolean } | { error: string } {
  let photos: StoryPhoto[] = [];
  try {
    photos = cleanPhotos(JSON.parse(String(formData.get("photos") ?? "[]")));
  } catch {
    return { error: "Those photographs could not be read. Try them again." };
  }

  const goalRaw = String(formData.get("goalDetail") ?? "");
  const clipped = clipManagerStoryFieldsForSave({
    name: String(formData.get("name") ?? ""),
    sinceLabel: String(formData.get("sinceLabel") ?? ""),
    quote: String(formData.get("quote") ?? ""),
    goalDetail: goalRaw,
    narrative: String(formData.get("narrative") ?? ""),
    photos,
  });
  if (!clipped.ok) return { error: clipped.error };

  const { fields } = clipped;
  const missing = managerMissingRequiredFields(fields);
  const complete = missing.length === 0;

  const pronounValue = String(formData.get("pronoun") ?? "she");
  const pronoun = PRONOUNS.includes(pronounValue as Pronoun) ? (pronounValue as Pronoun) : "she";
  const placeIdRaw = String(formData.get("placeId") ?? "");
  const existingGoalId = String(formData.get("goalEventId") ?? "").trim() || undefined;

  const goalEvents =
    fields.goalDetail.trim().length > 0
      ? [managerGoalEvent(fields.goalDetail, existingGoalId)]
      : existingGoalId
        ? [managerGoalEvent("", existingGoalId)]
        : [];

  let importFlags: string[] = [];
  try {
    const raw = JSON.parse(String(formData.get("importFlags") ?? "[]"));
    if (Array.isArray(raw)) importFlags = raw.filter((f): f is string => typeof f === "string");
  } catch {
    importFlags = [];
  }
  if (!importFlags.includes(MANAGER_CARD_FLAG)) importFlags = [...importFlags, MANAGER_CARD_FLAG];

  return {
    managerSubmitted: complete,
    complete,
    input: {
      name: fields.name,
      role: clip(formData.get("role"), 80) || "Therapist",
      propertyName: clip(formData.get("propertyName"), 80),
      locationLabel: clip(formData.get("locationLabel"), 80),
      placeId: placeById(placeIdRaw) ? placeIdRaw : "",
      sinceLabel: fields.sinceLabel,
      pronoun,
      quote: fields.quote,
      narrative: fields.narrative,
      photos: fields.photos,
      events: goalEvents,
      importFlags,
      narrativeIsDraft: !complete,
    },
  };
}

export async function insertStory(
  _managerId: string | null,
  input: StoryInput,
  opts?: { managerSubmitted?: boolean },
): Promise<string> {
  const managerId = _managerId ?? (await ownerStoryManagerId());
  const id = crypto.randomUUID();
  await sql(
    `insert into stories (
      id, manager_id, name, role, property_name, location_label, place_id,
      since_label, pronoun, quote, narrative, photos, events, import_flags, narrative_is_draft,
      manager_submitted
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13::jsonb,$14::jsonb,$15,$16)`,
    [
      id,
      managerId,
      input.name,
      input.role,
      input.propertyName,
      input.locationLabel,
      input.placeId,
      input.sinceLabel,
      input.pronoun,
      input.quote,
      input.narrative,
      JSON.stringify(input.photos),
      JSON.stringify(input.events),
      JSON.stringify(input.importFlags ?? []),
      Boolean(input.narrativeIsDraft),
      Boolean(opts?.managerSubmitted),
    ],
  );
  return id;
}

export async function updateStory(
  id: string,
  _managerId: string | null,
  input: StoryInput,
  opts?: { managerSubmitted?: boolean },
): Promise<boolean> {
  const managerId = _managerId ?? (await ownerStoryManagerId());
  const rows = await sql<{ id: string }>(
    `update stories set
      name = $3,
      role = $4,
      property_name = $5,
      location_label = $6,
      place_id = $7,
      since_label = $8,
      pronoun = $9,
      quote = $10,
      narrative = $11,
      photos = $12::jsonb,
      events = $13::jsonb,
      import_flags = $14::jsonb,
      narrative_is_draft = $15,
      manager_submitted = coalesce($16, manager_submitted),
      updated_at = now()
    where id = $1 and manager_id = $2
    returning id`,
    [
      id,
      managerId,
      input.name,
      input.role,
      input.propertyName,
      input.locationLabel,
      input.placeId,
      input.sinceLabel,
      input.pronoun,
      input.quote,
      input.narrative,
      JSON.stringify(input.photos),
      JSON.stringify(input.events),
      JSON.stringify(input.importFlags ?? []),
      Boolean(input.narrativeIsDraft),
      opts?.managerSubmitted === undefined ? null : opts.managerSubmitted,
    ],
  );
  return rows.length > 0;
}

export async function clearImportFlags(id: string): Promise<void> {
  const ownerId = await ownerStoryManagerId();
  await sql(`update stories set import_flags = '[]'::jsonb where id = $1 and manager_id = $2`, [id, ownerId]);
}