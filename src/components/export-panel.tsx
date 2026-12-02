"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";
import { Button } from "@/components/ui/button";
import { waitForCardImages } from "@/lib/wait-card-images";

type StoryRow = { id: string; name: string };

export function ExportPanel({ stories }: { stories: StoryRow[] }) {
  const [selected, setSelected] = useState<Set<string>>(() => new Set(stories.map((s) => s.id)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const ids = useMemo(() => [...selected], [selected]);

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAll(on: boolean) {
    setSelected(on ? new Set(stories.map((s) => s.id)) : new Set());
  }

  const printHref =
    ids.length > 0 ? `/desk/export/print?ids=${encodeURIComponent(ids.join(","))}` : "/desk/export/print";

  async function downloadCombinedPdf() {
    if (ids.length === 0) {
      setError("Choose at least one card.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a5" });
      await Promise.all(
        ids.map(async (id) => {
          const node = document.getElementById(`card-export-${id}`);
          if (!node) return;
          const result = await waitForCardImages(node);
          if (result.failed.length > 0) {
            throw new Error(`Photos did not load for card ${id}`);
          }
        }),
      );

      let first = true;
      for (const id of ids) {
        const node = document.getElementById(`card-export-${id}`);
        if (!node) continue;
        const result = await waitForCardImages(node);
        if (result.failed.length > 0) {
          throw new Error(`Photos did not load for card ${id}`);
        }
        const dataUrl = await toPng(node, { pixelRatio: 2, cacheBust: true });
        if (!first) pdf.addPage("a5", "landscape");
        first = false;
        pdf.addImage(dataUrl, "PNG", 0, 0, 210, 148);
      }
      pdf.save(`mandara-cards-${ids.length}.pdf`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not build PDF.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="rounded-3xl border border-[#e4d8c8] bg-[#f7f3ea] p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-[#1e4038]">Cards to export</p>
          <div className="flex gap-2 text-sm">
            <button
              type="button"
              className="text-[#1e4038] underline-offset-4 hover:underline"
              onClick={() => selectAll(true)}
            >
              All
            </button>
            <button
              type="button"
              className="text-[#6d6458] underline-offset-4 hover:underline"
              onClick={() => selectAll(false)}
            >
              None
            </button>
          </div>
        </div>
        <ul className="max-h-80 space-y-2 overflow-y-auto">
          {stories.map((story) => (
            <li key={story.id}>
              <label className="flex cursor-pointer items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/50">
                <input type="checkbox" checked={selected.has(story.id)} onChange={() => toggle(story.id)} />
                <span className="text-sm text-[#1c3330]">{story.name}</span>
              </label>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href={printHref}
          className="inline-flex h-11 items-center rounded-full bg-[#1e4038] px-5 text-sm text-[#f6f1e6]"
        >
          Open print view ({ids.length})
        </Link>
        <Button
          type="button"
          disabled={busy || ids.length === 0}
          variant="outline"
          className="h-11 rounded-full border-[#d3c4ae]"
          onClick={() => void downloadCombinedPdf()}
        >
          {busy ? "Building PDF…" : `Download combined PDF (${ids.length})`}
        </Button>
      </div>
      <p className="max-w-xl text-sm text-[#5e6b64]">
        The print view shows each card at A5 landscape with backgrounds. Use the browser&apos;s Save as PDF with
        background graphics enabled.
      </p>
      {error ? <p className="text-sm text-[#6b3a28]">{error}</p> : null}
    </div>
  );
}