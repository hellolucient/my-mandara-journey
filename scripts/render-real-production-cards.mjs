import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const base = process.env.CARD_CAPTURE_BASE ?? "http://127.0.0.1:3001";
const outDir = "/opt/cursor/artifacts";

const IDS = [
  "080a0f06-1685-4084-9974-9980623a66e5",
  "9699b92c-9e0a-4c05-ade7-6eff82ff8c6c",
  "211db6fe-632b-40b6-afbf-0006c3f9dc8f",
];

const SLUG = {
  "080a0f06-1685-4084-9974-9980623a66e5": "dinda",
  "9699b92c-9e0a-4c05-ade7-6eff82ff8c6c": "putri",
  "211db6fe-632b-40b6-afbf-0006c3f9dc8f": "meisya",
};

function limitsFromConstants() {
  const path = fileURLToPath(new URL("../src/lib/card-constants.ts", import.meta.url));
  const src = readFileSync(path, "utf8");
  const a = /STORY_CARD_CHAR_LIMIT_A = (\d+)/.exec(src)?.[1];
  const b = /STORY_CARD_CHAR_LIMIT_B = (\d+)/.exec(src)?.[1];
  return { a: Number(a), b: Number(b) };
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const limits = limitsFromConstants();
  console.log("limits", limits);

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 1400 } });

  for (const layout of ["A", "B"]) {
    const url = `${base}/card-layout-preview/real?layout=${layout}&ids=${IDS.join(",")}`;
    await page.goto(url, { waitUntil: "networkidle", timeout: 180_000 });
    await page.waitForSelector(`[data-card-layout="${layout}"]`, { timeout: 60_000 });
    await page.evaluate(() => document.fonts?.ready);
    await page.waitForTimeout(800);

    for (const id of IDS) {
      const slug = SLUG[id];
      const card = page.locator(`#real-${layout}-${id} .a5-sheet`);
      await card.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      const clip = await page.evaluate((fixtureId) => {
        const inner = document.querySelector(`#${fixtureId} [data-card-narrative]`);
        const scroll = inner?.parentElement;
        return scroll && inner ? inner.scrollHeight <= scroll.clientHeight + 1 : null;
      }, `real-${layout}-${id}`);
      const file = `card-real-${slug}-layout-${layout.toLowerCase()}.png`;
      await card.screenshot({ path: `${outDir}/${file}` });
      console.log(file, { layout, clipOk: clip });
    }
  }

  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});