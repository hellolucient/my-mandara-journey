import { readFile } from "node:fs/promises";

const cases = [
  { file: "maya-srinivasan.docx", minPhotos: 0 },
  { file: "jordan-fake.docx", minPhotos: 0 },
  { file: "with-embedded-photo.docx", minPhotos: 1, expectName: "Photo Fixture Test" },
];

async function main() {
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