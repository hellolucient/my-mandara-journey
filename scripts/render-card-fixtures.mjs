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
  await page.waitForFunction(
    () => document.querySelector(".a5-sheet[data-narrative-fit-ready]"),
    { timeout: 30_000 },
  );
  await page.waitForTimeout(150);
}

async function bandDeadSpace(page, id) {
  return page.evaluate((fixtureId) => {
    const root = document.querySelector(`#${fixtureId} .a5-sheet`);
    const shell = root?.querySelector("[data-card-narrative-shell]");
    const inner = root?.querySelector("[data-card-narrative]");
    if (!shell || !inner) return null;
    const gap = shell.clientHeight - inner.scrollHeight;
    return { shellH: shell.clientHeight, innerH: inner.scrollHeight, gapPx: gap };
  }, id);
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
    const metrics = await bandDeadSpace(page, id);
    const fitChars = await page.evaluate((fixtureId) => {
      return document.querySelector(`#${fixtureId} .a5-sheet`)?.getAttribute("data-fit-chars") ?? "?";
    }, id);
    console.log(id, { ...metrics, fitChars });
    await card.screenshot({ path: `${outDir}/${file}` });
    console.log(`wrote ${outDir}/${file}`);
  }

  await browser.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});