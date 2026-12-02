import {
  CARD_PHOTO_BAND_MM,
  CARD_PHOTO_FLANK_MM,
  MANDARA_CLOUD_ASPECT,
  MANDARA_CLOUD_IMAGE_LEFT,
  MANDARA_CLOUD_IMAGE_RIGHT,
} from "@/lib/card-constants";
import { MAX_PHOTOS, type StoryPhoto } from "@/lib/types";

const PHOTO_MAX_H_MM = 50;

function CloudSlot({ side }: { side: "left" | "right" }) {
  const src = side === "left" ? MANDARA_CLOUD_IMAGE_LEFT : MANDARA_CLOUD_IMAGE_RIGHT;
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden" aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        draggable={false}
        className="block h-full max-h-[51mm] w-auto max-w-full object-contain object-center"
        style={{ aspectRatio: String(MANDARA_CLOUD_ASPECT) }}
      />
    </div>
  );
}

function PhotoFrame({ photo }: { photo: StoryPhoto }) {
  return (
    <div className="inline-block max-h-full max-w-full overflow-hidden rounded-[10px] border border-[#c4b59a] bg-[#f7f3ea]/50 p-px shadow-[0_1px_3px_rgba(30,64,56,0.1)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photo.src}
        alt=""
        draggable={false}
        className="mx-auto block h-auto w-auto max-w-full object-contain"
        style={{ maxHeight: `${PHOTO_MAX_H_MM}mm` }}
      />
    </div>
  );
}

export function CardPhotoBand({ photos }: { photos: StoryPhoto[] }) {
  const shown = photos.slice(0, MAX_PHOTOS);
  const flank = CARD_PHOTO_FLANK_MM;

  return (
    <div
      className="grid w-full shrink-0 items-stretch gap-x-0.5 overflow-hidden py-0.5"
      data-photo-band="fixed"
      style={{
        height: `${CARD_PHOTO_BAND_MM}mm`,
        gridTemplateColumns: `${flank}mm minmax(0, 1fr) ${flank}mm`,
      }}
    >
      <CloudSlot side="left" />
      <div className="flex min-h-0 min-w-0 items-center justify-center overflow-hidden px-0.5">
        {shown.length === 0 ? null : shown.length === 1 ? (
          <PhotoFrame photo={shown[0]} />
        ) : shown.length === 2 ? (
          <div className="flex w-full min-w-0 items-center justify-center gap-1.5">
            {shown.map((photo, index) => (
              <TwoUpPhoto key={index} photo={photo} />
            ))}
          </div>
        ) : (
          <div className="grid w-full min-w-0 grid-cols-3 items-center justify-items-center gap-1">
            {shown.map((photo, index) => (
              <PhotoFrame key={index} photo={photo} />
            ))}
          </div>
        )}
      </div>
      <CloudSlot side="right" />
    </div>
  );
}

function TwoUpPhoto({ photo }: { photo: StoryPhoto }) {
  return (
    <div className="flex min-w-0 max-w-[calc(50%-0.5mm)] flex-1 justify-center">
      <PhotoFrame photo={photo} />
    </div>
  );
}