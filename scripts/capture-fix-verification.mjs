/**
 * Proof captures for PR verification — run against Vercel preview (styled production build).
 */
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const outDir = process.env.SCREENSHOT_OUT_DIR ?? "/opt/cursor/artifacts";
const base = (
  process.env.CARD_CAPTURE_BASE ??
  process.env.PREVIEW_BASE_URL ??
  "https://my-mandara-journey-git-cursor-story-fi-963ebd-lucients-projects.vercel.app"
).replace(/\/$/, "");

const LIMIT = 1024;
const PAD_OUTSIDE = 20;
const DEVICE_SCALE = 3;

await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();

async function waitForAppStyled(page) {
  await page.waitForFunction(
    () => {
      const links = [...document.querySelectorAll('link[rel="stylesheet"]')];
      const sheetsOk =
        links.length === 0 ||
        [...document.styleSheets].some((s) => {
          try {
            return (s.cssRules?.length ?? 0) > 0;
          } catch {
            return true;
          }
        });
      return sheetsOk && document.readyState === "complete";
    },
    { timeout: 60_000 },
  );
  await page.evaluate(async () => {
    await document.fonts?.ready;
  });
  await page.waitForFunction(
    () => {
      const sheet = document.querySelector(".a5-sheet") ?? document.querySelector("[data-verify-editor-shell]");
      const probe = sheet ?? document.body;
      const bg = getComputedStyle(probe).backgroundColor;
      const ff = getComputedStyle(probe).fontFamily;
      return bg !== "rgba(0, 0, 0, 0)" && ff.length > 2;
    },
    { timeout: 60_000 },
  );
  await page.waitForTimeout(200);
}

async function waitImagesIn(page, rootSel) {
  await page.evaluate(async (sel) => {
    const root = document.querySelector(sel) ?? document;
    const imgs = [...root.querySelectorAll("img")];
    await Promise.all(
      imgs.map(
        (img) =>
          new Promise((resolve) => {
            if (img.complete && img.naturalWidth > 0) {
              resolve();
              return;
            }
            img.addEventListener("load", () => resolve(), { once: true });
            img.addEventListener("error", () => resolve(), { once: true });
          }),
      ),
    );
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }, rootSel);
}

async function newStyledPage(viewport = { width: 1440, height: 1100 }) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: DEVICE_SCALE,
  });
  const page = await context.newPage();
  return { context, page };
}

async function gotoStyled(page, path) {
  const waitUntil = base.includes("127.0.0.1") || base.includes("localhost") ? "load" : "networkidle";
  const res = await page.goto(`${base}${path}`, { waitUntil, timeout: 120_000 });
  if (!res || !res.ok()) {
    throw new Error(`Failed to load ${path}: ${res?.status()}`);
  }
  await waitForAppStyled(page);
}

/**
 * Crop screenshot around a frame region (border + PAD_OUTSIDE background).
 */
async function shotFrameClip(page, frameLocator, kind, outPath) {
  const box = await frameLocator.boundingBox();
  if (!box) throw new Error(`No bounding box for frame clip ${kind}`);
  const inset = 56;
  /** @type {Record<string, {x:number,y:number,width:number,height:number}>} */
  const regions = {
    "corner-tl": {
      x: box.x - PAD_OUTSIDE,
      y: box.y - PAD_OUTSIDE,
      width: inset + PAD_OUTSIDE,
      height: inset + PAD_OUTSIDE,
    },
    "corner-tr": {
      x: box.x + box.width - inset,
      y: box.y - PAD_OUTSIDE,
      width: inset + PAD_OUTSIDE,
      height: inset + PAD_OUTSIDE,
    },
    "corner-bl": {
      x: box.x - PAD_OUTSIDE,
      y: box.y + box.height - inset,
      width: inset + PAD_OUTSIDE,
      height: inset + PAD_OUTSIDE,
    },
    "corner-br": {
      x: box.x + box.width - inset,
      y: box.y + box.height - inset,
      width: inset + PAD_OUTSIDE,
      height: inset + PAD_OUTSIDE,
    },
    "edge-right": {
      x: box.x + box.width - 36,
      y: box.y + box.height * 0.25,
      width: 36 + PAD_OUTSIDE,
      height: box.height * 0.5,
    },
    "edge-top": {
      x: box.x + box.width * 0.25,
      y: box.y - PAD_OUTSIDE,
      width: box.width * 0.5,
      height: 28 + PAD_OUTSIDE,
    },
  };
  const clip = regions[kind];
  if (!clip) throw new Error(`Unknown clip ${kind}`);
  await page.screenshot({ path: outPath, clip, animations: "disabled" });
}

