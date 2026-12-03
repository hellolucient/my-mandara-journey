"use client";

import { CardStoryBox } from "@/components/card-story-box";
import { Mark } from "@/components/mark";
import { MANDARA_CLOUD_ASPECT, MANDARA_CLOUD_IMAGE, STORY_CARD_CHAR_LIMIT_B, CARD_QUOTE_PLACEHOLDER } from "@/lib/card-constants";
import {
  B_HEADER_MM,
  B_IDENTITY_BLOCK_MM,
  B_IDENTITY_BLOCK_MM_MANAGER_GOAL,
  B_LEFT_COL_MM,
  B_SHEET_BODY_MM,
  B_MAX_PHOTOS,
  B_PHOTO_MAX_MM,
  B_REVIEW_ROW_MM,
  B_LEFT_COL_INSET_MM,
  B_STORY_BOTTOM_INSET_MM,
  bStoryBoxHeightMm,
} from "@/lib/card-layout-b";
import { managerGoalDetail } from "@/lib/manager-goal";
import { isManagerPortalStory } from "@/lib/manager-story-validate";
import { formatSince, type Story, type StoryPhoto } from "@/lib/types";

const quoteClampOwnerStyle = {
  display: "-webkit-box",
  WebkitBoxOrient: "vertical" as const,
  WebkitLineClamp: 3,
  overflow: "hidden",
};

/** Two lines at 18px / 1.38 — reserves space so goal line does not overlap the quote. */
const managerQuoteMinHeight = "calc(2 * 1.38 * 18px)";

function PhotoFrame({ photo }: { photo: StoryPhoto }) {
  return (
    <div className="w-full max-w-full shrink-0 overflow-hidden rounded-[10px] border border-[#c4b59a] bg-[#f7f3ea]/50 p-px shadow-[0_1px_3px_rgba(30,64,56,0.1)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photo.src}
        alt=""
        draggable={false}
        loading="eager"
        decoding="async"
        className="mx-auto block h-auto w-full max-w-full object-contain"
        style={{ maxHeight: `${B_PHOTO_MAX_MM}mm` }}
      />
    </div>
  );
}

