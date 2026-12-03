"use client";

import { useLayoutEffect, useState } from "react";
import Link from "next/link";
import { CardDownloadActions } from "@/components/card-download-actions";
import { PrintButton } from "@/components/print-button";
import { cardContentFits, measureCardContentFitWhenReady } from "@/lib/card-content-fit";

export function PortalCardExportControls({
  storyId,
  storyName,
  fieldsComplete,
  editHref,
}: {
  storyId: string;
  storyName: string;
  fieldsComplete: boolean;
  editHref: string;
}) {
  const [fitsCard, setFitsCard] = useState(true);

  useLayoutEffect(() => {
    const node = document.getElementById(`card-export-${storyId}`);
    if (!node) return;

    let cancelled = false;

    const measure = () => {
      void measureCardContentFitWhenReady(node).then((fit) => {
        if (!cancelled) setFitsCard(cardContentFits(fit));
      });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, [storyId, storyName]);

  const exportEnabled = fieldsComplete && fitsCard;
  const blockedHint = !fieldsComplete
    ? "Fill every required field before printing or exporting."
    : "Story or quote is too long for the card — shorten it in the editor.";

  return (
    <div className="flex flex-wrap gap-2">
      <PrintButton disabled={!exportEnabled} hint={!exportEnabled ? blockedHint : undefined} />
      <CardDownloadActions
        storyId={storyId}
        fileName={storyName}
        exportEnabled={exportEnabled}
        exportBlockedHint={blockedHint}
      />
      <Link
        href={editHref}
        className="inline-flex h-11 items-center rounded-full border border-[#d3c4ae] px-5 text-sm text-[#1e4038]"
      >
        Edit
      </Link>
    </div>
  );
}