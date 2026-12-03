"use client";

import { useActionState, useMemo, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { deleteStory, saveStory, type FormState } from "@/lib/actions";
import { draftNarrative } from "@/lib/narrative";
import { PLACES, placeById } from "@/lib/places";
import { RESORTS, resortByName } from "@/lib/resorts";
import { PhotoEditor } from "@/components/framed-photo";
import { CardFront } from "@/components/story-card";
import { STORY_CARD_CHAR_LIMIT_B, STORY_CARD_EDITOR_MAX_CHARS } from "@/lib/card-constants";
import { useCardContentFit } from "@/hooks/use-card-content-fit";
import { SheetScaler } from "@/components/sheet-scaler";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  KIND_LABEL,
  MAX_PHOTO_DATA_URL,
  MAX_PHOTOS,
  PHOTO_MAX_EDGE,
  PHOTO_SIZE_LABEL,
  ROLES,
  blankEvent,
  cardTimelineEvents,
  eventMonth,
  formatEventDate,
  formatSince,
  photoFromSrc,
  toMonthValue,
  type EventKind,
  type Pronoun,
  type Story,
  type StoryEvent,
  type StoryPhoto,
} from "@/lib/types";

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
  narrativeIsDraft?: boolean;
};

async function compressImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Choose a photograph.");
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error("That photograph is too heavy to prepare. A normal camera photo is enough.");
  }
  const bitmap = await createImageBitmap(file);
  const steps = [
    { edge: PHOTO_MAX_EDGE, quality: 0.72 },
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

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      disabled={pending}
      className="h-11 rounded-full bg-[#1e4038] px-5 text-[#f6f1e6] hover:bg-[#16332d]"
    >
      {pending ? "Saving…" : "Save and open the card"}
    </Button>
  );
}

