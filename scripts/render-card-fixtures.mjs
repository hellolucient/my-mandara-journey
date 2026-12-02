import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const base = process.env.CARD_CAPTURE_BASE ?? "http://127.0.0.1:3001";
const outDir = "/opt/cursor/artifacts";

const shots = [
  { id: "one-portrait", file: "card-fixture-1-portrait.png" },
  { id: "two-portrait", file: "card-fixture-2-portrait.png" },
  { id: "two-landscape", file: "card-fixture-2-landscape.png" },
  { id: "three-mix", file: "card-fixture-3-mixed.png" },
];

async function main() {
  await mkdir(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 1200 } });
  await page.goto(`${base}/card-layout-preview`, { waitUntil: "networkidle", timeout: 120_000 });

  for (const { id, file } of shots) {
    const card = page.locator(`#${id} .a5-sheet`);
    await card.scrollIntoViewIfNeeded();
    await card.screenshot({ path: `${outDir}/${file}` });
    console.log(`wrote ${outDir}/${file}`);
  }

  await browser.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});