import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const base = process.env.CARD_CAPTURE_BASE ?? "https://my-mandara-journey.vercel.app";
const outDir = "/opt/cursor/artifacts";

async function main() {
  await mkdir(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  await page.goto(base, { waitUntil: "networkidle" });
  await page.locator(".a5-sheet").first().screenshot({
    path: `${outDir}/production-landing-sample-card.png`,
  });
  await browser.close();
  console.log(`wrote ${outDir}/production-landing-sample-card.png`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});