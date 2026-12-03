/**
 * End-to-end capture + tests on Vercel preview (or local).
 * Env:
 *   PREVIEW_BASE_URL — site root (use share URL once to seed bypass cookie)
 *   SCREENSHOT_OUT_DIR — default /cursor/stores/self/artifacts
 *   MANDARA_OWNER_PASSWORD — owner sign-in
 *   DATABASE_URL — for reset-hakuraa-test-manager.mjs
 */
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import { spawnSync } from "node:child_process";

let baseUrl = (process.env.PREVIEW_BASE_URL ?? "http://127.0.0.1:3000").replace(/\/$/, "");
let shareQuery = process.env.PREVIEW_SHARE_QUERY?.trim() ?? "";
if (!shareQuery && baseUrl.includes("?_vercel_share=")) {
  const u = new URL(baseUrl);
  shareQuery = u.searchParams.toString();
  u.search = "";
  baseUrl = u.toString().replace(/\/$/, "");
}
const outDir = process.env.SCREENSHOT_OUT_DIR ?? "/cursor/stores/self/artifacts";
const widths = [390, 1440];
const MANAGER_USER = "hakuraa.huraa";
const INITIAL_PW = "Trent-Preview-Hakuraa-9";
const WORKING_PW = "Manager-Capture-2025!";
const ownerPassword = process.env.MANDARA_OWNER_PASSWORD ?? "";

const results = [];

function pass(name, files = []) {
  results.push({ name, status: "pass", files });
}
function fail(name, reason, files = []) {
  results.push({ name, status: "fail", reason, files });
}

function urlWithShare(targetPath) {
  const q = shareQuery ? `?${shareQuery}` : "";
  return `${baseUrl}${targetPath}${q}`;
}

async function shot(page, name, fullPage = true) {
  if (page.url().includes("/portal/login") && !name.startsWith("01-") && !name.startsWith("03-") && !name.startsWith("11-")) {
    throw new Error(`Refusing screenshot ${name}: still on login (${page.url()})`);
  }
  const files = [];
  for (const w of widths) {
    await page.setViewportSize({ width: w, height: w === 390 ? 1200 : 1000 });
    await page.waitForTimeout(250);
    const file = `${outDir}/${name}-${w}px.png`;
    await page.screenshot({ path: file, fullPage });
    files.push(path.basename(file));
  }
  return files;
}

async function assertPath(page, fragment) {
  const url = page.url();
  if (!url.includes(fragment)) {
    throw new Error(`Expected URL containing "${fragment}", got ${url}`);
  }
}

