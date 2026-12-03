/**
 * Screenshots for story-fit + photo frame + zoom verification.
 */
import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const outDir = process.env.SCREENSHOT_OUT_DIR ?? "/opt/cursor/artifacts";
const base = (
  process.env.CARD_CAPTURE_BASE ??
  process.env.PREVIEW_BASE_URL ??
  "http://127.0.0.1:3000"
).replace(/\/$/, "");

const unbroken = `${"Supercalifragilisticexpialidocious".repeat(4)} `.repeat(8);
const proseUnit =
  "I joined Mandara in 2017 as a Spa Therapist, and today I am grateful for every lesson along the way. ";
let prose = "";
while (prose.length < 1000) prose += proseUnit;

await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();

async function cardShot(name, story) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await context.addInitScript((s) => {
    window.__verifyStory = s;
  }, story);
  const page = await context.newPage();
  await page.goto(`${base}/card-layout-preview/verify-fixes?mode=inject`, { waitUntil: "networkidle", timeout: 120000 });
  await page.waitForSelector("[data-card-ready]", { timeout: 60000 });
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(300);
  const overflow = await page.evaluate(() => {
    const sheet = document.querySelector("[data-card-ready]");
    const scroll = sheet?.querySelector(".card-story-box__scroll");
    const inner = sheet?.querySelector("[data-card-narrative]");
    if (!scroll || !inner) return null;
    return inner.scrollHeight > scroll.clientHeight + 2;
  });
  await page.locator(".a5-sheet").screenshot({ path: `${outDir}/${name}.png` });
  await page.pdf({ path: `${outDir}/${name}.pdf`, width: "210mm", height: "148mm", printBackground: true });
  await context.close();
  return overflow;
}

const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });

const fixtures = JSON.parse(await readFile("src/fixtures/hakuraa-manager-card-text.json", "utf8"));

const longStory = {
  quote: fixtures.dinda.quote,
  goal: fixtures.dinda.goal,
  narrative: `${prose.trim()}\n\n${unbroken}`.slice(0, 1150),
  photos: ["/fixtures/hakuraa/putri-1.jpg", "/fixtures/hakuraa/dinda-1.jpg"],
  zoomA: 1,
  zoomB: 1,
};

const proseStory = {
  quote: fixtures.dinda.quote,
  goal: fixtures.dinda.goal,
  narrative: prose.trim().slice(0, 1020),
  photos: ["/fixtures/hakuraa/putri-1.jpg", "/fixtures/hakuraa/dinda-2.jpg"],
  zoomA: 1,
  zoomB: 1.5,
};

const longOverflow = await cardShot("verify-story-overflow-1100", longStory);
const proseFit = await cardShot("verify-story-prose-at-limit", proseStory);

await page.goto(`${base}/card-layout-preview/verify-fixes?zoom=compare`, { waitUntil: "networkidle" });
await page.waitForSelector("[data-zoom-1]");
await page.locator("[data-zoom-1]").screenshot({ path: `${outDir}/verify-photo-zoom-1x.png` });
await page.locator("[data-zoom-15]").screenshot({ path: `${outDir}/verify-photo-zoom-1_5x.png` });

await browser.close();
await writeFile(
  `${outDir}/verify-fix-results.json`,
  JSON.stringify({ longOverflow, proseFit, limits: { proseLen: proseStory.narrative.length, longLen: longStory.narrative.length } }, null, 2),
);
console.log(JSON.stringify({ longOverflow, proseFit }, null, 2));