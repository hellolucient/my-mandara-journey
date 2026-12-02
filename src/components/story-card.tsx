import { MandaraCloudMotif } from "@/components/mandara-cloud-motif";
import { Mark } from "@/components/mark";
import { SheetScaler } from "@/components/sheet-scaler";
import { CARD_QUOTE_PLACEHOLDER, STORY_CARD_VISIBLE_CHAR_LIMIT } from "@/lib/card-constants";
import { narrativeForCard } from "@/lib/card-narrative";
import {
  DOT_COLORS,
  MAX_PHOTOS,
  formatEventDate,
  formatSince,
  type Story,
  type StoryEvent,
  type StoryPhoto,
} from "@/lib/types";

function clampLines(lines: number) {
  return {
    display: "-webkit-box",
    WebkitBoxOrient: "vertical" as const,
    WebkitLineClamp: lines,
    overflow: "hidden",
  };
}

const PHOTO_MAX_H_MM = 52;

const PHOTO_BAND_ROW =
  "mt-1 flex h-[54mm] w-full items-center justify-center gap-2 rounded-2xl bg-[#ebe4d6]/20 px-2 py-0.5";

/** Frame hugs image bounds (natural aspect, no letterbox plate). */
function TightPhotoFrame({ photo }: { photo: StoryPhoto }) {
  return (
    <div className="inline-block max-h-full max-w-full shrink-0 overflow-hidden rounded-[10px] border border-[#c4b59a] bg-[#f7f3ea]/50 p-px shadow-[0_1px_3px_rgba(30,64,56,0.1)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photo.src}
        alt=""
        draggable={false}
        className="block h-auto w-auto max-w-full object-contain"
        style={{ maxHeight: `${PHOTO_MAX_H_MM}mm` }}
      />
    </div>
  );
}

function PhotoBandDecor({ side }: { side: "left" | "right" }) {
  const mirror = side === "right" ? "scale-x-[-1]" : "";
  return (
    <div className={`flex min-h-0 flex-1 items-center justify-center px-0.5 ${mirror}`} aria-hidden>
      <MandaraCloudMotif className="h-[21mm] w-[28mm] max-w-[32%]" opacity={0.5} />
    </div>
  );
}

function CardBottomClouds() {
  return (
  <>
      <MandaraCloudMotif
        className="pointer-events-none absolute bottom-[5.5mm] left-[6mm] h-[9mm] w-[12mm]"
        opacity={0.28}
      />
      <MandaraCloudMotif
        className="pointer-events-none absolute right-[7mm] bottom-[8mm] h-[7mm] w-[9.5mm]"
        opacity={0.22}
      />
    </>
  );
}

function CardPhotos({ photos }: { photos: StoryPhoto[] }) {
  const shown = photos.slice(0, MAX_PHOTOS);
  if (shown.length === 0) return null;

  if (shown.length === 1) {
    return (
      <div className={PHOTO_BAND_ROW}>
        <PhotoBandDecor side="left" />
        <TightPhotoFrame photo={shown[0]} />
        <PhotoBandDecor side="right" />
      </div>
    );
  }

  if (shown.length === 2) {
    return (
      <div className={PHOTO_BAND_ROW}>
        <PhotoBandDecor side="left" />
        <div className="flex shrink-0 items-center justify-center gap-2">
          {shown.map((photo, index) => (
            <TightPhotoFrame key={index} photo={photo} />
          ))}
        </div>
        <PhotoBandDecor side="right" />
      </div>
    );
  }

  return (
    <div className="mt-1 grid h-[54mm] w-full grid-cols-3 items-center gap-2 rounded-2xl bg-[#ebe4d6]/20 px-2 py-0.5">
      {shown.map((photo, index) => (
        <div key={index} className="flex h-full items-center justify-center">
          <TightPhotoFrame photo={photo} />
        </div>
      ))}
    </div>
  );
}

function TimelineRow({ events, offset }: { events: StoryEvent[]; offset: number }) {
  return (
    <ol className="grid" style={{ gridTemplateColumns: `repeat(${events.length}, minmax(0, 1fr))` }}>
      {events.map((event, index) => {
        const color = event.kind === "next" ? "#1e4038" : DOT_COLORS[(offset + index) % DOT_COLORS.length];
        return (
          <li key={event.id} className="min-w-0 px-0.5 text-center">
            <p className="truncate text-[8px] leading-none font-semibold tracking-[0.04em] uppercase" style={{ color }}>
              {formatEventDate(event) || "—"}
            </p>
            <div className="relative my-[3px] flex h-2.5 items-center justify-center">
              {index > 0 ? <span className="absolute top-1/2 right-1/2 left-0 h-px -translate-y-1/2 bg-[#d3c4ae]" /> : null}
              {index < events.length - 1 ? (
                <span className="absolute top-1/2 right-0 left-1/2 h-px -translate-y-1/2 bg-[#d3c4ae]" />
              ) : null}
              <span
                className="relative size-[7px] rounded-full"
                style={{
                  background: event.kind === "next" ? "#f4efe4" : color,
                  boxShadow: `inset 0 0 0 1.25px ${color}`,
                }}
              />
            </div>
            <p className="line-clamp-2 text-[8.5px] leading-[1.15] text-[#1c3330]">{event.title}</p>
          </li>
        );
      })}
    </ol>
  );
}

function Timeline({ events }: { events: StoryEvent[] }) {
  const shown = events.slice(0, 8);
  const rows = shown.length > 4 ? [shown.slice(0, Math.ceil(shown.length / 2)), shown.slice(Math.ceil(shown.length / 2))] : [shown];
  return (
    <div className="space-y-1">
      {rows.map((row, index) => (
        <TimelineRow key={row[0]?.id ?? index} events={row} offset={index === 0 ? 0 : rows[0].length} />
      ))}
    </div>
  );
}

