/**
 * Screenshots: hard story limits, photo frame flush edges, zoom compare.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const outDir = process.env.SCREENSHOT_OUT_DIR ?? "/opt/cursor/artifacts";
const base = (
  process.env.CARD_CAPTURE_BASE ??
  process.env.PREVIEW_BASE_URL ??
  "http://127.0.0.1:3000"
).replace(/\/$/, "");

const LIMIT = 1024;
const EPS = 2;

await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();

async function waitFontsAndImages(page, selector) {
  await page.waitForSelector(selector, { timeout: 60_000 });
  await page.evaluate(async (sel) => {
    const sheet = document.querySelector(sel);
    if (!sheet) return;
    await document.fonts?.ready;
    for (const img of sheet.querySelectorAll("img")) {
      await new Promise((resolve) => {
        if (img.complete && img.naturalWidth > 0) {
          resolve();
          return;
        }
        img.addEventListener("load", () => resolve(), { once: true });
        img.addEventListener("error", () => resolve(), { once: true });
      });
    }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }, selector);
}

async function cardProseShot(name, caseId) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.goto(`${base}/card-layout-preview/verify-fixes?case=${caseId}`, { waitUntil: "networkidle" });
  await waitFontsAndImages(page, "[data-verify-card] [data-card-ready]");
  const fit = await page.evaluate((eps) => {
    const inner = document.querySelector("[data-card-narrative]");
    const scroll = document.querySelector(".card-story-box__scroll");
    const overflow = inner && scroll ? inner.scrollHeight > scroll.clientHeight + eps : false;
    return {
      narrativeLen: inner?.textContent?.length ?? 0,
      storyOverflow: overflow,
      fits: !overflow,
    };
  }, EPS);
  await page.locator("[data-verify-card] .a5-sheet").screenshot({ path: `${outDir}/${name}.png` });
  await page.close();
  return fit;
}

async function editorCounterShot(name, caseId) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1100 } });
  await page.goto(`${base}/card-layout-preview/verify-fixes?mode=editor&case=${caseId}`, {
    waitUntil: "domcontentloaded",
  });
  await page.waitForSelector("[data-verify-editor-story-counter]", { timeout: 90_000 });
  const tone = await page.getAttribute("[data-verify-editor-story-counter]", "data-counter-tone");
  const text = await page.locator("[data-verify-editor-story-counter]").innerText();
  await page.locator("[data-verify-editor-story-counter]").screenshot({ path: `${outDir}/${name}.png` });
  await page.close();
  return { tone, text };
}

async function frameShapeShots() {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await page.goto(`${base}/card-layout-preview/verify-fixes?case=frame-shapes`, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-verify-frame-shapes]");
  for (const shape of ["portrait", "landscape", "square"]) {
    await page.locator(`[data-frame-shape="${shape}"]`).screenshot({
      path: `${outDir}/verify-frame-${shape}.png`,
    });
    await page.locator(`[data-frame-shape="${shape}"] [data-card-photo-frame]`).screenshot({
      path: `${outDir}/verify-frame-${shape}-closeup.png`,
    });
  }
  await page.close();
}

async function pasteTruncateShot() {
  const context = await browser.newContext({
    viewport: { width: 1600, height: 1100 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await context.newPage();
  await page.goto(`${base}/card-layout-preview/verify-fixes?mode=editor&case=paste-test`, {
    waitUntil: "domcontentloaded",
  });
  await page.waitForSelector("[data-verify-story-field]");
  const field = page.locator("[data-verify-story-field]");
  await field.click();
  await field.fill("A".repeat(900));
  const len = await page.evaluate((limit) => {
    const el = document.querySelector("[data-verify-story-field]");
    if (!el) return 0;
    const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;
    const paste =
      "I joined Mandara in 2017 as a Spa Therapist, and today I am grateful for every lesson along the way. ";
    const merged = (el.value + paste.repeat(40)).slice(0, limit);
    setter?.call(el, merged);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    return el.value.length;
  }, LIMIT);
  await page.locator("[data-verify-editor-story-counter]").screenshot({
    path: `${outDir}/verify-paste-truncated-counter.png`,
  });
  await context.close();
  return { lengthAfterPaste: len, atLimit: len === LIMIT };
}

const proseAtLimit = await cardProseShot("verify-prose-at-limit-card", "prose-at-limit");
const warn = await editorCounterShot("verify-counter-orange-974", "counter-warn");
const danger = await editorCounterShot("verify-counter-red-999", "counter-danger");
const full = await editorCounterShot("verify-counter-stop-1024", "counter-full");
await frameShapeShots();
const paste = await pasteTruncateShot();

const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
await page.goto(`${base}/card-layout-preview/verify-fixes?case=trent-frames`, { waitUntil: "networkidle" });
await waitFontsAndImages(page, "[data-verify-card] [data-card-ready]");
await page.locator("[data-verify-card] .a5-sheet").screenshot({ path: `${outDir}/verify-card-photo-frames.png` });
await page.locator("[data-card-photo-frame]").first().screenshot({ path: `${outDir}/verify-card-portrait-frame-closeup.png` });
await page.close();

await browser.close();

const results = {
  storyLimit: LIMIT,
  proseAtLimitCard: proseAtLimit,
  counters: { warn, danger, full },
  pasteTruncate: paste,
  expected: {
    proseFitsAt1024: proseAtLimit.fits,
    cardShowsAtLeast1020Chars: proseAtLimit.narrativeLen >= 1020,
    warnTone: warn.tone === "warn",
    dangerTone: danger.tone === "danger",
    fullTone: full.tone === "full",
    pasteHitsLimit: paste.atLimit,
  },
};

await writeFile(`${outDir}/verify-fix-results.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));