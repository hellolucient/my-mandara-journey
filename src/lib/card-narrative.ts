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
    while (i < sentences.length) {
      const take = sentences.length - i === 1 ? 1 : (i + 2) % 3 === 0 ? 3 : 2;
      const chunk = sentences.slice(i, i + Math.min(take, sentences.length - i));
      out.push(chunk.join(" "));
      i += chunk.length;
    }
  }
  return out;
}

export function truncateNarrativeAtSentence(narrative: string, maxChars: number): { text: string; truncated: boolean } {
  const trimmed = narrative.trim();
  if (trimmed.length <= maxChars) return { text: trimmed, truncated: false };

  const sentences = splitSentences(trimmed.replace(/\n\s*\n/g, " ").replace(/\s+/g, " "));
  let acc = "";
  for (const sentence of sentences) {
    const next = acc ? `${acc} ${sentence}` : sentence;
    if (next.length > maxChars) break;
    acc = next;
  }
  if (acc.length >= Math.min(80, maxChars * 0.15)) {
    return { text: acc, truncated: true };
  }
  const hard = trimmed.slice(0, maxChars);
  const lastSpace = hard.lastIndexOf(" ");
  return {
    text: lastSpace > 40 ? hard.slice(0, lastSpace) : hard,
    truncated: true,
  };
}

export function narrativeForCard(narrative: string, maxChars: number): { paragraphs: string[]; truncated: boolean } {
  const { text, truncated } = truncateNarrativeAtSentence(narrative, maxChars);
  return { paragraphs: formatNarrativeParagraphs(text), truncated };
}