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

const shots = [
  { name: "01-portal-login", path: "/portal/login" },
  { name: "02-change-password", path: "/portal/change-password", login: true },
  { name: "03-forgot-password", path: "/portal/forgot-password" },
  { name: "04-portal-card-list", path: "/portal/cards", ready: true },
  { name: "05-card-form-draft", path: "/portal/cards/new", ready: true },
  { name: "06-owner-managers", path: "/desk/managers", owner: true },
];

async function loginManager(page) {
  await page.goto(`${baseUrl}/portal/login`);
  await page.fill("#username", "hakuraa.huraa");
  await page.fill("#password", "Trent-Preview-Hakuraa-9");
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL(/\/portal\/(change-password|cards)/);
}

async function loginOwner(page) {
  const password = process.env.MANDARA_OWNER_PASSWORD ?? "preview-owner-8";
  await page.goto(`${baseUrl}/`);
  await page.fill('input[name="password"]', password);
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL(/\/desk/);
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

for (const shot of shots) {
  if (shot.login) {
    await loginManager(page);
  }
  if (shot.ready) {
    await loginManager(page);
    if (page.url().includes("change-password")) {
      await page.fill("#newPassword", "Manager-Preview-10");
      await page.fill("#confirmPassword", "Manager-Preview-10");
      await page.fill("#currentPassword", "Trent-Preview-Hakuraa-9");
      await page.getByRole("button", { name: /save password/i }).click();
      await page.waitForURL(/\/portal\/(recovery-codes|cards)/);
      if (page.url().includes("recovery-codes")) {
        await capture(page, "02b-recovery-codes", "/portal/recovery-codes");
        await page.getByRole("button", { name: /saved these codes/i }).click();
        await page.waitForURL(/\/portal\/cards/);
      }
    }
  }
  if (shot.owner) {
    await context.clearCookies();
    await loginOwner(page);
  }
  await capture(page, shot.name, shot.path);
}

// Extra: form with missing banner + counter (already on new card page if draft partial fill)
if (shots.find((s) => s.name === "05-card-form-draft")) {
  await page.goto(`${baseUrl}/portal/cards/new`, { waitUntil: "networkidle" });
  await page.fill("#name", "A");
  await page.fill("#quote", "Partial quote");
  for (const width of widths) {
    await page.setViewportSize({ width, height: width === 390 ? 1200 : 1200 });
    await page.screenshot({ path: `${outDir}/05b-missing-banner-${width}px.png`, fullPage: true });
  }
}

await browser.close();
console.log(`Screenshots in ${outDir}`);