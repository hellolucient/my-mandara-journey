import { chromium } from "playwright";

const base = process.env.CARD_CAPTURE_BASE ?? "http://127.0.0.1:3001";

async function fits(page, len) {
  await page.goto(`${base}/card-layout-preview/measure?len=${len}`, {
    waitUntil: "networkidle",
    timeout: 120_000,
  });
  return page.evaluate(() => {
    const shell = document.querySelector("[data-card-narrative-shell]");
    const inner = document.querySelector("[data-card-narrative]");
    if (!shell || !inner) return false;
    return inner.scrollHeight <= shell.clientHeight + 2;
  });
}

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 900, height: 900 } });

  let lo = 200;
  let hi = 2200;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (await fits(page, mid)) lo = mid;
    else hi = mid - 1;
  }

  await browser.close();
  console.log(JSON.stringify({ measuredVisibleChars: lo, fixture: "2-portrait + quote + full timeline" }));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});