/**
 * Manager complete card with Hakuraa fixture text + photos; PNG/PDF + preview screenshots.
 * Env: PREVIEW_BASE_URL, PREVIEW_SHARE_QUERY, SCREENSHOT_OUT_DIR (default /cursor/stores/self/artifacts)
 */
import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const baseUrl = (process.env.PREVIEW_BASE_URL ?? "http://127.0.0.1:3000").replace(/\/$/, "");
const shareQuery = process.env.PREVIEW_SHARE_QUERY?.trim() ?? "";
const outDir = process.env.SCREENSHOT_OUT_DIR ?? "/cursor/stores/self/artifacts";
const widths = [390, 1440];
const MANAGER_USER = "hakuraa.huraa";
const PASSWORDS = [
  "Manager-Capture-2025!",
  "Manager-Preview-10",
  "Recovery-Reset-2025!",
  "Trent-Preview-Hakuraa-9",
];

const results = [];
const pass = (n, f = []) => results.push({ name: n, status: "pass", files: f });
const fail = (n, r, f = []) => results.push({ name: n, status: "fail", reason: r, files: f });

function urlWithShare(p) {
  return `${baseUrl}${p}${shareQuery ? `?${shareQuery}` : ""}`;
}

const fixtures = JSON.parse(await readFile("src/fixtures/hakuraa-manager-card-text.json", "utf8"));
const dinda = fixtures.dinda;
const photoPath = (rel) => path.join("public", rel.replace(/^\//, ""));

async function managerLogin(page) {
  for (const pw of PASSWORDS) {
    await page.goto(urlWithShare("/portal/login"), { waitUntil: "domcontentloaded" });
    await page.fill("#username", MANAGER_USER);
    await page.fill("#password", pw);
    try {
      await Promise.all([
        page.waitForURL(/\/portal\/(cards|change-password|recovery-codes)/, { timeout: 25000 }),
        page.getByRole("button", { name: /sign in/i }).click(),
      ]);
    } catch {
      continue;
    }
    if (page.url().includes("change-password")) {
      const init = PASSWORDS.includes("Trent-Preview-Hakuraa-9") ? "Trent-Preview-Hakuraa-9" : pw;
      await page.fill("#currentPassword", init);
      await page.fill("#newPassword", "Manager-Capture-2025!");
      await page.fill("#confirmPassword", "Manager-Capture-2025!");
      await Promise.all([
        page.waitForURL(/\/portal\/(recovery-codes|cards)/, { timeout: 25000 }),
        page.getByRole("button", { name: /save password/i }).click(),
      ]);
      if (page.url().includes("recovery-codes")) {
        await Promise.all([
          page.waitForURL(/\/portal\/cards/, { timeout: 15000 }),
          page.getByRole("button", { name: /saved these codes/i }).click(),
        ]);
      }
      return;
    }
    if (page.url().includes("recovery-codes")) {
      await Promise.all([
        page.waitForURL(/\/portal\/cards/, { timeout: 15000 }),
        page.getByRole("button", { name: /saved these codes/i }).click(),
      ]);
    }
    if (page.url().includes("/portal/cards")) return;
  }
  throw new Error("Manager login failed");
}

async function shot(page, name, locator = page, fullPage = true) {
  const files = [];
  for (const w of widths) {
    await page.setViewportSize({ width: w, height: w === 390 ? 1400 : 1000 });
    await page.waitForTimeout(200);
    const file = `${outDir}/${name}-${w}px.png`;
    await locator.screenshot({ path: file, fullPage: fullPage && locator === page });
    files.push(path.basename(file));
  }
  return files;
}

await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ acceptDownloads: true });
const page = await context.newPage();

try {
  if (shareQuery) await page.goto(urlWithShare("/portal/login"), { waitUntil: "domcontentloaded" });
  await managerLogin(page);
  await page.goto(urlWithShare("/portal/cards/new"), { waitUntil: "networkidle" });
  await page.waitForSelector("#name");
  await page.fill("#name", "Complete preview");
  await page.fill('input[type="month"]', "2017-06");
  await page.fill('textarea[name="quote"]', dinda.quote);
  await page.fill('textarea[name="goalDetail"]', dinda.goal);
  await page.fill('textarea[name="narrative"]', dinda.narrative);

  const p1 = photoPath(dinda.photos[0]);
  const p2 = photoPath(dinda.photos[1]);
  const putri1 = photoPath(fixtures.putri.photos[0]);
  const fileInput = page.locator('input[type="file"]').first();

  await fileInput.setInputFiles(putri1);
  await page.waitForTimeout(1200);
  const prev1 = await shot(page, "07-preview-1-photo", page.locator("aside .sheet-frame"));

  await fileInput.setInputFiles([p1, p2]);
  await page.waitForTimeout(1200);
  const prev2 = await shot(page, "08-preview-2-photos", page.locator("aside .sheet-frame"));

  await page.getByRole("button", { name: /^save$/i }).click();
  await page.waitForURL(/\/portal\/cards\/(?!new)[^/?#]+/, { timeout: 60000 });
  const id = page.url().split("/portal/cards/")[1].split(/[/?#]/)[0];

  await page.goto(urlWithShare(`/portal/cards/${id}/card`), { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /download png/i }).waitFor({ state: "visible", timeout: 60000 });

  const hasChip = await page.getByText(/has quote/i).count();
  if (hasChip === 0) pass("no HAS QUOTE chip on manager card", []);
  else fail("no HAS QUOTE chip on manager card", "chip still visible");

  const identity = await page.locator("[data-card-identity]").innerText();
  const storyText = await page.locator("[data-card-narrative]").innerText();
  if (identity.includes(dinda.goal) && identity.includes(dinda.quote.replace(/"/g, ""))) {
    pass("goal and quote on layout B card", []);
  } else {
    fail("goal and quote on layout B card", `identity missing fields (${identity.slice(0, 80)}…)`);
  }
  if (storyText.length > 200) pass("story body on layout B card", []);
  else fail("story body on layout B card", `narrative too short (${storyText.length} chars)`);

  const [pngDl] = await Promise.all([
    page.waitForEvent("download", { timeout: 90000 }),
    page.getByRole("button", { name: /download png/i }).click(),
  ]);
  await pngDl.saveAs(`${outDir}/export-complete-card.png`);
  pass("PNG export complete card", ["export-complete-card.png", ...(await shot(page, "10-complete-card-export-ok"))]);

  const [pdfDl] = await Promise.all([
    page.waitForEvent("download", { timeout: 90000 }),
    page.getByRole("button", { name: /download pdf/i }).click(),
  ]);
  await pdfDl.saveAs(`${outDir}/export-complete-card.pdf`);
  pass("PDF export complete card", ["export-complete-card.pdf"]);

  pass("layout B preview 1 real photo", prev1);
  pass("layout B preview 2 real photos", prev2);
} catch (e) {
  console.error(e);
  fail("capture-manager-layout-b-real", e instanceof Error ? e.message : String(e));
}

await browser.close();
await writeFile(`${outDir}/layout-b-real-results.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));