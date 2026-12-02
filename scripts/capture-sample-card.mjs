import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const base = process.env.CARD_CAPTURE_BASE ?? "http://127.0.0.1:3000";
const outDir = "/opt/cursor/artifacts";

async function main() {
  await mkdir(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(`${base}/desk/sample`, { waitUntil: "networkidle" });
  await page.locator(".a5-sheet").first().screenshot({
    path: `${outDir}/card-sample-quote-photos.png`,
  });
  await browser.close();
  console.log(`wrote ${outDir}/card-sample-quote-photos.png`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});