export function StoryForm({
  initial,
  showReviewNotes = true,
}: {
  initial: Draft;
  showReviewNotes?: boolean;
}) {
  const [state, action] = useActionState(saveStory, null as FormState);
  const [name, setName] = useState(initial.name);
  const [role, setRole] = useState(initial.role);
  const [propertyName, setPropertyName] = useState(initial.propertyName);
  const [locationLabel, setLocationLabel] = useState(initial.locationLabel);
  const [placeId, setPlaceId] = useState(initial.placeId);
  const parsedSince = toMonthValue(initial.sinceLabel);
  const [sinceLabel, setSinceLabel] = useState(parsedSince);
  const [pronoun, setPronoun] = useState<Pronoun>(initial.pronoun);
  const [quote, setQuote] = useState(initial.quote);
  const [narrative, setNarrative] = useState(initial.narrative);
  const [narrativeIsDraft, setNarrativeIsDraft] = useState(Boolean(initial.narrativeIsDraft));
  const [photos, setPhotos] = useState(initial.photos);
  const [events, setEvents] = useState<StoryEvent[]>(
    (initial.events.length ? initial.events : [blankEvent()]).map(eventMonth),
  );
  const [photoError, setPhotoError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const previewCardRef = useRef<HTMLDivElement>(null);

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
      events: cardTimelineEvents(events),
      importFlags: initial.importFlags ?? [],
      narrativeIsDraft,
      updatedAt: "",
    }),
    [
      events,
      initial.id,
      initial.importFlags,
      initial.sinceLabel,
      locationLabel,
      name,
      narrative,
      narrativeIsDraft,
      photos,
      placeId,
      pronoun,
      propertyName,
      quote,
      role,
      sinceLabel,
    ],
  );

  const contentFit = useCardContentFit(previewCardRef, `${narrative.length}|${quote}|${photos.length}`);

  function updateEvent(id: string, patch: Partial<StoryEvent>) {
    setEvents((current) => current.map((event) => (event.id === id ? { ...event, ...patch } : event)));
  }

  function moveEvent(index: number, direction: -1 | 1) {
    setEvents((current) => {
      const next = index + direction;
      if (next < 0 || next >= current.length) return current;
      const copy = [...current];
      const [item] = copy.splice(index, 1);
      copy.splice(next, 0, item);
      return copy;
    });
  }

  async function onPhotos(fileList: FileList | null) {
    if (!fileList?.length) return;
    setPhotoError("");
    const room = MAX_PHOTOS - photos.length;
    const files = Array.from(fileList).slice(0, room);
    try {
      const next: StoryPhoto[] = [];
      for (const file of files) {
        next.push(photoFromSrc(await compressImage(file)));
      }
      setPhotos((current) => [...current, ...next].slice(0, 4));
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "Could not add that photograph.");
    }
  }

  return (
    <div className="grid items-start gap-10 xl:grid-cols-[minmax(0,40rem)_minmax(18rem,1fr)]">
      <form action={action} className="space-y-8">
        {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}
        <input type="hidden" name="photos" value={JSON.stringify(photos)} />
        <input type="hidden" name="events" value={JSON.stringify(events)} />
        <input type="hidden" name="narrativeIsDraft" value={narrativeIsDraft ? "1" : "0"} />

        <section className="space-y-4">
          <div>
            <h2 className="font-display text-3xl text-[#1a3f36]">The person</h2>
            <p className="mt-1 text-sm leading-relaxed text-[#5e6b64]">
              The name, where they work today, and when they started with Mandara.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" required value={name} onChange={(event) => setName(event.target.value)} className="h-11 bg-[#f7f3ea]" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="role">Role</Label>
              <select
                id="role"
                name="role"
                value={role}
                onChange={(event) => setRole(event.target.value)}
                className="h-11 w-full rounded-lg border border-[#ddcfba] bg-[#f7f3ea] px-3 text-sm"
              >
                {(ROLES as readonly string[]).includes(role) ? null : <option value={role}>{role}</option>}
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
                onChange={(event) => setPronoun(event.target.value as Pronoun)}
                className="h-11 w-full rounded-lg border border-[#ddcfba] bg-[#f7f3ea] px-3 text-sm"
              >
                <option value="she">She</option>
                <option value="he">He</option>
                <option value="they">They</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="propertyName">Resort</Label>
              <select
                id="propertyName"
                name="propertyName"
                value={propertyName}
                onChange={(event) => {
                  const name = event.target.value;
                  setPropertyName(name);
                  const resort = resortByName(name);
                  if (!resort) return;
                  setPlaceId(resort.placeId);
                  setLocationLabel(resort.location);
                }}
                className="h-11 w-full rounded-lg border border-[#ddcfba] bg-[#f7f3ea] px-3 text-sm"
              >
                {!propertyName ? <option value="">Choose a resort</option> : null}
                {propertyName && !resortByName(propertyName) ? <option value={propertyName}>{propertyName}</option> : null}
                {RESORTS.map((resort) => (
                  <option key={resort.name} value={resort.name}>
                    {resort.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="locationLabel">Place name on the card</Label>
              <Input
                id="locationLabel"
                name="locationLabel"
                value={locationLabel}
                onChange={(event) => setLocationLabel(event.target.value)}
                placeholder="Malé"
                className="h-11 bg-[#f7f3ea]"
              />
            </div>
            <input type="hidden" name="placeId" value={placeId} />
            <div className="space-y-1.5">
              <Label htmlFor="sinceLabel">With Mandara since</Label>
              <Input
                id="sinceLabel"
                name={sinceLabel ? "sinceLabel" : undefined}
                type="month"
                value={sinceLabel}
                onChange={(event) => setSinceLabel(event.target.value)}
                className="h-11 bg-[#f7f3ea]"
              />
              {!sinceLabel && initial.sinceLabel ? (
                <input type="hidden" name="sinceLabel" value={initial.sinceLabel} />
              ) : null}
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <div>
            <h2 className="font-display text-3xl text-[#1a3f36]">The quote</h2>
            <p className="mt-1 text-sm text-[#5e6b64]">A short line, in their own voice. Two lines fit on the wall card.</p>
          </div>
          <Textarea
            name="quote"
            value={quote}
            onChange={(event) => setQuote(event.target.value)}
            maxLength={400}
            rows={4}
            placeholder="I believe this journey…"
            className="min-h-28 bg-[#f7f3ea] text-base"
          />
          <p className="text-xs text-[#7a6d5e]">{quote.length}/400</p>
        </section>

        <section className="space-y-3">
          <div>
            <h2 className="font-display text-3xl text-[#1a3f36]">Photographs</h2>
            <p className="mt-1 text-sm text-[#5e6b64]">
              Up to three, in a row across the top of the card. Each one is reduced to under {PHOTO_SIZE_LABEL}, which is enough for a sharp print at this size. Drag to choose the part that shows. If a frame is empty, the card fills it with a colour block.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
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
            {photos.length < MAX_PHOTOS ? (
              <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#d3c4ae] bg-[#f7f3ea] px-4 text-center text-sm text-[#5e6b64]">
                Add a photo
                <span className="mt-1 text-xs">Reduced to under {PHOTO_SIZE_LABEL}</span>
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
        </section>

        <section className="space-y-4">
          <div>
            <h2 className="font-display text-3xl text-[#1a3f36]">Timeline</h2>
            <p className="mt-1 text-sm leading-relaxed text-[#5e6b64]">
              Month and year only. When they started training, each place they worked, what they achieved, and what is next.
              On the card they read across, under the story.
            </p>
          </div>
          <ol className="space-y-4">
            {events.map((event, index) => (
              <li key={event.id} className="rounded-2xl border border-[#e4d8c8] bg-[#f7f3ea]/70 p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <p className="text-xs tracking-[0.16em] text-[#6d6458] uppercase">Moment {index + 1}</p>
                  <div className="flex gap-1">
                    <Button type="button" variant="ghost" size="sm" onClick={() => moveEvent(index, -1)} disabled={index === 0}>
                      Up
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => moveEvent(index, 1)}
                      disabled={index === events.length - 1}
                    >
                      Down
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setEvents((current) => current.filter((item) => item.id !== event.id))}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Kind</Label>
                    <select
                      value={event.kind}
                      onChange={(change) => updateEvent(event.id, { kind: change.target.value as EventKind })}
                      className="h-10 w-full rounded-lg border border-[#ddcfba] bg-white px-3 text-sm"
                    >
                      {(Object.keys(KIND_LABEL) as EventKind[]).map((kind) => (
                        <option key={kind} value={kind}>
                          {KIND_LABEL[kind]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Month</Label>
                    <Input
                      type="month"
                      value={toMonthValue(event.date)}
                      onChange={(change) => {
                        const date = change.target.value;
                        updateEvent(event.id, {
                          date,
                          dateLabel: date ? formatEventDate({ ...event, date, dateLabel: "" }) : "",
                        });
                      }}
                      className="h-10 bg-white"
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>What happened</Label>
                    <Input
                      value={event.title}
                      onChange={(change) => updateEvent(event.id, { title: change.target.value })}
                      placeholder="Training begins in Sanur, Bali"
                      className="h-10 bg-white"
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>A little more</Label>
                    <Input
                      value={event.detail}
                      onChange={(change) => updateEvent(event.id, { detail: change.target.value })}
                      placeholder="about three months including OJT"
                      className="h-10 bg-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Where</Label>
                    <select
                      value={event.placeId}
                      onChange={(change) => {
                        const next = change.target.value;
                        const place = placeById(next);
                        const previous = placeById(event.placeId);
                        const patch: Partial<StoryEvent> = { placeId: next };
                        if (place && (!event.placeLabel || event.placeLabel === previous?.name)) {
                          patch.placeLabel = place.name;
                        }
                        updateEvent(event.id, patch);
                      }}
                      className="h-10 w-full rounded-lg border border-[#ddcfba] bg-white px-3 text-sm"
                    >
                      <option value="">Leave blank</option>
                      {PLACES.map((place) => (
                        <option key={place.id} value={place.id}>
                          {place.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Place, as printed</Label>
                    <Input
                      value={event.placeLabel}
                      onChange={(change) => updateEvent(event.id, { placeLabel: change.target.value })}
                      placeholder="Sanur, Bali"
                      className="h-10 bg-white"
                    />
                  </div>
                </div>
              </li>
            ))}
          </ol>
          {events.length < 8 ? (
            <Button
              type="button"
              variant="outline"
              className="rounded-full border-[#d3c4ae] bg-transparent"
              onClick={() => setEvents((current) => [...current, blankEvent(current.length ? "posting" : "training")])}
            >
              Add a moment
            </Button>
          ) : (
            <p className="text-sm text-[#6d6458]">Eight moments is the limit.</p>
          )}
        </section>

        <section className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-3xl text-[#1a3f36]">The paragraph</h2>
              <p className="mt-1 text-sm text-[#5e6b64]">
                This is the story printed on the card, under the quote. About six lines fit.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              className="rounded-full border-[#d3c4ae]"
              onClick={() => {
                setNarrative(
                  draftNarrative({
                    name,
                    sinceLabel: formatSince(sinceLabel || initial.sinceLabel),
                    pronoun,
                    events,
                  }),
                );
                setNarrativeIsDraft(true);
              }}
            >
              Draft from the timeline
            </Button>
          </div>
          <Textarea
            name="narrative"
            value={narrative}
            onChange={(event) => {
              setNarrative(event.target.value.slice(0, STORY_CARD_EDITOR_MAX_CHARS));
              setNarrativeIsDraft(false);
            }}
            maxLength={STORY_CARD_EDITOR_MAX_CHARS}
            rows={10}
            className="min-h-40 bg-[#f7f3ea] text-base [overflow-wrap:anywhere]"
          />
          <p className={`text-xs ${contentFit.storyOverflow ? "font-medium text-[#b33a12]" : "text-[#7a6d5e]"}`}>
            {narrative.length.toLocaleString("en-US")} characters
            {contentFit.storyOverflow ? (
              <span className="ml-2">— too long for the card (safe guide ≈ {STORY_CARD_CHAR_LIMIT_B.toLocaleString("en-US")})</span>
            ) : (
              <span className="ml-2">· fits the preview</span>
            )}
            {narrativeIsDraft ? (
              <span className="ml-2 font-medium text-[#8a623c]">· Draft from timeline — edit before printing</span>
            ) : null}
          </p>
          {contentFit.storyOverflow ? (
            <p className="text-sm text-[#b33a12]" role="status">
              This story runs past the bottom of the card. Shorten it before printing or exporting.
            </p>
          ) : null}
        </section>

        {state?.error ? (
          <p className="rounded-xl bg-[#f6e4d8] px-3 py-2 text-sm text-[#6b3a28]" role="alert">
            {state.error}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <SaveButton />
          {initial.id ? (
            <Link href={`/desk/${initial.id}/card`} className="text-sm text-[#1e4038] underline-offset-4 hover:underline">
              Open the card without saving
            </Link>
          ) : null}
        </div>
      </form>

      <aside className="no-print min-w-0 space-y-4 xl:sticky xl:top-6">
        <p className="text-[11px] tracking-[0.18em] text-[#6d6458] uppercase">Wall card, as you type</p>
        <SheetScaler>
          <div ref={previewCardRef}>
            <CardFront story={preview} showReviewNotes={showReviewNotes} />
          </div>
        </SheetScaler>
        {initial.id ? (
          <div className="rounded-2xl border border-[#e4d8c8] p-4">
            {confirmDelete ? (
              <form action={deleteStory} className="flex flex-wrap gap-2">
                <input type="hidden" name="id" value={initial.id} />
                <Button type="submit" variant="destructive" className="rounded-full">
                  Delete this story
                </Button>
                <Button type="button" variant="outline" className="rounded-full" onClick={() => setConfirmDelete(false)}>
                  Keep it
                </Button>
              </form>
            ) : (
              <button type="button" className="text-sm text-[#8a4b3a] underline-offset-4 hover:underline" onClick={() => setConfirmDelete(true)}>
                Delete this story
              </button>
            )}
          </div>
        ) : null}
      </aside>
    </div>
  );
}
