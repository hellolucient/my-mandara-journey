/**
 * Mobile / desktop story typing: spaces, Enter, composition on a fresh card.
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

async function gotoEditor(page) {
  await page.goto(`${base}/card-layout-preview/verify-fixes?mode=editor&case=paste-test`, {
    waitUntil: "networkidle",
    timeout: 120_000,
  });
  await page.waitForSelector("[data-verify-story-field]", { timeout: 60_000 });
}

async function dispatchMobileInput(page, type, data) {
  const field = page.locator("[data-verify-story-field]");
  await field.evaluate(
    (el, { inputType, text }) => {
      el.dispatchEvent(
        new InputEvent("beforeinput", {
          inputType,
          data: text,
          bubbles: true,
          cancelable: true,
        }),
      );
    },
    { inputType: type, text: data ?? null },
  );
}

/** Type like iOS: mix insertText, insertCompositionText, Unidentified keyCode 229 */
async function typeMobilePhrase(page, phrase) {
  const field = page.locator("[data-verify-story-field]");
  await field.click();
  for (const ch of phrase) {
    if (ch === " ") {
      await dispatchMobileInput(page, "insertText", " ");
      await page.keyboard.press("Space");
    } else if (ch === "\n") {
      await dispatchMobileInput(page, "insertParagraph", null);
      await dispatchMobileInput(page, "insertLineBreak", "\n");
      await page.keyboard.press("Enter");
    } else {
      await field.evaluate((el, c) => {
        el.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
        el.dispatchEvent(new CompositionEvent("compositionupdate", { data: c, bubbles: true }));
        el.dispatchEvent(
          new InputEvent("beforeinput", {
            inputType: "insertCompositionText",
            data: c,
            bubbles: true,
            cancelable: true,
          }),
        );
      }, ch);
      await page.keyboard.type(ch, { delay: 15 });
      await field.evaluate((el) => {
        el.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
      });
    }
  }
}

async function runTrentPhrase(profile, tag) {
  const context = await browser.newContext({ ...profile, deviceScaleFactor: 3 });
  const page = await context.newPage();
  await gotoEditor(page);

  await typeMobilePhrase(page, "one two three");
  await typeMobilePhrase(page, "\n\n");
  await typeMobilePhrase(page, "four five");

  const value = await page.locator("[data-verify-story-field]").inputValue();
  const counter = await page.locator("[data-verify-editor-story-counter]").innerText();

  await page.locator("section").filter({ has: page.locator("[data-verify-story-field]") }).screenshot({
    path: `${outDir}/verify-mobile-story-phrase-${tag}.png`,
    animations: "disabled",
  });

  await context.close();
  return {
    tag,
    value,
    counter,
    hasSpaces: value === "one two three\n\nfour five" || (value.includes("one two") && value.includes("four five")),
    hasParagraphBreaks: value.includes("\n\n") || value.includes("\n\n\n"),
    length: value.length,
  };
}

async function runBackspaceAtFull(profile, tag) {
  const context = await browser.newContext({ ...profile, deviceScaleFactor: 3 });
  const page = await context.newPage();
  await page.goto(`${base}/card-layout-preview/verify-fixes?mode=editor&case=paragraphs-blanks`, {
    waitUntil: "networkidle",
    timeout: 120_000,
  });
  await page.waitForFunction(
    () => (document.querySelector("[data-verify-editor-story-counter]")?.textContent ?? "").includes("Card full"),
    { timeout: 90_000 },
  );
  const before = (await page.locator("[data-verify-story-field]").inputValue()).length;
  const field = page.locator("[data-verify-story-field]");
  await field.click();
  for (let i = 0; i < 10; i++) {
    await dispatchMobileInput(page, "deleteContentBackward", null);
    await page.keyboard.press("Backspace");
  }
  const after = (await field.inputValue()).length;
  await field.screenshot({ path: `${outDir}/verify-mobile-backspace-full-${tag}.png`, animations: "disabled" });
  await context.close();
  return { tag, before, after, backspaceWorked: after < before };
}

const desktop = { viewport: { width: 1440, height: 1100 } };
const iPhone = devices["iPhone 13"];
const pixel = devices["Pixel 5"];

const results = {
  captureBase: base,
  rootCause:
    "Growth blocking used storyAtCapacity (≤16px slack) and onKeyDown prevented Enter (and sometimes treated keyCode 229 specially) while per-keystroke normalizeNarrativeText stripped trailing spaces/newlines — spaces and paragraphs failed on fresh cards before true overflow.",
  trentPhrase: {
    desktop: await runTrentPhrase(desktop, "desktop"),
    iphone: await runTrentPhrase({ ...iPhone, isMobile: true }, "iphone"),
    pixel: await runTrentPhrase({ ...pixel, isMobile: true }, "pixel"),
  },
  backspaceAtCardFull: {
    desktop: await runBackspaceAtFull(desktop, "desktop"),
    iphone: await runBackspaceAtFull({ ...iPhone, isMobile: true }, "iphone"),
  },
};

await browser.close();
await writeFile(`${outDir}/verify-mobile-typing-results.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));