"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { formatNarrativeParagraphs, wordTrimWithEllipsis } from "@/lib/card-narrative";

/** Reserved clear space above the card footer / motifs (mm in class names on shell). */
const NARRATIVE_BOTTOM_INSET_MM = 4.5;

function contentFits(inner: HTMLElement): boolean {
  return inner.scrollHeight <= inner.clientHeight + 1;
}

function measureBestFit(fullText: string, inner: HTMLElement): { fitChars: number; paragraphs: string[] } {
  const trimmed = fullText.trim();
  if (!trimmed) return { fitChars: 0, paragraphs: [] };

  const render = (paragraphs: string[]) => {
    inner.replaceChildren();
    for (const text of paragraphs) {
      const p = document.createElement("p");
      p.className = "font-serif mb-1.5 text-left text-[13px] leading-[1.38] text-[#243833] last:mb-0";
      p.textContent = text;
      inner.appendChild(p);
    }
  };

  const probe = (charCount: number): string[] => {
    const { body, ellipsis } = wordTrimWithEllipsis(trimmed, charCount);
    const paras = formatNarrativeParagraphs(body);
    if (ellipsis && paras.length > 0) paras[paras.length - 1] = `${paras[paras.length - 1]}…`;
    return paras;
  };

  render(formatNarrativeParagraphs(trimmed));
  if (contentFits(inner)) {
    return { fitChars: trimmed.length, paragraphs: formatNarrativeParagraphs(trimmed) };
  }

  let lo = 1;
  let hi = trimmed.length;
  let bestChars = 0;
  let bestParas = probe(1);

  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const paras = probe(mid);
    render(paras);
    if (contentFits(inner)) {
      bestChars = mid;
      bestParas = paras;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  if (bestChars < trimmed.length) {
    bestParas = probe(bestChars);
  }

  return { fitChars: bestChars, paragraphs: bestParas };
}

export function CardNarrativeFit({
  narrative,
  onFitMeasured,
}: {
  narrative: string;
  onFitMeasured?: (fitChars: number) => void;
}) {
  const shellRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [paragraphs, setParagraphs] = useState<string[]>([]);

  const reflow = useCallback(() => {
    const shell = shellRef.current;
    const inner = measureRef.current;
    const sheet = shell?.closest(".a5-sheet");
    if (!shell || !inner || !narrative.trim()) {
      onFitMeasured?.(0);
      sheet?.setAttribute("data-narrative-fit-ready", "1");
      setParagraphs([]);
      return;
    }

    const { fitChars, paragraphs: fitParas } = measureBestFit(narrative, inner);
    setParagraphs(fitParas);
    onFitMeasured?.(fitChars);
    sheet?.setAttribute("data-narrative-fit-ready", "1");
  }, [narrative, onFitMeasured]);

  useLayoutEffect(() => {
    const shell = shellRef.current;
    if (!shell) return;

    let cancelled = false;
    const run = () => {
      if (!cancelled) reflow();
    };

    void document.fonts?.ready.then(run);
    run();

    const ro = new ResizeObserver(run);
    ro.observe(shell);
    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, [reflow]);

  if (!narrative.trim()) {
    return <div className="h-0 min-h-0 flex-1 overflow-hidden" data-card-narrative-shell />;
  }

  return (
    <div
      ref={shellRef}
      className="relative h-0 min-h-0 flex-1 overflow-hidden px-[1mm] pt-1 pb-0"
      data-card-narrative-shell
      data-narrative-bottom-mm={NARRATIVE_BOTTOM_INSET_MM}
    >
      <div
        ref={measureRef}
        className="pointer-events-none absolute inset-x-[1mm] top-1 bottom-[4.5mm] overflow-hidden opacity-0"
        aria-hidden
      />
      <div
        className="font-serif box-border h-full space-y-1.5 overflow-hidden pb-[4.5mm] text-left text-[13px] leading-[1.38] text-[#243833]"
        data-card-narrative
      >
        {paragraphs.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>
    </div>
  );
}