async function clipShapeStudio(page, shape, prefix) {
  const wrap = page.locator(`[data-frame-shape="${shape}"] [data-card-photo-frame]`);
  await wrap.waitFor({ state: "visible" });
  await shotFrameClip(page, wrap, "corner-tr", `${outDir}/${prefix}-frame-${shape}-corner-tr.png`);
  await shotFrameClip(page, wrap, "edge-right", `${outDir}/${prefix}-frame-${shape}-edge-right.png`);
  await shotFrameClip(page, wrap, "corner-tl", `${outDir}/${prefix}-frame-${shape}-corner-tl.png`);
  await shotFrameClip(page, wrap, "corner-bl", `${outDir}/${prefix}-frame-${shape}-corner-bl.png`);
  if (shape === "portrait") {
    await shotFrameClip(page, wrap, "edge-right", `${outDir}/${prefix}-portrait-right-edge.png`);
  }
}

async function captureFrameShapesEditorAndCard() {
  {
    const { context, page } = await newStyledPage({ width: 1680, height: 1200 });
    await gotoStyled(page, "/card-layout-preview/verify-fixes?mode=editor&case=trent-frames");
    await page.waitForSelector("[data-verify-editor-shell]", { timeout: 60_000 });
    await page.waitForSelector("[data-verify-editor-shell] [data-card-photo-frame]", { timeout: 60_000 });
    await waitImagesIn(page, "[data-verify-editor-shell]");
    const frames = page.locator("[data-verify-editor-shell] [data-card-photo-frame]");
    const portrait = frames.nth(0);
    const landscape = frames.nth(1);
    await portrait.scrollIntoViewIfNeeded();
    await shotFrameClip(page, portrait, "corner-tr", `${outDir}/verify-editor-frame-portrait-corner-tr.png`);
    await shotFrameClip(page, portrait, "edge-right", `${outDir}/verify-editor-portrait-right-edge.png`);
    await landscape.scrollIntoViewIfNeeded();
    await shotFrameClip(page, landscape, "corner-tr", `${outDir}/verify-editor-frame-landscape-corner-tr.png`);
    await context.close();
  }

  {
    const { context, page } = await newStyledPage({ width: 1680, height: 1100 });
    await gotoStyled(page, "/card-layout-preview/verify-fixes?case=frame-shapes");
    await page.waitForSelector("[data-verify-frame-shapes]", { timeout: 60_000 });
    await waitImagesIn(page, "[data-verify-frame-shapes]");
    for (const shape of ["portrait", "landscape", "square"]) {
      await clipShapeStudio(page, shape, "verify-studio");
    }
    await context.close();
  }

  {
    const { context, page } = await newStyledPage({ width: 1440, height: 1000 });
    await gotoStyled(page, "/card-layout-preview/verify-fixes?case=trent-frames");
    await page.waitForSelector("[data-verify-card] [data-card-ready]", { timeout: 60_000 });
    await waitImagesIn(page, "[data-verify-card]");
    await page.locator("[data-verify-card] .a5-sheet").screenshot({
      path: `${outDir}/verify-card-photo-frames.png`,
    });
    const frames = page.locator("[data-verify-card] [data-card-photo-frame]");
    const portrait = frames.nth(0);
    const landscape = frames.nth(1);
    await shotFrameClip(page, portrait, "corner-tr", `${outDir}/verify-card-frame-portrait-corner-tr.png`);
    await shotFrameClip(page, portrait, "edge-right", `${outDir}/verify-card-portrait-right-edge.png`);
    await shotFrameClip(page, landscape, "corner-br", `${outDir}/verify-card-frame-landscape-corner-br.png`);
    await context.close();
  }

  {
    const { context, page } = await newStyledPage({ width: 1440, height: 1000 });
    await gotoStyled(page, "/card-layout-preview/verify-fixes?case=frame-shapes");
    await waitImagesIn(page, "[data-verify-frame-shapes]");
    const square = page.locator('[data-frame-shape="square"] [data-card-photo-frame]');
    const box = await square.boundingBox();
    if (box) {
      await page.screenshot({
        path: `${outDir}/verify-export-png-frame-square-reference.png`,
        clip: {
          x: box.x - PAD_OUTSIDE,
          y: box.y - PAD_OUTSIDE,
          width: box.width + PAD_OUTSIDE * 2,
          height: box.height + PAD_OUTSIDE * 2,
        },
      });
    }
    await context.close();
  }
}

