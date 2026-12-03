import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import path from "node:path";

const baseUrl = process.env.SCREENSHOT_BASE_URL ?? "http://127.0.0.1:3000";
const outDir = process.env.SCREENSHOT_OUT_DIR ?? "/cursor/stores/self/artifacts";
const widths = [390, 1440];
const fixtures = [path.join("public", "sample", "shore.svg"), path.join("public", "sample", "water.svg")];

async function loginManager(page) {
  for (const password of ["Manager-Preview-10", "Trent-Preview-Hakuraa-9"]) {
    await page.goto(`${baseUrl}/portal/login`);
    await page.fill("#username", "hakuraa.huraa");
    await page.fill("#password", password);
    await page.getByRole("button", { name: /sign in/i }).click();
    try {
      await page.waitForURL(/\/portal\/(change-password|cards|recovery-codes)/, { timeout: 8000 });
      if (page.url().includes("change-password")) {
        await page.fill("#currentPassword", password);
        await page.fill("#newPassword", "Manager-Preview-10");
        await page.fill("#confirmPassword", "Manager-Preview-10");
        await page.getByRole("button", { name: /save password/i }).click();
        await page.waitForURL(/\/portal\/(recovery-codes|cards)/, { timeout: 15000 });
        if (page.url().includes("recovery-codes")) {
          await page.getByRole("button", { name: /saved these codes/i }).click();
          await page.waitForURL(/\/portal\/cards/);
        }
      }
      return;
    } catch {
      continue;
    }
  }
}

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
await loginManager(page);
await page.goto(`${baseUrl}/portal/cards/new`, { waitUntil: "networkidle" });
await page.waitForSelector("#name");

const fileInput = page.locator('input[type="file"]');
await fileInput.first().setInputFiles(fixtures[0]);
await page.waitForTimeout(600);
for (const width of widths) {
  await page.setViewportSize({ width, height: 1400 });
  await page.locator(".card-spread, aside").first().screenshot({
    path: `${outDir}/07-preview-1-photo-${width}px.png`,
  });
}

await fileInput.first().setInputFiles(fixtures[1]);
await page.waitForTimeout(600);
for (const width of widths) {
  await page.setViewportSize({ width, height: 1400 });
  await page.locator("aside").screenshot({ path: `${outDir}/08-preview-2-photos-${width}px.png` });
}

await browser.close();
console.log("preview shots saved");