import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const base = process.env.CARD_CAPTURE_BASE ?? "http://127.0.0.1:3001";
const out = "/opt/cursor/artifacts/card-desk-landscape-jpeg-preview.png";

async function main() {
  await mkdir("/opt/cursor/artifacts", { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  await page.goto(`${base}/card-layout-preview/desk-landscape-jpeg`, {
    waitUntil: "networkidle",
    timeout: 120_000,
  });
  await page.waitForFunction(
    () => document.querySelector(".a5-sheet[data-narrative-fit-ready]"),
    { timeout: 30_000 },
  );
  await page.waitForTimeout(400);

  const metrics = await page.evaluate(() => {
    const sheet = document.querySelector("#desk-landscape-jpeg .a5-sheet");
    const band = sheet?.querySelector('[data-photo-band="wide-landscape-pair"]');
    const leftCol = band?.children[0];
    const rightCol = band?.children[2];
    const sheetRect = sheet?.getBoundingClientRect();
    const leftRect = leftCol?.getBoundingClientRect();
    const rightRect = rightCol?.getBoundingClientRect();
    const motif = leftCol?.querySelector("svg")?.getBoundingClientRect();
    return {
      sheetW: sheetRect?.width,
      leftInside:
        leftRect && sheetRect ? leftRect.left >= sheetRect.left - 1 && leftRect.right <= sheetRect.right + 1 : null,
      rightInside:
        rightRect && sheetRect ? rightRect.left >= sheetRect.left - 1 && rightRect.right <= sheetRect.right + 1 : null,
      motifW: motif?.width,
    };
  });
  console.log("in-frame check", metrics);

  const frame = page.locator("#desk-landscape-jpeg .sheet-frame");
  await frame.screenshot({ path: out });
  console.log("wrote", out);
  await browser.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});