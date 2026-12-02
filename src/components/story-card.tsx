import type { ReactNode } from "react";
import { Mark } from "@/components/mark";
import { SheetScaler } from "@/components/sheet-scaler";
import { CARD_QUOTE_PLACEHOLDER, STORY_CARD_VISIBLE_CHAR_LIMIT } from "@/lib/card-constants";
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

const PHOTO_BAND_SHELL =
  "mt-1.5 h-[46mm] max-h-[46mm] min-h-[44mm] w-full rounded-2xl bg-gradient-to-b from-[#f7f3ea]/90 to-[#ebe4d6]/55 px-1.5 py-1.5";
const PHOTO_BAND_ROW = `${PHOTO_BAND_SHELL} flex items-stretch justify-center gap-1.5`;

/** Wall card photos: natural aspect ratio (contain), no stretch. Editor uses FramedPhoto separately. */
function NaturalPhoto({ photo, sizeClass = "max-h-[42mm]" }: { photo: StoryPhoto; sizeClass?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={photo.src}
      alt=""
      draggable={false}
      className={`block h-full w-full max-w-full object-contain ${sizeClass}`}
    />
  );
}

function PhotoFrame({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex min-h-0 items-center justify-center overflow-hidden rounded-xl border border-[#d3c4ae] bg-[#faf6ee] p-1 shadow-[0_2px_7px_rgba(30,64,56,0.14),inset_0_0_0_1px_rgba(255,255,255,0.65)] ${className}`}
    >
      {children}
    </div>
  );
}

function MandaraCloud({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 22" className={className} aria-hidden>
      <path
        d="M6 15 Q2 15 2 11 Q2 7 6 7 Q7 3 12 3 Q16 3 18 6 Q21 4 26 5 Q30 4 34 6 Q38 5 42 8 Q44 10 44 13 Q44 16 40 16 L8 16 Q5 16 5 12 Q5 9 8 9"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PhotoBandDecor({ side }: { side: "left" | "right" }) {
  const mirror = side === "right" ? "scale-x-[-1]" : "";
  return (
    <div
      className={`flex w-[17%] max-w-[24mm] shrink-0 flex-col items-center justify-center gap-2 px-0.5 ${mirror}`}
      aria-hidden
    >
      <MandaraCloud className="h-4 w-11 text-[#b0c4b8]" />
      <svg viewBox="0 0 28 56" className="h-[34px] w-5 text-[#c4b59a]">
        <path
          d="M6 6 C14 10, 12 22, 5 26 M6 18 C18 20, 20 36, 8 44 M14 50 C20 46, 22 40, 18 34"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.85"
          strokeLinecap="round"
        />
        <circle cx="22" cy="14" r="1.2" fill="#1e4038" opacity="0.28" />
        <circle cx="24" cy="40" r="0.9" fill="#8a623c" opacity="0.35" />
      </svg>
      <Mark className="size-3.5 text-[#1e4038]/25" />
    </div>
  );
}

function CardPhotos({ photos }: { photos: StoryPhoto[] }) {
  const shown = photos.slice(0, MAX_PHOTOS);
  if (shown.length === 0) return null;

  if (shown.length === 1) {
    return (
      <div className={PHOTO_BAND_ROW}>
        <PhotoBandDecor side="left" />
        <PhotoFrame className="min-w-0 flex-1">
          <NaturalPhoto photo={shown[0]} />
        </PhotoFrame>
        <PhotoBandDecor side="right" />
      </div>
    );
  }

  if (shown.length === 2) {
    return (
      <div className={PHOTO_BAND_ROW}>
        <PhotoBandDecor side="left" />
        <div className="flex min-w-0 flex-1 items-stretch justify-center gap-1.5">
          {shown.map((photo, index) => (
            <PhotoFrame key={index} className="min-w-0 flex-1">
              <NaturalPhoto photo={photo} sizeClass="max-h-[40mm]" />
            </PhotoFrame>
          ))}
        </div>
        <PhotoBandDecor side="right" />
      </div>
    );
  }

  return (
    <div className={`${PHOTO_BAND_SHELL} grid grid-cols-3 items-stretch gap-1.5`}>
      {shown.map((photo, index) => (
        <PhotoFrame key={index} className="h-full min-h-0 w-full">
          <NaturalPhoto photo={photo} sizeClass="max-h-[42mm]" />
        </PhotoFrame>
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
        ) : (
          <p className="font-serif mt-2 text-[18px] font-semibold text-[#7a6d5e] italic">{CARD_QUOTE_PLACEHOLDER}</p>
        )}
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