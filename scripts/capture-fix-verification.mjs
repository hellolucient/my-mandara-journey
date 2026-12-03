/**
 * Screenshots for story-fit + photo frame + zoom verification.
 */
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const outDir = process.env.SCREENSHOT_OUT_DIR ?? "/opt/cursor/artifacts";
const base = (
  process.env.CARD_CAPTURE_BASE ??
  process.env.PREVIEW_BASE_URL ??
  "http://127.0.0.1:3000"
).replace(/\/$/, "");

const EPS = 2;

await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();

function cardSheetSelector(scope = "page") {
  if (scope === "editor") {
    return "[data-verify-editor-shell] .sheet-scale [data-card-ready]";
  }
  return "[data-verify-card] [data-card-ready]";
}

async function waitForCardReady(page, scope = "page") {
  const selector = cardSheetSelector(scope);
  await page.waitForSelector(selector, { timeout: 60_000 });
  await page.evaluate(async ({ eps, selector }) => {
    const sheet = document.querySelector(selector);
    if (!sheet) return;
    await document.fonts?.ready;
    const images = [...sheet.querySelectorAll("img")];
    await Promise.all(
      images.map(
        (img) =>
          new Promise((resolve) => {
            if (img.complete && img.naturalWidth > 0) {
              resolve();
              return;
            }
            const done = () => {
              img.removeEventListener("load", done);
              img.removeEventListener("error", done);
              resolve();
            };
            img.addEventListener("load", done);
            img.addEventListener("error", done);
            if (img.complete) done();
          }),
      ),
    );
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    window.__lastFit = (() => {
      const storyScroll = sheet.querySelector(".card-story-box__scroll");
      const narrative = sheet.querySelector("[data-card-narrative]");
      const identity = sheet.querySelector("[data-card-identity]");
      const quoteEl =
        identity?.querySelector("[data-card-quote]") ?? identity?.querySelector("blockquote");
      const storyOverflow =
        storyScroll && narrative
          ? narrative.scrollHeight > storyScroll.clientHeight + eps
          : false;
      const quoteOverflow = quoteEl
        ? quoteEl.scrollHeight > quoteEl.clientHeight + eps
        : false;
      return {
        storyOverflow,
        quoteOverflow,
        fits: !storyOverflow && !quoteOverflow,
        metrics: {
          narrativeLen: narrative?.textContent?.length ?? 0,
          story: storyScroll && narrative
            ? { scrollHeight: narrative.scrollHeight, clientHeight: storyScroll.clientHeight }
            : null,
          quote: quoteEl
            ? { scrollHeight: quoteEl.scrollHeight, clientHeight: quoteEl.clientHeight }
            : null,
        },
      };
    })();
  }, { eps: EPS, selector });
  await page.waitForTimeout(150);
  return page.evaluate(() => window.__lastFit);
}

async function cardCaseShot(name, query) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.goto(`${base}/card-layout-preview/verify-fixes?${query}`, {
    waitUntil: "networkidle",
    timeout: 120_000,
  });
  const fit = await waitForCardReady(page, "card");
  await page.locator(".a5-sheet").screenshot({ path: `${outDir}/${name}.png` });
  await page.pdf({ path: `${outDir}/${name}.pdf`, width: "210mm", height: "148mm", printBackground: true });
  await page.close();
  return fit;
}

async function editorCounterShot(name, query) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1100 } });
  await page.goto(`${base}/card-layout-preview/verify-fixes?${query}`, {
    waitUntil: "domcontentloaded",
    timeout: 120_000,
  });
  await page.waitForSelector("[data-verify-editor-story-counter]", { timeout: 90_000 });
  const editorSelector = cardSheetSelector("editor");
  await page.waitForFunction(
    ({ selector, eps }) => {
      const sheet = document.querySelector(selector);
      const scroll = sheet?.querySelector(".card-story-box__scroll");
      const inner = sheet?.querySelector("[data-card-narrative]");
      if (!scroll || !inner) return false;
      const domOverflow = inner.scrollHeight > scroll.clientHeight + eps;
      const attrOverflow =
        document.querySelector("[data-verify-editor-story-counter]")?.getAttribute("data-story-overflow") === "1";
      return domOverflow === attrOverflow;
    },
    { selector: editorSelector, eps: EPS },
    { timeout: 60_000 },
  );
  await waitForCardReady(page, "editor");
  const overflow = (await page.getAttribute("[data-verify-editor-story-counter]", "data-story-overflow")) === "1";
  await page.locator("[data-verify-editor-story-counter]").screenshot({
    path: `${outDir}/${name}.png`,
  });
  await page.close();
  return overflow;
}

const trentOverflow = await cardCaseShot(
  "verify-trent-overflow-1100",
  "case=trent-overflow",
);
const proseAtLimit = await cardCaseShot("verify-prose-at-1024", "case=prose-1024");
await cardCaseShot("verify-trent-photo-frames", "case=trent-frames");

const editorOverflow = await editorCounterShot(
  "verify-editor-counter-overflow",
  "mode=editor&case=trent-overflow",
);
const editorFits = await editorCounterShot(
  "verify-editor-counter-fits",
  "mode=editor&case=prose-1024",
);

const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
await page.goto(`${base}/card-layout-preview/verify-fixes?zoom=compare`, { waitUntil: "networkidle" });
await page.waitForSelector("[data-zoom-1]");
await page.locator("[data-zoom-1]").screenshot({ path: `${outDir}/verify-photo-zoom-1x.png` });
await page.locator("[data-zoom-15]").screenshot({ path: `${outDir}/verify-photo-zoom-1_5x.png` });
await page.close();

await browser.close();

const results = {
  trentOverflowStory: trentOverflow,
  proseAt1024: proseAtLimit,
  editorCounterShowsOverflow: editorOverflow,
  editorCounterShowsFits: !editorFits,
  proseAt1024StoryFits: proseAtLimit.fits,
  narrativeLengths: {
    trentOverflow: trentOverflow.story?.metrics?.narrativeLen ?? trentOverflow.metrics?.narrativeLen,
    proseAt1024: proseAtLimit.metrics?.narrativeLen,
  },
  expected: {
    trentStoryOverflow: true,
    proseStoryFits: true,
    editorOverflowMatchesDom: editorOverflow === trentOverflow.storyOverflow,
    editorFitsMatchesDom: !editorFits && proseAtLimit.fits,
  },
};

await writeFile(`${outDir}/verify-fix-results.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));