function CloudFill({ align }: { align: "center" | "end" | "start" }) {
  const alignClass =
    align === "end" ? "items-end" : align === "start" ? "items-start" : "items-center";
  return (
    <div className={`flex h-full min-h-0 w-full overflow-hidden ${alignClass} justify-center py-0.5`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={MANDARA_CLOUD_IMAGE}
        alt=""
        draggable={false}
        loading="eager"
        decoding="async"
        className="block h-auto max-h-full w-full max-w-full object-contain"
        style={{ aspectRatio: String(MANDARA_CLOUD_ASPECT) }}
      />
    </div>
  );
}

/** Natural-height cloud for 1-photo column (paired with justify-between). */
function CloudBlock() {
  return (
    <div className="flex w-full shrink-0 justify-center overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={MANDARA_CLOUD_IMAGE}
        alt=""
        draggable={false}
        loading="eager"
        decoding="async"
        className="block h-auto w-full max-w-full object-contain"
        style={{ aspectRatio: String(MANDARA_CLOUD_ASPECT) }}
      />
    </div>
  );
}

const leftColInsetStyle = {
  paddingTop: `${B_LEFT_COL_INSET_MM}mm`,
  paddingBottom: `${B_LEFT_COL_INSET_MM}mm`,
};

function LeftPhotoColumn({ photos }: { photos: StoryPhoto[] }) {
  if (photos.length === 0) {
    return (
      <div
        className="box-border flex h-full min-h-0 flex-col overflow-hidden pr-1.5"
        style={leftColInsetStyle}
      >
        <CloudFill align="center" />
      </div>
    );
  }
  if (photos.length === 1) {
    return (
      <div
        className="box-border flex h-full min-h-0 flex-col items-center justify-between overflow-hidden pr-1.5"
        style={leftColInsetStyle}
        data-b-left-col="one-photo"
      >
        <CloudBlock />
        <PhotoFrame photo={photos[0]} />
        <CloudBlock />
      </div>
    );
  }
  return (
    <div
      className="box-border grid h-full min-h-0 overflow-hidden pr-1.5"
      style={{ ...leftColInsetStyle, gridTemplateRows: "auto 1fr auto" }}
      data-b-left-col="two-photos"
    >
      <PhotoFrame photo={photos[0]} />
      <CloudFill align="center" />
      <PhotoFrame photo={photos[1]} />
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
  const overLimit = narrativeLength > STORY_CARD_CHAR_LIMIT_B;
  if (!overLimit && !hasQuote) return null;
  return (
    <div className="flex max-w-[85%] flex-col items-start gap-1 overflow-hidden text-left">
      {overLimit ? (
        <p className="rounded border border-[#c4784a] bg-[#fff4e8] px-2 py-0.5 text-[10px] font-semibold leading-snug text-[#7a3d12]">
          Limit {STORY_CARD_CHAR_LIMIT_B.toLocaleString("en-US")} characters — this story uses{" "}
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

export function CardFrontB({
  story,
  sample = false,
  showReviewNotes = false,
  managerCard = false,
}: {
  story: Story;
  sample?: boolean;
  showReviewNotes?: boolean;
  /** Manager self-serve: required fields only, no quote placeholder, show goal line. */
  managerCard?: boolean;
}) {
  const name = story.name.trim() || "Name";
  const property = story.propertyName.trim();
  const location = story.locationLabel.trim();
  const showLocation = location && !property.toLowerCase().includes(location.toLowerCase());
  const meta = [property, showLocation ? location : ""].filter(Boolean).join("  ·  ");
  const since = formatSince(story.sinceLabel);
  const quote = story.quote.trim();
  const goalDetail = managerGoalDetail(story.events);
  const showManagerShell = managerCard || isManagerPortalStory(story);
  const narrative = story.narrative.trim();
  const reviewOn = showReviewNotes && !sample && !showManagerShell;
  const reviewRowMm = reviewOn ? B_REVIEW_ROW_MM : 0;
  const mainRowMm = B_SHEET_BODY_MM - B_HEADER_MM - reviewRowMm;
  const identityBlockMm =
    showManagerShell && goalDetail ? B_IDENTITY_BLOCK_MM_MANAGER_GOAL : B_IDENTITY_BLOCK_MM;
  const photos = story.photos.slice(0, B_MAX_PHOTOS);
  const storyMm = bStoryBoxHeightMm(reviewRowMm, identityBlockMm);

  return (
    <article
      className="a5-sheet relative grid h-[148mm] min-h-[148mm] overflow-hidden px-[5.5mm] pt-[2.5mm] pb-[4mm] text-[#1c3330]"
      style={{
        gridTemplateRows: `${B_HEADER_MM}mm ${reviewRowMm}mm ${mainRowMm}mm`,
      }}
      data-card-ready="1"
      data-card-layout="B"
    >
      {sample ? (
        <p className="absolute top-[3.2mm] right-[5mm] z-10 -rotate-6 border border-dashed border-[#8c6239] px-1.5 py-0.5 text-[8px] tracking-[0.14em] text-[#8c6239] uppercase">
          Sample
        </p>
      ) : null}

      <h1 className="flex h-full min-h-0 items-center justify-center gap-1.5 overflow-hidden text-center text-[8px] font-medium tracking-[0.22em] text-[#1e4038] uppercase">
        <Mark className="size-4 shrink-0" />
        Our Mandara journey
      </h1>

      <div className="flex h-full min-h-0 items-start overflow-hidden" data-card-review-row>
        <ReviewNotes show={reviewOn} narrativeLength={story.narrative.length} hasQuote={Boolean(quote)} />
      </div>

      <div
        className="grid min-h-0 overflow-hidden"
        style={{ gridTemplateColumns: `${B_LEFT_COL_MM}mm minmax(0, 1fr)` }}
      >
        <LeftPhotoColumn photos={photos} />

        <div className="flex min-h-0 min-w-0 flex-col overflow-hidden text-center">
          <div
            className="grid shrink-0 gap-y-1 overflow-hidden px-[1mm] pt-1"
            style={{
              height: `${identityBlockMm}mm`,
              gridTemplateRows:
                showManagerShell && goalDetail
                  ? "auto auto auto minmax(0, 2fr) auto"
                  : "auto auto auto minmax(0, 1fr)",
            }}
            data-card-identity
          >
            <h2 className="line-clamp-1 break-words font-display text-[2.15rem] leading-none text-[#1a3f36]">
              {name}
            </h2>
            <p className="mt-1 line-clamp-1 break-words text-[12px] tracking-[0.16em] text-[#3d4f48] uppercase">
              {meta || "\u00a0"}
            </p>
            <p className="font-serif mt-0.5 line-clamp-1 text-[13px] text-[#8a623c] italic">
              {since ? `With Mandara since ${since}` : "\u00a0"}
            </p>
            {quote ? (
              <p
                className={`m-0 px-0.5 font-serif text-[18px] font-semibold leading-[1.38] text-[#1e4038] italic ${
                  showManagerShell
                    ? "line-clamp-2 min-h-0 break-words text-pretty"
                    : "line-clamp-3 break-words"
                }`}
                style={showManagerShell && goalDetail ? { minHeight: managerQuoteMinHeight } : undefined}
              >
                &ldquo;{quote}&rdquo;
              </p>
            ) : showManagerShell ? null : (
              <p
                className="m-0 line-clamp-3 break-words font-serif text-[18px] font-semibold text-[#7a6d5e] italic"
                style={quoteClampOwnerStyle}
              >
                {CARD_QUOTE_PLACEHOLDER}
              </p>
            )}
            {showManagerShell && goalDetail ? (
              <p className="mt-2 line-clamp-1 break-words px-0.5 font-serif text-[12px] leading-[1.35] text-[#5e6b64] italic">
                {goalDetail}
              </p>
            ) : null}
          </div>

          <CardStoryBox
            narrative={narrative}
            heightMm={storyMm}
            bottomInsetMm={B_STORY_BOTTOM_INSET_MM}
            charLimit={STORY_CARD_CHAR_LIMIT_B}
            layout="B"
          />
        </div>
      </div>
    </article>
  );
}