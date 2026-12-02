import mammoth from "mammoth";
import JSZip from "jszip";
import { draftNarrative } from "@/lib/narrative";
import { resortByName, RESORTS } from "@/lib/resorts";
import {
  EVENT_KINDS,
  MAX_PHOTOS,
  PRONOUNS,
  photoFromSrc,
  toMonthValue,
  type EventKind,
  type Pronoun,
  type StoryEvent,
  type StoryPhoto,
} from "@/lib/types";
import { stripPhotoCaptionsFromNarrative } from "@/lib/photo-caption";
import type { StoryInput } from "@/lib/stories";

export type ParsedProfile = StoryInput & {
  sourceFile: string;
  flags: string[];
};

const FIELD_ALIASES: Record<string, string[]> = {
  name: ["name", "full name", "team member name"],
  role: ["role", "job title", "position"],
  propertyName: ["property / resort", "property", "resort", "property/resort"],
  locationLabel: ["location (on card)", "location", "place on card", "place name on the card"],
  sinceLabel: ["with mandara since", "started with mandara", "mandara since", "start date", "tenure"],
  pronoun: ["pronoun", "story voice", "pronoun (she/he/they)"],
  quote: ["quote", "their quote"],
  narrative: ["story", "story paragraph", "the story", "narrative"],
};

const TIMELINE_HEADER = ["timeline", "journey", "moments"];

function normalizeLabel(value: string): string {
  return value
    .replace(/\u00a0/g, " ")
    .replace(/[:\s]+$/g, "")
    .trim()
    .toLowerCase();
}

function fieldKey(label: string): keyof typeof FIELD_ALIASES | null {
  const key = normalizeLabel(label);
  for (const [field, aliases] of Object.entries(FIELD_ALIASES)) {
    if (aliases.some((alias) => key === alias || key.startsWith(`${alias}:`))) {
      return field as keyof typeof FIELD_ALIASES;
    }
  }
  if (key === "name") return "name";
  return null;
}

function parsePronoun(value: string): Pronoun {
  const v = value.trim().toLowerCase();
  if (v === "he" || v === "him") return "he";
  if (v === "they" || v === "them") return "they";
  if (PRONOUNS.includes(v as Pronoun)) return v as Pronoun;
  return "she";
}

function matchResort(name: string): { propertyName: string; locationLabel: string; placeId: string } {
  const trimmed = name.trim();
  if (!trimmed) return { propertyName: "", locationLabel: "", placeId: "" };
  const exact = resortByName(trimmed);
  if (exact) return { propertyName: exact.name, locationLabel: exact.location, placeId: exact.placeId };
  const lower = trimmed.toLowerCase();
  const partial = RESORTS.find((r) => r.name.toLowerCase().includes(lower) || lower.includes(r.name.toLowerCase()));
  if (partial) return { propertyName: partial.name, locationLabel: partial.location, placeId: partial.placeId };
  return { propertyName: trimmed, locationLabel: "", placeId: "" };
}

function parseTimelineLine(line: string): StoryEvent | null {
  const trimmed = line.replace(/^[-•*]\s*/, "").trim();
  if (!trimmed) return null;
  const parts = trimmed.split("|").map((p) => p.trim());
  let dateRaw = "";
  let kindRaw = "";
  let title = "";
  let detail = "";
  let placeLabel = "";
  if (parts.length >= 3) {
    dateRaw = parts[0] ?? "";
    kindRaw = parts[1] ?? "";
    title = parts[2] ?? "";
    detail = parts[3] ?? "";
    placeLabel = parts[4] ?? "";
  } else {
    const dateMatch = trimmed.match(/^(\d{4}-\d{2}|[A-Za-z]+\s+\d{4})\s*[—–-]\s*(.+)$/);
    if (dateMatch) {
      dateRaw = dateMatch[1];
      title = dateMatch[2];
    } else {
      title = trimmed;
    }
  }
  const kind = EVENT_KINDS.includes(kindRaw.toLowerCase() as EventKind)
    ? (kindRaw.toLowerCase() as EventKind)
    : kindRaw.toLowerCase().includes("train")
      ? "training"
      : kindRaw.toLowerCase().includes("next")
        ? "next"
        : kindRaw.toLowerCase().includes("achiev")
          ? "achievement"
          : "posting";
  const date = toMonthValue(dateRaw) || "";
  return {
    id: crypto.randomUUID(),
    kind,
    date,
    dateLabel: dateRaw,
    title: title.slice(0, 180),
    detail: detail.slice(0, 180),
    placeId: "",
    placeLabel: placeLabel.slice(0, 80),
  };
}

type RawDoc = { paragraphs: string[]; images: Uint8Array[] };

async function readDocxBuffer(buffer: Buffer): Promise<RawDoc> {
  const zip = await JSZip.loadAsync(buffer);
  const images: Uint8Array[] = [];
  const mediaPaths = Object.keys(zip.files).filter((n) => /^word\/media\/.+\.(jpe?g|png|gif|webp)$/i.test(n));
  const ordered: string[] = [];
  try {
    const docXml = (await zip.file("word/document.xml")?.async("string")) ?? "";
    const relsXml = (await zip.file("word/_rels/document.xml.rels")?.async("string")) ?? "";
    const targets = new Map<string, string>();
    for (const m of relsXml.matchAll(/<Relationship\b[^>]*>/g)) {
      const id = m[0].match(/\bId="([^"]+)"/)?.[1];
      const target = m[0].match(/\bTarget="([^"]+)"/)?.[1];
      if (id && target) targets.set(id, target);
    }
    for (const m of docXml.matchAll(/<a:blip\b[^>]*\br:embed="([^"]+)"/g)) {
      const target = targets.get(m[1]);
      if (!target) continue;
      const path = target.startsWith("/") ? target.slice(1) : `word/${target}`;
      if (mediaPaths.includes(path) && !ordered.includes(path)) ordered.push(path);
    }
  } catch {}
  const rest = mediaPaths
    .filter((n) => !ordered.includes(n))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  for (const name of [...ordered, ...rest]) {
    const file = zip.file(name);
    if (!file) continue;
    images.push(await file.async("uint8array"));
  }
  const result = await mammoth.extractRawText({ buffer });
  const paragraphs = result.value
    .split(/\n+/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  return { paragraphs, images };
}

