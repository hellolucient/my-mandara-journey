"use client";

import { useCallback, useState } from "react";
import { CardPhotoBand } from "@/components/card-photo-band";
import { CardStoryBox } from "@/components/card-story-box";
import { Mark } from "@/components/mark";
import {
  aPhotoBandHeightMm,
  aStoryBoxHeightMm,
  A_HEADER_MM,
  A_IDENTITY_BLOCK_MM,
  A_REVIEW_ROW_MM,
  A_STORY_BOTTOM_INSET_MM,
  type APhotoBandPreset,
} from "@/lib/card-layout-a";
import { STORY_CARD_CHAR_LIMIT_A, CARD_QUOTE_PLACEHOLDER } from "@/lib/card-constants";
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
  const overLimit = narrativeLength > STORY_CARD_CHAR_LIMIT_A;
  if (!overLimit && !hasQuote) return null;
  return (
    <div className="flex max-w-[85%] flex-col items-start justify-start gap-1 overflow-hidden text-left">
      {overLimit ? (
        <p className="rounded border border-[#c4784a] bg-[#fff4e8] px-2 py-0.5 text-[10px] font-semibold leading-snug text-[#7a3d12]">
          Limit {STORY_CARD_CHAR_LIMIT_A.toLocaleString("en-US")} characters — this story uses{" "}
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

export function CardFrontA({
  story,
  sample = false,
  showReviewNotes = false,
  photoBandPreset,
}: {
  story: Story;
  sample?: boolean;
  showReviewNotes?: boolean;
  photoBandPreset?: APhotoBandPreset;
}) {
  const [preset, setPreset] = useState<APhotoBandPreset>(photoBandPreset ?? "wide");
  const onPreset = useCallback((p: APhotoBandPreset) => {
    if (!photoBandPreset) setPreset(p);
  }, [photoBandPreset]);

  const bandPreset = photoBandPreset ?? preset;
  const bandMm = aPhotoBandHeightMm(bandPreset);
  const storyMm = aStoryBoxHeightMm(bandPreset);

  const name = story.name.trim() || "Name";
  const property = story.propertyName.trim();
  const location = story.locationLabel.trim();
  const showLocation = location && !property.toLowerCase().includes(location.toLowerCase());
  const meta = [property, showLocation ? location : ""].filter(Boolean).join("  ·  ");
  const since = formatSince(story.sinceLabel);
  const quote = story.quote.trim();
  const narrative = story.narrative.trim();
  const reviewOn = showReviewNotes && !sample;

  return (
    <article
      className="a5-sheet relative grid h-[148mm] min-h-[148mm] overflow-hidden px-[5.5mm] pt-[2.5mm] pb-[4mm] text-center text-[#1c3330]"
      style={{
        gridTemplateRows: `${A_HEADER_MM}mm ${A_REVIEW_ROW_MM}mm ${bandMm}mm ${A_IDENTITY_BLOCK_MM}mm ${storyMm}mm`,
      }}
      data-card-ready="1"
      data-card-layout="A"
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
        <ReviewNotes
          show={reviewOn}
          narrativeLength={story.narrative.length}
          hasQuote={Boolean(quote)}
        />
      </div>

      <CardPhotoBand photos={story.photos} preset={photoBandPreset} onPreset={onPreset} />

      <div
        className="grid shrink-0 grid-rows-[auto_auto_auto_1fr] overflow-hidden px-[1mm] pt-1 text-center"
        style={{ height: `${A_IDENTITY_BLOCK_MM}mm` }}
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

      <CardStoryBox
        narrative={narrative}
        heightMm={storyMm}
        bottomInsetMm={A_STORY_BOTTOM_INSET_MM}
        charLimit={STORY_CARD_CHAR_LIMIT_A}
        layout="A"
      />
    </article>
  );
}