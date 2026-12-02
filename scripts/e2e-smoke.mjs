import { chromium } from "playwright";
import { join } from "node:path";

const artifacts = "/opt/cursor/artifacts";
const base = "http://localhost:3000";

async function main() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  await page.goto(base, { waitUntil: "networkidle" });
  await page.fill("#password", "testowner1");
  if (await page.locator("#confirm").count()) {
    await page.fill("#confirm", "testowner1");
    await page.getByRole("button", { name: /workspace/i }).click();
  } else {
    await page.getByRole("button", { name: /sign in/i }).click();
  }
  await page.waitForURL("**/desk**", { timeout: 15000 });

  await page.goto(`${base}/desk/import`);
  const input = page.locator('input[name="docx"]');
  await input.setInputFiles([
    join(process.cwd(), "fixtures/sample-profiles/maya-srinivasan.docx"),
    join(process.cwd(), "fixtures/sample-profiles/jordan-fake.docx"),
  ]);
  await page.getByRole("button", { name: /^import$/i }).click();
  await page.waitForTimeout(3000);

  await page.goto(`${base}/desk`);
  const mayaLink = page.getByRole("link", { name: "Edit" }).first();
  await mayaLink.click();
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: join(artifacts, "imported-card-editor.png"), fullPage: true });

  const openCard = page.getByRole("link", { name: /open the card without saving|open card/i }).first();
  if (await openCard.count()) {
    await openCard.click();
  } else {
    const name = await page.locator("h1").first().textContent();
    await page.goto(`${base}/desk`);
    await page.getByRole("link", { name: "Open card" }).first().click();
  }
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: join(artifacts, "imported-wall-card.png"), fullPage: true });

  await page.goto(`${base}/desk/export`);
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: join(artifacts, "export-page.png"), fullPage: true });

  const downloadPromise = page.waitForEvent("download", { timeout: 60000 }).catch(() => null);
  await page.getByRole("button", { name: /combined pdf/i }).click();
  const download = await downloadPromise;
  if (download) {
    await download.saveAs(join(artifacts, "mandara-sample-export.pdf"));
  }

  await browser.close();
  console.log("E2E smoke done");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});