function uint8ToDataUrl(data: Uint8Array): string | null {
  if (data.length < 32) return null;
  const isPng = data[0] === 0x89 && data[1] === 0x50;
  const mime = isPng ? "image/png" : "image/jpeg";
  const base64 = Buffer.from(data).toString("base64");
  const url = `data:${mime};base64,${base64}`;
  if (url.length > 1_400_000) return null;
  return url;
}

function extractFields(paragraphs: string[]): {
  fields: Partial<Record<keyof typeof FIELD_ALIASES, string>>;
  timelineLines: string[];
  inTimeline: boolean;
} {
  const fields: Partial<Record<keyof typeof FIELD_ALIASES, string>> = {};
  const timelineLines: string[] = [];
  let current: keyof typeof FIELD_ALIASES | null = null;
  let inTimeline = false;

  for (const paragraph of paragraphs) {
    const colon = paragraph.match(/^([^:]{2,80}):\s*(.*)$/);
    if (colon) {
      const key = fieldKey(colon[1]);
      const value = colon[2].trim();
      if (key) {
        current = key;
        inTimeline = false;
        if (value) fields[key] = value;
        if (TIMELINE_HEADER.includes(normalizeLabel(colon[1]))) {
          inTimeline = true;
          current = null;
        }
        continue;
      }
      if (TIMELINE_HEADER.includes(normalizeLabel(colon[1]))) {
        inTimeline = true;
        current = null;
        if (value) timelineLines.push(value);
        continue;
      }
    }
    if (inTimeline) {
      timelineLines.push(paragraph);
      continue;
    }
    if (current) {
      fields[current] = [fields[current], paragraph].filter(Boolean).join("\n");
    }
  }
  return { fields, timelineLines, inTimeline };
}

export async function parseProfileDocx(buffer: Buffer, sourceFile: string): Promise<ParsedProfile> {
  const { paragraphs, images } = await readDocxBuffer(buffer);
  const { fields, timelineLines } = extractFields(paragraphs);
  const flags: string[] = [];

  const name = (fields.name ?? "").trim();
  if (!name) flags.push("Name not found — add it in the editor.");

  const role = (fields.role ?? "").trim() || "Therapist";
  if (!fields.role?.trim()) flags.push("Role not found — defaulting to Therapist.");

  const resort = matchResort(fields.propertyName ?? "");
  if (!fields.propertyName?.trim()) flags.push("Property / resort not found.");
  const locationLabel = (fields.locationLabel ?? resort.locationLabel).trim();

  let sinceLabel = (fields.sinceLabel ?? "").trim();
  const sinceMonth = toMonthValue(sinceLabel);
  if (sinceLabel && !sinceMonth) flags.push("Start date could not be parsed — check ‘With Mandara since’.");
  if (sinceMonth) sinceLabel = sinceMonth;
  if (!sinceLabel) flags.push("With Mandara since not found.");

  const pronoun = fields.pronoun ? parsePronoun(fields.pronoun) : "she";
  const storyPresent = Boolean((fields.narrative ?? "").trim());
  if (!fields.pronoun?.trim() && !storyPresent) flags.push("Pronoun not found — using she.");

  const quote = (fields.quote ?? "").trim();
  if (!quote) flags.push("Quote not found.");

  let narrative = stripPhotoCaptionsFromNarrative((fields.narrative ?? "").trim());
  let narrativeIsDraft = false;

  const events = timelineLines
    .flatMap((block) => block.split(/\n/))
    .map(parseTimelineLine)
    .filter((e): e is StoryEvent => Boolean(e));
  if (events.length === 0) flags.push("No timeline entries found.");

  if (!narrative && events.length > 0) {
    narrative = draftNarrative({
      name,
      sinceLabel: fields.sinceLabel ?? sinceLabel,
      pronoun,
      events,
    });
    narrativeIsDraft = true;
    flags.push("Story paragraph missing — offered a draft from the timeline (marked as draft).");
  } else if (!narrative) {
    flags.push("Story paragraph not found.");
  }

  const photos: StoryPhoto[] = [];
  for (const image of images.slice(0, MAX_PHOTOS)) {
    const src = uint8ToDataUrl(image);
    if (src) photos.push(photoFromSrc(src));
  }
  if (photos.length === 0) flags.push("No photographs found in the document — add up to three in the editor.");
  else if (photos.length < Math.min(3, images.length)) {
    flags.push("Some embedded photos were too large or skipped.");
  }

  return {
    sourceFile,
    flags,
    name: name || "Unnamed",
    role,
    propertyName: resort.propertyName,
    locationLabel,
    placeId: resort.placeId,
    sinceLabel,
    pronoun,
    quote,
    narrative,
    photos,
    events,
    importFlags: flags,
    narrativeIsDraft,
  };
}

export const TEMPLATE_FIELD_ORDER = [
  "Name",
  "Role",
  "Property / Resort",
  "Location (on card)",
  "With Mandara since",
  "Pronoun (she/he/they)",
  "Quote",
  "Story",
  "Timeline",
] as const;