var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var stdin_exports = {};
__export(stdin_exports, {
  formatNarrativeParagraphs: () => formatNarrativeParagraphs,
  paragraphsFromNarrative: () => paragraphsFromNarrative,
  splitSentences: () => splitSentences,
  truncateNarrativeAtSentence: () => truncateNarrativeAtSentence,
  wordTrimWithEllipsis: () => wordTrimWithEllipsis
});
module.exports = __toCommonJS(stdin_exports);
const SENTENCE_END = /(?<=[.!?…])\s+(?=[A-Z"“‘(\d])/;
function splitSentences(paragraph) {
  const trimmed = paragraph.trim();
  if (!trimmed) return [];
  const parts = trimmed.split(SENTENCE_END).map((s) => s.trim()).filter(Boolean);
  if (parts.length > 0) return parts;
  return [trimmed];
}
function formatNarrativeParagraphs(narrative) {
  const blocks = narrative.trim().split(/\n\s*\n/).filter(Boolean);
  const source = blocks.length > 0 ? blocks : [narrative.trim()].filter(Boolean);
  const out = [];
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
function wordTrimWithEllipsis(text, maxChars) {
  const trimmed = text.trim();
  if (trimmed.length <= maxChars) return { body: trimmed, ellipsis: false };
  let cut = trimmed.slice(0, maxChars);
  const sp = cut.lastIndexOf(" ");
  if (sp > maxChars * 0.45) cut = cut.slice(0, sp);
  return { body: cut.trimEnd(), ellipsis: true };
}
function paragraphsFromNarrative(narrative, maxChars) {
  const trimmed = narrative.trim();
  if (!trimmed) return [];
  if (maxChars === void 0) return formatNarrativeParagraphs(trimmed);
  const { body, ellipsis } = wordTrimWithEllipsis(trimmed, maxChars);
  const paras = formatNarrativeParagraphs(body);
  if (ellipsis && paras.length > 0) {
    const last = paras.length - 1;
    paras[last] = `${paras[last]}\u2026`;
  }
  return paras;
}
function truncateNarrativeAtSentence(narrative, maxChars) {
  const { body, ellipsis } = wordTrimWithEllipsis(narrative, maxChars);
  return { text: body, truncated: ellipsis };
}