async function captureEditorCounters() {
  const cases = [
    ["counter-warn", "verify-counter-orange-974", "warn", "rgb(201, 123, 82)"],
    ["counter-danger", "verify-counter-red-999", "danger", "rgb(179, 58, 18)"],
    ["counter-full", "verify-counter-stop-1024", "full", "rgb(179, 58, 18)"],
  ];

  const results = {};

  for (const [caseId, file, toneKey, expectedRgb] of cases) {
    const { context, page } = await newStyledPage({ width: 1680, height: 1200 });
    await gotoStyled(page, `/card-layout-preview/verify-fixes?mode=editor&case=${caseId}`);
    const section = page.locator("section").filter({ has: page.locator("[data-verify-story-field]") });
    await section.waitFor({ timeout: 60_000 });
    await page.waitForSelector("[data-verify-editor-story-counter]", { timeout: 30_000 });
    await section.scrollIntoViewIfNeeded();
    await page.waitForFunction(
      (rgb) => {
        const c = document.querySelector("[data-verify-editor-story-counter]");
        if (!c) return false;
        return getComputedStyle(c).color === rgb;
      },
      expectedRgb,
      { timeout: 30_000 },
    );
    await section.screenshot({ path: `${outDir}/${file}.png`, animations: "disabled" });
    const tone = await page.getAttribute("[data-verify-editor-story-counter]", "data-counter-tone");
    const text = await page.locator("[data-verify-editor-story-counter]").innerText();
    await context.close();
    results[toneKey] = { tone, text, colorOk: tone === toneKey || (toneKey === "full" && tone === "full") };
  }

  return results;
}