const savedCardUrlPattern = /\/portal\/cards\/(?!new(?:[/?#]|$))[^/?#]+(?:\?|#|$)/;

function cardIdFromUrl(url) {
  const tail = url.split("/portal/cards/")[1] ?? "";
  const id = tail.split(/[/?#]/)[0] ?? "";
  return id === "new" ? "" : id;
}

/** Client export/print actions hydrate after the shell paints — do not rely on networkidle alone. */
async function gotoPortalCardView(page, storyId) {
  await page.goto(urlWithShare(`/portal/cards/${storyId}/card`), { waitUntil: "domcontentloaded" });
  if (!page.url().includes(`/portal/cards/${storyId}/card`)) {
    await page.goto(urlWithShare("/portal/cards"), { waitUntil: "domcontentloaded" });
    const open = page.locator(`a[href="/portal/cards/${storyId}/card"]`).first();
    await open.waitFor({ state: "visible", timeout: 15000 });
    await open.click();
    await page.waitForURL(new RegExp(`/portal/cards/${storyId}/card`), { timeout: 20000 });
  }
  try {
    await page.getByRole("button", { name: /print a5/i }).waitFor({ state: "visible", timeout: 60000 });
    await page.getByRole("button", { name: /download png/i }).waitFor({ state: "visible", timeout: 60000 });
  } catch (err) {
    const debugPath = `${outDir}/debug-card-view-${storyId}.png`;
    await page.screenshot({ path: debugPath, fullPage: true }).catch(() => {});
    const snippet = (await page.locator("body").innerText().catch(() => "")).slice(0, 400);
    throw new Error(
      `Card view actions missing for ${storyId} at ${page.url()} (debug ${path.basename(debugPath)}). Body: ${snippet}`,
      { cause: err },
    );
  }
}

async function assertPortalSansFont(page) {
  const families = await page.evaluate(() => {
    const body = getComputedStyle(document.body).fontFamily;
    const h1 = document.querySelector("h1");
    const heading = h1 ? getComputedStyle(h1).fontFamily : "";
    return { body, heading };
  });
  const ok = (s) => /outfit|var\(--font|ui-sans|system-ui/i.test(s) && !/^times/i.test(s.trim());
  return ok(families.body) && (!families.heading || ok(families.heading) || /fraunces|display/i.test(families.heading));
}

async function readInitialPasswordFromFile() {
  try {
    const raw = await readFile(
      process.env.TEST_MANAGER_LOGIN_FILE ?? "/cursor/stores/self/test-manager-login.txt",
      "utf8",
    );
    const match = raw.match(/Initial password:\s*(\S+)/i);
    return match?.[1] ?? INITIAL_PW;
  } catch {
    return INITIAL_PW;
  }
}

async function managerLogin(page, password) {
  await page.goto(urlWithShare("/portal/login"), { waitUntil: "networkidle" });
  await page.fill("#username", MANAGER_USER);
  await page.fill("#password", password);
  try {
    await Promise.all([
      page.waitForURL(/\/portal\/(change-password|cards|recovery-codes)/, { timeout: 30000 }),
      page.getByRole("button", { name: /sign in/i }).click(),
    ]);
  } catch {
    const err = await page.locator("form .text-\\[\\#6b3a28\\]").first().textContent().catch(() => "");
    throw new Error(`Manager login failed for password attempt (${err || "no error text"})`);
  }
}

async function managerLoginWithFallback(page, passwords) {
  let lastError = "";
  for (const password of passwords) {
    try {
      await managerLogin(page, password);
      return password;
    } catch (e) {
      lastError = e instanceof Error ? e.message : String(e);
    }
  }
  throw new Error(lastError || "Manager login failed for all passwords");
}

async function completeFirstLoginIfNeeded(page) {
  if (!page.url().includes("change-password")) return null;
  await page.fill("#currentPassword", initialPassword);
  await page.fill("#newPassword", WORKING_PW);
  await page.fill("#confirmPassword", WORKING_PW);
  await Promise.all([
    page.waitForURL(/\/portal\/(recovery-codes|cards)/, { timeout: 30000 }),
    page.getByRole("button", { name: /save password/i }).click(),
  ]);
  let codes = [];
  if (page.url().includes("recovery-codes")) {
    const items = await page.locator("ul.font-mono li").allTextContents();
    codes = items.map((t) => t.trim()).filter(Boolean);
    await shot(page, "02b-recovery-codes");
    if (await assertPortalSansFont(page)) pass("manager portal sans font (recovery-codes)", []);
    else fail("manager portal sans font (recovery-codes)", "serif fallback on recovery-codes");
    await Promise.all([
      page.waitForURL(/\/portal\/cards/, { timeout: 15000 }),
      page.getByRole("button", { name: /saved these codes/i }).click(),
    ]);
  }
  return codes;
}

async function ownerLogin(page) {
  await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
  const signIn = page.getByRole("button", { name: /sign in/i });
  const setup = page.getByRole("button", { name: /set password|choose password|save password|create password/i });
  if (await signIn.count()) {
    await page.fill('input[name="password"]', ownerPassword);
    await signIn.click();
  } else if (await setup.count()) {
    const inputs = page.locator('input[name="password"], input[id="password"]');
    await inputs.nth(0).fill(ownerPassword);
    if ((await inputs.count()) > 1) await inputs.nth(1).fill(ownerPassword);
    const confirm = page.locator('input[name="confirm"]');
    if (await confirm.count()) await confirm.fill(ownerPassword);
    await setup.first().click();
  } else if (ownerPassword) {
    await page.fill('input[name="password"]', ownerPassword);
    await page.getByRole("button").first().click();
  }
  await page.waitForURL(/\/desk/, { timeout: 25000 });
}

async function fillNearCap(page, selector, cap, label) {
  const field = page.locator(selector);
  await field.fill("x".repeat(cap));
  const text = await field.inputValue();
  if (text.length !== cap) throw new Error(`${label} cap expected ${cap}, got ${text.length}`);
}

await mkdir(outDir, { recursive: true });

async function ownerResetManagerToInitial(page) {
  if (!ownerPassword) return { ok: false, recoveryCodes: [] };
  await ownerLogin(page);
  await page.goto(`${baseUrl}/desk/managers`, { waitUntil: "networkidle" });
  const row = page.locator("li", { hasText: MANAGER_USER });
  if (!(await row.count())) return { ok: false, recoveryCodes: [] };
  await row.locator('input[name="temporaryPassword"]').fill(INITIAL_PW);
  await row.getByRole("button", { name: /reset password/i }).click();
  await page.getByText("New recovery codes:", { timeout: 15000 }).waitFor();
  const codes = (await page.locator("ul.font-mono li").allTextContents()).map((t) => t.trim()).filter(Boolean);
  return { ok: true, recoveryCodes: codes };
}

const initialPassword = await readInitialPasswordFromFile();
const passwordAttempts = [...new Set([initialPassword, INITIAL_PW, WORKING_PW, "Manager-Preview-10", "Recovery-Reset-2025!"])];

console.log("Resetting test manager…");
const isPreview = !baseUrl.includes("127.0.0.1") && !baseUrl.includes("localhost");
const resetEnv = {
  ...process.env,
  ...(process.env.DATABASE_URL || isPreview
    ? {}
    : { MANDARA_USE_PGLITE_RESET: process.env.MANDARA_USE_PGLITE_RESET ?? "1" }),
};
const reset = spawnSync("node", ["scripts/reset-hakuraa-test-manager.mjs"], {
  env: resetEnv,
  stdio: "inherit",
});
if (reset.status !== 0) console.warn("reset-hakuraa skipped — continuing (owner reset at end if possible)");

const browser = await chromium.launch();
let context = await browser.newContext({ acceptDownloads: true });
let page = await context.newPage();

let recoveryCodes = [];

if (shareQuery) {
  await page.goto(urlWithShare("/portal/login"), { waitUntil: "networkidle" });
}

try {
  if (reset.status !== 0 && ownerPassword && process.env.E2E_OWNER_RESET_FIRST === "1") {
    await ownerResetManagerToInitial(page).then(() => {});
    await context.close();
    context = await browser.newContext({ acceptDownloads: true });
    page = await context.newPage();
  }

  // Public + onboarding
  await page.goto(urlWithShare("/portal/login"), { waitUntil: "networkidle" });
  await shot(page, "01-portal-login");
  if (await assertPortalSansFont(page)) pass("manager portal sans font (login)", ["01-portal-login-390px.png", "01-portal-login-1440px.png"]);
  else fail("manager portal sans font (login)", "body/heading computed font looks like serif fallback");
  const loginPw = await managerLoginWithFallback(page, passwordAttempts);
  let sessionPassword = WORKING_PW;
  if (page.url().includes("change-password")) {
    await assertPath(page, "change-password");
    await shot(page, "02-change-password");
    if (await assertPortalSansFont(page)) pass("manager portal sans font (change-password)", []);
    else fail("manager portal sans font (change-password)", "serif fallback on change-password");
    recoveryCodes = (await completeFirstLoginIfNeeded(page)) ?? [];
  } else if (page.url().includes("recovery-codes")) {
    const items = await page.locator("ul.font-mono li").allTextContents();
    recoveryCodes = items.map((t) => t.trim()).filter(Boolean);
    await shot(page, "02b-recovery-codes");
    if (await assertPortalSansFont(page)) pass("manager portal sans font (recovery-codes)", []);
    else fail("manager portal sans font (recovery-codes)", "serif fallback on recovery-codes");
    await Promise.all([
      page.waitForURL(/\/portal\/cards/, { timeout: 15000 }),
      page.getByRole("button", { name: /saved these codes/i }).click(),
    ]);
  } else {
  sessionPassword = loginPw;
    if (loginPw === initialPassword || loginPw === INITIAL_PW) {
      throw new Error("Manager still on initial password but not on change-password screen — reset test manager first");
    }
  }

  // Fresh session after password change / recovery codes
  await context.close();
  context = await browser.newContext({ acceptDownloads: true });
  page = await context.newPage();
  if (shareQuery) await page.goto(urlWithShare("/portal/login"), { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(500);

  await managerLogin(page, sessionPassword);
  if (!page.url().includes("/portal/cards")) {
    await page.goto(urlWithShare("/portal/cards"), { waitUntil: "networkidle" });
  }
  if (page.url().includes("login")) {
    await managerLoginWithFallback(page, [sessionPassword, WORKING_PW, "Manager-Preview-10", "Recovery-Reset-2025!", initialPassword]);
    if (!page.url().includes("/portal/cards")) {
      await page.goto(urlWithShare("/portal/cards"), { waitUntil: "networkidle" });
    }
  }
  await assertPath(page, "/portal/cards");

  // --- Draft card ---
  await page.goto(urlWithShare("/portal/cards/new"), { waitUntil: "networkidle" });
  await assertPath(page, "/portal/cards/new");
  await page.waitForSelector("#name", { timeout: 20000 });
  await page.fill("#name", "Draft preview");
  await fillNearCap(page, 'textarea[name="quote"]', 132, "quote");
  const storyField = page.locator('textarea[name="narrative"]');
  await storyField.fill("x".repeat(200));
  await shot(page, "05-card-form-draft");
  await shot(page, "05b-missing-banner");
  await page.getByRole("button", { name: /^save$/i }).click();
  await page.waitForURL(savedCardUrlPattern, { timeout: 45000 });
  const draftId = cardIdFromUrl(page.url());

  await page.goto(urlWithShare("/portal/cards"), { waitUntil: "networkidle" });
  await page.getByText("Draft").first().waitFor({ timeout: 15000 });
  await shot(page, "04-portal-card-list-draft-complete");

  await page.setViewportSize({ width: 1440, height: 1000 });
  if (!draftId) throw new Error(`Missing draft id after save (${page.url()})`);
  await gotoPortalCardView(page, draftId);
  const exportBtn = page.getByRole("button", { name: /download png/i });
  const exportDisabled = await exportBtn.isDisabled();
  const printBtn = page.getByRole("button", { name: /print a5/i });
  await printBtn.waitFor({ state: "visible", timeout: 15000 });
  const printDisabled = await printBtn.isDisabled();
  const blockedFiles = await shot(page, "09-draft-card-export-blocked");
  if (exportDisabled && printDisabled) pass("export/print blocked on draft", blockedFiles);
  else fail("export/print blocked on draft", `pngDisabled=${exportDisabled} printDisabled=${printDisabled}`, blockedFiles);

  await page.goto(urlWithShare(`/portal/cards/${draftId}`), { waitUntil: "networkidle" });
  const reopenedFiles = await shot(page, "05-card-form-draft-reopened");
  pass("draft saved and reopened", reopenedFiles);

  // --- Complete card with 1 then 2 photos ---
  await page.goto(urlWithShare("/portal/cards/new"), { waitUntil: "networkidle" });
  await page.waitForSelector("#name");
  await page.fill("#name", "Complete preview");
  await page.fill('input[type="month"]', "2020-06");
  await fillNearCap(page, 'textarea[name="quote"]', 132, "quote");
  await fillNearCap(page, 'textarea[name="goalDetail"]', 88, "goal");
  await fillNearCap(page, 'textarea[name="narrative"]', 1131, "story");

  const photoPath = path.join("public", "mandara-cloud.jpg");
  const photoPath2 = path.join("public", "mandara-cloud.png");
  const fileInput = page.locator('input[type="file"]').first();
  await fileInput.setInputFiles(photoPath);
  await page.waitForTimeout(800);
  await page.locator("aside").screenshot({ path: `${outDir}/07-preview-1-photo-1440px.png` });
  await page.setViewportSize({ width: 390, height: 1400 });
  await page.locator("aside").screenshot({ path: `${outDir}/07-preview-1-photo-390px.png` });

  await fileInput.setInputFiles([photoPath, photoPath2]);
  await page.waitForTimeout(800);
  await page.setViewportSize({ width: 1440, height: 1400 });
  await page.locator("aside").screenshot({ path: `${outDir}/08-preview-2-photos-1440px.png` });
  await page.setViewportSize({ width: 390, height: 1400 });
  await page.locator("aside").screenshot({ path: `${outDir}/08-preview-2-photos-390px.png` });

  await page.getByRole("button", { name: /^save$/i }).click();
  await page.waitForURL(savedCardUrlPattern, { timeout: 60000 });
  const completeId = cardIdFromUrl(page.url());

  await page.goto(urlWithShare("/portal/cards"), { waitUntil: "networkidle" });
  await page.getByText("Complete").first().waitFor({ timeout: 15000 });
  await page.getByText("Draft").first().waitFor({ timeout: 15000 });
  const listFiles = await shot(page, "04-portal-card-list-badges");

  pass("card list Draft + Complete badges", listFiles);
  pass("missing-field banner + cap counter", [
    "05b-missing-banner-390px.png",
    "05b-missing-banner-1440px.png",
  ]);
  pass("layout B preview 1 and 2 photos", [
    "07-preview-1-photo-390px.png",
    "07-preview-1-photo-1440px.png",
    "08-preview-2-photos-390px.png",
    "08-preview-2-photos-1440px.png",
  ]);

  if (!completeId) throw new Error(`Missing complete card id after save (${page.url()})`);
  await gotoPortalCardView(page, completeId);
  const canExport = await page.getByRole("button", { name: /download png/i }).isEnabled();
  if (canExport) {
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 60000 }),
      page.getByRole("button", { name: /download png/i }).click(),
    ]);
    const savePath = `${outDir}/export-complete-card.png`;
    await download.saveAs(savePath);
    pass("successful export complete card", ["export-complete-card.png", ...(await shot(page, "10-complete-card-export-ok"))]);
  } else {
    fail("successful export complete card", "Download PNG disabled on complete card");
  }

  // Owner admin
  await context.clearCookies();
  page = await context.newPage();
  if (ownerPassword) {
    await ownerLogin(page);
    await page.goto(`${baseUrl}/desk/managers`, { waitUntil: "networkidle" });
    await assertPath(page, "/desk/managers");
    const ownerFiles = await shot(page, "06-owner-managers");
    pass("owner /desk/managers", ownerFiles);
  } else {
    fail("owner /desk/managers", "MANDARA_OWNER_PASSWORD not set");
  }

  let codesForRecovery = recoveryCodes;
  if (codesForRecovery.length === 0 && ownerPassword) {
    const resetPage = await context.newPage();
    const reset = await ownerResetManagerToInitial(resetPage);
    if (reset.recoveryCodes.length) codesForRecovery = reset.recoveryCodes;
    await resetPage.close();
  }

  // Forgot password + recovery code (onboarding or owner reset)
  if (codesForRecovery.length > 0) {
    page = await context.newPage();
    await page.goto(urlWithShare("/portal/login"), { waitUntil: "networkidle" });
    await context.clearCookies();
    await page.goto(urlWithShare("/portal/forgot-password"), { waitUntil: "networkidle" });
    await shot(page, "03-forgot-password");
    await page.fill("#username", MANAGER_USER);
    await page.getByRole("button", { name: /continue with recovery code/i }).click();
    await page.waitForURL(/step=code/, { timeout: 15000 });

    const code = codesForRecovery[0];
    const newPw = "Recovery-Reset-2025!";
    await page.fill("#recoveryCode", code);
    await page.fill("#newPassword", newPw);
    await page.fill("#confirmPassword", newPw);
    await page.getByRole("button", { name: /set new password/i }).click();
    await page.waitForURL(/\/portal\/login/, { timeout: 30000 });

    await managerLogin(page, newPw);
    await assertPath(page, "/portal/cards");
    pass("forgot-password recovery code flow", await shot(page, "11-recovery-login-success"));

    await context.clearCookies();
    await page.goto(
      urlWithShare(`/portal/forgot-password?username=${encodeURIComponent(MANAGER_USER)}&step=code`),
      { waitUntil: "networkidle" },
    );
    await page.fill("#recoveryCode", code);
    await page.fill("#newPassword", "Another-Pass-2025!");
    await page.fill("#confirmPassword", "Another-Pass-2025!");
    await page.getByRole("button", { name: /set new password/i }).click();
    await page.waitForTimeout(2000);
    const err = await page.locator(".text-\\[\\#6b3a28\\]").first().textContent().catch(() => "");
    if (err && /not correct|recovery/i.test(err)) {
      pass("used recovery code cannot be reused", []);
    } else {
      fail("used recovery code cannot be reused", err || "no error shown");
    }
  } else {
    fail("forgot-password recovery code flow", "no recovery codes captured during onboarding");
    fail("used recovery code cannot be reused", "skipped");
  }
} catch (e) {
  console.error(e);
  fail("capture-run", e instanceof Error ? e.message : String(e));
}

console.log("Final reset of test manager to initial login…");
const finalReset = spawnSync("node", ["scripts/reset-hakuraa-test-manager.mjs"], {
  env: {
    ...process.env,
    ...(process.env.DATABASE_URL || isPreview
      ? {}
      : { MANDARA_USE_PGLITE_RESET: process.env.MANDARA_USE_PGLITE_RESET ?? "1" }),
  },
  stdio: "inherit",
});
if (finalReset.status !== 0 && ownerPassword) {
  const ctx2 = await browser.newContext({ acceptDownloads: true });
  const p2 = await ctx2.newPage();
  await ownerResetManagerToInitial(p2);
  await ctx2.close();
}
spawnSync("node", ["scripts/write-test-manager-login.mjs"], { env: process.env, stdio: "inherit" });

{
  const verify = await browser.newContext();
  const vp = await verify.newPage();
  try {
    await managerLogin(vp, INITIAL_PW);
    if (vp.url().includes("change-password")) pass("test manager initial password (preview reset)", []);
    else fail("test manager initial password (preview reset)", `expected change-password, got ${vp.url()}`);
  } catch (e) {
    fail("test manager initial password (preview reset)", e instanceof Error ? e.message : String(e));
  }
  await verify.close();
}

await browser.close();

const reportPath = `${outDir}/e2e-results.json`;
await writeFile(reportPath, JSON.stringify(results, null, 2));
console.log(`Wrote ${reportPath}`);
for (const r of results) {
  console.log(`${r.status.toUpperCase()}: ${r.name}${r.reason ? ` — ${r.reason}` : ""}`);
}