/**
 * Measures STORY_CARD_CHAR_LIMIT for the fixed story box (paragraph styling, no timeline).
 * Run: CARD_CAPTURE_BASE=http://127.0.0.1:3001 node scripts/measure-story-char-limit.mjs
 */
import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
const base = process.env.CARD_CAPTURE_BASE ?? "http://127.0.0.1:3001";

const WORST_UNIT =
  "Internationalization characteristically disproportionate responsibilities notwithstanding, " +
  "institutionalization and professionalization simultaneously strengthened every recommendation. ";

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  await page.goto(`${base}/card-layout-preview/measure-limit`, { waitUntil: "networkidle", timeout: 120_000 });
  await page.waitForSelector("[data-measure-story-box]");
  await page.waitForTimeout(300);

  const limit = await page.evaluate(
    ({ worstUnit }) => {
      const box = document.querySelector("[data-measure-story-box]");
      const inner = document.querySelector("[data-measure-story-inner]");
      if (!box || !inner) return null;

      const fits = () => inner.scrollHeight <= box.clientHeight + 1;

      const render = (charCount) => {
        let text = "";
        while (text.length < charCount) text += worstUnit;
        text = text.slice(0, charCount).trim();
        const blocks = text.split(/\n\s*\n/).filter(Boolean);
        const source = blocks.length ? blocks : [text];
        const out = [];
        for (const block of source) {
          const sentences = block.replace(/\n/g, " ").replace(/\s+/g, " ").split(/(?<=[.!?…])\s+/).filter(Boolean);
          let i = 0;
          let group = 0;
          while (i < sentences.length) {
            const remaining = sentences.length - i;
            const take = remaining <= 1 ? 1 : group % 2 === 0 ? 2 : 3;
            const chunk = sentences.slice(i, i + Math.min(take, remaining));
            out.push(chunk.join(" "));
            i += chunk.length;
            group += 1;
          }
        }
        inner.replaceChildren();
        for (const t of out) {
          const p = document.createElement("p");
          p.className = "mb-0";
          p.textContent = t;
          inner.appendChild(p);
        }
        return text.length;
      };

      render(100);
      if (fits()) {
        let lo = 100;
        let hi = 5000;
        let best = 100;
        while (lo <= hi) {
          const mid = Math.floor((lo + hi) / 2);
          render(mid);
          if (fits()) {
            best = mid;
            lo = mid + 1;
          } else hi = mid - 1;
        }
        return best;
      }
      return 0;
    },
    { worstUnit: WORST_UNIT },
  );

  await browser.close();

  if (!limit) {
    console.error("Could not measure limit");
    process.exit(1);
  }

  console.log("STORY_CARD_CHAR_LIMIT", limit);

  const constantsPath = new URL("../src/lib/card-constants.ts", import.meta.url);
  let src = readFileSync(constantsPath, "utf8");
  src = src.replace(/export const STORY_CARD_CHAR_LIMIT = \d+;/, `export const STORY_CARD_CHAR_LIMIT = ${limit};`);
  writeFileSync(constantsPath, src);
  console.log("Updated", constantsPath.pathname);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});