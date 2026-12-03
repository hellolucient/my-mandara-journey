"use client";

import { useActionState, useMemo, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { saveManagerStory, type FormState } from "@/lib/actions";
import {
  MANAGER_GOAL_CHAR_LIMIT,
  MANAGER_MAX_PHOTOS,
  MANAGER_NAME_CHAR_LIMIT,
  MANAGER_QUOTE_CHAR_LIMIT,
} from "@/lib/manager-card-limits";
import { managerGoalDetail } from "@/lib/manager-goal";
import {
  MANAGER_FIELD_LABELS,
  managerMissingRequiredFields,
  type ManagerRequiredField,
} from "@/lib/manager-story-validate";
import { RESORTS, resortByName } from "@/lib/resorts";
import { PhotoEditor } from "@/components/framed-photo";
import { CardFront } from "@/components/story-card";
import { CardDownloadActions } from "@/components/card-download-actions";
import { ManagerCardStatusBadge } from "@/components/manager-card-status-badge";
import { SheetScaler } from "@/components/sheet-scaler";
import { useCardContentFit } from "@/hooks/use-card-content-fit";
import { STORY_CARD_CHAR_LIMIT_B, STORY_CARD_EDITOR_MAX_CHARS } from "@/lib/card-constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  MAX_PHOTO_DATA_URL,
  PHOTO_MAX_EDGE,
  ROLES,
  formatSince,
  photoFromSrc,
  toMonthValue,
  type Pronoun,
  type Story,
  type StoryEvent,
  type StoryPhoto,
} from "@/lib/types";

const MANAGER_PHOTO_MAX_EDGE = PHOTO_MAX_EDGE;

async function compressImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Choose a photograph.");
  if (file.size > 12 * 1024 * 1024) throw new Error("That photograph is too heavy to prepare.");
  const bitmap = await createImageBitmap(file);
  const steps = [
    { edge: MANAGER_PHOTO_MAX_EDGE, quality: 0.72 },
    { edge: 720, quality: 0.64 },
    { edge: 560, quality: 0.56 },
  ];
  try {
    for (const step of steps) {
      const scale = Math.min(1, step.edge / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Could not prepare that photograph.");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const url = canvas.toDataURL("image/jpeg", step.quality);
      if (url.length <= MAX_PHOTO_DATA_URL) return url;
    }
  } finally {
    bitmap.close();
  }
  throw new Error("That photograph could not be reduced for the card. Try another one.");
}

type Draft = {
  id?: string;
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
  managerSubmitted?: boolean;
};

function fieldHighlight(missing: ManagerRequiredField[], key: ManagerRequiredField): string {
  return missing.includes(key)
    ? "ring-2 ring-[#c97b52] ring-offset-2 ring-offset-[#faf6ed] border-[#c97b52]"
    : "border-[#ddcfba]";
}

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      disabled={pending}
      className="h-11 rounded-full bg-[#1e4038] px-5 text-[#f6f1e6] hover:bg-[#16332d]"
    >
      {pending ? "Saving…" : "Save"}
    </Button>
  );
}

type ManagerStoryFormProps = {
  initial: Draft;
  saveAction?: (prev: FormState, formData: FormData) => Promise<FormState>;
  lockProperty?: boolean;
  backHref?: string;
  cardPathPrefix?: string;
};

