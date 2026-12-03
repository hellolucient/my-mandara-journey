"use client";

import { useState } from "react";
import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";
import { Button } from "@/components/ui/button";
import { waitForCardImages } from "@/lib/wait-card-images";

type Props = {
  storyId: string;
  fileName: string;
  /** When false, PNG/PDF stay disabled until the card is complete. */
  exportEnabled?: boolean;
  exportBlockedHint?: string;
};

function safeName(name: string): string {
  return name.replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-") || "mandara-card";
}

async function captureCard(storyId: string): Promise<HTMLElement | null> {
  return document.getElementById(`card-export-${storyId}`);
}

export function CardDownloadActions({
  storyId,
  fileName,
  exportEnabled = true,
  exportBlockedHint = "Fill every required field before exporting.",
}: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function downloadPng() {
    setBusy(true);
    setError("");
    try {
      const node = await captureCard(storyId);
      if (!node) throw new Error("Card not ready.");
      const result = await waitForCardImages(node);
      if (result.failed.length > 0) throw new Error("Photos did not load.");
      const dataUrl = await toPng(node, { pixelRatio: 2, cacheBust: true });
      const link = document.createElement("a");
      link.download = `${safeName(fileName)}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save PNG.");
    } finally {
      setBusy(false);
    }
  }

  async function downloadPdf() {
    setBusy(true);
    setError("");
    try {
      const node = await captureCard(storyId);
      if (!node) throw new Error("Card not ready.");
      const result = await waitForCardImages(node);
      if (result.failed.length > 0) throw new Error("Photos did not load.");
      const dataUrl = await toPng(node, { pixelRatio: 2, cacheBust: true });
      const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a5" });
      pdf.addImage(dataUrl, "PNG", 0, 0, 210, 148);
      pdf.save(`${safeName(fileName)}.pdf`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save PDF.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={busy || !exportEnabled}
          className="h-11 rounded-full border-[#d3c4ae]"
          onClick={() => void downloadPng()}
        >
          Download PNG
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={busy || !exportEnabled}
          className="h-11 rounded-full border-[#d3c4ae]"
          onClick={() => void downloadPdf()}
        >
          Download PDF
        </Button>
        {error ? <span className="text-sm text-[#6b3a28]">{error}</span> : null}
      </div>
      {!exportEnabled ? <p className="text-sm text-[#8a623c]">{exportBlockedHint}</p> : null}
    </div>
  );
}