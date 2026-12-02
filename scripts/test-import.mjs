import { readFile } from "node:fs/promises";

const cases = [
  { file: "maya-srinivasan.docx", minPhotos: 0 },
  { file: "jordan-fake.docx", minPhotos: 0 },
  { file: "with-embedded-photo.docx", minPhotos: 1, expectName: "Photo Fixture Test" },
];

async function main() {
  const { formatNarrativeParagraphs, truncateNarrativeAtSentence } = await import("../src/lib/card-narrative.ts");
  const paras = formatNarrativeParagraphs("One. Two. Three. Four. Five.");
  if (paras.length < 2) throw new Error("formatNarrativeParagraphs should split sentences");
  const trunc = truncateNarrativeAtSentence("Alpha. Beta. Gamma.", 12);
  if (!trunc.truncated || !trunc.text.startsWith("Alpha.")) throw new Error("truncateNarrativeAtSentence");

  const { stripPhotoCaptionsFromNarrative } = await import("../src/lib/photo-caption.ts");
  const captionCases = [
    ["Before After\nShe joined in 2020.", "She joined in 2020."],
    ["Before After She began training.", "She began training."],
    ["Before\nStory text.", "Story text."],
    ["After\nMore story.", "More story."],
    ["Real story only.", "Real story only."],
  ];
  for (const [input, expected] of captionCases) {
    const got = stripPhotoCaptionsFromNarrative(input);
    if (got !== expected) throw new Error(`caption strip: got ${JSON.stringify(got)} expected ${JSON.stringify(expected)}`);
  }

  const { parseProfileDocx } = await import("../src/lib/docx-import.ts");
  for (const { file, minPhotos, expectName } of cases) {
    const buf = await readFile(`fixtures/sample-profiles/${file}`);
    const r = await parseProfileDocx(buf, file);
    console.log(file, {
      name: r.name,
      flags: r.flags.length,
      events: r.events.length,
      photos: r.photos.length,
    });
    if (expectName && r.name !== expectName) {
      throw new Error(`${file}: expected name ${expectName}, got ${r.name}`);
    }
    if (r.photos.length < minPhotos) {
      throw new Error(`${file}: expected at least ${minPhotos} photo(s), got ${r.photos.length}`);
    }
    if (file === "with-embedded-photo.docx") {
      const hasPronounFlag = r.flags.some((f) => f.includes("Pronoun not found"));
      if (hasPronounFlag) {
        throw new Error(`${file}: pronoun flag should not appear when story is present`);
      }
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});