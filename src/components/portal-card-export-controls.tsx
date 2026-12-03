"use client";

import Link from "next/link";
import { CardDownloadActions } from "@/components/card-download-actions";
import { PrintButton } from "@/components/print-button";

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
  const exportEnabled = fieldsComplete;
  const blockedHint = "Fill every required field before printing or exporting.";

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