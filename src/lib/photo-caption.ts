/** Standalone docx / paste lines that are photo captions, not story text. */
const STANDALONE_PHOTO_CAPTION = /^(before(\s+after)?|after)\.?$/i;

/**
 * Removes caption-only lines and a leading "Before After" prefix merged into the story field.
 */
export function stripPhotoCaptionsFromNarrative(narrative: string): string {
  let text = narrative.trim();
  if (!text) return text;

  const lines = text.split(/\n/);
  const kept = lines.filter((line) => !STANDALONE_PHOTO_CAPTION.test(line.trim()));
  text = kept.join("\n").trim();
  text = text.replace(/^Before\s+After(?=\s+)/i, "").trim();
  return text;
}