const SENTENCE_END = /(?<=[.!?…])\s+(?=[A-Z"“‘(\d])/;

export function splitSentences(paragraph: string): string[] {
  const trimmed = paragraph.trim();
  if (!trimmed) return [];
  const parts = trimmed.split(SENTENCE_END).map((s) => s.trim()).filter(Boolean);
  if (parts.length > 0) return parts;
  return [trimmed];
}

/** Preserve source paragraphs; within each, group every 2–3 sentences for display. */
export function formatNarrativeParagraphs(narrative: string): string[] {
  const blocks = narrative.trim().split(/\n\s*\n/).filter(Boolean);
  const source = blocks.length > 0 ? blocks : [narrative.trim()].filter(Boolean);
  const out: string[] = [];

  for (const block of source) {
    const sentences = splitSentences(block.replace(/\n/g, " ").replace(/\s+/g, " "));
    let i = 0;
    let group = 0;
    while (i < sentences.length) {
      const remaining = sentences.length - i;
      const take = remaining <= 1 ? 1 : group % 2 === 0 ? 2 : 3;
      const chunk = sentences.slice(i, i + Math.min(take, remaining));
      out.push(chunk.join(" "));
      i += chunk.length;
      group += 1;
    }
  }
  return out.filter(Boolean);
}

export function wordTrimWithEllipsis(text: string, maxChars: number): { body: string; ellipsis: boolean } {
  const trimmed = text.trim();
  if (trimmed.length <= maxChars) return { body: trimmed, ellipsis: false };
  let cut = trimmed.slice(0, maxChars);
  const sp = cut.lastIndexOf(" ");
  if (sp > maxChars * 0.45) cut = cut.slice(0, sp);
  return { body: cut.trimEnd(), ellipsis: true };
}

export function paragraphsFromNarrative(narrative: string, maxChars?: number): string[] {
  const trimmed = narrative.trim();
  if (!trimmed) return [];
  if (maxChars === undefined) return formatNarrativeParagraphs(trimmed);
  const { body, ellipsis } = wordTrimWithEllipsis(trimmed, maxChars);
  const paras = formatNarrativeParagraphs(body);
  if (ellipsis && paras.length > 0) {
    const last = paras.length - 1;
    paras[last] = `${paras[last]}…`;
  }
  return paras;
}

/** @deprecated sentence-based cap; cards now measure fit at render time */
export function truncateNarrativeAtSentence(narrative: string, maxChars: number): { text: string; truncated: boolean } {
  const { body, ellipsis } = wordTrimWithEllipsis(narrative, maxChars);
  return { text: body, truncated: ellipsis };
}