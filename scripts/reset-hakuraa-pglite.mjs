/**
 * Reset test manager in local PGlite (server must be stopped to avoid DB lock).
 */
import { PGlite } from "@electric-sql/pglite";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const MANAGER_ID = "11111111-1111-1111-1111-111111111101";
const USERNAME = "hakuraa.huraa";
const INITIAL_PASSWORD = "Trent-Preview-Hakuraa-9";
const PASSWORD_HASH =
  "scrypt$6682ba708648263ed8680d3e743f7830$4481526cbc75a76497439262d7669403455bbbb4dfc22036f06b794f4eb21761";

const dbPath = process.env.PGLITE_DATA_DIR?.trim() || path.join(process.cwd(), "data", "local.db");
await mkdir(path.dirname(dbPath), { recursive: true });

async function applyMigrations(db) {
  await db.exec(
    "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())",
  );
  const files = (await readdir("migrations").catch(() => []))
    .filter((f) => f.endsWith(".sql"))
    .sort();
  const done = new Set(
    (await db.query("select name from schema_migrations")).rows.map((row) => row.name),
  );
  for (const file of files) {
    if (done.has(file)) continue;
    const body = await readFile(`migrations/${file}`, "utf8");
    await db.exec("begin");
    try {
      await db.exec(body);
      await db.query("insert into schema_migrations (name) values ($1)", [file]);
      await db.exec("commit");
    } catch (error) {
      await db.exec("rollback");
      throw error;
    }
  }
}

const db = new PGlite(dbPath);
await db.waitReady;
try {
  await applyMigrations(db);
  await db.query(
    `insert into managers (
      id, username, password_hash, display_name, property_name,
      disabled, must_change_password, recovery_codes_hashes
    ) values (
      $1, $2, $3,
      'Hakuraa Huraa manager (test)',
      'Cinnamon Hakuraa Huraa Maldives',
      false, true, '[]'::jsonb
    )
    on conflict (id) do update set
      username = excluded.username,
      password_hash = excluded.password_hash,
      must_change_password = true,
      disabled = false,
      recovery_codes_hashes = '[]'::jsonb,
      updated_at = now()`,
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
  console.log(`reset-hakuraa-pglite: OK — wrote ${loginFile}`);
} finally {
  await db.close();
}