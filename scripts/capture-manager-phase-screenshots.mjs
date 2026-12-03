import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import pg from "pg";

const baseUrl = process.env.SCREENSHOT_BASE_URL ?? "http://127.0.0.1:3000";
const outDir = process.env.SCREENSHOT_OUT_DIR ?? "/opt/cursor/artifacts/manager-phase";
const widths = [390, 1440];

async function ensureSeed() {
  const url = process.env.DATABASE_URL?.trim() ?? "";
  if (!url) return;
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query(
      `insert into managers (
        id, username, password_hash, display_name, property_name, disabled, must_change_password, recovery_codes_hashes
      ) values (
        '11111111-1111-1111-1111-111111111101',
        'hakuraa.huraa',
        'scrypt$6682ba708648263ed8680d3e743f7830$4481526cbc75a76497439262d7669403455bbbb4dfc22036f06b794f4eb21761',
        'Hakuraa Huraa manager (test)',
        'Cinnamon Hakuraa Huraa Maldives',
        false,
        true,
        '[]'::jsonb
      ) on conflict (id) do update set disabled = false`,
    );
  } finally {
    await client.end();
  }
}

const publicShots = [
  { name: "01-portal-login", path: "/portal/login" },
  { name: "03-forgot-password", path: "/portal/forgot-password" },
];

async function loginManager(page) {
  for (const password of ["Manager-Preview-10", "Trent-Preview-Hakuraa-9"]) {
    await page.goto(`${baseUrl}/portal/login`);
    await page.fill("#username", "hakuraa.huraa");
    await page.fill("#password", password);
    await page.getByRole("button", { name: /sign in/i }).click();
    try {
      await page.waitForURL(/\/portal\/(change-password|cards|recovery-codes)/, { timeout: 8000 });
      return;
    } catch {
      continue;
    }
  }
  throw new Error("Manager login failed");
}

async function loginOwner(page) {
  const password = process.env.MANDARA_OWNER_PASSWORD ?? "preview-owner-8";
  await page.goto(`${baseUrl}/`);
  const signIn = page.getByRole("button", { name: /sign in/i });
  const setup = page.getByRole("button", { name: /set password|choose password|save password/i });
  if (await signIn.count()) {
    await page.fill('input[name="password"]', password);
    await signIn.click();
  } else if (await setup.count()) {
    const inputs = page.locator('input[name="password"]');
    await inputs.nth(0).fill(password);
    if ((await inputs.count()) > 1) await inputs.nth(1).fill(password);
    await setup.first().click();
  }
  await page.waitForURL(/\/desk/, { timeout: 20000 });
}

async function capture(page, name, path) {
  for (const width of widths) {
    await page.setViewportSize({ width, height: Math.min(900, width === 390 ? 844 : 900) });
    await page.goto(`${baseUrl}${path}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${outDir}/${name}-${width}px.png`, fullPage: true });
  }
}

await mkdir(outDir, { recursive: true });
await ensureSeed();

const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();

for (const shot of publicShots) {
  await capture(page, shot.name, shot.path);
}

await loginManager(page);
if (page.url().includes("change-password")) {
  await capture(page, "02-change-password", "/portal/change-password");
  await page.fill("#currentPassword", "Trent-Preview-Hakuraa-9");
  await page.fill("#newPassword", "Manager-Preview-10");
  await page.fill("#confirmPassword", "Manager-Preview-10");
  await page.fill("#currentPassword", "Trent-Preview-Hakuraa-9");
  await page.getByRole("button", { name: /save password/i }).click();
  await page.waitForURL(/\/portal\/(recovery-codes|cards)/, { timeout: 15000 });
  if (page.url().includes("recovery-codes")) {
    await capture(page, "02b-recovery-codes", "/portal/recovery-codes");
    await page.getByRole("button", { name: /saved these codes/i }).click();
    await page.waitForURL(/\/portal\/cards/);
  }
}

await capture(page, "04-portal-card-list", "/portal/cards");
await capture(page, "05-card-form-draft", "/portal/cards/new");

await page.goto(`${baseUrl}/portal/cards/new`, { waitUntil: "networkidle" });
await page.waitForSelector("#name", { timeout: 20000 });
await page.fill("#name", "A");
await page.fill("#quote", "Partial quote");
for (const width of widths) {
  await page.setViewportSize({ width, height: 1200 });
  await page.screenshot({ path: `${outDir}/05b-missing-banner-${width}px.png`, fullPage: true });
}

await context.clearCookies();
await loginOwner(page);
await capture(page, "06-owner-managers", "/desk/managers");

await browser.close();
console.log(`Screenshots in ${outDir}`);