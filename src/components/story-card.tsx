import { Mark } from "@/components/mark";
import { SheetScaler } from "@/components/sheet-scaler";
import { STORY_CARD_VISIBLE_CHAR_LIMIT } from "@/lib/card-constants";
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

const PHOTO_BAND_MAX_H = "max-h-[32mm]";

/** Wall card photos: natural aspect ratio (contain), no heavy crop. Editor uses FramedPhoto separately. */
function NaturalPhoto({ photo }: { photo: StoryPhoto }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={photo.src}
      alt=""
      draggable={false}
      className="block max-h-[32mm] w-auto max-w-full object-contain"
    />
  );
}

function PhotoBandFlourish({ side }: { side: "left" | "right" }) {
  const mirror = side === "right" ? "scale-x-[-1]" : "";
  return (
    <svg
      viewBox="0 0 24 48"
      className={`h-[26px] w-3 shrink-0 text-[#c4b59a] ${mirror}`}
      aria-hidden
    >
      <path
        d="M4 8 C12 12, 10 24, 4 28 M4 20 C14 22, 16 34, 6 40"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.75"
        strokeLinecap="round"
      />
      <circle cx="18" cy="12" r="1" fill="#1e4038" opacity="0.35" />
      <circle cx="20" cy="36" r="0.75" fill="#8a623c" opacity="0.4" />
    </svg>
  );
}

function CardPhotos({ photos }: { photos: StoryPhoto[] }) {
  const shown = photos.slice(0, MAX_PHOTOS);
  if (shown.length === 0) return null;

  if (shown.length === 1) {
    return (
      <div
        className={`mt-1.5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#f4efe4]/30 px-2 py-1 ${PHOTO_BAND_MAX_H}`}
      >
        <PhotoBandFlourish side="left" />
        <div className="flex min-w-0 flex-1 items-center justify-center">
          <NaturalPhoto photo={shown[0]} />
        </div>
        <PhotoBandFlourish side="right" />
      </div>
    );
  }

  if (shown.length === 2) {
    return (
      <div
        className={`mt-1.5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#f4efe4]/30 px-2 py-1 ${PHOTO_BAND_MAX_H}`}
      >
        <PhotoBandFlourish side="left" />
        <div className="flex min-w-0 flex-1 items-center justify-center gap-2">
          {shown.map((photo, index) => (
            <div key={index} className="flex max-w-[42%] flex-1 items-center justify-center">
              <NaturalPhoto photo={photo} />
            </div>
          ))}
        </div>
        <PhotoBandFlourish side="right" />
      </div>
    );
  }

  return (
    <div className={`mt-1.5 grid w-full grid-cols-3 gap-1.5 ${PHOTO_BAND_MAX_H}`}>
      {shown.map((photo, index) => (
        <div
          key={index}
          className="flex min-h-0 items-center justify-center overflow-hidden rounded-xl bg-[#f4efe4]/35 px-0.5 py-0.5"
        >
          <NaturalPhoto photo={photo} />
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
    <div className="absolute top-[3mm] left-[5mm] z-10 flex max-w-[72%] flex-col items-start gap-1 text-left">
      {overLimit ? (
        <p className="rounded border border-[#c4784a] bg-[#fff4e8] px-1.5 py-0.5 text-[7px] font-semibold leading-snug text-[#7a3d12] shadow-sm">
          Story limit {STORY_CARD_VISIBLE_CHAR_LIMIT} characters — this story uses{" "}
          {narrativeLength.toLocaleString("en-US")}
        </p>
      ) : null}
      {hasQuote ? (
        <p className="rounded border border-[#1e4038] bg-[#e7efe6] px-1.5 py-0.5 text-[7px] font-semibold tracking-[0.12em] text-[#1e4038] uppercase shadow-sm">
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
}: {
  story: Story;
  sample?: boolean;
  showReviewNotes?: boolean;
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

  return (
    <article className="a5-sheet relative flex flex-col px-[5.5mm] pt-[3mm] pb-[3mm] text-center text-[#1c3330]">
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

      <div className="flex flex-1 flex-col justify-center px-[1mm] py-1 text-center">
        <h2 className={`font-display leading-none text-[#1a3f36] ${name.length > 18 ? "text-[1.7rem]" : "text-[2.15rem]"}`}>{name}</h2>
        {meta ? <p className="mt-1.5 text-[12px] tracking-[0.16em] text-[#3d4f48] uppercase">{meta}</p> : null}
        {since ? <p className="font-serif mt-1 text-[13px] text-[#8a623c] italic">With Mandara since {since}</p> : null}
        {quote ? (
          <blockquote className="font-serif mt-2 text-[18px] leading-snug font-semibold text-[#1e4038] italic" style={clampLines(3)}>
            “{quote}
          </blockquote>
        ) : null}
        {narrative ? (
          <p className="font-serif mt-2 text-left text-[13px] leading-snug text-[#243833]" style={clampLines(6)}>
            {narrative}
          </p>
        ) : null}
      </div>

      {story.events.length > 0 ? (
        <div className="mt-1.5 shrink-0">
          <Timeline events={story.events} />
        </div>
      ) : null}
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