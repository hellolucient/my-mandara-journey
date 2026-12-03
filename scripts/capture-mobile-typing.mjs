/**
 * Mobile / desktop story typing: spaces, composition, backspace at Card full.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, devices } from "playwright";

const outDir = process.env.SCREENSHOT_OUT_DIR ?? "/opt/cursor/artifacts";
const base = (
  process.env.CARD_CAPTURE_BASE ??
  process.env.PREVIEW_BASE_URL ??
  "https://my-mandara-journey-git-cursor-story-fi-963ebd-lucients-projects.vercel.app"
).replace(/\/$/, "");

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();

async function gotoEditor(page, caseId) {
  await page.goto(`${base}/card-layout-preview/verify-fixes?mode=editor&case=${caseId}`, {
    waitUntil: "networkidle",
    timeout: 120_000,
  });
  await page.waitForSelector("[data-verify-story-field]", { timeout: 60_000 });
}

async function fieldValue(page) {
  return page.locator("[data-verify-story-field]").inputValue();
}

/** Soft-keyboard style: insertText with spaces */
async function insertTextEvents(page, text) {
  const el = page.locator("[data-verify-story-field]");
  await el.click();
  for (const ch of text) {
    if (ch === " ") {
      await el.evaluate((node) => {
        node.dispatchEvent(
          new InputEvent("beforeinput", {
            inputType: "insertText",
            data: " ",
            bubbles: true,
            cancelable: true,
          }),
        );
      });
    }
    await page.keyboard.type(ch, { delay: 20 });
  }
}

async function compositionHelloWorld(page) {
  const el = page.locator("[data-verify-story-field]");
  await el.click();
  await el.evaluate((node) => {
    node.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
    node.dispatchEvent(
      new CompositionEvent("compositionupdate", { data: "hello ", bubbles: true }),
    );
    node.dispatchEvent(
      new InputEvent("beforeinput", {
        inputType: "insertCompositionText",
        data: "hello ",
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  await page.keyboard.type("hello ", { delay: 25 });
  await el.evaluate((node) => {
    node.dispatchEvent(new CompositionEvent("compositionend", { data: "hello ", bubbles: true }));
  });
  await page.keyboard.type("world test", { delay: 25 });
}

async function runFreshTyping(profile, tag) {
  const context = await browser.newContext({ ...profile, deviceScaleFactor: 3 });
  const page = await context.newPage();
  await gotoEditor(page, "paste-test");

  await compositionHelloWorld(page);
  let value = await fieldValue(page);

  await insertTextEvents(page, " quick");
  value = await fieldValue(page);
  const hasSpaces = /\S \S/.test(value) && value.includes("hello") && value.includes("world");

  await page.locator("section").filter({ has: page.locator("[data-verify-story-field]") }).screenshot({
    path: `${outDir}/verify-mobile-typing-${tag}.png`,
    animations: "disabled",
  });

  await context.close();
  return { tag, value, hasSpaces, length: value.length };
}

async function runBackspaceAtFull(profile, tag) {
  const context = await browser.newContext({ ...profile, deviceScaleFactor: 3 });
  const page = await context.newPage();
  await gotoEditor(page, "paragraphs-blanks");
  await page.waitForFunction(
    () => (document.querySelector("[data-verify-editor-story-counter]")?.textContent ?? "").includes("Card full"),
    { timeout: 90_000 },
  );
  const before = (await fieldValue(page)).length;
  const field = page.locator("[data-verify-story-field]");
  await field.click();
  for (let i = 0; i < 8; i++) {
    await field.evaluate((node) => {
      node.dispatchEvent(
        new InputEvent("beforeinput", {
          inputType: "deleteContentBackward",
          data: null,
          bubbles: true,
          cancelable: true,
        }),
      );
    });
    await page.keyboard.press("Backspace");
  }
  const after = (await fieldValue(page)).length;

  await page.locator("[data-verify-story-field]").screenshot({
    path: `${outDir}/verify-mobile-backspace-full-${tag}.png`,
    animations: "disabled",
  });
  await context.close();
  return { tag, before, after, backspaceWorked: after < before };
}

const desktop = { viewport: { width: 1440, height: 1100 } };
const iPhone = devices["iPhone 13"];
const pixel = devices["Pixel 5"];

const results = {
  captureBase: base,
  rootCause:
    "prepareNarrativeForCard ran on every onChange and stripped trailing spaces / trimmed tail newlines; keydown also blocked printable keys (including mobile Unidentified/space) when storyAtCapacity fired early.",
  freshTyping: {
    desktop: await runFreshTyping(desktop, "desktop"),
    iphone: await runFreshTyping({ ...iPhone, isMobile: true }, "iphone"),
    pixel: await runFreshTyping({ ...pixel, isMobile: true }, "pixel"),
  },
  backspaceAtCardFull: {
    desktop: await runBackspaceAtFull(desktop, "desktop"),
    iphone: await runBackspaceAtFull({ ...iPhone, isMobile: true }, "iphone"),
    pixel: await runBackspaceAtFull({ ...pixel, isMobile: true }, "pixel"),
  },
};

await browser.close();
await writeFile(`${outDir}/verify-mobile-typing-results.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));