import { readFile } from "node:fs/promises";

async function main() {
  const { parseProfileDocx } = await import("../src/lib/docx-import.ts");
  for (const file of ["maya-srinivasan.docx", "jordan-fake.docx"]) {
    const buf = await readFile(`fixtures/sample-profiles/${file}`);
    const r = await parseProfileDocx(buf, file);
    console.log(file, {
      name: r.name,
      flags: r.flags.length,
      events: r.events.length,
      narrativeIsDraft: r.narrativeIsDraft,
      photos: r.photos.length,
    });
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});