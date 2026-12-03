/**
 * Reset preview test manager to seeded initial password (must change on first login).
 * Requires DATABASE_URL (or unpooled variant).
 */
import pg from "pg";
import { writeFile } from "node:fs/promises";

const MANAGER_ID = "11111111-1111-1111-1111-111111111101";
const USERNAME = "hakuraa.huraa";
const INITIAL_PASSWORD = "Trent-Preview-Hakuraa-9";
const PASSWORD_HASH =
  "scrypt$6682ba708648263ed8680d3e743f7830$4481526cbc75a76497439262d7669403455bbbb4dfc22036f06b794f4eb21761";

const url =
  process.env.DATABASE_URL_UNPOOLED?.trim() ||
  process.env.DATABASE_POSTGRES_URL_NON_POOLING?.trim() ||
  process.env.DATABASE_URL?.trim() ||
  "";

if (!url) {
  if (process.env.MANDARA_USE_PGLITE_RESET === "1") {
    const { spawnSync } = await import("node:child_process");
    const r = spawnSync("node", ["scripts/reset-hakuraa-pglite.mjs"], {
      env: process.env,
      stdio: "inherit",
    });
    process.exit(r.status ?? 1);
  }
  console.error("reset-hakuraa: DATABASE_URL not set (set MANDARA_USE_PGLITE_RESET=1 for local PGlite)");
  process.exit(1);
}

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query(
    `update managers set
      username = $2,
      password_hash = $3,
      must_change_password = true,
      disabled = false,
      recovery_codes_hashes = '[]'::jsonb,
      updated_at = now()
    where id = $1`,
    [MANAGER_ID, USERNAME, PASSWORD_HASH],
  );
  const loginFile = process.env.TEST_MANAGER_LOGIN_FILE ?? "/cursor/stores/self/test-manager-login.txt";
  const body = `Hakuraa Huraa test manager (preview seed)
Spa: Cinnamon Hakuraa Huraa Maldives
Portal: /portal/login

Username: ${USERNAME}
Initial password: ${INITIAL_PASSWORD}

First login: you must set a new password, then save the one-time recovery codes.
`;
  await writeFile(loginFile, body, "utf8");
  console.log(`reset-hakuraa: OK — wrote ${loginFile}`);
} finally {
  await client.end();
}