export function ManagerStoryForm({
  initial,
  saveAction = saveManagerStory,
  lockProperty = false,
  backHref = "/desk",
  cardPathPrefix = "/desk/manager",
}: ManagerStoryFormProps) {
  const [state, action] = useActionState(saveAction, null as FormState);
  const [name, setName] = useState(initial.name);
  const [role, setRole] = useState(initial.role || "Therapist");
  const [propertyName, setPropertyName] = useState(initial.propertyName);
  const [locationLabel, setLocationLabel] = useState(initial.locationLabel);
  const [placeId, setPlaceId] = useState(initial.placeId);
  const [sinceLabel, setSinceLabel] = useState(toMonthValue(initial.sinceLabel));
  const [pronoun, setPronoun] = useState<Pronoun>(initial.pronoun);
  const [quote, setQuote] = useState(initial.quote);
  const [goalDetail, setGoalDetail] = useState(managerGoalDetail(initial.events));
  const [narrative, setNarrative] = useState(initial.narrative);
  const [photos, setPhotos] = useState(initial.photos);
  const [photoError, setPhotoError] = useState("");

  const goalEventId =
    initial.events.find((e) => e.kind === "achievement")?.id ??
    initial.events.find((e) => e.detail.trim())?.id ??
    "";

  const missing = useMemo(
    () =>
      managerMissingRequiredFields({
        name,
        sinceLabel,
        quote,
        goalDetail,
        narrative,
        photos,
      }),
    [goalDetail, name, narrative, photos, quote, sinceLabel],
  );

  const fieldsComplete = missing.length === 0;
  const previewCardRef = useRef<HTMLDivElement>(null);
  const fitVersion = `${narrative.length}|${quote}|${goalDetail}|${photos.map((p) => `${p.src?.length}:${p.zoom}`).join(",")}`;
  const contentFit = useCardContentFit(previewCardRef, fitVersion);
  const fitsCard = contentFit.fits;
  const complete = fieldsComplete && fitsCard;

  const preview = useMemo<Story>(
    () => ({
      id: initial.id ?? "draft",
      managerId: "",
      name,
      role,
      propertyName,
      locationLabel,
      placeId,
      sinceLabel: sinceLabel || initial.sinceLabel,
      pronoun,
      quote,
      narrative,
      photos,
      events: goalDetail.trim()
        ? [
            {
              id: goalEventId || "draft-goal",
              kind: "achievement",
              title: "Goal",
              detail: goalDetail,
              dateLabel: "",
              date: "",
              placeId: "",
              placeLabel: "",
            },
          ]
        : [],
      importFlags: initial.importFlags ?? [],
      narrativeIsDraft: !complete,
      managerSubmitted: complete,
      updatedAt: "",
    }),
    [
      complete,
      goalDetail,
      goalEventId,
      initial.id,
      initial.importFlags,
      initial.sinceLabel,
      locationLabel,
      name,
      narrative,
      photos,
      placeId,
      pronoun,
      propertyName,
      quote,
      role,
      sinceLabel,
    ],
  );

  async function onPhotos(fileList: FileList | null) {
    if (!fileList?.length) return;
    setPhotoError("");
    const room = MANAGER_MAX_PHOTOS - photos.length;
    if (room <= 0) return;
    const files = Array.from(fileList).slice(0, room);
    try {
      const next: StoryPhoto[] = [];
      for (const file of files) {
        next.push(photoFromSrc(await compressImage(file)));
      }
      setPhotos((current) => [...current, ...next].slice(0, MANAGER_MAX_PHOTOS));
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "Could not add that photograph.");
    }
  }

  return (
    <div className="grid items-start gap-10 xl:grid-cols-[minmax(0,36rem)_794px]">
      <form action={action} className="space-y-8">
        {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}
        <input type="hidden" name="photos" value={JSON.stringify(photos)} />
        <input type="hidden" name="importFlags" value={JSON.stringify(initial.importFlags ?? [])} />
        {goalEventId ? <input type="hidden" name="goalEventId" value={goalEventId} /> : null}
        <input type="hidden" name="placeId" value={placeId} />

        {missing.length > 0 ? (
          <div
            role="status"
            className="rounded-2xl border border-[#e0b896] bg-[#fff8f0] px-4 py-3 text-sm text-[#6b3a28]"
          >
            <strong className="font-medium">
              {missing.length} required field{missing.length === 1 ? "" : "s"} missing
            </strong>
            <span className="text-[#8a623c]"> — you can still save a draft. Export unlocks when everything is filled.</span>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#dce8e2] bg-[#f0f6f3] px-4 py-3 text-sm text-[#1e4038]">
            All required fields are filled. You can save and export this card.
          </div>
        )}

        {state?.error ? (
          <p className="rounded-2xl border border-[#e0b896] bg-[#fff8f0] px-4 py-3 text-sm text-[#6b3a28]">{state.error}</p>
        ) : null}

        <section className="space-y-4">
          <MotionHeader title="The person" hint="Name and where they work — all required for a complete card." />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="name">
                Name <ReqLabel missing={missing} field="name" />
              </Label>
              <Input
                id="name"
                name="name"
                value={name}
                maxLength={MANAGER_NAME_CHAR_LIMIT}
                onChange={(e) => setName(e.target.value)}
                className={`h-11 bg-[#f7f3ea] ${fieldHighlight(missing, "name")}`}
              />
              <p className="text-xs text-[#7a6d5e]">
                {name.length}/{MANAGER_NAME_CHAR_LIMIT}
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="role">Role</Label>
              <select
                id="role"
                name="role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#ddcfba] bg-[#f7f3ea] px-3 text-sm"
              >
                {ROLES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pronoun">Story voice</Label>
              <select
                id="pronoun"
                name="pronoun"
                value={pronoun}
                onChange={(e) => setPronoun(e.target.value as Pronoun)}
                className="h-11 w-full rounded-lg border border-[#ddcfba] bg-[#f7f3ea] px-3 text-sm"
              >
                <option value="she">She</option>
                <option value="he">He</option>
                <option value="they">They</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="propertyName">Resort</Label>
              {lockProperty ? (
                <>
                  <input type="hidden" name="propertyName" value={propertyName} />
                  <p className="rounded-lg border border-[#ddcfba] bg-[#ede8dc] px-3 py-2.5 text-sm text-[#3d4f48]">
                    {propertyName || "Your spa"}
                  </p>
                </>
              ) : (
                <select
                  id="propertyName"
                  name="propertyName"
                  value={propertyName}
                  onChange={(e) => {
                    const value = e.target.value;
                    setPropertyName(value);
                    const resort = resortByName(value);
                    if (!resort) return;
                    setPlaceId(resort.placeId);
                    setLocationLabel(resort.location);
                  }}
                  className="h-11 w-full rounded-lg border border-[#ddcfba] bg-[#f7f3ea] px-3 text-sm"
                >
                  {!propertyName ? <option value="">Choose a resort</option> : null}
                  {RESORTS.map((resort) => (
                    <option key={resort.name} value={resort.name}>
                      {resort.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="locationLabel">Place name on the card</Label>
              <Input
                id="locationLabel"
                name="locationLabel"
                value={locationLabel}
                onChange={(e) => setLocationLabel(e.target.value)}
                className="h-11 bg-[#f7f3ea]"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sinceLabel">
                With Mandara since <ReqLabel missing={missing} field="sinceLabel" />
              </Label>
              <Input
                id="sinceLabel"
                name="sinceLabel"
                type="month"
                value={sinceLabel}
                onChange={(e) => setSinceLabel(e.target.value)}
                className={`h-11 bg-[#f7f3ea] ${fieldHighlight(missing, "sinceLabel")}`}
              />
              {sinceLabel ? <p className="text-xs text-[#7a6d5e]">{formatSince(sinceLabel)}</p> : null}
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <MotionHeader title="Quote" hint="Two lines on the card." />
          <Textarea
            name="quote"
            value={quote}
            onChange={(e) => setQuote(e.target.value.slice(0, MANAGER_QUOTE_CHAR_LIMIT))}
            maxLength={MANAGER_QUOTE_CHAR_LIMIT}
            rows={3}
            className={`min-h-24 bg-[#f7f3ea] text-base ${fieldHighlight(missing, "quote")}`}
          />
          <p className="text-xs text-[#7a6d5e]">
            {quote.length}/{MANAGER_QUOTE_CHAR_LIMIT}
            <ReqLabel missing={missing} field="quote" className="ml-2" />
          </p>
        </section>

        <section className="space-y-3">
          <MotionHeader title="Goal / achievement" hint="One line under the quote." />
          <Textarea
            name="goalDetail"
            value={goalDetail}
            onChange={(e) => setGoalDetail(e.target.value.slice(0, MANAGER_GOAL_CHAR_LIMIT))}
            maxLength={MANAGER_GOAL_CHAR_LIMIT}
            rows={2}
            className={`min-h-20 bg-[#f7f3ea] text-base ${fieldHighlight(missing, "goalDetail")}`}
          />
          <p className="text-xs text-[#7a6d5e]">
            {goalDetail.length}/{MANAGER_GOAL_CHAR_LIMIT}
            <ReqLabel missing={missing} field="goalDetail" className="ml-2" />
          </p>
        </section>

        <section className="space-y-3">
          <MotionHeader title="Story" hint="Fills the right column on layout B." />
          <Textarea
            name="narrative"
            value={narrative}
            onChange={(e) => setNarrative(e.target.value.slice(0, STORY_CARD_EDITOR_MAX_CHARS))}
            maxLength={STORY_CARD_EDITOR_MAX_CHARS}
            rows={12}
            className={`min-h-48 bg-[#f7f3ea] text-base leading-relaxed [overflow-wrap:anywhere] ${fieldHighlight(missing, "narrative")}`}
          />
          <p
            data-verify-editor-story-counter
            data-story-overflow={contentFit.storyOverflow ? "1" : "0"}
            className={`text-xs ${contentFit.storyOverflow ? "font-medium text-[#b33a12]" : "text-[#7a6d5e]"}`}
          >
            {narrative.length.toLocaleString("en-US")} characters
            {contentFit.storyOverflow ? (
              <span className="ml-2">
                — too long for the card
                {narrative.length <= STORY_CARD_CHAR_LIMIT_B ? " (preview measurement)" : ""}
                {narrative.length > STORY_CARD_CHAR_LIMIT_B
                  ? ` (over ${STORY_CARD_CHAR_LIMIT_B.toLocaleString("en-US")} char guide)`
                  : ""}
              </span>
            ) : (
              <span className="ml-2 text-[#3d6b5c]">
                · fits the card preview
                {narrative.length > STORY_CARD_CHAR_LIMIT_B
                  ? ` (above ${STORY_CARD_CHAR_LIMIT_B.toLocaleString("en-US")} char guide — DOM still fits)`
                  : ""}
              </span>
            )}
            <ReqLabel missing={missing} field="narrative" className="ml-2" />
          </p>
          {contentFit.storyOverflow ? (
            <p className="text-sm text-[#b33a12]" role="status">
              This story runs past the bottom of the card. Shorten it before you mark the card complete or export.
            </p>
          ) : null}
          {contentFit.quoteOverflow ? (
            <p className="text-sm text-[#b33a12]" role="status">
              The quote does not fit in the identity block. Shorten the quote or goal line.
            </p>
          ) : null}
        </section>

        <section className="space-y-3">
          <MotionHeader title="Photographs" hint="One or two photos on layout B." />
          <div
            className={`grid gap-4 sm:grid-cols-2 rounded-2xl border bg-[#f7f3ea] p-4 ${photos.filter((p) => p.src?.trim()).length < 1 ? fieldHighlight(missing, "photos") : "border-[#ddcfba]"}`}
          >
            {photos.map((photo, index) => (
              <PhotoEditor
                key={`${index}-${photo.src.slice(0, 24)}`}
                photo={photo}
                onChange={(next) =>
                  setPhotos((current) => current.map((item, photoIndex) => (photoIndex === index ? next : item)))
                }
                onRemove={() => setPhotos((current) => current.filter((_, photoIndex) => photoIndex !== index))}
              />
            ))}
            {photos.length < MANAGER_MAX_PHOTOS ? (
              <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#d3c4ae] bg-[#faf6ed] px-4 text-center text-sm text-[#5e6b64]">
                Add a photo
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={(event) => {
                    void onPhotos(event.target.files);
                    event.target.value = "";
                  }}
                />
              </label>
            ) : null}
          </div>
          {photoError ? <p className="text-sm text-[#6b3a28]">{photoError}</p> : null}
          <p className="text-xs text-[#7a6d5e]">
            {photos.filter((p) => p.src?.trim()).length}/{MANAGER_MAX_PHOTOS} added
            <ReqLabel missing={missing} field="photos" className="ml-2" />
          </p>
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <SaveButton />
          <Link href={backHref} className="text-sm text-[#1e4038] underline-offset-4 hover:underline">
            Back to list
          </Link>
        </div>
      </form>

      <aside className="sticky top-6 w-full min-w-0 space-y-4 xl:w-[794px] xl:shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          <ManagerCardStatusBadge story={preview} />
          {initial.id ? (
            <Link
              href={`${cardPathPrefix}/${initial.id}/card`}
              className="text-sm text-[#1e4038] underline-offset-4 hover:underline"
            >
              Open full card
            </Link>
          ) : null}
        </div>
        <SheetScaler>
          <div ref={previewCardRef}>
            <CardFront story={preview} showReviewNotes={false} managerCard />
          </div>
        </SheetScaler>
        {initial.id ? (
          <div id={`card-export-${initial.id}`} className="sr-only" aria-hidden>
            <CardFront story={preview} showReviewNotes={false} managerCard />
          </div>
        ) : null}
        {initial.id ? (
          <CardDownloadActions
            storyId={initial.id}
            fileName={name || "mandara-card"}
            exportEnabled={complete}
            exportBlockedHint={
              !fitsCard
                ? "Story or quote is too long for the card — shorten it before exporting."
                : "Fill every required field before exporting."
            }
          />
        ) : null}
      </aside>
    </div>
  );
}

function MotionHeader({ title, hint }: { title: string; hint: string }) {
  return (
    <div>
      <h2 className="font-display text-3xl text-[#1a3f36]">{title}</h2>
      <p className="mt-1 text-sm leading-relaxed text-[#5e6b64]">{hint}</p>
    </div>
  );
}

function ReqLabel({
  missing,
  field,
  className = "",
}: {
  missing: ManagerRequiredField[];
  field: ManagerRequiredField;
  className?: string;
}) {
  if (!missing.includes(field)) return null;
  return (
    <span className={`text-[#c97b52] ${className}`}>
      ({MANAGER_FIELD_LABELS[field]} required)
    </span>
  );
}