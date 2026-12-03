import { writeFile, mkdir } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { Document, Packer, Paragraph, TextRun, ImageRun } from "docx";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dirname, "../fixtures/sample-profiles");

/** Minimal valid JPEG for embedded-word/media tests. */
const TINY_JPEG = Buffer.from(
  "/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCwAA8A/9k=",
  "base64",
);

function field(label, value) {
  return new Paragraph({
    spacing: { after: 100 },
    children: [new TextRun({ text: `${label}: `, bold: true }), new TextRun(value)],
  });
}

await mkdir(outDir, { recursive: true });

const children = [
  field("Name", "Photo Fixture Test"),
  field("Role", "Therapist"),
  field("Property / Resort", "Barceló Nasandhura Malé"),
  field("Location (on card)", "Malé"),
  field("With Mandara since", "June 2024"),
  field("Quote", "A quote for the card."),
  new Paragraph({
    children: [
      new ImageRun({
        data: TINY_JPEG,
        transformation: { width: 80, height: 60 },
        type: "jpg",
      }),
    ],
  }),
  field("Story", "A short story paragraph for import testing."),
  new Paragraph({ spacing: { before: 200, after: 80 }, children: [new TextRun({ text: "Timeline:", bold: true })] }),
  new Paragraph({
    spacing: { after: 60 },
    children: [new TextRun("• 2024-06 | posting | First contract | Malé |")],
  }),
];

const doc = new Document({ sections: [{ properties: {}, children }] });
const buffer = await Packer.toBuffer(doc);
const outFile = "with-embedded-photo.docx";
await writeFile(join(outDir, outFile), buffer);
console.log("Wrote", outFile);