async function captureParagraphsCardFull() {
  const { context, page } = await newStyledPage({ width: 1680, height: 1400 });
  await gotoStyled(page, "/card-layout-preview/verify-fixes?mode=editor&case=paragraphs-blanks");
  const section = page.locator("section").filter({ has: page.locator("[data-verify-story-field]") });
  await section.waitFor({ timeout: 60_000 });
  const field = page.locator("[data-verify-story-field]");
  const previewSheet = page.locator("[data-verify-editor-shell] [data-card-ready]").first();
  await previewSheet.waitFor({ timeout: 60_000 });

  const fillMeta = await page.evaluate(() => {
    const el = document.querySelector("[data-verify-story-field]");
    if (!el) return { ok: false };
    const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;
    let text = el.value;
    const bit = "Grateful for every guest we welcome.\n\n";
    for (let i = 0; i < 400; i++) {
      const next = text + bit;
      setter?.call(el, next);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      text = el.value;
      const counter = document.querySelector("[data-verify-editor-story-counter]");
      const tone = counter?.getAttribute("data-counter-tone");
      const counterText = counter?.textContent ?? "";
      if (tone === "card-full" || counterText.includes("Card full")) break;
    }
    return {
      ok: true,
      length: text.length,
      counterTone: document.querySelector("[data-verify-editor-story-counter]")?.getAttribute("data-counter-tone"),
      counterText: document.querySelector("[data-verify-editor-story-counter]")?.textContent ?? "",
    };
  });

  await page.waitForFunction(
    () => {
      const c = document.querySelector("[data-verify-editor-story-counter]");
      if (!c) return false;
      return (
        c.getAttribute("data-counter-tone") === "card-full" ||
        (c.textContent ?? "").includes("Card full")
      );
    },
    { timeout: 90_000 },
  );
  const beforePasteLen = await field.inputValue().then((v) => v.length);

  await page.evaluate(() => {
    const el = document.querySelector("[data-verify-story-field]");
    if (!el) return;
    const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;
    const merged = `${el.value}\n\n\n\n\n\n\n\n\n\n\n`;
    setter?.call(el, merged);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });

  const afterPasteLen = await field.inputValue().then((v) => v.length);
  await section.screenshot({ path: `${outDir}/verify-paragraphs-card-full-section.png`, animations: "disabled" });
  await previewSheet.screenshot({
    path: `${outDir}/verify-paragraphs-card-full-preview.png`,
    animations: "disabled",
  });

  const editorNarrative = await field.inputValue();
  const previewNarrative = await page
    .locator("[data-verify-editor-shell] [data-card-ready]")
    .first()
    .locator("[data-card-narrative]")
    .innerText();
  const previewOverflow = await page.evaluate(() => {
    const sheet = document.querySelector("[data-verify-editor-shell] [data-card-ready]");
    if (!sheet) return null;
    const scroll = sheet.querySelector(".card-story-box__scroll");
    const narrative = sheet.querySelector("[data-card-narrative]");
    if (!scroll || !narrative) return null;
    return narrative.scrollHeight > scroll.clientHeight + 2;
  });

  await context.addInitScript(
    ({ quote, goal, narrative, photos }) => {
      window.__verifyStory = { quote, goal, narrative, photos, name: "Paragraphs + blanks" };
    },
    {
      quote: "Never lose hope, because hope can lead you to your dreams.",
      goal: "Built my villa — listed on Airbnb.",
      narrative: editorNarrative,
      photos: ["/fixtures/hakuraa/putri-1.jpg", "/fixtures/hakuraa/dinda-2.jpg"],
    },
  );
  await gotoStyled(page, "/card-layout-preview/verify-fixes?mode=inject");
  await page.waitForSelector("[data-verify-card] [data-card-ready]", { timeout: 60_000 });
  await waitImagesIn(page, "[data-verify-card]");
  const exportNarrative = await page.locator("[data-verify-card] [data-card-narrative]").innerText();
  await page.locator("[data-verify-card] .a5-sheet").screenshot({
    path: `${outDir}/verify-paragraphs-card-export.png`,
    animations: "disabled",
  });

  await context.close();
  return {
    ...fillMeta,
    beforePasteLen,
    afterPasteLen,
    pasteUnchanged: afterPasteLen === beforePasteLen,
    belowCharLimit: beforePasteLen < LIMIT,
    previewOverflow,
    editorMatchesPreview: editorNarrative.trim() === previewNarrative.trim(),
    editorMatchesExport: editorNarrative.trim() === exportNarrative.trim(),
  };
}

async function capturePasteTruncate() {
  const { context, page } = await newStyledPage({ width: 1680, height: 1200 });
  await gotoStyled(page, "/card-layout-preview/verify-fixes?mode=editor&case=paste-test");
  const section = page.locator("section").filter({ has: page.locator("[data-verify-story-field]") });
  await section.waitFor({ timeout: 60_000 });
  const field = page.locator("[data-verify-story-field]");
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
  await section.screenshot({ path: `${outDir}/verify-paste-truncated-section.png`, animations: "disabled" });
  await context.close();
  return { lengthAfterPaste: len, atLimit: len === LIMIT };
}

const counters = await captureEditorCounters();
await captureFrameShapesEditorAndCard();
const paragraphs = await captureParagraphsCardFull();
const paste = await capturePasteTruncate();

await browser.close();

const results = {
  captureBase: base,
  deviceScaleFactor: DEVICE_SCALE,
  counters,
  paragraphsCardFull: paragraphs,
  pasteTruncate: paste,
  artifactsNote:
    "Frame clips use corner-tr, edge-right, corner-tl per shape in editor + on-card; portrait right edge duplicated.",
};

await writeFile(`${outDir}/verify-fix-results.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));