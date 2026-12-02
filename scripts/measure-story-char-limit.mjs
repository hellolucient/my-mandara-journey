/**
 * Measures STORY_CARD_CHAR_LIMIT (worst-case + fixture-shaped prose must fit).
 */
import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { paragraphsFromNarrative } = require("../dist-measure/card-narrative.cjs");

const base = process.env.CARD_CAPTURE_BASE ?? "http://127.0.0.1:3001";

const WORST_UNIT =
  "Internationalization characteristically disproportionate responsibilities notwithstanding, " +
  "institutionalization and professionalization simultaneously strengthened every recommendation. ";

const FIXTURE_UNIT =
  "She began with Mandara in Bali, grew with the team in Malé, and supported her family at home. ";

function repeatUnit(unit, charCount) {
  let text = "";
  while (text.length < charCount) text += unit;
  return text.slice(0, charCount).trim();
}

async function fitsOnPage(page, paragraphs) {
  return page.evaluate(
    (lines) => {
      const scroll = document.querySelector("[data-measure-story-scroll]");
      const inner = document.querySelector("[data-measure-story-inner]");
      if (!scroll || !inner) return false;
      inner.replaceChildren();
      for (const text of lines) {
        const p = document.createElement("p");
        p.textContent = text;
        inner.appendChild(p);
      }
      return inner.scrollHeight <= scroll.clientHeight;
    },
    paragraphs,
  );
}

async function allFit(page, charCount) {
  const samples = [
    repeatUnit(WORST_UNIT, charCount + 50),
    repeatUnit(FIXTURE_UNIT, charCount + 200),
  ];
  for (const sample of samples) {
    const paras = paragraphsFromNarrative(sample, charCount);
    if (!(await fitsOnPage(page, paras))) return false;
  }
  return true;
}

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  await page.goto(`${base}/card-layout-preview/measure-limit`, { waitUntil: "networkidle", timeout: 120_000 });
  await page.waitForSelector("[data-measure-story-box]");
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(400);

  let lo = 100;
  let hi = 4000;
  let best = 100;

  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (await allFit(page, mid)) {
      best = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }

  await browser.close();

  console.log("STORY_CARD_CHAR_LIMIT", best);

  const path = fileURLToPath(new URL("../src/lib/card-constants.ts", import.meta.url));
  let src = readFileSync(path, "utf8");
  src = src.replace(/export const STORY_CARD_CHAR_LIMIT = \d+;/, `export const STORY_CARD_CHAR_LIMIT = ${best};`);
  writeFileSync(path, src);
  console.log("Updated", path);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});