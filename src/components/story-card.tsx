import { CardPhotoBand } from "@/components/card-photo-band";
import { CardStoryBox } from "@/components/card-story-box";
import { Mark } from "@/components/mark";
import { SheetScaler } from "@/components/sheet-scaler";
import {
  CARD_HEADER_MM,
  CARD_IDENTITY_BLOCK_MM,
  CARD_PHOTO_BAND_MM,
  CARD_QUOTE_PLACEHOLDER,
  CARD_REVIEW_ROW_MM,
  CARD_STORY_BOX_MM,
  STORY_CARD_CHAR_LIMIT,
} from "@/lib/card-constants";
import { formatSince, type Story } from "@/lib/types";

const quoteClampStyle = {
  display: "-webkit-box",
  WebkitBoxOrient: "vertical" as const,
  WebkitLineClamp: 3,
  overflow: "hidden",
};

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
  const overLimit = narrativeLength > STORY_CARD_CHAR_LIMIT;
  if (!overLimit && !hasQuote) return null;
  return (
    <div className="flex max-w-[85%] flex-col items-start justify-start gap-1 overflow-hidden text-left">
      {overLimit ? (
        <p className="rounded border border-[#c4784a] bg-[#fff4e8] px-2 py-0.5 text-[10px] font-semibold leading-snug text-[#7a3d12]">
          Limit {STORY_CARD_CHAR_LIMIT.toLocaleString("en-US")} characters — this story uses{" "}
          {narrativeLength.toLocaleString("en-US")}
        </p>
      ) : null}
      {hasQuote ? (
        <p className="rounded border border-[#1e4038] bg-[#e7efe6] px-2 py-0.5 text-[10px] font-semibold tracking-[0.1em] text-[#1e4038] uppercase">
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

  const gridRows = `${CARD_HEADER_MM}mm ${CARD_REVIEW_ROW_MM}mm ${CARD_PHOTO_BAND_MM}mm ${CARD_IDENTITY_BLOCK_MM}mm ${CARD_STORY_BOX_MM}mm`;

  return (
    <article
      className="a5-sheet relative grid h-[148mm] min-h-[148mm] overflow-hidden px-[5.5mm] pt-[2.5mm] pb-[4mm] text-center text-[#1c3330]"
      style={{ gridTemplateRows: gridRows }}
      data-card-ready="1"
    >
      {sample ? (
        <p className="absolute top-[3.2mm] right-[5mm] z-10 -rotate-6 border border-dashed border-[#8c6239] px-1.5 py-0.5 text-[8px] tracking-[0.14em] text-[#8c6239] uppercase">
          Sample
        </p>
      ) : null}

      <h1 className="flex h-full min-h-0 items-center justify-center gap-1.5 overflow-hidden text-[8px] font-medium tracking-[0.22em] text-[#1e4038] uppercase">
        <Mark className="size-4 shrink-0" />
        Our Mandara journey
      </h1>

      <div className="flex h-full min-h-0 items-start overflow-hidden" data-card-review-row>
        <ReviewNotes show={reviewOn} narrativeLength={narrativeFullLength} hasQuote={Boolean(quote)} />
      </div>

      <CardPhotoBand photos={story.photos} />

      <div
        className="grid shrink-0 grid-rows-[auto_auto_auto_1fr] overflow-hidden px-[1mm] pt-1 text-center"
        style={{ height: `${CARD_IDENTITY_BLOCK_MM}mm` }}
        data-card-identity
      >
        <h2 className="line-clamp-1 font-display text-[2.15rem] leading-none text-[#1a3f36]">{name}</h2>
        <p className="mt-1 line-clamp-1 text-[12px] tracking-[0.16em] text-[#3d4f48] uppercase">
          {meta || "\u00a0"}
        </p>
        <p className="font-serif mt-0.5 line-clamp-1 text-[13px] text-[#8a623c] italic">
          {since ? `With Mandara since ${since}` : "\u00a0"}
        </p>
        <div className="mt-1.5 min-h-0 overflow-hidden">
          {quote ? (
            <blockquote
              className="font-serif text-[18px] leading-snug font-semibold text-[#1e4038] italic"
              style={quoteClampStyle}
            >
              “{quote}
            </blockquote>
          ) : (
            <p className="font-serif text-[18px] font-semibold text-[#7a6d5e] italic" style={quoteClampStyle}>
              {CARD_QUOTE_PLACEHOLDER}
            </p>
          )}
        </div>
      </div>

      <CardStoryBox narrative={narrative} />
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

export { STORY_CARD_CHAR_LIMIT as STORY_CARD_EDITOR_HINT_CHARS };