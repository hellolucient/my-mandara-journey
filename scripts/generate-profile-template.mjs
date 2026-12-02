import { writeFile, mkdir } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
} from "docx";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dirname, "../public/templates");

const field = (label, hint = "") =>
  new Paragraph({
    spacing: { after: 120 },
    children: [
      new TextRun({ text: `${label}: `, bold: true }),
      new TextRun({ text: hint, italics: true, color: "666666" }),
    ],
  });

const doc = new Document({
  sections: [
    {
      properties: {},
      children: [
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          spacing: { after: 200 },
          children: [new TextRun("Mandara journey profile")],
        }),
        new Paragraph({
          spacing: { after: 240 },
          children: [
            new TextRun(
              "Fill in each labelled field below. Embed up to three photographs anywhere in this document (Insert → Pictures). For the timeline, add one line per moment using the format shown.",
            ),
          ],
        }),
        field("Name", "full name as it should appear on the card"),
        field("Role", "e.g. Therapist, Spa Supervisor"),
        field("Property / Resort", "choose from the resort list or type the property name"),
        field("Location (on card)", "e.g. Malé — optional if already in the resort name"),
        field("With Mandara since", "month and year, e.g. November 2024"),
        field("Pronoun (she/he/they)", "for the story paragraph voice"),
        field("Quote", "their words, in quote marks if you like"),
        field("Story", "short paragraph for the card (or leave blank to draft from the timeline)"),
        new Paragraph({
          spacing: { before: 200, after: 120 },
          children: [new TextRun({ text: "Timeline:", bold: true })],
        }),
        new Paragraph({
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: "One moment per line: Date | kind | title | detail | place",
              italics: true,
              color: "666666",
            }),
          ],
        }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: {
            top: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" },
            bottom: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" },
            left: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" },
            right: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" },
            insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" },
            insideVertical: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" },
          },
          rows: [
            new TableRow({
              children: [
                new TableCell({
                  children: [
                    new Paragraph({
                      children: [
                        new TextRun(
                          "2024-11 | training | Training begins in Sanur, Bali | about three months including OJT | Sanur, Bali",
                        ),
                      ],
                    }),
                  ],
                }),
              ],
            }),
            new TableRow({
              children: [
                new TableCell({
                  children: [
                    new Paragraph({
                      children: [
                        new TextRun(
                          "2025-06 | posting | First Maldives posting | Adaaran Vadoo | South Malé Atoll",
                        ),
                      ],
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
        new Paragraph({
          spacing: { before: 240 },
          children: [
            new TextRun({
              text: "Kinds: training, posting, achievement, next",
              italics: true,
              color: "666666",
            }),
          ],
        }),
        new Paragraph({
          spacing: { before: 200 },
          children: [
            new TextRun({
              text: "Photographs: embed up to three images in this document (they are imported automatically).",
              italics: true,
            }),
          ],
        }),
      ],
    },
  ],
});

await mkdir(outDir, { recursive: true });
const buffer = await Packer.toBuffer(doc);
await writeFile(join(outDir, "mandara-profile-template.docx"), buffer);
console.log("Wrote public/templates/mandara-profile-template.docx");