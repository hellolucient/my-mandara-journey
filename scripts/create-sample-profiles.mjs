import { writeFile, mkdir, readFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  ImageRun,
} from "docx";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dirname, "../fixtures/sample-profiles");
const publicSample = join(__dirname, "../public/sample/garden.svg");

function field(label, value) {
  return new Paragraph({
    spacing: { after: 100 },
    children: [new TextRun({ text: `${label}: `, bold: true }), new TextRun(value)],
  });
}

async function tinyJpegPlaceholder() {
  const svg = await readFile(publicSample);
  return new Paragraph({
    children: [
      new ImageRun({
        data: svg,
        transformation: { width: 120, height: 90 },
        type: "svg",
      }),
    ],
  });
}

const profiles = [
  {
    file: "maya-srinivasan.docx",
    name: "Maya Srinivasan",
    role: "Senior Therapist",
    resort: "Barceló Nasandhura Malé",
    location: "Malé",
    since: "March 2023",
    pronoun: "she",
    quote: "Every guest leaves with a little more calm — and so do I.",
    story:
      "Maya joined Mandara in March 2023 after training in Bali. She has worked across two Maldives properties and mentors new therapists on her team.",
    timeline: [
      "2023-03 | training | Training in Sanur | three months including OJT | Sanur, Bali",
      "2023-08 | posting | First Maldives contract | North Male Atoll |",
      "2025-01 | achievement | Lead therapist recognition | Barceló Nasandhura | Malé",
    ],
  },
  {
    file: "jordan-fake.docx",
    name: "Jordan Ellis",
    role: "Spa Supervisor",
    resort: "Hilton Maldives Amingiri",
    location: "",
    since: "July 2022",
    pronoun: "they",
    quote: "Building a team that feels like family is what keeps me here.",
    story: "",
    timeline: [
      "2022-07 | training | Mandara orientation | Bali training centre |",
      "2023-02 | posting | Supervisor posting | Amingiri |",
      "2026-04 | next | Pursuing assistant spa manager role | |",
    ],
  },
];

await mkdir(outDir, { recursive: true });

for (const profile of profiles) {
  const children = [
    field("Name", profile.name),
    field("Role", profile.role),
    field("Property / Resort", profile.resort),
    field("Location (on card)", profile.location || "(same as resort)"),
    field("With Mandara since", profile.since),
    field("Pronoun (she/he/they)", profile.pronoun),
    field("Quote", profile.quote),
    field("Story", profile.story || ""),
    new Paragraph({ spacing: { before: 200, after: 80 }, children: [new TextRun({ text: "Timeline:", bold: true })] }),
    ...profile.timeline.map(
      (line) =>
        new Paragraph({
          spacing: { after: 60 },
          children: [new TextRun(`• ${line}`)],
        }),
    ),
  ];
  try {
    children.splice(6, 0, await tinyJpegPlaceholder());
  } catch {
    // svg image optional in test fixture
  }
  const doc = new Document({ sections: [{ properties: {}, children }] });
  const buffer = await Packer.toBuffer(doc);
  await writeFile(join(outDir, profile.file), buffer);
  console.log("Wrote", profile.file);
}