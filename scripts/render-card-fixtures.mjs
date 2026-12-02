import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const base = process.env.CARD_CAPTURE_BASE ?? "http://127.0.0.1:3001";
const outDir = "/opt/cursor/artifacts";

const shots = [
  { id: "verify-dinda-2-landscape", file: "card-verify-dinda-2-landscape.png" },
  { id: "verify-putri-1-portrait", file: "card-verify-putri-1-portrait.png" },
  { id: "verify-meisya-2-portrait", file: "card-verify-meisya-2-portrait.png" },
];

async function waitFit(page) {
  await page.waitForSelector(".a5-sheet[data-card-ready]", { timeout: 30_000 });
  await page.waitForTimeout(200);
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 1200 } });
  await page.goto(`${base}/card-layout-preview`, { waitUntil: "networkidle", timeout: 120_000 });

  for (const { id, file } of shots) {
    const card = page.locator(`#${id} .a5-sheet`);
    await card.scrollIntoViewIfNeeded();
    await waitFit(page);
    const anchors = await page.evaluate((fixtureId) => {
      const root = document.getElementById(fixtureId);
      const sheet = root?.querySelector(".a5-sheet");
      const relTop = (sel) => {
        const el = root?.querySelector(sel);
        if (!sheet || !el) return null;
        return Math.round(el.getBoundingClientRect().top - sheet.getBoundingClientRect().top);
      };
      return {
        photo: relTop("[data-photo-band]"),
        identity: relTop("[data-card-identity]"),
        story: relTop("[data-card-story-box]"),
      };
    }, id);
    console.log(id, "y-anchors", anchors);
    const clip = await page.evaluate((fixtureId) => {
      const story = document.querySelector(`#${fixtureId} [data-card-narrative]`);
      const box = document.querySelector(`#${fixtureId} [data-card-story-box]`);
      const scroll = story?.parentElement;
      if (!box || !story || !scroll) return null;
      return {
        overflow: story.scrollHeight - scroll.clientHeight,
        hasEllipsis: story.textContent?.includes("…"),
      };
    }, id);
    console.log(id, clip);
    await card.screenshot({ path: `${outDir}/${file}` });
    console.log(`wrote ${outDir}/${file}`);
  }

  await browser.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});