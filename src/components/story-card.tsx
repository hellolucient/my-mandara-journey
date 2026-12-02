"use client";

import { useEffect, useRef, useState } from "react";
import { CardNarrativeFit } from "@/components/card-narrative-fit";
import { CardCornerClouds, CardPhotoBand } from "@/components/card-photo-band";
import { Mark } from "@/components/mark";
import { SheetScaler } from "@/components/sheet-scaler";
import { CARD_QUOTE_PLACEHOLDER, STORY_CARD_EDITOR_HINT_CHARS } from "@/lib/card-constants";
import {
  DOT_COLORS,
  formatEventDate,
  formatSince,
  type Story,
  type StoryEvent,
} from "@/lib/types";

function clampLines(lines: number) {
  return {
    display: "-webkit-box",
    WebkitBoxOrient: "vertical" as const,
    WebkitLineClamp: lines,
    overflow: "hidden",
  };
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
  fitChars,
}: {
  show: boolean;
  narrativeLength: number;
  hasQuote: boolean;
  fitChars: number;
}) {
  if (!show) return null;
  const overLimit = fitChars > 0 && narrativeLength > fitChars;
  if (!overLimit && !hasQuote) return null;
  return (
    <div className="absolute top-[58mm] left-[5mm] z-10 flex max-w-[80%] flex-col items-start gap-2.5 text-left">
      {overLimit ? (
        <p className="rounded border border-[#c4784a] bg-[#fff4e8] px-2 py-1 text-[8.5px] font-semibold leading-snug text-[#7a3d12]">
          Fits about {fitChars.toLocaleString("en-US")} characters — this story uses{" "}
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
}: {
  story: Story;
  sample?: boolean;
  showReviewNotes?: boolean;
}) {
  const [fitChars, setFitChars] = useState(0);
  const [cornerStrength, setCornerStrength] = useState<"normal" | "strong">("normal");
  const articleRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (fitChars > 0) articleRef.current?.setAttribute("data-fit-chars", String(fitChars));
  }, [fitChars]);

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
    <article
      ref={articleRef}
      className="a5-sheet relative flex h-[148mm] flex-col px-[5.5mm] pt-[2.5mm] pb-[4mm] text-center text-[#1c3330]"
    >
      <CardCornerClouds strength={cornerStrength} />
      {sample ? (
        <p className="absolute top-[3.2mm] right-[5mm] -rotate-6 border border-dashed border-[#8c6239] px-1.5 py-0.5 text-[8px] tracking-[0.14em] text-[#8c6239] uppercase">
          Sample
        </p>
      ) : null}

      <ReviewNotes
        show={reviewOn}
        narrativeLength={narrativeFullLength}
        hasQuote={Boolean(quote)}
        fitChars={fitChars}
      />

      <p className="flex shrink-0 items-center justify-center gap-1.5 text-[8px] font-medium tracking-[0.22em] text-[#1e4038] uppercase">
        <Mark className="size-4" />
        Our Mandara journey
      </p>

      <CardPhotoBand photos={story.photos} onCornerStrength={setCornerStrength} />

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

        <CardNarrativeFit narrative={narrative} onFitMeasured={setFitChars} />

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

export { STORY_CARD_EDITOR_HINT_CHARS };