function ReviewNotes({
  show,
  narrativeLength,
  hasQuote,
}: {
  show: boolean;
  narrativeLength: number;
  hasQuote: boolean;
}) {
  if (!show) return null;
  const overLimit = narrativeLength > STORY_CARD_VISIBLE_CHAR_LIMIT;
  if (!overLimit && !hasQuote) return null;
  return (
    <div className="absolute top-[3mm] left-[5mm] z-10 flex max-w-[78%] flex-col items-start gap-2.5 text-left">
      {overLimit ? (
        <p className="rounded border border-[#c4784a] bg-[#fff4e8] px-2 py-1 text-[8.5px] font-semibold leading-snug text-[#7a3d12]">
          Story limit {STORY_CARD_VISIBLE_CHAR_LIMIT} characters — this story uses{" "}
          {narrativeLength.toLocaleString("en-US")}
        </p>
      ) : null}
      {hasQuote ? (
        <p className="rounded border border-[#1e4038] bg-[#e7efe6] px-2 py-1 text-[8.5px] font-semibold tracking-[0.12em] text-[#1e4038] uppercase">
          Has quote
        </p>
      ) : null}
    </div>
  );
}

export function CardFront({
  story,
  sample = false,
  showReviewNotes = false,
  narrativeCharLimit = STORY_CARD_VISIBLE_CHAR_LIMIT,
}: {
  story: Story;
  sample?: boolean;
  showReviewNotes?: boolean;
  /** Used by layout measurement; defaults to visible card limit. */
  narrativeCharLimit?: number;
}) {
  const name = story.name.trim() || "Name";
  const property = story.propertyName.trim();
  const location = story.locationLabel.trim();
  const showLocation = location && !property.toLowerCase().includes(location.toLowerCase());
  const meta = [property, showLocation ? location : ""].filter(Boolean).join("  ·  ");
  const since = formatSince(story.sinceLabel);
  const quote = story.quote.trim();
  const narrative = story.narrative.trim();
  const narrativeFullLength = story.narrative.length;
  const reviewOn = showReviewNotes && !sample;
  const { paragraphs: narrativeParagraphs } = narrativeForCard(narrative, narrativeCharLimit);

  return (
    <article className="a5-sheet relative flex h-[148mm] flex-col px-[5.5mm] pt-[2.5mm] pb-[4mm] text-center text-[#1c3330]">
      <CardBottomClouds />
      {sample ? (
        <p className="absolute top-[3.2mm] right-[5mm] -rotate-6 border border-dashed border-[#8c6239] px-1.5 py-0.5 text-[8px] tracking-[0.14em] text-[#8c6239] uppercase">
          Sample
        </p>
      ) : null}

      <ReviewNotes show={reviewOn} narrativeLength={narrativeFullLength} hasQuote={Boolean(quote)} />

      <p className="flex items-center justify-center gap-1.5 text-[8px] font-medium tracking-[0.22em] text-[#1e4038] uppercase">
        <Mark className="size-4" />
        Our Mandara journey
      </p>

      <CardPhotos photos={story.photos} />

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="shrink-0 px-[1mm] pt-1 text-center">
          <h2 className={`font-display leading-none text-[#1a3f36] ${name.length > 18 ? "text-[1.7rem]" : "text-[2.15rem]"}`}>{name}</h2>
          {meta ? <p className="mt-1 text-[12px] tracking-[0.16em] text-[#3d4f48] uppercase">{meta}</p> : null}
          {since ? <p className="font-serif mt-0.5 text-[13px] text-[#8a623c] italic">With Mandara since {since}</p> : null}
          {quote ? (
            <blockquote className="font-serif mt-1.5 text-[18px] leading-snug font-semibold text-[#1e4038] italic" style={clampLines(3)}>
              “{quote}
            </blockquote>
          ) : (
            <p className="font-serif mt-1.5 text-[18px] font-semibold text-[#7a6d5e] italic">{CARD_QUOTE_PLACEHOLDER}</p>
          )}
        </div>

        {narrativeParagraphs.length > 0 ? (
          <div
            className="h-0 min-h-0 flex-1 overflow-hidden px-[1mm] pt-1"
            data-card-narrative-shell
          >
            <div
              className="font-serif space-y-1.5 text-left text-[13px] leading-[1.38] text-[#243833]"
              data-card-narrative
            >
              {narrativeParagraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          </div>
        ) : (
          <div className="h-0 min-h-0 flex-1 overflow-hidden" data-card-narrative-shell />
        )}

        {story.events.length > 0 ? (
          <div className="mt-auto shrink-0 pt-1">
            <Timeline events={story.events} />
          </div>
        ) : null}
      </div>
    </article>
  );
}

export function StorySheets({
  story,
  sample = false,
  cardId,
  printBreak,
  showReviewNotes = false,
}: {
  story: Story;
  sample?: boolean;
  cardId?: string;
  printBreak?: boolean;
  showReviewNotes?: boolean;
}) {
  const exportId = cardId ? `card-export-${cardId}` : undefined;
  return (
    <div className={`card-spread mx-auto max-w-[54rem] ${printBreak ? "print-page-break" : ""}`}>
      <figure className="min-w-0">
        <figcaption className="no-print mb-2 text-[11px] tracking-[0.18em] text-[#6d6458] uppercase">
          A5 landscape · one side, for the wall
        </figcaption>
        <SheetScaler>
          <div id={exportId}>
            <CardFront story={story} sample={sample} showReviewNotes={showReviewNotes} />
          </div>
        </SheetScaler>
      </figure>
    </div>
  );
}